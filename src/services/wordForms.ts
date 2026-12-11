// Евристичні форми слова (пропонуються як чернетка — користувач перевіряє перед збереженням).
import type { PartOfSpeech } from '../types';

const IRREGULAR: Record<string, [string, string]> = {
  be: ['was/were', 'been'], begin: ['began', 'begun'], break: ['broke', 'broken'], bring: ['brought', 'brought'],
  build: ['built', 'built'], buy: ['bought', 'bought'], catch: ['caught', 'caught'], choose: ['chose', 'chosen'],
  come: ['came', 'come'], cost: ['cost', 'cost'], cut: ['cut', 'cut'], do: ['did', 'done'], draw: ['drew', 'drawn'],
  drink: ['drank', 'drunk'], drive: ['drove', 'driven'], eat: ['ate', 'eaten'], fall: ['fell', 'fallen'],
  feel: ['felt', 'felt'], fight: ['fought', 'fought'], find: ['found', 'found'], fly: ['flew', 'flown'],
  forget: ['forgot', 'forgotten'], forgive: ['forgave', 'forgiven'], get: ['got', 'got/gotten'], give: ['gave', 'given'],
  go: ['went', 'gone'], grow: ['grew', 'grown'], have: ['had', 'had'], hear: ['heard', 'heard'], hide: ['hid', 'hidden'],
  hold: ['held', 'held'], keep: ['kept', 'kept'], know: ['knew', 'known'], lead: ['led', 'led'], learn: ['learnt/learned', 'learnt/learned'],
  leave: ['left', 'left'], lend: ['lent', 'lent'], let: ['let', 'let'], lose: ['lost', 'lost'], make: ['made', 'made'],
  mean: ['meant', 'meant'], meet: ['met', 'met'], pay: ['paid', 'paid'], put: ['put', 'put'], read: ['read', 'read'],
  ride: ['rode', 'ridden'], ring: ['rang', 'rung'], rise: ['rose', 'risen'], run: ['ran', 'run'], say: ['said', 'said'],
  see: ['saw', 'seen'], sell: ['sold', 'sold'], send: ['sent', 'sent'], set: ['set', 'set'], shake: ['shook', 'shaken'],
  shine: ['shone', 'shone'], shoot: ['shot', 'shot'], show: ['showed', 'shown'], shut: ['shut', 'shut'], sing: ['sang', 'sung'],
  sit: ['sat', 'sat'], sleep: ['slept', 'slept'], speak: ['spoke', 'spoken'], spend: ['spent', 'spent'], stand: ['stood', 'stood'],
  steal: ['stole', 'stolen'], swim: ['swam', 'swum'], take: ['took', 'taken'], teach: ['taught', 'taught'], tear: ['tore', 'torn'],
  tell: ['told', 'told'], think: ['thought', 'thought'], throw: ['threw', 'thrown'], understand: ['understood', 'understood'],
  wake: ['woke', 'woken'], wear: ['wore', 'worn'], win: ['won', 'won'], write: ['wrote', 'written'], cast: ['cast', 'cast'],
  spawn: ['spawned', 'spawned'],
};

const V = /[aeiou]/;

function third(v: string) {
  if (/(s|x|z|ch|sh|o)$/.test(v)) return v + 'es';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
  return v + 's';
}
function ing(v: string) {
  if (/ie$/.test(v)) return v.slice(0, -2) + 'ying';
  if (/[^e]e$/.test(v)) return v.slice(0, -1) + 'ing';
  if (/^[^aeiou]*[aeiou][bdgmnprt]$/.test(v)) return v + v.at(-1) + 'ing';
  return v + 'ing';
}
function past(v: string) {
  if (/e$/.test(v)) return v + 'd';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied';
  if (/^[^aeiou]*[aeiou][bdgmnprt]$/.test(v)) return v + v.at(-1) + 'ed';
  return v + 'ed';
}

export function guessForms(word: string, pos: PartOfSpeech): string[] {
  const w = word.toLowerCase().trim();
  if (pos === 'verb' || pos === 'phrasal verb') {
    const [head, ...restArr] = w.split(' ');
    const rest = restArr.length ? ' ' + restArr.join(' ') : '';
    const irr = IRREGULAR[head];
    const p = irr ? irr[0] : past(head);
    const pp = irr ? irr[1] : past(head);
    return [...new Set([third(head) + rest, p + rest, pp + rest, ing(head) + rest])];
  }
  if (pos === 'noun' && !w.includes(' ')) {
    if (/(s|x|z|ch|sh)$/.test(w)) return [w + 'es'];
    if (/[^aeiou]y$/.test(w)) return [w.slice(0, -1) + 'ies'];
    return [w + 's'];
  }
  if (pos === 'adjective' && !w.includes(' ') && w.length <= 6 && V.test(w)) {
    if (/[^aeiou]y$/.test(w)) return [w.slice(0, -1) + 'ier', w.slice(0, -1) + 'iest'];
    return [];
  }
  return [];
}
