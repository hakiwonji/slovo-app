// Обгортка над FSRS (ts-fsrs) + SM-2. Обидва стани оновлюються після кожної відповіді,
// а розклад (due) береться з обраного в налаштуваннях алгоритму.
import { createEmptyCard, fsrs, generatorParameters, type Card, type Grade } from 'ts-fsrs';
import type { Algorithm, FsrsState, Rating, Settings, Word } from '../types';
import { emptySm2, sm2Next } from './sm2';

export function emptyFsrs(now = Date.now()): FsrsState {
  return toState(createEmptyCard(new Date(now)));
}

function toCard(s: FsrsState): Card {
  return {
    ...s,
    due: new Date(s.due),
    last_review: s.last_review ? new Date(s.last_review) : undefined,
  } as Card;
}

function toState(c: Card): FsrsState {
  return {
    due: c.due.getTime(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state as number,
    last_review: c.last_review ? c.last_review.getTime() : undefined,
  };
}

let cachedKey = '';
let cached: ReturnType<typeof fsrs> | null = null;
function engine(settings: Pick<Settings, 'retention' | 'maxInterval'>) {
  const key = `${settings.retention}|${settings.maxInterval}`;
  if (!cached || key !== cachedKey) {
    cached = fsrs(
      generatorParameters({
        request_retention: settings.retention,
        maximum_interval: settings.maxInterval,
        enable_fuzz: true,
        enable_short_term: true,
        learning_steps: ['1m', '10m'],
        relearning_steps: ['10m'],
      }),
    );
    cachedKey = key;
  }
  return cached;
}

/** Ефективна дата наступного повторення залежно від алгоритму. */
export function dueOf(w: Pick<Word, 'fsrs' | 'sm2'>, algo: Algorithm): number {
  if (algo === 'sm2') {
    // Поки слово в короткострокових кроках FSRS (хвилини), SM-2 теж поважає цей крок.
    if (w.fsrs.state === 1 || w.fsrs.state === 3) return Math.min(w.fsrs.due, w.sm2.due);
    return w.sm2.due;
  }
  return w.fsrs.due;
}

/** Ймовірність пригадати слово зараз (0..1). Для нових — 0. */
export function retrievability(w: Pick<Word, 'fsrs'>, settings: Settings, now = Date.now()): number {
  if (w.fsrs.state === 0) return 0;
  return engine(settings).get_retrievability(toCard(w.fsrs), new Date(now), false);
}

export interface ScheduleResult {
  fsrs: FsrsState;
  sm2: ReturnType<typeof sm2Next>;
  due: number;
  intervalDays: number;
}

export function schedule(w: Pick<Word, 'fsrs' | 'sm2'>, rating: Rating, settings: Settings, now = Date.now()): ScheduleResult {
  const rec = engine(settings).next(toCard(w.fsrs), new Date(now), rating as Grade);
  const f = toState(rec.card);
  const s = sm2Next(w.sm2 ?? emptySm2(now), rating, now, settings.maxInterval);
  const due = dueOf({ fsrs: f, sm2: s }, settings.algorithm);
  return { fsrs: f, sm2: s, due, intervalDays: (due - now) / 86_400_000 };
}

/** Прев'ю інтервалів для кожної оцінки (показується на кнопках). */
export function preview(w: Pick<Word, 'fsrs' | 'sm2'>, settings: Settings, now = Date.now()): Record<Rating, number> {
  const out = {} as Record<Rating, number>;
  for (const r of [1, 2, 3, 4] as Rating[]) out[r] = schedule(w, r, settings, now).due - now;
  return out;
}

export function formatInterval(ms: number): string {
  const m = ms / 60000;
  if (m < 1) return '<1 хв';
  if (m < 60) return `${Math.round(m)} хв`;
  const h = m / 60;
  if (h < 24) return `${Math.round(h)} год`;
  const d = h / 24;
  if (d < 31) return `${Math.round(d)} дн`;
  if (d < 365) return `${Math.round(d / 30)} міс`;
  return `${(d / 365).toFixed(1)} р`;
}
