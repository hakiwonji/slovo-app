export const DAY_MS = 86_400_000;

/** Локальний ключ дня YYYY-MM-DD. День «закінчується» о 4:00 ранку, як у більшості SRS. */
export function dayKey(ts = Date.now()): string {
  const d = new Date(ts - 4 * 3600_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dayStart(ts = Date.now()): number {
  const d = new Date(ts - 4 * 3600_000);
  d.setHours(4, 0, 0, 0);
  return d.getTime();
}

export function endOfToday(ts = Date.now()): number {
  return dayStart(ts) + DAY_MS;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n, 12);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function fmtDate(ts?: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function fmtDateTime(ts?: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
