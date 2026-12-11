import type { Rating, Sm2State } from '../types';

const DAY = 86_400_000;

export function emptySm2(now = Date.now()): Sm2State {
  return { ease: 2.5, interval: 0, reps: 0, due: now };
}

/**
 * Вдосконалений SM-2 (варіант, близький до Anki):
 * Again — скидання повторень, інтервал 1 день, ease −0.2;
 * Hard — інтервал ×1.2, ease −0.15; Good — ×ease; Easy — ×ease×1.3, ease +0.15.
 * Запізнення враховується: якщо слово згадали попри прострочку, частина прострочки додається.
 */
export function sm2Next(s: Sm2State, rating: Rating, now = Date.now(), maxInterval = 36500): Sm2State {
  let { ease, interval, reps } = s;
  const overdueDays = Math.max(0, (now - s.due) / DAY);
  if (rating === 1) {
    reps = 0;
    ease = Math.max(1.3, ease - 0.2);
    interval = 1;
  } else {
    if (reps === 0) interval = rating === 4 ? 4 : rating === 3 ? 1 : 1;
    else if (reps === 1) interval = rating === 4 ? 7 : rating === 3 ? 3 : 2;
    else {
      const base = interval + (rating >= 3 ? overdueDays / 2 : 0);
      if (rating === 2) interval = Math.max(interval + 1, base * 1.2);
      if (rating === 3) interval = Math.max(interval + 1, base * ease);
      if (rating === 4) interval = Math.max(interval + 1, base * ease * 1.3);
    }
    if (rating === 2) ease = Math.max(1.3, ease - 0.15);
    if (rating === 4) ease = ease + 0.15;
    reps += 1;
  }
  interval = Math.min(maxInterval, Math.round(interval));
  return { ease: Math.round(ease * 100) / 100, interval, reps, due: now + interval * DAY };
}
