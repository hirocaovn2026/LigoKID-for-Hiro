import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Captions,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { UnitLesson, VideoBackdropTheme, VideoScene } from '../types/curriculum';
import {
  buildLessonVideoScenes,
  formatVideoTime,
  getSceneAtTime,
  getTotalVideoDuration,
} from '../utils/videoScript';
import { speakText, stopSpeaking } from '../utils/speech';

interface LessonVideoPlayerProps {
  unit: UnitLesson;
  isCompleted?: boolean;
  onVideoFinished: () => void;
}

const BACKDROP_PALETTES: Record<
  VideoBackdropTheme,
  { skyTop: string; skyBottom: string; hillBack: string; hillFront: string; accent: string }
> = {
  sky: {
    skyTop: '#38BDF8',
    skyBottom: '#E0F2FE',
    hillBack: '#86EFAC',
    hillFront: '#22C55E',
    accent: '#0284C7',
  },
  classroom: {
    skyTop: '#FEF3C7',
    skyBottom: '#FFFBEB',
    hillBack: '#FDE68A',
    hillFront: '#D97706',
    accent: '#0369A1',
  },
  nature: {
    skyTop: '#7DD3FC',
    skyBottom: '#DCFCE7',
    hillBack: '#4ADE80',
    hillFront: '#16A34A',
    accent: '#059669',
  },
  festival: {
    skyTop: '#FEE2E2',
    skyBottom: '#FFF7ED',
    hillBack: '#FCA5A5',
    hillFront: '#DC2626',
    accent: '#B91C1C',
  },
  sunset: {
    skyTop: '#FDBA74',
    skyBottom: '#FEF9C3',
    hillBack: '#FDE047',
    hillFront: '#F59E0B',
    accent: '#C2410C',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawOwlMascot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  isTalking: boolean
) {
  const bob = Math.sin(t * (isTalking ? 8 : 3)) * (isTalking ? 8 : 4);
  const wingAngle = Math.sin(t * (isTalking ? 10 : 3.5)) * (isTalking ? 0.35 : 0.12);
  const blink = Math.sin(t * 1.7) > 0.96;

  ctx.save();
  ctx.translate(x, y + bob);

  // Soft shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 74 - bob * 0.4, 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wings
  ctx.save();
  ctx.translate(-44, 6);
  ctx.rotate(wingAngle);
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.ellipse(-8, 12, 16, 30, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(44, 6);
  ctx.rotate(-wingAngle);
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.ellipse(8, 12, 16, 30, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Body
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(0, 8, 52, 58, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly patch
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.ellipse(0, 28, 32, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ear tufts
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.moveTo(-42, -32);
  ctx.lineTo(-26, -62);
  ctx.lineTo(-10, -42);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(42, -32);
  ctx.lineTo(26, -62);
  ctx.lineTo(10, -42);
  ctx.closePath();
  ctx.fill();

  // Glasses white rims
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-20, -10, 20, 0, Math.PI * 2);
  ctx.arc(20, -10, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-20, -10, 20, 0, Math.PI * 2);
  ctx.moveTo(0, -10);
  ctx.arc(20, -10, 20, 0, Math.PI * 2);
  ctx.stroke();

  // Eyes
  if (blink) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-28, -10);
    ctx.lineTo(-12, -10);
    ctx.moveTo(12, -10);
    ctx.lineTo(28, -10);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-18, -10, 8, 0, Math.PI * 2);
    ctx.arc(22, -10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-15, -13, 3, 0, Math.PI * 2);
    ctx.arc(25, -13, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Beak (opens slightly when talking)
  const beakOpen = isTalking ? Math.abs(Math.sin(t * 14)) * 7 : 0;
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.lineTo(8, 4);
  ctx.lineTo(0, 18 + beakOpen);
  ctx.closePath();
  ctx.fill();

  // Blue scarf
  ctx.fillStyle = '#0284C7';
  drawRoundedRect(ctx, -36, 30, 72, 12, 6);
  ctx.fill();

  ctx.restore();
}

function drawPandaMascot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  isTalking: boolean
) {
  const bob = Math.sin(t * (isTalking ? 8 : 2.8) + 1.2) * (isTalking ? 8 : 4);
  const wave = Math.sin(t * (isTalking ? 9 : 3)) * (isTalking ? 0.35 : 0.1);
  const blink = Math.sin(t * 1.9 + 2) > 0.96;

  ctx.save();
  ctx.translate(x, y + bob);

  // Soft shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 74 - bob * 0.4, 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark arms
  ctx.save();
  ctx.translate(-42, 16);
  ctx.rotate(wave);
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(-6, 12, 14, 24, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(42, 16);
  ctx.rotate(-wave);
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(6, 12, 14, 24, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Ears
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(-34, -44, 17, 0, Math.PI * 2);
  ctx.arc(34, -44, 17, 0, Math.PI * 2);
  ctx.fill();

  // White body + head
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(0, 32, 44, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -10, 46, 0, Math.PI * 2);
  ctx.fill();

  // Eye patches
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(-18, -14, 14, 18, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(18, -14, 14, 18, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  if (blink) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.lineTo(-12, -14);
    ctx.moveTo(12, -14);
    ctx.lineTo(24, -14);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-16, -15, 5, 0, Math.PI * 2);
    ctx.arc(16, -15, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
  ctx.beginPath();
  ctx.arc(-30, 2, 8, 0, Math.PI * 2);
  ctx.arc(30, 2, 8, 0, Math.PI * 2);
  ctx.fill();

  // Nose & mouth
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(0, -2, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const smileDepth = isTalking ? 10 + Math.abs(Math.sin(t * 14)) * 8 : 8;
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(0, 7, smileDepth * 0.7, 0, Math.PI);
  ctx.fill();

  // Red scarf
  ctx.fillStyle = '#DC2626';
  drawRoundedRect(ctx, -34, 24, 68, 12, 6);
  ctx.fill();

  ctx.restore();
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  scene: VideoScene,
  localTime: number,
  globalTime: number,
  isZh: boolean,
  showSubtitles: boolean
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const pal = BACKDROP_PALETTES[scene.backdrop];

  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Drifting clouds / sun / lanterns
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (let i = 0; i < 3; i++) {
    const cx = ((globalTime * 22 + i * 330) % (W + 180)) - 90;
    const cy = 62 + (i % 2) * 34;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.arc(cx + 24, cy - 8, 30, 0, Math.PI * 2);
    ctx.arc(cx + 52, cy, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Festive hanging red lanterns for festival backdrop
  if (scene.backdrop === 'festival') {
    for (const lx of [140, W - 140]) {
      const sway = Math.sin(globalTime * 2.2 + lx) * 5;
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx + sway, 46);
      ctx.stroke();

      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(lx + sway, 76, 30, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(lx + sway - 14, 48, 28, 7);
      ctx.fillRect(lx + sway - 14, 100, 28, 7);
    }
  } else {
    // Warm sun
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(W - 92, 74, 34 + Math.sin(globalTime * 2.5) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling background & foreground hills
  ctx.fillStyle = pal.hillBack;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(W * 0.25, H - 185, W * 0.55, H - 115);
  ctx.quadraticCurveTo(W * 0.82, H - 175, W, H - 105);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.hillFront;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(W * 0.3, H - 115, W * 0.65, H - 88);
  ctx.quadraticCurveTo(W * 0.88, H - 115, W, H - 78);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Sparkling confetti stars on outro
  if (scene.kind === 'outro') {
    const colors = ['#F59E0B', '#EF4444', '#0EA5E9', '#10B981', '#EC4899'];
    for (let i = 0; i < 18; i++) {
      const sx = ((i * 97 + globalTime * 45) % (W - 60)) + 30;
      const sy = ((i * 61 + globalTime * 75) % (H - 140)) + 20;
      ctx.fillStyle = colors[i % colors.length];
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(globalTime * 2 + i);
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }
  }

  // Characters
  const owlTalks = scene.speaker === 'owl' || scene.speaker === 'both';
  const pandaTalks = scene.speaker === 'panda' || scene.speaker === 'both';
  drawOwlMascot(ctx, 138, 344, globalTime, owlTalks);
  drawPandaMascot(ctx, W - 138, 344, globalTime, pandaTalks);

  // Center Animated Storybook Card (elastic entrance)
  const pop = Math.min(1, localTime / 0.35);
  const scale = 0.88 + 0.12 * (1 - Math.pow(1 - pop, 3));

  ctx.save();
  ctx.translate(W / 2, 232);
  ctx.scale(scale, scale);

  // Card shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  drawRoundedRect(ctx, -256, -138, 512, 264, 28);
  ctx.fill();

  // White card body
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, -260, -144, 520, 264, 28);
  ctx.fill();

  // Accent top bar inside card
  ctx.fillStyle = pal.accent;
  drawRoundedRect(ctx, -260, -144, 520, 14, 14);
  ctx.fill();

  // Scene index label
  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    scene.kind === 'intro'
      ? 'Mở màn câu chuyện'
      : scene.kind === 'vocab'
      ? 'Từ vựng hoạt hình'
      : scene.kind === 'dialogue'
      ? 'Hội thoại cùng bạn'
      : 'Hoàn thành xuất sắc',
    0,
    -102
  );

  // Bouncing Emoji / Prop icon
  const propBounce = Math.sin(globalTime * 5.2) * 7;
  ctx.font = '72px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(scene.visualCue, 0, -34 + propBounce);

  // Main Headline (Word or Sentence) with safe maxWidth to prevent overflow
  ctx.fillStyle = '#0F172A';
  const headlineSize = scene.headline.length > 26 ? 24 : scene.headline.length > 16 ? 32 : scene.headline.length > 10 ? 40 : 50;
  ctx.font = isZh
    ? `700 ${headlineSize}px "Noto Sans SC", "Plus Jakarta Sans", sans-serif`
    : `800 ${headlineSize}px "Plus Jakarta Sans", "Be Vietnam Pro", sans-serif`;
  ctx.fillText(scene.headline, 0, 44, 468);

  // Subline (Pinyin / IPA + meaning)
  ctx.fillStyle = pal.accent;
  ctx.font = '700 20px "Be Vietnam Pro", sans-serif';
  ctx.fillText(scene.subline, 0, 88, 468);

  ctx.restore();

  // Bottom Karaoke Subtitle Bar
  if (showSubtitles) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    drawRoundedRect(ctx, 48, H - 82, W - 96, 58, 16);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 20px "Be Vietnam Pro", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scene.captionVi, W / 2, H - 53, W - 140);
  }
}

export const LessonVideoPlayer: React.FC<LessonVideoPlayerProps> = ({
  unit,
  isCompleted = false,
  onVideoFinished,
}) => {
  const isZh = unit.language === 'zh';
  const scenes = useMemo(() => buildLessonVideoScenes(unit), [unit]);
  const totalDuration = useMemo(() => getTotalVideoDuration(scenes), [scenes]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const timeRef = useRef<number>(0);
  const lastFrameTsRef = useRef<number | null>(null);
  const lastUiSyncTsRef = useRef<number>(0);
  const lastDrawTsRef = useRef<number>(0);
  const activeSceneIndexRef = useRef<number>(0);
  const lastSpokenSceneIdRef = useRef<string | null>(null);
  const completedNotifiedRef = useRef<boolean>(isCompleted);
  const onVideoFinishedRef = useRef(onVideoFinished);
  const playbackRateRef = useRef<0.8 | 1.0>(1.0);
  const showSubtitlesRef = useRef<boolean>(true);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<0.8 | 1.0>(1.0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [watchedDone, setWatchedDone] = useState(isCompleted);

  useEffect(() => {
    onVideoFinishedRef.current = onVideoFinished;
  }, [onVideoFinished]);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    showSubtitlesRef.current = showSubtitles;
  }, [showSubtitles]);

  const activeScene = useMemo(
    () => getSceneAtTime(scenes, currentTime),
    [scenes, currentTime]
  );

  // Sync completion badge without interrupting active video playback
  useEffect(() => {
    if (isCompleted) {
      setWatchedDone(true);
      completedNotifiedRef.current = true;
    }
  }, [isCompleted]);

  // Reset player strictly when unit changes
  useEffect(() => {
    stopSpeaking();
    setIsPlaying(false);
    timeRef.current = 0;
    activeSceneIndexRef.current = 0;
    setCurrentTime(0);
    setWatchedDone(isCompleted);
    completedNotifiedRef.current = isCompleted;
    lastSpokenSceneIdRef.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit.id]);

  // Stop speech and RAF when unmounting
  useEffect(() => {
    return () => {
      stopSpeaking();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Narrate active scene via Web Speech API when playing
  useEffect(() => {
    if (!isPlaying || isMuted) return;
    if (lastSpokenSceneIdRef.current === activeScene.id) return;
    lastSpokenSceneIdRef.current = activeScene.id;
    speakText(
      activeScene.spokenText,
      activeScene.spokenLang,
      playbackRate === 0.8 ? 0.72 : 0.92
    );
  }, [isPlaying, isMuted, activeScene, playbackRate]);

  // Draw static frame whenever paused, seeked, or subtitles toggled
  useEffect(() => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const localTime = Math.max(0, currentTime - activeScene.startSec);
    drawFrame(ctx, activeScene, localTime, currentTime, isZh, showSubtitles);
  }, [isPlaying, currentTime, activeScene, isZh, showSubtitles]);

  // Smooth animation loop when playing (canvas at ~30fps, React UI sync at ~4Hz or scene change)
  useEffect(() => {
    if (!isPlaying) {
      lastFrameTsRef.current = null;
      return;
    }

    lastFrameTsRef.current = null;
    lastUiSyncTsRef.current = 0;
    lastDrawTsRef.current = 0;

    const step = (ts: number) => {
      if (lastFrameTsRef.current === null) {
        lastFrameTsRef.current = ts;
      }
      const rawDelta = Math.min(0.1, Math.max(0, (ts - lastFrameTsRef.current) / 1000));
      lastFrameTsRef.current = ts;
      timeRef.current += rawDelta * playbackRateRef.current;

      if (timeRef.current >= totalDuration) {
        timeRef.current = totalDuration;
        const lastScene = getSceneAtTime(scenes, totalDuration);
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          drawFrame(
            ctx,
            lastScene,
            Math.max(0, totalDuration - lastScene.startSec),
            totalDuration,
            isZh,
            showSubtitlesRef.current
          );
        }
        setCurrentTime(totalDuration);
        setIsPlaying(false);
        setWatchedDone(true);
        if (!completedNotifiedRef.current) {
          completedNotifiedRef.current = true;
          onVideoFinishedRef.current();
        }
        return;
      }

      const sceneNow = getSceneAtTime(scenes, timeRef.current);

      // Draw canvas at ~30fps for smooth animation & low CPU/battery usage
      if (ts - lastDrawTsRef.current >= 32) {
        lastDrawTsRef.current = ts;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          drawFrame(
            ctx,
            sceneNow,
            Math.max(0, timeRef.current - sceneNow.startSec),
            timeRef.current,
            isZh,
            showSubtitlesRef.current
          );
        }
      }

      // Sync React HUD scrubber at ~4Hz or immediately on scene boundary
      const sceneChanged = sceneNow.index !== activeSceneIndexRef.current;
      if (sceneChanged || ts - lastUiSyncTsRef.current >= 250) {
        activeSceneIndexRef.current = sceneNow.index;
        lastUiSyncTsRef.current = ts;
        setCurrentTime(timeRef.current);
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, totalDuration, scenes, isZh]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopSpeaking();
      setCurrentTime(timeRef.current);
      setIsPlaying(false);
      return;
    }
    if (timeRef.current >= totalDuration - 0.1) {
      timeRef.current = 0;
      activeSceneIndexRef.current = 0;
      setCurrentTime(0);
      lastSpokenSceneIdRef.current = null;
    }
    setIsPlaying(true);
  };

  const handleRestart = () => {
    stopSpeaking();
    lastSpokenSceneIdRef.current = null;
    timeRef.current = 0;
    activeSceneIndexRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleSeek = (nextSec: number) => {
    stopSpeaking();
    lastSpokenSceneIdRef.current = null;
    const clamped = Math.max(0, Math.min(totalDuration, nextSec));
    timeRef.current = clamped;
    const targetScene = getSceneAtTime(scenes, clamped);
    activeSceneIndexRef.current = targetScene.index;
    setCurrentTime(clamped);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      drawFrame(ctx, targetScene, Math.max(0, clamped - targetScene.startSec), clamped, isZh, showSubtitles);
    }
  };

  const handleJumpScene = (scene: VideoScene) => {
    stopSpeaking();
    lastSpokenSceneIdRef.current = null;
    const targetSec = scene.startSec + 0.05;
    timeRef.current = targetSec;
    activeSceneIndexRef.current = scene.index;
    setCurrentTime(targetSec);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      drawFrame(ctx, scene, 0.05, targetSec, isZh, showSubtitles);
    }
    setIsPlaying(true);
  };

  const accentBtn = isZh ? 'bg-red-600 hover:bg-red-700' : 'bg-sky-600 hover:bg-sky-700';

  return (
    <div className="space-y-5">
      {/* Cinema Video Stage */}
      <div className="rounded-2xl bg-slate-950 overflow-hidden border border-slate-200 shadow-sm">
        <div className="relative aspect-video w-full bg-slate-900">
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            data-testid="lesson-video-canvas"
            data-playing={isPlaying ? 'true' : 'false'}
            data-scene-index={activeScene.index}
            aria-label={`Video hoạt hình bài học ${unit.title}`}
            onClick={handleTogglePlay}
            className="w-full h-full block cursor-pointer"
          />

          {/* Centered Big Play Button when Paused */}
          {!isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/20">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label="Phát video hoạt hình bài học"
                className={`flex h-20 w-20 items-center justify-center rounded-full text-white shadow-xl transition-transform hover:scale-105 active:scale-95 cursor-pointer ${accentBtn}`}
              >
                <Play className="h-9 w-9 fill-current ml-1" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Video Controls Bar */}
        <div className="bg-slate-900 px-4 py-3 text-white space-y-2.5">
          {/* Interactive Timeline Scrubber */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-300 tabular-nums w-10">
              {formatVideoTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.1}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Thanh tua thời gian video"
              className="flex-1 h-2 accent-amber-400 cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-400 tabular-nums w-10 text-right">
              {formatVideoTime(totalDuration)}
            </span>
          </div>

          {/* Action Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Tạm dừng video' : 'Phát video'}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Tạm dừng</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{currentTime > 0 && currentTime < totalDuration ? 'Tiếp tục' : 'Phát video'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label="Xem lại từ đầu"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextMuted = !isMuted;
                  setIsMuted(nextMuted);
                  if (nextMuted) stopSpeaking();
                }}
                aria-label={isMuted ? 'Bật âm thanh thuyết minh' : 'Tắt âm thanh thuyết minh'}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4 text-red-300" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaybackRate((r) => (r === 1.0 ? 0.8 : 1.0))}
                className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-slate-200 tabular-nums cursor-pointer"
              >
                Tốc độ {playbackRate}x
              </button>

              <button
                type="button"
                onClick={() => setShowSubtitles((s) => !s)}
                aria-pressed={showSubtitles}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  showSubtitles ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-200'
                }`}
              >
                <Captions className="h-4 w-4" aria-hidden="true" />
                <span>{showSubtitles ? 'Phụ đề bật' : 'Phụ đề tắt'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Scene Chapters & Reward Strip */}
      <div className="rounded-2xl bg-white p-5 border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Chọn cảnh hoạt hình trong bài ({scenes.length} cảnh)
            </h2>
            <p className="text-xs text-slate-500">
              Nhấn vào từng cảnh để bé xem lại và nhại theo giọng đọc của Cú Vàng & Gấu Trúc
            </p>
          </div>

          {watchedDone ? (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Đã nhận thưởng xem video!
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                setWatchedDone(true);
                completedNotifiedRef.current = true;
                onVideoFinished();
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Đánh dấu đã xem (+1 sao)</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {scenes.map((scene) => {
            const isActive = scene.id === activeScene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => handleJumpScene(scene)}
                className={`min-h-[52px] flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                  isActive
                    ? isZh
                      ? 'border-red-600 bg-red-50 text-red-900'
                      : 'border-sky-600 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="text-xl shrink-0" aria-hidden="true">
                  {scene.visualCue}
                </span>
                <div className="min-w-0">
                  <p className={`text-xs font-bold truncate ${isZh ? 'font-zh' : ''}`}>
                    {scene.index + 1}. {scene.kind === 'intro' ? 'Mở màn' : scene.kind === 'dialogue' ? 'Hội thoại' : scene.kind === 'outro' ? 'Cổ vũ' : scene.headline}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {formatVideoTime(scene.startSec)} – {formatVideoTime(scene.endSec)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
