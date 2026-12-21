import { useEffect, useState } from 'react';
import { useI18n } from './i18n';
import { getDb, openShared } from './api/store';
import type { DB } from './api/types';
import { Logo } from './App';
import { Button, Empty } from './ui/kit';

/**
 * A private link: #/open/<key>. The data sits on the public site encrypted (AES-256-GCM) and only the key in the link
 * opens it. The part of an address after # is never sent to a server, so the key stays between the people who have the link.
 */
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function fetchShared(key: string): Promise<{ id: string; data: DB }> {
  const raw = bytes(key); const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', raw))].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
  const r = await fetch(`./data/${id}.bin`, { cache: 'no-store' }); if (!r.ok) throw new Error(`not found ${r.status}`);
  const box = new Uint8Array(await r.arrayBuffer()); const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const text = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.slice(0, 12) }, k, box.slice(12))); return { id, data: JSON.parse(text) as DB };
}
const leave = () => { window.history.replaceState(null, '', `${window.location.pathname}#/`); window.dispatchEvent(new HashChangeEvent('hashchange')); };

export function OpenShared({ link }: { link: string }) {
  const { t, setLang } = useI18n(); const [got, setGot] = useState<{ id: string; data: DB } | null>(null); const [bad, setBad] = useState(false); const mine = getDb();
  const use = async (x: { id: string; data: DB }) => { await openShared(x.data, x.id); leave(); };
  // The center works in Arabic, so a first visit through this link starts in Arabic.
  useEffect(() => { try { if (!localStorage.getItem('arkan-lang')) setLang('ar'); } catch { /* keeps English */ } }, []); // eslint-disable-line
  useEffect(() => { let on = true; fetchShared(link).then(async (x) => {
    if (!on) return; const db = getDb();
    if (db.settings.sharedId === x.id) leave(); // opened before: keep everything entered since then
    else if (!db.units.length && !db.clients.length && !db.contracts.length && !db.employees.length && !db.expenses.length) await use(x);
    else setGot(x);
  }).catch((e) => { console.warn(e); if (on) setBad(true); }); return () => { on = false; }; }, [link]); // eslint-disable-line
  return (
    <main className="grid min-h-dvh content-center justify-items-center gap-6 px-6 text-center"><Logo className="h-16 w-auto" />
      {bad ? <Empty title={t('This link does not open')} body={t('Check that the whole link was copied and that the internet is working, then try again.')} action={<Button variant="primary" onClick={() => window.location.reload()}>{t('Try again')}</Button>} />
        : got ? <div className="max-w-md"><h1 className="text-xl font-bold">{t('This device already has data')}</h1><p className="mt-2 text-ink-2">{t('It has {n} clients and {m} contracts. The link has {x} clients and {y} contracts. Which one do you want to use?', { n: mine.clients.length, m: mine.contracts.length, x: got.data.clients.length, y: got.data.contracts.length })}</p>
          <div className="mt-5 grid gap-2"><Button variant="primary" onClick={() => void use(got)}>{t('Use the data in the link')}</Button><Button onClick={leave}>{t('Keep what is on this device')}</Button></div><p className="mt-3 text-sm text-ink-2">{t('Using the link replaces what is on this device. This cannot be undone.')}</p></div>
          : <p role="status" className="text-lg font-semibold">{t('Opening the center data')}</p>}
    </main>
  );
}
