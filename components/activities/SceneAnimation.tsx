import React, { useState, useEffect } from 'react';
import { WordItem } from '../../types';
import { playAudioData, playWordPronunciation } from '../../services/geminiService';
import { Image as ImageIcon, AlertCircle, ArrowRight, ArrowLeft, Volume2 } from 'lucide-react';

interface SceneAnimationProps {
  words: WordItem[];
  onComplete: () => void;
}

export const SceneAnimation: React.FC<SceneAnimationProps> = ({ words, onComplete }) => {
  const [wordIndex, setWordIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const currentWord = words[wordIndex];

  // Options: Correct Translation + 3 Distractors
  const options = React.useMemo(() => {
    const opts = [currentWord.translation, ...currentWord.distractors];
    return opts.sort(() => Math.random() - 0.5);
  }, [currentWord]);

  // Auto-play audio when word changes
  useEffect(() => {
    const play = async () => {
      if (currentWord.contextAudioData) {
        await playAudioData(currentWord.contextAudioData);
      } else {
        // Fallback for immediate play if not pre-loaded (though it should be)
        await playWordPronunciation(currentWord.contextSentence);
      }
    };
    play();
    setRevealed(false);
    setSelectedOption(null);
  }, [wordIndex, currentWord]);

  const handlePlayAudio = async () => {
    if (currentWord.contextAudioData) {
      await playAudioData(currentWord.contextAudioData);
    } else {
      await playWordPronunciation(currentWord.contextSentence);
    }
  };

  const handleChoice = (option: string) => {
    setSelectedOption(option);
    if (option === currentWord.translation) {
      setRevealed(true);
    }
  };

  const handleNext = () => {
    if (wordIndex < words.length - 1) {
      setWordIndex(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const handlePrev = () => {
    if (wordIndex > 0) {
      setWordIndex(prev => prev - 1);
    }
  };

  const renderHighlightedText = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return (
      <>
        {parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            const content = part.slice(2, -2);
            return (
              <span key={i} className="inline-block relative">
                 <span className="text-indigo-600 font-extrabold px-1 border-b-2 border-indigo-500">{content}</span>
                 {revealed && (
                    <span className="absolute -top-6 left-0 bg-indigo-600 text-white text-[10px] px-1 rounded animate-in fade-in zoom-in">
                      {currentWord.word}
                    </span>
                 )}
              </span>
            );
          }
          return <span key={i} className="text-slate-700">{part}</span>;
        })}
      </>
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Visual Discovery</h2>
        <p className="text-slate-500">Watch the scene from the text and find the meaning.</p>
        <div className="flex justify-center items-center gap-2 mt-4">
          {words.map((_, i) => (
            <div key={i} className={`h-2 rounded-full transition-all ${i === wordIndex ? 'w-8 bg-indigo-600' : 'w-2 bg-slate-300'}`} />
          ))}
        </div>
      </div>

      {/* Image Container (Visuals Only) */}
      <div className="relative aspect-video bg-slate-900 rounded-3xl overflow-hidden shadow-2xl ring-1 ring-slate-200">
        {currentWord.generatedImageUrl ? (
          <div className="absolute inset-0 overflow-hidden">
             {/* Ken Burns Effect: Scale and Pan animation */}
             <img 
               src={currentWord.generatedImageUrl} 
               alt="Scene" 
               className="w-full h-full object-cover animate-ken-burns" 
             />
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-800">
             <ImageIcon size={48} className="text-slate-600" />
             <p className="text-slate-500 ml-2">Image unavailable</p>
          </div>
        )}
      </div>

      {/* Text & Audio (Below Image) */}
      <div className="bg-white rounded-2xl p-8 shadow-md border border-slate-100 relative">
         <p className="text-xl md:text-2xl text-slate-700 font-medium leading-relaxed font-serif tracking-wide text-left mb-6">
           "{renderHighlightedText(currentWord.contextSentence)}"
         </p>
         
         <div className="flex justify-end">
             <button 
                onClick={handlePlayAudio}
                className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-sm font-bold transition-colors"
              >
                <Volume2 size={16} />
                Replay
              </button>
         </div>
      </div>

      {/* Options Area */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 min-h-[150px]">
        {!revealed ? (
          <div className="animate-in fade-in slide-in-from-bottom-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 text-center">Select the meaning of the highlighted word</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => handleChoice(opt)}
                  className={`
                    p-4 rounded-xl text-left font-bold border-2 transition-all transform hover:scale-[1.01]
                    ${selectedOption === opt && opt !== currentWord.translation ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-100 hover:border-indigo-300 hover:bg-slate-50 hover:shadow-md'}
                  `}
                >
                  <span className="mr-2 opacity-50">{String.fromCharCode(65 + i)}.</span>
                  {opt}
                  {selectedOption === opt && opt !== currentWord.translation && <AlertCircle className="inline float-right text-red-500" size={20}/>}
                </button>
              ))}
            </div>
             
             {/* Previous button (Only shown if index > 0) */}
             {wordIndex > 0 && (
                <div className="mt-6 flex justify-center">
                  <button 
                    onClick={handlePrev}
                    className="flex items-center gap-2 text-slate-400 hover:text-indigo-600 transition-colors"
                  >
                    <ArrowLeft size={18} /> Previous Scene
                  </button>
                </div>
             )}
          </div>
        ) : (
          <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-4">
             <div className="text-center mb-6">
                <span className="text-5xl mb-2 block animate-bounce">{currentWord.emoji}</span>
                <h3 className="text-3xl font-black text-slate-800">{currentWord.word}</h3>
                <p className="text-xl text-indigo-600 font-bold">{currentWord.translation}</p>
                <div className="flex gap-2 justify-center mt-2">
                   <span className="bg-slate-100 px-2 py-1 rounded text-sm font-mono text-slate-500">/{currentWord.phonetic}/</span>
                   {currentWord.word.toLowerCase() !== currentWord.originalMatch.toLowerCase() && (
                      <span className="bg-slate-100 px-2 py-1 rounded text-sm text-slate-500">Original: {currentWord.originalMatch}</span>
                   )}
                </div>
                <p className="text-slate-500 mt-2 text-sm max-w-md italic">"{currentWord.definition}"</p>
             </div>

             <div className="flex gap-4">
               {wordIndex > 0 && (
                 <button
                   onClick={handlePrev}
                   className="flex items-center gap-2 px-6 py-4 bg-slate-100 text-slate-600 rounded-full font-bold hover:bg-slate-200 transition-all"
                 >
                   <ArrowLeft size={20} /> Prev
                 </button>
               )}
               <button
                 onClick={handleNext}
                 className="flex items-center gap-2 px-10 py-4 bg-indigo-600 text-white rounded-full font-bold shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all transform hover:-translate-y-1"
               >
                 {wordIndex === words.length - 1 ? "Finish Day 1" : "Next Scene"} <ArrowRight />
               </button>
             </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes ken-burns {
          0% { transform: scale(1) translate(0, 0); }
          50% { transform: scale(1.1) translate(-1%, -1%); }
          100% { transform: scale(1) translate(0, 0); }
        }
        .animate-ken-burns {
          animation: ken-burns 20s ease-in-out infinite alternate;
        }
      `}</style>
    </div>
  );
};