// Озвучення: 1) записи вимови з dictionaryapi.dev (кешуються в IndexedDB для офлайну);
// 2) вбудований синтез мовлення браузера (Web Speech API) з американським/британським голосом.
import { db } from '../db/db';
import type { Accent, Word } from '../types';

const LANG: Record<Accent, string> = { us: 'en-US', uk: 'en-GB' };
let voices: SpeechSynthesisVoice[] = [];

function loadVoices() {
  try { voices = window.speechSynthesis?.getVoices() ?? []; } catch { voices = []; }
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

export function ttsAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function pickVoice(accent: Accent): SpeechSynthesisVoice | undefined {
  if (!voices.length) loadVoices();
  const lang = LANG[accent];
  const exact = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase());
  const pref = exact.find((v) => /natural|neural|google|samantha|daniel|serena|aria|jenny|libby|sonia/i.test(v.name));
  return pref ?? exact[0] ?? voices.find((v) => v.lang.toLowerCase().startsWith('en'));
}

export function voiceInfo(accent: Accent): string {
  const v = pickVoice(accent);
  return v ? `${v.name} (${v.lang})` : 'голос не знайдено — браузер використає стандартний';
}

export function speak(text: string, accent: Accent, rate = 0.9): Promise<void> {
  return new Promise((resolve) => {
    if (!ttsAvailable()) return resolve();
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANG[accent];
    const v = pickVoice(accent);
    if (v) u.voice = v;
    u.rate = rate;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    synth.speak(u);
    setTimeout(resolve, 8000);
  });
}

let current: HTMLAudioElement | null = null;

async function cachedBlob(url: string): Promise<Blob | null> {
  const hit = await db.audio.get(url);
  if (hit) return hit.blob;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('audio') && blob.size < 1000) return null;
    await db.audio.put({ key: url, blob, createdAt: Date.now() });
    return blob;
  } catch { return null; }
}

async function playUrl(url: string): Promise<boolean> {
  const blob = await cachedBlob(url);
  if (!blob) return false;
  const obj = URL.createObjectURL(blob);
  current?.pause();
  current = new Audio(obj);
  try {
    await current.play();
    await new Promise((r) => { current!.onended = r; current!.onerror = r; setTimeout(r, 6000); });
    return true;
  } catch { return false; } finally { setTimeout(() => URL.revokeObjectURL(obj), 7000); }
}

/** Вимова слова: запис потрібного акценту, інакше синтез. */
export async function playWord(w: Pick<Word, 'en' | 'audioUs' | 'audioUk'>, accent: Accent, rate = 0.9) {
  const url = accent === 'uk' ? w.audioUk : w.audioUs;
  if (url && (await playUrl(url))) return;
  await speak(w.en, accent, rate);
}

export function playSentence(text: string, accent: Accent, rate = 0.9) {
  return speak(text, accent, rate);
}

/** Завантажує записи вимови наперед, щоб вони працювали офлайн. */
export async function precacheAudio(words: Word[]): Promise<number> {
  let n = 0;
  for (const w of words) {
    for (const url of [w.audioUs, w.audioUk]) {
      if (url && !(await db.audio.get(url)) && (await cachedBlob(url))) n++;
    }
  }
  return n;
}

export function hasAudio(w: Pick<Word, 'audioUs' | 'audioUk'>): boolean {
  return ttsAvailable() || !!w.audioUs || !!w.audioUk;
}
