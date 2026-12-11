import { useMemo, useState } from 'react';
import { useApp, useL, useLive } from '../hooks';
import { db } from '../db/db';
import { byMonth, cefrDistribution, forecast, hardestWords, mostForgotten, overview, perDay, range } from '../services/stats';
import { CEFR_LEVELS, MODE_UA, type ExerciseMode } from '../types';
import { Bar, Card, Segmented } from '../components/ui';
import { Columns, Legend } from '../components/Charts';

export default function StatsPage() {
  const { settings, openWord } = useApp();
  const L = useL();
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');
  const ov = useLive(() => overview(settings), [settings.algorithm]);
  const words = useLive(() => db.words.toArray(), []);
  const reviews = useLive(() => db.reviews.toArray(), []);

  const data = useMemo(() => {
    if (!words || !reviews) return null;
    const map = perDay(reviews);
    const days = period === 'week' ? 7 : 30;
    const series = period === 'year'
      ? byMonth(reviews).map((m) => ({ label: m.label, a: m.reviews, b: m.fresh, title: `${m.label}: ${m.reviews} повторень, ${m.fresh} нових` }))
      : range(days, map).map((d) => ({ label: d.day.slice(8), a: d.reviews, b: d.fresh, title: `${d.day}: ${d.reviews} повторень, ${d.fresh} нових, ${d.reviews ? Math.round(d.correct / d.reviews * 100) : 0}% правильно` }));
    const modeStats = new Map<ExerciseMode, { n: number; ok: number }>();
    for (const r of reviews) {
      if (r.correct === null) continue;
      const m = modeStats.get(r.mode) ?? { n: 0, ok: 0 };
      m.n++; if (r.correct) m.ok++;
      modeStats.set(r.mode, m);
    }
    const periodReviews = series.reduce((a, s) => a + s.a, 0);
    const periodNew = series.reduce((a, s) => a + (s.b ?? 0), 0);
    return {
      series, periodReviews, periodNew,
      hardest: hardestWords(words), forgotten: mostForgotten(words, reviews),
      cefr: cefrDistribution(words, settings), fc: forecast(words, settings), modeStats,
    };
  }, [words, reviews, period, settings]);

  if (!ov || !data) return null;
  const maxCefr = Math.max(1, ...CEFR_LEVELS.map((l) => data.cefr[l].total));

  return (
    <div className="fade-in flex flex-col gap-5">
      <header>
        <h1 className="font-display text-2xl font-medium tracking-tight">{L('Статистика', 'Statistics')}</h1>
        <p className="text-muted mt-1">«Засвоєне» = пам'ять стабільна ≥ 21 дня і є щонайменше 2 правильні відповіді з введенням слова. Перегляди карток самі по собі не рахуються.</p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          ['Слів у навчанні', ov.total],
          ['Засвоєно', ov.byStatus.learned + ov.byStatus.known],
          ['Вивчаються', ov.byStatus.learning + ov.byStatus.review + ov.byStatus.difficult],
          ['Нові (не почато)', ov.byStatus.new],
          ['Усього повторень', ov.reviewsTotal],
          ['Точність, 30 днів', ov.accuracy === null ? '—' : `${ov.accuracy}%`],
          ['Нових сьогодні', ov.todayNew],
          ['Streak', `${ov.streak} дн.`],
        ].map(([k, v]) => (
          <Card key={k as string} className="p-4"><div className="font-display text-2xl num">{v}</div><div className="text-xs text-muted font-semibold mt-1">{k}</div></Card>
        ))}
      </div>

      <Card className="p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[15px] font-medium">Активність</h2>
          <Segmented size="sm" value={period} onChange={setPeriod} options={[{ value: 'week', label: 'Тиждень' }, { value: 'month', label: 'Місяць' }, { value: 'year', label: 'Рік' }]} />
        </div>
        <div className="text-sm text-muted num">{data.periodReviews} повторень · {data.periodNew} нових слів за період</div>
        <Columns data={data.series} labelEvery={period === 'month' ? 3 : 1} />
        <Legend items={[{ color: 'color-mix(in srgb, var(--accent) 80%, transparent)', label: 'Повторення' }, { color: 'var(--gold)', label: 'з них нові слова' }]} />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-[15px] font-medium mb-4">Словник за рівнями CEFR</h2>
          <div className="flex flex-col gap-3">
            {CEFR_LEVELS.map((l) => (
              <div key={l} className="grid grid-cols-[2.5rem_1fr_5.5rem] items-center gap-3 text-sm">
                <span className="font-bold">{l}</span>
                <div className="relative h-3 rounded-full bg-surface-2 overflow-hidden">
                  <div className="absolute inset-y-0 left-0 rounded-full bg-accent/35" style={{ width: `${(data.cefr[l].total / maxCefr) * 100}%` }} />
                  <div className="absolute inset-y-0 left-0 rounded-full bg-good" style={{ width: `${(data.cefr[l].learned / maxCefr) * 100}%` }} />
                </div>
                <span className="text-muted num text-right">{data.cefr[l].learned} / {data.cefr[l].total}</span>
              </div>
            ))}
          </div>
          <div className="mt-3"><Legend items={[{ color: 'var(--good)', label: 'засвоєно' }, { color: 'color-mix(in srgb, var(--accent) 35%, transparent)', label: 'у навчанні' }]} /></div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-[15px] font-medium mb-1">Прогноз повторень, 14 днів</h2>
          <p className="text-xs text-muted mb-3">Скільки слів стане на повторення в кожен день.</p>
          <Columns data={data.fc.map((d, i) => ({ label: i === 0 ? 'сьог.' : d.day.slice(8), a: d.count }))} height={150} labelEvery={2} />
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <WordList title="Найскладніші слова" hint="За складністю FSRS (Difficulty) і кількістю забувань"
          items={data.hardest.map((w) => ({ id: w.id, en: w.en, ua: w.senses[0].ua, meta: `D ${w.fsrs.difficulty.toFixed(1)} · забувань ${w.fsrs.lapses}` }))} onOpen={openWord} />
        <WordList title="Найчастіше забуваються" hint="Кількість оцінок Again"
          items={data.forgotten.map(({ word, count }) => ({ id: word.id, en: word.en, ua: word.senses[0].ua, meta: `${count}× Again` }))} onOpen={openWord} />
      </div>

      <Card className="p-5">
        <h2 className="font-display text-[15px] font-medium mb-4">Точність за типами вправ</h2>
        {data.modeStats.size === 0 ? <p className="text-sm text-muted">Ще немає відповідей у вправах з перевіркою.</p> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {[...data.modeStats.entries()].map(([m, s]) => (
              <div key={m} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm"><span className="font-semibold">{MODE_UA[m]}</span><span className="text-muted num">{Math.round((s.ok / s.n) * 100)}% · {s.n}</span></div>
                <Bar value={s.ok} max={s.n} color={s.ok / s.n >= 0.8 ? 'var(--good)' : s.ok / s.n >= 0.6 ? 'var(--warn)' : 'var(--bad)'} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function WordList({ title, hint, items, onOpen }: { title: string; hint: string; items: { id: string; en: string; ua: string; meta: string }[]; onOpen: (id: string) => void }) {
  return (
    <Card className="p-5">
      <h2 className="font-display text-[15px] font-medium">{title}</h2>
      <p className="text-xs text-muted mb-3">{hint}</p>
      {!items.length ? <p className="text-sm text-muted">Даних поки немає.</p> : (
        <ul className="divide-y divide-line">
          {items.map((i) => (
            <li key={i.id}><button onClick={() => onOpen(i.id)} className="flex w-full items-baseline gap-3 py-2 text-left hover:text-accent">
              <span className="font-word font-semibold">{i.en}</span><span className="text-sm text-muted truncate flex-1">{i.ua}</span><span className="text-xs text-muted num whitespace-nowrap">{i.meta}</span>
            </button></li>
          ))}
        </ul>
      )}
    </Card>
  );
}
