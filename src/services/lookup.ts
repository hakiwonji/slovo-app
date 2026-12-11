// Автоматичне доповнення слова. Модуль ізольований: джерела можна замінити або додати
// власний бекенд (напр. з платним API-ключем на сервері) без змін у UI.
//
// Джерела (усі без ключів):
//  - локальна бібліотека застосунку (працює офлайн);
//  - dictionaryapi.dev — визначення, IPA, частини мови, приклади, синоніми, записи вимови;
//  - MyMemory (api.mymemory.translated.net) — машинний переклад EN→UK, ліміт ~5000 символів/день;
//  - Wikipedia REST — ілюстрація для конкретних іменників.
// Машинний переклад позначається як «перевірте», бо він часто неточний для окремих слів.
import type { PartOfSpeech, Sense } from '../types';
import { parseLibrary, type WordDraft } from './wordFactory';
import { guessForms } from './wordForms';

export interface LookupResult {
  draft: WordDraft;
  sources: string[];
  warnings: string[];
  fromLibrary: boolean;
}

const POS_MAP: Record<string, PartOfSpeech> = {
  noun: 'noun', verb: 'verb', adjective: 'adjective', adverb: 'adverb', preposition: 'preposition',
  conjunction: 'conjunction', pronoun: 'pronoun', interjection: 'interjection',
};

async function getJson<T>(url: string, ms = 8000): Promise<T | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch { return null; } finally { clearTimeout(t); }
}

export async function translateEnUk(text: string): Promise<string | null> {
  const data = await getJson<{ responseData?: { translatedText?: string }; responseStatus?: number }>(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|uk`,
  );
  const t = data?.responseData?.translatedText;
  if (!t || data?.responseStatus !== 200 || /MYMEMORY WARNING|QUERY LENGTH/i.test(t)) return null;
  return t;
}

interface DictEntry {
  word: string;
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings: { partOfSpeech: string; definitions: { definition: string; example?: string; synonyms?: string[]; antonyms?: string[] }[]; synonyms?: string[]; antonyms?: string[] }[];
}

async function imageFor(word: string): Promise<string | undefined> {
  const d = await getJson<{ thumbnail?: { source: string }; type?: string }>(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(word)}`, 5000,
  );
  if (d?.type === 'disambiguation') return;
  return d?.thumbnail?.source;
}

let libCache: WordDraft[] | null = null;
export function libraryLookup(en: string): WordDraft | undefined {
  libCache ??= parseLibrary();
  const k = en.trim().toLowerCase();
  return libCache.find((d) => d.en.toLowerCase() === k);
}

export async function lookupWord(en: string, opts: { translate?: boolean; image?: boolean } = {}): Promise<LookupResult> {
  const word = en.trim();
  const sources: string[] = [];
  const warnings: string[] = [];
  const local = libraryLookup(word);
  const draft: WordDraft = local
    ? structuredClone(local)
    : { en: word, pos: 'other', senses: [], synonyms: [], antonyms: [], forms: [], collocations: [] };
  if (local) sources.push('бібліотека застосунку');

  const dict = await getJson<DictEntry[]>(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`);
  if (dict?.length) {
    sources.push('dictionaryapi.dev');
    const e = dict[0];
    const phon = e.phonetics ?? [];
    const ipa = e.phonetic ?? phon.find((p) => p.text)?.text;
    if (!draft.ipa && ipa) draft.ipa = ipa.startsWith('/') ? ipa : `/${ipa}/`;
    const us = phon.find((p) => p.audio?.includes('-us'))?.audio;
    const uk = phon.find((p) => p.audio?.includes('-uk'))?.audio;
    const any = phon.find((p) => p.audio)?.audio;
    draft.audioUs = us || (!uk ? any : undefined) || undefined;
    draft.audioUk = uk || undefined;
    if (draft.pos === 'other') draft.pos = POS_MAP[e.meanings[0]?.partOfSpeech] ?? 'other';
    const syn = new Set(draft.synonyms), ant = new Set(draft.antonyms);
    for (const m of dict.flatMap((d) => d.meanings)) {
      (m.synonyms ?? []).slice(0, 4).forEach((s) => syn.add(s));
      (m.antonyms ?? []).slice(0, 3).forEach((s) => ant.add(s));
    }
    draft.synonyms = [...syn].slice(0, 6);
    draft.antonyms = [...ant].slice(0, 4);

    if (!local) {
      // Окреме значення для кожної частини мови (до 2 визначень на частину мови, максимум 4).
      const candidates: { pos: PartOfSpeech; def: string; example: string }[] = [];
      for (const m of dict.flatMap((d) => d.meanings)) {
        const pos = POS_MAP[m.partOfSpeech] ?? 'other';
        m.definitions.slice(0, 2).forEach((d) => candidates.push({ pos, def: d.definition, example: d.example ?? '' }));
      }
      const picked = candidates.filter((c) => c.example).concat(candidates.filter((c) => !c.example)).slice(0, 4);
      draft.senses = picked.map((c) => ({ ua: '', pos: c.pos, definition: c.def, example: c.example, exampleUa: '' }));
    } else {
      // Для бібліотечного слова додаємо англійські визначення до наявних значень.
      const defs = dict.flatMap((d) => d.meanings).flatMap((m) => m.definitions);
      draft.senses.forEach((s, i) => { if (!s.definition && defs[i]) s.definition = defs[i].definition; });
    }
  } else if (!local) {
    warnings.push('Словник dictionaryapi.dev не знайшов слово або недоступний (офлайн?). Заповніть поля вручну.');
  }

  if (!draft.forms?.length) draft.forms = guessForms(draft.en, draft.pos);

  if (opts.translate !== false && !local) {
    const wordUa = await translateEnUk(draft.en);
    if (wordUa) {
      sources.push('MyMemory (машинний переклад)');
      warnings.push('Переклад машинний — обов\'язково перевірте, особливо для слів з кількома значеннями.');
      if (!draft.senses.length) draft.senses.push({ ua: wordUa, example: '', exampleUa: '' });
      else draft.senses[0].ua = draft.senses[0].ua || wordUa.toLowerCase();
      for (const s of draft.senses) {
        if (s.example && !s.exampleUa) s.exampleUa = (await translateEnUk(s.example)) ?? '';
      }
    } else {
      warnings.push('Автоматичний переклад недоступний — введіть переклад вручну.');
    }
  }
  if (!draft.senses.length) draft.senses.push({ ua: '', example: '', exampleUa: '' } as Sense);

  if (opts.image !== false && !draft.image && (draft.pos === 'noun' || draft.pos === 'other')) {
    const img = await imageFor(draft.en);
    if (img) { draft.image = img; sources.push('Wikipedia (зображення)'); }
  }
  return { draft, sources, warnings, fromLibrary: !!local };
}
