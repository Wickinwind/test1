import React, { useState, useEffect, useRef, useCallback } from 'react';
import { WordItem } from '../../types';
import { Play, RefreshCw, Zap, AlertTriangle, Crosshair, Plane } from 'lucide-react';

interface SpeedReviewProps {
  words: WordItem[];
  onComplete: (score: number) => void;
}

interface EnemyPlane {
  id: string; // unique instance id
  wordId: string; // ref to WordItem
  text: string;
  x: number; // percentage 10-90
  y: number; // percentage 0-100
  speed: number;
}

interface Bullet {
  id: string;
  targetId: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  progress: number; // 0 to 1
}

interface Explosion {
  id: string;
  x: number;
  y: number;
}

export const SpeedReview: React.FC<SpeedReviewProps> = ({ words, onComplete }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [enemies, setEnemies] = useState<EnemyPlane[]>([]);
  const [bullets, setBullets] = useState<Bullet[]>([]);
  const [explosions, setExplosions] = useState<Explosion[]>([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);
  
  // Options displayed to the user
  const [options, setOptions] = useState<WordItem[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);

  const TARGET_SCORE = 150;
  const PLAYER_X = 50; // Player is centered at 50%

  // Initialize Game
  const startGame = () => {
    setIsPlaying(true);
    setScore(0);
    setLives(3);
    setGameOver(false);
    setEnemies([]);
    setBullets([]);
    setExplosions([]);
    setIsFrozen(false);
    lastTimeRef.current = performance.now();
    updateOptions([]); // Initialize options
  };

  // Update options based on active enemies
  const updateOptions = useCallback((currentEnemies: EnemyPlane[]) => {
    // If no enemies, fallback to random words
    if (currentEnemies.length === 0) {
      const shuffled = [...words].sort(() => Math.random() - 0.5).slice(0, 4);
      setOptions(shuffled);
      return;
    }

    // Prioritize the lowest enemy (highest Y)
    const sortedEnemies = [...currentEnemies].sort((a, b) => b.y - a.y);
    const primaryTargetId = sortedEnemies[0].wordId;
    const primaryTarget = words.find(w => w.id === primaryTargetId);

    if (!primaryTarget) return;

    // Get 3 distractors
    const distractors = words
      .filter(w => w.id !== primaryTarget.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    
    const newOpts = [primaryTarget, ...distractors].sort(() => Math.random() - 0.5);
    setOptions(newOpts);
  }, [words]);

  // Game Loop
  const animate = (time: number) => {
    if (!isPlaying || gameOver) return;
    
    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;

    // 1. Spawn Enemies
    spawnTimerRef.current += deltaTime;
    // Spawn rate increases slightly as score goes up to maintain pressure
    const spawnRate = Math.max(1000, 2000 - score * 5); 
    
    if (spawnTimerRef.current > spawnRate) {
      const randomWord = words[Math.floor(Math.random() * words.length)];
      // Randomize speed
      const baseSpeed = 0.003 + (Math.random() * 0.004);
      
      const newEnemy: EnemyPlane = {
        id: Date.now().toString() + Math.random(),
        wordId: randomWord.id,
        text: randomWord.word,
        x: 10 + Math.random() * 80, // 10% to 90%
        y: -15, // Start slightly above screen
        speed: baseSpeed + (score * 0.00005) // Progressive difficulty
      };
      
      setEnemies(prev => {
        const updated = [...prev, newEnemy];
        // Only update options if this is the first enemy or significantly changes state
        if (prev.length === 0) updateOptions(updated);
        return updated;
      });
      spawnTimerRef.current = 0;
    }

    // 2. Update Enemies (Movement & Lives)
    setEnemies(prev => {
      const nextEnemies: EnemyPlane[] = [];
      let livesLost = 0;

      prev.forEach(e => {
        e.y += e.speed * deltaTime;
        
        if (e.y > 90) { // Reached bottom (Player position)
          livesLost++;
          // Trigger explosion at bottom
          setExplosions(ex => [...ex, { id: Date.now() + Math.random() + '', x: e.x, y: 90 }]);
        } else {
          nextEnemies.push(e);
        }
      });

      if (livesLost > 0) {
        setLives(l => {
          const newLives = l - livesLost;
          if (newLives <= 0) {
             setGameOver(true);
             setIsPlaying(false);
          }
          return newLives;
        });
        // Force update options if enemies removed
        updateOptions(nextEnemies);
      }

      return nextEnemies;
    });

    // 3. Update Bullets
    setBullets(prev => {
      const nextBullets: Bullet[] = [];
      const hitEnemyIds: string[] = [];

      prev.forEach(b => {
        // Find target enemy to interpolate towards
        // Note: In this simple version, we interpolate to the LAST KNOWN position if enemy is gone,
        // or current position if alive. 
        // To simplify: Bullets move linearly from Start to the Enemy's position at time of firing, 
        // but let's make them "homing" for visual satisfaction.
        
        // Actually, for "bullet hit" logic, we need to know when animation finishes.
        b.progress += 0.05; // Speed of bullet (approx 20 frames to hit)

        if (b.progress >= 1) {
          // Bullet reached destination
          hitEnemyIds.push(b.targetId);
        } else {
          nextBullets.push(b);
        }
      });

      // Handle Hits
      if (hitEnemyIds.length > 0) {
        setEnemies(currentEnemies => {
          const surviving = currentEnemies.filter(e => {
            if (hitEnemyIds.includes(e.id)) {
              // Enemy destroyed
              setScore(s => {
                 const newS = s + 10;
                 if (newS >= TARGET_SCORE) {
                   setGameOver(true);
                   setIsPlaying(false);
                   onComplete(newS);
                 }
                 return newS;
              });
              setExplosions(ex => [...ex, { id: Date.now() + Math.random() + '', x: e.x, y: e.y }]);
              return false; // Remove
            }
            return true;
          });
          
          if (surviving.length !== currentEnemies.length) {
             updateOptions(surviving);
          }
          return surviving;
        });
      }

      return nextBullets;
    });

    // 4. Cleanup Explosions
    setExplosions(prev => {
      // Remove explosions older than 500ms? 
      // Simplified: We rely on CSS animation duration and React key to remount, 
      // but strictly we should clean up state.
      if (prev.length > 5) return prev.slice(prev.length - 5);
      return prev;
    });

    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    if (isPlaying && !gameOver) {
      requestRef.current = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(requestRef.current!);
  }, [isPlaying, gameOver, score]);

  const handleOptionClick = (selectedWord: WordItem) => {
    if (!isPlaying || isFrozen) return;

    // Find if any active enemy matches this word
    // Prioritize the lowest one (highest Y) if multiple exist
    const sortedEnemies = [...enemies].sort((a, b) => b.y - a.y);
    const targetEnemy = sortedEnemies.find(e => e.wordId === selectedWord.id);

    if (targetEnemy) {
      // Fire Bullet!
      const newBullet: Bullet = {
        id: Date.now().toString(),
        targetId: targetEnemy.id,
        startX: PLAYER_X,
        startY: 90, // Player Y position
        currentX: PLAYER_X,
        currentY: 90,
        progress: 0
      };
      setBullets(prev => [...prev, newBullet]);
      
      // Update options immediately to prevent spamming same word? 
      // No, wait for kill.
    } else {
      // Miss! Penalty
      setIsFrozen(true);
      setTimeout(() => setIsFrozen(false), 1500);
    }
  };

  // --- Render Helpers ---

  // Calculate bullet position based on progress
  const getBulletPos = (b: Bullet) => {
    const target = enemies.find(e => e.id === b.targetId);
    if (!target) return { x: b.startX, y: b.startY }; // Should not happen often if synced

    // Linear interpolation
    const x = b.startX + (target.x - b.startX) * b.progress;
    const y = b.startY + (target.y - b.startY) * b.progress;
    return { x, y };
  };

  if (gameOver && score < TARGET_SCORE) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6 animate-in zoom-in">
        <h2 className="text-4xl font-black text-slate-800">Mission Failed!</h2>
        <div className="text-6xl">💥</div>
        <p className="text-xl text-slate-600">Final Score: <span className="font-bold text-indigo-600">{score}</span> / {TARGET_SCORE}</p>
        <button onClick={startGame} className="px-8 py-4 bg-indigo-600 text-white rounded-full font-bold shadow-lg hover:bg-indigo-700 flex gap-2 items-center">
          <RefreshCw size={20} /> Retry Mission
        </button>
      </div>
    );
  }

  if (!isPlaying) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8 text-center">
        <div className="bg-sky-100 p-8 rounded-full text-indigo-600 animate-pulse ring-4 ring-sky-50">
           {/* Simple Plane Icon */}
           <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" className="transform -rotate-45">
             <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
           </svg>
        </div>
        <div>
          <h2 className="text-4xl font-black text-slate-800">Sky Defender</h2>
          <p className="text-slate-500 mt-2 text-lg">Shoot down enemy planes by matching words!</p>
          <div className="flex justify-center gap-4 mt-4 text-sm font-bold text-slate-400">
             <span className="flex items-center gap-1"><Zap size={16} /> 150 Points to Win</span>
             <span className="flex items-center gap-1"><AlertTriangle size={16} /> 3 Lives</span>
          </div>
        </div>
        <button 
          onClick={startGame}
          className="px-12 py-5 bg-indigo-600 text-white text-xl font-bold rounded-full shadow-2xl hover:bg-indigo-700 hover:scale-105 transition-all flex items-center gap-3"
        >
          <Play fill="currentColor" /> Scramble Fighters
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto h-[80vh] flex flex-col relative overflow-hidden bg-sky-300 rounded-3xl shadow-2xl border-4 border-slate-800">
      
      {/* Animated Sky Background */}
      <div className="absolute inset-0 z-0 opacity-50">
        <div className="absolute top-10 left-10 w-32 h-12 bg-white rounded-full blur-xl opacity-60 animate-cloud-1"></div>
        <div className="absolute top-40 right-20 w-48 h-16 bg-white rounded-full blur-xl opacity-70 animate-cloud-2"></div>
        <div className="absolute bottom-60 left-1/3 w-40 h-14 bg-white rounded-full blur-xl opacity-50 animate-cloud-3"></div>
      </div>

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between text-white z-30 font-black text-shadow-sm">
        <div className="text-xl bg-black/20 px-4 py-2 rounded-full backdrop-blur-sm border border-white/20">
           SCORE: {score}
        </div>
        <div className="flex gap-1">
          {[...Array(3)].map((_, i) => (
             // Heart / Life Icon
             <svg key={i} width="24" height="24" viewBox="0 0 24 24" fill={i < lives ? "#ef4444" : "#334155"} className="drop-shadow-md">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
             </svg>
          ))}
        </div>
      </div>

      {/* Freeze Overlay */}
      {isFrozen && (
        <div className="absolute inset-0 z-40 bg-red-500/10 flex items-center justify-center backdrop-blur-[2px]">
           <div className="bg-red-600 text-white px-8 py-4 rounded-2xl font-black text-3xl rotate-12 shadow-2xl border-4 border-white flex items-center gap-3 animate-bounce">
              <AlertTriangle size={32} /> JAMMED!
           </div>
        </div>
      )}

      {/* Game Area */}
      <div className="relative flex-1 z-10" ref={containerRef}>
        
        {/* Bullets */}
        {bullets.map(b => {
          const pos = getBulletPos(b);
          return (
            <div 
              key={b.id}
              className="absolute w-3 h-6 bg-yellow-400 rounded-full shadow-[0_0_10px_rgba(250,204,21,0.8)] z-20"
              style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)' }}
            />
          );
        })}

        {/* Player Plane */}
        <div 
           className="absolute bottom-4 z-20 transition-all duration-100"
           style={{ left: `${PLAYER_X}%`, transform: 'translateX(-50%)' }}
        >
           {/* Fighter Jet SVG */}
           <svg width="80" height="80" viewBox="0 0 24 24" fill="#4f46e5" className="drop-shadow-2xl">
             <path stroke="#fff" strokeWidth="1" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
             {/* Engine glow */}
             <circle cx="12" cy="20" r="4" fill="#fbbf24" className="animate-pulse" opacity="0.6" />
           </svg>
        </div>

        {/* Enemy Planes */}
        {enemies.map(e => (
          <div
            key={e.id}
            className="absolute flex flex-col items-center justify-center transform -translate-x-1/2"
            style={{ left: `${e.x}%`, top: `${e.y}%` }}
          >
            {/* Enemy Plane SVG (Rotated 180) */}
            <svg width="60" height="60" viewBox="0 0 24 24" fill="#dc2626" className="transform rotate-180 drop-shadow-xl">
               <path stroke="#7f1d1d" strokeWidth="1" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
            </svg>
            {/* Word Banner */}
            <div className="mt-[-10px] bg-white/95 px-3 py-1 rounded-md shadow-md text-xs font-bold text-slate-900 whitespace-nowrap z-10 border border-slate-300">
               {e.text}
            </div>
          </div>
        ))}
        
        {/* Explosions */}
        {explosions.map(ex => (
           <div 
             key={ex.id}
             className="absolute pointer-events-none animate-explosion z-50"
             style={{ left: `${ex.x}%`, top: `${ex.y}%`, transform: 'translate(-50%, -50%)' }}
           >
              <div className="relative">
                 <div className="absolute inset-0 bg-orange-500 rounded-full blur-md opacity-80 w-16 h-16 animate-ping"></div>
                 <div className="absolute inset-0 bg-yellow-300 rounded-full w-10 h-10 animate-ping delay-75"></div>
              </div>
           </div>
        ))}
      </div>

      {/* Controls Area */}
      <div className="bg-slate-800 p-3 grid grid-cols-2 gap-3 z-30 border-t-4 border-slate-700">
        {options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleOptionClick(opt)}
            disabled={isFrozen}
            className={`
              relative p-4 rounded-xl font-bold transition-all text-sm md:text-base shadow-[0_4px_0_rgba(0,0,0,0.3)] active:shadow-none active:translate-y-1
              flex items-center justify-center gap-2 overflow-hidden group
              ${isFrozen ? 'bg-slate-600 text-slate-400 border-slate-700 cursor-not-allowed' : 'bg-slate-700 hover:bg-indigo-600 text-white border-slate-900'}
            `}
          >
            <Crosshair size={16} className="opacity-50 group-hover:opacity-100 transition-opacity" />
            <span className="z-10">{opt.translation}</span>
          </button>
        ))}
      </div>

      <style>{`
        @keyframes cloud-1 { from { transform: translateX(-100px); } to { transform: translateX(400px); } }
        @keyframes cloud-2 { from { transform: translateX(200px); } to { transform: translateX(-200px); } }
        @keyframes cloud-3 { from { transform: translateX(-50px); } to { transform: translateX(100px); } }
        
        .animate-cloud-1 { animation: cloud-1 60s linear infinite alternate; }
        .animate-cloud-2 { animation: cloud-2 45s linear infinite alternate; }
        .animate-cloud-3 { animation: cloud-3 50s linear infinite alternate; }
        
        @keyframes explosion-fade {
          0% { transform: scale(0.5); opacity: 1; }
          100% { transform: scale(2); opacity: 0; }
        }
        .animate-explosion { animation: explosion-fade 0.4s ease-out forwards; }
      `}</style>
    </div>
  );
};