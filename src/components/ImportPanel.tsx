// Імпорт CSV / TXT / JSON: зіставлення колонок, перевірка, дублікати, попередній перегляд.
import { useEffect, useState } from 'react';
import { useApp, useLive } from '../hooks';
import { db } from '../db/db';
import { FIELD_LABELS, buildImportRows, commitImport, detectDelimiter, guessMapping, isBackup, parseCsv, parseTxt, restoreBackup, type FieldKey, type ImportRow } from '../services/importExport';
import type { Word } from '../types';
import { Button, Field, Segmented, Select, Textarea, cx } from './ui';

const FIELDS = Object.keys(FIELD_LABELS) as FieldKey[];

export default function ImportPanel({ deckId: fixedDeck }: { deckId?: string }) {
  const { toast } = useApp();
  const decks = useLive(() => db.decks.orderBy('createdAt').toArray(), [], []);
  const [raw, setRaw] = useState('');
  const [kind, setKind] = useState<'csv' | 'txt' | 'json'>('csv');
  const [delim, setDelim] = useState(';');
  const [hasHeader, setHasHeader] = useState(true);
  const [mapping, setMapping] = useState<FieldKey[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [preview, setPreview] = useState<ImportRow[]>([]);
  const [dups, setDups] = useState<'skip' | 'update'>('skip');
  const [deckId, setDeckId] = useState(fixedDeck ?? '');
  const [jsonInfo, setJsonInfo] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const load = (text: string, name = '') => {
    setRaw(text);
    setJsonInfo('');
    const t = text.trim();
    if (name.endsWith('.json') || t.startsWith('{') || t.startsWith('[')) { setKind('json'); return; }
    if (name.endsWith('.txt') && !/[;\t,]/.test(t.split('\n')[0] ?? '')) { setKind('txt'); return; }
    if (!/[;\t,|]/.test(t.split('\n')[0] ?? '')) { setKind('txt'); return; }
    setKind('csv');
    setDelim(detectDelimiter(text));
  };

  // Розбір тексту при зміні параметрів.
  useEffect(() => {
    if (!raw.trim() || kind === 'json') { setRows([]); setMapping([]); return; }
    if (kind === 'txt') {
      const r = parseTxt(raw);
      setRows(r); setMapping(['en', 'ua']); setHasHeader(false);
      return;
    }
    const r = parseCsv(raw, delim);
    if (!r.length) return;
    const g = guessMapping(r[0]);
    setHasHeader(g.hasHeader);
    setMapping(g.mapping);
    setRows(r);
  }, [raw, kind, delim]);

  const dataRows = hasHeader && kind === 'csv' ? rows.slice(1) : rows;

  useEffect(() => {
    if (!dataRows.length || !mapping.includes('en')) { setPreview([]); return; }
    buildImportRows(dataRows, mapping).then(setPreview);
  }, [rows, mapping, hasHeader]);

  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) { toast('Файл завеликий (макс. 20 МБ)', 'err'); return; }
    load(await f.text(), f.name.toLowerCase());
  };

  const importJson = async () => {
    try {
      const data = JSON.parse(raw);
      if (isBackup(data)) {
        setJsonInfo(`Це повна резервна копія (${data.words.length} слів, ${data.reviews.length} повторень). Її об'єднано з поточними даними; для повної заміни скористайтеся «Налаштування → Відновити».`);
        const r = await restoreBackup(data, 'merge');
        toast(`Об'єднано: ${r.words} слів, ${r.reviews} записів історії`);
        return;
      }
      const words: Partial<Word>[] = Array.isArray(data) ? data : data.words;
      if (!Array.isArray(words)) throw new Error('немає масиву words');
      const rowsJ: string[][] = words.map((w) => [w.en ?? '', w.senses?.map((s) => s.ua).join(', ') ?? (w as { ua?: string }).ua ?? '', w.ipa ?? '', w.senses?.[0]?.example ?? '', w.senses?.[0]?.exampleUa ?? '', w.pos ?? '', w.level ?? '', w.category ?? '']);
      const m: FieldKey[] = ['en', 'ua', 'ipa', 'example', 'exampleUa', 'pos', 'level', 'category'];
      const pr = await buildImportRows(rowsJ, m);
      const res = await commitImport(pr, { duplicates: dups, deckId: deckId || undefined });
      toast(`Імпорт: додано ${res.added}, оновлено ${res.updated}, пропущено ${res.skipped}`);
      setRaw('');
    } catch (e) {
      toast('Не вдалося прочитати JSON: ' + (e as Error).message, 'err');
    }
  };

  const run = async () => {
    setBusy(true);
    try {
      const res = await commitImport(preview, { duplicates: dups, deckId: deckId || undefined });
      toast(`Імпорт: додано ${res.added}, оновлено ${res.updated}, пропущено ${res.skipped}`);
      setRaw(''); setRows([]); setPreview([]);
    } finally { setBusy(false); }
  };

  const ok = preview.filter((p) => !p.errors.length && !p.inFileDuplicate && (!p.duplicateOf || dups === 'update')).length;
  const errs = preview.filter((p) => p.errors.length).length;
  const dupN = preview.filter((p) => p.duplicateOf || p.inFileDuplicate).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="h-10 px-4 rounded-xl bg-accent text-accent-fg font-semibold text-sm grid place-items-center cursor-pointer hover:brightness-110">
          Обрати файл (.csv, .tsv, .txt, .json)
          <input id="import-file" type="file" accept=".csv,.tsv,.txt,.json,text/csv,text/plain,application/json" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        <span className="text-sm text-muted">або вставте текст нижче</span>
      </div>
      <Textarea id="import-text" rows={5} value={raw} onChange={(e) => load(e.target.value)} className="font-mono text-[13px]" placeholder={'English;Ukrainian;Transcription;Example\nabandon;покидати;/əˈbændən/;He had to abandon the project.'} />

      {raw.trim() && (
        <div className="flex flex-wrap gap-3 items-end">
          <Field label="Формат"><Segmented size="sm" value={kind} onChange={setKind} options={[{ value: 'csv', label: 'CSV/таблиця' }, { value: 'txt', label: 'TXT' }, { value: 'json', label: 'JSON' }]} /></Field>
          {kind === 'csv' && (
            <Field label="Роздільник">
              <Select value={delim} onChange={(e) => setDelim(e.target.value)}>
                <option value=";">крапка з комою ;</option><option value=",">кома ,</option><option value={'\t'}>табуляція</option><option value="|">вертикальна риска |</option>
              </Select>
            </Field>
          )}
          {kind === 'csv' && <label className="flex items-center gap-2 text-sm h-10"><input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />Перший рядок — заголовки</label>}
          <Field label="Дублікати">
            <Select value={dups} onChange={(e) => setDups(e.target.value as 'skip' | 'update')}>
              <option value="skip">пропускати</option><option value="update">додавати нові значення</option>
            </Select>
          </Field>
          {!fixedDeck && (
            <Field label="Додати до словника">
              <Select value={deckId} onChange={(e) => setDeckId(e.target.value)}>
                <option value="">— не додавати —</option>
                {decks?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
          )}
        </div>
      )}

      {kind === 'json' && raw.trim() && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted">JSON зі словами (масив або експорт «Слово») імпортується напряму; повна резервна копія буде об'єднана з поточними даними.</p>
          {jsonInfo && <p className="text-sm">{jsonInfo}</p>}
          <Button variant="primary" className="self-start" onClick={importJson}>Імпортувати JSON</Button>
        </div>
      )}

      {kind !== 'json' && rows.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="text-sm min-w-full">
              <thead className="bg-surface-2">
                <tr>
                  <th className="px-2 py-2 text-left text-xs text-muted">#</th>
                  {mapping.map((m, i) => (
                    <th key={i} className="px-2 py-2 text-left font-normal">
                      <Select className="h-8 text-xs" value={m} aria-label={`Колонка ${i + 1}`} onChange={(e) => setMapping(mapping.map((x, j) => (j === i ? e.target.value as FieldKey : x)))}>
                        {FIELDS.map((f) => <option key={f} value={f}>{FIELD_LABELS[f]}</option>)}
                      </Select>
                      {hasHeader && kind === 'csv' && <div className="text-[11px] text-muted mt-1 truncate max-w-40">«{rows[0][i]}»</div>}
                    </th>
                  ))}
                  <th className="px-2 py-2 text-left text-xs text-muted">Перевірка</th>
                </tr>
              </thead>
              <tbody>
                {dataRows.slice(0, 15).map((r, i) => {
                  const p = preview[i];
                  return (
                    <tr key={i} className="border-t border-line">
                      <td className="px-2 py-1.5 text-muted num">{i + 1}</td>
                      {mapping.map((_, j) => <td key={j} className="px-2 py-1.5 max-w-48 truncate">{r[j]}</td>)}
                      <td className={cx('px-2 py-1.5 text-xs whitespace-nowrap', p?.errors.length ? 'text-bad' : p?.duplicateOf || p?.inFileDuplicate ? 'text-warn' : 'text-good')}>
                        {!p ? '' : p.errors.length ? p.errors[0] : p.inFileDuplicate ? 'повтор у файлі' : p.duplicateOf ? 'уже є' : 'ок'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {dataRows.length > 15 && <p className="text-xs text-muted">Показано перші 15 з {dataRows.length} рядків.</p>}
          {!mapping.includes('en') && <p className="text-sm text-bad">Вкажіть, яка колонка містить англійське слово.</p>}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" disabled={!ok || busy} onClick={run}>Імпортувати {ok}</Button>
            <span className="text-sm text-muted">{errs > 0 && `${errs} з помилками · `}{dupN > 0 && `${dupN} дублікатів · `}порожні IPA/приклади можна заповнити пізніше</span>
          </div>
        </>
      )}
    </div>
  );
}
