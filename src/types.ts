// Спільні типи даних застосунку.

export type CEFR = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export const CEFR_LEVELS: CEFR[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export type PartOfSpeech =
  | 'noun' | 'verb' | 'adjective' | 'adverb' | 'phrasal verb' | 'phrase'
  | 'preposition' | 'conjunction' | 'pronoun' | 'interjection' | 'other';

export const POS_UA: Record<PartOfSpeech, string> = {
  noun: 'іменник', verb: 'дієслово', adjective: 'прикметник', adverb: 'прислівник',
  'phrasal verb': 'фразове дієслово', phrase: 'вираз', preposition: 'прийменник',
  conjunction: 'сполучник', pronoun: 'займенник', interjection: 'вигук', other: 'інше',
};

/** Одне значення слова: власний переклад і власний приклад. */
export interface Sense {
  ua: string;              // переклад; кілька синонімічних перекладів через кому
  pos?: PartOfSpeech;      // якщо значення має іншу частину мови
  definition?: string;     // англійське визначення (для Spelling Practice)
  example: string;
  exampleUa: string;
}

/** Стан FSRS (дати — у мілісекундах, щоб IndexedDB міг індексувати). */
export interface FsrsState {
  due: number;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;           // 0 New, 1 Learning, 2 Review, 3 Relearning
  last_review?: number;
}

/** Стан SM-2 рахується паралельно, тож перемикання алгоритму нічого не втрачає. */
export interface Sm2State {
  ease: number;
  interval: number;        // днів
  reps: number;
  due: number;
}

export interface WordStats {
  reviews: number;
  correct: number;
  wrong: number;
  activeCorrect: number;   // правильні відповіді у вправах з активним пригадуванням (введення)
  lastActive?: number;     // остання вправа з активним пригадуванням
  introducedAt?: number;   // коли слово вперше потрапило в навчання
}

export interface Word {
  id: string;
  en: string;
  pos: PartOfSpeech;
  ipa: string;              // IPA (британська або загальна)
  ipaUs?: string;
  senses: Sense[];          // мінімум одне
  synonyms: string[];
  antonyms: string[];
  collocations: string[];
  forms: string[];          // напр. go, went, gone, goes, going
  level?: CEFR;
  category?: string;
  notes?: string;
  image?: string;           // URL або data:URI
  audioUs?: string;         // URL аудіо (кешується)
  audioUk?: string;
  createdAt: number;
  updatedAt: number;
  favorite: 0 | 1;
  known: 0 | 1;             // «уже знаю» — виключено з навчання
  inStudy: 0 | 1;           // додане до навчання (бібліотечні слова — лише після вибору)
  deckIds: string[];
  source: 'library' | 'user' | 'import';
  fsrs: FsrsState;
  sm2: Sm2State;
  stats: WordStats;
}

export type Rating = 1 | 2 | 3 | 4; // Again, Hard, Good, Easy
export const RATING_LABEL: Record<Rating, string> = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' };
export const RATING_UA: Record<Rating, string> = {
  1: 'Не пам\'ятаю', 2: 'Важко', 3: 'Добре', 4: 'Легко',
};

export type ExerciseMode =
  | 'flashcard' | 'choice' | 'recall' | 'spelling' | 'listening' | 'blank';

export const MODE_UA: Record<ExerciseMode, string> = {
  flashcard: 'Флешкартки',
  choice: 'English → Українська',
  recall: 'Українська → English',
  spelling: 'Правопис',
  listening: 'Аудіювання',
  blank: 'Пропущене слово',
};

/** Чи вимагає режим активного пригадування (введення з клавіатури). */
export const ACTIVE_MODES: ExerciseMode[] = ['recall', 'spelling', 'listening', 'blank'];

export interface ReviewLog {
  id?: number;
  wordId: string;
  ts: number;
  day: string;              // YYYY-MM-DD (локальний)
  mode: ExerciseMode;
  rating: Rating;
  correct: boolean | null;  // null — самооцінка (флешкартка)
  ms: number;               // час відповіді
  answer?: string;
  wasNew: boolean;
  prevState: number;
  stabilityAfter: number;
  intervalDays: number;
}

export interface Deck {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: number;
}

export type Algorithm = 'fsrs' | 'sm2';
export type Direction = 'both' | 'en-ua' | 'ua-en';
export type Accent = 'us' | 'uk';
export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
  id: 'main';
  newPerDay: number;
  newLimitEnabled: boolean;
  sessionSize: number;
  enabledModes: ExerciseMode[];
  direction: Direction;
  accent: Accent;
  autoplay: boolean;
  speechRate: number;
  theme: Theme;
  reminderEnabled: boolean;
  reminderTime: string;     // HH:MM
  algorithm: Algorithm;
  retention: number;        // бажана ймовірність пригадування (FSRS)
  maxInterval: number;
  typoTolerance: boolean;
  uiLang: 'uk' | 'en';
  name: string;
  dailyGoal: number;        // повторень на день — для тижневого прогресу
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'main',
  newPerDay: 10,
  newLimitEnabled: true,
  sessionSize: 20,
  enabledModes: ['flashcard', 'choice', 'recall', 'spelling', 'listening', 'blank'],
  direction: 'both',
  accent: 'us',
  autoplay: true,
  speechRate: 0.9,
  theme: 'system',
  reminderEnabled: false,
  reminderTime: '19:00',
  algorithm: 'fsrs',
  retention: 0.9,
  maxInterval: 365 * 3,
  typoTolerance: true,
  uiLang: 'uk',
  name: '',
  dailyGoal: 20,
};

export type LearnStatus = 'new' | 'learning' | 'review' | 'learned' | 'difficult' | 'known';
export const STATUS_UA: Record<LearnStatus, string> = {
  new: 'Нове', learning: 'Вивчається', review: 'На повторення',
  learned: 'Засвоєне', difficult: 'Складне', known: 'Уже знаю',
};
