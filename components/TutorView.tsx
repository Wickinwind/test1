import React, { useState, useRef } from 'react';
import { generateStudyPlan, generateImageForScene, generateSpeech } from '../services/geminiService';
import { StudyPlan, DailyActivity } from '../types';
import { Sparkles, BookOpen, Loader2, Upload, X, FileText, Image as ImageIcon, Zap } from 'lucide-react';

interface TutorViewProps {
  onPlanGenerated: (plan: StudyPlan) => void;
}

export const TutorView: React.FC<TutorViewProps> = ({ onPlanGenerated }) => {
  const [inputText, setInputText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setError(null);

      // Create preview
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFilePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setFilePreview(null);
      }
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const generateFixedSchedule = (): DailyActivity[] => [
    { 
      dayId: 1, 
      type: 'SCENE_ANIMATION', 
      title: 'Visual Discovery', 
      description: 'Watch scenes and find meanings', 
      icon: 'Eye', 
      color: 'bg-indigo-500' 
    },
    { 
      dayId: 2, 
      type: 'MATCHING_GAME', 
      title: 'Connection Day', 
      description: 'Match words to meanings', 
      icon: 'Brain', 
      color: 'bg-blue-500' 
    },
    { 
      dayId: 3, 
      type: 'SPEED_REVIEW', 
      title: 'Sky Defender', 
      description: 'Shoot down words fast!', 
      icon: 'Zap', 
      color: 'bg-red-500' 
    }
  ];

  const handleGenerate = async () => {
    if (!inputText.trim() && !selectedFile) return;
    
    setLoading(true);
    setError(null);
    try {
      // Step 1: Analyze text and generate plan
      const plan = await generateStudyPlan(inputText, selectedFile || undefined);
      
      // Step 2: Pre-generate Assets (Images & Audio)
      setLoading(false);
      setPreparing(true);
      setProgress(0);

      const enrichedWords = [];
      const totalSteps = plan.words.length;
      
      for (let i = 0; i < totalSteps; i++) {
        // Add throttling to prevent 429 Rate Limit errors
        if (i > 0) {
           await delay(1200); // 1.2s delay between items
        }

        const word = plan.words[i];
        
        // Parallel fetch for speed (per word)
        const [imgUrl, audioData] = await Promise.all([
          generateImageForScene(word.imagePrompt),
          generateSpeech(word.contextSentence)
        ]);

        enrichedWords.push({
          ...word,
          generatedImageUrl: imgUrl,
          contextAudioData: audioData
        });

        setProgress(Math.round(((i + 1) / totalSteps) * 100));
      }

      // Step 3: Assign fixed 3-day schedule
      const schedule = generateFixedSchedule();

      onPlanGenerated({
        ...plan,
        words: enrichedWords,
        schedule: schedule
      });

    } catch (err) {
      setError("Failed to generate plan. Please try again. If uploading a PDF, ensure it is text-readable or clear.");
      console.error(err);
      setLoading(false);
      setPreparing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-8">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center p-3 bg-indigo-100 rounded-full text-indigo-600 mb-4">
          <BookOpen size={32} />
        </div>
        <h1 className="text-4xl font-extrabold text-slate-800 tracking-tight">
          VocabQuest Tutor Portal
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          Upload a photo of homework/textbook (with highlights!) or paste text below. We'll create a 3-Day Plan!
        </p>
      </div>

      <div className="space-y-4">
        {/* File Upload Section */}
        <div 
          className={`
            border-2 border-dashed rounded-2xl p-8 text-center transition-colors cursor-pointer relative
            ${selectedFile ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'}
          `}
          onClick={() => !selectedFile && fileInputRef.current?.click()}
        >
          {selectedFile ? (
            <div className="flex items-center justify-center gap-4">
              <div className="p-3 bg-white rounded-xl shadow-sm">
                {selectedFile.type.startsWith('image/') ? (
                   filePreview ? (
                     <img src={filePreview} alt="Preview" className="h-16 w-16 object-cover rounded-lg" />
                   ) : <ImageIcon size={32} className="text-indigo-500" />
                ) : (
                  <FileText size={32} className="text-indigo-500" />
                )}
              </div>
              <div className="text-left">
                <p className="font-bold text-slate-800">{selectedFile.name}</p>
                <p className="text-sm text-slate-500">{(selectedFile.size / 1024).toFixed(1)} KB</p>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); clearFile(); }}
                className="ml-4 p-2 bg-white rounded-full shadow-sm hover:bg-red-50 text-slate-400 hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>
          ) : (
            <>
              <Upload className="mx-auto h-12 w-12 text-slate-400" />
              <p className="mt-4 text-lg font-medium text-slate-700">Click to upload Image or PDF</p>
              <p className="text-sm text-slate-500 mt-1">Screenshots with highlighted text work best!</p>
            </>
          )}
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*,application/pdf" 
            onChange={handleFileChange}
          />
        </div>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-slate-50 text-slate-500">OR PASTE TEXT</span>
          </div>
        </div>

        {/* Text Input Section */}
        <div className="bg-white rounded-2xl shadow-xl p-1 border border-slate-100">
          <textarea
            className="w-full h-40 p-6 rounded-xl border-none focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none text-slate-700 text-lg leading-relaxed placeholder:text-slate-300"
            placeholder="Paste the English text here if you don't have an image..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-lg text-center font-medium">
          {error}
        </div>
      )}

      {/* Preparing Overlay */}
      {preparing && (
        <div className="fixed inset-0 bg-white/90 z-50 flex flex-col items-center justify-center p-8 backdrop-blur-sm">
           <div className="w-full max-w-md space-y-6 text-center">
             <div className="relative">
               <div className="w-20 h-20 bg-indigo-100 rounded-full mx-auto flex items-center justify-center">
                 <Zap className="text-indigo-600 animate-pulse" size={40} />
               </div>
               <div className="absolute top-0 right-0 left-0 bottom-0 animate-ping opacity-20 bg-indigo-400 rounded-full"></div>
             </div>
             
             <div>
               <h3 className="text-2xl font-bold text-slate-800">Preparing Plan...</h3>
               <p className="text-slate-500 mt-2">Enriching vocabulary and setting up games.</p>
             </div>

             <div className="w-full bg-slate-200 rounded-full h-4 overflow-hidden">
                <div 
                  className="bg-indigo-600 h-full transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                ></div>
             </div>
             <p className="font-mono text-indigo-600 font-bold">{progress}%</p>
           </div>
        </div>
      )}

      <div className="flex justify-center">
        <button
          onClick={handleGenerate}
          disabled={loading || preparing || (!inputText.trim() && !selectedFile)}
          className={`
            group relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold text-white transition-all duration-200
            bg-indigo-600 rounded-full hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600
            disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:-translate-y-1
          `}
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin mr-2" size={24} />
              Analyzing Content...
            </>
          ) : (
            <>
              <Sparkles className="mr-2" size={24} />
              Generate 3-Day Plan
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center text-sm text-slate-500 mt-12">
        <div className="p-4 bg-slate-50 rounded-lg">
          <span className="font-bold block text-slate-700 mb-1">Analyze</span>
          Extracts highlighted words from images
        </div>
        <div className="p-4 bg-slate-50 rounded-lg">
          <span className="font-bold block text-slate-700 mb-1">Enrich</span>
          Adds definitions, translations, & fun facts
        </div>
        <div className="p-4 bg-slate-50 rounded-lg">
          <span className="font-bold block text-slate-700 mb-1">Gamify</span>
          3 unique daily activities for mastery!
        </div>
      </div>
    </div>
  );
};