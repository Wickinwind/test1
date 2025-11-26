import React, { useState, useEffect, useRef } from 'react';
import { WordItem, SpeakingDrill as SpeakingDrillType } from '../../types';
import { Mic, MicOff, Check, AlertCircle, ArrowRight } from 'lucide-react';

interface SpeakingDrillProps {
  words: WordItem[];
  drills?: SpeakingDrillType[];
  onComplete: (score: number) => void;
}

export const SpeakingDrill: React.FC<SpeakingDrillProps> = ({ words, drills, onComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'listening' | 'correct' | 'incorrect'>('idle');
  const [supportSpeech, setSupportSpeech] = useState(true);

  const currentWord = words[currentIndex];
  // Fallback phrase if drills aren't generated
  const currentPhrase = drills?.find(d => d.wordId === currentWord.id)?.phrase || `I like the word ${currentWord.word}.`;

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check browser support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
        setFeedback('listening');
      };

      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        setTranscript(text);
      };

      recognition.onend = () => {
        setIsListening(false);
        checkResult();
      };

      recognitionRef.current = recognition;
    } else {
      setSupportSpeech(false);
    }
  }, [currentIndex]); // Re-init not strictly needed but safe

  const checkResult = () => {
    // Simple fuzzy match check
    const cleanTranscript = transcript.toLowerCase().replace(/[.,!?]/g, '');
    const cleanTarget = currentPhrase.toLowerCase().replace(/[.,!?]/g, '');
    
    // Check if the target word is present in the transcript (lenient check)
    if (cleanTranscript.includes(currentWord.word.toLowerCase()) || cleanTranscript === cleanTarget) {
      setFeedback('correct');
    } else {
      setFeedback('incorrect');
    }
  };

  const startListening = () => {
    setTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error("Speech API error", e);
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const handleNext = () => {
    setFeedback('idle');
    setTranscript('');
    if (currentIndex < words.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      onComplete(100);
    }
  };

  // Fallback for browsers without speech API
  const handleSelfCheck = (success: boolean) => {
    if (success) {
      setFeedback('correct');
    } else {
      setFeedback('incorrect');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12 text-center">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Echo Chamber</h2>
        <p className="text-slate-500">Read the sentence aloud. Make sure to pronounce the highlighted word clearly!</p>
        <div className="mt-2 text-sm text-slate-400">Word {currentIndex + 1} of {words.length}</div>
      </div>

      <div className="bg-white rounded-3xl p-8 shadow-xl border-2 border-indigo-50 min-h-[300px] flex flex-col justify-center items-center space-y-8 relative overflow-hidden">
        
        {/* The Sentence */}
        <div className="text-2xl md:text-3xl font-medium text-slate-700 leading-relaxed">
          {currentPhrase.split(' ').map((word, i) => {
             const isTarget = word.toLowerCase().includes(currentWord.word.toLowerCase());
             return (
               <span key={i} className={isTarget ? "text-indigo-600 font-bold" : ""}>
                 {word}{' '}
               </span>
             );
          })}
        </div>

        {/* Feedback Area */}
        {feedback === 'listening' && (
           <div className="text-slate-400 animate-pulse">Listening... {transcript}</div>
        )}
        {feedback === 'correct' && (
           <div className="flex items-center gap-2 text-green-500 font-bold bg-green-50 px-4 py-2 rounded-full animate-in zoom-in">
              <Check /> Great Pronunciation!
           </div>
        )}
        {feedback === 'incorrect' && (
           <div className="flex items-center gap-2 text-red-500 font-bold bg-red-50 px-4 py-2 rounded-full animate-in zoom-in">
              <AlertCircle /> Try again or skip?
           </div>
        )}

        {/* Controls */}
        <div className="flex flex-col items-center gap-4">
          {supportSpeech ? (
             <button
               onMouseDown={startListening}
               onMouseUp={stopListening}
               onTouchStart={startListening}
               onTouchEnd={stopListening}
               disabled={feedback === 'correct'}
               className={`
                 w-24 h-24 rounded-full flex items-center justify-center shadow-lg transition-all transform hover:scale-105 active:scale-95
                 ${isListening ? 'bg-red-500 text-white animate-pulse ring-4 ring-red-200' : 'bg-indigo-600 text-white hover:bg-indigo-700'}
                 ${feedback === 'correct' ? 'opacity-50 cursor-not-allowed' : ''}
               `}
             >
               {isListening ? <MicOff size={32} /> : <Mic size={32} />}
             </button>
          ) : (
             <div className="space-y-4">
               <p className="text-slate-400 text-sm">Your browser doesn't support speech recognition.</p>
               <div className="flex gap-4">
                 <button onClick={() => handleSelfCheck(false)} className="px-4 py-2 bg-red-100 text-red-600 rounded-lg">Needs Work</button>
                 <button onClick={() => handleSelfCheck(true)} className="px-4 py-2 bg-green-100 text-green-600 rounded-lg">Sounds Good</button>
               </div>
             </div>
          )}
          
          {supportSpeech && <p className="text-sm text-slate-400 font-medium">Hold button to speak</p>}
        </div>

      </div>

      {(feedback === 'correct' || feedback === 'incorrect') && (
         <button 
           onClick={handleNext}
           className="inline-flex items-center gap-2 px-8 py-4 bg-slate-800 text-white rounded-full font-bold shadow-lg hover:bg-slate-900 transition-all animate-in slide-in-from-bottom-4"
         >
           Next Word <ArrowRight />
         </button>
      )}
    </div>
  );
};