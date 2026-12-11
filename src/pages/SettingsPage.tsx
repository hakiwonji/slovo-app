import { useEffect, useState, type ReactNode } from 'react';
import { useApp, useL } from '../hooks';
import { db } from '../db/db';
import { MODE_UA, type ExerciseMode } from '../types';
import { Button, Card, Input, Segmented, Select, Toggle } from '../components/ui';
import { isBackup, makeBackup, restoreBackup, wordsToCsv } from '../services/importExport';
import { precacheAudio, speak, ttsAvailable, voiceInfo } from '../services/audio';
import { requestNotifyPermission } from '../services/reminders';
import { seedLibrary } from '../services/vocabulary';

const ALL_MODES: ExerciseMode[] = ['flashcard', 'choice', 'recall', 'spelling', 'listening', 'blank'];

function Row({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 py-3.5 border-b border-line last:border-0">
      <div className="flex-1 min-w-0"><div className="font-semibold">{title}</div>{desc && <div className="text-sm text-muted mt-0.5">{desc}</div>}</div>
      <div className="shrink-0 flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { settings: s, updateSettings: up, toast, confirm, saveFile } = useApp();
  const L = useL();
  const [storage, setStorage] = useState('');
  const [counts, setCounts] = useState({ words: 0, reviews: 0, audio: 0 });

  useEffect(() => {
    (async () => {
      setCounts({ words: await db.words.count(), reviews: await db.reviews.count(), audio: await db.audio.count() });
      try {
        const e = await navigator.storage?.estimate?.();
        const persisted = await navigator.storage?.persisted?.();
        if (e?.usage !== undefined) setStorage(`${(e.usage / 1024 / 1024).toFixed(1)} МБ використано${persisted ? ' · сховище захищене від автоочищення' : ''}`);
      } catch { /* ignore */ }
    })();
  }, []);

  const exportBackup = async () => {
    const b = await makeBackup();
    saveFile(`slovo-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(b), 'application/json');
    await db.meta.put({ key: 'lastBackup', value: Date.now() });
  };

  const restore = async (f?: File) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!isBackup(data)) throw new Error('це не резервна копія «Слово»');
      const replace = await confirm(`Файл містить ${data.words.length} слів і ${data.reviews.length} записів історії. Замінити ними всі поточні дані? («Скасувати» — нічого не змінювати; об'єднати можна через Імпорт.)`, 'Замінити все', true);
      if (!replace) return;
      await restoreBackup(data, 'replace');
      toast('Дані відновлено. Перезавантажую…');
      setTimeout(() => location.reload(), 900);
    } catch (e) {
      toast('Не вдалося відновити: ' + (e as Error).message, 'err');
    }
  };

  const toggleMode = (m: ExerciseMode) => {
    const has = s.enabledModes.includes(m);
    if (has && s.enabledModes.length === 1) { toast('Потрібен хоча б один режим', 'err'); return; }
    up({ enabledModes: has ? s.enabledModes.filter((x) => x !== m) : [...s.enabledModes, m] });
  };

  return (
    <div className="fade-in flex flex-col gap-5 max-w-3xl">
      <header><h1 className="font-display text-2xl font-medium tracking-tight">{L('Налаштування', 'Settings')}</h1><p className="text-muted mt-1">Зберігаються автоматично.</p></header>

      <Card className="px-5">
        <Row title="Ваше ім'я" desc="Для привітання на головній"><Input id="set-name" className="w-48" value={s.name} onChange={(e) => up({ name: e.target.value })} /></Row>
        <Row title="Тема"><Segmented value={s.theme} onChange={(v) => up({ theme: v })} options={[{ value: 'system', label: 'Системна' }, { value: 'light', label: 'Світла' }, { value: 'dark', label: 'Темна' }]} /></Row>
        <Row title="Мова інтерфейсу" desc="Навігація та заголовки; пояснення залишаються українською">
          <Segmented value={s.uiLang} onChange={(v) => up({ uiLang: v })} options={[{ value: 'uk', label: 'Українська' }, { value: 'en', label: 'English' }]} />
        </Row>
      </Card>

      <h2 className="font-display text-[15px] font-medium -mb-2">Навчання</h2>
      <Card className="px-5">
        <Row title="Нових слів на день" desc="Нові слова лише заповнюють вільні місця після повторень">
          <Toggle id="set-newlimit" checked={s.newLimitEnabled} onChange={(v) => up({ newLimitEnabled: v })} label="Обмежувати нові слова" />
          <Input id="set-newperday" type="number" min={0} max={999} className="w-24" disabled={!s.newLimitEnabled} value={s.newPerDay} onChange={(e) => up({ newPerDay: Math.max(0, Number(e.target.value) || 0) })} />
          {!s.newLimitEnabled && <span className="text-sm text-muted">без ліміту</span>}
        </Row>
        <Row title="Розмір сесії" desc="Скільки слів в одній сесії (0 — усі, що на черзі)">
          <Input id="set-session" type="number" min={0} max={1000} className="w-24" value={s.sessionSize} onChange={(e) => up({ sessionSize: Math.max(0, Number(e.target.value) || 0) })} />
        </Row>
        <Row title="Денна ціль повторень" desc="Для тижневого прогресу на головній">
          <Input type="number" min={1} max={1000} className="w-24" value={s.dailyGoal} onChange={(e) => up({ dailyGoal: Math.max(1, Number(e.target.value) || 1) })} />
        </Row>
        <Row title="Напрямок перекладу" desc="Які вправи використовуються в змішаній практиці">
          <Select id="set-direction" value={s.direction} onChange={(e) => up({ direction: e.target.value as typeof s.direction })}>
            <option value="both">Обидва напрямки</option><option value="en-ua">Лише English → Українська</option><option value="ua-en">Лише Українська → English</option>
          </Select>
        </Row>
        <div className="py-3.5 border-b border-line">
          <div className="font-semibold">Режими вправ</div>
          <div className="text-sm text-muted mt-0.5 mb-3">Вимкнені режими не з'являтимуться в змішаній практиці</div>
          <div className="grid sm:grid-cols-2 gap-2">
            {ALL_MODES.map((m) => (
              <label key={m} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 cursor-pointer">
                <Toggle checked={s.enabledModes.includes(m)} onChange={() => toggleMode(m)} label={MODE_UA[m]} />
                <span className="text-sm font-semibold">{MODE_UA[m]}</span>
              </label>
            ))}
          </div>
        </div>
        <Row title="Допускати дрібні одруківки" desc="У режимах введення (крім «Правопис») 1 помилка для слів від 5 літер зараховується, але з оцінкою Hard">
          <Toggle checked={s.typoTolerance} onChange={(v) => up({ typoTolerance: v })} label="Одруківки" />
        </Row>
      </Card>

      <h2 className="font-display text-[15px] font-medium -mb-2">Алгоритм повторення</h2>
      <Card className="px-5">
        <Row title="Алгоритм" desc="FSRS точніше прогнозує забування. Обидва стани рахуються завжди, тож перемикання нічого не втрачає.">
          <Segmented value={s.algorithm} onChange={(v) => up({ algorithm: v })} options={[{ value: 'fsrs', label: 'FSRS' }, { value: 'sm2', label: 'SM-2' }]} />
        </Row>
        <Row title="Рівень складності (бажана пам'ять)" desc="Вища ціль — частіші повторення й надійніше запам'ятовування">
          <Select id="set-retention" value={String(s.retention)} onChange={(e) => up({ retention: Number(e.target.value) })} disabled={s.algorithm !== 'fsrs'}>
            <option value="0.8">Легкий — 80%</option><option value="0.85">Помірний — 85%</option><option value="0.9">Стандартний — 90%</option><option value="0.95">Інтенсивний — 95%</option>
          </Select>
        </Row>
        <Row title="Максимальний інтервал" desc="Днів між повтореннями, не більше">
          <Input type="number" min={30} max={36500} className="w-28" value={s.maxInterval} onChange={(e) => up({ maxInterval: Math.max(30, Number(e.target.value) || 365) })} />
        </Row>
      </Card>

      <h2 className="font-display text-[15px] font-medium -mb-2">Вимова</h2>
      <Card className="px-5">
        <Row title="Акцент" desc={ttsAvailable() ? `Голос: ${voiceInfo(s.accent)}` : 'Синтез мовлення в цьому браузері недоступний'}>
          <Segmented value={s.accent} onChange={(v) => up({ accent: v })} options={[{ value: 'us', label: 'American' }, { value: 'uk', label: 'British' }]} />
          <Button size="sm" onClick={() => speak('I was so tired that I could barely stay awake.', s.accent, s.speechRate)}>Перевірити</Button>
        </Row>
        <Row title="Швидкість мовлення">
          <input type="range" min={0.6} max={1.2} step={0.05} value={s.speechRate} onChange={(e) => up({ speechRate: Number(e.target.value) })} className="w-40 accent-[var(--accent)]" aria-label="Швидкість" />
          <span className="text-sm num w-10">{s.speechRate.toFixed(2)}</span>
        </Row>
        <Row title="Автоматично озвучувати слова"><Toggle checked={s.autoplay} onChange={(v) => up({ autoplay: v })} label="Автовідтворення" /></Row>
        <Row title="Записи вимови офлайн" desc={`Завантажити записи (dictionaryapi.dev) для слів, що їх мають. У кеші: ${counts.audio}`}>
          <Button size="sm" onClick={async () => { const n = await precacheAudio(await db.words.toArray()); toast(n ? `Збережено записів: ${n}` : 'Нових записів немає або мережа недоступна'); }}>Завантажити</Button>
        </Row>
      </Card>

      <h2 className="font-display text-[15px] font-medium -mb-2">Нагадування</h2>
      <Card className="px-5">
        <Row title="Нагадувати про повторення" desc="Спрацьовує, коли застосунок відкритий (вкладка або встановлена PWA): без власного сервера браузер не може надіслати сповіщення закритому застосунку.">
          <Toggle checked={s.reminderEnabled} onChange={async (v) => { if (v) { const p = await requestNotifyPermission(); if (p !== 'granted') toast('Системні сповіщення не дозволено — нагадування буде всередині застосунку', 'info'); } up({ reminderEnabled: v }); }} label="Нагадування" />
          <Input type="time" className="w-28" value={s.reminderTime} disabled={!s.reminderEnabled} onChange={(e) => up({ reminderTime: e.target.value })} />
        </Row>
      </Card>

      <h2 className="font-display text-[15px] font-medium -mb-2">Дані</h2>
      <Card className="px-5">
        <Row title="Резервна копія" desc={`Усі слова, історія повторень, словники й налаштування в одному JSON. Зараз: ${counts.words} слів, ${counts.reviews} повторень.`}>
          <Button size="sm" variant="primary" onClick={exportBackup}>Зберегти копію</Button>
          <label className="h-8 px-3 rounded-lg border border-line text-[13px] font-semibold grid place-items-center cursor-pointer hover:bg-surface-2">
            Відновити…<input id="restore-file" type="file" accept=".json,application/json" className="hidden" onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </Row>
        <Row title="Експорт усіх слів у CSV" desc="Таблиця для Excel/Google Sheets з прогресом кожного слова">
          <Button size="sm" onClick={async () => { saveFile('slovo-words.csv', wordsToCsv(await db.words.where('inStudy').equals(1).toArray()), 'text/csv'); }}>CSV</Button>
        </Row>
        <Row title="Сховище" desc={storage || 'Дані зберігаються локально в IndexedDB цього браузера.'}><span /></Row>
        <Row title="Видалити всі дані" desc="Незворотно: слова, історія, словники. Бібліотеку буде відновлено без прогресу.">
          <Button size="sm" variant="danger" onClick={async () => {
            if (!(await confirm('Видалити ВСІ дані, включно з історією повторень? Рекомендуємо спершу зберегти резервну копію.', 'Видалити все', true))) return;
            await Promise.all([db.words.clear(), db.reviews.clear(), db.decks.clear(), db.meta.clear(), db.audio.clear()]);
            await seedLibrary();
            toast('Дані видалено');
            setTimeout(() => location.reload(), 700);
          }}>Видалити</Button>
        </Row>
      </Card>
      <p className="text-xs text-muted">Слово працює офлайн після першого відкриття (PWA). Автопошук перекладів і записів вимови потребує інтернету; навчання, статистика та синтез мовлення — ні.</p>
    </div>
  );
}
