// Побудова конкретних вправ: вибір режиму, дистрактори, пропуски в реченнях, прийнятні відповіді.
import type { Direction, ExerciseMode, Settings, Word } from '../types';
import { normalize, splitTranslations } from '../algorithms/grading';
import { shuffle } from '../utils/id';

export interface Exercise {
  key: string;
  word: Word;
  senseIndex: number;
  mode: ExerciseMode;
  options?: { text: string; correct: boolean }[];
  blank?: { before: string; after: string; answer: string };
  accepted?: string[];
  reverse?: boolean; // флешкартка з українського боку
}

const VOWELS = /[aeiou]/;

/** Ймовірні словоформи для пошуку слова в реченні. */
export function inflections(w: Pick<Word, 'en' | 'forms'>): string[] {
  const base = w.en.toLowerCase();
  const set = new Set<string>([base, ...w.forms.map((f) => f.toLowerCase())]);
  const parts = base.split(' ');
  const head = parts[0];
  const rest = parts.slice(1).join(' ');
  const heads = new Set<string>([head]);
  heads.add(head + 's'); heads.add(head + 'es'); heads.add(head + 'ed'); heads.add(head + 'd');
  heads.add(head + 'ing'); heads.add(head + 'er'); heads.add(head + 'est');
  if (head.endsWith('e')) heads.add(head.slice(0, -1) + 'ing');
  if (head.endsWith('y') && !VOWELS.test(head.at(-2) ?? '')) { heads.add(head.slice(0, -1) + 'ies'); heads.add(head.slice(0, -1) + 'ied'); }
  const last = head.at(-1) ?? '';
  if (/[bdgmnprt]/.test(last) && VOWELS.test(head.at(-2) ?? '') && !VOWELS.test(head.at(-3) ?? 'a')) {
    heads.add(head + last + 'ed'); heads.add(head + last + 'ing');
  }
  for (const h of heads) set.add(rest ? `${h} ${rest}` : h);
  return [...set].sort((a, b) => b.length - a.length);
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function makeBlank(w: Word, senseIndex = 0): Exercise['blank'] | undefined {
  const sentence = w.senses[senseIndex]?.example;
  if (!sentence) return;
  for (const form of inflections(w)) {
    const re = new RegExp(`(^|[^A-Za-z'-])(${esc(form).replace(/ /g, '\\s+')})(?=$|[^A-Za-z'-])`, 'i');
    const m = re.exec(sentence);
    if (m) {
      const start = m.index + m[1].length;
      return { before: sentence.slice(0, start), answer: m[2], after: sentence.slice(start + m[2].length) };
    }
  }
}

/** Слова, чиї переклади збігаються з перекладом цього значення, — справжні альтернативи. */
export function acceptedEnglish(w: Word, senseIndex: number, all: Word[]): string[] {
  const own = new Set(splitTranslations(w.senses[senseIndex]?.ua ?? '').map(normalize));
  const alts = all.filter((o) => o.id !== w.id && o.senses.some((s) => splitTranslations(s.ua).some((t) => own.has(normalize(t)))));
  return [w.en, ...alts.map((a) => a.en)];
}

export function makeChoices(w: Word, senseIndex: number, all: Word[], count = 4): Exercise['options'] {
  const correct = w.senses[senseIndex].ua;
  const ownTokens = new Set(w.senses.flatMap((s) => splitTranslations(s.ua)).map(normalize));
  const pool = all.filter((o) =>
    o.id !== w.id &&
    o.senses.length > 0 &&
    !o.senses.some((s) => splitTranslations(s.ua).some((t) => ownTokens.has(normalize(t)))),
  );
  // Спершу та сама частина мови й рівень — так дистрактори правдоподібніші.
  const score = (o: Word) => (o.pos === w.pos ? 2 : 0) + (o.level === w.level ? 1 : 0) + Math.random();
  const picked = pool.sort((a, b) => score(b) - score(a)).slice(0, count - 1);
  return shuffle([
    { text: correct, correct: true },
    ...picked.map((o) => ({ text: o.senses[0].ua, correct: false })),
  ]);
}

const DIRECTION_MODES: Record<Direction, ExerciseMode[]> = {
  both: ['flashcard', 'choice', 'recall', 'spelling', 'listening', 'blank'],
  'en-ua': ['flashcard', 'choice', 'listening'],
  'ua-en': ['flashcard', 'recall', 'spelling', 'blank'],
};

export function feasibleModes(w: Word, settings: Settings, all: Word[], audioOk: boolean): ExerciseMode[] {
  const allowed = new Set(DIRECTION_MODES[settings.direction]);
  return settings.enabledModes.filter((m) => {
    if (!allowed.has(m)) return false;
    if (m === 'listening') return audioOk;
    if (m === 'blank') return !!makeBlank(w, 0);
    if (m === 'choice') return all.length >= 4;
    return true;
  });
}

/**
 * Вибір режиму для змішаної практики за етапом засвоєння:
 * нове → знайомство (флешкартка/вибір); нестабільне → впізнавання й аудіо;
 * стабільніше → активне пригадування (введення, пропуски, правопис).
 */
export function pickMode(w: Word, feasible: ExerciseMode[], now = Date.now()): ExerciseMode {
  if (!feasible.length) return 'flashcard';
  const has = (m: ExerciseMode) => feasible.includes(m);
  if (w.fsrs.state === 0) return has('flashcard') ? 'flashcard' : has('choice') ? 'choice' : feasible[0];
  const s = w.fsrs.stability;
  const longNoActive = !w.stats.lastActive || now - w.stats.lastActive > 14 * 86_400_000;
  let weights: Partial<Record<ExerciseMode, number>>;
  if (w.fsrs.state === 1 || w.fsrs.state === 3 || s < 2) {
    weights = { choice: 4, flashcard: 2, listening: 2, recall: 1, blank: 1 };
  } else if (s < 10) {
    weights = { recall: 3, blank: 3, choice: 2, listening: 2, spelling: 1, flashcard: 1 };
  } else {
    weights = { recall: 4, spelling: 2, blank: 3, listening: 2, choice: 0.5, flashcard: 0.5 };
  }
  if (longNoActive && w.fsrs.state === 2) { weights.recall = (weights.recall ?? 0) + 3; weights.blank = (weights.blank ?? 0) + 2; }
  const entries = feasible.map((m) => [m, weights[m] ?? 0.5] as const);
  const total = entries.reduce((a, [, x]) => a + x, 0);
  let r = Math.random() * total;
  for (const [m, x] of entries) { r -= x; if (r <= 0) return m; }
  return entries[0][0];
}

export function buildExercise(w: Word, mode: ExerciseMode, all: Word[], key: string): Exercise {
  // Кілька значень: чергуємо, які саме перевіряти.
  const senseIndex = w.senses.length > 1 ? (w.stats.reviews % w.senses.length) : 0;
  const ex: Exercise = { key, word: w, senseIndex, mode };
  if (mode === 'choice') ex.options = makeChoices(w, senseIndex, all);
  if (mode === 'blank') {
    ex.blank = makeBlank(w, senseIndex) ?? makeBlank(w, 0);
    if (!makeBlank(w, senseIndex)) ex.senseIndex = 0;
    ex.accepted = ex.blank ? [ex.blank.answer] : [w.en];
  }
  if (mode === 'recall') ex.accepted = acceptedEnglish(w, senseIndex, all);
  if (mode === 'spelling' || mode === 'listening') ex.accepted = [w.en];
  if (mode === 'flashcard') ex.reverse = false;
  return ex;
}
