import type { ChildProfileState } from '../types/curriculum';

const STORAGE_KEY = 'lingokids_vn_profile_v1';

export function createInitialProfile(): ChildProfileState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    childName: 'Bé Minh',
    selectedGrade: 1,
    selectedLanguage: 'en',
    totalStars: 0,
    streakDays: 1,
    dailyGoalMinutes: 15,
    minutesToday: 0,
    lastActiveDate: today,
    unitProgress: {},
  };
}

export function loadProfileState(): ChildProfileState {
  const fallback = createInitialProfile();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ChildProfileState>;
    const today = new Date().toISOString().slice(0, 10);
    const sameDay = parsed.lastActiveDate === today;

    return {
      childName:
        typeof parsed.childName === 'string' && parsed.childName.trim().length > 0
          ? parsed.childName.trim()
          : fallback.childName,
      selectedGrade:
        parsed.selectedGrade && [1, 2, 3, 4, 5].includes(parsed.selectedGrade)
          ? parsed.selectedGrade
          : fallback.selectedGrade,
      selectedLanguage:
        parsed.selectedLanguage === 'zh' || parsed.selectedLanguage === 'en'
          ? parsed.selectedLanguage
          : fallback.selectedLanguage,
      totalStars: typeof parsed.totalStars === 'number' ? parsed.totalStars : 0,
      streakDays: typeof parsed.streakDays === 'number' ? Math.max(1, parsed.streakDays) : 1,
      dailyGoalMinutes:
        typeof parsed.dailyGoalMinutes === 'number' ? parsed.dailyGoalMinutes : 15,
      minutesToday:
        sameDay && typeof parsed.minutesToday === 'number' ? parsed.minutesToday : 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : today,
      unitProgress:
        parsed.unitProgress && typeof parsed.unitProgress === 'object'
          ? parsed.unitProgress
          : {},
    };
  } catch {
    return fallback;
  }
}

export function saveProfileState(state: ChildProfileState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
