// Запис відповіді: оновлення FSRS/SM-2, статистики слова та журналу повторень.
import { db } from '../db/db';
import { schedule } from '../algorithms/scheduler';
import { ACTIVE_MODES, type ExerciseMode, type Rating, type ReviewLog, type Settings, type Word } from '../types';
import { dayKey } from '../utils/date';
import type { Outcome } from '../algorithms/grading';

export async function recordAnswer(
  word: Word, mode: ExerciseMode, outcome: Outcome, rating: Rating, settings: Settings, answer?: string,
): Promise<Word> {
  const now = Date.now();
  const fresh = (await db.words.get(word.id)) ?? word;
  const res = schedule(fresh, rating, settings, now);
  const isActive = ACTIVE_MODES.includes(mode);
  // Для самооцінки (флешкартки) правильність = оцінка не Again.
  const correct = outcome.correct ?? rating > 1;
  const stats = { ...fresh.stats };
  stats.reviews += 1;
  if (correct) stats.correct += 1; else stats.wrong += 1;
  if (isActive && outcome.correct && !outcome.typo) stats.activeCorrect += 1;
  if (isActive) stats.lastActive = now;
  if (!stats.introducedAt) stats.introducedAt = now;

  const updated: Word = { ...fresh, fsrs: res.fsrs, sm2: res.sm2, stats, inStudy: 1, updatedAt: now };
  const log: ReviewLog = {
    wordId: word.id, ts: now, day: dayKey(now), mode, rating,
    correct: outcome.correct, ms: Math.round(outcome.ms), answer,
    wasNew: fresh.fsrs.state === 0, prevState: fresh.fsrs.state,
    stabilityAfter: res.fsrs.stability, intervalDays: res.intervalDays,
  };
  await db.transaction('rw', db.words, db.reviews, async () => {
    await db.words.put(updated);
    await db.reviews.add(log);
  });
  return updated;
}
