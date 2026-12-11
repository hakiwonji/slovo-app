import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp, useL, useLive, type SessionConfig } from '../hooks';
import { db } from '../db/db';
import { planQueue, scopeLabel, type Scope, type SessionMode } from '../services/session';
import { buildExercise, feasibleModes, pickMode, type Exercise } from '../services/exercises';
import { gradeOptions, type Outcome } from '../algorithms/grading';
import { formatInterval, preview } from '../algorithms/scheduler';
import { recordAnswer } from '../services/review';
import { hasAudio, playSentence, playWord } from '../services/audio';
import { overview } from '../services/stats';
import { CATEGORIES, CATEGORY_UA } from '../data/library';
import { CEFR_LEVELS, MODE_UA, POS_UA, RATING_LABEL, RATING_UA, type ExerciseMode, type Rating, type Word } from '../types';
import { Bar, Button, Card, Chip, Icon, Segmented, cx } from '../components/ui';
import { BlankView, ChoiceView, FlashcardView, ListeningView, RecallView, SoundButton, SpellingView, type ExProps } from '../components/ExerciseViews';

export default function LearnPage({ session, onEnd }: { session: SessionConfig | null; onEnd: () => void }) {
  if (session) return <SessionPlayer key={JSON.stringify(session)} cfg={session} onEnd={onEnd} />;
  return <SessionSetup />;
}

const MODE_OPTIONS: { mode: SessionMode; title: string; desc: string }[] = [
  { mode: 'mixed', title: 'Змішана практика', desc: 'Рекомендовано. Тип вправи підбирається під етап засвоєння кожного слова.' },
  { mode: 'flashcard', title: 'Флешкартки', desc: 'Слово → згадати переклад → самооцінка.' },
  { mode: 'choice', title: 'English → Українська', desc: 'Обрати правильний переклад з чотирьох.' },
  { mode: 'recall', title: 'Українська → English', desc: 'Пригадати й написати англійське слово.' },
  { mode: 'spelling', title: 'Правопис', desc: 'Написати слово без жодної помилки.' },
  { mode: 'listening', title: 'Аудіювання', desc: 'Почути слово й написати його.' },
  { mode: 'blank', title: 'Пропущене слово', desc: 'Вставити слово в речення з контекстом.' },
];

function SessionSetup() {
  const { settings, startSession } = useApp();
  const L = useL();
  const [mode, setMode] = useState<SessionMode>('mixed');
  const [scopeKind, setScopeKind] = useState<'all' | 'deck' | 'category' | 'level' | 'difficult' | 'favorites'>('all');
  const [deckId, setDeckId] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [level, setLevel] = useState<(typeof CEFR_LEVELS)[number]>('A2');
  const decks = useLive(() => db.decks.orderBy('createdAt').toArray(), [], []);
  const ov = useLive(() => overview(settings), [settings.algorithm]);

  const scope: Scope = scopeKind === 'deck' ? { type: 'deck', id: deckId || decks?.[0]?.id || '', name: decks?.find((d) => d.id === (deckId || decks?.[0]?.id))?.name }
    : scopeKind === 'category' ? { type: 'category', name: category }
    : scopeKind === 'level' ? { type: 'level', level }
    : { type: scopeKind } as Scope;

  const plan = useLive(() => planQueue(scope, settings), [JSON.stringify(scope), settings.newPerDay, settings.newLimitEnabled, settings.sessionSize]);
  const enabled = (m: SessionMode) => m === 'mixed' || settings.enabledModes.includes(m as ExerciseMode);

  return (
    <div className="fade-in flex flex-col gap-5">
      <header>
        <h1 className="font-display text-2xl font-medium tracking-tight">{L('Навчання', 'Study')}</h1>
        <p className="text-muted mt-1">Оберіть, що повторювати, і тип вправ.</p>
      </header>

      <Card className="p-5 flex flex-col gap-4">
        <h2 className="font-display text-[15px] font-medium">Що вчити</h2>
        <div className="flex flex-wrap gap-2">
          {([['all', 'Усе в навчанні'], ['deck', 'Мій словник'], ['category', 'Тема'], ['level', 'Рівень CEFR'], ['difficult', 'Складні'], ['favorites', 'Обране']] as const).map(([k, l]) => (
            <Chip key={k} active={scopeKind === k} onClick={() => setScopeKind(k)}>{l}</Chip>
          ))}
        </div>
        {scopeKind === 'deck' && (decks?.length ? (
          <select id="deck-select" className="h-10 rounded-xl border border-line bg-surface px-3" value={deckId || decks[0].id} onChange={(e) => setDeckId(e.target.value)}>
            {decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        ) : <p className="text-sm text-muted">Власних словників ще немає — створіть їх у розділі «Словники».</p>)}
        {scopeKind === 'category' && (
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => <Chip key={c} active={category === c} onClick={() => setCategory(c)}>{CATEGORY_UA[c]}</Chip>)}
          </div>
        )}
        {scopeKind === 'level' && <Segmented value={level} onChange={setLevel} options={CEFR_LEVELS.map((l) => ({ value: l, label: l }))} />}
        {plan && (
          <div className="rounded-xl bg-surface-2 px-4 py-3 text-sm flex flex-wrap gap-x-5 gap-y-1">
            <span><b className="num">{plan.counts.due}</b> на повторення</span>
            <span><b className="num">{plan.counts.difficult}</b> складних</span>
            <span><b className="num">{plan.counts.fresh}</b> нових</span>
            {plan.counts.stale > 0 && <span><b className="num">{plan.counts.stale}</b> давно без практики</span>}
            {plan.newRemainingToday === 0 && <span className="text-muted">ліміт нових на сьогодні вичерпано</span>}
          </div>
        )}
      </Card>

      <div>
        <h2 className="font-display text-[15px] font-medium mb-3">Режим</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {MODE_OPTIONS.map((o) => (
            <button key={o.mode} disabled={!enabled(o.mode)} onClick={() => setMode(o.mode)}
              className={cx('rounded-2xl border p-4 text-left transition disabled:opacity-40',
                mode === o.mode ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-accent/60')}>
              <div className="font-bold flex items-center gap-2">{o.title}{o.mode === 'mixed' && <span className="text-[10px] uppercase tracking-wider bg-accent text-accent-fg rounded px-1.5 py-0.5">топ</span>}</div>
              <div className="text-sm text-muted mt-1">{o.desc}</div>
              {!enabled(o.mode) && <div className="text-xs text-muted mt-1">Вимкнено в налаштуваннях</div>}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 sticky bottom-20 md:bottom-4">
        <Button variant="primary" size="lg" disabled={!plan || plan.words.length === 0} onClick={() => startSession({ scope, mode })}>
          Почати{plan ? ` · ${plan.words.length}` : ''}
        </Button>
        <Button size="lg" onClick={() => startSession({ scope, mode, extra: true })} disabled={!ov || ov.total - ov.byStatus.new === 0}>
          Додаткова практика
        </Button>
      </div>
      <p className="text-xs text-muted -mt-2">«Додаткова практика» дає вправи на слова, термін яких ще не настав (найдовше без активного пригадування). Вони теж впливають на розклад, але FSRS враховує, що повторення було раніше строку.</p>
    </div>
  );
}

// ---------------- Сесія ----------------

interface Item { wordId: string; attempt: number; key: string; }
interface Result { word: Word; mode: ExerciseMode; rating: Rating; correct: boolean; }

function SessionPlayer({ cfg, onEnd }: { cfg: SessionConfig; onEnd: () => void }) {
  const { settings, navigate, toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState<Item[]>([]);
  const [pos, setPos] = useState(0);
  const [allWords, setAllWords] = useState<Word[]>([]);
  const wordsRef = useRef(new Map<string, Word>());
  const [ex, setEx] = useState<Exercise | null>(null);
  const [outcome, setOutcome] = useState<{ o: Outcome; answer?: string } | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    (async () => {
      const [plan, all] = await Promise.all([planQueue(cfg.scope, settings, { extra: cfg.extra }), db.words.toArray()]);
      all.forEach((w) => wordsRef.current.set(w.id, w));
      setAllWords(all);
      setQueue(plan.words.map((w, i) => ({ wordId: w.id, attempt: 0, key: `${w.id}-0-${i}` })));
      setLoading(false);
    })();
  }, []);

  const makeExercise = useCallback((item: Item) => {
    const w = wordsRef.current.get(item.wordId)!;
    const feasible = feasibleModes(w, settings, allWords, hasAudio(w));
    let mode: ExerciseMode;
    setNote('');
    if (cfg.mode === 'mixed') {
      // Повторна спроба в межах сесії — простіший формат.
      mode = item.attempt > 0 && feasible.includes('choice') ? 'choice' : pickMode(w, feasible);
    } else if (feasible.includes(cfg.mode)) {
      mode = cfg.mode;
    } else {
      mode = 'flashcard';
      setNote(cfg.mode === 'blank' ? 'Для цього слова немає речення з ним — показано флешкартку.' : cfg.mode === 'listening' ? 'Озвучення недоступне — показано флешкартку.' : 'Режим недоступний для цього слова — показано флешкартку.');
    }
    const e = buildExercise(w, mode, allWords, item.key);
    if (mode === 'flashcard') e.reverse = settings.direction === 'ua-en' || (settings.direction === 'both' && w.fsrs.stability > 7 && Math.random() < 0.5);
    return e;
  }, [allWords, settings, cfg.mode]);

  useEffect(() => {
    if (loading) return;
    const item = queue[pos];
    setOutcome(null);
    setEx(item ? makeExercise(item) : null);
  }, [pos, loading]);

  const opts = ex && outcome ? gradeOptions(ex.mode, outcome.o) : null;
  const intervals = useMemo(() => (ex && outcome ? preview(wordsRef.current.get(ex.word.id)!, settings) : null), [ex?.key, !!outcome]);

  const onDone = (o: Outcome, answer?: string) => {
    setOutcome({ o, answer });
    if (ex && settings.autoplay && ex.mode !== 'flashcard' && ex.mode !== 'choice' && ex.mode !== 'listening') playWord(ex.word, settings.accent, settings.speechRate);
  };

  const rate = async (rating: Rating) => {
    if (!ex || !outcome || saving) return;
    setSaving(true);
    try {
      const updated = await recordAnswer(ex.word, ex.mode, outcome.o, rating, settings, outcome.answer);
      wordsRef.current.set(updated.id, updated);
      setResults((r) => [...r, { word: updated, mode: ex.mode, rating, correct: (outcome.o.correct ?? rating > 1) }]);
      const item = queue[pos];
      // Короткий крок FSRS (хвилини) або помилка — слово повернеться пізніше в цій сесії.
      const soon = updated.fsrs.due - Date.now() < 20 * 60_000;
      if ((rating === 1 || soon) && item.attempt < 2) {
        const insertAt = Math.min(queue.length, pos + 1 + Math.min(4, Math.max(2, queue.length - pos - 1)));
        const next = [...queue];
        next.splice(insertAt, 0, { wordId: item.wordId, attempt: item.attempt + 1, key: `${item.wordId}-${item.attempt + 1}-${Date.now()}` });
        setQueue(next);
      }
      setPos((p) => p + 1);
    } catch (e) {
      toast('Не вдалося зберегти відповідь: ' + (e as Error).message, 'err');
    } finally {
      setSaving(false);
    }
  };

  // Клавіатура: 1–4 — оцінки, Enter — рекомендована.
  useEffect(() => {
    if (!opts) return;
    const k = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && !(e.target as HTMLInputElement).disabled) return;
      const n = Number(e.key) as Rating;
      if (opts.allowed.includes(n)) { e.preventDefault(); rate(n); }
      else if (e.key === 'Enter' || (e.key === ' ' && ex?.mode !== 'flashcard')) { e.preventDefault(); rate(opts.suggested); }
    };
    const t = setTimeout(() => window.addEventListener('keydown', k), 120);
    return () => { clearTimeout(t); window.removeEventListener('keydown', k); };
  });

  const finish = () => { onEnd(); navigate('home'); };

  if (loading) return <div className="py-20 text-center text-muted">Готуємо сесію…</div>;

  if (queue.length === 0) {
    return (
      <Card className="p-8 text-center flex flex-col items-center gap-3 fade-in">
        <div className="font-display text-xl">Зараз нічого повторювати</div>
        <p className="text-muted max-w-md">У «{scopeLabel(cfg.scope)}» немає слів, термін яких настав, і немає нових у межах денного ліміту. Можна взяти додаткову практику або додати слова.</p>
        <div className="flex flex-wrap gap-2 justify-center mt-2">
          <Button onClick={finish}>На головну</Button>
          <Button variant="primary" onClick={() => { onEnd(); navigate('decks'); }}>Вибрати слова</Button>
        </div>
      </Card>
    );
  }

  if (pos >= queue.length || !ex) return <Summary results={results} cfg={cfg} onFinish={finish} />;

  const ExView: Record<ExerciseMode, (p: ExProps) => JSX.Element> = {
    flashcard: FlashcardView, choice: ChoiceView, recall: RecallView, spelling: SpellingView, listening: ListeningView, blank: BlankView,
  };
  const View = ExView[ex.mode];
  const w = ex.word;
  const isNew = w.fsrs.state === 0;

  return (
    <div className="mx-auto max-w-2xl flex flex-col gap-4 fade-in">
      <div className="flex items-center gap-3">
        <button onClick={finish} title="Завершити (відповіді вже збережено)" className="h-9 w-9 grid place-items-center rounded-lg hover:bg-surface-2 text-muted" aria-label="Завершити сесію"><Icon.x className="h-5 w-5" /></button>
        <Bar value={pos} max={queue.length} className="flex-1" />
        <span className="text-sm text-muted num">{pos + 1}/{queue.length}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-surface-2 px-2.5 py-1 font-semibold">{MODE_UA[ex.mode]}</span>
        {isNew && <span className="rounded-full bg-info-soft text-info px-2.5 py-1 font-bold">нове слово</span>}
        {queue[pos].attempt > 0 && <span className="rounded-full bg-warn-soft text-warn px-2.5 py-1 font-bold">ще раз</span>}
        {note && <span className="text-muted">{note}</span>}
      </div>

      <Card className="p-5 md:p-8">
        <View ex={ex} settings={settings} answered={!!outcome} onDone={onDone} />
      </Card>

      {outcome && (
        <div className="flex flex-col gap-4 fade-in">
          <AnswerPanel ex={ex} outcome={outcome.o} answer={outcome.answer} />
          <div className="flex flex-col gap-2">
            {opts?.locked ? (
              <Button variant="primary" size="lg" disabled={saving} onClick={() => rate(opts.suggested)}>
                Далі <span className="opacity-70 text-sm font-medium">· {RATING_LABEL[opts.suggested]} · {intervals && formatInterval(intervals[opts.suggested])}</span>
              </Button>
            ) : (
              <>
                <div className="text-center text-xs text-muted font-semibold">{ex.mode === 'flashcard' ? 'Наскільки добре ви згадали?' : 'Правильно! Наскільки легко було?'}</div>
                <div className={cx('grid gap-2', opts && opts.allowed.length === 4 ? 'grid-cols-4' : opts?.allowed.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
                  {opts?.allowed.map((r) => (
                    <button key={r} disabled={saving} onClick={() => rate(r)}
                      className={cx('rounded-xl border px-2 py-2.5 text-center transition hover:brightness-95',
                        r === 1 ? 'bg-bad-soft border-bad/30 text-bad' : r === 2 ? 'bg-warn-soft border-warn/30 text-warn' : r === 3 ? 'bg-good-soft border-good/30 text-good' : 'bg-info-soft border-info/30 text-info',
                        r === opts.suggested && 'ring-2 ring-offset-2 ring-offset-bg ring-current')}>
                      <div className="font-bold text-sm">{RATING_LABEL[r]}</div>
                      <div className="text-[11px] opacity-80">{RATING_UA[r]}</div>
                      <div className="text-[11px] font-semibold num mt-0.5">{intervals && formatInterval(intervals[r])}</div>
                    </button>
                  ))}
                </div>
                <div className="text-center text-[11px] text-muted">Клавіші {opts?.allowed.join(' / ')} · Enter — виділена оцінка</div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AnswerPanel({ ex, outcome, answer }: { ex: Exercise; outcome: Outcome; answer?: string }) {
  const { settings } = useApp();
  const w = ex.word;
  const s = w.senses[ex.senseIndex];
  const ok = outcome.correct;
  return (
    <Card className={cx('p-5 flex flex-col gap-3', ok === true && 'border-good/40', ok === false && 'border-bad/40')}>
      {ok !== null && (
        <div className={cx('flex items-center gap-2 font-bold', ok ? 'text-good' : 'text-bad')}>
          {ok ? <Icon.check className="h-5 w-5" /> : <Icon.x className="h-5 w-5" />}
          {ok ? (outcome.typo ? 'Зараховано з одруківкою' : outcome.usedHint ? 'Правильно, з підказкою' : 'Правильно') : 'Неправильно'}
          {answer && !ok && <span className="font-normal text-muted text-sm">· ваша відповідь: <span className="font-word line-through">{answer}</span></span>}
        </div>
      )}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="font-word text-2xl font-semibold">{ex.mode === 'blank' && ex.blank ? ex.blank.answer : w.en}</span>
        {ex.mode === 'blank' && ex.blank && ex.blank.answer.toLowerCase() !== w.en.toLowerCase() && <span className="text-muted text-sm">({w.en})</span>}
        <SoundButton onClick={() => playWord(w, settings.accent, settings.speechRate)} />
        {w.ipa && <span className="ipa text-muted">{w.ipa}</span>}
        <span className="text-xs text-muted">{POS_UA[s.pos ?? w.pos]}</span>
      </div>
      <div className="font-semibold text-lg">{s.ua}</div>
      {w.senses.length > 1 && <div className="text-sm text-muted">Інші значення: {w.senses.filter((_, i) => i !== ex.senseIndex).map((x) => x.ua).join('; ')}</div>}
      {s.example && (
        <div className="rounded-xl bg-surface-2 p-3 flex gap-3 items-start">
          <div className="min-w-0 flex-1">
            <p className="font-word">{s.example}</p>
            {s.exampleUa && <p className="text-sm text-muted mt-1">{s.exampleUa}</p>}
          </div>
          <button onClick={() => playSentence(s.example, settings.accent, settings.speechRate)} className="text-accent shrink-0" aria-label="Прослухати речення"><Icon.sound className="h-5 w-5" /></button>
        </div>
      )}
      {w.image && <img src={w.image} alt="" className="max-h-40 rounded-xl object-contain self-start" />}
      {(w.synonyms.length > 0 || w.collocations.length > 0) && (
        <div className="text-sm text-muted flex flex-col gap-0.5">
          {w.collocations.length > 0 && <div><b className="text-fg">Словосполучення:</b> {w.collocations.join(', ')}</div>}
          {w.synonyms.length > 0 && <div><b className="text-fg">Синоніми:</b> {w.synonyms.join(', ')}</div>}
        </div>
      )}
    </Card>
  );
}

function Summary({ results, cfg, onFinish }: { results: Result[]; cfg: SessionConfig; onFinish: () => void }) {
  const { startSession, openWord } = useApp();
  const first = new Map<string, Result>();
  results.forEach((r) => { if (!first.has(r.word.id)) first.set(r.word.id, r); });
  const uniq = [...first.values()];
  const correctFirst = uniq.filter((r) => r.correct).length;
  const mistakes = [...new Map(results.filter((r) => !r.correct).map((r) => [r.word.id, r.word])).values()];
  const pct = uniq.length ? Math.round((correctFirst / uniq.length) * 100) : 0;
  return (
    <div className="mx-auto max-w-2xl flex flex-col gap-4 fade-in">
      <Card className="p-6 md:p-8 text-center flex flex-col items-center gap-2">
        <div className="text-xs font-bold uppercase tracking-widest text-muted">Сесію завершено</div>
        <div className="font-display text-5xl num text-accent mt-2">{pct}%</div>
        <div className="text-muted">з першої спроби: {correctFirst} з {uniq.length} слів · усього відповідей {results.length}</div>
      </Card>
      {mistakes.length > 0 && (
        <Card className="p-5">
          <h2 className="font-display text-[15px] font-medium mb-3">Варто повторити ({mistakes.length})</h2>
          <div className="flex flex-col divide-y divide-line">
            {mistakes.map((w) => (
              <button key={w.id} onClick={() => openWord(w.id)} className="flex justify-between gap-3 py-2 text-left hover:text-accent">
                <span className="font-word font-semibold">{w.en}</span><span className="text-muted text-sm truncate">{w.senses[0].ua}</span>
              </button>
            ))}
          </div>
        </Card>
      )}
      <div className="flex flex-wrap gap-2 justify-center">
        <Button onClick={onFinish}>На головну</Button>
        {mistakes.length > 0 && <Button variant="soft" onClick={() => startSession({ scope: { type: 'words', ids: mistakes.map((w) => w.id), name: 'Помилки сесії' }, mode: 'mixed', extra: true })}>Ще раз помилки</Button>}
        <Button variant="primary" onClick={() => startSession({ ...cfg, extra: false })}>Продовжити</Button>
      </div>
    </div>
  );
}
