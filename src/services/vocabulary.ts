// Керування словами та словниками (CRUD, бібліотека, обране, «уже знаю»).
import { db } from '../db/db';
import { LIBRARY_VERSION } from '../data/library';
import type { Deck, Word } from '../types';
import { uid } from '../utils/id';
import { createWord, parseLibrary, type WordDraft } from './wordFactory';
import { emptyFsrs } from '../algorithms/scheduler';
import { emptySm2 } from '../algorithms/sm2';

/** Додає бібліотечні слова, яких ще немає (не чіпає прогрес наявних). */
export async function seedLibrary(): Promise<number> {
  const meta = await db.meta.get('libraryVersion');
  if (meta?.value === LIBRARY_VERSION) return 0;
  const drafts = parseLibrary();
  const now = Date.now();
  let added = 0;
  await db.transaction('rw', db.words, db.meta, async () => {
    for (const [i, d] of drafts.entries()) {
      const w = createWord(d, 'library', now - (drafts.length - i));
      const exists = await db.words.get(w.id);
      if (!exists) { await db.words.add(w); added++; }
    }
    await db.meta.put({ key: 'libraryVersion', value: LIBRARY_VERSION });
  });
  return added;
}

export async function findDuplicate(en: string, excludeId?: string): Promise<Word | undefined> {
  const key = en.trim().toLowerCase();
  const all = await db.words.where('en').equalsIgnoreCase(key).toArray();
  return all.find((w) => w.id !== excludeId);
}

export async function addWord(d: WordDraft): Promise<Word> {
  const w = createWord(d, 'user');
  await db.words.add(w);
  return w;
}

export async function updateWord(id: string, patch: Partial<Word>): Promise<void> {
  await db.words.update(id, { ...patch, updatedAt: Date.now() });
}

/** Видалення слова разом з історією повторень. */
export async function deleteWord(id: string): Promise<void> {
  await db.transaction('rw', db.words, db.reviews, async () => {
    await db.reviews.where('wordId').equals(id).delete();
    await db.words.delete(id);
  });
}

export async function toggleFavorite(w: Word) {
  await db.words.update(w.id, { favorite: w.favorite ? 0 : 1 });
}

export async function setKnown(w: Word, known: boolean) {
  await db.words.update(w.id, { known: known ? 1 : 0, inStudy: known ? w.inStudy : 1 });
}

export async function setInStudy(ids: string[], inStudy: boolean) {
  await db.words.where('id').anyOf(ids).modify({ inStudy: inStudy ? 1 : 0 });
}

/** Скидає прогрес слова (історія залишається у журналі, якщо keepHistory). */
export async function resetProgress(id: string, keepHistory = true) {
  const now = Date.now();
  await db.transaction('rw', db.words, db.reviews, async () => {
    await db.words.update(id, {
      fsrs: emptyFsrs(now), sm2: emptySm2(now),
      stats: { reviews: 0, correct: 0, wrong: 0, activeCorrect: 0 },
    });
    if (!keepHistory) await db.reviews.where('wordId').equals(id).delete();
  });
}

// ---------- словники ----------

export const DECK_COLORS = ['#2f5d50', '#b5543c', '#3d5a99', '#8a5a9e', '#b08a2e', '#4f7d3a', '#a0436b', '#4a7f8c'];

export async function createDeck(name: string, description = ''): Promise<Deck> {
  const count = await db.decks.count();
  const deck: Deck = { id: uid('d-'), name: name.trim(), description, color: DECK_COLORS[count % DECK_COLORS.length], createdAt: Date.now() };
  await db.decks.add(deck);
  return deck;
}

export async function renameDeck(id: string, name: string, description?: string) {
  await db.decks.update(id, { name: name.trim(), ...(description !== undefined ? { description } : {}) });
}

/** Видаляє словник; слова залишаються в бібліотеці. */
export async function deleteDeck(id: string) {
  await db.transaction('rw', db.decks, db.words, async () => {
    await db.words.where('deckIds').equals(id).modify((w) => { w.deckIds = w.deckIds.filter((d) => d !== id); });
    await db.decks.delete(id);
  });
}

export async function addToDeck(wordIds: string[], deckId: string) {
  await db.words.where('id').anyOf(wordIds).modify((w) => {
    if (!w.deckIds.includes(deckId)) w.deckIds.push(deckId);
    w.inStudy = 1;
  });
}

export async function removeFromDeck(wordIds: string[], deckId: string) {
  await db.words.where('id').anyOf(wordIds).modify((w) => { w.deckIds = w.deckIds.filter((d) => d !== deckId); });
}

/** Переміщення між словниками: історія повторень спільна, бо належить слову, а не словнику. */
export async function moveToDeck(wordIds: string[], fromId: string, toId: string) {
  await db.words.where('id').anyOf(wordIds).modify((w) => {
    w.deckIds = w.deckIds.filter((d) => d !== fromId);
    if (!w.deckIds.includes(toId)) w.deckIds.push(toId);
  });
}
