import { emptyFsrs } from '../algorithms/scheduler';
import { emptySm2 } from '../algorithms/sm2';
import type { CEFR, PartOfSpeech, Sense, Word } from '../types';
import { uid } from '../utils/id';
import { RAW_LIBRARY } from '../data/library';

export interface WordDraft {
  en: string;
  pos: PartOfSpeech;
  ipa?: string;
  ipaUs?: string;
  senses: Sense[];
  synonyms?: string[];
  antonyms?: string[];
  collocations?: string[];
  forms?: string[];
  level?: CEFR;
  category?: string;
  notes?: string;
  image?: string;
  audioUs?: string;
  audioUk?: string;
  deckIds?: string[];
}

export function createWord(d: WordDraft, source: Word['source'], now = Date.now()): Word {
  return {
    id: source === 'library' ? 'lib-' + d.en.toLowerCase().replace(/\s+/g, '-') : uid('w-'),
    en: d.en.trim(),
    pos: d.pos,
    ipa: d.ipa?.trim() ?? '',
    ipaUs: d.ipaUs,
    senses: d.senses.map((s) => ({ ...s, ua: s.ua.trim(), example: s.example.trim(), exampleUa: s.exampleUa.trim() })),
    synonyms: d.synonyms ?? [],
    antonyms: d.antonyms ?? [],
    collocations: d.collocations ?? [],
    forms: d.forms ?? [],
    level: d.level,
    category: d.category,
    notes: d.notes,
    image: d.image,
    audioUs: d.audioUs,
    audioUk: d.audioUk,
    createdAt: now,
    updatedAt: now,
    favorite: 0,
    known: 0,
    inStudy: source === 'library' ? 0 : 1,
    deckIds: d.deckIds ?? [],
    source,
    fsrs: emptyFsrs(now),
    sm2: emptySm2(now),
    stats: { reviews: 0, correct: 0, wrong: 0, activeCorrect: 0 },
  };
}

const list = (s?: string) => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean);

/** Розбір вбудованої бібліотеки (формат описано в data/library.ts). */
export function parseLibrary(raw = RAW_LIBRARY): WordDraft[] {
  const out: WordDraft[] = [];
  for (const line of raw.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    if (t.startsWith('+')) {
      const [ua, example, exampleUa, pos] = t.slice(1).split('|').map((x) => x.trim());
      const prev = out[out.length - 1];
      if (prev) prev.senses.push({ ua, example, exampleUa, pos: (pos || undefined) as PartOfSpeech | undefined });
      continue;
    }
    const [en, pos, level, category, ipa, ua, example, exampleUa, syn, ant, forms, coll] = t.split('|').map((x) => x.trim());
    out.push({
      en, pos: pos as PartOfSpeech, level: level as CEFR, category, ipa,
      senses: [{ ua, example, exampleUa }],
      synonyms: list(syn), antonyms: list(ant), forms: list(forms), collocations: list(coll),
    });
  }
  return out;
}
