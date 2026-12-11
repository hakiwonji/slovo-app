// Відображення окремих вправ. Кожна вправа повідомляє результат через onDone(outcome, answer).
import { useEffect, useRef, useState } from 'react';
import type { Exercise } from '../services/exercises';
import { checkAnswer, type Outcome } from '../algorithms/grading';
import { playWord } from '../services/audio';
import { POS_UA, type Settings } from '../types';
import { Button, Icon, cx } from './ui';

export interface ExProps {
  ex: Exercise;
  settings: Settings;
  answered: boolean;
  onDone: (o: Outcome, answer?: string) => void;
}

export function SoundButton({ onClick, label = 'Прослухати', big }: { onClick: () => void; label?: string; big?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className={cx('grid place-items-center rounded-full bg-accent-soft text-accent hover:brightness-95 transition shrink-0', big ? 'h-16 w-16' : 'h-9 w-9')}>
      <Icon.sound className={big ? 'h-8 w-8' : 'h-5 w-5'} />
    </button>
  );
}

const useStart = () => useRef(performance.now());

// ---------- Flashcards ----------
export function FlashcardView({ ex, settings, answered, onDone }: ExProps) {
  const w = ex.word;
  const s = w.senses[ex.senseIndex];
  const t0 = useStart();
  useEffect(() => { if (!ex.reverse && settings.autoplay) playWord(w, settings.accent, settings.speechRate); }, [ex.key]);
  useEffect(() => {
    if (answered) return;
    const k = (e: KeyboardEvent) => { if ((e.key === ' ' || e.key === 'Enter') && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); onDone({ correct: null, ms: performance.now() - t0.current }); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [answered, ex.key]);
  return (
    <div className="flex flex-col items-center text-center gap-4 py-4">
      <div className="text-xs font-bold uppercase tracking-widest text-muted">{ex.reverse ? 'Згадайте англійське слово' : 'Згадайте переклад'}</div>
      {ex.reverse ? (
        <div className="font-word text-3xl md:text-4xl leading-tight">{s.ua}</div>
      ) : (
        <div className="flex items-center gap-3">
          <div className="font-word text-4xl md:text-5xl font-semibold tracking-tight">{w.en}</div>
          <SoundButton onClick={() => playWord(w, settings.accent, settings.speechRate)} />
        </div>
      )}
      <div className="text-muted text-sm">{POS_UA[s.pos ?? w.pos]}{!ex.reverse && w.ipa && <span className="ipa ml-2">{w.ipa}</span>}</div>
      {!answered && (
        <Button variant="primary" size="lg" className="mt-4 min-w-48" onClick={() => onDone({ correct: null, ms: performance.now() - t0.current })}>
          Показати відповідь
        </Button>
      )}
      {!answered && <div className="text-xs text-muted">Пробіл — показати відповідь</div>}
    </div>
  );
}

// ---------- English → Ukrainian (вибір) ----------
export function ChoiceView({ ex, settings, answered, onDone }: ExProps) {
  const w = ex.word;
  const t0 = useStart();
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => { setPicked(null); if (settings.autoplay) playWord(w, settings.accent, settings.speechRate); }, [ex.key]);
  const choose = (i: number) => {
    if (answered || picked !== null || !ex.options) return;
    setPicked(i);
    onDone({ correct: ex.options[i].correct, ms: performance.now() - t0.current }, ex.options[i].text);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= (ex.options?.length ?? 0)) choose(n - 1); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  return (
    <div className="flex flex-col gap-5 py-2">
      <div className="flex flex-col items-center text-center gap-2">
        <div className="text-xs font-bold uppercase tracking-widest text-muted">Оберіть переклад</div>
        <div className="flex items-center gap-3">
          <div className="font-word text-4xl font-semibold tracking-tight">{w.en}</div>
          <SoundButton onClick={() => playWord(w, settings.accent, settings.speechRate)} />
        </div>
        <div className="text-muted text-sm">{POS_UA[w.senses[ex.senseIndex].pos ?? w.pos]}{w.ipa && <span className="ipa ml-2">{w.ipa}</span>}</div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {ex.options?.map((o, i) => {
          const state = picked === null && !answered ? '' : o.correct ? 'right' : picked === i ? 'wrong' : 'dim';
          return (
            <button key={i} onClick={() => choose(i)} disabled={answered || picked !== null}
              className={cx('flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left font-semibold transition min-w-0',
                state === '' && 'border-line bg-surface hover:border-accent hover:bg-accent-soft/40',
                state === 'right' && 'border-good bg-good-soft text-good pop',
                state === 'wrong' && 'border-bad bg-bad-soft text-bad shake',
                state === 'dim' && 'border-line bg-surface opacity-50')}>
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-surface-2 text-xs text-muted num">{i + 1}</span>
              <span className="min-w-0 break-words">{o.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Режими з введенням ----------
function TypingBase({ ex, settings, answered, onDone, prompt, strict, children, hintText, replays }: ExProps & {
  prompt: React.ReactNode; strict?: boolean; children?: React.ReactNode; hintText?: string; replays?: () => number;
}) {
  const [val, setVal] = useState('');
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<null | boolean>(null);
  const t0 = useStart();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setVal(''); setHint(false); setResult(null); t0.current = performance.now(); setTimeout(() => inputRef.current?.focus(), 50); }, [ex.key]);

  const submit = (giveUp = false) => {
    if (answered) return;
    const accepted = ex.accepted ?? [ex.word.en];
    const r = giveUp ? { correct: false, typo: false } : checkAnswer(val, accepted, !strict && settings.typoTolerance);
    setResult(r.correct);
    onDone({ correct: r.correct, typo: r.typo, usedHint: hint, ms: performance.now() - t0.current, replays: replays?.() }, giveUp ? '(не знаю)' : val);
  };

  return (
    <div className="flex flex-col gap-5 py-2">
      {prompt}
      {children}
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex flex-col gap-3">
        <input ref={inputRef} id="answer-input" value={val} onChange={(e) => setVal(e.target.value)} disabled={answered}
          autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} lang="en" placeholder="Введіть англійською…"
          className={cx('h-14 w-full rounded-xl border-2 bg-surface px-4 text-center font-word text-2xl outline-none transition min-w-0',
            result === null ? 'border-line focus:border-accent' : result ? 'border-good bg-good-soft text-good' : 'border-bad bg-bad-soft text-bad shake')} />
        {!answered && (
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="submit" variant="primary" disabled={!val.trim()}>Перевірити</Button>
            {hintText && !hint && <Button type="button" variant="ghost" onClick={() => { setHint(true); inputRef.current?.focus(); }}>Підказка</Button>}
            <Button type="button" variant="ghost" onClick={() => submit(true)}>Не знаю</Button>
          </div>
        )}
        {hint && !answered && <div className="text-center text-sm text-muted">Підказка: <span className="font-word font-semibold text-fg">{hintText}</span> (оцінка буде не вище Hard)</div>}
      </form>
    </div>
  );
}

const firstLetters = (en: string) => en.split(' ').map((p) => p[0] + '·'.repeat(Math.max(0, p.length - 1))).join(' ');

export function RecallView(p: ExProps) {
  const s = p.ex.word.senses[p.ex.senseIndex];
  return (
    <TypingBase {...p} hintText={firstLetters(p.ex.word.en)} prompt={
      <div className="flex flex-col items-center text-center gap-2">
        <div className="text-xs font-bold uppercase tracking-widest text-muted">Як це англійською?</div>
        <div className="font-word text-3xl md:text-4xl leading-tight">{s.ua}</div>
        <div className="text-muted text-sm">{POS_UA[s.pos ?? p.ex.word.pos]}</div>
      </div>
    } />
  );
}

export function SpellingView(p: ExProps) {
  const w = p.ex.word;
  const s = w.senses[p.ex.senseIndex];
  return (
    <TypingBase {...p} strict prompt={
      <div className="flex flex-col items-center text-center gap-2">
        <div className="text-xs font-bold uppercase tracking-widest text-muted">Напишіть слово без помилок</div>
        <div className="font-word text-2xl md:text-3xl leading-tight">{s.ua}</div>
        {s.definition && <div className="text-muted italic max-w-md font-word">“{s.definition}”</div>}
        <div className="text-sm text-muted">{POS_UA[s.pos ?? w.pos]}{w.ipa && <span className="ipa ml-2">{w.ipa}</span>}</div>
        <div className="flex flex-wrap justify-center gap-1 mt-1" aria-label={`${w.en.replace(/ /g, '').length} літер`}>
          {w.en.split('').map((c, i) => c === ' ' ? <span key={i} className="w-3" /> : <span key={i} className="h-1.5 w-4 rounded-full bg-line" />)}
        </div>
      </div>
    } />
  );
}

export function ListeningView(p: ExProps) {
  const { ex, settings } = p;
  const count = useRef(0);
  const play = (slow = false) => { count.current++; playWord(ex.word, settings.accent, slow ? 0.6 : settings.speechRate); };
  useEffect(() => { count.current = 0; const t = setTimeout(() => play(), 250); return () => clearTimeout(t); }, [ex.key]);
  return (
    <TypingBase {...p} replays={() => count.current} prompt={
      <div className="flex flex-col items-center text-center gap-3">
        <div className="text-xs font-bold uppercase tracking-widest text-muted">Напишіть почуте слово</div>
        <SoundButton big onClick={() => play()} label="Прослухати ще раз" />
        <button type="button" onClick={() => play(true)} className="text-sm font-semibold text-accent hover:underline">Повільніше</button>
      </div>
    } />
  );
}

export function BlankView(p: ExProps) {
  const { ex } = p;
  const s = ex.word.senses[ex.senseIndex];
  const b = ex.blank!;
  return (
    <TypingBase {...p} hintText={`${firstLetters(b.answer)} — «${s.ua}»`} prompt={
      <div className="flex flex-col items-center text-center gap-3">
        <div className="text-xs font-bold uppercase tracking-widest text-muted">Вставте пропущене слово</div>
        <p className="font-word text-xl md:text-2xl leading-relaxed max-w-xl">
          {b.before}<span className="inline-block min-w-20 border-b-2 border-accent mx-1 align-baseline">&nbsp;</span>{b.after}
        </p>
        <p className="text-muted text-sm max-w-xl">{s.exampleUa}</p>
      </div>
    } />
  );
}
