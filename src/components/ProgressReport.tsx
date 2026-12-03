import React, { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Flame, Star, User } from 'lucide-react';
import type { ChildProfileState, GradeLevel, Language } from '../types/curriculum';
import {
  ALL_GRADES,
  calculateGradeProgress,
  getAllUnits,
  getMasteredVocabCount,
} from '../utils/learningEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface ProgressReportProps {
  profile: ChildProfileState;
  onUpdateProfile: (updates: { childName: string; dailyGoalMinutes: number }) => void;
  onJumpToGrade: (language: Language, grade: GradeLevel) => void;
}

const GOAL_OPTIONS = [10, 15, 20, 30];

export const ProgressReport: React.FC<ProgressReportProps> = ({
  profile,
  onUpdateProfile,
  onJumpToGrade,
}) => {
  const [nameInput, setNameInput] = useState(profile.childName);
  const [goalInput, setGoalInput] = useState(profile.dailyGoalMinutes);
  const [savedNotice, setSavedNotice] = useState(false);

  const totalUnitsCount = getAllUnits().length;
  const masteredVocab = getMasteredVocabCount(profile);
  const completedUnitCount = Object.values(profile.unitProgress).filter((p) => p.stars > 0).length;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    onUpdateProfile({ childName: cleaned, dailyGoalMinutes: goalInput });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <section aria-label="Thành tích học tập và Góc phụ huynh" className="space-y-6">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng số sao</span>
            <Star className="h-5 w-5 fill-amber-400 text-amber-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900 tabular-nums">
            {profile.totalStars}
          </p>
          <p className="mt-1 text-xs text-slate-500">Sao thưởng tích lũy</p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Chuỗi ngày học</span>
            <Flame className="h-5 w-5 text-orange-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900 tabular-nums">
            {profile.streakDays} ngày
          </p>
          <p className="mt-1 text-xs text-slate-500">Duy trì thói quen đều đặn</p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Từ vựng đã học</span>
            <BookOpen className="h-5 w-5 text-sky-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900 tabular-nums">
            {masteredVocab} từ
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Hoàn thành {completedUnitCount}/{totalUnitsCount} bài
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Hôm nay</span>
            <Clock className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900 tabular-nums">
            {profile.minutesToday}/{profile.dailyGoalMinutes}p
          </p>
          <p className="mt-1 text-xs text-slate-500">Mục tiêu mỗi ngày</p>
        </div>
      </div>

      {/* Curriculum Mastery Breakdown (Grade 1-5 EN & ZH) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(['en', 'zh'] as const).map((lang) => {
          const isZh = lang === 'zh';
          return (
            <div key={lang} className="rounded-2xl bg-white p-6 border border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {isZh ? 'Chương trình GDPT 2018' : 'Sách Giáo Khoa Global Success'}
                  </p>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {isZh ? 'Tiến độ Tiếng Trung (Lớp 1–5)' : 'Tiến độ Tiếng Anh (Lớp 1–5)'}
                  </h2>
                </div>
                <Award
                  className={`h-6 w-6 ${isZh ? 'text-red-600' : 'text-sky-600'}`}
                  aria-hidden="true"
                />
              </div>

              <div className="mt-5 space-y-4">
                {ALL_GRADES.map((g) => {
                  const summary = calculateGradeProgress(profile, lang, g);
                  return (
                    <div key={`${lang}-${g}`} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-bold text-slate-800">
                          Lớp {g} ·{' '}
                          <span className="font-normal text-slate-500 tabular-nums">
                            {summary.completedUnits}/{summary.totalUnits} bài ({summary.earnedStars}/
                            {summary.maxStars} sao)
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onJumpToGrade(lang, g)}
                          className={`text-xs font-bold min-h-[36px] px-2.5 rounded-lg cursor-pointer ${
                            isZh
                              ? 'text-red-700 hover:bg-red-50'
                              : 'text-sky-700 hover:bg-sky-50'
                          }`}
                        >
                          Vào lớp {g}
                        </button>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isZh ? 'bg-red-600' : 'bg-sky-600'
                          }`}
                          style={{ width: `${summary.percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Parent Corner: Child Profile & Android Install */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-2xl bg-white p-6 border border-slate-200 space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Hồ sơ của bé (Góc phụ huynh)</h2>
              <p className="text-xs text-slate-500">
                Tùy chỉnh tên gọi và thời lượng học mỗi ngày, lưu tự động trên máy
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="child-name-input" className="block text-sm font-semibold text-slate-800">
              Tên gọi của bé
            </label>
            <input
              id="child-name-input"
              type="text"
              required
              maxLength={32}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Ví dụ: Bé Bông, Bé Minh..."
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          <div>
            <span className="block text-sm font-semibold text-slate-800">
              Mục tiêu thời gian học mỗi ngày
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {GOAL_OPTIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setGoalInput(mins)}
                  className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-bold border transition-colors cursor-pointer tabular-nums ${
                    goalInput === mins
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {mins} phút
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700 transition-colors cursor-pointer"
            >
              Lưu hồ sơ
            </button>
            {savedNotice && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Đã lưu thay đổi!
              </span>
            )}
          </div>
        </form>

        <div className="lg:col-span-5 rounded-2xl bg-white p-6 border border-slate-200 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Cài đặt ứng dụng trên điện thoại Android
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              LingoKids VN hỗ trợ cài đặt trực tiếp lên màn hình chính điện thoại và máy tính bảng
              Android, hoạt động toàn màn hình không thanh địa chỉ và tự động lưu dữ liệu học offline.
            </p>
          </div>
          <div>
            <PWAInstallButton />
          </div>
        </div>
      </div>
    </section>
  );
};
