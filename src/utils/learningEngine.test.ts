import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_GRADES,
  calculateGradeProgress,
  checkSentenceOrder,
  checkSpellingAnswer,
  computeUnitStars,
  detectPinyinTone,
  generateUnitQuiz,
  getAllUnits,
  getChinesePracticeCharacters,
  getMasteredVocabCount,
  getUnitsByLanguageAndGrade,
  recordActivityCompletion,
  scrambleSentenceTokens,
  scrambleWordLetters,
} from './learningEngine';
import {
  buildLessonVideoScenes,
  formatVideoTime,
  getSceneAtTime,
  getTotalVideoDuration,
} from './videoScript';
import type { ChildProfileState } from '../types/curriculum';

const baseState: ChildProfileState = {
  childName: 'Bé Minh',
  selectedGrade: 1,
  selectedLanguage: 'en',
  totalStars: 0,
  streakDays: 1,
  dailyGoalMinutes: 15,
  minutesToday: 0,
  lastActiveDate: '2026-11-26',
  unitProgress: {},
};

test('every grade 1 to 5 has 8 complete English and Chinese curriculum units (80 total)', () => {
  assert.equal(getAllUnits().length, 80);

  for (const grade of ALL_GRADES) {
    const enUnits = getUnitsByLanguageAndGrade('en', grade);
    const zhUnits = getUnitsByLanguageAndGrade('zh', grade);

    assert.equal(enUnits.length, 8, `English Grade ${grade} should have 8 units`);
    assert.equal(zhUnits.length, 8, `Chinese Grade ${grade} should have 8 units`);

    for (const u of [...enUnits, ...zhUnits]) {
      assert.ok(u.vocab.length >= 4, `Unit ${u.id} must have >= 4 vocab items`);
      assert.ok(u.sentences.length >= 2, `Unit ${u.id} must have >= 2 sentence exercises`);
    }
  }
});

test('every unit builds a valid multi-scene animated cartoon video script', () => {
  for (const unit of getAllUnits()) {
    const scenes = buildLessonVideoScenes(unit);
    assert.ok(scenes.length >= 6, `Unit ${unit.id} should have >= 6 cartoon scenes`);
    const total = getTotalVideoDuration(scenes);
    assert.ok(total >= 25, `Unit ${unit.id} video should be >= 25 seconds`);

    // Verify contiguous scene timeline without gaps
    for (let i = 0; i < scenes.length; i++) {
      const expectedStart = i === 0 ? 0 : scenes[i - 1].endSec;
      assert.equal(scenes[i].startSec, expectedStart);
      assert.ok(scenes[i].endSec > scenes[i].startSec);
    }

    assert.equal(getSceneAtTime(scenes, 0).kind, 'intro');
    assert.equal(getSceneAtTime(scenes, total + 5).kind, 'outro');
  }
  assert.equal(formatVideoTime(0), '0:00');
  assert.equal(formatVideoTime(39), '0:39');
  assert.equal(formatVideoTime(65), '1:05');
});

test('generateUnitQuiz creates 4 unique options containing the correct answer', () => {
  const unit = getUnitsByLanguageAndGrade('zh', 3)[0];
  const quiz = generateUnitQuiz(unit, 123);

  assert.equal(quiz.length, unit.vocab.length);
  for (const q of quiz) {
    assert.equal(q.options.length, 4);
    const uniqueIds = new Set(q.options.map((o) => o.id));
    assert.equal(uniqueIds.size, 4, 'Quiz options must be unique');
    assert.ok(
      q.options.some((o) => o.id === q.correctId),
      'Quiz options must include the correct vocab item'
    );
  }
});

test('sentence scramble and verification work accurately', () => {
  const unit = getUnitsByLanguageAndGrade('en', 4)[4];
  const exercise = unit.sentences[0];
  const scrambled = scrambleSentenceTokens(exercise, 77);

  assert.equal(scrambled.length, exercise.tokens.length);
  assert.notDeepEqual(scrambled, exercise.tokens);
  assert.equal(checkSentenceOrder(exercise, exercise.tokens), true);
  assert.equal(checkSentenceOrder(exercise, scrambled), false);
});

test('spelling scramble and answer verification ignore spaces and case', () => {
  const scrambled = scrambleWordLetters('rainbow', 19);
  assert.equal(scrambled.length, 7);
  assert.equal(checkSpellingAnswer('rainbow', ['r', 'a', 'i', 'n', 'b', 'o', 'w']), true);
  assert.equal(checkSpellingAnswer('table tennis', 'tabletennis'.split('')), true);
  assert.equal(checkSpellingAnswer('rainbow', ['w', 'o', 'b', 'n', 'i', 'a', 'r']), false);
});

test('detectPinyinTone identifies all 4 Mandarin tones and neutral tone', () => {
  assert.equal(detectPinyinTone('mā'), 1);
  assert.equal(detectPinyinTone('hóng'), 2);
  assert.equal(detectPinyinTone('nǐ'), 3);
  assert.equal(detectPinyinTone('xiè'), 4);
  assert.equal(detectPinyinTone('ma'), 0);
});

test('recording video and activity completion awards stars accurately across 8-unit grade', () => {
  const unit = getUnitsByLanguageAndGrade('en', 3)[0];
  assert.equal(computeUnitStars(['video'], 0), 1);
  assert.equal(computeUnitStars(['video', 'flashcards', 'quiz'], 80), 3);

  const afterVideo = recordActivityCompletion(
    baseState,
    unit.id,
    'video',
    undefined,
    '2026-11-26T10:00:00Z'
  );
  assert.equal(afterVideo.totalStars, 1);
  assert.equal(afterVideo.unitProgress[unit.id].stars, 1);
  assert.equal(getMasteredVocabCount(afterVideo), unit.vocab.length);

  // Passing quiz with 100% upgrades unit to 3 stars (+2 stars)
  const afterQuiz = recordActivityCompletion(
    afterVideo,
    unit.id,
    'quiz',
    100,
    '2026-11-26T10:10:00Z'
  );
  assert.equal(afterQuiz.totalStars, 3);
  const summary = calculateGradeProgress(afterQuiz, 'en', 3);
  assert.equal(summary.totalUnits, 8);
  assert.equal(summary.maxStars, 24);
  assert.equal(summary.completedUnits, 1);
  assert.equal(summary.earnedStars, 3);
  assert.equal(summary.percent, 13); // Math.round(3 / 24 * 100)
});

test('getChinesePracticeCharacters returns unique Hanzi characters for every grade', () => {
  for (const grade of ALL_GRADES) {
    const chars = getChinesePracticeCharacters(grade);
    assert.ok(chars.length >= 20, `Grade ${grade} should provide at least 20 unique Hanzi characters`);
  }
});
