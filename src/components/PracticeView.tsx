import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Eye,
  EyeOff,
  Headphones,
  Layers,
  PenTool,
  RotateCcw,
  Undo2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LESSON_THEMES, TONE_META, VOCABULARY, getVocabByTheme } from '../data/curriculum';
import { StudyProgress, ThemeId, ToneNumber, VocabItem } from '../types/curriculum';
import { playJadeChime, speakMandarin } from '../utils/audio';
import SiteFooter from './SiteFooter';

type PracticeMode = 'flashcards' | 'tones' | 'writing';

interface PracticeViewProps {
  initialThemeId: ThemeId;
  progress: StudyProgress;
  onToggleMastered: (wordId: string) => void;
  onRecordPractice: () => void;
}

export default function PracticeView({
  initialThemeId,
  progress,
  onToggleMastered,
  onRecordPractice,
}: PracticeViewProps) {
  const [mode, setMode] = useState<PracticeMode>('flashcards');
  const [deckTheme, setDeckTheme] = useState<ThemeId | 'all'>(initialThemeId);

  const deck = useMemo(
    () => (deckTheme === 'all' ? VOCABULARY : getVocabByTheme(deckTheme)),
    [deckTheme]
  );

  // --- FLASHCARDS STATE ---
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setCardIdx(0);
    setFlipped(false);
  }, [deckTheme]);

  const currentCard = deck[cardIdx] ?? VOCABULARY[0];

  const handleNextCard = useCallback(() => {
    setFlipped(false);
    setCardIdx((prev) => (prev + 1) % deck.length);
  }, [deck.length]);

  const handlePrevCard = useCallback(() => {
    setFlipped(false);
    setCardIdx((prev) => (prev - 1 + deck.length) % deck.length);
  }, [deck.length]);

  useEffect(() => {
    if (mode !== 'flashcards') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key === 'ArrowRight') {
        handleNextCard();
      } else if (e.key === 'ArrowLeft') {
        handlePrevCard();
      } else if (e.key === 'a' || e.key === 'A') {
        speakMandarin(currentCard.hanzi);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, currentCard, handleNextCard, handlePrevCard]);

  // --- TONE & LISTENING DRILL STATE ---
  const [toneQuestionIdx, setToneQuestionIdx] = useState(0);
  const [toneSelected, setToneSelected] = useState<ToneNumber | null>(null);
  const [toneStreak, setToneStreak] = useState(0);
  const [toneTotalCorrect, setToneTotalCorrect] = useState(0);

  const toneDeck = useMemo(
    () => VOCABULARY.filter((v) => v.tones[0] >= 1 && v.tones[0] <= 4),
    []
  );
  const toneItem = toneDeck[toneQuestionIdx % toneDeck.length];
  const targetFirstTone = toneItem.tones[0] as 1 | 2 | 3 | 4;
  const firstChar = toneItem.hanzi.charAt(0);
  const firstSyllable = toneItem.pinyin.split(' ')[0];

  const handleSelectTone = (tone: 1 | 2 | 3 | 4) => {
    if (toneSelected !== null) return;
    setToneSelected(tone);
    onRecordPractice();
    if (tone === targetFirstTone) {
      setToneStreak((s) => s + 1);
      setToneTotalCorrect((c) => c + 1);
      playJadeChime('correct');
    } else {
      setToneStreak(0);
      playJadeChime('wrong');
    }
  };

  const handleNextTone = () => {
    setToneSelected(null);
    setToneQuestionIdx((prev) => (prev + 1) % toneDeck.length);
  };

  // --- CALLIGRAPHY WRITING CANVAS STATE ---
  const [writingWord, setWritingWord] = useState<VocabItem>(deck[0] ?? VOCABULARY[0]);
  const [charPos, setCharPos] = useState(0);
  const [showGuide, setShowGuide] = useState(true);
  const [brushSize, setBrushSize] = useState(11);
  const [strokes, setStrokes] = useState<{ x: number; y: number; width: number }[][]>([]);
  const currentStrokeRef = useRef<{ x: number; y: number; width: number }[]>([]);
  const isDrawingRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeChar = writingWord.hanzi.charAt(Math.min(charPos, writingWord.hanzi.length - 1));

  // Redraw Tianzige + user strokes whenever strokes/guide/char change
  useEffect(() => {
    if (mode !== 'writing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Rice paper base
    ctx.fillStyle = '#FAFDFB';
    ctx.fillRect(0, 0, w, h);

    // Tianzige (米字格) guide lines
    ctx.save();
    ctx.strokeStyle = 'rgba(14, 110, 91, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.strokeStyle = 'rgba(14, 110, 91, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 10);
    ctx.lineTo(w / 2, h - 10);
    ctx.moveTo(10, h / 2);
    ctx.lineTo(w - 10, h / 2);
    ctx.moveTo(10, 10);
    ctx.lineTo(w - 10, h - 10);
    ctx.moveTo(w - 10, 10);
    ctx.lineTo(10, h - 10);
    ctx.stroke();
    ctx.restore();

    // Translucent calligraphy character template guide
    if (showGuide) {
      ctx.save();
      ctx.fillStyle = 'rgba(14, 110, 91, 0.13)';
      ctx.font = '500 280px "Songti SC", "Kaiti SC", "Noto Serif SC", "STSong", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeChar, w / 2, h / 2 + 12);
      ctx.restore();
    }

    // Draw saved ink strokes
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0B241F';

    const drawStrokePath = (pts: { x: number; y: number; width: number }[]) => {
      if (pts.length === 0) return;
      ctx.lineWidth = pts[0].width;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    };

    strokes.forEach(drawStrokePath);
  }, [mode, strokes, showGuide, activeChar]);

  const getCanvasPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      width: brushSize,
    };
  };

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getCanvasPoint(e);
    currentStrokeRef.current = [pt];

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0B241F';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.width / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handleCanvasPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const pt = getCanvasPoint(e);
    const prev = currentStrokeRef.current[currentStrokeRef.current.length - 1];
    currentStrokeRef.current.push(pt);

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && prev) {
      ctx.strokeStyle = '#0B241F';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = pt.width;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }
  };

  const handleCanvasPointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (currentStrokeRef.current.length > 0) {
      setStrokes((prev) => [...prev, currentStrokeRef.current]);
      currentStrokeRef.current = [];
      onRecordPractice();
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#F2F7F4] text-[#0D2621] jade-scroll">
      <div className="mx-auto max-w-[1220px] px-4 pb-16 pt-24 sm:px-6 lg:px-8">
        {/* Header & Mode Selector */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#0D3B31]/12 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-[#0E6E5B]">
              Phòng luyện tập tương tác · Ghi nhớ, thanh điệu & thư pháp
            </p>
            <h1 className="font-display mt-1.5 text-3xl font-semibold tracking-tight text-[#0A221D] sm:text-4xl">
              Rèn luyện phản xạ tiếng Trung
            </h1>
          </div>

          <div className="grid w-full grid-cols-3 gap-1 bg-[#E5F0EB] p-1 md:inline-flex md:w-auto">
            {(
              [
                ['flashcards', 'Thẻ ghi nhớ', 'Thẻ nhớ', Layers],
                ['tones', 'Luyện thanh điệu', 'Thanh điệu', Headphones],
                ['writing', 'Tập viết Hán tự', 'Tập viết', PenTool],
              ] as const
            ).map(([key, fullLabel, mobileLabel, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:px-4 sm:text-sm ${
                  mode === key
                    ? 'bg-[#0D5F50] text-white'
                    : 'text-[#2C4E46] hover:bg-white/60 hover:text-[#0A221D]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="sm:hidden">{mobileLabel}</span>
                <span className="hidden sm:inline">{fullLabel}</span>
              </button>
            ))}
          </div>
        </div>

        {/* MODE 1: INTERACTIVE FLASHCARDS */}
        {mode === 'flashcards' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Deck Filter Column */}
            <aside className="lg:col-span-4">
              <div className="border border-[#0D3B31]/12 bg-white p-5">
                <h2 className="text-sm font-semibold text-[#0B241F]">Chọn bộ thẻ ôn tập</h2>
                <div className="mt-3 flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDeckTheme('all')}
                    className={`flex items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                      deckTheme === 'all'
                        ? 'bg-[#0E6E5B] text-white'
                        : 'bg-[#F4F9F6] text-[#284A42] hover:bg-[#E7F2ED]'
                    }`}
                  >
                    <span>Tất cả 60 từ thông dụng</span>
                    <span className="font-mono-tabular">60</span>
                  </button>
                  {LESSON_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDeckTheme(t.id)}
                      className={`flex items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                        deckTheme === t.id
                          ? 'bg-[#0E6E5B] text-white'
                          : 'bg-[#F4F9F6] text-[#284A42] hover:bg-[#E7F2ED]'
                      }`}
                    >
                      <span>
                        {t.order}. {t.title}
                      </span>
                      <span className="font-mono-tabular">10</span>
                    </button>
                  ))}
                </div>

                <div className="mt-5 border-t border-[#0D3B31]/10 pt-4 text-xs leading-relaxed text-[#527068]">
                  Phím tắt: <strong className="text-[#0B241F]">Space</strong> lật thẻ ·{' '}
                  <strong className="text-[#0B241F]">A</strong> nghe phát âm ·{' '}
                  <strong className="text-[#0B241F]">← / →</strong> chuyển thẻ.
                </div>
              </div>
            </aside>

            {/* 3D Flip Flashcard Stage */}
            <div className="lg:col-span-8">
              <div className="flex items-center justify-between text-xs text-[#4C6D65]">
                <span className="font-mono-tabular font-semibold text-[#0E6E5B]">
                  Thẻ {cardIdx + 1} / {deck.length}
                </span>
                <span>
                  {progress.masteredWordIds.includes(currentCard.id)
                    ? 'Trạng thái: Đã thuộc'
                    : 'Trạng thái: Đang ôn luyện'}
                </span>
              </div>

              <div
                className="perspective-1000 mt-3 h-[340px] w-full cursor-pointer sm:h-[360px]"
                onClick={() => setFlipped((v) => !v)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setFlipped((v) => !v);
                }}
              >
                <div
                  className={`preserve-3d relative h-full w-full transition-transform duration-500 ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front Side (Hanzi) */}
                  <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center border border-[#0D3B31]/15 bg-[#0D2E27] p-8 text-center text-white">
                    <p className="text-xs text-[#9CE3CE]">
                      HSK {currentCard.hsk} · {currentCard.partOfSpeech}
                    </p>
                    <p className="font-hanzi mt-6 text-7xl font-semibold text-[#F0D17B] sm:text-8xl">
                      {currentCard.hanzi}
                    </p>
                    <p className="mt-8 text-xs text-[#A9D1C5]">Nhấn vào thẻ để lật xem Pinyin và nghĩa</p>
                  </div>

                  {/* Back Side (Pinyin + Meaning + Example) */}
                  <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center border border-[#0E6E5B]/30 bg-white p-8 text-center">
                    <p className="font-hanzi text-4xl font-semibold text-[#0B241F]">
                      {currentCard.hanzi}
                    </p>
                    <p className="font-mono-tabular mt-2 text-2xl font-medium text-[#0E6E5B]">
                      {currentCard.pinyin}
                    </p>
                    <p className="mt-3 text-xl font-semibold text-[#11302A]">
                      {currentCard.vietnamese}
                    </p>
                    <div className="mt-5 max-w-md border-t border-[#0D3B31]/10 pt-4 text-sm">
                      <p className="font-hanzi text-[#0B241F]">{currentCard.exampleHanzi}</p>
                      <p className="mt-1 text-xs text-[#4C6D65]">{currentCard.exampleVietnamese}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Flashcard Action Controls */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevCard}
                    className="inline-flex h-10 items-center gap-1 border border-[#0D3B31]/18 bg-white px-3.5 text-sm font-medium text-[#183C34] hover:bg-[#EAF4F0]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Trước</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextCard}
                    className="inline-flex h-10 items-center gap-1 border border-[#0D3B31]/18 bg-white px-3.5 text-sm font-medium text-[#183C34] hover:bg-[#EAF4F0]"
                  >
                    <span>Tiếp</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakMandarin(currentCard.hanzi)}
                    className="inline-flex h-10 items-center gap-1.5 border border-[#0E6E5B]/30 bg-[#EBF7F3] px-4 text-sm font-semibold text-[#0C5A4B] hover:bg-[#DCF1EA]"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Nghe phát âm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playJadeChime('correct');
                      onToggleMastered(currentCard.id);
                      onRecordPractice();
                    }}
                    className={`inline-flex h-10 items-center gap-1.5 px-4 text-sm font-semibold transition-colors ${
                      progress.masteredWordIds.includes(currentCard.id)
                        ? 'bg-[#0E6E5B] text-white'
                        : 'border border-[#0D3B31]/20 bg-white text-[#12332C] hover:bg-[#EAF4F0]'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    <span>
                      {progress.masteredWordIds.includes(currentCard.id)
                        ? 'Đã thuộc từ này'
                        : 'Đánh dấu đã thuộc'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: TONE & LISTENING DRILL */}
        {mode === 'tones' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Pitch Contour Reference Guide */}
            <aside className="lg:col-span-5">
              <div className="border border-[#0D3B31]/12 bg-white p-6">
                <h2 className="text-base font-semibold text-[#0B241F]">Sơ đồ 4 thanh điệu tiếng Trung</h2>
                <p className="mt-1 text-xs text-[#4F6E66]">
                  Quan sát cao độ từ bậc 1 (thấp) đến bậc 5 (cao) để phân biệt chính xác khi nghe.
                </p>

                {/* Crisp SVG 4-Tone Pitch Chart */}
                <svg
                  viewBox="0 0 320 145"
                  className="mt-4 w-full border border-[#0D3B31]/10 bg-[#F7FBF9]"
                  role="img"
                  aria-label="Biểu đồ cao độ 4 thanh điệu tiếng Trung"
                >
                  {[25, 50, 75, 100, 125].map((y, idx) => (
                    <g key={y}>
                      <line x1="28" y1={y} x2="306" y2={y} stroke="#DCEAE5" strokeWidth="1" />
                      <text x="12" y={y + 4} fontSize="10" fill="#64837B" fontFamily="monospace">
                        {5 - idx}
                      </text>
                    </g>
                  ))}
                  {/* Tone 1: 55 */}
                  <path d="M 38 25 L 92 25" stroke="#0E7490" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                  <text x="65" y="16" fontSize="10" fill="#0E7490" textAnchor="middle" fontWeight="600">T1 (55)</text>
                  {/* Tone 2: 35 */}
                  <path d="M 108 75 L 160 25" stroke="#0F766E" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                  <text x="134" y="16" fontSize="10" fill="#0F766E" textAnchor="middle" fontWeight="600">T2 (35)</text>
                  {/* Tone 3: 214 */}
                  <path d="M 176 98 Q 202 132 230 50" stroke="#B45309" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                  <text x="203" y="16" fontSize="10" fill="#B45309" textAnchor="middle" fontWeight="600">T3 (214)</text>
                  {/* Tone 4: 51 */}
                  <path d="M 248 25 L 298 122" stroke="#BE123C" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                  <text x="273" y="16" fontSize="10" fill="#BE123C" textAnchor="middle" fontWeight="600">T4 (51)</text>
                </svg>

                <div className="mt-4 space-y-2 text-xs">
                  {([1, 2, 3, 4] as const).map((t) => (
                    <div key={t} className="flex items-center justify-between border-b border-[#0D3B31]/8 pb-1.5">
                      <span className={`font-semibold ${TONE_META[t].colorClass}`}>
                        {TONE_META[t].label}
                      </span>
                      <span className="text-[#4F6E66]">{TONE_META[t].contour}</span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>

            {/* Interactive Listening Quiz Card */}
            <div className="lg:col-span-7">
              <div className="border border-[#0D3B31]/12 bg-white p-6 sm:p-8">
                <div className="flex items-center justify-between text-xs text-[#4C6D65]">
                  <span>Nhận diện thanh điệu của âm tiết đầu tiên</span>
                  <span className="font-mono-tabular">
                    Chuỗi đúng: <strong className="text-[#0E6E5B]">{toneStreak}</strong> · Tổng đúng:{' '}
                    <strong className="text-[#0B241F]">{toneTotalCorrect}</strong>
                  </span>
                </div>

                <div className="mt-6 flex flex-col items-center border border-[#0D3B31]/10 bg-[#F6FAF8] px-6 py-8 text-center">
                  <span className="font-hanzi text-6xl font-semibold text-[#0B241F]">
                    {firstChar}
                  </span>
                  <p className="mt-2 text-sm text-[#4C6D65]">
                    Trong từ <span className="font-hanzi font-semibold text-[#0B241F]">{toneItem.hanzi}</span> ({toneItem.vietnamese})
                  </p>

                  <div className="mt-5 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => speakMandarin(firstChar, { rate: 0.78 })}
                      className="inline-flex items-center gap-2 bg-[#0E6E5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5344]"
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>Nghe âm tiết này</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => speakMandarin(toneItem.hanzi, { rate: 0.85 })}
                      className="inline-flex items-center gap-1.5 border border-[#0D3B31]/20 bg-white px-3.5 py-2.5 text-xs font-medium text-[#21453D] hover:bg-[#EAF4F0]"
                    >
                      <span>Nghe cả từ</span>
                    </button>
                  </div>
                </div>

                {/* 4 Tone Choice Buttons */}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {([1, 2, 3, 4] as const).map((t) => {
                    const isPicked = toneSelected === t;
                    const isCorrectTone = t === targetFirstTone;
                    let cls =
                      'border-[#0D3B31]/15 bg-white text-[#102B25] hover:border-[#0E6E5B] hover:bg-[#F3FAF7]';
                    if (toneSelected !== null) {
                      if (isCorrectTone) {
                        cls = 'border-[#0E6E5B] bg-[#E6F7F1] text-[#084539] font-semibold';
                      } else if (isPicked) {
                        cls = 'border-[#BE123C] bg-[#FFF1F3] text-[#9F1239]';
                      }
                    }

                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={toneSelected !== null}
                        onClick={() => handleSelectTone(t)}
                        className={`border px-4 py-3.5 text-left transition-colors ${cls}`}
                      >
                        <div className="text-sm font-semibold">{TONE_META[t].label}</div>
                        <div className="mt-0.5 text-xs opacity-80">{TONE_META[t].contour}</div>
                      </button>
                    );
                  })}
                </div>

                {toneSelected !== null && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border border-[#0D3B31]/12 bg-[#F8FBF9] p-4">
                    <div className="flex items-center gap-2.5 text-sm">
                      {toneSelected === targetFirstTone ? (
                        <CheckCircle2 className="h-5 w-5 text-[#0E6E5B]" />
                      ) : (
                        <XCircle className="h-5 w-5 text-[#BE123C]" />
                      )}
                      <span>
                        {toneSelected === targetFirstTone ? 'Chính xác! ' : 'Chưa đúng — '}
                        Âm đọc là <strong className="font-mono-tabular text-[#0E6E5B]">{firstSyllable}</strong> ({TONE_META[targetFirstTone].label}).
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleNextTone}
                      className="bg-[#0E6E5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A5344]"
                    >
                      Từ tiếp theo
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MODE 3: INTERACTIVE HANZI CALLIGRAPHY CANVAS */}
        {mode === 'writing' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Character Picker */}
            <aside className="lg:col-span-5">
              <div className="border border-[#0D3B31]/12 bg-white p-5">
                <h2 className="text-sm font-semibold text-[#0B241F]">Chọn chữ Hán để tập viết</h2>
                <p className="mt-1 text-xs text-[#54746C]">
                  Luyện viết trong ô chữ Mễ (米字格) giúp cân đối bố cục từng nét.
                </p>

                <div className="mt-4 grid max-h-[410px] grid-cols-3 gap-2 overflow-y-auto pr-1 jade-scroll">
                  {VOCABULARY.slice(0, 30).map((w) => {
                    const active = w.id === writingWord.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          setWritingWord(w);
                          setCharPos(0);
                          setStrokes([]);
                        }}
                        className={`border px-2.5 py-2.5 text-center transition-colors ${
                          active
                            ? 'border-[#0E6E5B] bg-[#0E6E5B] text-white'
                            : 'border-[#0D3B31]/12 bg-[#F8FBF9] text-[#0B241F] hover:bg-[#EAF4F0]'
                        }`}
                      >
                        <div className="font-hanzi text-xl font-semibold">{w.hanzi}</div>
                        <div
                          className={`mt-0.5 truncate text-[11px] ${
                            active ? 'text-[#C8EFE2]' : 'text-[#527068]'
                          }`}
                        >
                          {w.vietnamese}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Tianzige Calligraphy Pad */}
            <div className="lg:col-span-7">
              <div className="border border-[#0D3B31]/12 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0D3B31]/10 pb-4">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-hanzi text-2xl font-semibold text-[#0B241F]">
                        {writingWord.hanzi}
                      </span>
                      <span className="font-mono-tabular text-sm text-[#0E6E5B]">
                        {writingWord.pinyin}
                      </span>
                      <span className="text-sm text-[#43635B]">· {writingWord.vietnamese}</span>
                    </div>
                    {writingWord.hanzi.length > 1 && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <span className="text-xs text-[#54746C]">Chọn ký tự:</span>
                        {writingWord.hanzi.split('').map((ch, idx) => (
                          <button
                            key={`${ch}-${idx}`}
                            type="button"
                            onClick={() => {
                              setCharPos(idx);
                              setStrokes([]);
                            }}
                            className={`font-hanzi h-8 w-8 border text-base font-semibold ${
                              idx === charPos
                                ? 'border-[#0E6E5B] bg-[#0E6E5B] text-white'
                                : 'border-[#0D3B31]/18 bg-white text-[#0B241F] hover:bg-[#EAF4F0]'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => speakMandarin(writingWord.hanzi)}
                    className="inline-flex h-9 items-center gap-1.5 border border-[#0D3B31]/18 bg-[#F4F9F6] px-3 text-xs font-semibold text-[#0E6E5B] hover:bg-[#0E6E5B] hover:text-white"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Nghe đọc</span>
                  </button>
                </div>

                {/* Canvas Surface */}
                <div className="mt-5 flex flex-col items-center">
                  <canvas
                    ref={canvasRef}
                    width={360}
                    height={360}
                    onPointerDown={handleCanvasPointerDown}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={handleCanvasPointerUp}
                    onPointerCancel={handleCanvasPointerUp}
                    className="h-[320px] w-[320px] touch-none cursor-crosshair border border-[#0D3B31]/20 sm:h-[360px] sm:w-[360px]"
                  />

                  {/* Canvas Controls */}
                  <div className="mt-4 flex w-full max-w-[360px] flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowGuide((v) => !v)}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#0D3B31]/18 bg-white px-3 text-xs font-medium text-[#1D4038] hover:bg-[#EAF4F0]"
                      >
                        {showGuide ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        <span>Chữ mờ</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                        disabled={strokes.length === 0}
                        className="inline-flex h-9 items-center gap-1 border border-[#0D3B31]/18 bg-white px-3 text-xs font-medium text-[#1D4038] hover:bg-[#EAF4F0] disabled:opacity-40"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        <span>Lùi nét</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setStrokes([])}
                        disabled={strokes.length === 0}
                        className="inline-flex h-9 items-center gap-1 border border-[#0D3B31]/18 bg-white px-3 text-xs font-medium text-[#1D4038] hover:bg-[#EAF4F0] disabled:opacity-40"
                      >
                        <Eraser className="h-3.5 w-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-[#4C6D65]">
                      <span>Nét bút: {brushSize}px</span>
                      <input
                        type="range"
                        min={5}
                        max={20}
                        value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="w-20 accent-[#0E6E5B]"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        <SiteFooter />
      </div>
    </div>
  );
}
