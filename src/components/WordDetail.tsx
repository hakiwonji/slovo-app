import { useState } from 'react';
import { useApp, useLive } from '../hooks';
import { db } from '../db/db';
import { Button, Icon, LevelBadge, Modal, StatusPill } from './ui';
import { WordEditor, validateDraft } from './WordEditor';
import { SoundButton } from './ExerciseViews';
import { wordStatus, masteryPct } from '../algorithms/status';
import { dueOf, retrievability, formatInterval } from '../algorithms/scheduler';
import { deleteWord, findDuplicate, resetProgress, setInStudy, setKnown, toggleFavorite, updateWord } from '../services/vocabulary';
import { playSentence, playWord } from '../services/audio';
import { fmtDate, fmtDateTime } from '../utils/date';
import { CATEGORY_UA } from '../data/library';
import { MODE_UA, POS_UA, RATING_LABEL, type Word } from '../types';
import type { WordDraft } from '../services/wordFactory';

export default function WordDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { settings, toast, confirm, startSession } = useApp();
  const word = useLive(() => db.words.get(id), [id]);
  const history = useLive(() => db.reviews.where('wordId').equals(id).reverse().sortBy('ts'), [id], []);
  const decks = useLive(() => db.decks.toArray(), [], []);
  const [editing, setEditing] = useState<WordDraft | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  if (!word) return null;
  const st = wordStatus(word, settings.algorithm);
  const due = dueOf(word, settings.algorithm);
  const r = retrievability(word, settings);

  const save = async () => {
    if (!editing) return;
    const errs = validateDraft(editing);
    const dup = await findDuplicate(editing.en, word.id);
    if (dup) errs.push(`Слово «${dup.en}» уже є у вашій бібліотеці.`);
    setErrors(errs);
    if (errs.length) return;
    await updateWord(word.id, { ...editing, en: editing.en.trim(), ipa: editing.ipa ?? '' } as Partial<Word>);
    setEditing(null);
    toast('Зміни збережено');
  };

  const remove = async () => {
    if (await confirm(`Видалити «${word.en}» разом з історією повторень (${history?.length ?? 0})? Цю дію не можна скасувати.`, 'Видалити', true)) {
      await deleteWord(word.id);
      toast('Слово видалено');
      onClose();
    }
  };

  if (editing) {
    return (
      <Modal open wide onClose={() => setEditing(null)} title={`Редагування: ${word.en}`}
        footer={<><Button onClick={() => setEditing(null)}>Скасувати</Button><Button variant="primary" onClick={save}>Зберегти</Button></>}>
        {errors.length > 0 && <div className="mb-3 rounded-xl bg-bad-soft text-bad p-3 text-sm">{errors.map((e) => <div key={e}>{e}</div>)}</div>}
        <WordEditor value={editing} onChange={setEditing} />
      </Modal>
    );
  }

  return (
    <Modal open wide onClose={onClose} title={
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-word text-xl">{word.en}</span><StatusPill status={st} /><LevelBadge level={word.level} />
      </div>
    } footer={<>
      <Button variant="danger" onClick={remove}><Icon.trash className="h-4 w-4" />Видалити</Button>
      <Button onClick={() => { setErrors([]); setEditing({ ...word, senses: word.senses.map((s) => ({ ...s })) }); }}><Icon.edit className="h-4 w-4" />Редагувати</Button>
      <Button variant="primary" onClick={() => { onClose(); startSession({ scope: { type: 'words', ids: [word.id], name: word.en }, mode: 'mixed', extra: true }); }}>Потренувати</Button>
    </>}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3 flex-wrap">
          <SoundButton onClick={() => playWord(word, 'us', settings.speechRate)} label="Американська вимова" />
          <span className="text-xs font-bold text-muted">US</span>
          <SoundButton onClick={() => playWord(word, 'uk', settings.speechRate)} label="Британська вимова" />
          <span className="text-xs font-bold text-muted">UK</span>
          {word.ipa && <span className="ipa text-lg">{word.ipa}</span>}
          <span className="text-sm text-muted">{POS_UA[word.pos]}</span>
          <div className="ml-auto flex gap-2">
            <button onClick={() => toggleFavorite(word)} className={word.favorite ? 'text-gold' : 'text-muted hover:text-gold'} aria-label="Обране" title="Обране">
              <Icon.star className="h-6 w-6" filled={!!word.favorite} />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {word.senses.map((s, i) => (
            <div key={i} className="rounded-xl border border-line p-4">
              <div className="flex items-baseline gap-2 flex-wrap">
                {word.senses.length > 1 && <span className="text-xs font-bold text-muted num">{i + 1}.</span>}
                <span className="font-semibold text-lg">{s.ua}</span>
                {s.pos && s.pos !== word.pos && <span className="text-xs text-muted">({POS_UA[s.pos]})</span>}
              </div>
              {s.definition && <p className="text-sm text-muted italic font-word mt-1">{s.definition}</p>}
              {s.example && (
                <div className="mt-2 flex gap-2 items-start">
                  <div className="min-w-0 flex-1"><p className="font-word">{s.example}</p><p className="text-sm text-muted">{s.exampleUa}</p></div>
                  <button className="text-accent" onClick={() => playSentence(s.example, settings.accent, settings.speechRate)} aria-label="Прослухати приклад"><Icon.sound className="h-5 w-5" /></button>
                </div>
              )}
            </div>
          ))}
        </div>

        {word.image && <img src={word.image} alt={word.en} className="max-h-48 rounded-xl object-contain self-start" />}

        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 text-sm">
          {word.forms.length > 0 && <Info k="Форми" v={word.forms.join(', ')} />}
          {word.synonyms.length > 0 && <Info k="Синоніми" v={word.synonyms.join(', ')} />}
          {word.antonyms.length > 0 && <Info k="Антоніми" v={word.antonyms.join(', ')} />}
          {word.collocations.length > 0 && <Info k="Словосполучення" v={word.collocations.join(', ')} />}
          {word.category && <Info k="Категорія" v={CATEGORY_UA[word.category] ?? word.category} />}
          <Info k="Додано" v={fmtDate(word.createdAt)} />
          {word.deckIds.length > 0 && <Info k="Словники" v={word.deckIds.map((d) => decks?.find((x) => x.id === d)?.name).filter(Boolean).join(', ')} />}
          {word.notes && <Info k="Нотатки" v={word.notes} wide />}
        </dl>

        <section className="rounded-xl bg-surface-2 p-4 flex flex-col gap-3">
          <h3 className="font-display text-sm font-medium">Прогрес</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <Stat k="Засвоєння" v={`${masteryPct(word)}%`} />
            <Stat k="Повторень" v={word.stats.reviews} />
            <Stat k="Правильно / помилки" v={`${word.stats.correct} / ${word.stats.wrong}`} />
            <Stat k="Активне пригадування" v={word.stats.activeCorrect} />
            <Stat k="Останнє повторення" v={fmtDateTime(word.fsrs.last_review)} />
            <Stat k="Наступне" v={word.fsrs.state === 0 ? '—' : due <= Date.now() ? 'зараз' : `${fmtDateTime(due)} (через ${formatInterval(due - Date.now())})`} />
            <Stat k="Stability / Difficulty" v={word.fsrs.state === 0 ? '—' : `${word.fsrs.stability.toFixed(1)} дн / ${word.fsrs.difficulty.toFixed(1)}`} />
            <Stat k="Ймовірність згадати" v={word.fsrs.state === 0 ? '—' : `${Math.round(r * 100)}%`} />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {!word.inStudy && !word.known && <Button size="sm" variant="primary" onClick={async () => { await setInStudy([word.id], true); toast('Додано до навчання'); }}>Додати до навчання</Button>}
            <Button size="sm" onClick={() => setKnown(word, !word.known)}>{word.known ? 'Повернути в навчання' : 'Я вже знаю це слово'}</Button>
            {word.stats.reviews > 0 && <Button size="sm" variant="ghost" onClick={async () => { if (await confirm('Скинути прогрес цього слова? Журнал повторень залишиться.', 'Скинути')) { await resetProgress(word.id); toast('Прогрес скинуто'); } }}>Скинути прогрес</Button>}
          </div>
        </section>

        <section>
          <h3 className="font-display text-sm font-medium mb-2">Історія повторень ({history?.length ?? 0})</h3>
          {!history?.length ? <p className="text-sm text-muted">Ще не повторювалося.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-muted"><th className="py-1.5 pr-3">Коли</th><th className="pr-3">Вправа</th><th className="pr-3">Результат</th><th className="pr-3">Оцінка</th><th>Інтервал</th></tr></thead>
                <tbody>
                  {history.slice(0, 50).map((h) => (
                    <tr key={h.id} className="border-t border-line">
                      <td className="py-1.5 pr-3 whitespace-nowrap num">{fmtDateTime(h.ts)}</td>
                      <td className="pr-3 whitespace-nowrap">{MODE_UA[h.mode]}</td>
                      <td className="pr-3">{h.correct === null ? 'самооцінка' : h.correct ? <span className="text-good">✓</span> : <span className="text-bad">✗ {h.answer}</span>}</td>
                      <td className="pr-3">{RATING_LABEL[h.rating]}</td>
                      <td className="num whitespace-nowrap">{formatInterval(h.intervalDays * 86400000)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}

function Info({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return <div className={wide ? 'sm:col-span-2' : ''}><dt className="text-xs font-semibold text-muted">{k}</dt><dd className="font-word">{v}</dd></div>;
}
function Stat({ k, v }: { k: string; v: string | number }) {
  return <div className="min-w-0"><div className="text-xs text-muted font-semibold">{k}</div><div className="font-semibold num break-words">{v}</div></div>;
}
