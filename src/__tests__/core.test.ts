import { describe, it, expect, beforeEach } from 'vitest';
import { parseLibrary, createWord } from '../services/wordFactory';
import { schedule } from '../algorithms/scheduler';
import { checkAnswer, gradeOptions } from '../algorithms/grading';
import { makeBlank, makeChoices, acceptedEnglish } from '../services/exercises';
import { DEFAULT_SETTINGS, type Word } from '../types';
import { db } from '../db/db';
import { seedLibrary, addWord, deleteWord, createDeck, addToDeck, moveToDeck } from '../services/vocabulary';
import { planQueue } from '../services/session';
import { recordAnswer } from '../services/review';
import { wordStatus } from '../algorithms/status';

const S = DEFAULT_SETTINGS;
const lib = parseLibrary();

describe('бібліотека', () => {
  it('парситься без порожніх полів', () => {
    expect(lib.length).toBeGreaterThan(150);
    for (const d of lib) {
      expect(d.en, JSON.stringify(d)).toBeTruthy();
      expect(d.ipa).toMatch(/^\/.+\/$/);
      expect(['A1','A2','B1','B2','C1','C2']).toContain(d.level);
      for (const s of d.senses) { expect(s.ua).toBeTruthy(); expect(s.example).toBeTruthy(); expect(s.exampleUa).toBeTruthy(); }
    }
    const names = lib.map((d) => d.en.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });
  it('кожне слово має пропуск у реченні (fill-in-the-blank)', () => {
    const missing = lib.filter((d) => !makeBlank(createWord(d, 'library'), 0)).map((d) => d.en);
    expect(missing).toEqual([]);
  });
});

describe('FSRS', () => {
  it('Good збільшує інтервали, Again їх скидає', () => {
    let w: Pick<Word, 'fsrs' | 'sm2'> = createWord(lib[0], 'user', Date.parse('2026-01-01'));
    let t = Date.parse('2026-01-01');
    const intervals: number[] = [];
    for (let i = 0; i < 6; i++) {
      const r = schedule(w, 3, S, t);
      w = { fsrs: r.fsrs, sm2: r.sm2 };
      intervals.push(r.intervalDays);
      t = r.due;
    }
    for (let i = 3; i < intervals.length; i++) expect(intervals[i]).toBeGreaterThan(intervals[i - 1]);
    const lapse = schedule(w, 1, S, t);
    expect(lapse.intervalDays).toBeLessThan(1);
    expect(lapse.fsrs.lapses).toBe(1);
    expect(lapse.fsrs.stability).toBeLessThan(w.fsrs.stability);
  });
  it('SM-2 теж планує', () => {
    const w = createWord(lib[0], 'user');
    const r = schedule(w, 3, { ...S, algorithm: 'sm2' });
    expect(r.sm2.reps).toBe(1);
  });
});

describe('оцінювання', () => {
  it('помилка завжди = Again', () => {
    expect(gradeOptions('recall', { correct: false, ms: 1000 })).toMatchObject({ allowed: [1], locked: true });
  });
  it('одруківка = Hard', () => {
    const c = checkAnswer('enviroment', ['environment'], true);
    expect(c).toMatchObject({ correct: true, typo: true });
    expect(gradeOptions('recall', { correct: true, typo: true, ms: 1000 }).allowed).toEqual([2]);
  });
  it('без допуску — одруківка неправильна; короткі слова суворі', () => {
    expect(checkAnswer('enviroment', ['environment'], false).correct).toBe(false);
    expect(checkAnswer('bag', ['bug'], true).correct).toBe(false);
  });
  it('to/артиклі ігноруються', () => {
    expect(checkAnswer('to borrow', ['borrow'], false).correct).toBe(true);
  });
  it('вибір не дає Easy', () => {
    expect(gradeOptions('choice', { correct: true, ms: 1000 }).allowed).not.toContain(4);
  });
});

describe('вправи', () => {
  const words = lib.map((d) => createWord(d, 'library'));
  it('пропуск для stay', () => {
    const stay = words.find((w) => w.en === 'stay')!;
    expect(makeBlank(stay, 0)?.answer).toBe('stay');
  });
  it('пропуск знаходить форму минулого часу', () => {
    const fig = words.find((w) => w.en === 'figure out')!;
    expect(makeBlank(fig, 0)?.answer).toBe('figured out');
  });
  it('варіанти вибору містять рівно одну правильну', () => {
    const w = words[10];
    const opts = makeChoices(w, 0, words)!;
    expect(opts.length).toBe(4);
    expect(opts.filter((o) => o.correct).length).toBe(1);
  });
  it('альтернативні переклади приймаються', () => {
    const borrow = words.find((w) => w.en === 'borrow')!;
    const acc = acceptedEnglish(borrow, 0, words);
    expect(acc).toContain('borrow');
    expect(acc).not.toContain('house');
  });
});

describe('база даних і сесії', () => {
  beforeEach(async () => { await db.delete(); await db.open(); });

  it('seed + CRUD + словники зі спільною історією', async () => {
    const added = await seedLibrary();
    expect(added).toBe(lib.length);
    expect(await seedLibrary()).toBe(0);
    const w = await addWord({ en: 'abandon', pos: 'verb', ipa: '/əˈbændən/', senses: [{ ua: 'покидати', example: 'He had to abandon the project.', exampleUa: 'Йому довелося покинути проєкт.' }] });
    const d1 = await createDeck('A'); const d2 = await createDeck('B');
    await addToDeck([w.id], d1.id);
    await recordAnswer(w, 'recall', { correct: true, ms: 2000 }, 3, S);
    await moveToDeck([w.id], d1.id, d2.id);
    const after = (await db.words.get(w.id))!;
    expect(after.deckIds).toEqual([d2.id]);
    expect(after.stats.reviews).toBe(1);
    expect(after.stats.activeCorrect).toBe(1);
    expect(await db.reviews.where('wordId').equals(w.id).count()).toBe(1);
    await deleteWord(w.id);
    expect(await db.words.get(w.id)).toBeUndefined();
    expect(await db.reviews.where('wordId').equals(w.id).count()).toBe(0);
  });

  it('нові слова не витісняють повторення', async () => {
    await seedLibrary();
    const all = await db.words.toArray();
    // 25 слів «на повторення» (термін минув) + решта нові в навчанні
    const past = Date.now() - 5 * 86400000;
    for (const [i, w] of all.entries()) {
      if (i < 25) {
        const r = schedule(w, 3, S, past - 10 * 86400000);
        const r2 = schedule({ fsrs: r.fsrs, sm2: r.sm2 }, 3, S, r.due);
        await db.words.update(w.id, { inStudy: 1, fsrs: { ...r2.fsrs, due: past }, sm2: r2.sm2, stats: { reviews: 2, correct: 2, wrong: 0, activeCorrect: 0 } });
      } else await db.words.update(w.id, { inStudy: 1 });
    }
    const plan = await planQueue({ type: 'all' }, { ...S, sessionSize: 20 });
    expect(plan.words.length).toBe(20);
    expect(plan.counts.fresh).toBe(0);
    const plan2 = await planQueue({ type: 'all' }, { ...S, sessionSize: 40, newPerDay: 5 });
    expect(plan2.counts.fresh).toBe(5);
  });

  it('статус «засвоєне» не дається за самі перегляди', async () => {
    await seedLibrary();
    let w = (await db.words.toArray())[0];
    let t = Date.now() - 400 * 86400000;
    for (let i = 0; i < 8; i++) {
      const r = schedule(w, 4, S, t);
      w = { ...w, fsrs: r.fsrs, sm2: r.sm2, stats: { ...w.stats, reviews: w.stats.reviews + 1, correct: w.stats.correct + 1 } };
      t = r.due;
    }
    w.fsrs.due = Date.now() + 100 * 86400000;
    expect(w.fsrs.stability).toBeGreaterThan(21);
    expect(wordStatus(w, 'fsrs')).toBe('learning');
    w.stats.activeCorrect = 2;
    expect(wordStatus(w, 'fsrs')).toBe('learned');
  });
});

import { parseCsv, guessMapping, buildImportRows, commitImport, makeBackup, restoreBackup, parseTxt } from '../services/importExport';
describe('імпорт/експорт', () => {
  beforeEach(async () => { await db.delete(); await db.open(); });
  it('CSV з прикладу ТЗ + дублікати + резервна копія', async () => {
    await seedLibrary();
    const csv = 'English;Ukrainian;Transcription;Example\nabandon;покидати;/əˈbændən/;"He had to abandon the project; sadly."\nborrow;позичати;;\nabandon;x;;\n;порожньо;;\n';
    const rows = parseCsv(csv);
    expect(rows[1][3]).toBe('He had to abandon the project; sadly.');
    const { mapping, hasHeader } = guessMapping(rows[0]);
    expect(hasHeader).toBe(true);
    expect(mapping.slice(0, 4)).toEqual(['en', 'ua', 'ipa', 'example']);
    const ir = await buildImportRows(rows.slice(1), mapping);
    expect(ir[1].duplicateOf).toBe('lib-borrow');
    expect(ir[2].inFileDuplicate).toBe(true);
    expect(ir[3].errors.length).toBeGreaterThan(0);
    const res = await commitImport(ir, { duplicates: 'skip' });
    expect(res).toEqual({ added: 1, updated: 0, skipped: 3 });
    const w = (await db.words.where('en').equals('abandon').first())!;
    await recordAnswer(w, 'recall', { correct: true, ms: 1000 }, 3, S);
    const backup = JSON.parse(JSON.stringify(await makeBackup()));
    await db.delete(); await db.open();
    await restoreBackup(backup, 'replace');
    const back = (await db.words.get(w.id))!;
    expect(back.stats.reviews).toBe(1);
    expect(await db.reviews.count()).toBe(1);
  });
  it('TXT', () => {
    expect(parseTxt('apple - яблуко\nrun\n# коментар\ncat\tкіт')).toEqual([['apple', 'яблуко'], ['run'], ['cat', 'кіт']]);
  });
});
