import React, { useState, useEffect } from 'react';
import { WordItem } from '../../types';
import { Heart, Shield, Sword, Skull } from 'lucide-react';

interface FinalQuizProps {
  words: WordItem[];
  onComplete: (score: number) => void;
}

export const FinalQuiz: React.FC<FinalQuizProps> = ({ words, onComplete }) => {
  const [playerHp, setPlayerHp] = useState(3);
  const [bossHp, setBossHp] = useState(100);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [battleState, setBattleState] = useState<'idle' | 'playerAttack' | 'bossAttack' | 'victory' | 'defeat'>('idle');
  
  const currentWord = words[currentWordIndex];
  const maxBossHp = 100;
  // Damage per correct answer
  const damagePerHit = Math.ceil(100 / words.length);

  const options = React.useMemo(() => {
    if (!currentWord) return [];
    return [currentWord.word, ...currentWord.distractors].sort(() => Math.random() - 0.5);
  }, [currentWord]);

  const handleAnswer = (option: string) => {
    if (battleState !== 'idle') return;

    if (option === currentWord.word) {
      // Correct: Attack!
      setBattleState('playerAttack');
      setTimeout(() => {
        setBossHp(prev => Math.max(0, prev - damagePerHit));
        if (bossHp - damagePerHit <= 0) {
          setTimeout(() => setBattleState('victory'), 500);
        } else {
          setTimeout(() => {
            setBattleState('idle');
            nextQuestion();
          }, 500);
        }
      }, 500); // Wait for attack anim
    } else {
      // Incorrect: Boss Attacks!
      setBattleState('bossAttack');
      setTimeout(() => {
        setPlayerHp(prev => prev - 1);
        if (playerHp - 1 <= 0) {
           setTimeout(() => setBattleState('defeat'), 500);
        } else {
           setTimeout(() => {
             setBattleState('idle');
           }, 500);
        }
      }, 500);
    }
  };

  const nextQuestion = () => {
    setCurrentWordIndex(prev => (prev + 1) % words.length);
  };

  if (battleState === 'victory') {
     return (
        <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-6 text-center animate-in zoom-in">
           <div className="text-8xl animate-bounce">🏆</div>
           <h2 className="text-4xl font-black text-slate-800">Victory!</h2>
           <p className="text-xl text-slate-600">The Vocabulary Boss has been defeated.</p>
           <button 
             onClick={() => onComplete(100)}
             className="px-8 py-4 bg-indigo-600 text-white text-xl font-bold rounded-full shadow-lg hover:bg-indigo-700"
            >
              Claim Reward
            </button>
        </div>
     );
  }

  if (battleState === 'defeat') {
    return (
       <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-6 text-center animate-in zoom-in">
          <div className="text-8xl">💀</div>
          <h2 className="text-4xl font-black text-slate-800">Defeated...</h2>
          <p className="text-xl text-slate-600">Don't give up! Try again.</p>
          <button 
            onClick={() => window.location.reload()} // Simple reload or reset state props
            className="px-8 py-4 bg-slate-800 text-white text-xl font-bold rounded-full shadow-lg hover:bg-slate-900"
           >
             Retry Battle
           </button>
       </div>
    );
 }

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      {/* Battle Scene */}
      <div className="relative h-64 bg-slate-900 rounded-3xl overflow-hidden shadow-2xl flex items-center justify-between px-8 md:px-16">
        
        {/* Player */}
        <div className={`flex flex-col items-center z-10 transition-transform duration-300 ${battleState === 'playerAttack' ? 'translate-x-20' : ''} ${battleState === 'bossAttack' ? 'animate-shake text-red-500' : ''}`}>
           <div className="text-6xl md:text-8xl mb-2">🦸</div>
           <div className="flex gap-1">
             {[...Array(3)].map((_, i) => (
                <Heart key={i} size={20} className={i < playerHp ? "fill-red-500 text-red-500" : "fill-slate-700 text-slate-700"} />
             ))}
           </div>
        </div>

        {/* VS / Effect */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
           {battleState === 'playerAttack' && <div className="text-6xl animate-ping">💥</div>}
           {battleState === 'bossAttack' && <div className="text-6xl animate-ping">🔥</div>}
        </div>

        {/* Boss */}
        <div className={`flex flex-col items-center z-10 transition-transform duration-300 ${battleState === 'bossAttack' ? '-translate-x-20' : ''} ${battleState === 'playerAttack' ? 'animate-shake opacity-70' : ''}`}>
           <div className="text-6xl md:text-8xl mb-2">🤖</div>
           <div className="w-24 h-4 bg-slate-700 rounded-full overflow-hidden border border-slate-600">
              <div 
                className="h-full bg-red-600 transition-all duration-300"
                style={{ width: `${(bossHp / maxBossHp) * 100}%` }}
              ></div>
           </div>
        </div>
      </div>

      {/* Dialogue / Question Box */}
      <div className="bg-white p-6 rounded-2xl shadow-lg border-b-4 border-slate-200">
        <div className="flex items-center gap-3 mb-4 text-indigo-600 font-bold uppercase tracking-wider text-sm">
          <Sword size={18} /> Boss Challenge
        </div>
        <p className="text-2xl font-bold text-slate-800">
           What matches this definition?
        </p>
        <p className="text-xl text-slate-600 mt-2 italic border-l-4 border-indigo-200 pl-4 py-2">
           "{currentWord.definition}"
        </p>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleAnswer(opt)}
            disabled={battleState !== 'idle'}
            className="p-4 bg-white border-2 border-slate-200 hover:border-indigo-500 hover:bg-indigo-50 text-slate-700 font-bold text-lg rounded-xl transition-all shadow-sm active:scale-95 text-left flex justify-between items-center"
          >
             {opt}
             <span className="text-slate-300 text-sm font-mono">{i + 1}</span>
          </button>
        ))}
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-shake { animation: shake 0.2s ease-in-out infinite; }
      `}</style>
    </div>
  );
};