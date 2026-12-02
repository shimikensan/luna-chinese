export type ThemeId =
  | 'greetings'
  | 'dining'
  | 'travel'
  | 'shopping'
  | 'family'
  | 'study';

export type ToneNumber = 1 | 2 | 3 | 4 | 5;

export interface VocabItem {
  id: string;
  themeId: ThemeId;
  hanzi: string;
  pinyin: string;
  pinyinPlain: string;
  vietnamese: string;
  partOfSpeech: string;
  hsk: 1 | 2;
  tones: ToneNumber[];
  exampleHanzi: string;
  examplePinyin: string;
  exampleVietnamese: string;
  literalNote: string;
}

export interface DialogueLine {
  id: string;
  speaker: string;
  speakerHanzi: string;
  hanzi: string;
  pinyin: string;
  vietnamese: string;
}

export interface GrammarPoint {
  id: string;
  title: string;
  formula: string;
  explanation: string;
  examples: {
    hanzi: string;
    pinyin: string;
    vietnamese: string;
  }[];
}

export type QuizQuestionType = 'meaning' | 'listening' | 'sentence';

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  prompt: string;
  hanziPrompt?: string;
  pinyinHint?: string;
  audioText?: string;
  options?: string[];
  correctAnswer: string;
  sentenceTokens?: string[];
  explanation: string;
}

export interface LessonTheme {
  id: ThemeId;
  order: string;
  title: string;
  hanziTitle: string;
  pinyinTitle: string;
  subtitle: string;
  hskRange: string;
  artifactName: string;
  artifactSummary: string;
  featuredWordId: string;
  dialogueTitle: string;
  dialogue: DialogueLine[];
  grammar: GrammarPoint[];
  quiz: QuizQuestion[];
}

export interface StudyProgress {
  masteredWordIds: string[];
  completedLessonIds: ThemeId[];
  quizBestScores: Partial<Record<ThemeId, number>>;
  lastStudiedThemeId: ThemeId;
  practiceCount: number;
}
