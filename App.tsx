import React, { useState } from 'react';
import { TutorView } from './components/TutorView';
import { StudentView } from './components/StudentView';
import { ActivitySession } from './components/ActivitySession';
import { StudyPlan, AppMode, DayId } from './types';

function App() {
  const [mode, setMode] = useState<AppMode>(AppMode.TUTOR_INPUT);
  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
  const [completedDays, setCompletedDays] = useState<number[]>([]);
  const [currentDay, setCurrentDay] = useState<DayId | null>(null);

  const handlePlanGenerated = (plan: StudyPlan) => {
    setStudyPlan(plan);
    setMode(AppMode.STUDENT_DASHBOARD);
    setCompletedDays([]);
  };

  const handleDaySelect = (dayId: DayId) => {
    setCurrentDay(dayId);
    setMode(AppMode.ACTIVITY_SESSION);
  };

  const handleActivityComplete = () => {
    if (currentDay && !completedDays.includes(currentDay)) {
      setCompletedDays([...completedDays, currentDay]);
    }
    setMode(AppMode.STUDENT_DASHBOARD);
    setCurrentDay(null);
  };

  const handleExitActivity = () => {
    setMode(AppMode.STUDENT_DASHBOARD);
    setCurrentDay(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {mode === AppMode.TUTOR_INPUT && (
        <TutorView onPlanGenerated={handlePlanGenerated} />
      )}
      
      {mode === AppMode.STUDENT_DASHBOARD && studyPlan && (
        <StudentView 
          plan={studyPlan} 
          completedDays={completedDays} 
          onSelectDay={handleDaySelect}
          onBackToTutor={() => setMode(AppMode.TUTOR_INPUT)}
        />
      )}

      {mode === AppMode.ACTIVITY_SESSION && studyPlan && currentDay && (
        <ActivitySession 
          dayId={currentDay}
          plan={studyPlan}
          onComplete={handleActivityComplete}
          onExit={handleExitActivity}
        />
      )}
    </div>
  );
}

export default App;
