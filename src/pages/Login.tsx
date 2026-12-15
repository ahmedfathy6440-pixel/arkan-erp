import { useState } from 'react';
import { ArrowRight, CircleAlert, Languages } from 'lucide-react';
import { useI18n } from '../i18n';
import { login, useDb } from '../api/store';
import { ROLE_ABOUT, ROLE_NAME } from '../api/permissions';
import { activeUnits, unitStatusMap } from '../api/engine';
import { Logo } from '../App';
import { VERSION } from '../update';
import { Button, cx, TextField } from '../ui/kit';

const DEMO = ['owner@demo', 'manager@demo', 'accounts@demo', 'reception@demo', 'staff@demo'];

export function Login() {
  const { t, lang, setLang } = useI18n(); const db = useDb(); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [bad, setBad] = useState(false);
  const s = db.settings; const demo = DEMO.map((e) => db.users.find((u) => u.email === e && u.active && u.password === 'demo123')).filter((u) => !!u);
  const map = unitStatusMap(db); const desks = activeUnits(db, 'ejari').slice(0, 120); const used = desks.filter((d) => map.get(d.id)!.status !== 'free').length;
  const enter = (e: string, p: string) => setBad(!login(e, p));
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="on-navy relative flex flex-col justify-between gap-8 bg-midnight px-6 py-7 text-mist md:px-12 lg:py-12">
        <div className="flex items-start justify-between"><Logo className="h-14 w-auto md:h-20" />
          <button type="button" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} className="inline-flex min-h-11 items-center gap-2 rounded-ctl border border-navy-line px-3 font-semibold hover:border-cyan hover:text-white lg:hidden" data-lang-switch><Languages size={17} aria-hidden />{lang === 'en' ? 'العربية' : 'English'}</button></div>
        {desks.length > 0 && <div className="max-lg:hidden">
          <div className="grid max-w-[560px] grid-cols-[repeat(20,minmax(0,1fr))] gap-1.5" aria-hidden>{desks.map((d) => { const st = map.get(d.id)!.status; return <span key={d.id} className={cx('aspect-square rounded-[3px]', st === 'free' ? 'border border-navy-line' : st === 'occupied' ? 'bg-cyan/75' : 'bg-gold')} />; })}</div>
          <p className="mt-5 text-mist-dim">{t('{used} of {total} Ejari desks are taken today. Gold desks need a renewal call.', { used, total: desks.length })}</p>
        </div>}
        <div><h1 className="font-display text-2xl leading-tight font-bold text-white md:text-[34px]">{lang === 'ar' ? s.centerNameAr : s.centerName}</h1><p className="mt-2 max-w-md md:text-lg">{t('Every desk, contract and renewal of the center in one place.')}</p></div>
      </section>
      <section className="flex flex-col justify-center bg-surface px-6 py-8 md:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center justify-between gap-4"><h2 className="text-xl font-bold">{t('Sign in')}</h2><Button variant="ghost" icon={Languages} className="max-lg:hidden" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} data-lang-switch>{lang === 'en' ? 'العربية' : 'English'}</Button></div>
          {demo.length > 0 && <><p className="mb-2 text-ink-2">{t('Choose an account to enter. The password for all of them is demo123.')}</p>
            <ul className="mb-7 divide-y divide-line overflow-hidden rounded-panel border border-line-strong">{demo.map((u) => (
              <li key={u.id}><button type="button" onClick={() => enter(u.email, 'demo123')} className="group flex min-h-15 w-full items-center justify-between gap-3 px-4 py-2 text-start transition-colors hover:bg-action-soft focus-visible:-outline-offset-2"><span><span className="block font-bold">{t(ROLE_NAME[u.role])}</span><span className="block text-sm text-ink-2">{t(ROLE_ABOUT[u.role])}</span></span><span className="flex items-center gap-2 text-sm text-ink-2"><bdi className="max-sm:hidden">{u.email}</bdi><ArrowRight size={17} className="flip text-action" aria-hidden /></span></button></li>))}</ul></>}
          <form noValidate onSubmit={(e) => { e.preventDefault(); enter(email, password); }} className="space-y-4">
            <TextField label={t('Email')} type="email" autoComplete="username" value={email} onChange={setEmail} dir="ltr" /><TextField label={t('Password')} type="password" autoComplete="current-password" value={password} onChange={setPassword} dir="ltr" />
            {bad && <p role="alert" className="flex gap-2 font-semibold text-bad"><CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />{t('The email or password is not correct. Check them and try again.')}</p>}
            <Button type="submit" variant="primary" className="w-full">{t('Sign in')}</Button>
          </form>
          <p className="mt-6 text-sm text-ink-2">{t(db.settings.dataMode === 'demo' ? 'Test version. All data is invented and stays in this browser.' : 'Test version. Data is saved in this browser only. Export a copy from Settings to keep it safe.')}</p><p className="mt-1 text-sm text-ink-2">{t('Version')} <bdi className="num" dir="ltr">{VERSION}</bdi></p>
        </div>
      </section>
    </div>
  );
}
