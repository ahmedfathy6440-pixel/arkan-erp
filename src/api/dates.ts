/** Plain calendar-date helpers. Dates are stored as YYYY-MM-DD strings in local time, so no timezone drift. */
const p = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const nowTime = () => { const d = new Date(); return `${p(d.getHours())}:${p(d.getMinutes())}`; };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const addMonths = (s: string, n: number) => {
  const d = parse(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d);
};
/** b - a in whole days */
export const diffDays = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
export const monthOf = (s: string) => s.slice(0, 7);
export const monthStart = (m: string) => `${m}-01`;
export const monthEnd = (m: string) => { const [y, mo] = m.split('-').map(Number); return iso(new Date(y, mo, 0)); };
export const shiftMonth = (m: string, n: number) => monthOf(addMonths(`${m}-01`, n));
export const lastMonths = (n: number, from = monthOf(today())) => Array.from({ length: n }, (_, i) => shiftMonth(from, i - n + 1));
export const dmy = (s: string | null | undefined) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '-');
export const datesBetween = (a: string, b: string) => { const out: string[] = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };
export const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s;
