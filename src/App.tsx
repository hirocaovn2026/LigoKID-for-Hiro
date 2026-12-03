import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronRight,
  Flame,
  Gamepad2,
  PenTool,
  Play,
  PlayCircle,
  Star,
} from 'lucide-react';
import type {
  AppTab,
  ChildProfileState,
  GradeLevel,
  Language,
  LessonActivity,
} from './types/curriculum';
import {
  ALL_GRADES,
  calculateGradeProgress,
  getUnitById,
  getUnitsByLanguageAndGrade,
  recordActivityCompletion,
} from './utils/learningEngine';
import { loadProfileState, saveProfileState } from './utils/storage';
import { LessonStudio } from './components/LessonStudio';
import { PracticeArcade } from './components/PracticeArcade';
import { WritingStudio } from './components/WritingStudio';
import { ProgressReport } from './components/ProgressReport';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

import HERO_IMG from './assets/images/hero_study_companion_1795670261889.jpg';
import EN_TRACK_IMG from './assets/images/track_english_card_1795670263948.jpg';
import ZH_TRACK_IMG from './assets/images/track_chinese_card_1795670265446.jpg';
import MASCOT_ICON from './assets/images/app_mascot_icon_1795670264639.jpg';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
  { id: 'learn', label: 'Học bài', icon: <BookOpen className="h-5 w-5" aria-hidden="true" /> },
  { id: 'practice', label: 'Luyện tập', icon: <Gamepad2 className="h-5 w-5" aria-hidden="true" /> },
  { id: 'writing', label: 'Tập viết', icon: <PenTool className="h-5 w-5" aria-hidden="true" /> },
  { id: 'progress', label: 'Thành tích', icon: <Award className="h-5 w-5" aria-hidden="true" /> },
];

export default function App() {
  const [profile, setProfile] = useState<ChildProfileState>(() => loadProfileState());
  const [activeTab, setActiveTab] = useState<AppTab>('learn');
  const [activeUnitId, setActiveUnitId] = useState<string | null>(null);
  const [activeInitialActivity, setActiveInitialActivity] = useState<LessonActivity>('video');
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    saveProfileState(profile);
  }, [profile]);

  const activeUnit = useMemo(
    () => (activeUnitId ? getUnitById(activeUnitId) : undefined),
    [activeUnitId]
  );

  const units = useMemo(
    () => getUnitsByLanguageAndGrade(profile.selectedLanguage, profile.selectedGrade),
    [profile.selectedLanguage, profile.selectedGrade]
  );

  const gradeSummary = useMemo(
    () => calculateGradeProgress(profile, profile.selectedLanguage, profile.selectedGrade),
    [profile]
  );

  const isZh = profile.selectedLanguage === 'zh';

  const handleSelectLanguage = (lang: Language) => {
    setProfile((prev) => ({ ...prev, selectedLanguage: lang }));
  };

  const handleSelectGrade = (grade: GradeLevel) => {
    setProfile((prev) => ({ ...prev, selectedGrade: grade }));
  };

  const handleCompleteActivity = (
    unitId: string,
    activity: LessonActivity,
    quizScorePercent?: number
  ) => {
    setProfile((prev) =>
      recordActivityCompletion(prev, unitId, activity, quizScorePercent)
    );
  };

  const handleNavChange = (tab: AppTab) => {
    setActiveTab(tab);
    setActiveUnitId(null);
  };

  const openUnit = (unitId: string, initialActivity: LessonActivity = 'video') => {
    setActiveTab('learn');
    setActiveInitialActivity(initialActivity);
    setActiveUnitId(unitId);
  };

  const handleStartNextUnit = () => {
    const firstIncomplete = units.find((u) => (profile.unitProgress[u.id]?.stars ?? 0) < 3);
    const chosen = firstIncomplete ?? units[0];
    if (chosen) {
      openUnit(chosen.id, 'video');
    }
  };

  const markImgFailed = (key: string) => {
    setImgFailed((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-900 flex flex-col lg:flex-row">
      {/* ==================== DESKTOP SIDEBAR ==================== */}
      <aside
        aria-label="Điều hướng chính"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white border-r border-slate-200 p-5 justify-between"
      >
        <div className="space-y-8">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavChange('learn')}
            className="flex items-center gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 rounded-xl"
          >
            {!imgFailed.mascot ? (
              <img
                src={MASCOT_ICON}
                alt="Biểu tượng cú vàng LingoKids VN"
                referrerPolicy="no-referrer"
                onError={() => markImgFailed('mascot')}
                className="h-10 w-10 rounded-xl object-cover shrink-0"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white font-extrabold">
                LK
              </div>
            )}
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
              LingoKids VN
            </span>
          </button>

          {/* Nav Links */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full min-h-[48px] flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? isZh
                        ? 'bg-red-50 text-red-700'
                        : 'bg-sky-50 text-sky-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact Daily Progress Card in Sidebar */}
          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Hôm nay · {profile.childName}</span>
              <span className="tabular-nums text-slate-900">
                {profile.minutesToday}/{profile.dailyGoalMinutes}p
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((profile.minutesToday / Math.max(1, profile.dailyGoalMinutes)) * 100)
                  )}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 tabular-nums pt-1">
              <span className="inline-flex items-center gap-1">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                {profile.totalStars} sao
              </span>
              <span className="inline-flex items-center gap-1">
                <Flame className="h-4 w-4 text-orange-500" aria-hidden="true" />
                {profile.streakDays} ngày
              </span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <PWAInstallButton />
        </div>
      </aside>

      {/* ==================== MOBILE TOP APP BAR (Compact 52px) ==================== */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleNavChange('learn')}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          {!imgFailed.mascot ? (
            <img
              src={MASCOT_ICON}
              alt="LingoKids VN"
              referrerPolicy="no-referrer"
              onError={() => markImgFailed('mascot')}
              className="h-8 w-8 rounded-lg object-cover shrink-0"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-xs font-extrabold text-white shrink-0">
              LK
            </div>
          )}
          <span className="font-display text-base font-extrabold text-slate-900 whitespace-nowrap truncate">
            LingoKids VN
          </span>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          <span
            className="inline-flex items-center gap-1 text-sm font-bold text-slate-800 tabular-nums"
            aria-label={`${profile.totalStars} sao thưởng`}
          >
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
            {profile.totalStars}
          </span>
          <PWAInstallButton compact />
        </div>
      </header>

      {/* ==================== MAIN CONTENT STAGE ==================== */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
        {activeTab === 'learn' && activeUnit ? (
          <LessonStudio
            key={`${activeUnit.id}-${activeInitialActivity}`}
            unit={activeUnit}
            initialActivity={activeInitialActivity}
            progress={profile.unitProgress[activeUnit.id]}
            onBack={() => setActiveUnitId(null)}
            onCompleteActivity={(activity, score) =>
              handleCompleteActivity(activeUnit.id, activity, score)
            }
          />
        ) : activeTab === 'learn' ? (
          <div className="space-y-8">
            {/* Hero Welcome Banner */}
            <section
              aria-label="Giới thiệu chương trình học"
              className="rounded-3xl bg-white border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
            >
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
                <p className="text-xs font-semibold text-slate-500">
                  Học song ngữ Anh – Trung chuẩn SGK Tiểu học · Lớp 1 đến Lớp 5
                </p>
                <h1 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900">
                  Chào {profile.childName}, hôm nay mình cùng khám phá bài mới nhé!
                </h1>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  Tương tác phát âm bản xứ, trắc nghiệm nghe hiểu, ghép câu chuẩn sách giáo khoa và
                  tập viết chữ Hán ngay trên điện thoại.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handleStartNextUnit}
                    className={`min-h-[48px] inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap ${
                      isZh ? 'bg-red-600 hover:bg-red-700' : 'bg-sky-600 hover:bg-sky-700'
                    }`}
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>
                      Học ngay {isZh ? 'Tiếng Trung' : 'Tiếng Anh'} Lớp {profile.selectedGrade}
                    </span>
                  </button>

                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    Tiến độ Lớp {profile.selectedGrade}: {gradeSummary.completedUnits}/
                    {gradeSummary.totalUnits} bài · {gradeSummary.earnedStars}/{gradeSummary.maxStars} sao
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-full bg-sky-50">
                {!imgFailed.hero ? (
                  <img
                    src={HERO_IMG}
                    alt="Bạn cú vàng LingoKids đang đọc sách song ngữ Anh Trung bên bàn học"
                    referrerPolicy="no-referrer"
                    onError={() => markImgFailed('hero')}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center text-sky-800 font-bold">
                    LingoKids VN · Song ngữ Tiểu học
                  </div>
                )}
              </div>
            </section>

            {/* Dual Language Track Selector */}
            <section aria-label="Chọn môn ngoại ngữ">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 mb-4">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  1. Chọn môn học của bé
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  Bám sát chương trình GDPT 2018
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* English Track Card */}
                <button
                  type="button"
                  onClick={() => handleSelectLanguage('en')}
                  aria-pressed={profile.selectedLanguage === 'en'}
                  className={`group text-left rounded-2xl bg-white border-2 overflow-hidden transition-all cursor-pointer grid grid-cols-12 items-stretch ${
                    profile.selectedLanguage === 'en'
                      ? 'border-sky-600 ring-4 ring-sky-600/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="col-span-4 bg-sky-50 relative min-h-[116px]">
                    {!imgFailed.en ? (
                      <img
                        src={EN_TRACK_IMG}
                        alt="Minh họa lớp học Tiếng Anh tiểu học"
                        referrerPolicy="no-referrer"
                        onError={() => markImgFailed('en')}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-extrabold text-sky-700">
                        ABC
                      </div>
                    )}
                  </div>
                  <div className="col-span-8 p-4 sm:p-5 flex flex-col justify-center">
                    <p className="text-xs font-semibold text-sky-700">
                      SGK Global Success · Lớp 1 – 5
                    </p>
                    <h3 className="mt-1 text-base sm:text-lg font-extrabold text-slate-900">
                      Tiếng Anh Tiểu học
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600">
                      Ngữ âm Phonics, từ vựng hình ảnh, mẫu câu giao tiếp và đánh vần.
                    </p>
                  </div>
                </button>

                {/* Chinese Track Card */}
                <button
                  type="button"
                  onClick={() => handleSelectLanguage('zh')}
                  aria-pressed={profile.selectedLanguage === 'zh'}
                  className={`group text-left rounded-2xl bg-white border-2 overflow-hidden transition-all cursor-pointer grid grid-cols-12 items-stretch ${
                    profile.selectedLanguage === 'zh'
                      ? 'border-red-600 ring-4 ring-red-600/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="col-span-4 bg-red-50 relative min-h-[116px]">
                    {!imgFailed.zh ? (
                      <img
                        src={ZH_TRACK_IMG}
                        alt="Minh họa gấu trúc đọc sách Tiếng Trung tiểu học"
                        referrerPolicy="no-referrer"
                        onError={() => markImgFailed('zh')}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-zh font-bold text-red-700 text-2xl">
                        汉语
                      </div>
                    )}
                  </div>
                  <div className="col-span-8 p-4 sm:p-5 flex flex-col justify-center">
                    <p className="text-xs font-semibold text-red-700">
                      SGK Tiếng Trung GDPT 2018 · Lớp 1 – 5
                    </p>
                    <h3 className="mt-1 text-base sm:text-lg font-extrabold text-slate-900">
                      Tiếng Trung Tiểu học
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600">
                      4 thanh điệu Pinyin tô màu, hội thoại cơ bản và tập viết chữ Hán.
                    </p>
                  </div>
                </button>
              </div>
            </section>

            {/* Grade 1-5 Selector & Unit Curriculum List */}
            <section aria-label="Danh sách bài học theo khối lớp">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                    2. Chương trình {isZh ? 'Tiếng Trung' : 'Tiếng Anh'} Lớp {profile.selectedGrade}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Chọn khối lớp của bé từ Lớp 1 đến Lớp 5 để xem đúng bài trong sách giáo khoa
                  </p>
                </div>

                {/* Grade Segmented Control */}
                <div
                  role="tablist"
                  aria-label="Chọn khối lớp từ 1 đến 5"
                  className="grid grid-cols-5 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 w-full sm:w-auto"
                >
                  {ALL_GRADES.map((g) => {
                    const active = profile.selectedGrade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSelectGrade(g)}
                        className={`min-h-[44px] px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer text-center ${
                          active
                            ? isZh
                              ? 'bg-red-600 text-white shadow-xs'
                              : 'bg-sky-600 text-white shadow-xs'
                            : 'text-slate-700 hover:bg-white/70'
                        }`}
                      >
                        Lớp {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2-Column Unit Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="unit-list">
                {units.map((unit) => {
                  const rec = profile.unitProgress[unit.id];
                  const stars = rec?.stars ?? 0;
                  return (
                    <article
                      key={unit.id}
                      className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 hover:border-slate-300 transition-colors flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-medium text-slate-500">
                            {unit.textbookSeries} · {unit.vocab.length} từ · Video hoạt hình
                          </span>
                          <div
                            className="flex items-center gap-0.5 shrink-0"
                            aria-label={`Đạt ${stars} trên 3 sao`}
                          >
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`h-4 w-4 ${
                                  s <= stars ? 'fill-amber-400 text-amber-500' : 'text-slate-200'
                                }`}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        </div>

                        <h3
                          className={`mt-2 text-lg font-extrabold text-slate-900 ${
                            isZh ? 'font-zh' : ''
                          }`}
                        >
                          {unit.title}
                        </h3>
                        <p className="mt-1 text-sm font-medium text-slate-600">{unit.subtitleVi}</p>
                        <p className="mt-2 text-xs text-slate-500">{unit.focusSummary}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 text-lg" aria-hidden="true">
                          {unit.vocab.slice(0, 4).map((v) => (
                            <span key={v.id} title={v.word}>
                              {v.visualCue}
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openUnit(unit.id, 'video')}
                            aria-label={`Xem video vui nhộn ${unit.title}`}
                            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <PlayCircle
                              className={`h-4 w-4 ${isZh ? 'text-red-600' : 'text-sky-600'}`}
                              aria-hidden="true"
                            />
                            <span>Xem video</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openUnit(unit.id, 'flashcards')}
                            aria-label={`Vào học ${unit.title}`}
                            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isZh
                                ? 'bg-red-600 hover:bg-red-700'
                                : 'bg-sky-600 hover:bg-sky-700'
                            }`}
                          >
                            <span>{stars > 0 ? 'Ôn lại' : 'Vào học'}</span>
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        ) : activeTab === 'practice' ? (
          <PracticeArcade
            language={profile.selectedLanguage}
            grade={profile.selectedGrade}
            onSelectLanguage={handleSelectLanguage}
            onSelectGrade={handleSelectGrade}
            onEarnPracticeStar={(unitId) => handleCompleteActivity(unitId, 'quiz', 100)}
          />
        ) : activeTab === 'writing' ? (
          <WritingStudio
            grade={profile.selectedGrade}
            onSelectGrade={handleSelectGrade}
            onCompleteChar={() => {
              const zhUnits = getUnitsByLanguageAndGrade('zh', profile.selectedGrade);
              if (zhUnits[0]) {
                handleCompleteActivity(zhUnits[0].id, 'writing');
              }
            }}
          />
        ) : (
          <ProgressReport
            profile={profile}
            onUpdateProfile={({ childName, dailyGoalMinutes }) =>
              setProfile((prev) => ({ ...prev, childName, dailyGoalMinutes }))
            }
            onJumpToGrade={(lang, grade) => {
              setProfile((prev) => ({
                ...prev,
                selectedLanguage: lang,
                selectedGrade: grade,
              }));
              setActiveUnitId(null);
              setActiveTab('learn');
            }}
          />
        )}
      </main>

      {/* ==================== MOBILE BOTTOM TAB BAR (60px) ==================== */}
      <nav
        aria-label="Thanh điều hướng di động"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px] items-center">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? isZh
                      ? 'text-red-600'
                      : 'text-sky-600'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
