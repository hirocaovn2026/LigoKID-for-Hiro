import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  PenTool,
  PlayCircle,
  Puzzle,
  RotateCcw,
  Star,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { LessonActivity, UnitLesson, UnitProgressRecord } from '../types/curriculum';
import {
  checkSentenceOrder,
  checkSpellingAnswer,
  detectPinyinTone,
  generateUnitQuiz,
  scrambleSentenceTokens,
  scrambleWordLetters,
} from '../utils/learningEngine';
import { speakText } from '../utils/speech';
import { HanziCanvas } from './HanziCanvas';
import { LessonVideoPlayer } from './LessonVideoPlayer';

interface LessonStudioProps {
  unit: UnitLesson;
  initialActivity?: LessonActivity;
  progress?: UnitProgressRecord;
  onBack: () => void;
  onCompleteActivity: (activity: LessonActivity, quizScorePercent?: number) => void;
}

const TONE_COLOR_CLASS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'text-slate-500',
  1: 'text-sky-700',
  2: 'text-emerald-700',
  3: 'text-amber-700',
  4: 'text-red-700',
};

const TONE_LEGEND = [
  { tone: 1 as const, label: 'Thanh 1 (ngang ā)', cls: 'text-sky-700' },
  { tone: 2 as const, label: 'Thanh 2 (sắc á)', cls: 'text-emerald-700' },
  { tone: 3 as const, label: 'Thanh 3 (hỏi ǎ)', cls: 'text-amber-700' },
  { tone: 4 as const, label: 'Thanh 4 (huyền à)', cls: 'text-red-700' },
];

export const LessonStudio: React.FC<LessonStudioProps> = ({
  unit,
  initialActivity = 'video',
  progress,
  onBack,
  onCompleteActivity,
}) => {
  const isZh = unit.language === 'zh';
  const [activity, setActivity] = useState<LessonActivity>(initialActivity);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [flashcardsDone, setFlashcardsDone] = useState(
    progress?.completedActivities.includes('flashcards') ?? false
  );

  // Quiz state
  const quizQuestions = useMemo(() => generateUnitQuiz(unit, unit.unitNumber * 31 + unit.grade * 7), [unit]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Sentence builder state
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const currentSentence = unit.sentences[sentenceIndex] ?? unit.sentences[0];
  const scrambledSentencePool = useMemo(
    () => scrambleSentenceTokens(currentSentence, 53 + sentenceIndex * 19),
    [currentSentence, sentenceIndex]
  );
  const [pickedTokenIndices, setPickedTokenIndices] = useState<number[]>([]);
  const [sentenceFeedback, setSentenceFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [sentencesSolvedCount, setSentencesSolvedCount] = useState(0);

  // Writing / Spelling state
  const [writeIndex, setWriteIndex] = useState(0);
  const currentWriteVocab = unit.vocab[writeIndex] ?? unit.vocab[0];
  const scrambledLetters = useMemo(
    () => scrambleWordLetters(currentWriteVocab.word, 89 + writeIndex * 23),
    [currentWriteVocab.word, writeIndex]
  );
  const [pickedLetterIndices, setPickedLetterIndices] = useState<number[]>([]);
  const [spellingFeedback, setSpellingFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const activeVocab = unit.vocab[cardIndex] ?? unit.vocab[0];
  const earnedStars = progress?.stars ?? 0;

  const accentBg = isZh ? 'bg-red-600 hover:bg-red-700' : 'bg-sky-600 hover:bg-sky-700';
  const accentText = isZh ? 'text-red-700' : 'text-sky-700';
  const accentSoft = isZh ? 'bg-red-50 text-red-700' : 'bg-sky-50 text-sky-700';

  const handleSpeak = (text: string, id: string, rate = 0.95) => {
    speakText(text, unit.language, rate, {
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId((cur) => (cur === id ? null : cur)),
    });
  };

  const handleFinishFlashcards = () => {
    setFlashcardsDone(true);
    onCompleteActivity('flashcards');
  };

  const handleSelectQuizOption = (optionId: string) => {
    if (selectedOptionId !== null) return;
    const question = quizQuestions[quizIndex];
    setSelectedOptionId(optionId);
    const isRight = optionId === question.correctId;
    if (isRight) {
      setQuizCorrectCount((c) => c + 1);
      speakText(question.targetVocab.word, unit.language, 0.95);
    }
  };

  const handleNextQuizQuestion = () => {
    if (quizIndex + 1 < quizQuestions.length) {
      setQuizIndex((i) => i + 1);
      setSelectedOptionId(null);
    } else {
      const percent = Math.round((quizCorrectCount / quizQuestions.length) * 100);
      setQuizFinished(true);
      onCompleteActivity('quiz', percent);
    }
  };

  const handleRestartQuiz = () => {
    setQuizIndex(0);
    setSelectedOptionId(null);
    setQuizCorrectCount(0);
    setQuizFinished(false);
  };

  const handlePickToken = (poolIdx: number) => {
    if (pickedTokenIndices.includes(poolIdx)) return;
    setPickedTokenIndices((prev) => [...prev, poolIdx]);
    setSentenceFeedback('idle');
  };

  const handleRemoveToken = (posInAnswer: number) => {
    setPickedTokenIndices((prev) => prev.filter((_, i) => i !== posInAnswer));
    setSentenceFeedback('idle');
  };

  const handleCheckSentence = () => {
    const selectedTokens = pickedTokenIndices.map((idx) => scrambledSentencePool[idx]);
    const isCorrect = checkSentenceOrder(currentSentence, selectedTokens);
    if (isCorrect) {
      setSentenceFeedback('correct');
      speakText(currentSentence.fullText, unit.language, 0.9);
      const nextSolved = Math.min(unit.sentences.length, sentencesSolvedCount + 1);
      setSentencesSolvedCount(nextSolved);
      onCompleteActivity('sentences');
    } else {
      setSentenceFeedback('wrong');
    }
  };

  const handleNextSentence = () => {
    const nextIdx = (sentenceIndex + 1) % unit.sentences.length;
    setSentenceIndex(nextIdx);
    setPickedTokenIndices([]);
    setSentenceFeedback('idle');
  };

  const handlePickLetter = (poolIdx: number) => {
    if (pickedLetterIndices.includes(poolIdx)) return;
    setPickedLetterIndices((prev) => [...prev, poolIdx]);
    setSpellingFeedback('idle');
  };

  const handleRemoveLetter = (pos: number) => {
    setPickedLetterIndices((prev) => prev.filter((_, i) => i !== pos));
    setSpellingFeedback('idle');
  };

  const handleCheckSpelling = () => {
    const attempt = pickedLetterIndices.map((idx) => scrambledLetters[idx]);
    if (checkSpellingAnswer(currentWriteVocab.word, attempt)) {
      setSpellingFeedback('correct');
      speakText(currentWriteVocab.word, 'en', 0.9);
      onCompleteActivity('writing');
    } else {
      setSpellingFeedback('wrong');
    }
  };

  const switchWriteWord = (idx: number) => {
    setWriteIndex(idx);
    setPickedLetterIndices([]);
    setSpellingFeedback('idle');
  };

  const tabs: Array<{ id: LessonActivity; label: string; icon: React.ReactNode }> = [
    { id: 'video', label: 'Video vui nhộn', icon: <PlayCircle className="h-4 w-4" aria-hidden="true" /> },
    { id: 'flashcards', label: 'Thẻ từ & Nghe', icon: <BookOpen className="h-4 w-4" aria-hidden="true" /> },
    { id: 'quiz', label: 'Trắc nghiệm', icon: <HelpCircle className="h-4 w-4" aria-hidden="true" /> },
    { id: 'sentences', label: 'Ghép câu SGK', icon: <Puzzle className="h-4 w-4" aria-hidden="true" /> },
    {
      id: 'writing',
      label: isZh ? 'Tập viết Hán tự' : 'Đánh vần từ',
      icon: <PenTool className="h-4 w-4" aria-hidden="true" />,
    },
  ];

  return (
    <section aria-label={`Bài học ${unit.title}`} className="space-y-6">
      {/* Lesson Header */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Quay lại bài học</span>
          </button>

          <div className="flex items-center gap-1.5" aria-label={`Đạt ${earnedStars} trên 3 sao`}>
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-5 w-5 ${
                  s <= earnedStars ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                }`}
                aria-hidden="true"
              />
            ))}
            <span className="ml-1.5 text-sm font-bold text-slate-800 tabular-nums">
              {earnedStars}/3 sao
            </span>
          </div>
        </div>

        <div className="mt-4">
          <p className="text-xs font-medium text-slate-500">
            {unit.textbookSeries} · Lớp {unit.grade} · {unit.vocab.length} từ trọng tâm · Video hoạt hình
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
            {unit.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{unit.focusSummary}</p>
        </div>

        {/* 5 Interactive Activity Switcher */}
        <div
          role="tablist"
          aria-label="Chọn hoạt động học tập"
          className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 p-1.5 rounded-xl bg-slate-100"
        >
          {tabs.map((tab) => {
            const active = activity === tab.id;
            const done = progress?.completedActivities.includes(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActivity(tab.id)}
                className={`min-h-[44px] flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
                {done && (
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-emerald-600 shrink-0"
                    aria-label="Đã hoàn thành"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================== ACTIVITY 0: FUN ANIMATED VIDEO ==================== */}
      {activity === 'video' && (
        <LessonVideoPlayer
          unit={unit}
          isCompleted={progress?.completedActivities.includes('video') ?? false}
          onVideoFinished={() => onCompleteActivity('video')}
        />
      )}

      {/* ==================== ACTIVITY 1: FLASHCARDS ==================== */}
      {activity === 'flashcards' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 rounded-2xl bg-white p-5 sm:p-6 border border-slate-200">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 tabular-nums">
              <span>
                Thẻ từ {cardIndex + 1} / {unit.vocab.length}
              </span>
              <span>{isZh ? 'Phát âm chuẩn Bắc Kinh' : 'Phát âm chuẩn Anh - Mỹ'}</span>
            </div>

            <div className="mt-4 flex flex-col items-center text-center">
              <div
                className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-50 border border-slate-200 text-4xl select-none"
                aria-hidden="true"
              >
                {activeVocab.visualCue}
              </div>

              <h2
                className={`mt-3.5 text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 ${
                  isZh ? 'font-zh' : ''
                }`}
              >
                {activeVocab.word}
              </h2>

              {/* Phonetic / Tone-colored Pinyin */}
              {isZh ? (
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-xl font-bold">
                  {activeVocab.phonetic.split(' ').map((syllable, idx) => {
                    const tone = detectPinyinTone(syllable);
                    return (
                      <span key={`${syllable}-${idx}`} className={TONE_COLOR_CLASS[tone]}>
                        {syllable}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-1.5 text-lg font-medium text-slate-500">{activeVocab.phonetic}</p>
              )}

              <p className={`mt-2 text-lg sm:text-xl font-bold ${accentText}`}>{activeVocab.meaningVi}</p>

              {/* Audio Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSpeak(activeVocab.word, `word-${activeVocab.id}`, 0.95)}
                  className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer ${accentBg}`}
                >
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {speakingId === `word-${activeVocab.id}` ? 'Đang phát âm...' : 'Nghe phát âm'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSpeak(activeVocab.word, `slow-${activeVocab.id}`, 0.65)}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Volume2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Nghe chậm (0.7x)</span>
                </button>
              </div>
            </div>

            {/* Example Sentence from Textbook */}
            <div className="mt-5 rounded-xl bg-slate-50 p-4 border border-slate-200/80">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Câu ví dụ trong SGK</p>
                  <p
                    className={`mt-1 text-base font-bold text-slate-900 ${
                      isZh ? 'font-zh' : ''
                    }`}
                  >
                    {activeVocab.example}
                  </p>
                  {activeVocab.examplePinyin && (
                    <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-600">
                      {activeVocab.examplePinyin}
                    </p>
                  )}
                  <p className="mt-0.5 text-sm text-slate-600">{activeVocab.exampleVi}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSpeak(activeVocab.example, `ex-${activeVocab.id}`, 0.9)}
                  aria-label={`Nghe câu ví dụ ${activeVocab.example}`}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl shrink-0 transition-colors cursor-pointer ${accentSoft}`}
                >
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Prev / Next Navigation */}
            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCardIndex((i) => Math.max(0, i - 1))}
                disabled={cardIndex === 0}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Từ trước</span>
              </button>

              {cardIndex < unit.vocab.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCardIndex((i) => i + 1)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <span>Từ tiếp theo</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishFlashcards}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{flashcardsDone ? 'Đã thuộc thẻ từ!' : 'Hoàn thành thẻ từ (+1 sao)'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right side: Word list quick jump & tone guide */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-white p-5 border border-slate-200">
              <h3 className="text-sm font-bold text-slate-900">Danh sách từ trong bài</h3>
              <div className="mt-3 divide-y divide-slate-100">
                {unit.vocab.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCardIndex(idx)}
                    className={`w-full min-h-[52px] flex items-center justify-between gap-3 py-2.5 px-3 -mx-1 rounded-xl text-left transition-colors cursor-pointer ${
                      idx === cardIndex ? 'bg-slate-100 font-bold' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className={`text-sm font-bold text-slate-900 truncate ${isZh ? 'font-zh' : ''}`}>
                        {item.word}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{item.meaningVi}</p>
                    </div>
                    <span className="text-xs text-slate-500 shrink-0">{item.phonetic}</span>
                  </button>
                ))}
              </div>
            </div>

            {isZh && (
              <div className="rounded-2xl bg-white p-5 border border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">Màu sắc 4 thanh điệu Pinyin</h3>
                <ul className="mt-3 space-y-2 text-xs font-medium">
                  {TONE_LEGEND.map((item) => (
                    <li key={item.tone} className={`flex items-center justify-between ${item.cls}`}>
                      <span>{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ==================== ACTIVITY 2: LISTENING & MATCHING QUIZ ==================== */}
      {activity === 'quiz' && (
        <div className="rounded-2xl bg-white p-6 sm:p-8 border border-slate-200 max-w-3xl mx-auto">
          {quizFinished ? (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <Star className="h-9 w-9 fill-amber-400 text-amber-500" aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Bé hoàn thành bài trắc nghiệm!
              </h2>
              <p className="text-base text-slate-600 tabular-nums">
                Kết quả:{' '}
                <strong className="text-slate-900">
                  {quizCorrectCount} / {quizQuestions.length}
                </strong>{' '}
                câu đúng ({Math.round((quizCorrectCount / quizQuestions.length) * 100)}%)
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRestartQuiz}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Làm lại</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivity('sentences')}
                  className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white cursor-pointer ${accentBg}`}
                >
                  <span>Sang bài Ghép câu</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const currentQ = quizQuestions[quizIndex];
              const isListenMode = currentQ.promptType === 'listen_to_meaning';
              const isCorrectChoice = selectedOptionId === currentQ.correctId;

              return (
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 tabular-nums">
                    <span>
                      Câu hỏi {quizIndex + 1} / {quizQuestions.length}
                    </span>
                    <span>Đúng: {quizCorrectCount}</span>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        isZh ? 'bg-red-600' : 'bg-sky-600'
                      }`}
                      style={{ width: `${((quizIndex + 1) / quizQuestions.length) * 100}%` }}
                    />
                  </div>

                  <div className="mt-6 text-center">
                    <p className="text-sm font-semibold text-slate-500">
                      {isListenMode
                        ? 'Nghe phát âm và chọn nghĩa tiếng Việt đúng:'
                        : 'Chọn từ đúng với nghĩa tiếng Việt sau:'}
                    </p>

                    {isListenMode ? (
                      <div className="mt-4 flex flex-col items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleSpeak(currentQ.targetVocab.word, `quiz-${currentQ.id}`, 0.9)}
                          className={`min-h-[52px] inline-flex items-center gap-2.5 rounded-2xl px-6 py-3 text-base font-bold text-white cursor-pointer ${accentBg}`}
                        >
                          <Volume2 className="h-5 w-5" aria-hidden="true" />
                          <span>Nghe từ vựng</span>
                        </button>
                        <p className={`text-2xl font-extrabold text-slate-900 ${isZh ? 'font-zh' : ''}`}>
                          {currentQ.targetVocab.word}{' '}
                          <span className="text-base font-medium text-slate-500">
                            ({currentQ.targetVocab.phonetic})
                          </span>
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4">
                        <span className="text-4xl" aria-hidden="true">
                          {currentQ.targetVocab.visualCue}
                        </span>
                        <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">
                          {currentQ.targetVocab.meaningVi}
                        </h2>
                      </div>
                    )}
                  </div>

                  {/* 4 Choice Buttons */}
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQ.options.map((option) => {
                      const isPicked = selectedOptionId === option.id;
                      const isRightOption = option.id === currentQ.correctId;
                      let stateCls =
                        'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50';

                      if (selectedOptionId !== null) {
                        if (isRightOption) {
                          stateCls = 'border-emerald-600 bg-emerald-50 text-emerald-900';
                        } else if (isPicked) {
                          stateCls = 'border-red-500 bg-red-50 text-red-900';
                        } else {
                          stateCls = 'border-slate-200 bg-slate-50 text-slate-400';
                        }
                      }

                      return (
                        <button
                          key={option.id}
                          type="button"
                          disabled={selectedOptionId !== null}
                          onClick={() => handleSelectQuizOption(option.id)}
                          className={`min-h-[64px] flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors cursor-pointer disabled:cursor-default ${stateCls}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-2xl shrink-0" aria-hidden="true">
                              {option.visualCue}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`text-base font-bold truncate ${
                                  !isListenMode && isZh ? 'font-zh text-lg' : ''
                                }`}
                              >
                                {isListenMode ? option.meaningVi : option.word}
                              </p>
                              {!isListenMode && (
                                <p className="text-xs text-slate-500 truncate">{option.phonetic}</p>
                              )}
                            </div>
                          </div>
                          {selectedOptionId !== null && isRightOption && (
                            <CheckCircle2
                              className="h-5 w-5 text-emerald-600 shrink-0"
                              aria-label="Đáp án đúng"
                            />
                          )}
                          {selectedOptionId !== null && isPicked && !isRightOption && (
                            <XCircle
                              className="h-5 w-5 text-red-600 shrink-0"
                              aria-label="Đáp án chưa đúng"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Dual-coded Feedback Banner */}
                  {selectedOptionId !== null && (
                    <div
                      role="status"
                      className={`mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl p-4 border ${
                        isCorrectChoice
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {isCorrectChoice ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />
                        )}
                        <p className="text-sm font-semibold">
                          {isCorrectChoice
                            ? `Chính xác! "${currentQ.targetVocab.word}" nghĩa là "${currentQ.targetVocab.meaningVi}".`
                            : `Chưa đúng rồi! Đáp án đúng là "${currentQ.targetVocab.word}" (${currentQ.targetVocab.meaningVi}).`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleNextQuizQuestion}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>
                          {quizIndex + 1 < quizQuestions.length ? 'Câu tiếp theo' : 'Xem kết quả'}
                        </span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* ==================== ACTIVITY 3: SENTENCE BUILDER ==================== */}
      {activity === 'sentences' && (
        <div className="rounded-2xl bg-white p-6 sm:p-8 border border-slate-200 max-w-3xl mx-auto">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 tabular-nums">
            <span>
              Mẫu câu SGK {sentenceIndex + 1} / {unit.sentences.length}
            </span>
            <span>Đã ghép đúng: {sentencesSolvedCount}</span>
          </div>

          <div className="mt-5">
            <p className="text-sm text-slate-500">Ghép các từ theo đúng thứ tự cho câu:</p>
            <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
              “{currentSentence.promptVi}”
            </h2>
            {currentSentence.phonetic && (
              <p className="mt-1 text-sm font-medium text-slate-500">
                Gợi ý phiên âm: {currentSentence.phonetic}
              </p>
            )}
          </div>

          {/* Answer Drop Area */}
          <div
            aria-label="Khu vực câu bé đã ghép"
            className="mt-6 min-h-[76px] rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-3 flex flex-wrap items-center gap-2"
          >
            {pickedTokenIndices.length === 0 ? (
              <span className="text-sm text-slate-400 px-2">
                Chạm vào các thẻ từ bên dưới để ghép thành câu hoàn chỉnh...
              </span>
            ) : (
              pickedTokenIndices.map((poolIdx, pos) => (
                <button
                  key={`picked-${poolIdx}-${pos}`}
                  type="button"
                  onClick={() => handleRemoveToken(pos)}
                  aria-label={`Bỏ từ ${scrambledSentencePool[poolIdx]}`}
                  className={`min-h-[44px] rounded-xl bg-white border border-slate-300 px-4 py-2 text-base font-bold text-slate-900 shadow-2xs hover:bg-red-50 hover:border-red-300 cursor-pointer ${
                    isZh ? 'font-zh text-lg' : ''
                  }`}
                >
                  {scrambledSentencePool[poolIdx]}
                </button>
              ))
            )}
          </div>

          {/* Scrambled Token Pool */}
          <div className="mt-5 flex flex-wrap gap-2.5" aria-label="Kho thẻ từ">
            {scrambledSentencePool.map((token, idx) => {
              const used = pickedTokenIndices.includes(idx);
              return (
                <button
                  key={`pool-${token}-${idx}`}
                  type="button"
                  disabled={used}
                  onClick={() => handlePickToken(idx)}
                  className={`min-h-[44px] rounded-xl border px-4 py-2 text-base font-bold transition-colors cursor-pointer ${
                    isZh ? 'font-zh text-lg' : ''
                  } ${
                    used
                      ? 'border-slate-200 bg-slate-100 text-slate-300 cursor-default'
                      : 'border-slate-300 bg-white text-slate-900 hover:border-sky-500 hover:bg-sky-50'
                  }`}
                >
                  {token}
                </button>
              );
            })}
          </div>

          {/* Controls */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setPickedTokenIndices([]);
                setSentenceFeedback('idle');
              }}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Xếp lại</span>
            </button>

            <button
              type="button"
              onClick={handleCheckSentence}
              disabled={pickedTokenIndices.length === 0}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white disabled:bg-slate-300 cursor-pointer ${accentBg}`}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Kiểm tra câu</span>
            </button>

            <button
              type="button"
              onClick={() => handleSpeak(currentSentence.fullText, `sent-${currentSentence.id}`, 0.85)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>Nghe câu mẫu</span>
            </button>
          </div>

          {sentenceFeedback === 'correct' && (
            <div
              role="status"
              className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-900"
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
                <p className="text-sm font-semibold">
                  Tuyệt vời! Câu đúng là: <strong className={isZh ? 'font-zh' : ''}>{currentSentence.fullText}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={handleNextSentence}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Câu khác</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {sentenceFeedback === 'wrong' && (
            <div
              role="status"
              className="mt-5 flex items-center gap-3 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm font-semibold text-amber-900"
            >
              <XCircle className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />
              <span>Thứ tự chưa chính xác. Bé hãy nhấn “Nghe câu mẫu” rồi sắp xếp lại nhé!</span>
            </div>
          )}
        </div>
      )}

      {/* ==================== ACTIVITY 4: WRITING (ZH) / SPELLING (EN) ==================== */}
      {activity === 'writing' && (
        <div className="space-y-5">
          {/* Selector bar for words in this unit */}
          <div className="flex flex-wrap items-center gap-2">
            {unit.vocab.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchWriteWord(idx)}
                className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
                  isZh ? 'font-zh text-base' : ''
                } ${
                  idx === writeIndex
                    ? isZh
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.word}
              </button>
            ))}
          </div>

          {isZh ? (
            <HanziCanvas
              character={Array.from(currentWriteVocab.word)[0]}
              word={currentWriteVocab.word}
              phonetic={currentWriteVocab.phonetic}
              meaningVi={currentWriteVocab.meaningVi}
              strokeHint={
                currentWriteVocab.strokeHint ?? 'Viết từ trên xuống dưới, từ trái sang phải.'
              }
              onPracticeComplete={() => onCompleteActivity('writing')}
            />
          ) : (
            <div className="rounded-2xl bg-white p-6 sm:p-8 border border-slate-200 max-w-2xl mx-auto">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Đánh vần từ Tiếng Anh ({writeIndex + 1}/{unit.vocab.length})
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
                    {currentWriteVocab.visualCue} {currentWriteVocab.meaningVi}
                  </h2>
                  <p className="text-sm text-slate-500">{currentWriteVocab.phonetic}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSpeak(currentWriteVocab.word, `spell-${currentWriteVocab.id}`, 0.85)}
                  aria-label={`Nghe phát âm từ ${currentWriteVocab.word}`}
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 cursor-pointer shrink-0"
                >
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Letter slots */}
              <div
                aria-label="Các chữ cái bé đã ghép"
                className="mt-6 min-h-[68px] rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-3 flex flex-wrap items-center justify-center gap-2"
              >
                {pickedLetterIndices.length === 0 ? (
                  <span className="text-sm text-slate-400">
                    Chọn lần lượt các chữ cái bên dưới để đánh vần...
                  </span>
                ) : (
                  pickedLetterIndices.map((poolIdx, pos) => (
                    <button
                      key={`let-picked-${poolIdx}-${pos}`}
                      type="button"
                      onClick={() => handleRemoveLetter(pos)}
                      className="h-12 w-12 rounded-xl bg-white border-2 border-sky-500 text-lg font-extrabold uppercase text-slate-900 cursor-pointer"
                    >
                      {scrambledLetters[poolIdx]}
                    </button>
                  ))
                )}
              </div>

              {/* Letter pool */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {scrambledLetters.map((letter, idx) => {
                  const used = pickedLetterIndices.includes(idx);
                  return (
                    <button
                      key={`let-pool-${letter}-${idx}`}
                      type="button"
                      disabled={used}
                      onClick={() => handlePickLetter(idx)}
                      className={`h-12 w-12 rounded-xl border text-lg font-extrabold uppercase transition-colors cursor-pointer ${
                        used
                          ? 'border-slate-200 bg-slate-100 text-slate-300 cursor-default'
                          : 'border-slate-300 bg-white text-slate-900 hover:border-sky-500 hover:bg-sky-50'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPickedLetterIndices([]);
                    setSpellingFeedback('idle');
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Xóa</span>
                </button>
                <button
                  type="button"
                  onClick={handleCheckSpelling}
                  disabled={pickedLetterIndices.length === 0}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2 text-sm font-bold text-white hover:bg-sky-700 disabled:bg-slate-300 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Kiểm tra đánh vần</span>
                </button>
              </div>

              {spellingFeedback === 'correct' && (
                <div
                  role="status"
                  className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-semibold text-emerald-900"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>Chính xác! Từ đúng là “{currentWriteVocab.word}”.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchWriteWord((writeIndex + 1) % unit.vocab.length)}
                    className="min-h-[40px] rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
                  >
                    Từ tiếp theo
                  </button>
                </div>
              )}

              {spellingFeedback === 'wrong' && (
                <div
                  role="status"
                  className="mt-5 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm font-semibold text-amber-900"
                >
                  <XCircle className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>Chưa đúng chữ cái rồi! Bé nhấn biểu tượng loa để nghe lại nhé.</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
