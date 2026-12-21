import { Component, createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BarChart3, Bell, Building2, CalendarCheck, FileSpreadsheet, FileText, Languages, LayoutDashboard, LogOut, Menu, Search, Settings as Cog, Users, Wallet, X, type LucideIcon } from 'lucide-react';
import mark from './ui/mark.png';
import { useI18n } from './i18n';
import { can as allowed, ROLE_NAME, type Perm } from './api/permissions';
import { logout, persistent, useDb, useSession } from './api/store';
import { alerts as computeAlerts, unitCodes, type Alert } from './api/engine';
import type { User } from './api/types';
import { go, href, usePath } from './router';
import { Button, cx, Empty, LinkButton, Toaster } from './ui/kit';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { AlertsPage } from './pages/Alerts';
import { UnitsPage } from './pages/Units';
import { ContractPage, ContractsPage } from './pages/Contracts';
import { ClientPage, ClientsPage } from './pages/Clients';
import { AccountingPage } from './pages/Accounting';
import { ReportsPage } from './pages/Reports';
import { EmployeePage, HrPage } from './pages/Hr';
import { Portal } from './pages/Portal';
import { SettingsPage } from './pages/Settings';
import { PrintPage } from './pages/Print';
import { ExcelPage } from './pages/Excel';
import { OpenShared } from './share';
import { UpdateBanner, VERSION } from './update';

/* ---------- current user ---------- */
const UserCtx = createContext<User>(null!);
export const useUser = () => useContext(UserCtx);
export const useCan = () => { const u = useUser(); return (p: Perm) => allowed(u.role, p); };
const AlertCtx = createContext<Alert[]>([]);
/** Computed once per data change and shared by the bell, the dashboard and the alerts page. */
export const useAlerts = () => useContext(AlertCtx);

export const Logo = ({ className }: { className?: string }) => { const s = useDb().settings; const { t } = useI18n(); return <img src={s.logo || mark} alt={t('Arkan Business Center')} className={className} />; };

const NAV: { path: string; label: string; icon: LucideIcon; perm: Perm }[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard' }, { path: '/alerts', label: 'Alerts', icon: Bell, perm: 'alerts' },
  { path: '/units', label: 'Units', icon: Building2, perm: 'units.view' }, { path: '/contracts', label: 'Contracts', icon: FileText, perm: 'contracts.view' },
  { path: '/clients', label: 'Clients', icon: Users, perm: 'clients.view' }, { path: '/accounting', label: 'Accounting', icon: Wallet, perm: 'accounting' },
  { path: '/reports', label: 'Reports', icon: BarChart3, perm: 'reports' }, { path: '/hr', label: 'Staff', icon: CalendarCheck, perm: 'attendance' }, { path: '/excel', label: 'Excel', icon: FileSpreadsheet, perm: 'settings' }, { path: '/settings', label: 'Settings', icon: Cog, perm: 'settings' },
];

function route(path: string): { el: ReactNode; perm: Perm | Perm[] } | null {
  const [p] = path.split('?'); const [, a = '', b, c] = p.split('/');
  switch (a) {
    case '': return { el: <Dashboard />, perm: 'dashboard' };
    case 'alerts': return { el: <AlertsPage />, perm: 'alerts' };
    case 'units': return { el: <UnitsPage />, perm: 'units.view' };
    case 'contracts': return { el: b ? <ContractPage key={b} id={b} /> : <ContractsPage />, perm: 'contracts.view' };
    case 'clients': return { el: b ? <ClientPage key={b} id={b} /> : <ClientsPage />, perm: 'clients.view' };
    case 'accounting': return { el: <AccountingPage tab={b || 'invoices'} focus={c} />, perm: 'accounting' };
    case 'reports': return { el: <ReportsPage tab={b || 'pl'} />, perm: 'reports' };
    case 'hr': return b === 'employees' && c ? { el: <EmployeePage key={c} id={c} />, perm: 'hr' } : { el: <HrPage tab={b} />, perm: ['hr', 'attendance'] };
    case 'excel': return { el: <ExcelPage />, perm: 'settings' };
    case 'settings': return { el: <SettingsPage tab={b || 'center'} />, perm: 'settings' };
  }
  return null;
}

export function App() {
  const user = useSession(); const path = usePath(); const db = useDb();
  const list = useMemo(() => (user && user.role !== 'employee' ? computeAlerts(db).filter((a) => a.kind !== 'employee_doc' || allowed(user.role, 'hr')) : []), [db, user]);
  if (path.startsWith('/open/')) return <><OpenShared link={path.slice(6)} /><Toaster /></>;
  if (!user) return <><Login /><Toaster /><UpdateBanner /></>;
  return (
    <UserCtx.Provider value={user}><AlertCtx.Provider value={list}>
      {path.startsWith('/print/') ? <PrintPage path={path} /> : <Shell path={path} />}
      <Toaster /><UpdateBanner />
    </AlertCtx.Provider></UserCtx.Provider>
  );
}

function Shell({ path }: { path: string }) {
  const { t, lang, setLang, name } = useI18n(); const user = useUser(); const can = useCan(); const s = useDb().settings; const alerts = useAlerts(); const [open, setOpen] = useState(false); const main = useRef<HTMLElement>(null); const base = path.split('?')[0]; const first = useRef(true);
  useEffect(() => { setOpen(false); if (first.current) { first.current = false; return; } window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }); }, [base]);
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [open]);
  const live = alerts.filter((a) => !a.snoozedUntil).length;
  const portal = user.role === 'employee';
  const items = portal ? [{ path: '/', label: 'My workspace', icon: CalendarCheck }] : NAV.filter((n) => can(n.perm) || (n.path === '/hr' && can('hr')));
  const r = route(path); const ok = r && (Array.isArray(r.perm) ? r.perm.some(can) : can(r.perm));
  return (
    <div className="min-h-dvh lg:ps-58">
      <a href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }} className="sr-only z-50 rounded bg-surface px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:start-2 focus:top-2">{t('Skip to content')}</a>
      {open && <button type="button" aria-label={t('Close menu')} className="fixed inset-0 z-30 bg-midnight/55 lg:hidden" onClick={() => setOpen(false)} />}
      <aside id="nav" className={cx('on-navy fixed inset-y-0 start-0 z-40 flex w-58 flex-col border-e border-line bg-midnight text-mist transition-transform duration-200', !open && 'max-lg:invisible max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full')}>
        <div className="flex items-center justify-between px-4 pt-4 pb-5"><a href={href('/')} className="block"><Logo className="h-11 w-auto" /><span className="mt-1.5 block text-[13px] font-semibold text-white">{lang === 'ar' ? s.centerNameAr : s.centerName}</span></a><button type="button" aria-label={t('Close menu')} className="grid size-11 place-items-center rounded-ctl hover:bg-navy lg:hidden" onClick={() => setOpen(false)}><X size={20} /></button></div>
        <nav aria-label={t('Main menu')} className="grow overflow-y-auto px-2"><ul className="space-y-0.5">{items.map((n) => {
          const on = n.path === '/' ? base === '/' : base.startsWith(n.path);
          return <li key={n.path}><a href={href(n.path)} aria-current={on ? 'page' : undefined} className={cx('relative flex min-h-11 items-center gap-3 rounded-ctl px-3 font-semibold transition-colors', on ? 'bg-navy-line/70 text-white' : 'hover:bg-navy hover:text-white')}>
            {on && <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-cyan" aria-hidden />}<n.icon size={19} className={on ? 'text-cyan' : ''} aria-hidden /><span className="grow">{t(n.label)}</span>{n.path === '/alerts' && live > 0 && <span className="num rounded-full bg-gold px-2 text-[13px] font-bold text-midnight">{live}</span>}</a></li>;
        })}</ul></nav>
        <div className="border-t border-navy-line p-3"><div className="px-1 pb-2"><div className="font-semibold text-white">{name(user)}</div><div className="text-[13px] text-mist-dim">{t(ROLE_NAME[user.role])}</div></div>
          <button type="button" onClick={() => { go('/'); logout(); }} className="flex min-h-11 w-full items-center gap-3 rounded-ctl px-1 font-semibold hover:bg-navy hover:text-white"><LogOut size={18} className="flip" aria-hidden />{t('Sign out')}</button><p className="px-1 pt-2 text-[12px] text-mist-dim">{t('Version')} <bdi className="num" dir="ltr">{VERSION}</bdi></p></div>
      </aside>
      <header className="sticky top-0 z-20 flex min-h-15 items-center gap-2 border-b border-line bg-surface px-4 md:px-6">
        <button type="button" aria-label={t('Open menu')} aria-expanded={open} aria-controls="nav" className="-ms-2 grid size-11 place-items-center rounded-ctl hover:bg-hover lg:hidden" onClick={() => setOpen(true)}><Menu size={22} aria-hidden /></button>
        {portal ? <span className="grow" /> : <GlobalSearch />}
        <Button variant="ghost" icon={Languages} onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} aria-label={lang === 'en' ? 'التبديل إلى العربية' : 'Switch to English'} className="ms-auto max-md:px-2"><span lang={lang === 'en' ? 'ar' : 'en'} data-lang-switch className="max-sm:sr-only">{lang === 'en' ? 'العربية' : 'English'}</span></Button>
        {!portal && <a href={href('/alerts')} aria-label={t('{n} open alerts', { n: live })} title={t('Alerts')} className="relative grid size-11 place-items-center rounded-ctl hover:bg-hover"><Bell size={20} aria-hidden />{live > 0 && <span data-testid="bell" className="num absolute end-0.5 top-0.5 min-w-5 rounded-full bg-bad-mark px-1 text-center text-[12px] leading-5 font-bold text-on-action">{live}</span>}</a>}
        <UserMenu />
      </header>
      {!persistent && <p className="bg-warn-soft px-6 py-2 font-semibold text-warn">{t('This browser blocks storage, so changes will be lost when you refresh. Use a normal window instead of a private one.')}</p>}
      <main id="main" ref={main} tabIndex={-1} className="mx-auto max-w-[1440px] px-4 py-5 outline-none md:px-6 md:py-6">
        <Boundary key={base}>{portal ? <Portal /> : !r ? <Empty title={t('This page does not exist')} body={t('The link may be old or mistyped.')} action={<LinkButton to="/">{t('Go to the dashboard')}</LinkButton>} /> : ok ? r.el : <Empty title={t('You do not have access to this page')} body={t('Your role does not include it. Sign in with another demo account to see it.')} action={<LinkButton to="/">{t('Go to the dashboard')}</LinkButton>} />}</Boundary>
      </main>
    </div>
  );
}

function UserMenu() {
  const { t, name } = useI18n(); const u = useUser(); const [open, setOpen] = useState(false); const box = useRef<HTMLDivElement>(null); const can = useCan();
  return (
    <div ref={box} className="relative max-sm:hidden" onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false); }} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} className="flex min-h-11 items-center gap-2 rounded-ctl px-2 hover:bg-hover"><span className="grid size-8 place-items-center rounded-full bg-midnight text-sm font-bold text-cyan" aria-hidden>{name(u).slice(0, 1)}</span><span className="text-start leading-tight max-xl:sr-only"><span className="block text-sm font-semibold">{name(u)}</span><span className="block text-[12.5px] text-ink-2">{t(ROLE_NAME[u.role])}</span></span></button>
      {open && <div className="pop absolute end-0 z-30 mt-1 w-60 rounded-ctl border border-line bg-surface p-1 shadow-pop"><div className="border-b border-line px-3 py-2"><div className="font-semibold">{name(u)}</div><bdi className="text-sm text-ink-2">{u.email}</bdi></div>
        {can('settings') && <a href={href('/settings')} onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3 rounded px-3 font-semibold hover:bg-hover"><Cog size={17} aria-hidden />{t('Settings')}</a>}
        <button type="button" onClick={() => { go('/'); logout(); }} className="flex min-h-11 w-full items-center gap-3 rounded px-3 font-semibold hover:bg-hover"><LogOut size={17} className="flip" aria-hidden />{t('Sign out')}</button></div>}
    </div>
  );
}

function GlobalSearch() {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [hot, setHot] = useState(0); const box = useRef<HTMLDivElement>(null);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase(); if (s.length < 2) return []; const has = (...x: (string | undefined)[]) => x.some((y) => y?.toLowerCase().includes(s));
    const out: { to: string; label: string; note: string; kind: string }[] = [];
    if (can('clients.view')) db.clients.filter((c) => has(c.name, c.nameAr, c.contact, c.contactAr, c.phone, c.licenseNo)).slice(0, 5).forEach((c) => out.push({ to: `/clients/${c.id}`, label: name(c), note: t(c.contact), kind: 'Client' }));
    if (can('contracts.view')) db.contracts.filter((c) => has(c.number, c.ejariNo, unitCodes(db, c))).reverse().slice(0, 5).forEach((c) => out.push({ to: `/contracts/${c.id}`, label: c.number, note: `${unitCodes(db, c)}, ${name(db.clients.find((x) => x.id === c.clientId))}`, kind: 'Contract' }));
    if (can('accounting')) db.invoices.filter((i) => has(i.number)).slice(-5).forEach((i) => out.push({ to: `/print/invoice/${i.id}`, label: i.number, note: name(db.clients.find((x) => x.id === i.clientId)), kind: 'Invoice' }));
    if (can('hr')) db.employees.filter((e) => has(e.name, e.nameAr)).slice(0, 3).forEach((e) => out.push({ to: `/hr/employees/${e.id}`, label: name(e), note: t(e.title), kind: 'Employee' }));
    return out;
  }, [q, db, t]); // eslint-disable-line
  const visit = (to: string) => { setOpen(false); setQ(''); go(to); };
  return (
    <div ref={box} className="relative min-w-0 grow md:max-w-md" onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <Search size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden />
      <input type="search" role="combobox" aria-expanded={open && q.length > 1} aria-controls="search-hits" aria-label={t('Search clients, contracts, units')} className="ctl border-line bg-sunken ps-10" placeholder={t('Search clients, contracts, units')} value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); setHot(0); }}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setHot(Math.min(hot + 1, hits.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHot(Math.max(hot - 1, 0)); } else if (e.key === 'Enter' && hits[hot]) visit(hits[hot].to); else if (e.key === 'Escape') setOpen(false); }} />
      {open && q.trim().length > 1 && <ul id="search-hits" role="listbox" aria-label={t('Search results')} className="pop absolute inset-x-0 z-30 mt-1 max-h-96 overflow-y-auto rounded-ctl border border-line bg-surface py-1 shadow-pop max-sm:-start-12 max-sm:end-[-8rem]">
        {hits.map((h, i) => <li key={h.to} role="option" aria-selected={i === hot} onMouseDown={(e) => e.preventDefault()} onClick={() => visit(h.to)} className={cx('flex min-h-12 cursor-pointer items-center justify-between gap-3 px-3 py-1.5', i === hot ? 'bg-action-soft' : 'hover:bg-hover')}><span className="min-w-0"><bdi className="block truncate font-semibold">{h.label}</bdi><bdi className="block truncate text-sm text-ink-2">{h.note}</bdi></span><span className="shrink-0 text-[13px] text-ink-2">{t(h.kind)}</span></li>)}
        {!hits.length && <li className="px-3 py-3 text-ink-2">{t('Nothing matches your search.')}</li>}</ul>}
    </div>
  );
}

/** One broken screen must not take the whole app down. */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: Error) { console.error(e); }
  render() { return this.state.failed ? <Broken retry={() => this.setState({ failed: false })} /> : this.props.children; }
}
function Broken({ retry }: { retry: () => void }) { const { t } = useI18n(); return <Empty title={t('This screen could not be shown')} body={t('Your data is safe. Try again, or go back to the dashboard.')} action={<span className="inline-flex gap-2"><Button variant="primary" onClick={retry}>{t('Try again')}</Button><LinkButton to="/">{t('Go to the dashboard')}</LinkButton></span>} />; }
