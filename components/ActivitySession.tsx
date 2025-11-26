import React, { useState, useEffect } from 'react';
import { StudyPlan, DayId } from '../types';
import { X, Trophy, RefreshCcw, PartyPopper, CheckCircle } from 'lucide-react';
import { SceneAnimation } from './activities/SceneAnimation';
import { MatchingGame } from './activities/MatchingGame';
import { SpeedReview } from './activities/SpeedReview';

interface ActivitySessionProps {
  dayId: DayId;
  plan: StudyPlan;
  onComplete: () => void;
  onExit: () => void;
}

// --- Final Celebration Component ---
const FinalCelebration: React.FC<{ score: number; onFinish: () => void }> = ({ score, onFinish }) => {
  const [particles, setParticles] = useState<Array<{ id: number; char: string; left: number; delay: number; duration: number }>>([]);

  useEffect(() => {
    const items = ['💎', '🌹', '🎉', '✨', '🏆', '💖'];
    const newParticles = Array.from({ length: 50 }).map((_, i) => ({
      id: i,
      char: items[Math.floor(Math.random() * items.length)],
      left: Math.random() * 100,
      delay: Math.random() * 2,
      duration: 3 + Math.random() * 4,
    }));
    setParticles(newParticles);
  }, []);

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-fuchsia-900 z-50 flex flex-col items-center justify-center p-4 overflow-hidden text-center text-white font-sans">
      {/* Particle Rain */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute top-[-10%] text-4xl animate-fall opacity-80"
          style={{
            left: `${p.left}%`,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        >
          {p.char}
        </div>
      ))}

      <div className="z-10 animate-in zoom-in duration-700 space-y-8 max-w-2xl bg-white/10 backdrop-blur-md p-8 md:p-12 rounded-[3rem] border border-white/20 shadow-2xl relative">
        {/* Glowing Background Effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/20 to-pink-500/20 rounded-[3rem] blur-xl -z-10"></div>

        <div className="space-y-4">
          <div className="inline-block animate-bounce mb-2">
            <span className="text-8xl filter drop-shadow-lg">🤩</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-orange-300 to-pink-300 drop-shadow-sm tracking-tight leading-tight">
            WOW, AWESOME!
          </h1>
          
          <p className="text-2xl md:text-3xl font-bold text-indigo-100 mt-4">
            You're awesome!
          </p>
        </div>

        <div className="bg-black/20 p-6 rounded-2xl border border-white/10 backdrop-blur-sm transform rotate-1 hover:rotate-0 transition-transform duration-300">
           <h2 className="text-xl font-bold text-yellow-300 uppercase tracking-widest mb-2 flex items-center justify-center gap-2">
             <Trophy size={24} /> Course Summary
           </h2>
           <p className="text-lg text-white/90">
             You have completed all the courses!
           </p>
           <div className="mt-4 flex justify-center items-center gap-4 text-3xl font-black">
              <div className="flex flex-col items-center">
                 <span className="text-sm text-indigo-200 font-normal uppercase">Final Score</span>
                 <span className="text-green-400">{score}</span>
              </div>
              <div className="w-px h-12 bg-white/20"></div>
              <div className="flex flex-col items-center">
                 <span className="text-sm text-indigo-200 font-normal uppercase">Status</span>
                 <span className="text-yellow-400 flex items-center gap-1"><CheckCircle size={24}/> 100%</span>
              </div>
           </div>
        </div>
        
        <div className="pt-4">
          <button 
            onClick={onFinish}
            className="group relative px-12 py-5 bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-300 hover:to-orange-400 text-white text-xl font-bold rounded-full shadow-[0_10px_20px_rgba(255,165,0,0.4)] transform transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-3 mx-auto overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/20 group-hover:translate-x-full transition-transform duration-500 transform -skew-x-12 -translate-x-full"></div>
            <PartyPopper size={28} className="animate-wiggle" />
            Collect Your Reward
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(360deg); opacity: 0; }
        }
        .animate-fall { animation-name: fall; animation-timing-function: linear; animation-iteration-count: infinite; }
        
        @keyframes wiggle {
           0%, 100% { transform: rotate(-10deg); }
           50% { transform: rotate(10deg); }
        }
        .animate-wiggle { animation: wiggle 1s ease-in-out infinite; }
      `}</style>
    </div>
  );
};

export const ActivitySession: React.FC<ActivitySessionProps> = ({ dayId, plan, onComplete, onExit }) => {
  const [completed, setCompleted] = useState(false);
  const [score, setScore] = useState(0);

  const handleActivityComplete = (finalScore: number) => {
    setScore(finalScore);
    setCompleted(true);
  };

  // Find the activity type for this specific day
  const activityConfig = plan.schedule?.find(d => d.dayId === dayId);
  const activityType = activityConfig?.type;

  const renderActivity = () => {
    if (!activityType) return <div>Activity not found</div>;

    switch (activityType) {
      case 'SCENE_ANIMATION': return <SceneAnimation words={plan.words} onComplete={() => handleActivityComplete(100)} />;
      case 'MATCHING_GAME': return <MatchingGame words={plan.words} onComplete={handleActivityComplete} />;
      case 'SPEED_REVIEW': return <SpeedReview words={plan.words} onComplete={handleActivityComplete} />;
      default: return <div>Unknown Activity Type</div>;
    }
  };

  if (completed) {
    // Special Celebration for the Final Day (Day 3)
    if (dayId === 3) {
      return <FinalCelebration score={score} onFinish={onComplete} />;
    }

    // Standard Completion for other days
    return (
      <div className="fixed inset-0 bg-indigo-900 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center space-y-6 shadow-2xl animate-in fade-in zoom-in duration-300">
          <div className="inline-flex items-center justify-center p-6 bg-yellow-100 rounded-full text-yellow-500 mb-2">
            <Trophy size={64} className="fill-current animate-bounce" />
          </div>
          <h2 className="text-3xl font-black text-slate-800">Day {dayId} Complete!</h2>
          <p className="text-xl text-slate-600">Great job! You scored {Math.round(score)} points.</p>
          
          <div className="pt-6 space-y-3">
            <button 
              onClick={onComplete}
              className="w-full py-4 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-lg shadow-lg transition-transform hover:scale-105"
            >
              Continue Journey
            </button>
            <button 
              onClick={() => setCompleted(false)}
              className="w-full py-3 px-6 text-slate-500 hover:text-slate-700 font-semibold flex items-center justify-center gap-2"
            >
              <RefreshCcw size={18} /> Replay
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <div className={`text-white font-bold px-3 py-1 rounded-md ${activityConfig?.color || 'bg-indigo-500'}`}>
            Day {dayId}
          </div>
          <h1 className="text-xl font-bold text-slate-800 hidden md:block">
             {activityConfig?.title || 'Daily Activity'}
          </h1>
        </div>
        <button 
          onClick={onExit}
          className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors"
        >
          <X size={24} />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-4 md:p-8">
          {renderActivity()}
        </div>
      </main>
    </div>
  );
};