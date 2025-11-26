export interface WordItem {
  id: string;
  word: string; // The base form/pattern (e.g. "ask (sb) to do (sth)")
  originalMatch: string; // The actual text found (e.g. "asks him to do")
  grammarNote: string; // Explanation (e.g. "3rd person singular of 'have to'")
  phonetic: string;
  definition: string; // English simple definition
  translation: string; // Chinese
  example: string; // A generic example sentence
  contextSentence: string; // The sentence from the original text
  imagePrompt: string; // A prompt to generate an image for this sentence
  clozeSentence: string; // Sentence with the word replaced by ____
  emoji: string; // A suggested emoji for visual association
  distractors: string[]; // For quiz questions
  generatedImageUrl?: string | null; // Pre-generated image URL
  contextAudioData?: string | null; // Pre-generated audio data (base64)
}

export interface SpeakingDrill {
  wordId: string;
  phrase: string;
}

export interface LogicScenarioOption {
  text: string;
  isCorrect: boolean;
  feedback: string;
}

export interface LogicScenario {
  situation: string;
  options: LogicScenarioOption[];
}

export type ActivityType = 
  | 'SCENE_ANIMATION' 
  | 'MATCHING_GAME' 
  | 'SPEED_REVIEW';

export type DayId = 1 | 2 | 3;

export interface DailyActivity {
  dayId: DayId;
  type: ActivityType;
  title: string;
  description: string;
  color: string;
  icon: string;
}

export interface StudyPlan {
  topic: string;
  words: WordItem[];
  originalText: string;
  storySentences?: string[];
  schedule: DailyActivity[];
}

export interface DayConfig {
  id: DayId;
  title: string;
  description: string;
  color: string;
  icon: string;
}

export enum AppMode {
  TUTOR_INPUT = 'TUTOR_INPUT',
  STUDENT_DASHBOARD = 'STUDENT_DASHBOARD',
  ACTIVITY_SESSION = 'ACTIVITY_SESSION',
}

export interface ActivityState {
  completedDays: number[];
  currentScore: number;
}