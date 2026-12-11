// Поєднання результату вправи з самооцінкою.
// Принцип: натискання кнопки ≠ знання. Помилка у вправі завжди = Again,
// а самооцінка може лише уточнити оцінку в межах дозволеного діапазону.
import type { ExerciseMode, Rating } from '../types';

export interface Outcome {
  correct: boolean | null;     // null — самооцінка без перевірки (флешкартка)
  typo?: boolean;              // прийнято з дрібною помилкою
  ms: number;
  usedHint?: boolean;
  replays?: number;            // аудіювання: скільки разів слухали
}

export interface GradeOptions {
  allowed: Rating[];
  suggested: Rating;
  locked: boolean;             // оцінку визначено результатом, вибору немає
}

/** Пороги «швидкої» відповіді, мс. */
const FAST: Record<ExerciseMode, number> = {
  flashcard: 0, choice: 4000, recall: 7000, spelling: 9000, listening: 8000, blank: 9000,
};
const SLOW: Record<ExerciseMode, number> = {
  flashcard: 0, choice: 10000, recall: 18000, spelling: 22000, listening: 20000, blank: 22000,
};

export function gradeOptions(mode: ExerciseMode, o: Outcome): GradeOptions {
  if (mode === 'flashcard' || o.correct === null) {
    return { allowed: [1, 2, 3, 4], suggested: 3, locked: false };
  }
  if (!o.correct) return { allowed: [1], suggested: 1, locked: true };
  if (o.typo || o.usedHint) return { allowed: [2], suggested: 2, locked: true };
  const slow = o.ms > SLOW[mode] || (o.replays ?? 0) > 2;
  const fast = o.ms <= FAST[mode];
  // Впізнавання з 4 варіантів — слабший доказ знання, тому Easy недоступне.
  if (mode === 'choice') return { allowed: [2, 3], suggested: slow ? 2 : 3, locked: false };
  return { allowed: [2, 3, 4], suggested: slow ? 2 : fast ? 3 : 3, locked: false };
}

// ---------- перевірка введених відповідей ----------

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/^(to|a|an|the)\s+/, '')
    .replace(/[.!?,;:"()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export interface CheckResult { correct: boolean; typo: boolean; matched?: string; }

/**
 * Перевіряє відповідь серед прийнятних варіантів.
 * Дрібна одруківка (1 символ для слів від 5 літер, 2 — від 9) приймається лише якщо
 * tolerance=true і лише з оцінкою Hard. Правопис (spelling) завжди суворий.
 */
export function checkAnswer(input: string, accepted: string[], tolerance: boolean): CheckResult {
  const a = normalize(input);
  if (!a) return { correct: false, typo: false };
  const opts = [...new Set(accepted.map(normalize).filter(Boolean))];
  const exact = opts.find((o) => o === a);
  if (exact) return { correct: true, typo: false, matched: exact };
  if (tolerance) {
    for (const o of opts) {
      const limit = o.length >= 9 ? 2 : o.length >= 5 ? 1 : 0;
      if (limit && levenshtein(a, o) <= limit) return { correct: true, typo: true, matched: o };
    }
  }
  return { correct: false, typo: false };
}

/** Розбиває переклад «покидати, залишати; кидати» на окремі варіанти. */
export function splitTranslations(ua: string): string[] {
  return ua.split(/[,;/]/).map((s) => s.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
}
