import { useState } from 'react';
import { useApp, useL } from '../hooks';
import { lookupWord, type LookupResult } from '../services/lookup';
import { addWord, findDuplicate } from '../services/vocabulary';
import type { WordDraft } from '../services/wordFactory';
import { guessForms } from '../services/wordForms';
import { Button, Card, Field, Icon, Input, Modal, Segmented, Textarea, cx } from '../components/ui';
import { WordEditor, validateDraft } from '../components/WordEditor';
import ImportPanel from '../components/ImportPanel';
import { parseTxt } from '../services/importExport';

const empty = (en = ''): WordDraft => ({ en, pos: 'other', ipa: '', senses: [{ ua: '', example: '', exampleUa: '' }], forms: [], synonyms: [], antonyms: [], collocations: [] });

export default function AddWordPage() {
  const L = useL();
  const [tab, setTab] = useState<'one' | 'many' | 'file'>('one');
  return (
    <div className="fade-in flex flex-col gap-4 max-w-3xl">
      <header>
        <h1 className="font-display text-2xl font-medium tracking-tight">{L('Додати слова', 'Add words')}</h1>
        <p className="text-muted mt-1">Введіть слово — застосунок спробує знайти переклад, транскрипцію, приклади, синоніми та вимову. Усе можна перевірити й виправити перед збереженням.</p>
      </header>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'one', label: 'Одне слово' }, { value: 'many', label: 'Кілька слів' }, { value: 'file', label: 'Імпорт файлу' }]} />
      {tab === 'one' && <SingleAdd />}
      {tab === 'many' && <BulkAdd />}
      {tab === 'file' && <Card className="p-5"><ImportPanel /></Card>}
    </div>
  );
}

function SingleAdd() {
  const { toast, openWord } = useApp();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<WordDraft | null>(null);
  const [info, setInfo] = useState<LookupResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dupId, setDupId] = useState<string | null>(null);

  const search = async () => {
    const en = query.trim();
    if (!en) return;
    setBusy(true); setErrors([]); setDupId(null);
    const dup = await findDuplicate(en);
    if (dup) setDupId(dup.id);
    try {
      const res = await lookupWord(en);
      setInfo(res);
      setDraft(res.draft);
    } finally { setBusy(false); }
  };

  const save = async () => {
    if (!draft) return;
    const errs = validateDraft(draft);
    const dup = await findDuplicate(draft.en);
    if (dup) { errs.push(`«${dup.en}» уже є у вашій бібліотеці.`); setDupId(dup.id); }
    setErrors(errs);
    if (errs.length) return;
    const clean = { ...draft, senses: draft.senses.filter((s) => s.ua.trim() || s.example.trim()) };
    if (!clean.forms?.length) clean.forms = guessForms(clean.en, clean.pos);
    await addWord(clean);
    toast(`«${draft.en}» додано до навчання`);
    setDraft(null); setInfo(null); setQuery('');
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-5">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); search(); }}>
          <Input id="add-query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Англійське слово або вираз, напр. abandon" lang="en" className="h-11 font-word text-lg" autoFocus />
          <Button type="submit" variant="primary" className="h-11" disabled={!query.trim() || busy}>{busy ? 'Шукаю…' : 'Знайти'}</Button>
        </form>
        <div className="flex flex-wrap items-center gap-3 mt-3 text-sm">
          <button className="text-accent font-semibold" onClick={() => { setDraft(empty(query.trim())); setInfo(null); }}>Заповнити вручну</button>
          {dupId && <span className="text-warn">Це слово вже є у вас. <button className="underline font-semibold" onClick={() => openWord(dupId)}>Відкрити</button></span>}
        </div>
      </Card>

      {info && (
        <div className="text-sm flex flex-col gap-1">
          {info.sources.length > 0 && <p className="text-muted">Джерела: {info.sources.join(', ')}</p>}
          {info.warnings.map((w) => <p key={w} className="text-warn">{w}</p>)}
          {info.draft.senses.length > 1 && !info.fromLibrary && <p className="text-muted">Знайдено кілька значень — для кожного вкажіть власний переклад або видаліть зайві.</p>}
        </div>
      )}

      {draft && (
        <Card className="p-5 flex flex-col gap-4">
          {errors.length > 0 && <div className="rounded-xl bg-bad-soft text-bad p-3 text-sm">{errors.map((e) => <div key={e}>{e}</div>)}</div>}
          <WordEditor value={draft} onChange={setDraft} />
          <div className="flex flex-wrap gap-2 justify-end">
            <Button onClick={() => { setDraft(null); setInfo(null); }}>Скасувати</Button>
            <Button variant="primary" onClick={save}>Зберегти слово</Button>
          </div>
        </Card>
      )}
    </div>
  );
}

interface BulkItem { draft: WordDraft; status: 'pending' | 'ok' | 'warn' | 'dup' | 'error'; note?: string; include: boolean; }

function BulkAdd() {
  const { toast } = useApp();
  const [text, setText] = useState('');
  const [items, setItems] = useState<BulkItem[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [edit, setEdit] = useState<number | null>(null);

  const run = async () => {
    const rows = parseTxt(text).slice(0, 200);
    const list: BulkItem[] = rows.map(([en, ua]) => ({ draft: { ...empty(en), senses: [{ ua: ua ?? '', example: '', exampleUa: '' }] }, status: 'pending', include: true }));
    setItems(list);
    setProgress(0);
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const dup = await findDuplicate(it.draft.en);
      if (dup) { list[i] = { ...it, status: 'dup', note: 'уже є у бібліотеці', include: false }; }
      else {
        const res = await lookupWord(it.draft.en);
        const userUa = it.draft.senses[0].ua;
        const d = res.draft;
        if (userUa) d.senses[0] = { ...d.senses[0], ua: userUa };
        const errs = validateDraft(d);
        list[i] = { draft: d, status: errs.length ? 'error' : res.warnings.length ? 'warn' : 'ok', note: errs[0] ?? (res.fromLibrary ? 'з бібліотеки' : res.warnings[0]), include: !errs.length };
      }
      setItems([...list]);
      setProgress(i + 1);
    }
    setProgress(null);
  };

  const saveAll = async () => {
    let n = 0;
    for (const it of items) {
      if (!it.include || validateDraft(it.draft).length || (await findDuplicate(it.draft.en))) continue;
      await addWord({ ...it.draft, senses: it.draft.senses.filter((s) => s.ua.trim()) });
      n++;
    }
    toast(`Додано слів: ${n}`);
    setItems([]); setText('');
  };

  const count = items.filter((i) => i.include).length;

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-5 flex flex-col gap-3">
        <Field label="Слова — по одному на рядок" hint="Можна одразу з перекладом: «abandon - покидати». До 200 слів за раз.">
          <Textarea id="bulk-text" rows={7} value={text} onChange={(e) => setText(e.target.value)} lang="en" className="font-word" placeholder={'abandon\nreliable - надійний\ncome up with'} />
        </Field>
        <div className="flex gap-2 justify-end">
          <Button variant="primary" disabled={!text.trim() || progress !== null} onClick={run}>{progress !== null ? `Шукаю ${progress}/${items.length}…` : 'Знайти дані для всіх'}</Button>
        </div>
      </Card>
      {items.length > 0 && (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-line">
            {items.map((it, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-2.5">
                <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={it.include} disabled={it.status === 'dup' || it.status === 'pending'}
                  onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, include: e.target.checked } : x)))} aria-label={`Додати ${it.draft.en}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex gap-2 items-baseline min-w-0"><span className="font-word font-semibold">{it.draft.en}</span><span className="text-sm text-muted truncate">{it.draft.senses.map((s) => s.ua).filter(Boolean).join('; ') || '—'}</span></div>
                  {it.note && <div className={cx('text-xs', it.status === 'error' || it.status === 'dup' ? 'text-bad' : it.status === 'warn' ? 'text-warn' : 'text-muted')}>{it.note}</div>}
                </div>
                {it.status === 'pending' ? <span className="text-xs text-muted">…</span> : it.status !== 'dup' && <Button size="sm" variant="ghost" onClick={() => setEdit(i)}><Icon.edit className="h-4 w-4" />Перевірити</Button>}
              </li>
            ))}
          </ul>
          <div className="p-3 border-t border-line flex justify-end gap-2">
            <Button onClick={() => setItems([])}>Очистити</Button>
            <Button variant="primary" disabled={!count || progress !== null} onClick={saveAll}>Зберегти {count}</Button>
          </div>
        </Card>
      )}
      {edit !== null && items[edit] && (
        <Modal open wide onClose={() => setEdit(null)} title={`Перевірка: ${items[edit].draft.en}`}
          footer={<Button variant="primary" onClick={() => { const errs = validateDraft(items[edit].draft); setItems(items.map((x, j) => j === edit ? { ...x, status: errs.length ? 'error' : 'ok', note: errs[0] ?? 'перевірено', include: !errs.length } : x)); setEdit(null); }}>Готово</Button>}>
          <WordEditor value={items[edit].draft} onChange={(d) => setItems(items.map((x, j) => (j === edit ? { ...x, draft: d } : x)))} />
        </Modal>
      )}
    </div>
  );
}
