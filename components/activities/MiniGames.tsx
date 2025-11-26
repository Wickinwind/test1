import React, { useState, useEffect } from 'react';
import { WordItem } from '../../types';
import { playWordPronunciation, playAudioData } from '../../services/geminiService';
import { Volume2, CheckCircle, XCircle, ArrowRight, Type, HelpCircle, Eye, AlignLeft, MousePointer, Hash } from 'lucide-react';

interface GameProps {
  words: WordItem[];
  onComplete: (score: number) => void;
}

// 1. Flashcards (Classic Study)
export const FlashcardsGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const handleNext = () => {
    setFlipped(false);
    if (index < words.length - 1) setIndex(prev => prev + 1);
    else onComplete(100);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-800">Flashcard Study</h2>
        <p className="text-slate-500">Tap card to flip. {index + 1}/{words.length}</p>
      </div>
      <div 
        onClick={() => setFlipped(!flipped)}
        className="w-full max-w-sm h-80 perspective-1000 cursor-pointer group"
      >
        <div className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${flipped ? 'rotate-y-180' : ''}`}>
           {/* Front */}
           <div className="absolute inset-0 backface-hidden bg-white border-2 border-indigo-100 rounded-3xl shadow-xl flex flex-col items-center justify-center p-6 space-y-4">
              <div className="text-6xl">{words[index].emoji}</div>
              <h3 className="text-4xl font-black text-slate-800">{words[index].word}</h3>
              <p className="text-slate-400 font-mono">{words[index].phonetic}</p>
           </div>
           {/* Back */}
           <div className="absolute inset-0 backface-hidden rotate-y-180 bg-indigo-600 text-white rounded-3xl shadow-xl flex flex-col items-center justify-center p-6 text-center space-y-4">
              <p className="text-2xl font-bold">{words[index].translation}</p>
              <p className="italic opacity-90">"{words[index].definition}"</p>
              <button 
                onClick={(e) => { e.stopPropagation(); playWordPronunciation(words[index].word); }}
                className="p-3 bg-white/20 rounded-full hover:bg-white/30"
              >
                <Volume2 />
              </button>
           </div>
        </div>
      </div>
      <button onClick={handleNext} className="px-8 py-3 bg-indigo-600 text-white rounded-full font-bold shadow-lg hover:bg-indigo-700">
        {index === words.length - 1 ? "Finish" : "Next Card"}
      </button>
      <style>{`.perspective-1000 { perspective: 1000px; } .transform-style-3d { transform-style: preserve-3d; } .backface-hidden { backface-visibility: hidden; } .rotate-y-180 { transform: rotateY(180deg); }`}</style>
    </div>
  );
};

// 2. QuizMaster (Multiple Choice)
export const QuizMasterGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  
  const current = words[qIndex];
  const options = React.useMemo(() => [current.translation, ...current.distractors].sort(() => Math.random() - 0.5), [current]);

  const handleAnswer = (opt: string) => {
    if (selected) return;
    setSelected(opt);
    if (opt === current.translation) setScore(s => s + 1);
    
    setTimeout(() => {
      setSelected(null);
      if (qIndex < words.length - 1) setQIndex(prev => prev + 1);
      else onComplete(Math.round((score + (opt === current.translation ? 1 : 0)) / words.length * 100));
    }, 1000);
  };

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold flex items-center justify-center gap-2"><HelpCircle className="text-indigo-600"/> Quiz Master</h2>
        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
          <div className="bg-indigo-600 h-full transition-all" style={{ width: `${(qIndex / words.length) * 100}%` }}></div>
        </div>
      </div>
      
      <div className="bg-white p-8 rounded-3xl shadow-lg text-center space-y-4">
        <div className="text-5xl">{current.emoji}</div>
        <h3 className="text-3xl font-black text-slate-800">{current.word}</h3>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleAnswer(opt)}
            disabled={!!selected}
            className={`
              p-4 rounded-xl font-bold text-lg transition-all border-2
              ${selected === opt 
                ? (opt === current.translation ? 'bg-green-100 border-green-500 text-green-700' : 'bg-red-100 border-red-500 text-red-700')
                : (selected && opt === current.translation ? 'bg-green-100 border-green-500 text-green-700' : 'bg-white border-slate-200 hover:border-indigo-400')
              }
            `}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};

// 3. SpellingBee (Input)
export const SpellingBeeGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<'none'|'correct'|'wrong'>('none');
  const [showHint, setShowHint] = useState(false);

  const current = words[index];

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim().toLowerCase() === current.word.toLowerCase()) {
      setFeedback('correct');
      setTimeout(() => {
        setFeedback('none');
        setInput('');
        setShowHint(false);
        if (index < words.length - 1) setIndex(prev => prev + 1);
        else onComplete(100);
      }, 1000);
    } else {
      setFeedback('wrong');
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6 text-center">
      <h2 className="text-2xl font-bold text-slate-800 flex items-center justify-center gap-2"><Type /> Spelling Bee</h2>
      <div className="bg-white p-8 rounded-3xl shadow-lg space-y-6">
        <button onClick={() => playWordPronunciation(current.word)} className="p-4 bg-indigo-100 text-indigo-600 rounded-full mx-auto block hover:bg-indigo-200">
          <Volume2 size={32} />
        </button>
        <p className="text-slate-500 italic">"{current.definition}"</p>
        
        <form onSubmit={check} className="space-y-4">
          <input 
            type="text" 
            value={input}
            onChange={e => setInput(e.target.value)}
            className={`w-full text-center text-2xl font-bold p-3 border-b-4 outline-none ${feedback === 'wrong' ? 'border-red-500 bg-red-50' : 'border-indigo-200 focus:border-indigo-500'}`}
            placeholder="Type word..."
            autoFocus
          />
          <button type="submit" className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">Check</button>
        </form>
        {feedback === 'wrong' && <p className="text-red-500 font-bold">Try again!</p>}
        <button onClick={() => setShowHint(true)} className="text-sm text-slate-400 hover:text-indigo-500 underline">Need a hint?</button>
        {showHint && <p className="text-indigo-600 font-mono tracking-widest">{current.word.replace(/[a-z]/g, '_ ')}</p>}
      </div>
    </div>
  );
};

// 4. ClozeBlitz (Fill Blank)
export const ClozeBlitzGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [index, setIndex] = useState(0);
  const current = words[index];
  
  // Use distractors from other words for variety
  const options = React.useMemo(() => {
    const others = words.filter(w => w.id !== current.id).map(w => w.word).sort(() => Math.random() - 0.5).slice(0, 3);
    return [current.word, ...others].sort(() => Math.random() - 0.5);
  }, [current, words]);

  const handleSelect = (opt: string) => {
    if (opt === current.word) {
      if (index < words.length - 1) setIndex(prev => prev + 1);
      else onComplete(100);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h2 className="text-2xl font-bold text-center text-slate-800">Cloze Blitz</h2>
      <div className="bg-white p-8 rounded-3xl shadow-lg border-l-4 border-indigo-500">
        <p className="text-2xl font-medium leading-relaxed text-slate-700">
          {current.clozeSentence.split('____').map((part, i, arr) => (
            <React.Fragment key={i}>
              {part}
              {i < arr.length - 1 && <span className="inline-block w-24 border-b-2 border-indigo-300 mx-1"></span>}
            </React.Fragment>
          ))}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {options.map((opt, i) => (
          <button key={i} onClick={() => handleSelect(opt)} className="p-4 bg-white border-2 border-slate-200 hover:border-indigo-500 hover:bg-indigo-50 rounded-xl font-bold text-lg text-slate-700">
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};

// 5. AudioGym (Listening)
export const AudioGymGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [index, setIndex] = useState(0);
  const current = words[index];
  
  useEffect(() => {
    if (current.contextAudioData) playAudioData(current.contextAudioData);
    else playWordPronunciation(current.word);
  }, [index, current]);

  const handleSelect = (translation: string) => {
    if (translation === current.translation) {
      if (index < words.length - 1) setIndex(prev => prev + 1);
      else onComplete(100);
    }
  };

  const options = React.useMemo(() => [current.translation, ...current.distractors].sort(() => Math.random() - 0.5), [current]);

  return (
    <div className="max-w-xl mx-auto space-y-8 text-center">
      <h2 className="text-2xl font-bold text-slate-800 flex items-center justify-center gap-2"><Volume2 /> Audio Gym</h2>
      <button 
        onClick={() => current.contextAudioData ? playAudioData(current.contextAudioData) : playWordPronunciation(current.word)}
        className="w-32 h-32 bg-indigo-600 rounded-full flex items-center justify-center text-white mx-auto shadow-xl hover:scale-105 transition-transform"
      >
        <Volume2 size={48} />
      </button>
      <p className="text-slate-500">Listen and select the meaning</p>
      <div className="grid grid-cols-1 gap-3">
        {options.map((opt, i) => (
          <button key={i} onClick={() => handleSelect(opt)} className="p-4 bg-white border-2 border-slate-200 hover:bg-indigo-50 rounded-xl font-bold text-slate-700">
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};

// 6. TrueOrFalse (Speed)
export const TrueOrFalseGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [index, setIndex] = useState(0);
  const [isMatch, setIsMatch] = useState(true);
  const [displayDef, setDisplayDef] = useState('');

  useEffect(() => {
    const shouldMatch = Math.random() > 0.5;
    setIsMatch(shouldMatch);
    if (shouldMatch) {
      setDisplayDef(words[index].definition);
    } else {
      const other = words[(index + 1) % words.length];
      setDisplayDef(other.definition);
    }
  }, [index, words]);

  const handleAnswer = (answer: boolean) => {
    if (answer === isMatch) {
      if (index < words.length - 1) setIndex(prev => prev + 1);
      else onComplete(100);
    } else {
      // Penalty or shake effect could go here
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-8 text-center">
      <h2 className="text-2xl font-bold text-slate-800">True or False?</h2>
      <div className="bg-white p-8 rounded-3xl shadow-lg space-y-4">
        <h3 className="text-3xl font-black text-indigo-600">{words[index].word}</h3>
        <div className="w-full h-px bg-slate-200"></div>
        <p className="text-xl text-slate-600 font-medium">"{displayDef}"</p>
      </div>
      <div className="flex gap-4">
        <button onClick={() => handleAnswer(false)} className="flex-1 py-4 bg-red-100 text-red-600 rounded-2xl font-black text-xl hover:bg-red-200">FALSE</button>
        <button onClick={() => handleAnswer(true)} className="flex-1 py-4 bg-green-100 text-green-600 rounded-2xl font-black text-xl hover:bg-green-200">TRUE</button>
      </div>
    </div>
  );
};

// 7. EmojiCode (Visual)
export const EmojiCodeGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [index, setIndex] = useState(0);
  const current = words[index];
  
  const options = React.useMemo(() => {
    const others = words.filter(w => w.id !== current.id).map(w => w.word).sort(() => Math.random() - 0.5).slice(0, 3);
    return [current.word, ...others].sort(() => Math.random() - 0.5);
  }, [current, words]);

  const handleSelect = (opt: string) => {
    if (opt === current.word) {
      if (index < words.length - 1) setIndex(prev => prev + 1);
      else onComplete(100);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-8 text-center">
      <h2 className="text-2xl font-bold text-slate-800"><Eye className="inline"/> Emoji Code</h2>
      <div className="bg-white p-12 rounded-[3rem] shadow-xl">
        <span className="text-9xl animate-bounce block">{current.emoji}</span>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {options.map((opt, i) => (
          <button key={i} onClick={() => handleSelect(opt)} className="p-4 bg-white border-2 border-slate-200 hover:bg-indigo-50 hover:border-indigo-500 rounded-xl font-bold text-lg text-slate-700">
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};

// 8. SentenceBuilder (Syntax)
export const SentenceBuilderGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [index, setIndex] = useState(0);
  const current = words[index];
  const [userSentence, setUserSentence] = useState<string[]>([]);
  
  // Strip markdown ** ** for this game
  const cleanSentence = current.contextSentence.replace(/\*\*/g, '');
  const wordPool = React.useMemo(() => cleanSentence.split(' ').sort(() => Math.random() - 0.5), [cleanSentence]);
  
  const handleWordClick = (word: string, i: number) => {
    setUserSentence([...userSentence, word]);
    // Simplification: remove from pool visually (not implemented for brevity, assume pool remains or handle logic)
  };

  const check = () => {
    if (userSentence.join(' ') === cleanSentence) {
      if (index < words.length - 1) {
        setIndex(prev => prev + 1);
        setUserSentence([]);
      } else {
        onComplete(100);
      }
    } else {
       setUserSentence([]); // Reset on wrong
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-center text-slate-800"><AlignLeft className="inline"/> Sentence Builder</h2>
      
      <div className="bg-indigo-50 min-h-[100px] p-6 rounded-2xl border-2 border-dashed border-indigo-200 flex flex-wrap gap-2">
        {userSentence.map((w, i) => (
          <span key={i} className="px-3 py-1 bg-white rounded shadow text-slate-800 font-bold">{w}</span>
        ))}
        {userSentence.length === 0 && <span className="text-slate-400">Tap words to build the sentence...</span>}
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        {wordPool.map((w, i) => (
          <button 
            key={i} 
            onClick={() => handleWordClick(w, i)}
            className="px-4 py-2 bg-white border border-slate-200 rounded-lg font-medium hover:bg-slate-100 shadow-sm"
          >
            {w}
          </button>
        ))}
      </div>
      
      <div className="flex justify-center gap-4">
        <button onClick={() => setUserSentence([])} className="text-slate-500 underline">Reset</button>
        <button onClick={check} className="px-8 py-2 bg-indigo-600 text-white rounded-full font-bold">Check</button>
      </div>
    </div>
  );
};

// 9. DefinitionHunter (Reverse Lookup)
export const DefinitionHunterGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [index, setIndex] = useState(0);
  const current = words[index];
  
  const options = React.useMemo(() => {
    const others = words.filter(w => w.id !== current.id).map(w => w.word).sort(() => Math.random() - 0.5).slice(0, 3);
    return [current.word, ...others].sort(() => Math.random() - 0.5);
  }, [current, words]);

  const handleSelect = (opt: string) => {
    if (opt === current.word) {
      if (index < words.length - 1) setIndex(prev => prev + 1);
      else onComplete(100);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-8 text-center">
      <h2 className="text-2xl font-bold text-slate-800">Definition Hunter</h2>
      <div className="bg-orange-50 p-8 rounded-3xl shadow-sm border border-orange-100">
        <p className="text-xl font-serif text-slate-800 italic">"{current.definition}"</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {options.map((opt, i) => (
          <button key={i} onClick={() => handleSelect(opt)} className="p-4 bg-white border-2 border-slate-200 hover:bg-indigo-50 hover:border-indigo-500 rounded-xl font-bold text-lg text-slate-700">
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};

// 10. WordBubble (Visual Reaction)
export const WordBubbleGame: React.FC<GameProps> = ({ words, onComplete }) => {
  const [index, setIndex] = useState(0);
  const current = words[index];
  
  const options = React.useMemo(() => [current.translation, ...current.distractors].sort(() => Math.random() - 0.5), [current]);

  const handleSelect = (opt: string) => {
    if (opt === current.translation) {
      if (index < words.length - 1) setIndex(prev => prev + 1);
      else onComplete(100);
    }
  };

  return (
    <div className="max-w-2xl mx-auto h-[60vh] relative overflow-hidden bg-sky-50 rounded-3xl border-4 border-sky-100 flex flex-col items-center justify-between p-6">
      <h2 className="text-xl font-bold text-sky-800 z-10">Pop the correct bubble!</h2>
      
      {/* Floating Word */}
      <div className="absolute top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-bounce">
        <div className="bg-white px-6 py-3 rounded-full shadow-lg border-2 border-indigo-200">
          <span className="text-3xl font-black text-slate-800">{current.word}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full z-10 mt-auto">
        {options.map((opt, i) => (
          <button 
            key={i} 
            onClick={() => handleSelect(opt)}
            className="aspect-square rounded-full bg-white/80 backdrop-blur border-2 border-sky-200 hover:bg-sky-200 hover:scale-110 transition-all flex items-center justify-center p-2 text-center shadow-lg text-sm font-bold text-slate-700"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};
