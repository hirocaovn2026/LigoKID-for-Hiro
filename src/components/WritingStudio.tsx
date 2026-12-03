import React, { useMemo, useState } from 'react';
import type { GradeLevel } from '../types/curriculum';
import { ALL_GRADES, getChinesePracticeCharacters } from '../utils/learningEngine';
import { HanziCanvas } from './HanziCanvas';

interface WritingStudioProps {
  grade: GradeLevel;
  onSelectGrade: (grade: GradeLevel) => void;
  onCompleteChar: () => void;
}

export const WritingStudio: React.FC<WritingStudioProps> = ({
  grade,
  onSelectGrade,
  onCompleteChar,
}) => {
  const characters = useMemo(() => getChinesePracticeCharacters(grade), [grade]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const safeIdx = selectedIndex < characters.length ? selectedIndex : 0;
  const activeChar = characters[safeIdx] ?? characters[0];

  const handleGradeChange = (g: GradeLevel) => {
    onSelectGrade(g);
    setSelectedIndex(0);
  };

  return (
    <section aria-label="Phòng tập viết chữ Hán ô ly điền tự" className="space-y-6">
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Luyện viết chữ Hán chuẩn ô điền tự (田字格) · Lớp 1 – Lớp 5
            </p>
            <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
              Bảng Tập Viết Chữ Hán
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chọn lớp tập viết">
            {ALL_GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => handleGradeChange(g)}
                className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  grade === g
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Lớp {g}
              </button>
            ))}
          </div>
        </div>

        {/* Character selector grid */}
        <div className="mt-5 flex flex-wrap gap-2" role="listbox" aria-label="Chọn chữ Hán để tập viết">
          {characters.map((item, idx) => (
            <button
              key={`${item.char}-${item.word}`}
              type="button"
              role="option"
              aria-selected={idx === safeIdx}
              onClick={() => setSelectedIndex(idx)}
              className={`min-h-[52px] min-w-[52px] flex flex-col items-center justify-center rounded-xl border px-3 py-1.5 transition-colors cursor-pointer ${
                idx === safeIdx
                  ? 'border-red-600 bg-red-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span className="font-zh text-xl font-bold leading-none">{item.char}</span>
              <span
                className={`mt-1 text-[10px] font-medium ${
                  idx === safeIdx ? 'text-red-100' : 'text-slate-500'
                }`}
              >
                {item.phonetic.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {activeChar && (
        <HanziCanvas
          character={activeChar.char}
          word={activeChar.word}
          phonetic={activeChar.phonetic}
          meaningVi={activeChar.meaningVi}
          strokeHint={activeChar.strokeHint}
          onPracticeComplete={onCompleteChar}
        />
      )}
    </section>
  );
};
