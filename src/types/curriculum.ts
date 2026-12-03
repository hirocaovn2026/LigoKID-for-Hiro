export type Language = 'en' | 'zh';
export type GradeLevel = 1 | 2 | 3 | 4 | 5;
export type AppTab = 'learn' | 'practice' | 'writing' | 'progress';
export type LessonActivity = 'video' | 'flashcards' | 'quiz' | 'sentences' | 'writing';

export type VideoBackdropTheme = 'sky' | 'classroom' | 'nature' | 'festival' | 'sunset';

export interface VideoScene {
  id: string;
  index: number;
  kind: 'intro' | 'vocab' | 'dialogue' | 'outro';
  durationSec: number;
  startSec: number;
  endSec: number;
  headline: string;
  subline: string;
  captionVi: string;
  spokenText: string;
  spokenLang: Language;
  visualCue: string;
  speaker: 'owl' | 'panda' | 'both';
  backdrop: VideoBackdropTheme;
}

export interface VocabItem {
  id: string;
  word: string;
  phonetic: string;
  meaningVi: string;
  example: string;
  examplePinyin?: string;
  exampleVi: string;
  visualCue: string;
  strokeHint?: string;
}

export interface SentenceExercise {
  id: string;
  promptVi: string;
  tokens: string[];
  phonetic?: string;
  fullText: string;
}

export interface UnitLesson {
  id: string;
  language: Language;
  grade: GradeLevel;
  unitNumber: number;
  title: string;
  subtitleVi: string;
  textbookSeries: string;
  focusSummary: string;
  vocab: VocabItem[];
  sentences: SentenceExercise[];
}

export interface QuizQuestion {
  id: string;
  targetVocab: VocabItem;
  promptType: 'listen_to_meaning' | 'meaning_to_word';
  options: VocabItem[];
  correctId: string;
}

export interface UnitProgressRecord {
  unitId: string;
  stars: number; // 0 to 3
  completedActivities: LessonActivity[];
  lastStudiedAt: string;
  bestQuizScore: number;
}

export interface ChildProfileState {
  childName: string;
  selectedGrade: GradeLevel;
  selectedLanguage: Language;
  totalStars: number;
  streakDays: number;
  dailyGoalMinutes: number;
  minutesToday: number;
  lastActiveDate: string;
  unitProgress: Record<string, UnitProgressRecord>;
}
