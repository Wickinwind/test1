import { GoogleGenAI, Type, Modality } from "@google/genai";
import { WordItem, StudyPlan } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Singleton AudioContext to prevent browser limits
let audioContext: AudioContext | null = null;

const getAudioContext = () => {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    audioContext = new AudioContextClass();
  }
  return audioContext;
};

// Helper to decode base64 string to Uint8Array
export const base64ToBytes = (base64: string): Uint8Array => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

// Process raw PCM Int16 data into an AudioBuffer
// Gemini TTS (Zephyr/Kore) defaults to 24kHz Mono PCM
const processPcmAudio = (
  data: Uint8Array, 
  ctx: AudioContext, 
  sampleRate: number = 24000, 
  numChannels: number = 1
): AudioBuffer => {
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Convert Int16 (-32768 to 32767) to Float32 (-1.0 to 1.0)
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
};

// Compress image to ensure payload isn't too large for the API
const compressImage = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    
    reader.onload = (e) => {
      img.src = e.target?.result as string;
    };
    
    reader.onerror = reject;
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      
      // Limit max dimension to 1536px (approx 2MP) - plenty for text, small enough for fast API
      const MAX_DIMENSION = 1536;
      
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width > height) {
          height = (height * MAX_DIMENSION) / width;
          width = MAX_DIMENSION;
        } else {
          width = (width * MAX_DIMENSION) / height;
          height = MAX_DIMENSION;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error("Could not get canvas context"));
        return;
      }
      
      // Draw white background (handles transparent PNGs)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      
      // Convert to JPEG at 0.8 quality
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      resolve(dataUrl.split(',')[1]);
    };
    
    reader.readAsDataURL(file);
  });
};

// Convert File to Base64 for Gemini (with compression for images)
const fileToPart = async (file: File): Promise<{ inlineData: { data: string, mimeType: string } }> => {
  if (file.type.startsWith('image/')) {
    try {
      const compressedData = await compressImage(file);
      return {
        inlineData: {
          data: compressedData,
          mimeType: 'image/jpeg'
        }
      };
    } catch (e) {
      console.warn("Image compression failed, using original file", e);
    }
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve({
        inlineData: {
          data: base64String,
          mimeType: file.type
        }
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const generateStudyPlan = async (text: string, file?: File, count: number = 8): Promise<StudyPlan> => {
  if (!apiKey) throw new Error("API Key not found");

  let promptParts: any[] = [];
  
  if (file) {
    const filePart = await fileToPart(file);
    promptParts.push(filePart);
  }

  const textPrompt = `
    Analyze the following input (Text, Image, or PDF).
    
    CRITICAL INSTRUCTION 1: PATTERN & BASE FORM EXTRACTION
    Do NOT just copy the text found. You must extract the underlying vocabulary base form or phrase pattern.
    - If text is "has to", return "have to". Grammar Note: "第三人称单数形式".
    - If text is "asks him to do", return "ask (sb) to (do sth)". Grammar Note: "句型：ask + 宾语 + 不定式".
    
    CRITICAL INSTRUCTION 2: CONTEXT SENTENCE
    - Extract the *exact* sentence from the original input where this word/phrase appears.
    - Wrap the target word/phrase in **double asterisks** in this sentence (e.g., "He **has to** go home.").
    
    CRITICAL INSTRUCTION 3: STORY SENTENCES
    - Generate 5 short summary sentences that summarize the content/story of the input text.
    - These sentences must be logically ordered to tell the story.
    
    OUTPUT REQUIREMENT:
    Identify ${count} key items. For each item provide:
    1. word: Base form/pattern.
    2. originalMatch: Text found in source.
    3. grammarNote: Explanation of grammar/form in CHINESE (中文).
    4. phonetic: IPA.
    5. definition: Simple English definition.
    6. translation: Chinese translation.
    7. example: A generic example sentence.
    8. contextSentence: The ORIGINAL sentence from the text with **highlights**.
    9. imagePrompt: Description to generate an image.
    10. clozeSentence: Sentence with word replaced by ____.
    11. emoji: Visual association.
    12. distractors: 3 wrong Chinese translations.

    Also provide:
    1. topic: A fun title.
    2. storySentences: Array of 5 strings (Summary of the text).

    Additional Context/Text:
    "${text}"
  `;

  promptParts.push({ text: textPrompt });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: promptParts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          words: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                originalMatch: { type: Type.STRING },
                grammarNote: { type: Type.STRING },
                phonetic: { type: Type.STRING },
                definition: { type: Type.STRING },
                translation: { type: Type.STRING },
                example: { type: Type.STRING },
                contextSentence: { type: Type.STRING, description: "Original sentence with **target** highlighted" },
                imagePrompt: { type: Type.STRING },
                clozeSentence: { type: Type.STRING },
                emoji: { type: Type.STRING },
                distractors: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["word", "originalMatch", "grammarNote", "phonetic", "definition", "translation", "contextSentence", "imagePrompt"]
            }
          },
          storySentences: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "5 summary sentences in logical order"
          }
        },
        required: ["topic", "words", "storySentences"]
      }
    }
  });

  const data = JSON.parse(response.text || '{}');
  
  const wordsWithIds = data.words.map((w: any, index: number) => ({
    ...w,
    id: `word-${index}-${Date.now()}`
  }));

  return {
    topic: data.topic || "Vocabulary Review",
    words: wordsWithIds,
    originalText: text || (file ? file.name : "Uploaded Content"),
    storySentences: data.storySentences,
    schedule: [] // Initialized as empty, will be populated by the frontend
  };
};

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const generateImageForScene = async (prompt: string, retryCount = 0): Promise<string | null> => {
  if (!apiKey) return null;
  
  try {
    // Add BLOCK_NONE to reduce false positives for safety which causes "image unavailable"
    // Also use the retry count to handle 429
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt + " . vibrant, clean, educational illustration style, no text in image." }] },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (e: any) {
    // Check for 429 Resource Exhausted / Quota Limit
    if (e.message?.includes('429') || e.status === 429 || e.code === 429) {
      if (retryCount < 3) {
        console.warn(`Rate limit hit for image generation. Retrying in ${(retryCount + 1) * 2}s...`);
        await wait(2000 * (retryCount + 1));
        return generateImageForScene(prompt, retryCount + 1);
      }
    }
    
    // Fallback prompt retry (if safety blocked or other non-quota error)
    if (retryCount === 0 && !e.message?.includes('429')) {
       console.log("Retrying image with generic prompt due to error...");
       return generateImageForScene("A colorful educational illustration of learning English vocabulary, abstract, happy style.", 1);
    }
    
    console.error("Image generation failed", e);
    return null;
  }
};

/**
 * Cleans text for TTS by removing:
 * 1. Markdown highlighting (**)
 * 2. Parentheses containing Chinese characters (e.g. "(责备)")
 * 3. Any standalone Chinese characters
 */
const cleanTextForTts = (text: string): string => {
  // Remove markdown stars
  let clean = text.replace(/\*\*/g, '');
  
  // Remove content in parentheses if it contains Chinese characters (e.g. "(责备)")
  clean = clean.replace(/\([^)]*[\u4e00-\u9fa5]+[^)]*\)/g, ' ');

  // Remove any remaining standalone Chinese characters
  clean = clean.replace(/[\u4e00-\u9fa5]+/g, ' ');

  // Collapse multiple spaces into one and trim
  return clean.replace(/\s+/g, ' ').trim();
};

export const generateSpeech = async (text: string): Promise<string | null> => {
  if (!apiKey) return null;

  const cleanText = cleanTextForTts(text);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: cleanText }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Zephyr' }, 
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("Gemini TTS Generation Error:", error);
    return null;
  }
};

export const playAudioData = async (base64Audio: string): Promise<void> => {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }

  try {
    const audioBytes = base64ToBytes(base64Audio);
    const audioBuffer = processPcmAudio(audioBytes, ctx, 24000, 1);
    
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch (e) {
    console.error("Error playing audio data", e);
  }
};

export const playWordPronunciation = async (text: string): Promise<void> => {
  const cleanText = cleanTextForTts(text);

  const playNativeFallback = () => {
    console.log("Using native TTS fallback");
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => 
      (v.name.includes('Google') && v.name.includes('US')) || 
      v.name.includes('Samantha') || 
      v.name.includes('Natural')
    );
    if (preferredVoice) utterance.voice = preferredVoice;
    
    window.speechSynthesis.speak(utterance);
  };

  if (!apiKey) {
    playNativeFallback();
    return;
  }

  try {
    const base64Audio = await generateSpeech(cleanText);
    
    if (base64Audio) {
      await playAudioData(base64Audio);
    } else {
      playNativeFallback();
    }
  } catch (error) {
    console.error("Gemini TTS Error:", error);
    playNativeFallback();
  }
};