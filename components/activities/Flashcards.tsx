import React, { useState } from 'react';
import { WordItem } from '../../types';
import { playWordPronunciation } from '../../services/geminiService';
import { Volume2, RotateCw, CheckCircle, ArrowRight, ArrowLeft } from 'lucide-react';

interface FlashcardsProps {
  words: WordItem[];
  onComplete: () => void;
}

export const Flashcards: React.FC<FlashcardsProps> = ({ words, onComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const currentWord = words[currentIndex];

  const handleNext = () => {
    setIsFlipped(false);
    if (currentIndex < words.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const handlePrev = () => {
    setIsFlipped(false);
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    playWordPronunciation(currentWord.word);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-slate-800">Word Discovery</h2>
        <p className="text-slate-500">Card {currentIndex + 1} of {words.length}</p>
      </div>

      <div 
        className="relative w-full max-w-md h-96 perspective-1000 cursor-pointer group"
        onClick={() => setIsFlipped(!isFlipped)}
      >
        <div className={`
          relative w-full h-full transition-all duration-500 transform-style-3d
          ${isFlipped ? 'rotate-y-180' : ''}
        `}>
          {/* Front */}
          <div className="absolute inset-0 w-full h-full backface-hidden bg-white rounded-3xl shadow-xl border-b-4 border-indigo-100 flex flex-col items-center justify-center p-8 space-y-6">
            <div className="text-6xl animate-bounce">{currentWord.emoji}</div>
            <h3 className="text-5xl font-black text-slate-800 tracking-tight">{currentWord.word}</h3>
            <p className="text-xl text-slate-400 font-mono">{currentWord.phonetic}</p>
            
            <button 
              onClick={playAudio}
              className="p-4 bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 transition-colors z-10"
            >
              <Volume2 size={32} />
            </button>
            <p className="text-sm text-slate-400 mt-4">Click to flip</p>
          </div>

          {/* Back */}
          <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-indigo-600 text-white rounded-3xl shadow-xl flex flex-col items-center justify-center p-8 text-center space-y-6">
             <div className="space-y-2">
               <span className="text-indigo-200 text-sm uppercase tracking-widest font-bold">Definition</span>
               <p className="text-2xl font-bold">{currentWord.definition}</p>
             </div>
             
             <div className="w-16 h-1 bg-indigo-400 rounded-full"></div>

             <div className="space-y-2">
               <span className="text-indigo-200 text-sm uppercase tracking-widest font-bold">Chinese</span>
               <p className="text-3xl font-bold">{currentWord.translation}</p>
             </div>
             
             <div className="mt-4 p-4 bg-indigo-700/50 rounded-xl text-sm italic">
               "{currentWord.example}"
             </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="p-4 rounded-full bg-white shadow-md text-slate-600 disabled:opacity-50 hover:bg-slate-50"
        >
          <ArrowLeft size={24} />
        </button>
        
        <button
          onClick={handleNext}
          className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-full font-bold shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all transform hover:-translate-y-1"
        >
          {currentIndex === words.length - 1 ? (
            <>Finish <CheckCircle size={20} /></>
          ) : (
            <>Next Word <ArrowRight size={20} /></>
          )}
        </button>
      </div>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
};
