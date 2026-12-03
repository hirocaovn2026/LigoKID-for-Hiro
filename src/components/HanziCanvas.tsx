import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eraser, RotateCcw, Volume2 } from 'lucide-react';
import { speakText } from '../utils/speech';

interface HanziCanvasProps {
  character: string;
  word: string;
  phonetic: string;
  meaningVi: string;
  strokeHint: string;
  onPracticeComplete?: () => void;
}

interface StrokePath {
  color: string;
  points: Array<{ x: number; y: number }>;
}

const BRUSH_COLORS = [
  { label: 'Mực đen', hex: '#0F172A' },
  { label: 'Đỏ chu sa', hex: '#DC2626' },
  { label: 'Xanh dương', hex: '#0284C7' },
];

export const HanziCanvas: React.FC<HanziCanvasProps> = ({
  character,
  word,
  phonetic,
  meaningVi,
  strokeHint,
  onPracticeComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<StrokePath[]>([]);
  const [activeColor, setActiveColor] = useState<string>(BRUSH_COLORS[0].hex);
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const drawingRef = useRef<boolean>(false);
  const currentPointsRef = useRef<Array<{ x: number; y: number }>>([]);

  const wordChars = Array.from(word).filter((ch) => /[\u4e00-\u9fff]/.test(ch));
  const [activeChar, setActiveChar] = useState<string>(character);

  // Sync activeChar and reset strokes whenever parent character/word changes
  useEffect(() => {
    setActiveChar(character);
    setStrokes([]);
    setIsCompleted(false);
    currentPointsRef.current = [];
  }, [character, word]);

  const handleSelectSubChar = (ch: string) => {
    setActiveChar(ch);
    setStrokes([]);
    setIsCompleted(false);
    currentPointsRef.current = [];
  };

  const drawBoard = (allStrokes: StrokePath[], livePoints?: Array<{ x: number; y: number }>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);

    // Background paper
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Tian-zi-ge (田字格) dashed rice grid guides
    ctx.save();
    ctx.strokeStyle = '#FECACA';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);

    // Horizontal & vertical center lines
    ctx.beginPath();
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    // Diagonal guides
    ctx.moveTo(0, 0);
    ctx.lineTo(size, size);
    ctx.moveTo(size, 0);
    ctx.lineTo(0, size);
    ctx.stroke();

    // Outer frame border
    ctx.setLineDash([]);
    ctx.strokeStyle = '#FCA5A5';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.restore();

    // Ghost tracing character
    if (showGuide) {
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.font = `700 ${Math.round(size * 0.66)}px "Noto Sans SC", "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeChar, size / 2, size / 2 + size * 0.04);
      ctx.restore();
    }

    // Draw saved strokes
    const renderStroke = (pts: Array<{ x: number; y: number }>, color: string) => {
      if (pts.length === 0) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    for (const stroke of allStrokes) {
      renderStroke(stroke.points, stroke.color);
    }
    if (livePoints && livePoints.length > 0) {
      renderStroke(livePoints, activeColor);
    }
  };

  useEffect(() => {
    drawBoard(strokes);
  }, [strokes, showGuide, activeChar, activeColor]);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pos = getPointerPos(e);
    currentPointsRef.current = [pos];
    drawBoard(strokes, currentPointsRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const pos = getPointerPos(e);
    currentPointsRef.current.push(pos);
    drawBoard(strokes, currentPointsRef.current);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (currentPointsRef.current.length > 0) {
      const committed = [...strokes, { color: activeColor, points: [...currentPointsRef.current] }];
      setStrokes(committed);
    }
    currentPointsRef.current = [];
  };

  const handleUndo = () => {
    setStrokes((prev) => prev.slice(0, -1));
    setIsCompleted(false);
  };

  const handleClear = () => {
    setStrokes([]);
    setIsCompleted(false);
  };

  const handleFinish = () => {
    setIsCompleted(true);
    speakText(word, 'zh', 0.85);
    onPracticeComplete?.();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-6 flex flex-col items-center">
        <div className="w-full max-w-[340px] rounded-2xl bg-white p-3 border border-slate-200 shadow-xs">
          <canvas
            ref={canvasRef}
            width={360}
            height={360}
            data-testid="hanzi-canvas"
            data-strokes={strokes.length}
            aria-label={`Bảng tập viết chữ Hán ${activeChar}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full aspect-square rounded-xl touch-none cursor-crosshair select-none"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {BRUSH_COLORS.map((brush) => (
            <button
              key={brush.hex}
              type="button"
              onClick={() => setActiveColor(brush.hex)}
              aria-label={`Chọn bút màu ${brush.label}`}
              aria-pressed={activeColor === brush.hex}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-2 cursor-pointer ${
                activeColor === brush.hex
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-white/60"
                style={{ backgroundColor: brush.hex }}
                aria-hidden="true"
              />
              <span>{brush.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-6 space-y-5">
        <div className="rounded-2xl bg-white p-5 border border-slate-200">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Chữ Hán đang tập viết</p>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-zh text-5xl font-bold text-red-600">{activeChar}</span>
                <div>
                  <p className="text-lg font-bold text-slate-900">{phonetic}</p>
                  <p className="text-sm text-slate-600">
                    Từ đầy đủ: <span className="font-zh font-semibold text-slate-900">{word}</span> · {meaningVi}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => speakText(word, 'zh', 0.85)}
              aria-label={`Nghe phát âm từ ${word}`}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors cursor-pointer shrink-0"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {wordChars.length > 1 && (
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Chọn từng chữ trong từ:</span>
              {wordChars.map((ch, idx) => (
                <button
                  key={`${ch}-${idx}`}
                  type="button"
                  onClick={() => handleSelectSubChar(ch)}
                  className={`min-h-[40px] min-w-[40px] rounded-lg font-zh text-lg font-bold border transition-colors cursor-pointer ${
                    activeChar === ch
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-700">
            <span className="font-semibold text-slate-900">Quy tắc nét viết: </span>
            {strokeHint}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>Số nét bé đã vẽ: <strong className="text-slate-900">{strokes.length}</strong></span>
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="font-semibold text-sky-700 hover:text-sky-800 min-h-[36px] px-2 cursor-pointer"
            >
              {showGuide ? 'Ẩn chữ mẫu mờ' : 'Hiện chữ mẫu mờ'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleUndo}
            disabled={strokes.length === 0}
            className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Hoàn tác nét</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={strokes.length === 0}
            className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
            <span>Xóa bảng</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleFinish}
          disabled={strokes.length === 0}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          <span>Bé đã viết xong chữ này!</span>
        </button>

        {isCompleted && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-semibold text-emerald-800"
          >
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Giỏi lắm! Bé đã luyện viết xong chữ {activeChar} ({phonetic}).</span>
          </div>
        )}
      </div>
    </div>
  );
};
