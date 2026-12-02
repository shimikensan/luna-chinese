import {
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LESSON_THEMES, TONE_META, getThemeById, getVocabByTheme } from '../data/curriculum';
import { StudyProgress, ThemeId, VocabItem } from '../types/curriculum';
import { playJadeChime, speakMandarin, stopMandarinSpeech } from '../utils/audio';
import SiteFooter from './SiteFooter';

type LessonStep = 'vocab' | 'dialogue' | 'grammar' | 'quiz';

interface LessonsViewProps {
  activeThemeId: ThemeId;
  progress: StudyProgress;
  onSelectTheme: (themeId: ThemeId) => void;
  onToggleMastered: (wordId: string) => void;
  onInspectIn3D: (word: VocabItem) => void;
  onCompleteQuiz: (themeId: ThemeId, score: number, total: number) => void;
}

export default function LessonsView({
  activeThemeId,
  progress,
  onSelectTheme,
  onToggleMastered,
  onInspectIn3D,
  onCompleteQuiz,
}: LessonsViewProps) {
  const [step, setStep] = useState<LessonStep>('vocab');
  const [showDialoguePinyin, setShowDialoguePinyin] = useState(true);
  const [showDialogueVi, setShowDialogueVi] = useState(true);
  const [playingLineId, setPlayingLineId] = useState<string | null>(null);
  const dialogueSeqRef = useRef<boolean>(false);

  // Quiz state
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [builtTokens, setBuiltTokens] = useState<string[]>([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const theme = getThemeById(activeThemeId);
  const themeWords = getVocabByTheme(activeThemeId);
  const masteredInTheme = themeWords.filter((w) => progress.masteredWordIds.includes(w.id)).length;

  // Reset quiz & stop dialogue playback when switching themes
  useEffect(() => {
    dialogueSeqRef.current = false;
    stopMandarinSpeech();
    setPlayingLineId(null);
    setQIndex(0);
    setSelectedOption(null);
    setBuiltTokens([]);
    setIsSubmitted(false);
    setScore(0);
    setQuizFinished(false);
  }, [activeThemeId]);

  useEffect(() => {
    return () => {
      dialogueSeqRef.current = false;
      stopMandarinSpeech();
    };
  }, []);

  const handlePlayFullDialogue = () => {
    if (dialogueSeqRef.current) {
      dialogueSeqRef.current = false;
      stopMandarinSpeech();
      setPlayingLineId(null);
      return;
    }

    dialogueSeqRef.current = true;
    const playLineAt = (idx: number) => {
      if (!dialogueSeqRef.current || idx >= theme.dialogue.length) {
        dialogueSeqRef.current = false;
        setPlayingLineId(null);
        return;
      }
      const line = theme.dialogue[idx];
      setPlayingLineId(line.id);
      speakMandarin(line.hanzi, {
        rate: 0.88,
        onEnd: () => {
          if (dialogueSeqRef.current) {
            window.setTimeout(() => playLineAt(idx + 1), 350);
          }
        },
      });
    };
    playLineAt(0);
  };

  const currentQuestion = theme.quiz[qIndex];

  const handleCheckAnswer = () => {
    if (!currentQuestion || isSubmitted) return;
    const answer =
      currentQuestion.type === 'sentence' ? builtTokens.join('') : selectedOption ?? '';
    if (!answer) return;

    const correct = answer === currentQuestion.correctAnswer;
    setIsSubmitted(true);
    if (correct) {
      setScore((prev) => prev + 1);
      playJadeChime('correct');
    } else {
      playJadeChime('wrong');
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= theme.quiz.length) {
      setQuizFinished(true);
      playJadeChime('complete');
      onCompleteQuiz(theme.id, score, theme.quiz.length);
    } else {
      setQIndex((prev) => prev + 1);
      setSelectedOption(null);
      setBuiltTokens([]);
      setIsSubmitted(false);
    }
  };

  const handleRestartQuiz = () => {
    setQIndex(0);
    setSelectedOption(null);
    setBuiltTokens([]);
    setIsSubmitted(false);
    setScore(0);
    setQuizFinished(false);
  };

  const handleToggleSentenceToken = (token: string) => {
    if (isSubmitted) return;
    if (builtTokens.includes(token)) {
      setBuiltTokens((prev) => prev.filter((t) => t !== token));
    } else {
      setBuiltTokens((prev) => [...prev, token]);
    }
  };

  const isAnswerCorrect =
    isSubmitted &&
    currentQuestion &&
    (currentQuestion.type === 'sentence'
      ? builtTokens.join('') === currentQuestion.correctAnswer
      : selectedOption === currentQuestion.correctAnswer);

  return (
    <div className="h-full overflow-y-auto bg-[#F2F7F4] text-[#0D2621] jade-scroll">
      <div className="mx-auto max-w-[1220px] px-4 pb-16 pt-24 sm:px-6 lg:px-8">
        {/* Page Heading & Quiet Progress Summary */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#0D3B31]/12 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-[#0E6E5B]">
              Lộ trình tự học theo chủ đề · {LESSON_THEMES.length} bài học tương tác
            </p>
            <h1 className="font-display mt-1.5 text-3xl font-semibold tracking-tight text-[#0A221D] sm:text-4xl">
              Bài học tiếng Trung ứng dụng
            </h1>
          </div>

          <div className="flex items-center gap-4 text-sm text-[#3E5D55]">
            <span className="font-mono-tabular">
              Hoàn thành <strong className="text-[#0A221D]">{progress.completedLessonIds.length}/{LESSON_THEMES.length}</strong> bài
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Từ đã thuộc <strong className="text-[#0A221D]">{progress.masteredWordIds.length}/60</strong>
            </span>
          </div>
        </div>

        {/* Two-Column Desktop Layout: Topic Rail + Active Lesson Stage */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Rail: 6 Themed Lessons */}
          <aside className="lg:col-span-4">
            <h2 className="text-xs font-semibold text-[#4B6B63]">Danh sách chủ đề</h2>
            <div className="mt-3 flex flex-col divide-y divide-[#0D3B31]/10 border border-[#0D3B31]/12 bg-white">
              {LESSON_THEMES.map((item) => {
                const isSelected = item.id === activeThemeId;
                const isDone = progress.completedLessonIds.includes(item.id);
                const best = progress.quizBestScores[item.id];
                const words = getVocabByTheme(item.id);
                const masteredCount = words.filter((w) => progress.masteredWordIds.includes(w.id)).length;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playJadeChime('select');
                      onSelectTheme(item.id);
                    }}
                    className={`w-full px-4 py-4 text-left transition-colors ${
                      isSelected
                        ? 'bg-[#0E5E4F] text-white'
                        : 'bg-white text-[#0D2621] hover:bg-[#EAF4F0]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-sm">
                        {item.order}. {item.title}
                      </span>
                      <span
                        className={`font-hanzi text-base ${
                          isSelected ? 'text-[#F0D384]' : 'text-[#0E6E5B]'
                        }`}
                      >
                        {item.hanziTitle}
                      </span>
                    </div>
                    <div
                      className={`mt-1.5 flex items-center gap-2 text-xs ${
                        isSelected ? 'text-[#C8EAE0]' : 'text-[#527068]'
                      }`}
                    >
                      <span>{item.hskRange}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {masteredCount}/{words.length} từ
                      </span>
                      {isDone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Check className="h-3 w-3" />
                            <span>{best !== undefined ? `${best}/5 điểm` : 'Đã xong'}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Main Stage: Active Theme 4-Step Interactive Lesson */}
          <section className="lg:col-span-8">
            <div className="border border-[#0D3B31]/12 bg-white p-6 sm:p-8">
              {/* Theme Header */}
              <div className="flex flex-col justify-between gap-4 border-b border-[#0D3B31]/10 pb-6 sm:flex-row sm:items-start">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#4C6D65]">
                    <span>Chủ đề {theme.order}</span>
                    <span aria-hidden="true">·</span>
                    <span>{theme.hskRange}</span>
                    <span aria-hidden="true">·</span>
                    <span>Biểu trưng 3D: {theme.artifactName}</span>
                  </div>
                  <h2 className="font-display mt-2 text-2xl font-semibold text-[#0B241F] sm:text-3xl">
                    {theme.title}{' '}
                    <span className="font-hanzi font-normal text-[#0E6E5B]">{theme.hanziTitle}</span>
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#43635B]">
                    {theme.subtitle}
                  </p>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <p className="text-xs text-[#54746C]">Tiến độ từ vựng</p>
                  <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#0E6E5B]">
                    {masteredInTheme}/{themeWords.length}
                  </p>
                </div>
              </div>

              {/* 4-Step Interactive Lesson Navigation Tabs */}
              <div className="mt-6 grid grid-cols-2 gap-1 bg-[#E9F2EE] p-1 sm:grid-cols-4">
                {(
                  [
                    ['vocab', '1. Từ vựng'],
                    ['dialogue', '2. Hội thoại'],
                    ['grammar', '3. Ngữ pháp'],
                    ['quiz', '4. Kiểm tra'],
                  ] as [LessonStep, string][]
                ).map(([stepId, label]) => (
                  <button
                    key={stepId}
                    type="button"
                    onClick={() => setStep(stepId)}
                    className={`px-2.5 py-2 text-center text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                      step === stepId
                        ? 'bg-[#0D5F50] text-white'
                        : 'text-[#31524A] hover:bg-white/70 hover:text-[#0B241F]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* STEP 1: VOCABULARY */}
              {step === 'vocab' && (
                <div className="mt-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C6D65]">
                    <span>Nhấn vào biểu tượng loa để nghe phát âm chuẩn hoặc khắc chữ lên Bia Ngọc 3D.</span>
                    <button
                      type="button"
                      onClick={() => setStep('dialogue')}
                      className="inline-flex items-center gap-1 font-semibold text-[#0E6E5B] hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>Sang phần Hội thoại</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {themeWords.map((word) => {
                      const isMastered = progress.masteredWordIds.includes(word.id);
                      return (
                        <article
                          key={word.id}
                          className={`border p-5 transition-colors ${
                            isMastered
                              ? 'border-[#0E6E5B]/35 bg-[#F2FAF7]'
                              : 'border-[#0D3B31]/12 bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-baseline gap-2.5">
                                <span className="font-hanzi text-3xl font-semibold text-[#0B241F]">
                                  {word.hanzi}
                                </span>
                                <span className="font-mono-tabular text-sm font-medium text-[#0E6E5B]">
                                  {word.pinyin}
                                </span>
                              </div>
                              <p className="mt-1.5 text-base font-semibold text-[#13332C]">
                                {word.vietnamese}
                              </p>
                              <p className="mt-1 text-xs text-[#54746C]">
                                {word.partOfSpeech} · HSK {word.hsk} ·{' '}
                                {word.tones.map((t) => TONE_META[t].short).join('-')}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => speakMandarin(word.hanzi, { rate: 0.92 })}
                                aria-label={`Nghe ${word.hanzi}`}
                                title="Nghe tốc độ chuẩn"
                                className="flex h-9 w-9 items-center justify-center border border-[#0D3B31]/15 bg-[#F4F9F6] text-[#0E6E5B] transition-colors hover:bg-[#0E6E5B] hover:text-white"
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => speakMandarin(word.hanzi, { rate: 0.6 })}
                                title="Nghe tốc độ chậm 0.6x"
                                className="flex h-9 items-center justify-center border border-[#0D3B31]/15 bg-[#F4F9F6] px-2 font-mono-tabular text-xs font-medium text-[#375A52] transition-colors hover:bg-[#0E6E5B] hover:text-white"
                              >
                                0.6x
                              </button>
                            </div>
                          </div>

                          <div className="mt-4 border-t border-[#0D3B31]/10 pt-3">
                            <p className="font-hanzi text-sm text-[#102B25]">{word.exampleHanzi}</p>
                            <p className="font-mono-tabular mt-0.5 text-xs text-[#4C6D65]">
                              {word.examplePinyin}
                            </p>
                            <p className="mt-1 text-xs text-[#315048]">{word.exampleVietnamese}</p>
                            <p className="mt-2 text-xs text-[#607D76]">{word.literalNote}</p>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                playJadeChime('select');
                                onToggleMastered(word.id);
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                isMastered
                                  ? 'bg-[#0E6E5B] text-white hover:bg-[#0A5344]'
                                  : 'border border-[#0D3B31]/20 bg-white text-[#1C3D35] hover:bg-[#EBF4F0]'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{isMastered ? 'Đã thuộc' : 'Đánh dấu thuộc'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onInspectIn3D(word)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E6E5B] hover:text-[#084539] hover:underline whitespace-nowrap shrink-0"
                            >
                              <Box className="h-3.5 w-3.5" />
                              <span>Xem Bia 3D</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 2: INTERACTIVE DIALOGUE */}
              {step === 'dialogue' && (
                <div className="mt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0D3B31]/10 pb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-[#0B241F]">{theme.dialogueTitle}</h3>
                      <p className="text-xs text-[#517169]">
                        Luyện nghe từng câu hoặc nghe cả đoạn để nắm ngữ điệu thực tế.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowDialoguePinyin((v) => !v)}
                        className="inline-flex items-center gap-1.5 border border-[#0D3B31]/15 bg-[#F4F9F6] px-3 py-1.5 text-xs font-medium text-[#21453D] hover:bg-[#E7F2ED] whitespace-nowrap shrink-0"
                      >
                        {showDialoguePinyin ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        <span>Pinyin</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDialogueVi((v) => !v)}
                        className="inline-flex items-center gap-1.5 border border-[#0D3B31]/15 bg-[#F4F9F6] px-3 py-1.5 text-xs font-medium text-[#21453D] hover:bg-[#E7F2ED] whitespace-nowrap shrink-0"
                      >
                        {showDialogueVi ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        <span>Nghĩa Việt</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePlayFullDialogue}
                        className="inline-flex items-center gap-1.5 bg-[#0E6E5B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B5748] whitespace-nowrap shrink-0"
                      >
                        {playingLineId ? (
                          <>
                            <Square className="h-3.5 w-3.5" />
                            <span>Dừng đọc</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            <span>Nghe cả đoạn</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    {theme.dialogue.map((line, idx) => {
                      const isPlaying = playingLineId === line.id;
                      const isSecondSpeaker = idx % 2 === 1;
                      return (
                        <div
                          key={line.id}
                          className={`flex items-start justify-between gap-4 border p-4 transition-colors ${
                            isPlaying
                              ? 'border-[#0E6E5B] bg-[#E8F6F1]'
                              : isSecondSpeaker
                              ? 'border-[#0D3B31]/10 bg-[#F8FBF9]'
                              : 'border-[#0D3B31]/10 bg-white'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 text-xs text-[#4C6D65]">
                              <span className="font-semibold text-[#0E6E5B]">{line.speaker}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-hanzi">{line.speakerHanzi}</span>
                            </div>
                            <p className="font-hanzi mt-1.5 text-xl font-medium text-[#0A221D]">
                              {line.hanzi}
                            </p>
                            {showDialoguePinyin && (
                              <p className="font-mono-tabular mt-1 text-xs text-[#0E6E5B]">
                                {line.pinyin}
                              </p>
                            )}
                            {showDialogueVi && (
                              <p className="mt-1.5 text-sm text-[#385850]">{line.vietnamese}</p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              dialogueSeqRef.current = false;
                              setPlayingLineId(line.id);
                              speakMandarin(line.hanzi, {
                                rate: 0.88,
                                onEnd: () => setPlayingLineId(null),
                              });
                            }}
                            aria-label={`Nghe câu thoại của ${line.speaker}`}
                            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#0D3B31]/15 bg-white text-[#0E6E5B] hover:bg-[#0E6E5B] hover:text-white"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setStep('grammar')}
                      className="inline-flex items-center gap-2 bg-[#0E6E5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5344] whitespace-nowrap shrink-0"
                    >
                      <span>Tiếp tục: Ngữ pháp trọng tâm</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: GRAMMAR */}
              {step === 'grammar' && (
                <div className="mt-6 space-y-6">
                  {theme.grammar.map((g, idx) => (
                    <article key={g.id} className="border border-[#0D3B31]/12 bg-[#FAFCFB] p-6">
                      <p className="text-xs font-medium text-[#0E6E5B]">Điểm ngữ pháp 0{idx + 1}</p>
                      <h3 className="mt-1 text-lg font-semibold text-[#0B241F]">{g.title}</h3>
                      <div className="mt-3 border border-[#0E6E5B]/20 bg-[#EBF6F2] px-4 py-3 font-mono-tabular text-sm font-medium text-[#0A4D40]">
                        {g.formula}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#385850]">{g.explanation}</p>

                      <div className="mt-4 divide-y divide-[#0D3B31]/10 border-t border-[#0D3B31]/10">
                        {g.examples.map((ex, exIdx) => (
                          <div key={exIdx} className="flex items-center justify-between gap-4 py-3">
                            <div>
                              <p className="font-hanzi text-lg text-[#0B241F]">{ex.hanzi}</p>
                              <p className="font-mono-tabular text-xs text-[#0E6E5B]">{ex.pinyin}</p>
                              <p className="mt-0.5 text-sm text-[#43635B]">{ex.vietnamese}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakMandarin(ex.hanzi)}
                              aria-label={`Nghe ví dụ ${ex.hanzi}`}
                              className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#0D3B31]/15 bg-white text-[#0E6E5B] hover:bg-[#0E6E5B] hover:text-white"
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </article>
                  ))}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setStep('quiz')}
                      className="inline-flex items-center gap-2 bg-[#0E6E5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5344] whitespace-nowrap shrink-0"
                    >
                      <span>Bắt đầu bài kiểm tra (5 câu)</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: INTERACTIVE QUIZ */}
              {step === 'quiz' && (
                <div className="mt-6">
                  {quizFinished ? (
                    <div className="border border-[#0E6E5B]/25 bg-[#F2FAF7] p-8 text-center">
                      <CheckCircle2 className="mx-auto h-12 w-12 text-[#0E6E5B]" />
                      <h3 className="font-display mt-3 text-2xl font-semibold text-[#0B241F]">
                        Hoàn thành bài kiểm tra!
                      </h3>
                      <p className="mt-2 text-sm text-[#3F6058]">
                        Bạn đã đạt{' '}
                        <strong className="font-mono-tabular text-lg text-[#0E6E5B]">
                          {score}/{theme.quiz.length}
                        </strong>{' '}
                        câu chính xác trong chủ đề <strong>{theme.title}</strong>.
                      </p>

                      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={handleRestartQuiz}
                          className="inline-flex items-center gap-2 border border-[#0D3B31]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#153931] hover:bg-[#EAF4F0] whitespace-nowrap shrink-0"
                        >
                          <RotateCcw className="h-4 w-4" />
                          <span>Làm lại bài kiểm tra</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextIdx =
                              (LESSON_THEMES.findIndex((t) => t.id === theme.id) + 1) %
                              LESSON_THEMES.length;
                            onSelectTheme(LESSON_THEMES[nextIdx].id);
                            setStep('vocab');
                          }}
                          className="inline-flex items-center gap-2 bg-[#0E6E5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5344] whitespace-nowrap shrink-0"
                        >
                          <span>Học chủ đề tiếp theo</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    currentQuestion && (
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#4C6D65]">
                          <span className="font-mono-tabular font-semibold text-[#0E6E5B]">
                            Câu {qIndex + 1}/{theme.quiz.length}
                          </span>
                          <span className="font-mono-tabular">
                            Điểm hiện tại: {score}
                          </span>
                        </div>

                        <div className="mt-2 h-1.5 w-full bg-[#E4EFEA]">
                          <div
                            className="h-full bg-[#0E6E5B] transition-transform duration-200"
                            style={{ width: `${((qIndex + 1) / theme.quiz.length) * 100}%` }}
                          />
                        </div>

                        <div className="mt-6">
                          <h3 className="text-lg font-semibold text-[#0B241F]">
                            {currentQuestion.prompt}
                          </h3>

                          {currentQuestion.hanziPrompt && (
                            <div className="mt-4 flex items-baseline gap-3 border border-[#0D3B31]/10 bg-[#F6FAF8] px-5 py-4">
                              <span className="font-hanzi text-3xl font-semibold text-[#0B241F]">
                                {currentQuestion.hanziPrompt}
                              </span>
                              {currentQuestion.pinyinHint && (
                                <span className="font-mono-tabular text-sm text-[#0E6E5B]">
                                  {currentQuestion.pinyinHint}
                                </span>
                              )}
                            </div>
                          )}

                          {currentQuestion.type === 'listening' && currentQuestion.audioText && (
                            <div className="mt-4 flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => speakMandarin(currentQuestion.audioText!, { rate: 0.85 })}
                                className="inline-flex items-center gap-2 bg-[#0E6E5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5344]"
                              >
                                <Volume2 className="h-4 w-4" />
                                <span>Phát âm thanh</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => speakMandarin(currentQuestion.audioText!, { rate: 0.58 })}
                                className="inline-flex items-center gap-1.5 border border-[#0D3B31]/20 bg-white px-3.5 py-2.5 text-xs font-medium text-[#20453D] hover:bg-[#EAF4F0]"
                              >
                                <span>Nghe chậm</span>
                              </button>
                            </div>
                          )}

                          {/* Multiple Choice Options */}
                          {currentQuestion.options && (
                            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {currentQuestion.options.map((opt) => {
                                const isChosen = selectedOption === opt;
                                const isRightOpt = opt === currentQuestion.correctAnswer;
                                let style =
                                  'border-[#0D3B31]/15 bg-white text-[#102B25] hover:border-[#0E6E5B] hover:bg-[#F3FAF7]';
                                if (isSubmitted) {
                                  if (isRightOpt) {
                                    style = 'border-[#0E6E5B] bg-[#E6F7F1] text-[#084539] font-semibold';
                                  } else if (isChosen) {
                                    style = 'border-[#BE123C] bg-[#FFF1F3] text-[#9F1239]';
                                  }
                                } else if (isChosen) {
                                  style = 'border-[#0E6E5B] bg-[#EBF7F3] text-[#0A4D40] font-semibold';
                                }

                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    disabled={isSubmitted}
                                    onClick={() => setSelectedOption(opt)}
                                    className={`border px-4 py-3.5 text-left text-sm transition-colors ${style}`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Sentence Builder Question */}
                          {currentQuestion.type === 'sentence' && currentQuestion.sentenceTokens && (
                            <div className="mt-5">
                              <div className="min-h-[60px] border border-[#0D3B31]/20 bg-[#F7FBF9] p-3">
                                {builtTokens.length === 0 ? (
                                  <p className="py-1.5 text-xs text-[#6B8780]">
                                    Nhấn vào từng thẻ chữ bên dưới theo đúng thứ tự câu...
                                  </p>
                                ) : (
                                  <div className="flex flex-wrap gap-2">
                                    {builtTokens.map((tok) => (
                                      <button
                                        key={tok}
                                        type="button"
                                        disabled={isSubmitted}
                                        onClick={() => handleToggleSentenceToken(tok)}
                                        className="font-hanzi border border-[#0E6E5B] bg-[#0E6E5B] px-3.5 py-1.5 text-lg font-medium text-white"
                                      >
                                        {tok}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="mt-3 flex flex-wrap gap-2">
                                {currentQuestion.sentenceTokens.map((tok) => {
                                  const used = builtTokens.includes(tok);
                                  return (
                                    <button
                                      key={tok}
                                      type="button"
                                      disabled={isSubmitted || used}
                                      onClick={() => handleToggleSentenceToken(tok)}
                                      className={`font-hanzi border px-4 py-2 text-lg transition-colors ${
                                        used
                                          ? 'border-[#0D3B31]/10 bg-[#EEF4F1] text-[#9BB2AC]'
                                          : 'border-[#0D3B31]/20 bg-white text-[#0B241F] hover:border-[#0E6E5B] hover:bg-[#EAF6F1]'
                                      }`}
                                    >
                                      {tok}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Feedback Panel (Explicit icon + text, never hue-only) */}
                          {isSubmitted && (
                            <div
                              className={`mt-5 flex items-start gap-3 border p-4 ${
                                isAnswerCorrect
                                  ? 'border-[#0E6E5B]/35 bg-[#EAF7F2] text-[#0A463B]'
                                  : 'border-[#BE123C]/30 bg-[#FFF2F4] text-[#881337]'
                              }`}
                            >
                              {isAnswerCorrect ? (
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0E6E5B]" />
                              ) : (
                                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#BE123C]" />
                              )}
                              <div className="text-sm">
                                <p className="font-semibold">
                                  {isAnswerCorrect
                                    ? 'Chính xác!'
                                    : `Chưa đúng — Đáp án đúng: ${currentQuestion.correctAnswer}`}
                                </p>
                                <p className="mt-1 text-xs leading-relaxed opacity-90">
                                  {currentQuestion.explanation}
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Action Footer */}
                          <div className="mt-6 flex items-center justify-end gap-3">
                            {!isSubmitted ? (
                              <button
                                type="button"
                                onClick={handleCheckAnswer}
                                disabled={
                                  currentQuestion.type === 'sentence'
                                    ? builtTokens.length === 0
                                    : !selectedOption
                                }
                                className="bg-[#0E6E5B] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0A5344] disabled:cursor-not-allowed disabled:bg-[#A6C4BC]"
                              >
                                Kiểm tra đáp án
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={handleNextQuestion}
                                className="inline-flex items-center gap-2 bg-[#0E6E5B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5344]"
                              >
                                <span>
                                  {qIndex + 1 >= theme.quiz.length ? 'Xem kết quả' : 'Câu tiếp theo'}
                                </span>
                                <ArrowRight className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
        <SiteFooter />
      </div>
    </div>
  );
}
