import React from 'react';
import { StudyPlan, DayId } from '../types';
import { Map, Star, ArrowRight, Brain, Zap, Eye } from 'lucide-react';

interface StudentViewProps {
  plan: StudyPlan;
  completedDays: number[];
  onSelectDay: (dayId: DayId) => void;
  onBackToTutor: () => void;
}

export const StudentView: React.FC<StudentViewProps> = ({ plan, completedDays, onSelectDay, onBackToTutor }) => {
  const getIcon = (name: string) => {
    switch (name) {
      case 'Eye': return <Eye size={24} className="text-white" />;
      case 'Brain': return <Brain size={24} className="text-white" />;
      case 'Zap': return <Zap size={24} className="text-white" />;
      default: return <Star size={24} />;
    }
  };

  const schedule = plan.schedule || [];
  const progress = (completedDays.length / schedule.length) * 100;

  return (
    <div className="max-w-4xl mx-auto p-6 pb-20">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
            <Map className="text-indigo-600" />
            Adventure Map
          </h2>
          <p className="text-slate-500">Topic: {plan.topic}</p>
        </div>
        <button 
          onClick={onBackToTutor}
          className="text-sm text-slate-400 hover:text-slate-600 underline"
        >
          Teacher Mode
        </button>
      </div>

      {/* Progress Bar */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-8">
        <div className="flex justify-between items-center mb-2">
          <span className="font-bold text-slate-700">Weekly Progress</span>
          <span className="text-indigo-600 font-bold">{completedDays.length}/{schedule.length} Days</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-4 overflow-hidden">
          <div 
            className="bg-indigo-600 h-4 rounded-full transition-all duration-1000 ease-out"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      {/* Days Grid */}
      <div className="grid gap-6">
        {schedule.length === 0 ? (
          <div className="text-center p-12 text-slate-400">
            No schedule found. Please regenerate the plan.
          </div>
        ) : (
          schedule.map((day, index) => {
            const isCompleted = completedDays.includes(day.dayId);
            const isLocked = index > 0 && !completedDays.includes(schedule[index - 1].dayId) && !isCompleted;
            
            return (
              <button
                key={day.dayId}
                onClick={() => !isLocked && onSelectDay(day.dayId)}
                disabled={isLocked}
                className={`
                  relative w-full group overflow-hidden rounded-2xl transition-all duration-300
                  ${isLocked ? 'opacity-60 cursor-not-allowed grayscale' : 'hover:scale-[1.02] cursor-pointer shadow-md hover:shadow-xl'}
                  ${isCompleted ? 'bg-slate-100 border-2 border-slate-200' : 'bg-white border-2 border-transparent'}
                `}
              >
                <div className={`absolute left-0 top-0 bottom-0 w-24 ${day.color} flex items-center justify-center`}>
                  {isCompleted ? <Star size={32} className="text-white fill-current" /> : getIcon(day.icon)}
                </div>
                
                <div className="ml-24 p-6 flex justify-between items-center">
                  <div className="text-left">
                    <h3 className={`text-xl font-bold ${isCompleted ? 'text-slate-500' : 'text-slate-800'}`}>
                      Day {day.dayId}: {day.title}
                    </h3>
                    <p className="text-slate-500">{day.description}</p>
                  </div>
                  
                  <div className="mr-4">
                    {!isLocked && !isCompleted && (
                      <div className="bg-indigo-50 p-3 rounded-full text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <ArrowRight size={24} />
                      </div>
                    )}
                    {isLocked && (
                      <div className="text-slate-300">
                        🔒
                      </div>
                    )}
                    {isCompleted && (
                      <div className="text-green-500 font-bold flex items-center">
                        Done <span className="ml-1 text-xl">✓</span>
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};