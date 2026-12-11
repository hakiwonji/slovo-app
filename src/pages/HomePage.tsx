import { useApp, useL, useLive } from '../hooks';
import { overview } from '../services/stats';
import { Bar, Button, Card, Icon } from '../components/ui';
import { WeekBars } from '../components/Charts';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Доброї ночі';
  if (h < 12) return 'Доброго ранку';
  if (h < 18) return 'Доброго дня';
  return 'Доброго вечора';
}

export default function HomePage() {
  const { settings, startSession, navigate } = useApp();
  const L = useL();
  const ov = useLive(() => overview(settings), [settings.algorithm, settings.dailyGoal]);
  if (!ov) return null;

  const studied = ov.total - ov.byStatus.new - ov.byStatus.known;
  const newToday = settings.newLimitEnabled ? Math.max(0, settings.newPerDay - ov.todayNew) : ov.newAvailable;
  const canStart = ov.dueNow > 0 || (ov.newAvailable > 0 && newToday > 0);
  const weekTotal = ov.week.reduce((a, d) => a + d.reviews, 0);
  const goalDays = ov.week.filter((d) => d.reviews >= settings.dailyGoal).length;

  return (
    <div className="fade-in flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-muted text-sm font-semibold">{new Date().toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="font-display text-2xl md:text-[28px] font-medium tracking-tight mt-1">
            {greeting()}{settings.name ? `, ${settings.name}` : ''}
          </h1>
          <p className="text-muted mt-1.5 max-w-xl">
            {ov.dueNow > 0
              ? `На вас чекає ${ov.dueNow} ${plural(ov.dueNow, 'слово', 'слова', 'слів')} для повторення.`
              : ov.studiedToday ? 'Сьогоднішні повторення виконано. Можна додати нові слова або попрактикуватися.' : 'Повторень на зараз немає — саме час узяти нові слова.'}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5" title="Днів навчання поспіль">
          <Icon.flame className={ov.studiedToday ? 'h-6 w-6 text-gold' : 'h-6 w-6 text-muted'} />
          <div>
            <div className="font-display text-xl leading-none num">{ov.streak}</div>
            <div className="text-[11px] text-muted font-semibold mt-0.5">{plural(ov.streak, 'день', 'дні', 'днів')} поспіль</div>
          </div>
        </div>
      </header>

      {/* Головна дія */}
      <Card className="p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-5 border-accent/30 bg-[linear-gradient(135deg,var(--accent-soft),var(--surface)_70%)]">
        <div className="flex-1 grid grid-cols-3 gap-3">
          <Metric label={L('Повторити сьогодні', 'Due today')} value={ov.dueToday} accent />
          <Metric label={L('Нових на сьогодні', 'New today')} value={Math.min(newToday, ov.newAvailable)} sub={`з ${ov.newAvailable} доступних`} />
          <Metric label={L('Повторень сьогодні', 'Reviews today')} value={ov.todayReviews} sub={`ціль ${settings.dailyGoal}`} />
        </div>
        <div className="flex flex-col sm:flex-row md:flex-col gap-2 md:w-56">
          <Button variant="primary" size="lg" disabled={!canStart} onClick={() => startSession({ scope: { type: 'all' }, mode: 'mixed' })}>
            {ov.dueNow > 0 ? L('Почати повторення', 'Start review') : L('Вчити нові слова', 'Learn new words')}
          </Button>
          <Button onClick={() => navigate('add')}><Icon.plus className="h-4 w-4" />{L('Додати слово', 'Add word')}</Button>
        </div>
      </Card>

      {!canStart && ov.newAvailable === 0 && (
        <Card className="p-4 flex flex-wrap items-center gap-3 justify-between">
          <p className="text-sm text-muted min-w-0 flex-1">У навчанні немає нових слів. Оберіть тему чи рівень у «Словниках» — у бібліотеці {ov.libraryAvailable} слів.</p>
          <Button variant="soft" onClick={() => navigate('decks')}>Відкрити словники</Button>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <Card className="p-5">
          <div className="flex items-baseline justify-between mb-4 gap-2">
            <h2 className="font-display text-[15px] font-medium">Цей тиждень</h2>
            <span className="text-sm text-muted num">{weekTotal} повторень · ціль виконана {goalDays}/7</span>
          </div>
          <WeekBars days={ov.week} goal={settings.dailyGoal} />
        </Card>

        <Card className="p-5 flex flex-col gap-4">
          <h2 className="font-display text-[15px] font-medium">Словниковий запас</h2>
          <Row label="Засвоєно" value={ov.byStatus.learned + ov.byStatus.known} total={ov.total} color="var(--good)" />
          <Row label="Вивчаються" value={ov.byStatus.learning + ov.byStatus.review} total={ov.total} color="var(--warn)" />
          <Row label="Складні" value={ov.byStatus.difficult} total={ov.total} color="var(--bad)" />
          <Row label="Нові" value={ov.byStatus.new} total={ov.total} color="var(--info)" />
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-line text-sm">
            <div><div className="text-muted text-xs font-semibold">Точність (30 днів)</div><div className="font-display text-lg num">{ov.accuracy === null ? '—' : `${ov.accuracy}%`}</div></div>
            <div><div className="text-muted text-xs font-semibold">Усього повторень</div><div className="font-display text-lg num">{ov.reviewsTotal}</div></div>
          </div>
          {studied > 0 && ov.byStatus.difficult > 0 && (
            <Button variant="danger" size="sm" onClick={() => startSession({ scope: { type: 'difficult' }, mode: 'mixed', extra: true })}>Попрацювати зі складними ({ov.byStatus.difficult})</Button>
          )}
        </Card>
      </div>
    </div>
  );
}

function Metric({ label, value, sub, accent }: { label: string; value: number; sub?: string; accent?: boolean }) {
  return (
    <div className="min-w-0">
      <div className={`font-display text-3xl md:text-4xl leading-none num ${accent ? 'text-accent' : ''}`}>{value}</div>
      <div className="text-[13px] font-semibold mt-2 leading-tight">{label}</div>
      {sub && <div className="text-xs text-muted mt-0.5">{sub}</div>}
    </div>
  );
}

function Row({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-sm"><span className="font-semibold">{label}</span><span className="num text-muted">{value}</span></div>
      <Bar value={value} max={Math.max(1, total)} color={color} />
    </div>
  );
}

export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
