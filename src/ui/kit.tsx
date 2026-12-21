import {
  createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes,
} from 'react';
import { ArrowDown, ArrowUp, CalendarDays, Check, ChevronLeft, ChevronRight, CircleAlert, Search, X, type LucideIcon } from 'lucide-react';
import { useI18n, type Params } from '../i18n';
import { AppError } from '../api/engine';
import { dmy, isDate } from '../api/dates';
import { href } from '../router';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

/* ---------- buttons ---------- */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const VARIANT: Record<Variant, string> = {
  primary: 'bg-action text-on-action hover:bg-action-dark border border-transparent',
  secondary: 'bg-surface text-ink border border-line-strong hover:border-action hover:text-action',
  ghost: 'text-action hover:bg-action-soft border border-transparent',
  danger: 'bg-surface text-bad border border-bad-mark hover:bg-bad-soft',
};
const btn = (variant: Variant, small?: boolean) => cx('inline-flex items-center justify-center gap-2 rounded-ctl font-semibold whitespace-nowrap transition-colors active:translate-y-px disabled:opacity-45 disabled:pointer-events-none',
  small ? 'min-h-9 px-3 text-sm max-md:min-h-11' : 'min-h-[42px] px-4 max-md:min-h-11', VARIANT[variant]);
export function Button({ variant = 'secondary', small, icon: Icon, children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean; icon?: LucideIcon }) {
  return <button type="button" className={cx(btn(variant, small), className)} {...p}>{Icon && <Icon size={17} aria-hidden />}{children}</button>;
}
export function LinkButton({ to, external, variant = 'secondary', small, icon: Icon, children, className, onClick }: { to: string; external?: boolean; variant?: Variant; small?: boolean; icon?: LucideIcon; children: ReactNode; className?: string; onClick?: () => void }) {
  return <a href={external ? to : href(to)} onClick={onClick} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={cx(btn(variant, small), className)}>{Icon && <Icon size={17} aria-hidden />}{children}</a>;
}
export function IconButton({ label, icon: Icon, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: LucideIcon }) {
  return <button type="button" aria-label={label} title={label} className={cx('inline-grid place-items-center size-10 max-md:size-11 rounded-ctl hover:bg-action-soft hover:text-action transition-colors disabled:opacity-40', className)} {...p}><Icon size={19} aria-hidden /></button>;
}
export const TextLink = ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => <a href={href(to)} className={cx('font-semibold text-action hover:underline underline-offset-3', className)}>{children}</a>;

/* ---------- status ---------- */
export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'idle';
const TONE: Record<Tone, string> = { ok: 'bg-ok-soft text-ok', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad', info: 'bg-action-soft text-action-dark', idle: 'bg-idle-soft text-ink-2' };
const DOT: Record<Tone, string> = { ok: 'bg-ok-mark', warn: 'bg-warn-mark', bad: 'bg-bad-mark', info: 'bg-action', idle: 'bg-line-strong' };
export const Badge = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap', TONE[tone])}><span className={cx('size-1.5 rounded-full', DOT[tone])} aria-hidden />{children}</span>
);
export const STATUS: Record<string, [Tone, string]> = {
  draft: ['idle', 'Draft'], active: ['ok', 'Active'], expiring: ['warn', 'Expiring soon'], expired: ['bad', 'Expired'], renewed: ['info', 'Renewed'], terminated: ['idle', 'Terminated'],
  free: ['idle', 'Free'], occupied: ['ok', 'Occupied'], archived: ['idle', 'Archived'],
  paid: ['ok', 'Paid'], partial: ['warn', 'Part paid'], overdue: ['bad', 'Overdue'], covered: ['info', 'Cheque in hand'], due: ['warn', 'Due soon'], upcoming: ['idle', 'Upcoming'], cancelled: ['idle', 'Cancelled'],
  pending: ['warn', 'Pending'], deposited: ['info', 'Deposited'], cleared: ['ok', 'Cleared'], bounced: ['bad', 'Bounced'], returned: ['idle', 'Returned'],
  posted: ['ok', 'Received'], clearing: ['info', 'Clearing'], reversed: ['bad', 'Cancelled or bounced'], approved: ['ok', 'Approved'], rejected: ['bad', 'Rejected'], credit: ['info', 'Credit note'],
  present: ['ok', 'Present'], late: ['warn', 'Late'], early: ['warn', 'Left early'], lateEarly: ['warn', 'Late, left early'], absent: ['bad', 'Absent'], leave: ['info', 'On leave'], off: ['idle', 'Day off'], none: ['idle', 'No record'],
};
export function Status({ s }: { s: string }) { const { t } = useI18n(); const [tone, label] = STATUS[s]; return <Badge tone={tone}>{t(label)}</Badge>; }
export function Money({ n, strong, tone }: { n: number; strong?: boolean; tone?: 'bad' }) { const { money } = useI18n(); return <bdi className={cx('num', strong && 'font-bold', tone && 'text-bad font-semibold')}>{money(n)}</bdi>; }
export const DateText = ({ d }: { d: string | null | undefined }) => <bdi className="num">{dmy(d)}</bdi>;
/** Codes, phone numbers and references always read left to right. */
export const Code = ({ children, className }: { children: ReactNode; className?: string }) => <bdi dir="ltr" className={cx('num', className)}>{children}</bdi>;

/* ---------- layout ---------- */
export function PageHead({ title, sub, back, backLabel, children }: { title: ReactNode; sub?: ReactNode; back?: string; backLabel?: string; children?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {back && <a href={href(back)} className="mb-1 inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-action hover:underline"><ChevronLeft size={16} className="flip" aria-hidden />{backLabel}</a>}
        <h1 className="text-[26px] font-bold tracking-tight max-md:text-[22px]">{title}</h1>
        {sub && <div className="mt-1 text-ink-2">{sub}</div>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}
export function Panel({ title, actions, children, flush, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; flush?: boolean; className?: string }) {
  return (
    <section className={cx('rounded-panel border border-line bg-surface min-w-0', className)}>
      {title && <div className="flex min-h-13 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2"><h2 className="text-base font-bold">{title}</h2>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>}
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  );
}
export function Tabs({ items, value, onChange, label }: { items: { id: string; label: string; n?: number }[]; value: string; onChange: (id: string) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="mb-4 flex gap-1 overflow-x-auto border-b border-line-strong [scrollbar-width:none]"
      onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const rtl = document.documentElement.dir === 'rtl' ? -1 : 1; const i = (items.findIndex((x) => x.id === value) + d * rtl + items.length) % items.length; onChange(items[i].id); (e.currentTarget.children[i] as HTMLElement).focus(); }}>
      {items.map((x) => (
        <button key={x.id} type="button" role="tab" aria-selected={x.id === value} tabIndex={x.id === value ? 0 : -1} onClick={() => onChange(x.id)}
          className={cx('-mb-px min-h-11 whitespace-nowrap border-b-[3px] px-3 font-semibold transition-colors focus-visible:-outline-offset-2', x.id === value ? 'border-action text-ink' : 'border-transparent text-ink-2 hover:text-ink')}>
          {x.label}{x.n !== undefined && <span className="num ms-2 text-sm text-ink-2">{x.n}</span>}
        </button>
      ))}
    </div>
  );
}
export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="px-4 py-12 text-center">
      <svg width="72" height="44" viewBox="0 0 72 44" className="mx-auto mb-4" aria-hidden>{Array.from({ length: 15 }, (_, i) => <rect key={i} x={(i % 5) * 15} y={Math.floor(i / 5) * 15} width="12" height="12" rx="2" fill={i === 7 ? 'var(--color-cyan)' : 'var(--color-line)'} />)}</svg>
      <p className="font-display text-base font-bold">{title}</p><p className="mx-auto mt-1 max-w-md text-ink-2">{body}</p>{action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export const Facts = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">{items.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-sm text-ink-2">{k}</dt><dd className="font-semibold break-words">{v || '-'}</dd></div>)}</dl>
);
export function Stat({ label, value, note, tone, to }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'bad' | 'warn'; to?: string }) {
  const body = <><span className="block text-sm text-ink-2">{label}</span><span className={cx('mt-0.5 block font-display text-[21px] font-bold leading-tight max-sm:text-[17px]', tone === 'bad' && 'text-bad', tone === 'warn' && 'text-warn')}>{value}</span>{note && <span className="mt-0.5 block text-[13px] text-ink-2">{note}</span>}</>;
  const c = 'block bg-surface px-4 py-3.5 min-w-0';
  return to ? <a href={href(to)} className={cx(c, 'hover:bg-hover transition-colors focus-visible:-outline-offset-2')}>{body}</a> : <div className={c}>{body}</div>;
}
/** One ruled strip instead of a row of floating cards. */
export const StatStrip = ({ children, cols = 'sm:grid-cols-2 lg:grid-cols-4' }: { children: ReactNode; cols?: string }) => <div className={cx('mb-5 grid gap-px overflow-hidden rounded-panel border border-line bg-line', cols)}>{children}</div>;

/* ---------- table ---------- */
export interface Column<R> { key: string; head: string; cell: (r: R) => ReactNode; sort?: (r: R) => string | number; end?: boolean }
export function Table<R>({ rows, cols, rowKey, empty, page = 25, label, foot, initialSort }: { rows: R[]; cols: Column<R>[]; rowKey: (r: R) => string; empty: ReactNode; page?: number; label: string; foot?: ReactNode; initialSort?: [string, 1 | -1] }) {
  const { t } = useI18n(); const [sort, setSort] = useState<[string, 1 | -1] | null>(initialSort ?? null); const [pg, setPg] = useState(0);
  const sorted = useMemo(() => {
    const c = sort && cols.find((x) => x.key === sort[0]); if (!c?.sort) return rows;
    return [...rows].sort((a, b) => { const x = c.sort!(a), y = c.sort!(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * sort![1]; });
  }, [rows, sort, cols]);
  const pages = Math.max(1, Math.ceil(sorted.length / page)); const p = Math.min(pg, pages - 1);
  if (!rows.length) return <>{empty}</>;
  // The actions column stays in view on narrow screens, so Delete and friends never hide off to the side.
  const pin = (c: Column<R>) => ['a', 'act', 'x', 'del'].includes(c.key) && c === cols[cols.length - 1];
  return (
    <div>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
        <table className="w-full border-collapse text-[14.5px]">
          <thead><tr className="bg-sunken text-ink-2">{cols.map((c) => {
            const on = sort?.[0] === c.key;
            return <th key={c.key} scope="col" aria-sort={on ? (sort![1] === 1 ? 'ascending' : 'descending') : undefined} className={cx('border-b border-line px-3 py-2 text-[13px] font-semibold whitespace-nowrap first:ps-4 last:pe-4', c.end ? 'text-end' : 'text-start', pin(c) && 'sticky end-0 z-[1] bg-sunken')}>
              {c.sort ? <button type="button" className="inline-flex min-h-7 items-center gap-1 hover:text-ink" onClick={() => setSort(on && sort![1] === 1 ? [c.key, -1] : [c.key, 1])}>{c.head}{on ? (sort![1] === 1 ? <ArrowUp size={13} aria-hidden /> : <ArrowDown size={13} aria-hidden />) : null}</button> : c.head}
            </th>;
          })}</tr></thead>
          <tbody>{sorted.slice(p * page, p * page + page).map((r) => <tr key={rowKey(r)} className="border-b border-line bg-surface last:border-0 hover:bg-hover">{cols.map((c) => <td key={c.key} className={cx('px-3 py-2.5 align-middle first:ps-4 last:pe-4', c.end && 'text-end', pin(c) && 'sticky end-0 z-[1] bg-inherit shadow-[-8px_0_8px_-8px_rgb(0_13_32/0.18)] rtl:shadow-[8px_0_8px_-8px_rgb(0_13_32/0.18)]')}>{c.cell(r)}</td>)}</tr>)}</tbody>
          {foot && <tfoot className="border-t-2 border-line-strong bg-sunken font-bold">{foot}</tfoot>}
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2 text-sm text-ink-2">
          <span>{t('{from} to {to} of {total}', { from: p * page + 1, to: Math.min(sorted.length, (p + 1) * page), total: sorted.length })}</span>
          <span className="flex gap-1"><IconButton label={t('Previous page')} icon={ChevronLeft} disabled={p === 0} onClick={() => setPg(p - 1)} className="[&>svg]:rtl:-scale-x-100" /><IconButton label={t('Next page')} icon={ChevronRight} disabled={p >= pages - 1} onClick={() => setPg(p + 1)} className="[&>svg]:rtl:-scale-x-100" /></span>
        </div>
      )}
    </div>
  );
}

/* ---------- forms ---------- */
const FormCtx = createContext<{ error: string | null }>({ error: null });
export function Field({ label, hint, children, errors = [], required, wide }: { label: string; hint?: ReactNode; children: (p: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode; errors?: string[]; required?: boolean; wide?: boolean }) {
  const id = useId(); const { error } = useContext(FormCtx); const { t } = useI18n(); const bad = !!error && errors.includes(error); const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (bad) box.current?.querySelector<HTMLElement>('input,select,textarea')?.focus(); }, [bad, error]);
  return (
    <div ref={box} className={cx('min-w-0', wide && 'sm:col-span-full')}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}{required && <span className="text-bad" aria-hidden> *</span>}</label>
      {children({ id, 'aria-invalid': bad || undefined, 'aria-describedby': bad || hint ? `${id}-h` : undefined })}
      {(bad || hint) && <p id={`${id}-h`} className={cx('mt-1 text-[13px]', bad ? 'font-semibold text-bad' : 'text-ink-2')}>{bad ? t(error!) : hint}</p>}
    </div>
  );
}
interface Common { label: string; hint?: ReactNode; errors?: string[]; required?: boolean; wide?: boolean }
export const TextField = ({ label, hint, errors, required, wide, value, onChange, area, ...p }: Common & { value: string; onChange: (v: string) => void; area?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) => (
  <Field {...{ label, hint, errors, required, wide }}>{(f) => area ? <textarea {...f} className="ctl min-h-22" value={value} onChange={(e) => onChange(e.target.value)} placeholder={p.placeholder} rows={Number(p.size) || 3} /> : <input {...f} className="ctl" value={value} onChange={(e) => onChange(e.target.value)} {...p} />}</Field>
);
/** Keeps the typed text, so "12." is not rewritten while typing. NaN means empty. */
export function NumberField({ label, hint, errors, required, wide, value, onChange, whole, disabled }: Common & { value: number; onChange: (n: number) => void; whole?: boolean; disabled?: boolean }) {
  const [text, setText] = useState(Number.isFinite(value) ? String(value) : ''); const last = useRef(value);
  useEffect(() => { if (value !== last.current && !(Number.isNaN(value) && Number.isNaN(last.current))) { last.current = value; setText(Number.isFinite(value) ? String(value) : ''); } }, [value]);
  return <Field {...{ label, hint, errors, required, wide }}>{(f) => <input {...f} className="ctl num rtl:text-right" dir="ltr" disabled={disabled} inputMode={whole ? 'numeric' : 'decimal'} value={text} onChange={(e) => { const s = latin(e.target.value).replace(whole ? /\D/g : /[^\d.]/g, ''); setText(s); last.current = s === '' || s === '.' ? NaN : Number(s); onChange(last.current); }} />}</Field>;
}
export const SelectField = ({ label, hint, errors, required, wide, value, onChange, options, ...p }: Common & { value: string; onChange: (v: string) => void; options: [string, string][] } & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'>) => (
  <Field {...{ label, hint, errors, required, wide }}>{(f) => <select {...f} className="ctl" value={value} onChange={(e) => onChange(e.target.value)} {...p}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</Field>
);
const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
/** Always DD/MM/YYYY, whatever the browser language. The native picker is still one tap away. */
export function DateInput({ value, onChange, ...f }: { value: string; onChange: (v: string) => void; id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string; 'aria-label'?: string }) {
  const { t } = useI18n(); const [text, setText] = useState(value && isDate(value) ? dmy(value) : ''); const pick = useRef<HTMLInputElement>(null); const sent = useRef(value);
  useEffect(() => { if (value !== sent.current) { sent.current = value; setText(value && isDate(value) ? dmy(value) : ''); } }, [value]);
  const type = (raw: string) => {
    const s = latin(raw).replace(/[^\d/.-]/g, '').replace(/[.-]/g, '/'); const digits = s.replace(/\D/g, '');
    const shown = /^\d+$/.test(s) && digits.length > 2 ? [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join('/') : s.slice(0, 10); setText(shown);
    const m = shown.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); const v = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; const out = m ? (isDate(v) ? v : 'invalid') : shown ? 'invalid' : ''; sent.current = out; onChange(out);
  };
  return (
    <span className="relative block">
      <input {...f} className="ctl num pr-11 rtl:pr-3 rtl:pl-11 rtl:text-right" dir="ltr" inputMode="numeric" placeholder={t('DD/MM/YYYY')} value={text} onChange={(e) => type(e.target.value)} />
      <button type="button" aria-label={t('Open calendar')} className="absolute end-0.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded text-ink-2 hover:text-action max-md:size-11" onClick={() => { try { pick.current?.showPicker(); } catch { pick.current?.focus(); } }}><CalendarDays size={17} aria-hidden /></button>
      <input ref={pick} type="date" tabIndex={-1} aria-hidden className="pointer-events-none absolute bottom-0 end-2 size-0 opacity-0" value={isDate(value || '') ? value : ''} onChange={(e) => { if (e.target.value) onChange(e.target.value); }} />
    </span>
  );
}
export const DateField = ({ label, hint, errors, required, wide, value, onChange }: Common & { value: string; onChange: (v: string) => void }) => <Field {...{ label, hint, errors, required, wide }}>{(f) => <DateInput {...f} value={value} onChange={onChange} />}</Field>;
/** 24-hour HH:MM text, so the AM/PM of the browser language never shows. */
export function TimeField({ label, value, onChange, ...c }: Common & { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value); useEffect(() => setText(value), [value]);
  const done = () => { const d = latin(text).replace(/\D/g, ''); if (!d) { setText(''); onChange(''); return; } const s = d.length <= 2 ? `${d.padStart(2, '0')}00` : d.padStart(4, '0').slice(0, 4); const v = `${s.slice(0, 2)}:${s.slice(2)}`; if (Number(s.slice(0, 2)) < 24 && Number(s.slice(2)) < 60) { setText(v); onChange(v); } else { setText(value); } };
  return <Field label={label} {...c}>{(f) => <input {...f} className="ctl num rtl:text-right" dir="ltr" inputMode="numeric" placeholder="09:00" value={text} onChange={(e) => { setText(e.target.value); if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e.target.value)) onChange(e.target.value); }} onBlur={done} />}</Field>;
}
export const CheckField = ({ label, checked, onChange, hint }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: string }) => (
  <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2"><input type="checkbox" className="mt-1 size-4.5 accent-action" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span><span className="font-semibold">{label}</span>{hint && <span className="block text-sm text-ink-2">{hint}</span>}</span></label>
);
/** Searchable list for long choices such as clients and units. */
export function Picker({ label, options, value, onChange, multi, placeholder, ...c }: Common & { options: { id: string; label: string; note?: string }[]; value: string[]; onChange: (ids: string[]) => void; multi?: boolean; placeholder: string }) {
  const { t } = useI18n(); const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [hot, setHot] = useState(0); const box = useRef<HTMLDivElement>(null); const listId = useId();
  const hits = options.filter((o) => `${o.label} ${o.note ?? ''}`.toLowerCase().includes(q.toLowerCase())).slice(0, 60); const chosen = value.map((id) => options.find((o) => o.id === id)).filter((x) => !!x);
  const pick = (id: string) => { if (multi) onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]); else { onChange([id]); setOpen(false); } setQ(''); };
  return (
    <Field label={label} {...c}>{(f) => (
      <div ref={box} className="relative" onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) { setOpen(false); setQ(''); } }}>
        {multi && chosen.length > 0 && <div className="mb-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">{chosen.map((o) => <button key={o.id} type="button" onClick={() => pick(o.id)} aria-label={t('Remove {name}', { name: o.label })} className="inline-flex min-h-8 items-center gap-1 rounded-full bg-action-soft px-2.5 text-sm font-semibold text-action-dark"><bdi>{o.label}</bdi><X size={13} aria-hidden /></button>)}</div>}
        <input {...f} className="ctl" role="combobox" aria-expanded={open} aria-controls={listId} autoComplete="off" placeholder={placeholder} value={open ? q : multi ? '' : chosen[0]?.label ?? ''} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); setHot(0); }}
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHot(Math.min(hot + 1, hits.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHot(Math.max(0, hot - 1)); } else if (e.key === 'Enter' && open && hits[hot]) { e.preventDefault(); pick(hits[hot].id); } else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); } }} />
        {open && <ul id={listId} role="listbox" aria-label={label} className="absolute inset-x-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-ctl border border-line-strong bg-surface py-1 shadow-pop">
          {hits.map((o, i) => <li key={o.id} role="option" aria-selected={value.includes(o.id)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o.id)} className={cx('flex min-h-10 cursor-pointer items-center justify-between gap-3 px-3 py-1.5', i === hot ? 'bg-action-soft' : 'hover:bg-hover')}><span><bdi>{o.label}</bdi>{o.note && <span className="block text-[13px] text-ink-2">{o.note}</span>}</span>{value.includes(o.id) && <Check size={16} className="text-action" aria-hidden />}</li>)}
          {!hits.length && <li className="px-3 py-2 text-ink-2">{t('Nothing matches your search.')}</li>}
        </ul>}
      </div>
    )}</Field>
  );
}
export const SearchBox = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <label className="relative block min-w-0 grow sm:max-w-80"><span className="sr-only">{placeholder}</span><Search size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden /><input type="search" className="ctl ps-10" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>
);
export const FilterSelect = ({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) => (
  <label className="block"><span className="sr-only">{label}</span><select className="ctl w-auto max-w-full" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
);
export const Filters = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">{children}</div>;

/* ---------- dialogs ---------- */
const closers: (() => void)[] = [];
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null); const { t } = useI18n(); const id = useId();
  useEffect(() => { const d = ref.current!; d.showModal(); document.body.style.overflow = 'hidden'; closers.push(onClose); return () => { closers.pop(); if (!closers.length) document.body.style.overflow = ''; d.close(); }; }, []); // eslint-disable-line
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}
      className={cx('pop m-auto max-h-[92dvh] w-[calc(100%-24px)] overflow-visible rounded-panel border border-line-strong bg-surface p-0 shadow-pop max-md:mb-0 max-md:w-full max-md:max-w-full max-md:rounded-b-none', wide ? 'max-w-3xl' : 'max-w-xl')}>
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line py-2.5 ps-5 pe-3"><h2 id={id} className="text-lg font-bold">{title}</h2><IconButton label={t('Close')} icon={X} onClick={onClose} /></div>
        {children}
      </div>
    </dialog>
  );
}
/** Runs a business operation and shows its message next to the field it belongs to. */
export function ModalForm({ title, onClose, onSubmit, submit, children, wide, danger, cols = true }: { title: string; onClose: () => void; onSubmit: () => void | Promise<void>; submit: string; children: ReactNode; wide?: boolean; danger?: boolean; cols?: boolean }) {
  const { t } = useI18n(); const [error, setError] = useState<{ m: string; p: Params } | null>(null); const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose} wide={wide}>
      <FormCtx.Provider value={{ error: error?.m ?? null }}>
        <form noValidate className="flex min-h-0 flex-col" onSubmit={async (e) => { e.preventDefault(); e.stopPropagation(); if (busy) return; setBusy(true); setError(null); try { await onSubmit(); } catch (x) { if (x instanceof AppError) setError({ m: x.message, p: x.params }); else { console.error(x); setError({ m: 'Something went wrong. Nothing was saved. Try again.', p: {} }); } setBusy(false); } }}>
          <div className={cx('min-h-0 overflow-y-auto p-5', cols && 'grid content-start gap-4 sm:grid-cols-2')}>{children}</div>
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
            {error && <p role="alert" className="me-auto flex items-start gap-2 text-sm font-semibold text-bad"><CircleAlert size={17} className="mt-0.5 shrink-0" aria-hidden />{t(error.m, error.p)}</p>}
            <Button onClick={onClose}>{t('Cancel')}</Button><Button type="submit" variant={danger ? 'danger' : 'primary'} disabled={busy}>{submit}</Button>
          </div>
        </form>
      </FormCtx.Provider>
    </Modal>
  );
}
export function Confirm({ title, body, submit, onClose, onConfirm, danger = true }: { title: string; body: ReactNode; submit: string; onClose: () => void; onConfirm: () => void | Promise<void>; danger?: boolean }) {
  return <ModalForm title={title} submit={submit} onClose={onClose} danger={danger} cols={false} onSubmit={async () => { await onConfirm(); onClose(); }}><div className="text-ink-2">{body}</div></ModalForm>;
}

/* ---------- toasts ---------- */
let pushToast: (m: string, bad?: boolean) => void = () => {};
export const toast = (m: string, bad?: boolean) => pushToast(m, bad);
export function Toaster() {
  const [list, set] = useState<{ id: number; m: string; bad?: boolean }[]>([]);
  useEffect(() => { let n = 0; pushToast = (m, bad) => { const id = ++n; set((l) => [...l.slice(-2), { id, m, bad }]); setTimeout(() => set((l) => l.filter((x) => x.id !== id)), bad ? 8000 : 4500); }; }, []);
  return <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-3 bottom-4 z-50 flex flex-col items-center gap-2">{list.map((x) => <div key={x.id} className={cx('pop flex max-w-lg items-start gap-2 rounded-ctl px-4 py-3 font-semibold text-white shadow-pop', x.bad ? 'border border-bad-mark bg-bad-soft' : 'border border-navy-line bg-midnight')}>{x.bad ? <CircleAlert size={19} className="mt-0.5 shrink-0" aria-hidden /> : <Check size={19} className="mt-0.5 shrink-0 text-cyan" aria-hidden />}{x.m}</div>)}</div>;
}
/** For one-click actions outside a form: shows the reason in a toast if the operation refuses. */
export function useAct() {
  const { t } = useI18n();
  return (fn: () => void, done?: string, params?: Params) => { try { fn(); if (done) toast(t(done, params)); return true; } catch (e) { if (e instanceof AppError) toast(t(e.message, e.params), true); else { console.error(e); toast(t('Something went wrong. Nothing was saved. Try again.'), true); } return false; } };
}
export function useForm<F extends object>(init: F | (() => F)) { const [v, set] = useState<F>(init); return { v, set, bind: <K extends keyof F>(k: K) => ({ value: v[k], onChange: (x: F[K]) => set((o) => ({ ...o, [k]: x })) }) }; }

/* ---------- downloads ---------- */
export function download(name: string, content: string, mime: string) { const url = URL.createObjectURL(new Blob([content], { type: mime })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
/** Cells that start with = + - @ are quoted so a spreadsheet never runs them as formulas. Numbers stay numbers. */
export function csv(name: string, rows: (string | number)[][]) {
  const cell = (x: string | number) => { const s = typeof x === 'number' ? x.toFixed(2).replace(/\.00$/, '') : /^[=+\-@\t]/.test(x) ? `'${x}` : x; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  download(`${name}.csv`, `﻿${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`, 'text/csv;charset=utf-8');
}
