import React, { useState, useEffect } from 'react';
import { WordItem } from '../../types';
import { BookOpen, ArrowDown, CheckCircle, RefreshCcw, GripVertical } from 'lucide-react';

interface ClozePracticeProps {
  words: WordItem[];
  sentences?: string[];
  onComplete: (score: number) => void;
}

export const ClozePractice: React.FC<ClozePracticeProps> = ({ words, sentences, onComplete }) => {
  const [shuffledPool, setShuffledPool] = useState<string[]>([]);
  const [userOrder, setUserOrder] = useState<string[]>([]);
  const [correctOrder, setCorrectOrder] = useState<string[]>([]);
  const [isCorrect, setIsCorrect] = useState(false);
  const [shakeIndex, setShakeIndex] = useState<number | null>(null);

  // Initialize: Shuffle the sentences
  useEffect(() => {
    if (sentences && sentences.length > 0) {
      setCorrectOrder([...sentences]);
      const shuffled = [...sentences].sort(() => Math.random() - 0.5);
      setShuffledPool(shuffled);
      setUserOrder([]);
      setIsCorrect(false);
    } else {
      // Fallback if no sentences generated
      const fallback = ["Error: No summary generated.", "Please regenerate the lesson plan.", "Steps must be in order.", "Try again later.", "Contact support."];
      setCorrectOrder(fallback);
      setShuffledPool(fallback);
    }
  }, [sentences]);

  const handleSelectSentence = (sentence: string) => {
    const currentStep = userOrder.length;
    const expectedSentence = correctOrder[currentStep];

    if (sentence === expectedSentence) {
      // Correct!
      const newOrder = [...userOrder, sentence];
      setUserOrder(newOrder);
      setShuffledPool(prev => prev.filter(s => s !== sentence));
      
      if (newOrder.length === correctOrder.length) {
        setIsCorrect(true);
        setTimeout(() => onComplete(100), 2000);
      }
    } else {
      // Incorrect - Shake effect
      const indexInPool = shuffledPool.indexOf(sentence);
      setShakeIndex(indexInPool);
      setTimeout(() => setShakeIndex(null), 500);
    }
  };

  const handleReset = () => {
    setShuffledPool([...correctOrder].sort(() => Math.random() - 0.5));
    setUserOrder([]);
    setIsCorrect(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-32">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center justify-center gap-2">
          <BookOpen className="text-indigo-600" />
          Story Sequencer
        </h2>
        <p className="text-slate-500">Tap the sentences in the correct order to tell the story.</p>
      </div>

      <div className="grid gap-8">
        {/* Top: The Story So Far */}
        <div className="bg-white rounded-3xl shadow-lg border-2 border-slate-100 p-8 min-h-[200px] relative overflow-hidden transition-all duration-500">
           {isCorrect && (
              <div className="absolute inset-0 bg-green-50/80 flex items-center justify-center z-10 animate-in fade-in">
                 <div className="text-center text-green-600">
                    <CheckCircle size={64} className="mx-auto mb-2 animate-bounce" />
                    <h3 className="text-2xl font-black">Story Complete!</h3>
                 </div>
              </div>
           )}

           <div className="space-y-4">
              {userOrder.length === 0 && (
                 <div className="text-center text-slate-300 py-12 italic font-medium">
                    The story page is blank... Select the first sentence below!
                 </div>
              )}
              
              {userOrder.map((sent, i) => (
                 <div key={i} className="flex gap-4 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold font-mono">
                       {i + 1}
                    </div>
                    <p className="text-lg text-slate-800 font-medium leading-relaxed">{sent}</p>
                 </div>
              ))}
           </div>
        </div>

        {/* Divider */}
        <div className="flex justify-center text-slate-300">
           <ArrowDown className="animate-bounce" />
        </div>

        {/* Bottom: Options Pool */}
        <div className="space-y-3">
           <div className="flex justify-between items-center px-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Jumbled Sentences</span>
              <button onClick={handleReset} className="text-slate-400 hover:text-indigo-600 transition-colors">
                 <RefreshCcw size={16} />
              </button>
           </div>
           
           {shuffledPool.length === 0 && !isCorrect && (
              <p className="text-center text-slate-400 py-4">All sentences placed!</p>
           )}

           {shuffledPool.map((sent, i) => (
              <button
                 key={i}
                 onClick={() => handleSelectSentence(sent)}
                 className={`
                    w-full text-left p-4 bg-white border-2 border-slate-200 rounded-xl shadow-sm hover:border-indigo-400 hover:bg-indigo-50 hover:shadow-md transition-all group flex items-start gap-3
                    ${shakeIndex === i ? 'animate-shake border-red-400 bg-red-50 text-red-600' : 'text-slate-600'}
                 `}
              >
                 <GripVertical className="text-slate-300 group-hover:text-indigo-400 flex-shrink-0 mt-1" size={20} />
                 <span className="font-medium">{sent}</span>
              </button>
           ))}
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-6px); }
          50% { transform: translateX(6px); }
          75% { transform: translateX(-6px); }
        }
        .animate-shake { animation: shake 0.3s ease-in-out; }
      `}</style>
    </div>
  );
};