import { useCallback, useEffect, useRef, useState } from 'react';
import { Ctx, type AppCtx, type SessionConfig } from './hooks';
import { DEFAULT_SETTINGS, type Settings } from './types';
import { applyTheme, loadSettings, saveSettings } from './services/settings';
import { seedLibrary } from './services/vocabulary';
import { requestPersistence } from './db/db';
import { startReminderLoop } from './services/reminders';
import { overview } from './services/stats';
import { downloadText } from './services/importExport';
import { Button, Icon, Modal, cx } from './components/ui';
import HomePage from './pages/HomePage';
import LearnPage from './pages/LearnPage';
import WordsPage from './pages/WordsPage';
import DecksPage from './pages/DecksPage';
import StatsPage from './pages/StatsPage';
import SettingsPage from './pages/SettingsPage';
import AddWordPage from './pages/AddWordPage';
import WordDetail from './components/WordDetail';

const ROUTES = ['home', 'learn', 'words', 'decks', 'stats', 'prefs', 'add'] as const;
type Route = (typeof ROUTES)[number];

const SHORT: Record<string, [string, string]> = { home: ['Головна', 'Home'], learn: ['Вчити', 'Study'], words: ['Слова', 'Words'], decks: ['Словники', 'Decks'], stats: ['Прогрес', 'Stats'], prefs: ['Опції', 'Settings'] };

const NAV: { id: Route; uk: string; en: string; icon: keyof typeof Icon }[] = [
  { id: 'home', uk: 'Головна', en: 'Home', icon: 'home' },
  { id: 'learn', uk: 'Навчання', en: 'Study', icon: 'learn' },
  { id: 'words', uk: 'Мої слова', en: 'My words', icon: 'words' },
  { id: 'decks', uk: 'Словники', en: 'Decks', icon: 'decks' },
  { id: 'stats', uk: 'Статистика', en: 'Stats', icon: 'stats' },
  { id: 'prefs', uk: 'Налаштування', en: 'Settings', icon: 'prefs' },
];

function readRoute(): Route {
  const h = location.hash.replace('#', '') as Route;
  return ROUTES.includes(h) ? h : 'home';
}

interface Toast { id: number; msg: string; kind: 'ok' | 'err' | 'info'; }

export default function App() {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [route, setRoute] = useState<Route>(readRoute);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmState, setConfirmState] = useState<{ msg: string; ok: string; danger: boolean; resolve: (v: boolean) => void } | null>(null);
  const [wordId, setWordId] = useState<string | null>(null);
  const [session, setSession] = useState<SessionConfig | null>(null);
  const [fileText, setFileText] = useState<{ name: string; text: string } | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    (async () => {
      try {
        await seedLibrary();
        const s = await loadSettings();
        setSettings(s);
        applyTheme(s.theme);
        requestPersistence();
      } catch (e) {
        console.error(e);
      } finally {
        setReady(true);
      }
    })();
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const toast = useCallback((msg: string, kind: Toast['kind'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'err' ? 6000 : 3200);
  }, []);

  useEffect(() => {
    if (!ready) return;
    return startReminderLoop(() => settingsRef.current, async () => (await overview(settingsRef.current)).dueNow, (m) => toast(m, 'info'));
  }, [ready, toast]);

  const navigate = useCallback((r: string) => {
    const target = (ROUTES as readonly string[]).includes(r) ? r : 'home';
    if (location.hash !== '#' + target) location.hash = target;
    setRoute(target as Route);
    window.scrollTo({ top: 0 });
  }, []);

  const ctx: AppCtx = {
    settings,
    updateSettings: async (p) => {
      const next = await saveSettings(p);
      setSettings(next);
      if (p.theme) applyTheme(p.theme);
    },
    navigate,
    toast,
    confirm: (msg, ok = 'Так', danger = false) => new Promise((resolve) => setConfirmState({ msg, ok, danger, resolve })),
    openWord: setWordId,
    saveFile: (name, text, mime = 'text/plain') => {
      // У вбудованій сторінці (iframe, напр. опублікований artifact) завантаження блокуються — показуємо текст.
      let framed = false;
      try { framed = window.self !== window.top; } catch { framed = true; }
      if (!framed && downloadText(name, text, mime)) { toast(`Файл «${name}» збережено`); return true; }
      setFileText({ name, text });
      return false;
    },
    startSession: (cfg) => { setSession({ ...cfg, nonce: Date.now() }); navigate('learn'); },
  };

  const L = (uk: string, en: string) => (settings.uiLang === 'en' ? en : uk);

  if (!ready) {
    return <div className="min-h-screen grid place-items-center text-muted">Завантаження бібліотеки…</div>;
  }

  const inSession = route === 'learn' && session;

  return (
    <Ctx.Provider value={ctx}>
      <div className="min-h-screen md:flex">
        {/* Бічна навігація (планшет/десктоп) */}
        <aside className="hidden md:flex md:w-56 lg:w-60 shrink-0 flex-col gap-1 border-r border-line bg-surface px-3 py-5 sticky top-0 h-screen">
          <button onClick={() => navigate('home')} className="flex items-center gap-2.5 px-3 pb-5 text-left">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-accent-fg font-display font-bold text-sm">Сл</span>
            <span className="font-display font-bold text-lg tracking-tight">Слово</span>
          </button>
          {NAV.map((n) => {
            const I = Icon[n.icon];
            return (
              <button key={n.id} onClick={() => navigate(n.id)}
                className={cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                  route === n.id ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-2 hover:text-fg')}>
                <I className="h-5 w-5" />{L(n.uk, n.en)}
              </button>
            );
          })}
          <div className="mt-auto px-1">
            <Button variant="primary" className="w-full" onClick={() => navigate('add')}><Icon.plus className="h-4 w-4" />{L('Додати слово', 'Add word')}</Button>
          </div>
        </aside>

        <main className={cx('flex-1 min-w-0 pb-24 md:pb-10', inSession && 'pb-6')}>
          <div className="gutter mx-auto w-full max-w-[1040px] pt-5 md:pt-8">
            {route === 'home' && <HomePage />}
            {route === 'learn' && <LearnPage session={session} onEnd={() => setSession(null)} />}
            {route === 'words' && <WordsPage />}
            {route === 'decks' && <DecksPage />}
            {route === 'stats' && <StatsPage />}
            {route === 'prefs' && <SettingsPage />}
            {route === 'add' && <AddWordPage />}
          </div>
        </main>

        {/* Нижня навігація (телефон) */}
        {!inSession && (
          <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line bg-surface/95 backdrop-blur safe-bottom">
            <div className="grid grid-cols-6 px-1 pt-1.5">
              {NAV.map((n) => {
                const I = Icon[n.icon];
                return (
                  <button key={n.id} onClick={() => navigate(n.id)} aria-label={L(n.uk, n.en)}
                    className={cx('flex flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-semibold', route === n.id ? 'text-accent' : 'text-muted')}>
                    <I className="h-[22px] w-[22px]" />
                    <span className="truncate max-w-full">{L(SHORT[n.id][0], SHORT[n.id][1])}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      <Modal open={!!fileText} onClose={() => setFileText(null)} wide title={`Експорт: ${fileText?.name ?? ''}`}
        footer={<>
          <Button onClick={() => setFileText(null)}>Закрити</Button>
          <Button variant="primary" onClick={async () => {
            try { await navigator.clipboard.writeText(fileText?.text ?? ''); toast('Скопійовано в буфер обміну'); }
            catch { (document.getElementById('export-text') as HTMLTextAreaElement | null)?.select(); toast('Виділіть текст і скопіюйте вручну (Ctrl+C)', 'info'); }
          }}>Копіювати</Button>
        </>}>
        <p className="text-sm text-muted mb-3">Тут браузер не дозволяє зберегти файл напряму. Скопіюйте текст і збережіть його у файл «{fileText?.name}» — його можна буде відновити через імпорт.</p>
        <textarea id="export-text" readOnly value={fileText?.text ?? ''} className="w-full h-64 rounded-xl border border-line bg-surface-2 p-3 font-mono text-xs" onFocus={(e) => e.target.select()} />
      </Modal>

      {wordId && <WordDetail id={wordId} onClose={() => setWordId(null)} />}

      <Modal open={!!confirmState} onClose={() => { confirmState?.resolve(false); setConfirmState(null); }} title="Підтвердження"
        footer={<>
          <Button onClick={() => { confirmState?.resolve(false); setConfirmState(null); }}>Скасувати</Button>
          <Button variant={confirmState?.danger ? 'danger' : 'primary'} onClick={() => { confirmState?.resolve(true); setConfirmState(null); }}>{confirmState?.ok}</Button>
        </>}>
        <p className="leading-relaxed">{confirmState?.msg}</p>
      </Modal>

      <div className="fixed z-[60] left-1/2 -translate-x-1/2 bottom-24 md:bottom-6 flex flex-col gap-2 w-[min(92vw,420px)] pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={cx('fade-in pointer-events-auto rounded-xl px-4 py-3 text-sm font-semibold shadow-lg border',
            t.kind === 'err' ? 'bg-bad-soft text-bad border-bad/30' : t.kind === 'info' ? 'bg-info-soft text-info border-info/30' : 'bg-fg text-bg border-transparent')}>
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
