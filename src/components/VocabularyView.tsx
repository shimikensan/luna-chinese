import { Box, Check, LayoutGrid, List, Search, Volume2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LESSON_THEMES, TONE_META, VOCABULARY, getThemeById } from '../data/curriculum';
import { StudyProgress, ThemeId, VocabItem } from '../types/curriculum';
import { playJadeChime, speakMandarin } from '../utils/audio';
import SiteFooter from './SiteFooter';

interface VocabularyViewProps {
  progress: StudyProgress;
  onToggleMastered: (wordId: string) => void;
  onInspectIn3D: (word: VocabItem) => void;
}

export default function VocabularyView({
  progress,
  onToggleMastered,
  onInspectIn3D,
}: VocabularyViewProps) {
  const [query, setQuery] = useState('');
  const [themeFilter, setThemeFilter] = useState<ThemeId | 'all'>('all');
  const [hskFilter, setHskFilter] = useState<'all' | 1 | 2>('all');
  const [masteryFilter, setMasteryFilter] = useState<'all' | 'learning' | 'mastered'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredWords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VOCABULARY.filter((word) => {
      if (themeFilter !== 'all' && word.themeId !== themeFilter) return false;
      if (hskFilter !== 'all' && word.hsk !== hskFilter) return false;
      const isMastered = progress.masteredWordIds.includes(word.id);
      if (masteryFilter === 'mastered' && !isMastered) return false;
      if (masteryFilter === 'learning' && isMastered) return false;
      if (!q) return true;
      return (
        word.hanzi.includes(q) ||
        word.pinyin.toLowerCase().includes(q) ||
        word.pinyinPlain.toLowerCase().includes(q) ||
        word.vietnamese.toLowerCase().includes(q)
      );
    });
  }, [query, themeFilter, hskFilter, masteryFilter, progress.masteredWordIds]);

  const masteredTotal = progress.masteredWordIds.length;
  const percent = Math.round((masteredTotal / VOCABULARY.length) * 100);

  return (
    <div className="h-full overflow-y-auto bg-[#F2F7F4] text-[#0D2621] jade-scroll">
      <div className="mx-auto max-w-[1220px] px-4 pb-16 pt-24 sm:px-6 lg:px-8">
        {/* Header & Quiet Metrics */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#0D3B31]/12 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-[#0E6E5B]">
              Kho từ vựng thông dụng HSK 1–2 · Phát âm chuẩn bản ngữ
            </p>
            <h1 className="font-display mt-1.5 text-3xl font-semibold tracking-tight text-[#0A221D] sm:text-4xl">
              Từ điển Ngọc Bích 60 từ cốt lõi
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-[#3E5D55]">
            <span className="font-mono-tabular">
              Hiển thị <strong className="text-[#0A221D]">{filteredWords.length}</strong> / {VOCABULARY.length} từ
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Đã thuộc <strong className="text-[#0E6E5B]">{masteredTotal} ({percent}%)</strong>
            </span>
          </div>
        </div>

        {/* Search & Functional Filter Controls */}
        <div className="mt-6 space-y-4 border border-[#0D3B31]/12 bg-white p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B7B73]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo chữ Hán, Pinyin (vd: ni hao, xie xie) hoặc nghĩa tiếng Việt..."
                className="w-full border border-[#0D3B31]/18 bg-[#F8FBF9] py-2.5 pl-10 pr-9 text-sm text-[#0D2621] placeholder:text-[#6D8B83] focus:border-[#0E6E5B] focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5B7B73] hover:text-[#0B241F]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* HSK + Mastery + Layout Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-[#EAF2EE] p-0.5">
                {(['all', 1, 2] as const).map((lvl) => (
                  <button
                    key={String(lvl)}
                    type="button"
                    onClick={() => setHskFilter(lvl)}
                    className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      hskFilter === lvl
                        ? 'bg-[#0E6E5B] text-white'
                        : 'text-[#31524A] hover:text-[#0B241F]'
                    }`}
                  >
                    {lvl === 'all' ? 'Mọi HSK' : `HSK ${lvl}`}
                  </button>
                ))}
              </div>

              <div className="flex items-center bg-[#EAF2EE] p-0.5">
                {(
                  [
                    ['all', 'Tất cả'],
                    ['learning', 'Chưa thuộc'],
                    ['mastered', 'Đã thuộc'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMasteryFilter(key)}
                    className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      masteryFilter === key
                        ? 'bg-[#0E6E5B] text-white'
                        : 'text-[#31524A] hover:text-[#0B241F]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center border border-[#0D3B31]/15 bg-[#F4F9F6] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Xem dạng bảng"
                  className={`p-1.5 ${
                    viewMode === 'table' ? 'bg-[#0E6E5B] text-white' : 'text-[#43635B]'
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  aria-label="Xem dạng thẻ"
                  className={`p-1.5 ${
                    viewMode === 'cards' ? 'bg-[#0E6E5B] text-white' : 'text-[#43635B]'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Theme Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#0D3B31]/10 pt-3">
            <button
              type="button"
              onClick={() => setThemeFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                themeFilter === 'all'
                  ? 'bg-[#0D5F50] text-white'
                  : 'bg-[#EFF6F3] text-[#2D4F47] hover:bg-[#E1EFE9]'
              }`}
            >
              Tất cả chủ đề
            </button>
            {LESSON_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeFilter(t.id)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  themeFilter === t.id
                    ? 'bg-[#0D5F50] text-white'
                    : 'bg-[#EFF6F3] text-[#2D4F47] hover:bg-[#E1EFE9]'
                }`}
              >
                {t.order}. {t.title}
              </button>
            ))}
          </div>
        </div>

        {/* Empty State */}
        {filteredWords.length === 0 ? (
          <div className="mt-8 border border-[#0D3B31]/12 bg-white px-6 py-14 text-center">
            <p className="text-base font-medium text-[#153931]">
              Không tìm thấy từ vựng phù hợp với bộ lọc hiện tại.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setThemeFilter('all');
                setHskFilter('all');
                setMasteryFilter('all');
              }}
              className="mt-4 bg-[#0E6E5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A5344]"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : viewMode === 'table' ? (
          /* Clean Editorial Table View */
          <div className="mt-6 overflow-x-auto border border-[#0D3B31]/12 bg-white">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#0D3B31]/12 bg-[#F6FAF8] text-xs font-semibold text-[#4B6B63]">
                  <th className="px-5 py-3.5">Chữ Hán</th>
                  <th className="px-4 py-3.5">Pinyin & Thanh điệu</th>
                  <th className="px-4 py-3.5">Nghĩa tiếng Việt</th>
                  <th className="hidden px-4 py-3.5 md:table-cell">Chủ đề · Cấp độ</th>
                  <th className="px-5 py-3.5 text-right">Tương tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0D3B31]/10">
                {filteredWords.map((word) => {
                  const isMastered = progress.masteredWordIds.includes(word.id);
                  const isExpanded = expandedId === word.id;
                  const theme = getThemeById(word.themeId);

                  return (
                    <tr
                      key={word.id}
                      onClick={() => setExpandedId(isExpanded ? null : word.id)}
                      className={`cursor-pointer transition-colors ${
                        isExpanded ? 'bg-[#EDF7F3]' : 'hover:bg-[#F7FBF9]'
                      }`}
                    >
                      <td className="px-5 py-4 align-top">
                        <span className="font-hanzi text-2xl font-semibold text-[#0A221D]">
                          {word.hanzi}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="font-mono-tabular text-sm font-medium text-[#0E6E5B]">
                          {word.pinyin}
                        </div>
                        <div className="mt-1 text-xs text-[#597770]">
                          {word.tones.map((t) => TONE_META[t].short).join(' · ')}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="text-sm font-semibold text-[#112E28]">{word.vietnamese}</div>
                        <div className="mt-0.5 text-xs text-[#597770]">{word.partOfSpeech}</div>
                        {isExpanded && (
                          <div className="mt-3 border-t border-[#0D3B31]/10 pt-2.5 text-xs">
                            <p className="font-hanzi text-sm text-[#0D2621]">{word.exampleHanzi}</p>
                            <p className="font-mono-tabular text-[#0E6E5B]">{word.examplePinyin}</p>
                            <p className="mt-0.5 text-[#385850]">{word.exampleVietnamese}</p>
                            <p className="mt-1.5 text-[#5D7B74]">{word.literalNote}</p>
                          </div>
                        )}
                      </td>
                      <td className="hidden px-4 py-4 align-top text-xs text-[#4C6D65] md:table-cell">
                        <span>{theme.title}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono-tabular">HSK {word.hsk}</span>
                      </td>
                      <td
                        className="px-5 py-4 align-top text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => speakMandarin(word.hanzi)}
                            aria-label={`Nghe ${word.hanzi}`}
                            title="Nghe phát âm"
                            className="flex h-8 w-8 items-center justify-center border border-[#0D3B31]/15 bg-white text-[#0E6E5B] hover:bg-[#0E6E5B] hover:text-white"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectIn3D(word)}
                            title="Khắc lên Bia Ngọc 3D"
                            className="flex h-8 w-8 items-center justify-center border border-[#0D3B31]/15 bg-white text-[#234A41] hover:bg-[#0E6E5B] hover:text-white"
                          >
                            <Box className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              playJadeChime('select');
                              onToggleMastered(word.id);
                            }}
                            className={`inline-flex h-8 items-center gap-1 px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                              isMastered
                                ? 'bg-[#0E6E5B] text-white'
                                : 'border border-[#0D3B31]/18 bg-white text-[#264A41] hover:bg-[#EAF4F0]'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">{isMastered ? 'Đã thuộc' : 'Thuộc'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Card Grid View */
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredWords.map((word) => {
              const isMastered = progress.masteredWordIds.includes(word.id);
              const theme = getThemeById(word.themeId);
              return (
                <article
                  key={word.id}
                  className={`flex flex-col justify-between border p-5 ${
                    isMastered ? 'border-[#0E6E5B]/35 bg-[#F2FAF7]' : 'border-[#0D3B31]/12 bg-white'
                  }`}
                >
                  <div>
                    <p className="text-xs text-[#54746C]">
                      {theme.title} · HSK {word.hsk} · {word.partOfSpeech}
                    </p>
                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <span className="font-hanzi text-3xl font-semibold text-[#0B241F]">
                        {word.hanzi}
                      </span>
                      <span className="font-mono-tabular text-sm font-medium text-[#0E6E5B]">
                        {word.pinyin}
                      </span>
                    </div>
                    <p className="mt-1.5 text-base font-semibold text-[#12332C]">{word.vietnamese}</p>
                    <p className="font-hanzi mt-3 text-sm text-[#1E3F38]">{word.exampleHanzi}</p>
                    <p className="mt-0.5 text-xs text-[#4C6D65]">{word.exampleVietnamese}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#0D3B31]/10 pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => speakMandarin(word.hanzi)}
                        className="inline-flex h-8 items-center gap-1 border border-[#0D3B31]/15 bg-white px-2.5 text-xs font-medium text-[#0E6E5B] hover:bg-[#0E6E5B] hover:text-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Nghe</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectIn3D(word)}
                        className="inline-flex h-8 items-center gap-1 border border-[#0D3B31]/15 bg-white px-2.5 text-xs font-medium text-[#244940] hover:bg-[#0E6E5B] hover:text-white"
                      >
                        <Box className="h-3.5 w-3.5" />
                        <span>3D</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playJadeChime('select');
                        onToggleMastered(word.id);
                      }}
                      className={`inline-flex h-8 items-center gap-1 px-3 text-xs font-semibold ${
                        isMastered
                          ? 'bg-[#0E6E5B] text-white'
                          : 'border border-[#0D3B31]/18 bg-white text-[#244940] hover:bg-[#EAF4F0]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isMastered ? 'Đã thuộc' : 'Đánh dấu'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <SiteFooter />
      </div>
    </div>
  );
}
