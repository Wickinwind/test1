import React, { useState, useEffect, useRef } from 'react';
import { WordItem } from '../../types';
import { Check, X, Timer, Trophy, RotateCcw, Medal, Star, Bomb, Sparkles, Flower } from 'lucide-react';

interface MatchingGameProps {
  words: WordItem[];
  onComplete: (score: number) => void;
}

type CardType = {
  id: string;
  content: string;
  type: 'word' | 'definition';
  pairId: string;
  state: 'idle' | 'selected' | 'matched' | 'error';
};

type Grade = 'S' | 'A' | 'B' | 'C';

// --- Sound Effects Helper (Web Audio API) ---
const playSound = (type: 'success' | 'error') => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      // Ding: Rising pitch
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(1046.5, ctx.currentTime + 0.1); // C6
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } else {
      // Bomb: Low buzzing drop
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(50, ctx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    }
  } catch (e) {
    console.error("Audio play failed", e);
  }
};

export const MatchingGame: React.FC<MatchingGameProps> = ({ words, onComplete }) => {
  const [cards, setCards] = useState<CardType[]>([]);
  const [gameStarted, setGameStarted] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [grade, setGrade] = useState<Grade>('C');
  const [leaderboard, setLeaderboard] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false); // LOCK for rapid clicks
  const [showPenaltyOverlay, setShowPenaltyOverlay] = useState(false); // Global penalty indicator
  
  const timerRef = useRef<number | null>(null);

  // S-Rank Threshold: 3 seconds per word pair (e.g. 8 words = 24s)
  const targetTime = words.length * 3;

  // Initialize Game
  useEffect(() => {
    startNewGame();
    const saved = localStorage.getItem('vocab-quest-leaderboard');
    if (saved) {
      setLeaderboard(JSON.parse(saved));
    }
    return () => stopTimer();
  }, []);

  const startNewGame = () => {
    const gameCards: CardType[] = [];
    words.forEach(w => {
      gameCards.push({ id: `${w.id}-w`, content: w.word, type: 'word', pairId: w.id, state: 'idle' });
      gameCards.push({ id: `${w.id}-d`, content: w.translation, type: 'definition', pairId: w.id, state: 'idle' });
    });
    
    setCards(gameCards.sort(() => Math.random() - 0.5));
    setGameStarted(true);
    setGameOver(false);
    setTimeElapsed(0);
    setShowPenaltyOverlay(false);
    setIsProcessing(false);
    startTimer();
  };

  const startTimer = () => {
    stopTimer();
    timerRef.current = window.setInterval(() => {
      setTimeElapsed(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCardClick = (clickedIndex: number) => {
    if (gameOver || isProcessing) return; // Block clicks if processing
    
    const clickedCard = cards[clickedIndex];
    if (clickedCard.state !== 'idle') return;

    const selectedIndex = cards.findIndex(c => c.state === 'selected');

    if (selectedIndex === -1) {
      // First selection
      const newCards = [...cards];
      newCards[clickedIndex].state = 'selected';
      setCards(newCards);
    } else {
      // Second selection - LOCK INPUT
      setIsProcessing(true);
      
      const firstCard = cards[selectedIndex];
      const newCards = [...cards];
      newCards[clickedIndex].state = 'selected';
      setCards(newCards);

      if (firstCard.pairId === clickedCard.pairId) {
        // MATCH
        playSound('success');
        setTimeout(() => {
          setCards(prev => prev.map(c => 
            c.id === firstCard.id || c.id === clickedCard.id 
              ? { ...c, state: 'matched' } 
              : c
          ));
          checkWinCondition();
          setIsProcessing(false); // Unlock
        }, 300);
      } else {
        // MISMATCH
        playSound('error');
        // Apply Penalty
        setTimeElapsed(prev => prev + 3);
        
        // Trigger Global Visuals
        setShowPenaltyOverlay(true);
        setTimeout(() => setShowPenaltyOverlay(false), 800);
        
        setTimeout(() => {
          setCards(prev => prev.map(c => 
            c.id === firstCard.id || c.id === clickedCard.id 
              ? { ...c, state: 'error' } 
              : c
          ));
          
          setTimeout(() => {
            setCards(prev => prev.map(c => 
              c.state === 'error' ? { ...c, state: 'idle' } : c
            ));
            setIsProcessing(false); // Unlock after all animations
          }, 800);
        }, 300);
      }
    }
  };

  const checkWinCondition = () => {
    setTimeout(() => {
      setCards(prev => {
        const allMatched = prev.every(c => c.state === 'matched');
        if (allMatched) {
          handleGameEnd();
        }
        return prev;
      });
    }, 500);
  };

  const handleGameEnd = () => {
    stopTimer();
    setGameOver(true);
    
    const timePerWord = timeElapsed / words.length;
    let calculatedGrade: Grade = 'C';
    // Strict grading based on 3s per word average
    if (timeElapsed <= targetTime) calculatedGrade = 'S';
    else if (timeElapsed <= targetTime * 1.5) calculatedGrade = 'A';
    else if (timeElapsed <= targetTime * 2.5) calculatedGrade = 'B';
    
    setGrade(calculatedGrade);

    if (calculatedGrade === 'S') {
      const newLeaderboard = [...leaderboard, timeElapsed].sort((a, b) => a - b).slice(0, 3);
      setLeaderboard(newLeaderboard);
      localStorage.setItem('vocab-quest-leaderboard', JSON.stringify(newLeaderboard));
    }
  };

  const getCardStyle = (state: CardType['state']) => {
    switch (state) {
      case 'selected':
        return 'bg-indigo-600 text-white border-indigo-700 shadow-inner scale-95 ring-4 ring-indigo-200';
      case 'matched':
        return 'bg-green-500 border-green-600 opacity-0 scale-125 pointer-events-none transition-all duration-500';
      case 'error':
        return 'bg-slate-800 text-white border-slate-900 animate-shake';
      default:
        return 'bg-white text-slate-700 border-b-4 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 active:border-b-0 active:translate-y-1';
    }
  };

  const renderParticles = () => (
    <>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none animate-ping opacity-50">
        <Sparkles className="text-yellow-300" size={48} />
      </div>
      <div className="absolute top-0 right-0 animate-bounce text-pink-400"><Flower size={20}/></div>
      <div className="absolute bottom-0 left-0 animate-bounce text-blue-400 delay-100"><Star size={20}/></div>
    </>
  );

  if (gameOver) {
    const isPass = grade === 'S';
    
    return (
      <div className="max-w-md mx-auto bg-white rounded-3xl p-8 shadow-2xl text-center space-y-6 animate-in zoom-in duration-300 border-4 border-indigo-100">
        <div className="relative inline-block">
          {isPass ? (
             <Trophy size={80} className="text-yellow-400 mx-auto drop-shadow-lg animate-bounce" />
          ) : (
             <div className="text-6xl mx-auto mb-2">🐢</div>
          )}
        </div>
        
        <div>
          <h2 className="text-3xl font-black text-slate-800 uppercase tracking-wide">
            {isPass ? "Stage Clear!" : "Too Slow!"}
          </h2>
          <p className="text-slate-400 mt-2">Time: {formatTime(timeElapsed)}</p>
          <p className="text-sm font-bold text-indigo-500 mt-1">Goal: &lt; {formatTime(targetTime)}</p>
        </div>

        <div className="flex justify-center items-center gap-2 py-4 bg-slate-50 rounded-2xl">
          <span className="text-2xl font-bold text-slate-600">Rank:</span>
          <span className={`text-6xl font-black ${
            grade === 'S' ? 'text-yellow-500 drop-shadow-[0_2px_0_rgba(0,0,0,0.2)] scale-110' : 
            grade === 'A' ? 'text-purple-500' : 
            grade === 'B' ? 'text-blue-500' : 'text-slate-400'
          }`}>
            {grade}
          </span>
        </div>

        {!isPass && (
          <div className="p-3 bg-red-50 text-red-600 text-sm font-bold rounded-lg animate-pulse">
            Must achieve S-Rank to proceed!
          </div>
        )}

        {/* Mini Leaderboard */}
        <div className="bg-slate-50 rounded-xl p-4 text-left">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Medal size={14} /> Local Legends (S-Rank)
          </h3>
          <div className="space-y-2">
            {leaderboard.length === 0 ? <p className="text-xs text-slate-400 italic">No records yet...</p> : null}
            {leaderboard.map((time, idx) => (
              <div key={idx} className="flex justify-between text-sm font-bold text-slate-600 border-b border-slate-100 pb-1 last:border-0">
                <span>#{idx + 1}</span>
                <span className="font-mono">{formatTime(time)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button 
            onClick={startNewGame}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold transition-colors ${
              !isPass ? 'col-span-2 bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <RotateCcw size={20} /> Retry
          </button>
          
          {isPass && (
            <button 
              onClick={() => onComplete(100)}
              className="flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg hover:shadow-xl transition-all animate-pulse"
            >
              Next <Star size={20} className="fill-current" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto relative">
      {/* Global Penalty Overlay */}
      {showPenaltyOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
           <div className="bg-red-500/90 text-white p-8 rounded-3xl shadow-2xl animate-penalty-pop flex flex-col items-center backdrop-blur-sm border-4 border-white transform">
              <Bomb size={64} className="mb-2 animate-bounce" />
              <span className="text-6xl font-black tracking-tighter">+3s</span>
           </div>
        </div>
      )}

      {/* Header Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex justify-between items-center sticky top-0 z-10">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            Connection Day
          </h2>
          <p className="text-xs font-bold text-indigo-500 bg-indigo-50 px-2 py-1 rounded-md inline-block mt-1">
            Goal: S-Rank (&lt; {formatTime(targetTime)})
          </p>
        </div>
        
        <div className={`flex items-center gap-3 px-4 py-2 rounded-xl font-mono font-bold text-xl shadow-inner transition-colors duration-300 ${
          showPenaltyOverlay ? 'bg-red-100 text-red-600 scale-110' : 'bg-indigo-50 text-indigo-700'
        }`}>
           <Timer className={`${timeElapsed > targetTime ? 'text-red-500 animate-pulse' : 'text-indigo-500'}`} />
           {formatTime(timeElapsed)}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-20">
        {cards.map((card, index) => {
           const isMatched = card.state === 'matched';
           
           return (
            <button
              key={card.id}
              onClick={() => handleCardClick(index)}
              disabled={card.state === 'matched'}
              className={`
                relative h-28 sm:h-32 p-3 rounded-xl font-bold text-lg md:text-xl flex items-center justify-center text-center transition-all duration-200
                shadow-sm select-none break-words leading-tight overflow-hidden
                ${getCardStyle(card.state)}
              `}
            >
              {isMatched ? (
                <div className="relative">
                  <Check size={40} className="text-white relative z-10" />
                  {renderParticles()}
                </div>
              ) : (
                <span>{card.content}</span>
              )}
            </button>
          );
        })}
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-6px) rotate(-5deg); }
          50% { transform: translateX(6px) rotate(5deg); }
          75% { transform: translateX(-6px) rotate(-5deg); }
        }
        .animate-shake { animation: shake 0.4s ease-in-out; }
        
        @keyframes penalty-pop {
           0% { transform: scale(0.5); opacity: 0; }
           50% { transform: scale(1.2); opacity: 1; }
           100% { transform: scale(1); opacity: 0; }
        }
        .animate-penalty-pop { animation: penalty-pop 0.8s ease-out forwards; }
      `}</style>
    </div>
  );
};
