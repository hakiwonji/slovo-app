import { useEffect, useState, createContext, useContext } from 'react';
import { liveQuery } from 'dexie';
import type { Settings } from './types';

/** Реактивний запит до IndexedDB: компонент оновлюється при кожній зміні даних. */
export function useLive<T>(query: () => Promise<T> | T, deps: unknown[] = [], initial?: T): T | undefined {
  const [val, setVal] = useState<T | undefined>(initial);
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setVal, error: (e) => console.error(e) });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return val;
}

export interface AppCtx {
  settings: Settings;
  updateSettings: (p: Partial<Settings>) => Promise<void>;
  navigate: (route: string) => void;
  toast: (msg: string, kind?: 'ok' | 'err' | 'info') => void;
  confirm: (msg: string, okLabel?: string, danger?: boolean) => Promise<boolean>;
  openWord: (id: string) => void;
  saveFile: (name: string, text: string, mime?: string) => boolean;
  startSession: (cfg: SessionConfig) => void;
}

export interface SessionConfig {
  scope: import('./services/session').Scope;
  mode: import('./services/session').SessionMode;
  extra?: boolean;
  nonce?: number;
}

export const Ctx = createContext<AppCtx>(null as unknown as AppCtx);
export const useApp = () => useContext(Ctx);

/** Мова інтерфейсу: L('український текст', 'English text'). */
export function useL() {
  const { settings } = useApp();
  return (uk: string, en: string) => (settings.uiLang === 'en' ? en : uk);
}

export function useDebounced<T>(v: T, ms = 200): T {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}
