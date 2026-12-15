import { useState } from 'react';
import { useI18n } from '../i18n';
import { cx } from './kit';

const compact = (n: number) => (Math.abs(n) >= 1000 ? `${Math.round(n / 100) / 10}k` : String(Math.round(n)));

/** Monthly bars. Values show on hover, tap or keyboard focus, and the same data sits in a table for screen readers. */
export function MonthBars({ months, values, label }: { months: string[]; values: number[]; label: string }) {
  const { month, money, t } = useI18n(); const [hot, setHot] = useState(values.length - 1);
  const top = Math.max(...values, 1); const step = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].map((x) => x * 1000).find((x) => top / x <= 4) ?? top / 4; const max = Math.ceil(top / step) * step;
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  return (
    <figure>
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><span className="text-ink-2">{month(months[hot], true)}</span><bdi className="num font-display text-lg font-bold">{money(values[hot])}</bdi></figcaption>
      <div className="flex gap-2">
        <div className="relative w-9 shrink-0 text-[12px] text-ink-2" style={{ height: 180 }} aria-hidden>{ticks.map((x) => <span key={x} className="num absolute end-0 translate-y-1/2 leading-none" dir="ltr" style={{ bottom: `${(x / max) * 100}%` }}>{compact(x)}</span>)}</div>
        <div className="min-w-0 grow">
          <div className="relative flex items-end gap-[3px] sm:gap-2" style={{ height: 180 }} role="group" aria-label={label}>
            {ticks.map((x) => <span key={x} className="pointer-events-none absolute inset-x-0 border-t border-line" style={{ bottom: `${(x / max) * 100}%` }} aria-hidden />)}
            {values.map((v, i) => (
              <button key={months[i]} type="button" aria-label={`${month(months[i], true)}: ${money(v)}`} onMouseEnter={() => setHot(i)} onFocus={() => setHot(i)} onClick={() => setHot(i)} className="relative flex h-full min-w-0 flex-1 items-end focus-visible:outline-offset-0">
                <span className={cx('block w-full rounded-t-[3px] transition-colors', i === hot ? 'bg-action' : 'bg-[#8cc3cd]')} style={{ height: `${Math.max(0.5, (Math.max(0, v) / max) * 100)}%` }} />
              </button>
            ))}
          </div>
          <div className="@container mt-1.5" aria-hidden><div className="flex gap-[3px] text-[12px] text-ink-2 sm:gap-2">{months.map((m, i) => <span key={m} className={cx('min-w-0 flex-1 text-center whitespace-nowrap', i % 3 !== (months.length - 1) % 3 && '@max-2xl:invisible', i === hot && 'font-bold text-ink')}><span className="inline-block @max-2xl:-mx-6">{month(m)}</span></span>)}</div></div>
        </div>
      </div>
      <table className="sr-only"><caption>{label}</caption><thead><tr><th>{t('Month')}</th><th>{t('Amount')}</th></tr></thead><tbody>{months.map((m, i) => <tr key={m}><td>{month(m, true)}</td><td>{money(values[i])}</td></tr>)}</tbody></table>
    </figure>
  );
}
