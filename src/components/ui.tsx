import { useEffect, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import type { LearnStatus } from '../types';
import { STATUS_UA } from '../types';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
export function Button({ variant = 'secondary', size = 'md', className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg' }) {
  const v: Record<BtnVariant, string> = {
    primary: 'bg-accent text-accent-fg hover:brightness-110 shadow-sm',
    secondary: 'bg-surface text-fg border border-line hover:bg-surface-2',
    ghost: 'text-fg hover:bg-surface-2',
    danger: 'bg-bad-soft text-bad hover:brightness-95',
    soft: 'bg-accent-soft text-accent hover:brightness-97',
  };
  const s = { sm: 'h-8 px-3 text-[13px] rounded-lg', md: 'h-10 px-4 text-sm rounded-xl', lg: 'h-12 px-6 text-base rounded-xl' }[size];
  return (
    <button {...rest} className={cx('inline-flex items-center justify-center gap-2 font-semibold transition disabled:opacity-45 select-none whitespace-nowrap', v[variant], s, className)}>
      {children}
    </button>
  );
}

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx('bg-surface border border-line rounded-2xl', className)}>{children}</div>;
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cx('h-10 w-full rounded-xl border border-line bg-surface px-3 outline-none focus:border-accent transition min-w-0', className)} />;
}
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cx('w-full rounded-xl border border-line bg-surface px-3 py-2 outline-none focus:border-accent transition min-w-0', className)} />;
}
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...rest} className={cx('h-10 rounded-xl border border-line bg-surface px-3 outline-none focus:border-accent min-w-0', className)}>{children}</select>;
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('flex flex-col gap-1.5 min-w-0', className)}>
      <span className="text-[13px] font-semibold text-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label?: string; id?: string }) {
  return (
    <button id={id} type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-accent' : 'bg-line')}>
      <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, size = 'md' }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="inline-flex flex-wrap rounded-xl bg-surface-2 p-1 gap-1">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cx('rounded-lg font-semibold transition', size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
            value === o.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ children, active, onClick, className }: { children: ReactNode; active?: boolean; onClick?: () => void; className?: string }) {
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick}
      className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold border transition',
        active ? 'bg-accent text-accent-fg border-accent' : 'bg-surface border-line text-fg', onClick && !active && 'hover:bg-surface-2', className)}>
      {children}
    </Tag>
  );
}

const STATUS_STYLE: Record<LearnStatus, string> = {
  new: 'bg-info-soft text-info', learning: 'bg-warn-soft text-warn', review: 'bg-accent-soft text-accent',
  learned: 'bg-good-soft text-good', difficult: 'bg-bad-soft text-bad', known: 'bg-surface-2 text-muted',
};
export function StatusPill({ status }: { status: LearnStatus }) {
  return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap', STATUS_STYLE[status])}>{STATUS_UA[status]}</span>;
}

export function LevelBadge({ level }: { level?: string }) {
  if (!level) return null;
  return <span className="inline-flex items-center rounded-md border border-line px-1.5 py-px text-[11px] font-bold text-muted num">{level}</span>;
}

export function Bar({ value, max, color = 'var(--accent)', className }: { value: number; max: number; color?: string; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={cx('h-2 w-full rounded-full bg-surface-2 overflow-hidden', className)}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide, footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={cx('pop flex max-h-[92vh] w-full flex-col rounded-t-2xl sm:rounded-2xl bg-surface border border-line shadow-xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0 flex-1 font-bold text-base">{title}</div>
          <button onClick={onClose} aria-label="Закрити" className="h-8 w-8 rounded-lg hover:bg-surface-2 text-muted text-xl leading-none">×</button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
        {footer && <div className="border-t border-line px-5 py-3 flex flex-wrap justify-end gap-2 safe-bottom">{footer}</div>}
      </div>
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-12 px-4">
      <div className="font-display text-lg">{title}</div>
      {children && <div className="text-muted max-w-md text-sm">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-3">
      <h2 className="font-display text-[15px] font-medium tracking-tight">{children}</h2>
      {right}
    </div>
  );
}

// ---------- іконки (власні, лінійні) ----------
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const Icon = {
  home: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" /></svg>,
  learn: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><rect x="3" y="6" width="14" height="14" rx="2.5" /><path d="M7 3h11.5A2.5 2.5 0 0 1 21 5.5V17" /><path d="m7.5 13 2 2 3.5-4" /></svg>,
  words: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M4 6h16M4 12h10M4 18h13" /></svg>,
  decks: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10l2 2h6.5A1.5 1.5 0 0 1 20 7.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z" /></svg>,
  stats: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M5 20V11M12 20V5M19 20v-6" /></svg>,
  prefs: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4 5.3 5.3" /></svg>,
  plus: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M12 5v14M5 12h14" /></svg>,
  sound: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></svg>,
  star: (p: { className?: string; filled?: boolean }) => <svg viewBox="0 0 24 24" className={p.className} {...P} fill={p.filled ? 'currentColor' : 'none'}><path d="m12 3.8 2.5 5.1 5.6.8-4 3.9.9 5.6L12 16.6l-5 2.6.9-5.6-4-3.9 5.6-.8z" /></svg>,
  search: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>,
  flame: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.7-2.8-5.8-4.2-9.8-2 1.3-3 3.3-3 5.3-1.1-.6-1.8-1.7-2-2.9C7.4 9.3 5.5 11.6 5.5 14.8 5.5 18.4 8.1 21 12 21z" /></svg>,
  check: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
  x: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M6 6l12 12M18 6 6 18" /></svg>,
  edit: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg>,
  trash: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" /></svg>,
  back: (p: { className?: string }) => <svg viewBox="0 0 24 24" className={p.className} {...P}><path d="M15 5l-7 7 7 7" /></svg>,
};
