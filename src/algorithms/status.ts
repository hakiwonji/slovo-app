import type { Algorithm, LearnStatus, Word } from '../types';
import { dueOf } from './scheduler';

/**
 * Статус слова. «Засвоєне» вимагає не кількості переглядів, а:
 * стабільності пам'яті ≥ 21 дня (FSRS) і щонайменше 2 правильних відповідей
 * у вправах з активним пригадуванням (введення слова).
 */
export function wordStatus(w: Word, algo: Algorithm, now = Date.now()): LearnStatus {
  if (w.known) return 'known';
  if (w.fsrs.state === 0 || w.stats.reviews === 0) return 'new';
  if (isDifficult(w)) return 'difficult';
  if (dueOf(w, algo) <= now) return 'review';
  if (isLearned(w)) return 'learned';
  return 'learning';
}

export function isLearned(w: Word): boolean {
  return w.fsrs.state === 2 && w.fsrs.stability >= 21 && w.stats.activeCorrect >= 2;
}

export function isDifficult(w: Word): boolean {
  const { reviews, wrong } = w.stats;
  return (
    w.fsrs.lapses >= 3 ||
    (w.fsrs.difficulty >= 8 && w.fsrs.reps >= 3) ||
    (wrong >= 3 && wrong / Math.max(1, reviews) >= 0.4)
  );
}

/** Рівень засвоєння 0–100 для UI: на основі стабільності та активних відповідей. */
export function masteryPct(w: Word): number {
  if (w.known) return 100;
  if (w.fsrs.state === 0) return 0;
  const stab = Math.min(1, Math.log1p(w.fsrs.stability) / Math.log1p(60));
  const active = Math.min(1, w.stats.activeCorrect / 3);
  return Math.round((stab * 0.75 + active * 0.25) * 100);
}
