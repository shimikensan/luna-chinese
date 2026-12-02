import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Moon,
  RotateCw,
  Sun,
  Volume2,
} from 'lucide-react';
import { useEffect } from 'react';
import { LESSON_THEMES, getThemeById } from '../data/curriculum';
import { ThemeId, VocabItem } from '../types/curriculum';
import { playJadeChime, speakMandarin } from '../utils/audio';
import { CameraPreset, LightingMood } from './JadeSanctuary3D';

interface SanctuaryDockProps {
  activeThemeId: ThemeId;
  activeWord: VocabItem;
  wordIndex: number;
  totalThemeWords: number;
  cameraPreset: CameraPreset;
  lightingMood: LightingMood;
  autoRotate: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onPrevWord: () => void;
  onNextWord: () => void;
  onChangeCameraPreset: (preset: CameraPreset) => void;
  onToggleLighting: () => void;
  onToggleAutoRotate: () => void;
  onOpenLesson: (themeId: ThemeId) => void;
}

export default function SanctuaryDock({
  activeThemeId,
  activeWord,
  wordIndex,
  totalThemeWords,
  cameraPreset,
  lightingMood,
  autoRotate,
  collapsed,
  onToggleCollapse,
  onSelectTheme,
  onPrevWord,
  onNextWord,
  onChangeCameraPreset,
  onToggleLighting,
  onToggleAutoRotate,
  onOpenLesson,
}: SanctuaryDockProps) {
  const activeTheme = getThemeById(activeThemeId);

  // Keyboard shortcut H to hide/show controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'h' || e.key === 'H') {
        onToggleCollapse();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onToggleCollapse]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3">
      {/* Attached collapse / expand toggle tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 border border-[#59B89D]/35 bg-[#091A17]/95 px-3.5 py-1.5 text-xs font-medium text-[#D2EDE4] transition-colors hover:border-[#79D8BD]/60 hover:text-white whitespace-nowrap shrink-0"
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        <span>{collapsed ? 'Hiện bảng điều khiển (H)' : 'Ẩn điều khiển (H)'}</span>
      </button>

      {/* Unified bottom horizontal dock (solid rgba surface, zero backdrop-filter over WebGL) */}
      <div
        className={`pointer-events-auto w-full max-w-[940px] border border-[#59B89D]/30 bg-[#081916]/95 px-4 py-3 text-[#ECF7F3] shadow-2xl transition-transform duration-200 ${
          collapsed ? 'translate-y-[140%] pointer-events-none opacity-0' : 'translate-y-0 opacity-100'
        }`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        {/* Top Row: Featured Word on 3D Jade Stele + View/Lighting Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#59B89D]/20 pb-2.5">
          {/* Active Word & Audio Controls */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  playJadeChime('select');
                  onPrevWord();
                }}
                aria-label="Từ trước"
                className="flex h-8 w-8 items-center justify-center border border-[#59B89D]/25 bg-[#0E2823] text-[#B7E3D5] transition-colors hover:border-[#79D8BD]/60 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playJadeChime('select');
                  onNextWord();
                }}
                aria-label="Từ tiếp theo"
                className="flex h-8 w-8 items-center justify-center border border-[#59B89D]/25 bg-[#0E2823] text-[#B7E3D5] transition-colors hover:border-[#79D8BD]/60 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex min-w-0 items-baseline gap-2.5">
              <span className="font-hanzi text-xl font-semibold text-[#ECC96E] whitespace-nowrap">
                {activeWord.hanzi}
              </span>
              <span className="font-mono-tabular text-xs text-[#9CE3CE] whitespace-nowrap">
                {activeWord.pinyin}
              </span>
              <span className="text-xs text-[#6FA596]" aria-hidden="true">·</span>
              <span className="truncate text-sm font-medium text-white max-w-[160px] sm:max-w-[220px]">
                {activeWord.vietnamese}
              </span>
              <span className="font-mono-tabular hidden text-xs text-[#8ABBAE] md:inline whitespace-nowrap">
                ({wordIndex + 1}/{totalThemeWords})
              </span>
            </div>

            <button
              type="button"
              onClick={() => speakMandarin(activeWord.hanzi)}
              className="inline-flex h-8 items-center gap-1.5 border border-[#59B89D]/30 bg-[#11332C] px-2.5 text-xs font-medium text-[#D6F3E9] transition-colors hover:bg-[#194A40] hover:text-white whitespace-nowrap shrink-0"
              title="Nghe phát âm tiếng Trung"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Nghe</span>
            </button>
          </div>

          {/* Right Controls: Camera View + Lighting + Rotate + Open Lesson */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Camera Preset Segmented Buttons */}
            <div className="flex items-center border border-[#59B89D]/25 bg-[#0C231E] p-0.5">
              {(
                [
                  ['overview', 'Toàn cảnh'],
                  ['stele', 'Bia Ngọc'],
                  ['artifact', 'Vật phẩm'],
                ] as [CameraPreset, string][]
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeCameraPreset(preset)}
                  className={`px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    cameraPreset === preset
                      ? 'bg-[#176857] text-white'
                      : 'text-[#9EC5B9] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleLighting}
              className="inline-flex h-8 items-center gap-1.5 border border-[#59B89D]/25 bg-[#0C231E] px-2.5 text-xs font-medium text-[#B8DDD1] transition-colors hover:border-[#79D8BD]/50 hover:text-white whitespace-nowrap shrink-0"
              title="Đổi ánh sáng sân đình"
            >
              {lightingMood === 'evening' ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#E8C56C]" />
                  <span>Ngọc Đêm</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#E8C56C]" />
                  <span>Sương Mai</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotate}
              className={`inline-flex h-8 items-center gap-1.5 border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                autoRotate
                  ? 'border-[#38B293] bg-[#134A3E] text-white'
                  : 'border-[#59B89D]/25 bg-[#0C231E] text-[#9EC5B9] hover:text-white'
              }`}
              title="Bật hoặc tắt tự xoay góc nhìn"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Xoay</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenLesson(activeTheme.id)}
              className="inline-flex h-8 items-center gap-1.5 bg-[#1B8A73] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#22A388] whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Mở bài học</span>
            </button>
          </div>
        </div>

        {/* Bottom Row: 6 Interactive Topic Artifact Selectors */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {LESSON_THEMES.map((theme) => {
            const isActive = theme.id === activeThemeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  playJadeChime('select');
                  onSelectTheme(theme.id);
                }}
                className={`flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#E2BF68] bg-[#134D41] text-white'
                    : 'border-[#59B89D]/20 bg-[#0D2420] text-[#A8CFC3] hover:border-[#59B89D]/50 hover:text-white'
                }`}
              >
                <span className="font-mono-tabular text-[11px] text-[#E2BF68]">{theme.order}</span>
                <span>{theme.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
