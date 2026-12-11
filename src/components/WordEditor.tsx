// Форма слова: обов'язкові поля, кілька значень, додаткові поля. Використовується для додавання і редагування.
import { useState } from 'react';
import type { WordDraft } from '../services/wordFactory';
import { CEFR_LEVELS, POS_UA, type PartOfSpeech, type Sense } from '../types';
import { CATEGORIES, CATEGORY_UA } from '../data/library';
import { Button, Field, Icon, Input, Select, Textarea } from './ui';
import { useLive } from '../hooks';
import { db } from '../db/db';

const POS_LIST = Object.keys(POS_UA) as PartOfSpeech[];

export function validateDraft(d: WordDraft): string[] {
  const errs: string[] = [];
  if (!d.en.trim()) errs.push('Введіть англійське слово.');
  else if (!/^[A-Za-z][A-Za-z\s'’.-]*$/.test(d.en.trim())) errs.push('Англійське слово має містити лише латинські літери, пробіл, дефіс або апостроф.');
  if (!d.senses.length || !d.senses.some((s) => s.ua.trim())) errs.push('Додайте хоча б один український переклад.');
  return errs;
}

export function WordEditor({ value, onChange, showDecks = true }: { value: WordDraft; onChange: (d: WordDraft) => void; showDecks?: boolean }) {
  const [imgErr, setImgErr] = useState('');
  const [more, setMore] = useState(!!(value.synonyms?.length || value.collocations?.length || value.notes || value.image));
  const decks = useLive(() => db.decks.orderBy('createdAt').toArray(), [], []);
  const set = (p: Partial<WordDraft>) => onChange({ ...value, ...p });
  const setSense = (i: number, p: Partial<Sense>) => set({ senses: value.senses.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const listVal = (a?: string[]) => (a ?? []).join(', ');
  const toList = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

  const onImage = (f?: File) => {
    if (!f) return;
    setImgErr('');
    if (f.size > 1.5 * 1024 * 1024) { setImgErr('Файл завеликий: максимум 1,5 МБ.'); return; }
    const r = new FileReader();
    r.onload = () => set({ image: String(r.result) });
    r.readAsDataURL(f);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Field label="English word *"><Input id="f-en" value={value.en} onChange={(e) => set({ en: e.target.value })} lang="en" className="font-word text-lg" placeholder="e.g. abandon" /></Field>
        <Field label="Частина мови *">
          <Select id="f-pos" value={value.pos} onChange={(e) => set({ pos: e.target.value as PartOfSpeech })}>
            {POS_LIST.map((p) => <option key={p} value={p}>{POS_UA[p]} ({p})</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Транскрипція (IPA) *" className="sm:col-span-1"><Input id="f-ipa" value={value.ipa ?? ''} onChange={(e) => set({ ipa: e.target.value })} className="ipa" placeholder="/əˈbændən/" /></Field>
        <Field label="Рівень CEFR">
          <Select id="f-level" value={value.level ?? ''} onChange={(e) => set({ level: (e.target.value || undefined) as WordDraft['level'] })}>
            <option value="">—</option>
            {CEFR_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Категорія">
          <Select id="f-cat" value={value.category ?? ''} onChange={(e) => set({ category: e.target.value || undefined })}>
            <option value="">—</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_UA[c]}</option>)}
          </Select>
        </Field>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold text-muted">Значення ({value.senses.length}) — кожне зі своїм перекладом і прикладом</span>
          <Button size="sm" variant="soft" type="button" onClick={() => set({ senses: [...value.senses, { ua: '', example: '', exampleUa: '' }] })}><Icon.plus className="h-3.5 w-3.5" />Значення</Button>
        </div>
        {value.senses.map((s, i) => (
          <div key={i} className="rounded-xl border border-line p-3 flex flex-col gap-2.5 bg-surface-2/40">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted num">#{i + 1}</span>
              {s.definition && <span className="text-xs text-muted italic truncate flex-1 font-word" title={s.definition}>{s.definition}</span>}
              {!s.definition && <span className="flex-1" />}
              {value.senses.length > 1 && <button type="button" className="text-muted hover:text-bad" aria-label="Видалити значення" onClick={() => set({ senses: value.senses.filter((_, j) => j !== i) })}><Icon.trash className="h-4 w-4" /></button>}
            </div>
            <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
              <Field label={i === 0 ? 'Український переклад *' : 'Переклад'}><Input id={`f-ua-${i}`} value={s.ua} onChange={(e) => setSense(i, { ua: e.target.value })} placeholder="кілька варіантів — через кому" /></Field>
              <Field label="Частина мови значення">
                <Select value={s.pos ?? ''} onChange={(e) => setSense(i, { pos: (e.target.value || undefined) as PartOfSpeech })}>
                  <option value="">як у слова</option>
                  {POS_LIST.map((p) => <option key={p} value={p}>{POS_UA[p]}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Example sentence *"><Input id={`f-ex-${i}`} value={s.example} onChange={(e) => setSense(i, { example: e.target.value })} lang="en" className="font-word" /></Field>
            <Field label="Переклад прикладу *"><Input id={`f-exua-${i}`} value={s.exampleUa} onChange={(e) => setSense(i, { exampleUa: e.target.value })} /></Field>
          </div>
        ))}
      </div>

      <Field label="Форми слова" hint="Через кому: went, gone, goes, going — потрібні, щоб знаходити слово в реченнях">
        <Input id="f-forms" value={listVal(value.forms)} onChange={(e) => set({ forms: toList(e.target.value) })} lang="en" />
      </Field>

      {showDecks && decks && decks.length > 0 && (
        <Field label="Мої словники">
          <div className="flex flex-wrap gap-1.5">
            {decks.map((d) => {
              const on = value.deckIds?.includes(d.id);
              return (
                <button key={d.id} type="button" onClick={() => set({ deckIds: on ? value.deckIds!.filter((x) => x !== d.id) : [...(value.deckIds ?? []), d.id] })}
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${on ? 'border-transparent text-white' : 'border-line'}`} style={on ? { background: d.color } : undefined}>
                  {d.name}
                </button>
              );
            })}
          </div>
        </Field>
      )}

      <button type="button" className="self-start text-sm font-semibold text-accent" onClick={() => setMore(!more)}>{more ? '− Сховати додаткові поля' : '+ Синоніми, антоніми, словосполучення, зображення, нотатки'}</button>
      {more && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Синоніми"><Input value={listVal(value.synonyms)} onChange={(e) => set({ synonyms: toList(e.target.value) })} lang="en" /></Field>
          <Field label="Антоніми"><Input value={listVal(value.antonyms)} onChange={(e) => set({ antonyms: toList(e.target.value) })} lang="en" /></Field>
          <Field label="Словосполучення" className="sm:col-span-2"><Input value={listVal(value.collocations)} onChange={(e) => set({ collocations: toList(e.target.value) })} lang="en" placeholder="make a decision, take a break" /></Field>
          <Field label="Зображення (URL)" hint="Або завантажте файл до 1,5 МБ — він збережеться локально">
            <div className="flex gap-2 min-w-0">
              <Input value={value.image?.startsWith('data:') ? '(локальний файл)' : value.image ?? ''} onChange={(e) => set({ image: e.target.value || undefined })} />
              <label className="shrink-0 h-10 px-3 rounded-xl border border-line grid place-items-center text-sm font-semibold cursor-pointer hover:bg-surface-2">
                Файл<input type="file" accept="image/*" className="hidden" onChange={(e) => onImage(e.target.files?.[0])} />
              </label>
            </div>
          </Field>
          <Field label="Аудіо (URL запису вимови)" hint="Необов'язково: без нього використовується синтез мовлення">
            <Input value={value.audioUs ?? ''} onChange={(e) => set({ audioUs: e.target.value || undefined })} placeholder="https://…mp3" />
          </Field>
          {imgErr && <p className="text-sm text-bad sm:col-span-2">{imgErr}</p>}
          {value.image && <img src={value.image} alt="" className="max-h-32 rounded-xl object-contain" />}
          <Field label="Особисті нотатки" className="sm:col-span-2"><Textarea rows={3} value={value.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} /></Field>
        </div>
      )}
    </div>
  );
}
