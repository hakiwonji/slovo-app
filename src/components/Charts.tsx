// Легкі графіки на HTML/SVG — без важких бібліотек, читаються в обох темах.
import type { DayStat } from '../services/stats';

const WD = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export function WeekBars({ days, goal }: { days: DayStat[]; goal: number }) {
  const max = Math.max(goal, ...days.map((d) => d.reviews), 1);
  return (
    <div className="flex items-end gap-2 h-40" role="img" aria-label="Повторення за останні 7 днів">
      {days.map((d, i) => {
        const [y, m, dd] = d.day.split('-').map(Number);
        const wd = WD[new Date(y, m - 1, dd).getDay()];
        const today = i === days.length - 1;
        const h = (d.reviews / max) * 100;
        const met = d.reviews >= goal;
        return (
          <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 h-full min-w-0">
            <span className="text-[11px] text-muted num h-4">{d.reviews || ''}</span>
            <div className="relative flex-1 w-full max-w-10 rounded-lg bg-surface-2 overflow-hidden">
              <div className="absolute inset-x-0 border-t border-dashed border-muted/50" style={{ bottom: `${(goal / max) * 100}%` }} />
              <div className="absolute inset-x-0 bottom-0 rounded-lg transition-all duration-500"
                style={{ height: `${h}%`, background: met ? 'var(--accent)' : 'color-mix(in srgb, var(--accent) 45%, var(--surface-2))' }} />
            </div>
            <span className={`text-[11px] font-semibold ${today ? 'text-accent' : 'text-muted'}`}>{wd}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Вертикальні стовпчики з підписами; дві серії (повторення і нові слова). */
export function Columns({ data, height = 170, labelEvery = 1 }: { data: { label: string; a: number; b?: number; title?: string }[]; height?: number; labelEvery?: number }) {
  const max = Math.max(1, ...data.map((d) => d.a));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  return (
    <div className="flex gap-2">
      <div className="flex flex-col justify-between text-[10px] text-muted num text-right pb-5" style={{ height }}>
        {[...ticks].reverse().map((t) => <span key={t}>{t}</span>)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="relative flex items-end gap-[3px]" style={{ height: height - 20 }}>
          {ticks.map((t) => <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(t / top) * 100}%` }} />)}
          {data.map((d, i) => (
            <div key={i} className="relative flex-1 h-full flex items-end min-w-0" title={d.title ?? `${d.label}: ${d.a}`}>
              <div className="w-full rounded-t-[4px] bg-accent/80 relative" style={{ height: `${(d.a / top) * 100}%` }}>
                {!!d.b && <div className="absolute bottom-0 inset-x-0 rounded-t-[4px] bg-gold" style={{ height: `${(d.b / Math.max(1, d.a)) * 100}%` }} />}
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-[3px] h-5 items-end">
          {data.map((d, i) => <span key={i} className="flex-1 text-center text-[10px] text-muted truncate min-w-0">{i % labelEvery === 0 ? d.label : ''}</span>)}
        </div>
      </div>
    </div>
  );
}

function niceTicks(max: number): number[] {
  const step = max <= 5 ? 1 : max <= 10 ? 2 : max <= 25 ? 5 : max <= 50 ? 10 : max <= 100 ? 20 : max <= 250 ? 50 : Math.ceil(max / 5 / 100) * 100;
  const out = [0];
  while (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
  return out;
}

export function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-muted">
      {items.map((i) => <span key={i.label} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />{i.label}</span>)}
    </div>
  );
}
