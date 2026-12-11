import { useMemo, useState } from 'react';
import { useApp, useDebounced, useL, useLive } from '../hooks';
import { db } from '../db/db';
import { wordStatus, masteryPct } from '../algorithms/status';
import { CATEGORIES, CATEGORY_UA } from '../data/library';
import { CEFR_LEVELS, STATUS_UA, type LearnStatus, type Word } from '../types';
import { Bar, Button, Card, Empty, Icon, Input, LevelBadge, Select, StatusPill, cx } from '../components/ui';
import { addToDeck, deleteWord, setInStudy, toggleFavorite } from '../services/vocabulary';
import { playWord } from '../services/audio';
import { normalize } from '../algorithms/grading';

type Scope = 'study' | 'all' | 'library' | 'favorites' | 'known' | 'mine';
type Sort = 'alpha' | 'date' | 'mastery' | 'due';

export default function WordsPage() {
  const { settings, openWord, navigate, toast, confirm, startSession } = useApp();
  const L = useL();
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 150);
  const [scope, setScope] = useState<Scope>('study');
  const [level, setLevel] = useState('');
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState<LearnStatus | ''>('');
  const [sort, setSort] = useState<Sort>('date');
  const [limit, setLimit] = useState(60);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const all = useLive(() => db.words.toArray(), [], undefined);
  const decks = useLive(() => db.decks.orderBy('createdAt').toArray(), [], []);

  const filtered = useMemo(() => {
    if (!all) return [];
    const nq = normalize(dq);
    const now = Date.now();
    let list = all.filter((w) => {
      if (scope === 'study' && !w.inStudy) return false;
      if (scope === 'library' && (w.source !== 'library' || w.inStudy)) return false;
      if (scope === 'favorites' && !w.favorite) return false;
      if (scope === 'known' && !w.known) return false;
      if (scope === 'mine' && w.source === 'library') return false;
      if (level && w.level !== level) return false;
      if (cat && w.category !== cat) return false;
      if (status && wordStatus(w, settings.algorithm, now) !== status) return false;
      if (nq) {
        const en = normalize(w.en);
        const ua = w.senses.map((s) => s.ua.toLowerCase()).join(' | ');
        if (!en.includes(nq) && !ua.includes(dq.trim().toLowerCase()) && !w.forms.some((f) => f.toLowerCase().includes(nq))) return false;
      }
      return true;
    });
    const cmp: Record<Sort, (a: Word, b: Word) => number> = {
      alpha: (a, b) => a.en.localeCompare(b.en),
      date: (a, b) => b.createdAt - a.createdAt,
      mastery: (a, b) => masteryPct(b) - masteryPct(a),
      due: (a, b) => (a.fsrs.state === 0 ? Infinity : a.fsrs.due) - (b.fsrs.state === 0 ? Infinity : b.fsrs.due),
    };
    // Точний збіг пошуку — першим.
    list = list.sort(cmp[sort]);
    if (nq) list.sort((a, b) => Number(normalize(b.en) === nq) - Number(normalize(a.en) === nq));
    return list;
  }, [all, dq, scope, level, cat, status, sort, settings.algorithm]);

  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const selIds = [...sel];

  const bulk = async (action: string) => {
    if (!selIds.length) return;
    if (action === 'study') { await setInStudy(selIds, true); toast(`${selIds.length} додано до навчання`); }
    else if (action === 'unstudy') { await setInStudy(selIds, false); toast('Прибрано з навчання (прогрес збережено)'); }
    else if (action === 'known') { await db.words.where('id').anyOf(selIds).modify({ known: 1 }); toast('Позначено як відомі'); }
    else if (action === 'practice') { startSession({ scope: { type: 'words', ids: selIds, name: 'Вибрані слова' }, mode: 'mixed', extra: true }); return; }
    else if (action === 'delete') {
      if (!(await confirm(`Видалити ${selIds.length} слів разом з історією повторень?`, 'Видалити', true))) return;
      for (const id of selIds) await deleteWord(id);
      toast('Видалено');
    } else if (action.startsWith('deck:')) { await addToDeck(selIds, action.slice(5)); toast('Додано до словника'); }
    setSel(new Set());
  };

  if (!all) return null;

  return (
    <div className="fade-in flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight">{L('Мої слова', 'My words')}</h1>
          <p className="text-muted mt-1 num">{filtered.length} з {all.length}</p>
        </div>
        <Button variant="primary" onClick={() => navigate('add')}><Icon.plus className="h-4 w-4" />Додати</Button>
      </header>

      <div className="flex flex-col gap-2">
        <div className="relative">
          <Icon.search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted" />
          <Input id="word-search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(60); }} placeholder="Пошук англійською або українською…" className="pl-10 h-11" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select id="flt-scope" value={scope} onChange={(e) => setScope(e.target.value as Scope)} aria-label="Набір слів">
            <option value="study">У навчанні</option>
            <option value="all">Усі слова</option>
            <option value="library">Бібліотека (не в навчанні)</option>
            <option value="mine">Додані мною</option>
            <option value="favorites">Обране</option>
            <option value="known">Уже знаю</option>
          </Select>
          <Select id="flt-level" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Рівень">
            <option value="">Усі рівні</option>
            {CEFR_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </Select>
          <Select id="flt-cat" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Категорія">
            <option value="">Усі категорії</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_UA[c]}</option>)}
          </Select>
          <Select id="flt-status" value={status} onChange={(e) => setStatus(e.target.value as LearnStatus | '')} aria-label="Статус">
            <option value="">Будь-який статус</option>
            {(Object.keys(STATUS_UA) as LearnStatus[]).map((s) => <option key={s} value={s}>{STATUS_UA[s]}</option>)}
          </Select>
          <Select id="flt-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Сортування">
            <option value="date">Нові спочатку</option>
            <option value="alpha">За алфавітом</option>
            <option value="mastery">За рівнем знання</option>
            <option value="due">За датою повторення</option>
          </Select>
        </div>
      </div>

      {sel.size > 0 && (
        <Card className="p-3 flex flex-wrap items-center gap-2 sticky top-2 z-10 shadow-md">
          <span className="text-sm font-semibold px-1">Вибрано: {sel.size}</span>
          <Button size="sm" variant="primary" onClick={() => bulk('practice')}>Потренувати</Button>
          <Button size="sm" onClick={() => bulk('study')}>У навчання</Button>
          <Button size="sm" onClick={() => bulk('unstudy')}>З навчання</Button>
          <Button size="sm" onClick={() => bulk('known')}>Уже знаю</Button>
          {decks && decks.length > 0 && (
            <Select className="h-8 text-[13px]" value="" onChange={(e) => e.target.value && bulk(e.target.value)} aria-label="До словника">
              <option value="">До словника…</option>
              {decks.map((d) => <option key={d.id} value={'deck:' + d.id}>{d.name}</option>)}
            </Select>
          )}
          <Button size="sm" variant="danger" onClick={() => bulk('delete')}>Видалити</Button>
          <Button size="sm" variant="ghost" onClick={() => setSel(new Set())}>Скасувати</Button>
        </Card>
      )}

      {filtered.length === 0 ? (
        <Card><Empty title={dq ? 'Нічого не знайдено' : 'Тут поки порожньо'} action={dq ? <Button variant="primary" onClick={() => navigate('add')}>Додати «{dq}»</Button> : <Button variant="primary" onClick={() => navigate('decks')}>Обрати слова з бібліотеки</Button>}>
          {dq ? 'Спробуйте інший запит або змініть фільтри.' : scope === 'study' ? 'Додайте слова вручну або візьміть тему чи рівень із бібліотеки.' : 'Змініть фільтри.'}
        </Empty></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-2 border-b border-line text-xs text-muted font-semibold">
            <input type="checkbox" aria-label="Вибрати всі показані" checked={filtered.slice(0, limit).every((w) => sel.has(w.id))}
              onChange={(e) => setSel(e.target.checked ? new Set(filtered.slice(0, limit).map((w) => w.id)) : new Set())} className="h-4 w-4 accent-[var(--accent)]" />
            <span>Слово</span>
          </div>
          <ul className="divide-y divide-line">
            {filtered.slice(0, limit).map((w) => <WordRow key={w.id} w={w} selected={sel.has(w.id)} onToggle={() => toggle(w.id)} onOpen={() => openWord(w.id)} />)}
          </ul>
          {filtered.length > limit && (
            <div className="p-3 text-center border-t border-line"><Button variant="ghost" onClick={() => setLimit((l) => l + 100)}>Показати ще ({filtered.length - limit})</Button></div>
          )}
        </Card>
      )}
    </div>
  );
}

function WordRow({ w, selected, onToggle, onOpen }: { w: Word; selected: boolean; onToggle: () => void; onOpen: () => void }) {
  const { settings } = useApp();
  const st = wordStatus(w, settings.algorithm);
  const m = masteryPct(w);
  return (
    <li className={cx('flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2/60 transition', selected && 'bg-accent-soft/50')}>
      <input type="checkbox" checked={selected} onChange={onToggle} aria-label={`Вибрати ${w.en}`} className="h-4 w-4 shrink-0 accent-[var(--accent)]" />
      <button onClick={() => playWord(w, settings.accent, settings.speechRate)} className="text-muted hover:text-accent shrink-0" aria-label={`Вимова ${w.en}`}><Icon.sound className="h-4.5 w-4.5 h-[18px] w-[18px]" /></button>
      <button onClick={onOpen} className="flex-1 min-w-0 text-left grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-x-4 gap-y-0.5 items-center">
        <span className="flex items-center gap-2 min-w-0">
          <span className="font-word font-semibold truncate">{w.en}</span>
          {w.ipa && <span className="ipa text-xs text-muted truncate hidden md:inline">{w.ipa}</span>}
        </span>
        <span className="text-sm text-muted truncate">{w.senses.map((s) => s.ua).join('; ')}</span>
      </button>
      <div className="hidden sm:flex items-center gap-2 shrink-0">
        <LevelBadge level={w.level} />
        {w.inStudy || w.known ? <StatusPill status={st} /> : <span className="text-[11px] text-muted font-semibold">бібліотека</span>}
        <div className="w-14" title={`Засвоєння ${m}%`}><Bar value={m} max={100} color={m >= 70 ? 'var(--good)' : m >= 30 ? 'var(--warn)' : 'var(--info)'} /></div>
      </div>
      <button onClick={() => toggleFavorite(w)} className={cx('shrink-0', w.favorite ? 'text-gold' : 'text-line hover:text-gold')} aria-label="Обране"><Icon.star className="h-5 w-5" filled={!!w.favorite} /></button>
    </li>
  );
}
