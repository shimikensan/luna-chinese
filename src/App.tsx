import { useCallback, useEffect, useMemo, useState } from 'react';
import JadeSanctuary3D, { CameraPreset, LightingMood } from './components/JadeSanctuary3D';
import LessonsView from './components/LessonsView';
import PracticeView from './components/PracticeView';
import SanctuaryDock from './components/SanctuaryDock';
import VocabularyView from './components/VocabularyView';
import ZaloFloatingButton from './components/ZaloFloatingButton';
import { getThemeById, getVocabById, getVocabByTheme } from './data/curriculum';
import { StudyProgress, ThemeId, VocabItem } from './types/curriculum';
import { playJadeChime, speakMandarin } from './utils/audio';

type AppTab = 'sanctuary' | 'lessons' | 'vocabulary' | 'practice';

const STORAGE_KEY = 'ngoc_lam_han_ngu_progress_v1';

const DEFAULT_PROGRESS: StudyProgress = {
  masteredWordIds: [],
  completedLessonIds: [],
  quizBestScores: {},
  lastStudiedThemeId: 'greetings',
  practiceCount: 0,
};

function loadProgress(): StudyProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StudyProgress>;
    return {
      masteredWordIds: Array.isArray(parsed.masteredWordIds) ? parsed.masteredWordIds : [],
      completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
      quizBestScores: parsed.quizBestScores && typeof parsed.quizBestScores === 'object' ? parsed.quizBestScores : {},
      lastStudiedThemeId: parsed.lastStudiedThemeId ?? 'greetings',
      practiceCount: typeof parsed.practiceCount === 'number' ? parsed.practiceCount : 0,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('sanctuary');
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());

  const [activeThemeId, setActiveThemeId] = useState<ThemeId>(progress.lastStudiedThemeId);
  const [activeWordId, setActiveWordId] = useState<string>(
    () => getThemeById(progress.lastStudiedThemeId).featuredWordId
  );

  // 3D Jade Sanctuary viewport controls
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [lightingMood, setLightingMood] = useState<LightingMood>('evening');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  // Persist study progress to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
  }, [progress]);

  const themeWords = useMemo(() => getVocabByTheme(activeThemeId), [activeThemeId]);
  const activeWord = useMemo(() => getVocabById(activeWordId), [activeWordId]);
  const wordIndex = useMemo(() => {
    const idx = themeWords.findIndex((w) => w.id === activeWord.id);
    return idx >= 0 ? idx : 0;
  }, [themeWords, activeWord.id]);

  const activeTheme = useMemo(() => getThemeById(activeThemeId), [activeThemeId]);

  const handleSelectTheme = useCallback((themeId: ThemeId, focusArtifact = false) => {
    const theme = getThemeById(themeId);
    setActiveThemeId(themeId);
    setActiveWordId(theme.featuredWordId);
    setProgress((prev) => ({ ...prev, lastStudiedThemeId: themeId }));
    if (focusArtifact) {
      setCameraPreset('artifact');
      playJadeChime('select');
      const featured = getVocabById(theme.featuredWordId);
      speakMandarin(featured.hanzi);
    }
  }, []);

  const handlePrevWord = useCallback(() => {
    const prevIdx = (wordIndex - 1 + themeWords.length) % themeWords.length;
    setActiveWordId(themeWords[prevIdx].id);
  }, [wordIndex, themeWords]);

  const handleNextWord = useCallback(() => {
    const nextIdx = (wordIndex + 1) % themeWords.length;
    setActiveWordId(themeWords[nextIdx].id);
  }, [wordIndex, themeWords]);

  const handleClickStele = useCallback(() => {
    const nextIdx = (wordIndex + 1) % themeWords.length;
    const nextWord = themeWords[nextIdx];
    setActiveWordId(nextWord.id);
    setCameraPreset('stele');
    playJadeChime('select');
    speakMandarin(nextWord.hanzi);
  }, [wordIndex, themeWords]);

  const handleToggleMastered = useCallback((wordId: string) => {
    setProgress((prev) => {
      const exists = prev.masteredWordIds.includes(wordId);
      const nextIds = exists
        ? prev.masteredWordIds.filter((id) => id !== wordId)
        : [...prev.masteredWordIds, wordId];
      return { ...prev, masteredWordIds: nextIds };
    });
  }, []);

  const handleCompleteQuiz = useCallback((themeId: ThemeId, score: number) => {
    setProgress((prev) => {
      const completed = prev.completedLessonIds.includes(themeId)
        ? prev.completedLessonIds
        : [...prev.completedLessonIds, themeId];
      const prevBest = prev.quizBestScores[themeId] ?? 0;
      return {
        ...prev,
        completedLessonIds: completed,
        quizBestScores: {
          ...prev.quizBestScores,
          [themeId]: Math.max(prevBest, score),
        },
      };
    });
  }, []);

  const handleRecordPractice = useCallback(() => {
    setProgress((prev) => ({ ...prev, practiceCount: prev.practiceCount + 1 }));
  }, []);

  const handleInspectIn3D = useCallback((word: VocabItem) => {
    setActiveThemeId(word.themeId);
    setActiveWordId(word.id);
    setCameraPreset('stele');
    setActiveTab('sanctuary');
    setDockCollapsed(false);
    playJadeChime('select');
    speakMandarin(word.hanzi);
  }, []);

  const isSanctuary = activeTab === 'sanctuary';
  const isLightHeader = !isSanctuary || lightingMood === 'morning';

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Dedicated persistent WebGL 3D Jade Sanctuary mounted outside UI overlays */}
      <JadeSanctuary3D
        activeThemeId={activeThemeId}
        activeWord={activeWord}
        cameraPreset={cameraPreset}
        lightingMood={lightingMood}
        autoRotate={autoRotate}
        paused={!isSanctuary}
        onSelectTheme={(id) => handleSelectTheme(id, true)}
        onClickStele={handleClickStele}
      />

      {/* Strict 3-Zone Top Navigation Bar (solid/rgba surface, zero backdrop-filter over WebGL) */}
      <header
        className={`fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6 lg:gap-8 lg:px-8 border-b transition-colors ${
          isLightHeader
            ? 'border-[#0D3B31]/12 bg-[#F2F7F4]/96 text-[#0B241F]'
            : 'border-[#59B89D]/20 bg-[#081916]/94 text-[#EFF8F5]'
        }`}
      >
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('sanctuary')}
          className="font-display text-base font-semibold tracking-wide whitespace-nowrap shrink-0 sm:text-xl"
        >
          LUNA
        </button>

        {/* Zone 2: 4 Single-line Navigation Links (no scrollbars, no clipping) */}
        <nav
          aria-label="Điều hướng chính"
          className="flex h-full items-center gap-2.5 sm:gap-6 lg:gap-7"
        >
          {(
            [
              ['sanctuary', 'Không gian 3D', '3D'],
              ['lessons', 'Bài học', 'Bài học'],
              ['vocabulary', 'Từ vựng', 'Từ vựng'],
              ['practice', 'Luyện tập', 'Luyện tập'],
            ] as [AppTab, string, string][]
          ).map(([tab, fullLabel, mobileLabel]) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`relative flex h-full items-center text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
                  active
                    ? isLightHeader
                      ? 'text-[#0E6E5B] font-semibold'
                      : 'text-[#ECC96E] font-semibold'
                    : isLightHeader
                    ? 'text-[#3F5F57] hover:text-[#0B241F]'
                    : 'text-[#A5CCC0] hover:text-white'
                }`}
              >
                <span className="sm:hidden">{mobileLabel}</span>
                <span className="hidden sm:inline">{fullLabel}</span>
                {active && (
                  <span
                    className={`absolute inset-x-0 bottom-0 h-[2px] ${
                      isLightHeader ? 'bg-[#0E6E5B]' : 'bg-[#ECC96E]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'lessons') {
                setActiveTab('practice');
              } else {
                setActiveTab('lessons');
              }
            }}
            className="bg-[#0E6E5B] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#13856F] whitespace-nowrap shrink-0 sm:px-4 sm:py-2 sm:text-xs"
          >
            {activeTab === 'lessons' ? 'Luyện nhanh' : 'Học ngay'}
          </button>
        </div>
      </header>

      {/* 3D Sanctuary Minimal Corner Caption + Collapsible Bottom Dock */}
      {isSanctuary && (
        <>
          <div className="pointer-events-none fixed left-4 top-20 z-20 sm:left-8">
            <p
              className={`text-xs font-medium ${
                lightingMood === 'morning' ? 'text-[#0E5648]' : 'text-[#9CD9C6]'
              }`}
            >
              {activeTheme.order}. {activeTheme.title} · {activeTheme.artifactName}
            </p>
            <p
              className={`mt-0.5 text-xs ${
                lightingMood === 'morning' ? 'text-[#2D5A50]' : 'text-[#7FA99D]'
              }`}
            >
              Kéo để xoay góc nhìn · Nhấn vật phẩm hoặc Bia Ngọc để nghe
            </p>
          </div>

          <SanctuaryDock
            activeThemeId={activeThemeId}
            activeWord={activeWord}
            wordIndex={wordIndex}
            totalThemeWords={themeWords.length}
            cameraPreset={cameraPreset}
            lightingMood={lightingMood}
            autoRotate={autoRotate}
            collapsed={dockCollapsed}
            onToggleCollapse={() => setDockCollapsed((v) => !v)}
            onSelectTheme={(id) => handleSelectTheme(id, true)}
            onPrevWord={handlePrevWord}
            onNextWord={handleNextWord}
            onChangeCameraPreset={setCameraPreset}
            onToggleLighting={() =>
              setLightingMood((m) => (m === 'evening' ? 'morning' : 'evening'))
            }
            onToggleAutoRotate={() => setAutoRotate((v) => !v)}
            onOpenLesson={(id) => {
              setActiveThemeId(id);
              setActiveTab('lessons');
            }}
          />
        </>
      )}

      {/* Interactive Learning Workspaces (layered cleanly above paused WebGL canvas) */}
      {!isSanctuary && (
        <main className="fixed inset-0 z-20 h-full w-full">
          {activeTab === 'lessons' && (
            <LessonsView
              activeThemeId={activeThemeId}
              progress={progress}
              onSelectTheme={(id) => handleSelectTheme(id, false)}
              onToggleMastered={handleToggleMastered}
              onInspectIn3D={handleInspectIn3D}
              onCompleteQuiz={(id, score) => handleCompleteQuiz(id, score)}
            />
          )}

          {activeTab === 'vocabulary' && (
            <VocabularyView
              progress={progress}
              onToggleMastered={handleToggleMastered}
              onInspectIn3D={handleInspectIn3D}
            />
          )}

          {activeTab === 'practice' && (
            <PracticeView
              initialThemeId={activeThemeId}
              progress={progress}
              onToggleMastered={handleToggleMastered}
              onRecordPractice={handleRecordPractice}
            />
          )}
        </main>
      )}

      {/* Floating bottom-right Zalo chat button for student-teacher messaging */}
      <ZaloFloatingButton />
    </div>
  );
}
