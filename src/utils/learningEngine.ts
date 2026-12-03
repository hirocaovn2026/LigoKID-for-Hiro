import { ENGLISH_CURRICULUM } from '../data/curriculumEn';
import { ENGLISH_CURRICULUM_EXTRA } from '../data/curriculumEnExtra';
import { CHINESE_CURRICULUM } from '../data/curriculumZh';
import { CHINESE_CURRICULUM_EXTRA } from '../data/curriculumZhExtra';
import type {
  ChildProfileState,
  GradeLevel,
  Language,
  LessonActivity,
  QuizQuestion,
  SentenceExercise,
  UnitLesson,
  VocabItem,
} from '../types/curriculum';

export const ALL_GRADES: GradeLevel[] = [1, 2, 3, 4, 5];

const ALL_ENGLISH_UNITS: UnitLesson[] = [...ENGLISH_CURRICULUM, ...ENGLISH_CURRICULUM_EXTRA];
const ALL_CHINESE_UNITS: UnitLesson[] = [...CHINESE_CURRICULUM, ...CHINESE_CURRICULUM_EXTRA];

export function getAllUnits(): UnitLesson[] {
  return [...ALL_ENGLISH_UNITS, ...ALL_CHINESE_UNITS];
}

export function getUnitsByLanguageAndGrade(
  language: Language,
  grade: GradeLevel
): UnitLesson[] {
  const source = language === 'en' ? ALL_ENGLISH_UNITS : ALL_CHINESE_UNITS;
  return source
    .filter((unit) => unit.grade === grade)
    .sort((a, b) => a.unitNumber - b.unitNumber);
}

export function getUnitById(unitId: string): UnitLesson | undefined {
  return getAllUnits().find((unit) => unit.id === unitId);
}

/**
 * Deterministic Fisher-Yates shuffle using a numeric seed so quizzes and
 * scramble exercises are reproducible and testable.
 */
export function deterministicShuffle<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items];
  let s = seed >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Generates quiz questions for a unit. Each question has 4 unique options
 * including the target vocabulary item.
 */
export function generateUnitQuiz(unit: UnitLesson, seed = 42): QuizQuestion[] {
  const sameLangPool = getAllUnits()
    .filter((u) => u.language === unit.language)
    .flatMap((u) => u.vocab);

  return unit.vocab.map((target, idx) => {
    const unitPeers = unit.vocab.filter((v) => v.id !== target.id);
    const extraPeers = sameLangPool.filter(
      (v) => v.id !== target.id && !unitPeers.some((p) => p.id === v.id)
    );
    const distractors = [...unitPeers, ...extraPeers].slice(0, 3);
    const options = deterministicShuffle([target, ...distractors], seed + idx * 17);

    return {
      id: `q-${unit.id}-${target.id}`,
      targetVocab: target,
      promptType: idx % 2 === 0 ? 'listen_to_meaning' : 'meaning_to_word',
      options,
      correctId: target.id,
    };
  });
}

/**
 * Generates a scrambled token list for a sentence exercise that is guaranteed
 * not to match the exact original order whenever tokens.length > 1.
 */
export function scrambleSentenceTokens(
  exercise: SentenceExercise,
  seed = 101
): string[] {
  if (exercise.tokens.length <= 1) return [...exercise.tokens];
  const shuffled = deterministicShuffle(exercise.tokens, seed);
  const sameOrder = shuffled.every((tok, idx) => tok === exercise.tokens[idx]);
  if (sameOrder) {
    return [...shuffled.slice(1), shuffled[0]];
  }
  return shuffled;
}

export function checkSentenceOrder(
  exercise: SentenceExercise,
  selectedTokens: string[]
): boolean {
  if (selectedTokens.length !== exercise.tokens.length) return false;
  return selectedTokens.every((token, index) => token === exercise.tokens[index]);
}

/**
 * Normalizes an English vocabulary word into lowercase letters for spelling tiles.
 */
export function extractSpellingLetters(word: string): string[] {
  return word
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .split('');
}

export function scrambleWordLetters(word: string, seed = 73): string[] {
  const letters = extractSpellingLetters(word);
  if (letters.length <= 1) return letters;
  const shuffled = deterministicShuffle(letters, seed);
  const identical = shuffled.every((ch, idx) => ch === letters[idx]);
  if (identical) {
    return [...shuffled.slice(1), shuffled[0]];
  }
  return shuffled;
}

export function checkSpellingAnswer(targetWord: string, attemptLetters: string[]): boolean {
  const expected = extractSpellingLetters(targetWord).join('');
  const actual = attemptLetters.join('').toLowerCase();
  return expected.length > 0 && expected === actual;
}

/**
 * Detects Chinese tone (1-4, or 0 for neutral) from a single pinyin syllable.
 */
export function detectPinyinTone(syllable: string): 0 | 1 | 2 | 3 | 4 {
  if (/[āēīōūǖ]/.test(syllable)) return 1;
  if (/[áéíóúǘ]/.test(syllable)) return 2;
  if (/[ǎěǐǒǔǚ]/.test(syllable)) return 3;
  if (/[àèìòùǜ]/.test(syllable)) return 4;
  return 0;
}

/**
 * Computes how many stars (1-3) a unit earns based on completed activities and quiz score.
 */
export function computeUnitStars(
  completedActivities: LessonActivity[],
  bestQuizScore: number
): number {
  const uniqueCount = new Set(completedActivities).size;
  if (uniqueCount === 0) return 0;
  if (uniqueCount >= 3 || (uniqueCount >= 2 && bestQuizScore >= 75)) return 3;
  if (uniqueCount >= 2 || bestQuizScore >= 50) return 2;
  return 1;
}

export function recordActivityCompletion(
  state: ChildProfileState,
  unitId: string,
  activity: LessonActivity,
  quizScorePercent?: number,
  nowIso = new Date().toISOString()
): ChildProfileState {
  const existing = state.unitProgress[unitId];
  const prevActivities = existing?.completedActivities ?? [];
  const nextActivities = prevActivities.includes(activity)
    ? prevActivities
    : [...prevActivities, activity];
  const nextBestQuiz = Math.max(existing?.bestQuizScore ?? 0, quizScorePercent ?? 0);
  const prevStars = existing?.stars ?? 0;
  const nextStars = Math.max(prevStars, computeUnitStars(nextActivities, nextBestQuiz));
  const starDelta = Math.max(0, nextStars - prevStars);

  const todayKey = nowIso.slice(0, 10);
  const streakDays =
    state.lastActiveDate === todayKey
      ? Math.max(1, state.streakDays)
      : state.streakDays + 1;

  return {
    ...state,
    totalStars: state.totalStars + starDelta,
    streakDays,
    minutesToday: Math.min(120, state.minutesToday + 3),
    lastActiveDate: todayKey,
    unitProgress: {
      ...state.unitProgress,
      [unitId]: {
        unitId,
        stars: nextStars,
        completedActivities: nextActivities,
        lastStudiedAt: nowIso,
        bestQuizScore: nextBestQuiz,
      },
    },
  };
}

export interface GradeProgressSummary {
  grade: GradeLevel;
  language: Language;
  completedUnits: number;
  totalUnits: number;
  earnedStars: number;
  maxStars: number;
  percent: number;
}

export function calculateGradeProgress(
  state: ChildProfileState,
  language: Language,
  grade: GradeLevel
): GradeProgressSummary {
  const units = getUnitsByLanguageAndGrade(language, grade);
  const maxStars = units.length * 3;
  let earnedStars = 0;
  let completedUnits = 0;

  for (const unit of units) {
    const rec = state.unitProgress[unit.id];
    if (rec && rec.stars > 0) {
      earnedStars += rec.stars;
      completedUnits += 1;
    }
  }

  const percent = maxStars === 0 ? 0 : Math.round((earnedStars / maxStars) * 100);
  return {
    grade,
    language,
    completedUnits,
    totalUnits: units.length,
    earnedStars,
    maxStars,
    percent,
  };
}

export function getMasteredVocabCount(state: ChildProfileState): number {
  let count = 0;
  for (const unit of getAllUnits()) {
    const rec = state.unitProgress[unit.id];
    if (rec && rec.stars > 0) {
      count += unit.vocab.length;
    }
  }
  return count;
}

export function getChinesePracticeCharacters(grade: GradeLevel): Array<{
  char: string;
  word: string;
  phonetic: string;
  meaningVi: string;
  strokeHint: string;
}> {
  const units = getUnitsByLanguageAndGrade('zh', grade);
  const seen = new Set<string>();
  const list: Array<{
    char: string;
    word: string;
    phonetic: string;
    meaningVi: string;
    strokeHint: string;
  }> = [];

  for (const unit of units) {
    for (const item of unit.vocab) {
      const firstChar = Array.from(item.word)[0];
      if (firstChar && !seen.has(firstChar)) {
        seen.add(firstChar);
        list.push({
          char: firstChar,
          word: item.word,
          phonetic: item.phonetic,
          meaningVi: item.meaningVi,
          strokeHint: item.strokeHint ?? 'Viết từ trên xuống dưới, từ trái sang phải.',
        });
      }
    }
  }
  return list;
}
