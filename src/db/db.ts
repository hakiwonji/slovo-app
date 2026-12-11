// IndexedDB через Dexie. Дані живуть локально і переживають перезавантаження браузера.
// Схема версіонується: майбутні зміни додаються як db.version(N) з міграцією.
import Dexie, { type Table } from 'dexie';
import type { Deck, ReviewLog, Settings, Word } from '../types';

export interface AudioEntry { key: string; blob: Blob; createdAt: number; }
export interface MetaEntry { key: string; value: unknown; }

export class VocabDB extends Dexie {
  words!: Table<Word, string>;
  reviews!: Table<ReviewLog, number>;
  decks!: Table<Deck, string>;
  settings!: Table<Settings, string>;
  audio!: Table<AudioEntry, string>;
  meta!: Table<MetaEntry, string>;

  constructor(name = 'slovo-vocab') {
    super(name);
    this.version(1).stores({
      words: 'id, en, level, category, *deckIds, favorite, known, inStudy, createdAt, source, fsrs.due, fsrs.state',
      reviews: '++id, wordId, ts, day, [wordId+ts]',
      decks: 'id, name, createdAt',
      settings: 'id',
      audio: 'key',
      meta: 'key',
    });
  }
}

export const db = new VocabDB();

/** Просимо браузер не очищати сховище автоматично. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch { /* ignore */ }
  return false;
}
