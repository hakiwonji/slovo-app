// Статистика прогресу. Усе рахується з журналу повторень і станів слів — без фіктивних даних.
import { db } from '../db/db';
import { wordStatus } from '../algorithms/status';
import { dueOf } from '../algorithms/scheduler';
import { CEFR_LEVELS, type CEFR, type LearnStatus, type ReviewLog, type Settings, type Word } from '../types';
import { addDays, dayKey, endOfToday } from '../utils/date';

export interface DayStat { day: string; reviews: number; correct: number; fresh: number; }

export interface Overview {
  total: number;              // слів у навчанні (inStudy) + відомі
  byStatus: Record<LearnStatus, number>;
  dueToday: number;
  dueNow: number;
  newAvailable: number;
  libraryAvailable: number;
  reviewsTotal: number;
  accuracy: number | null;    // % правильних за останні 30 днів
  streak: number;
  studiedToday: boolean;
  todayReviews: number;
  todayNew: number;
  week: DayStat[];
}

export function streakFrom(days: Set<string>, today = dayKey()): number {
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

export function perDay(reviews: ReviewLog[]): Map<string, DayStat> {
  const m = new Map<string, DayStat>();
  for (const r of reviews) {
    const s = m.get(r.day) ?? { day: r.day, reviews: 0, correct: 0, fresh: 0 };
    s.reviews++;
    if (r.correct ?? r.rating > 1) s.correct++;
    if (r.wasNew) s.fresh++;
    m.set(r.day, s);
  }
  return m;
}

export function range(days: number, map: Map<string, DayStat>, today = dayKey()): DayStat[] {
  const out: DayStat[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(today, -i);
    out.push(map.get(d) ?? { day: d, reviews: 0, correct: 0, fresh: 0 });
  }
  return out;
}

export async function overview(settings: Settings): Promise<Overview> {
  const now = Date.now();
  const [words, reviews] = await Promise.all([db.words.toArray(), db.reviews.toArray()]);
  const study = words.filter((w) => w.inStudy || w.known);
  const byStatus: Record<LearnStatus, number> = { new: 0, learning: 0, review: 0, learned: 0, difficult: 0, known: 0 };
  for (const w of study) byStatus[wordStatus(w, settings.algorithm, now)]++;
  const eod = endOfToday(now);
  const active = study.filter((w) => !w.known && w.fsrs.state !== 0);
  const map = perDay(reviews);
  const today = dayKey(now);
  const since30 = now - 30 * 86400000;
  const recent = reviews.filter((r) => r.ts >= since30);
  const correct = recent.filter((r) => r.correct ?? r.rating > 1).length;
  return {
    total: study.length,
    byStatus,
    dueToday: active.filter((w) => dueOf(w, settings.algorithm) <= eod).length,
    dueNow: active.filter((w) => dueOf(w, settings.algorithm) <= now).length,
    newAvailable: study.filter((w) => !w.known && w.fsrs.state === 0).length,
    libraryAvailable: words.filter((w) => !w.inStudy && !w.known).length,
    reviewsTotal: reviews.length,
    accuracy: recent.length ? Math.round((correct / recent.length) * 100) : null,
    streak: streakFrom(new Set(map.keys()), today),
    studiedToday: map.has(today),
    todayReviews: map.get(today)?.reviews ?? 0,
    todayNew: map.get(today)?.fresh ?? 0,
    week: range(7, map, today),
  };
}

export interface MonthStat { label: string; reviews: number; fresh: number; }

export function byMonth(reviews: ReviewLog[], months = 12): MonthStat[] {
  const now = new Date();
  const out: MonthStat[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const rs = reviews.filter((r) => r.day.startsWith(key));
    out.push({ label: d.toLocaleDateString('uk-UA', { month: 'short' }), reviews: rs.length, fresh: rs.filter((r) => r.wasNew).length });
  }
  return out;
}

export function hardestWords(words: Word[], n = 8): Word[] {
  return words
    .filter((w) => w.fsrs.state !== 0 && !w.known)
    .sort((a, b) => b.fsrs.difficulty - a.fsrs.difficulty || b.fsrs.lapses - a.fsrs.lapses)
    .slice(0, n);
}

export function mostForgotten(words: Word[], reviews: ReviewLog[], n = 8): { word: Word; count: number }[] {
  const cnt = new Map<string, number>();
  for (const r of reviews) if (r.rating === 1) cnt.set(r.wordId, (cnt.get(r.wordId) ?? 0) + 1);
  const byId = new Map(words.map((w) => [w.id, w]));
  return [...cnt.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({ word: byId.get(id)!, count }))
    .filter((x) => x.word)
    .slice(0, n);
}

export function cefrDistribution(words: Word[], settings: Settings): Record<CEFR | '—', { total: number; learned: number }> {
  const out = Object.fromEntries([...CEFR_LEVELS, '—'].map((l) => [l, { total: 0, learned: 0 }])) as Record<CEFR | '—', { total: number; learned: number }>;
  for (const w of words.filter((x) => x.inStudy || x.known)) {
    const k = w.level ?? '—';
    out[k].total++;
    const st = wordStatus(w, settings.algorithm);
    if (st === 'learned' || st === 'known') out[k].learned++;
  }
  return out;
}

/** Прогноз навантаження: скільки повторень припадає на кожен з наступних днів. */
export function forecast(words: Word[], settings: Settings, days = 14): { day: string; count: number }[] {
  const today = dayKey();
  const out = Array.from({ length: days }, (_, i) => ({ day: addDays(today, i), count: 0 }));
  const idx = new Map(out.map((o, i) => [o.day, i]));
  for (const w of words) {
    if (w.known || w.fsrs.state === 0) continue;
    const d = dayKey(Math.max(Date.now(), dueOf(w, settings.algorithm)));
    const i = idx.get(d);
    if (i !== undefined) out[i].count++;
  }
  return out;
}
