// Імпорт/експорт: CSV, JSON, TXT + повна резервна копія (слова, історія, словники, налаштування).
import { db } from '../db/db';
import type { Deck, PartOfSpeech, ReviewLog, Settings, Word } from '../types';
import { createWord, type WordDraft } from './wordFactory';
import { guessForms } from './wordForms';

export const BACKUP_FORMAT = 'slovo-backup';
export const BACKUP_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  words: Word[];
  reviews: ReviewLog[];
  decks: Deck[];
  settings: Settings | null;
}

export async function makeBackup(): Promise<Backup> {
  const [words, reviews, decks, settings] = await Promise.all([
    db.words.toArray(), db.reviews.toArray(), db.decks.toArray(), db.settings.get('main'),
  ]);
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), words, reviews, decks, settings: settings ?? null };
}

export function isBackup(x: unknown): x is Backup {
  return !!x && typeof x === 'object' && (x as Backup).format === BACKUP_FORMAT && Array.isArray((x as Backup).words);
}

/** Відновлення: replace — повністю замінити дані; merge — додати відсутнє, оновити новіші записи. */
export async function restoreBackup(b: Backup, mode: 'replace' | 'merge'): Promise<{ words: number; reviews: number; decks: number }> {
  let wordsN = 0, reviewsN = 0;
  await db.transaction('rw', [db.words, db.reviews, db.decks, db.settings], async () => {
    if (mode === 'replace') {
      await Promise.all([db.words.clear(), db.reviews.clear(), db.decks.clear()]);
      await db.words.bulkPut(b.words);
      await db.reviews.bulkAdd(b.reviews.map(({ id: _id, ...r }) => r as ReviewLog));
      await db.decks.bulkPut(b.decks);
      if (b.settings) await db.settings.put({ ...b.settings, id: 'main' });
      wordsN = b.words.length; reviewsN = b.reviews.length;
    } else {
      for (const w of b.words) {
        const cur = await db.words.get(w.id);
        if (!cur || (w.updatedAt ?? 0) > (cur.updatedAt ?? 0)) { await db.words.put(w); wordsN++; }
      }
      const existing = new Set((await db.reviews.toArray()).map((r) => `${r.wordId}|${r.ts}`));
      const fresh = b.reviews.filter((r) => !existing.has(`${r.wordId}|${r.ts}`)).map(({ id: _id, ...r }) => r as ReviewLog);
      await db.reviews.bulkAdd(fresh);
      reviewsN = fresh.length;
      for (const d of b.decks) if (!(await db.decks.get(d.id))) await db.decks.put(d);
    }
  });
  return { words: wordsN, reviews: reviewsN, decks: b.decks.length };
}

// ---------- CSV / TXT ----------

export function detectDelimiter(text: string): string {
  const line = text.split(/\r?\n/).find((l) => l.trim()) ?? '';
  const cands = [';', '\t', ',', '|'];
  return cands.map((c) => [c, line.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
}

/** CSV-парсер з підтримкою лапок і переносів рядків у лапках. */
export function parseCsv(text: string, delim = detectDelimiter(text)): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', q = false;
  const s = text.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"' && field === '') q = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows.map((r) => r.map((x) => x.trim()));
}

export type FieldKey = 'en' | 'ua' | 'ipa' | 'pos' | 'example' | 'exampleUa' | 'level' | 'category' | 'synonyms' | 'notes' | 'skip';

export const FIELD_LABELS: Record<FieldKey, string> = {
  en: 'Англійське слово', ua: 'Переклад', ipa: 'Транскрипція', pos: 'Частина мови', example: 'Приклад',
  exampleUa: 'Переклад прикладу', level: 'Рівень CEFR', category: 'Категорія', synonyms: 'Синоніми', notes: 'Нотатки', skip: '— пропустити —',
};

const HEADER_GUESS: [RegExp, FieldKey][] = [
  [/^(english|word|en|слово|англ)/i, 'en'], [/^(ukrainian|translation|ua|uk|переклад|укр)/i, 'ua'],
  [/(transcription|ipa|phonetic|транскр)/i, 'ipa'], [/(part|pos|частина)/i, 'pos'],
  [/(example.*(ua|uk|transl)|переклад прикладу)/i, 'exampleUa'], [/(example|sentence|приклад)/i, 'example'],
  [/(level|cefr|рівень)/i, 'level'], [/(category|topic|категор|тема)/i, 'category'],
  [/(synonym|синонім)/i, 'synonyms'], [/(note|нотат)/i, 'notes'],
];

export function guessMapping(header: string[]): { mapping: FieldKey[]; hasHeader: boolean } {
  const mapping = header.map((h) => HEADER_GUESS.find(([re]) => re.test(h))?.[1] ?? 'skip');
  const hasHeader = mapping.includes('en');
  if (hasHeader) return { mapping, hasHeader };
  const def: FieldKey[] = ['en', 'ua', 'ipa', 'example', 'exampleUa', 'pos', 'level', 'category'];
  return { mapping: header.map((_, i) => def[i] ?? 'skip'), hasHeader: false };
}

/** TXT: «word», «word - переклад», «word = переклад», «word\tпереклад», «word: переклад». */
export function parseTxt(text: string): string[][] {
  return text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
    const m = l.split(/\s+[-–—=]\s+|\t|:\s+/);
    return m.length > 1 ? [m[0].trim(), m.slice(1).join(', ').trim()] : [l];
  });
}

export interface ImportRow {
  index: number;
  draft: WordDraft;
  errors: string[];
  duplicateOf?: string;   // id наявного слова
  inFileDuplicate?: boolean;
}

const POS_VALUES: PartOfSpeech[] = ['noun', 'verb', 'adjective', 'adverb', 'phrasal verb', 'phrase', 'preposition', 'conjunction', 'pronoun', 'interjection', 'other'];
const POS_ALIASES: Record<string, PartOfSpeech> = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb', 'phr v': 'phrasal verb', іменник: 'noun', дієслово: 'verb', прикметник: 'adjective', прислівник: 'adverb' };

export async function buildImportRows(rows: string[][], mapping: FieldKey[]): Promise<ImportRow[]> {
  const existing = new Map((await db.words.toArray()).map((w) => [w.en.toLowerCase(), w.id]));
  const seen = new Set<string>();
  return rows.map((r, index) => {
    const get = (k: FieldKey) => { const i = mapping.indexOf(k); return i >= 0 ? (r[i] ?? '').trim() : ''; };
    const en = get('en');
    const posRaw = get('pos').toLowerCase();
    const pos = (POS_VALUES.includes(posRaw as PartOfSpeech) ? posRaw : POS_ALIASES[posRaw]) as PartOfSpeech | undefined;
    const level = get('level').toUpperCase();
    const errors: string[] = [];
    if (!en) errors.push('немає англійського слова');
    else if (!/^[A-Za-z][A-Za-z\s'’.-]*$/.test(en)) errors.push('слово містить недопустимі символи');
    if (en.length > 60) errors.push('задовге слово');
    if (level && !/^(A1|A2|B1|B2|C1|C2)$/.test(level)) errors.push(`невідомий рівень «${level}»`);
    const ipa = get('ipa');
    const draft: WordDraft = {
      en, pos: pos ?? (en.includes(' ') ? 'phrase' : 'other'),
      ipa: ipa && !ipa.startsWith('/') && !ipa.startsWith('[') ? `/${ipa}/` : ipa,
      senses: [{ ua: get('ua'), example: get('example'), exampleUa: get('exampleUa') }],
      level: (/^(A1|A2|B1|B2|C1|C2)$/.test(level) ? level : undefined) as WordDraft['level'],
      category: get('category') || undefined,
      synonyms: get('synonyms').split(/[,;]/).map((s) => s.trim()).filter(Boolean),
      notes: get('notes') || undefined,
    };
    draft.forms = guessForms(en, draft.pos);
    const key = en.toLowerCase();
    const row: ImportRow = { index, draft, errors, duplicateOf: existing.get(key), inFileDuplicate: seen.has(key) };
    if (key) seen.add(key);
    return row;
  });
}

export async function commitImport(rows: ImportRow[], opts: { duplicates: 'skip' | 'update'; deckId?: string }): Promise<{ added: number; updated: number; skipped: number }> {
  let added = 0, updated = 0, skipped = 0;
  await db.transaction('rw', db.words, async () => {
    for (const r of rows) {
      if (r.errors.length || r.inFileDuplicate) { skipped++; continue; }
      if (r.duplicateOf) {
        if (opts.duplicates === 'skip') { skipped++; continue; }
        const cur = await db.words.get(r.duplicateOf);
        if (!cur) continue;
        const s = r.draft.senses[0];
        const hasSense = cur.senses.some((x) => x.ua.toLowerCase() === s.ua.toLowerCase());
        await db.words.update(cur.id, {
          ipa: cur.ipa || r.draft.ipa || '',
          senses: hasSense || !s.ua ? cur.senses : [...cur.senses, s],
          deckIds: opts.deckId && !cur.deckIds.includes(opts.deckId) ? [...cur.deckIds, opts.deckId] : cur.deckIds,
          inStudy: 1, updatedAt: Date.now(),
        });
        updated++;
        continue;
      }
      const w = createWord({ ...r.draft, deckIds: opts.deckId ? [opts.deckId] : [] }, 'import');
      await db.words.add(w);
      added++;
    }
  });
  return { added, updated, skipped };
}

function csvCell(v: string) {
  return /[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function wordsToCsv(words: Word[]): string {
  const head = ['English', 'Ukrainian', 'Transcription', 'Part of speech', 'Example', 'Example translation', 'Level', 'Category', 'Synonyms', 'Notes', 'Reviews', 'Correct', 'Wrong', 'Stability (days)', 'Next review'];
  const lines = [head.join(';')];
  for (const w of words) {
    lines.push([
      w.en, w.senses.map((s) => s.ua).join(' | '), w.ipa, w.pos, w.senses[0]?.example ?? '', w.senses[0]?.exampleUa ?? '',
      w.level ?? '', w.category ?? '', w.synonyms.join(', '), w.notes ?? '',
      String(w.stats.reviews), String(w.stats.correct), String(w.stats.wrong),
      w.fsrs.state ? w.fsrs.stability.toFixed(1) : '', w.fsrs.state ? new Date(w.fsrs.due).toISOString().slice(0, 10) : '',
    ].map(csvCell).join(';'));
  }
  return '﻿' + lines.join('\n');
}

export function wordsToTxt(words: Word[]): string {
  return words.map((w) => `${w.en} - ${w.senses.map((s) => s.ua).join('; ')}`).join('\n');
}

export function wordsToJson(words: Word[], reviews: ReviewLog[] = []): string {
  return JSON.stringify({ format: 'slovo-words', version: 1, exportedAt: new Date().toISOString(), words, reviews }, null, 2);
}

/** Збереження файлу. В «пісочниці» (artifact) завантаження можуть бути заблоковані — тоді повертаємо false. */
export function downloadText(name: string, text: string, mime = 'text/plain'): boolean {
  try {
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch { return false; }
}
