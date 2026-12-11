// Нагадування. Браузер не може надсилати сповіщення, коли застосунок закритий, без push-сервера,
// тож нагадування спрацьовує, поки вкладка/встановлена PWA відкрита (і при наступному відкритті).
import type { Settings } from '../types';
import { db } from '../db/db';

export async function requestNotifyPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported';
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}

export function startReminderLoop(getSettings: () => Settings, getDue: () => Promise<number>, onInApp: (msg: string) => void) {
  const tick = async () => {
    const s = getSettings();
    if (!s.reminderEnabled) return;
    const [h, m] = s.reminderTime.split(':').map(Number);
    const now = new Date();
    const target = new Date(); target.setHours(h, m, 0, 0);
    if (now < target) return;
    const key = 'reminded-' + now.toDateString();
    if (await db.meta.get(key)) return;
    const due = await getDue();
    if (due <= 0) return;
    await db.meta.put({ key, value: true });
    const msg = `Час повторити слова: ${due} чекають на повторення.`;
    onInApp(msg);
    try {
      if ('Notification' in window && Notification.permission === 'granted') new Notification('Слово', { body: msg });
    } catch { /* немає доступу до сповіщень */ }
  };
  tick();
  const id = setInterval(tick, 60_000);
  return () => clearInterval(id);
}
