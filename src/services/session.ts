// Формування черги навчання.
import { db } from '../db/db';
import { dueOf, retrievability } from '../algorithms/scheduler';
import { isDifficult } from '../algorithms/status';
import type { CEFR, ExerciseMode, Settings, Word } from '../types';
import { dayStart } from '../utils/date';
import { shuffle } from '../utils/id';

export type Scope =
  | { type: 'all' }
  | { type: 'deck'; id: string; name?: string }
  | { type: 'category'; name: string }
  | { type: 'level'; level: CEFR }
  | { type: 'difficult' }
  | { type: 'favorites' }
  | { type: 'new' }
  | { type: 'words'; ids: string[]; name?: string };

export interface QueuePlan {
  words: Word[];
  counts: { due: number; difficult: number; fresh: number; stale: number };
  newRemainingToday: number;
}

const LEARN_AHEAD = 20 * 60_000; // короткі кроки (хвилини) підтягуємо в поточну сесію

async function wordsInScope(scope: Scope): Promise<Word[]> {
  switch (scope.type) {
    case 'deck': return db.words.where('deckIds').equals(scope.id).toArray();
    case 'category': return db.words.where('category').equals(scope.name).toArray();
    case 'level': return db.words.where('level').equals(scope.level).toArray();
    case 'favorites': return db.words.where('favorite').equals(1).toArray();
    case 'words': return db.words.bulkGet(scope.ids).then((a) => a.filter(Boolean) as Word[]);
    default: return db.words.where('inStudy').equals(1).toArray();
  }
}

export async function newIntroducedToday(): Promise<number> {
  const since = dayStart();
  return db.reviews.where('ts').aboveOrEqual(since).filter((r) => r.wasNew).count();
}

export async function planQueue(scope: Scope, settings: Settings, opts: { extra?: boolean } = {}): Promise<QueuePlan> {
  const now = Date.now();
  const words = (await wordsInScope(scope)).filter((w) => !w.known);
  const studied = words.filter((w) => w.fsrs.state !== 0);
  const size = settings.sessionSize > 0 ? settings.sessionSize : Infinity;

  // 1) Термін настав — найменш пам'ятні першими.
  const due = studied
    .filter((w) => dueOf(w, settings.algorithm) <= now + LEARN_AHEAD)
    .map((w) => ({ w, r: retrievability(w, settings, now) }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.w);

  const chosen: Word[] = due.slice(0, size);
  const taken = new Set(chosen.map((w) => w.id));

  // 2) Складні слова, навіть якщо термін ще не настав (до 20% сесії).
  const difficultPool = studied.filter((w) => !taken.has(w.id) && isDifficult(w));
  const diffSlots = scope.type === 'difficult' ? size : Math.max(0, Math.min(Math.ceil((size === Infinity ? 20 : size) * 0.2), (size === Infinity ? 99 : size) - chosen.length));
  const difficult = shuffle(difficultPool).slice(0, diffSlots);
  difficult.forEach((w) => { chosen.push(w); taken.add(w.id); });

  // 3) Нові слова — лише у вільні місця, щоб не витісняти повторення.
  const introduced = await newIntroducedToday();
  const newRemainingToday = settings.newLimitEnabled ? Math.max(0, settings.newPerDay - introduced) : Infinity;
  const freshPool = words
    .filter((w) => w.fsrs.state === 0 && (scope.type !== 'all' || w.inStudy))
    .sort((a, b) => (a.source === 'library' ? 1 : 0) - (b.source === 'library' ? 1 : 0) || a.createdAt - b.createdAt);
  const freeSlots = size === Infinity ? Infinity : Math.max(0, size - chosen.length);
  const freshCount = Math.min(freshPool.length, newRemainingToday, freeSlots);
  const fresh = freshPool.slice(0, freshCount === Infinity ? freshPool.length : freshCount);
  fresh.forEach((w) => { chosen.push(w); taken.add(w.id); });

  // 4) Давно не було активного пригадування — лише якщо лишилося місце (або «додаткова практика»).
  let stale: Word[] = [];
  const room = size === Infinity ? (opts.extra ? 20 : 0) : size - chosen.length;
  if (room > 0 && (opts.extra || chosen.length < 5)) {
    stale = studied
      .filter((w) => !taken.has(w.id))
      .sort((a, b) => (a.stats.lastActive ?? 0) - (b.stats.lastActive ?? 0))
      .slice(0, opts.extra ? room : Math.min(room, 5));
    stale.forEach((w) => chosen.push(w));
  }

  // Нові слова розподіляємо між повтореннями, а не блоком наприкінці.
  const reviews = chosen.filter((w) => w.fsrs.state !== 0);
  const ordered: Word[] = [];
  const gap = fresh.length ? Math.max(1, Math.floor(reviews.length / (fresh.length + 1))) : Infinity;
  let fi = 0;
  reviews.forEach((w, i) => {
    ordered.push(w);
    if (fi < fresh.length && (i + 1) % gap === 0) ordered.push(fresh[fi++]);
  });
  while (fi < fresh.length) ordered.push(fresh[fi++]);

  return {
    words: ordered,
    counts: { due: Math.min(due.length, chosen.length), difficult: difficult.length, fresh: fresh.length, stale: stale.length },
    newRemainingToday: newRemainingToday === Infinity ? -1 : newRemainingToday,
  };
}

export function scopeLabel(scope: Scope): string {
  switch (scope.type) {
    case 'deck': return scope.name ? `Словник «${scope.name}»` : 'Словник';
    case 'category': return `Тема: ${scope.name}`;
    case 'level': return `Рівень ${scope.level}`;
    case 'difficult': return 'Складні слова';
    case 'favorites': return 'Обране';
    case 'new': return 'Нові слова';
    case 'words': return scope.name ?? 'Вибрані слова';
    default: return 'Усі слова в навчанні';
  }
}

export type SessionMode = ExerciseMode | 'mixed';
