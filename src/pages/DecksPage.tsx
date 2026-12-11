import { useMemo, useState } from 'react';
import { useApp, useL, useLive } from '../hooks';
import { db } from '../db/db';
import { CATEGORIES, CATEGORY_UA } from '../data/library';
import { CEFR_LEVELS, type Deck, type Word } from '../types';
import { wordStatus, masteryPct } from '../algorithms/status';
import { createDeck, deleteDeck, moveToDeck, removeFromDeck, renameDeck, setInStudy } from '../services/vocabulary';
import { wordsToCsv, wordsToJson, wordsToTxt } from '../services/importExport';
import { Bar, Button, Card, Empty, Field, Icon, Input, LevelBadge, Modal, Select, StatusPill, Textarea } from '../components/ui';
import ImportPanel from '../components/ImportPanel';

const LEVEL_UA: Record<string, string> = {
  A1: 'Базова лексика', A2: 'Повсякденна лексика', B1: 'Побут і робота', B2: 'Просунута лексика', C1: 'Академічна й професійна', C2: 'Високорівнева лексика',
};

export default function DecksPage() {
  const { settings, startSession, toast, confirm } = useApp();
  const L = useL();
  const words = useLive(() => db.words.toArray(), [], undefined);
  const decks = useLive(() => db.decks.orderBy('createdAt').toArray(), [], []);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [openDeck, setOpenDeck] = useState<string | null>(null);

  const stat = (list: Word[]) => {
    const study = list.filter((w) => w.inStudy || w.known);
    const learned = list.filter((w) => { const s = wordStatus(w, settings.algorithm); return s === 'learned' || s === 'known'; }).length;
    return { total: list.length, study: study.length, learned };
  };

  const groups = useMemo(() => {
    if (!words) return null;
    const byCat = new Map<string, Word[]>(), byLvl = new Map<string, Word[]>(), byDeck = new Map<string, Word[]>();
    for (const w of words) {
      if (w.category) byCat.set(w.category, [...(byCat.get(w.category) ?? []), w]);
      if (w.level) byLvl.set(w.level, [...(byLvl.get(w.level) ?? []), w]);
      for (const d of w.deckIds) byDeck.set(d, [...(byDeck.get(d) ?? []), w]);
    }
    return { byCat, byLvl, byDeck };
  }, [words]);

  const create = async () => {
    if (!name.trim()) return;
    await createDeck(name, desc);
    toast(`Словник «${name.trim()}» створено`);
    setName(''); setDesc(''); setCreating(false);
  };

  const addAll = async (list: Word[], label: string) => {
    const ids = list.filter((w) => !w.inStudy && !w.known).map((w) => w.id);
    if (!ids.length) { toast('Усі слова вже в навчанні'); return; }
    await setInStudy(ids, true);
    toast(`${label}: ${ids.length} слів додано до навчання. Нові з'являтимуться в межах денного ліміту.`);
  };

  if (!words || !groups) return null;
  const deck = decks?.find((d) => d.id === openDeck);

  return (
    <div className="fade-in flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight">{L('Словники', 'Decks')}</h1>
          <p className="text-muted mt-1">Власні словники, теми та рівні CEFR. Слово може бути в кількох словниках — історія повторень у нього одна.</p>
        </div>
        <Button variant="primary" onClick={() => setCreating(true)}><Icon.plus className="h-4 w-4" />Новий словник</Button>
      </header>

      <section>
        <h2 className="font-display text-[15px] font-medium mb-3">Мої словники</h2>
        {!decks?.length ? (
          <Card><Empty title="Ще немає власних словників" action={<Button variant="primary" onClick={() => setCreating(true)}>Створити перший</Button>}>
            Наприклад: «Words from Attack on Titan», «IT Vocabulary», «Words I Keep Forgetting».
          </Empty></Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {decks.map((d) => {
              const list = groups.byDeck.get(d.id) ?? [];
              const s = stat(list);
              return (
                <Card key={d.id} className="p-4 flex flex-col gap-3">
                  <button className="text-left flex items-start gap-3" onClick={() => setOpenDeck(d.id)}>
                    <span className="mt-1 h-3 w-3 rounded-full shrink-0" style={{ background: d.color }} />
                    <span className="min-w-0 flex-1">
                      <span className="font-bold block truncate">{d.name}</span>
                      <span className="text-sm text-muted num">{s.total} слів · засвоєно {s.learned}</span>
                    </span>
                  </button>
                  <Bar value={s.learned} max={Math.max(1, s.total)} color={d.color} />
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" disabled={!s.total} onClick={() => startSession({ scope: { type: 'deck', id: d.id, name: d.name }, mode: 'mixed' })}>Вчити</Button>
                    <Button size="sm" onClick={() => setOpenDeck(d.id)}>Відкрити</Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-[15px] font-medium mb-3">Рівні CEFR</h2>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
          {CEFR_LEVELS.map((l) => {
            const list = groups.byLvl.get(l) ?? [];
            const s = stat(list);
            return (
              <Card key={l} className="p-4 flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2"><span className="font-display text-xl">{l}</span><span className="text-xs text-muted num">{s.total}</span></div>
                <div className="text-sm text-muted">{LEVEL_UA[l]}</div>
                <Bar value={s.study} max={Math.max(1, s.total)} />
                <div className="text-xs text-muted num">у навчанні {s.study} · засвоєно {s.learned}</div>
                <div className="flex flex-wrap gap-2 mt-1">
                  <Button size="sm" variant="soft" disabled={s.study >= s.total} onClick={() => addAll(list, l)}>Додати всі</Button>
                  <Button size="sm" disabled={!s.total} onClick={() => startSession({ scope: { type: 'level', level: l }, mode: 'mixed' })}>Вчити</Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="font-display text-[15px] font-medium mb-3">Теми</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => {
            const list = groups.byCat.get(c) ?? [];
            const s = stat(list);
            return (
              <Card key={c} className="p-3.5 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{CATEGORY_UA[c]}</div>
                  <div className="text-xs text-muted num">{c} · {s.total} слів · у навчанні {s.study}</div>
                </div>
                <Button size="sm" variant="soft" disabled={s.study >= s.total} onClick={() => addAll(list, CATEGORY_UA[c])} title="Додати всі слова теми до навчання">+</Button>
                <Button size="sm" disabled={!s.total} onClick={() => startSession({ scope: { type: 'category', name: c }, mode: 'mixed' })}>Вчити</Button>
              </Card>
            );
          })}
        </div>
        <p className="text-xs text-muted mt-3">Бібліотека невелика й укладена вручну з поширених слів; її можна розширювати власними словами та імпортом.</p>
      </section>

      <Modal open={creating} onClose={() => setCreating(false)} title="Новий словник"
        footer={<><Button onClick={() => setCreating(false)}>Скасувати</Button><Button variant="primary" disabled={!name.trim()} onClick={create}>Створити</Button></>}>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); create(); }}>
          <Field label="Назва"><Input id="deck-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Words from Movies" /></Field>
          <Field label="Опис (необов'язково)"><Textarea id="deck-desc" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
        </form>
      </Modal>

      {deck && <DeckModal deck={deck} words={groups.byDeck.get(deck.id) ?? []} decks={decks ?? []} onClose={() => setOpenDeck(null)}
        onDelete={async () => {
          if (await confirm(`Видалити словник «${deck.name}»? Слова та їхній прогрес залишаться в бібліотеці.`, 'Видалити', true)) {
            await deleteDeck(deck.id); setOpenDeck(null); toast('Словник видалено');
          }
        }} />}
    </div>
  );
}

function DeckModal({ deck, words, decks, onClose, onDelete }: { deck: Deck; words: Word[]; decks: Deck[]; onClose: () => void; onDelete: () => void }) {
  const { settings, openWord, startSession, toast, saveFile } = useApp();
  const [tab, setTab] = useState<'words' | 'import' | 'edit'>('words');
  const [sort, setSort] = useState<'alpha' | 'date' | 'mastery'>('date');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [name, setName] = useState(deck.name);
  const [desc, setDesc] = useState(deck.description ?? '');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState<Word[]>([]);

  const sorted = [...words].sort(sort === 'alpha' ? (a, b) => a.en.localeCompare(b.en) : sort === 'mastery' ? (a, b) => masteryPct(b) - masteryPct(a) : (a, b) => b.createdAt - a.createdAt);
  const ids = [...sel];
  const learned = words.filter((w) => ['learned', 'known'].includes(wordStatus(w, settings.algorithm))).length;
  const reviews = words.reduce((a, w) => a + w.stats.reviews, 0);
  const correct = words.reduce((a, w) => a + w.stats.correct, 0);

  const search = async (v: string) => {
    setQ(v);
    if (v.trim().length < 2) { setAdding([]); return; }
    const k = v.trim().toLowerCase();
    const res = await db.words.filter((w) => !w.deckIds.includes(deck.id) && (w.en.toLowerCase().includes(k) || w.senses.some((s) => s.ua.toLowerCase().includes(k)))).limit(8).toArray();
    setAdding(res);
  };

  const exportAs = async (fmt: 'csv' | 'json' | 'txt') => {
    const base = deck.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'deck';
    if (fmt === 'csv') saveFile(`${base}.csv`, wordsToCsv(sorted), 'text/csv');
    if (fmt === 'txt') saveFile(`${base}.txt`, wordsToTxt(sorted));
    if (fmt === 'json') {
      const reviews = await db.reviews.where('wordId').anyOf(sorted.map((w) => w.id)).toArray();
      saveFile(`${base}.json`, wordsToJson(sorted, reviews), 'application/json');
    }
  };

  return (
    <Modal open wide onClose={onClose} title={<span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: deck.color }} />{deck.name}</span>}
      footer={<>
        <Button variant="danger" onClick={onDelete}>Видалити словник</Button>
        <Button variant="primary" disabled={!words.length} onClick={() => { onClose(); startSession({ scope: { type: 'deck', id: deck.id, name: deck.name }, mode: 'mixed' }); }}>Вчити словник</Button>
      </>}>
      <div className="flex flex-col gap-4">
        {deck.description && <p className="text-muted text-sm">{deck.description}</p>}
        <div className="grid grid-cols-4 gap-2 text-center">
          {[['слів', words.length], ['засвоєно', learned], ['повторень', reviews], ['точність', reviews ? `${Math.round((correct / reviews) * 100)}%` : '—']].map(([k, v]) => (
            <div key={k as string} className="rounded-xl bg-surface-2 py-2"><div className="font-display text-lg num">{v}</div><div className="text-[11px] text-muted">{k}</div></div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {(['words', 'import', 'edit'] as const).map((t) => (
            <Button key={t} size="sm" variant={tab === t ? 'soft' : 'ghost'} onClick={() => setTab(t)}>{t === 'words' ? 'Слова' : t === 'import' ? 'Імпорт' : 'Назва та експорт'}</Button>
          ))}
        </div>

        {tab === 'words' && (
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Input value={q} onChange={(e) => search(e.target.value)} placeholder="Додати слово з бібліотеки: пошук…" />
              {adding.length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-xl border border-line bg-surface shadow-lg overflow-hidden">
                  {adding.map((w) => (
                    <button key={w.id} className="flex w-full justify-between gap-3 px-3 py-2 hover:bg-surface-2 text-left" onClick={async () => {
                      await db.words.update(w.id, { deckIds: [...w.deckIds, deck.id], inStudy: 1 }); toast(`«${w.en}» додано`); search(q);
                    }}><span className="font-word font-semibold">{w.en}</span><span className="text-sm text-muted truncate">{w.senses[0].ua}</span></button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <Select className="h-8 text-[13px]" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Сортування">
                <option value="date">Нові спочатку</option><option value="alpha">За алфавітом</option><option value="mastery">За рівнем знання</option>
              </Select>
              {sel.size > 0 && <>
                <Button size="sm" onClick={async () => { await removeFromDeck(ids, deck.id); setSel(new Set()); toast('Прибрано зі словника'); }}>Прибрати ({sel.size})</Button>
                {decks.length > 1 && (
                  <Select className="h-8 text-[13px]" value="" aria-label="Перемістити" onChange={async (e) => { if (!e.target.value) return; await moveToDeck(ids, deck.id, e.target.value); setSel(new Set()); toast('Переміщено'); }}>
                    <option value="">Перемістити в…</option>
                    {decks.filter((d) => d.id !== deck.id).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </Select>
                )}
              </>}
            </div>
            {!words.length ? <p className="text-sm text-muted py-6 text-center">Словник порожній. Знайдіть слова вище, імпортуйте список або додайте їх зі сторінки «Мої слова».</p> : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {sorted.map((w) => (
                  <li key={w.id} className="flex items-center gap-3 px-3 py-2">
                    <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={sel.has(w.id)} aria-label={`Вибрати ${w.en}`}
                      onChange={() => setSel((s) => { const n = new Set(s); n.has(w.id) ? n.delete(w.id) : n.add(w.id); return n; })} />
                    <button className="flex-1 min-w-0 text-left flex gap-3 items-baseline" onClick={() => openWord(w.id)}>
                      <span className="font-word font-semibold">{w.en}</span><span className="text-sm text-muted truncate">{w.senses[0].ua}</span>
                    </button>
                    <LevelBadge level={w.level} />
                    <span className="hidden sm:inline"><StatusPill status={wordStatus(w, settings.algorithm)} /></span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {tab === 'import' && <ImportPanel deckId={deck.id} />}
        {tab === 'edit' && (
          <div className="flex flex-col gap-3">
            <Field label="Назва"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Опис"><Textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
            <Button variant="primary" className="self-start" disabled={!name.trim()} onClick={async () => { await renameDeck(deck.id, name, desc); toast('Збережено'); }}>Зберегти</Button>
            <div className="pt-3 border-t border-line flex flex-wrap gap-2 items-center">
              <span className="text-sm text-muted">Експорт:</span>
              <Button size="sm" onClick={() => exportAs('csv')}>CSV</Button>
              <Button size="sm" onClick={() => exportAs('json')}>JSON (з історією)</Button>
              <Button size="sm" onClick={() => exportAs('txt')}>TXT</Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
