import React, { useState } from 'react';
import { WordItem, LogicScenario } from '../../types';
import { Compass, CheckCircle, XCircle, ArrowRight } from 'lucide-react';

interface ScenarioQuestProps {
  words: WordItem[];
  scenarios?: LogicScenario[];
  onComplete: (score: number) => void;
}

export const ScenarioQuest: React.FC<ScenarioQuestProps> = ({ words, scenarios, onComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);

  // Fallback if no scenarios generated (should not happen with new prompt)
  const currentScenario = scenarios?.[currentIndex] || {
    situation: "Scenario generation failed. Please regenerate the plan.",
    options: [{ text: "Skip", isCorrect: true, feedback: "" }]
  };

  const handleSelect = (index: number) => {
    if (revealed) return;
    setSelectedOption(index);
    setRevealed(true);

    if (currentScenario.options[index].isCorrect) {
      setScore(s => s + 1);
    }
  };

  const handleNext = () => {
    if (scenarios && currentIndex < scenarios.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setRevealed(false);
      setSelectedOption(null);
    } else {
      onComplete(score * 20); // Rough scoring
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center justify-center gap-2">
          <Compass className="text-indigo-600" />
          Logic Quest
        </h2>
        <p className="text-slate-500">What would you do? Choose the logical action.</p>
        <div className="mt-2 text-sm text-slate-400">Scenario {currentIndex + 1} of {scenarios?.length || 0}</div>
      </div>

      {/* Scenario Card */}
      <div className="bg-white rounded-3xl p-8 shadow-xl border-t-4 border-indigo-500 min-h-[200px] flex items-center justify-center text-center">
         <p className="text-2xl font-medium text-slate-800 leading-relaxed">
           "{currentScenario.situation}"
         </p>
      </div>

      {/* Options */}
      <div className="grid gap-4">
        {currentScenario.options.map((opt, i) => {
          let stateStyles = "bg-white border-2 border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-slate-50";
          
          if (revealed) {
            if (opt.isCorrect) {
              stateStyles = "bg-green-50 border-green-500 text-green-700";
            } else if (selectedOption === i) {
              stateStyles = "bg-red-50 border-red-500 text-red-700 opacity-60";
            } else {
              stateStyles = "bg-slate-50 border-slate-100 text-slate-400";
            }
          }

          return (
            <button
              key={i}
              onClick={() => handleSelect(i)}
              disabled={revealed}
              className={`
                w-full p-6 rounded-2xl text-left text-lg font-bold transition-all shadow-sm
                flex items-center justify-between group
                ${stateStyles}
              `}
            >
              <span>{opt.text}</span>
              {revealed && opt.isCorrect && <CheckCircle className="text-green-600" />}
              {revealed && !opt.isCorrect && selectedOption === i && <XCircle className="text-red-600" />}
            </button>
          );
        })}
      </div>

      {/* Feedback & Next */}
      {revealed && (
        <div className="animate-in fade-in slide-in-from-bottom-4">
          <div className={`p-4 rounded-xl mb-6 text-center font-medium ${currentScenario.options[selectedOption!].isCorrect ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            {currentScenario.options[selectedOption!].feedback || (currentScenario.options[selectedOption!].isCorrect ? "Correct logic!" : "Not quite right in this context.")}
          </div>
          
          <div className="flex justify-center">
            <button 
              onClick={handleNext}
              className="flex items-center gap-2 px-10 py-4 bg-indigo-600 text-white rounded-full font-bold shadow-lg hover:bg-indigo-700 transition-transform hover:scale-105"
            >
              Next Scenario <ArrowRight />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};