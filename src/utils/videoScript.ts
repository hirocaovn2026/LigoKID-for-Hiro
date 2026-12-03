import type { UnitLesson, VideoBackdropTheme, VideoScene } from '../types/curriculum';

const BACKDROP_CYCLE: VideoBackdropTheme[] = [
  'sky',
  'classroom',
  'nature',
  'festival',
  'sunset',
];

function pickBackdrop(unit: UnitLesson): VideoBackdropTheme {
  if (unit.language === 'zh' && (unit.unitNumber === 4 || unit.unitNumber === 5)) {
    return 'festival';
  }
  const idx = (unit.grade * 3 + unit.unitNumber) % BACKDROP_CYCLE.length;
  return BACKDROP_CYCLE[idx];
}

/**
 * Generates an animated storybook cartoon episode (intro, 4 playful vocabulary scenes,
 * a textbook dialogue scene, and a cheerful celebration outro) tailored to any unit.
 */
export function buildLessonVideoScenes(unit: UnitLesson): VideoScene[] {
  const isZh = unit.language === 'zh';
  const backdrop = pickBackdrop(unit);
  const rawScenes: Array<Omit<VideoScene, 'index' | 'startSec' | 'endSec'>> = [];

  // 1. Playful Cartoon Intro
  rawScenes.push({
    id: `${unit.id}-v-intro`,
    kind: 'intro',
    durationSec: 5,
    headline: unit.title,
    subline: `${unit.textbookSeries} · Lớp ${unit.grade}`,
    captionVi: `Chào bé! Cùng Cú Vàng và Gấu Trúc khám phá bài "${unit.subtitleVi}" nhé!`,
    spokenText: isZh
      ? `你好！欢迎来到${unit.vocab[0]?.word ?? '汉语'}课堂！`
      : `Hello! Let's learn ${unit.title.replace(/^Unit \d+:\s*/i, '')}!`,
    spokenLang: unit.language,
    visualCue: unit.vocab[0]?.visualCue ?? '🌟',
    speaker: 'both',
    backdrop,
  });

  // 2..5. Fun Animated Vocab Spotlight Scenes
  unit.vocab.forEach((item, idx) => {
    rawScenes.push({
      id: `${unit.id}-v-word-${idx}`,
      kind: 'vocab',
      durationSec: 6,
      headline: item.word,
      subline: `${item.phonetic} · ${item.meaningVi}`,
      captionVi: `${item.example} — ${item.exampleVi}`,
      spokenText: `${item.word}. ${item.example}`,
      spokenLang: unit.language,
      visualCue: item.visualCue,
      speaker: idx % 2 === 0 ? 'owl' : 'panda',
      backdrop,
    });
  });

  // 6. Mini Textbook Dialogue Scene
  const mainSentence = unit.sentences[0];
  if (mainSentence) {
    rawScenes.push({
      id: `${unit.id}-v-dialogue`,
      kind: 'dialogue',
      durationSec: 6,
      headline: mainSentence.fullText,
      subline: mainSentence.phonetic ?? 'Mẫu câu giao tiếp chuẩn SGK',
      captionVi: `Cùng nói theo bạn nhỏ nào: "${mainSentence.promptVi}"`,
      spokenText: mainSentence.fullText,
      spokenLang: unit.language,
      visualCue: '💬',
      speaker: 'both',
      backdrop: isZh ? 'festival' : 'classroom',
    });
  }

  // 7. Celebration Outro
  rawScenes.push({
    id: `${unit.id}-v-outro`,
    kind: 'outro',
    durationSec: 4,
    headline: isZh ? '太棒了！' : 'Awesome Job!',
    subline: isZh ? 'Tài bàng le! · Bé học thật giỏi!' : 'Bé đã xem hết tập hoạt hình rồi!',
    captionVi: 'Nhấn sang Thẻ từ hoặc Trắc nghiệm để rinh đủ 3 sao thưởng nhé!',
    spokenText: isZh ? '太棒了！你真聪明！' : 'Awesome job! You are a superstar!',
    spokenLang: unit.language,
    visualCue: '🏆',
    speaker: 'both',
    backdrop: 'sunset',
  });

  let cursor = 0;
  return rawScenes.map((scene, index) => {
    const startSec = cursor;
    const endSec = cursor + scene.durationSec;
    cursor = endSec;
    return {
      ...scene,
      index,
      startSec,
      endSec,
    };
  });
}

export function getTotalVideoDuration(scenes: readonly VideoScene[]): number {
  if (scenes.length === 0) return 0;
  return scenes[scenes.length - 1].endSec;
}

export function getSceneAtTime(
  scenes: readonly VideoScene[],
  timeSec: number
): VideoScene {
  const clamped = Math.max(0, timeSec);
  for (const scene of scenes) {
    if (clamped < scene.endSec) {
      return scene;
    }
  }
  return scenes[scenes.length - 1];
}

export function formatVideoTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
