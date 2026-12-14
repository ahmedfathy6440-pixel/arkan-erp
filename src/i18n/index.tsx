import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AR } from './ar';
import { useDb } from '../api/store';
import { dmy } from '../api/dates';

export type Lang = 'en' | 'ar';
export type Params = Record<string, string | number>;
export type T = (key: string, params?: Params) => string;

interface I18n {
  lang: Lang; setLang: (l: Lang) => void; t: T;
  /** Text typed by people or stored in English: shows the Arabic version when one exists. */
  money: (n: number) => string; num: (n: number) => string; date: (d: string | null | undefined) => string; month: (m: string, long?: boolean) => string;
  name: (x: { name: string; nameAr?: string } | undefined) => string; count: (n: number, one: string, many: string) => string;
}
const Ctx = createContext<I18n>(null!);
export const useI18n = () => useContext(Ctx);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
/** Test hook: every key that was shown in Arabic mode without a translation. */
const missing = ((window as unknown as { __missing?: Set<string> }).__missing = new Set<string>());

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>(() => { try { return localStorage.getItem('arkan-lang') === 'ar' ? 'ar' : 'en'; } catch { return 'en'; } });
  const db = useDb();
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = lang === 'ar' ? 'نظام أركان' : 'Arkan ERP'; }, [lang]);
  const names = useMemo(() => {
    const m = new Map<string, string>();
    for (const x of [...db.clients, ...db.employees, ...db.users]) if (x.nameAr) m.set(x.name, x.nameAr);
    for (const c of db.clients) if (c.contactAr) m.set(c.contact, c.contactAr);
    return m;
  }, [db.clients, db.employees, db.users]);

  const value = useMemo<I18n>(() => {
    const ar = lang === 'ar';
    const word = (s: string) => (ar ? AR[s] ?? names.get(s) ?? s : s);
    const t: T = (key, params) => {
      if (ar && key && !(key in AR) && !names.has(key) && /[A-Za-z]{2}/.test(key)) missing.add(key);
      let s = word(key);
      if (params) for (const k of Object.keys(params)) s = s.replaceAll(`{${k}}`, word(String(params[k])));
      return s;
    };
    return {
      lang, t,
      setLang: (l) => { set(l); try { localStorage.setItem('arkan-lang', l); } catch { /* not remembered */ } },
      money: (n) => (ar ? `${fmt.format(n)} د.إ` : `AED ${fmt.format(n)}`), num: (n) => whole.format(n), date: dmy,
      month: (m, long) => { const [y, mo] = m.split('-').map(Number); const n = word(MONTHS[mo - 1]); return long ? `${n} ${y}` : ar ? n : n.slice(0, 3); },
      name: (x) => (x ? (ar && x.nameAr) || x.name : '-'),
      // Arabic has its own dual and plural forms; "label: number" reads correctly for any count.
      count: (n, one, many) => (ar ? `${word(many)}: ${n}` : `${n} ${n === 1 ? one : many}`),
    };
  }, [lang, names]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
