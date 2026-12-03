import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, Volume2, XCircle } from 'lucide-react';
import type { GradeLevel, Language, VocabItem } from '../types/curriculum';
import { ALL_GRADES, deterministicShuffle, getUnitsByLanguageAndGrade } from '../utils/learningEngine';
import { speakText } from '../utils/speech';

interface PracticeArcadeProps {
  language: Language;
  grade: GradeLevel;
  onSelectLanguage: (lang: Language) => void;
  onSelectGrade: (grade: GradeLevel) => void;
  onEarnPracticeStar: (unitId: string) => void;
}

export const PracticeArcade: React.FC<PracticeArcadeProps> = ({
  language,
  grade,
  onSelectLanguage,
  onSelectGrade,
  onEarnPracticeStar,
}) => {
  const isZh = language === 'zh';
  const [roundSeed, setRoundSeed] = useState(1);

  const units = useMemo(() => getUnitsByLanguageAndGrade(language, grade), [language, grade]);
  const pairSet = useMemo(() => {
    const allVocab = units.flatMap((u) =>
      u.vocab.map((v) => ({ ...v, unitId: u.id }))
    );
    return deterministicShuffle(allVocab, roundSeed * 41 + grade * 13).slice(0, 6);
  }, [units, roundSeed, grade]);

  const leftWords = useMemo(
    () => deterministicShuffle(pairSet, roundSeed * 17 + 3),
    [pairSet, roundSeed]
  );
  const rightMeanings = useMemo(
    () => deterministicShuffle(pairSet, roundSeed * 29 + 11),
    [pairSet, roundSeed]
  );

  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const resetRound = (nextSeed: number) => {
    setRoundSeed(nextSeed);
    setSelectedLeftId(null);
    setMatchedIds([]);
    setWrongFlash(null);
  };

  const handleSelectWord = (item: VocabItem & { unitId: string }) => {
    if (matchedIds.includes(item.id)) return;
    setSelectedLeftId(item.id);
    setWrongFlash(null);
    speakText(item.word, language, 0.95);
  };

  const handleSelectMeaning = (item: VocabItem & { unitId: string }) => {
    if (matchedIds.includes(item.id) || !selectedLeftId) return;
    if (selectedLeftId === item.id) {
      const nextMatched = [...matchedIds, item.id];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setScore((s) => s + 10);
      if (nextMatched.length === pairSet.length) {
        onEarnPracticeStar(item.unitId);
      }
    } else {
      setWrongFlash(item.id);
      window.setTimeout(() => setWrongFlash(null), 500);
    }
  };

  const allMatched = matchedIds.length === pairSet.length && pairSet.length > 0;

  return (
    <section aria-label="Ôn tập tương tác ghép cặp" className="space-y-6">
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Trò chơi ôn tập tổng hợp · {isZh ? 'Tiếng Trung' : 'Tiếng Anh'} Lớp {grade}
            </p>
            <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
              Ghép cặp Từ vựng & Nghĩa nhanh
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right tabular-nums">
              <p className="text-xs text-slate-500">Điểm ôn tập</p>
              <p className="text-xl font-extrabold text-slate-900">{score}</p>
            </div>
            <button
              type="button"
              onClick={() => resetRound(roundSeed + 1)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Đổi bộ từ</span>
            </button>
          </div>
        </div>

        {/* Language & Grade filters */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                onSelectLanguage('en');
                resetRound(roundSeed + 1);
              }}
              className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                language === 'en' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Tiếng Anh
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectLanguage('zh');
                resetRound(roundSeed + 1);
              }}
              className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                language === 'zh' ? 'bg-white text-red-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Tiếng Trung
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ALL_GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  onSelectGrade(g);
                  resetRound(roundSeed + 1);
                }}
                className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  grade === g
                    ? isZh
                      ? 'bg-red-600 text-white'
                      : 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Lớp {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Matching Board */}
      {allMatched ? (
        <div className="rounded-2xl bg-white p-8 border border-emerald-200 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Sparkles className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Xuất sắc! Bé đã ghép đúng toàn bộ 6 cặp từ!
          </h2>
          <p className="text-sm text-slate-600">
            Nhấn nút bên dưới để thử sức với bộ từ mới trong chương trình Lớp {grade}.
          </p>
          <button
            type="button"
            onClick={() => resetRound(roundSeed + 1)}
            className={`min-h-[48px] inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white cursor-pointer ${
              isZh ? 'bg-red-600 hover:bg-red-700' : 'bg-sky-600 hover:bg-sky-700'
            }`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Chơi lượt tiếp theo</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left column: Foreign words */}
          <div className="rounded-2xl bg-white p-5 border border-slate-200">
            <p className="text-xs font-semibold text-slate-500">
              Bước 1 · Chọn từ ({isZh ? 'Tiếng Trung' : 'Tiếng Anh'}) để nghe phát âm
            </p>
            <div className="mt-3 space-y-2.5">
              {leftWords.map((item) => {
                const matched = matchedIds.includes(item.id);
                const selected = selectedLeftId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={matched}
                    onClick={() => handleSelectWord(item)}
                    className={`w-full min-h-[60px] flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors cursor-pointer disabled:cursor-default ${
                      matched
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 opacity-75'
                        : selected
                        ? isZh
                          ? 'border-red-600 bg-red-50 text-red-900'
                          : 'border-sky-600 bg-sky-50 text-sky-900'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400'
                    }`}
                  >
                    <div>
                      <p className={`text-base font-bold ${isZh ? 'font-zh text-lg' : ''}`}>
                        {item.word}
                      </p>
                      <p className="text-xs text-slate-500">{item.phonetic}</p>
                    </div>
                    {matched ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right column: Vietnamese meanings */}
          <div className="rounded-2xl bg-white p-5 border border-slate-200">
            <p className="text-xs font-semibold text-slate-500">
              Bước 2 · Chọn nghĩa tiếng Việt tương ứng
            </p>
            <div className="mt-3 space-y-2.5">
              {rightMeanings.map((item) => {
                const matched = matchedIds.includes(item.id);
                const isWrong = wrongFlash === item.id;
                return (
                  <button
                    key={`m-${item.id}`}
                    type="button"
                    disabled={matched || !selectedLeftId}
                    onClick={() => handleSelectMeaning(item)}
                    className={`w-full min-h-[60px] flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors cursor-pointer disabled:cursor-default ${
                      matched
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 opacity-75'
                        : isWrong
                        ? 'border-red-500 bg-red-50 text-red-900'
                        : selectedLeftId
                        ? 'border-slate-200 bg-white text-slate-900 hover:border-sky-500 hover:bg-sky-50/40'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl" aria-hidden="true">
                        {item.visualCue}
                      </span>
                      <span className="text-base font-bold">{item.meaningVi}</span>
                    </div>
                    {matched && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    )}
                    {isWrong && (
                      <XCircle className="h-5 w-5 text-red-600 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
