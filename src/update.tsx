import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useI18n } from './i18n';

/** The script file name changes with every published version, so comparing it tells whether this page is old. */
const mine = () => [...document.scripts].map((s) => s.src).find((s) => /\/assets\/index-[\w-]+\.js$/.test(s))?.split('/').pop();
async function newer(): Promise<string | null> {
  const current = mine(); if (!current) return null; // dev server
  try {
    const html = await (await fetch(`./?check=${Date.now()}`, { cache: 'no-store' })).text();
    const live = html.match(/index-[\w-]+\.js/)?.[0];
    return live && live !== current ? live : null;
  } catch { return null; } // offline: keep working on this version
}
/** Build time in UAE time, shown so people can tell which version they have. */
export const VERSION = new Date(__BUILD__).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', '');

/** Nobody is in the middle of typing or filling a form, so reloading cannot lose anything. Saved data is never touched. */
const idle = () => !document.querySelector('dialog[open]') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');
/** Loads the new version by itself, once per version, so a browser that keeps serving the old page cannot loop. */
function autoLoad(live: string): boolean {
  try { if (sessionStorage.getItem('arkan-updated') === live) return false; sessionStorage.setItem('arkan-updated', live); } catch { return false; }
  window.location.replace(`${window.location.pathname}?v=${live.slice(6, 14)}${window.location.hash}`); // a new address skips the browser cache
  return true;
}

/** Checks on opening, every minute, and whenever the page comes back to the front. */
export function UpdateBanner() {
  const { t } = useI18n(); const [ready, setReady] = useState(false);
  useEffect(() => {
    const check = async () => { const live = await newer(); if (!live) return; if (idle() && autoLoad(live)) return; setReady(true); };
    const onShow = () => { if (document.visibilityState === 'visible') void check(); };
    void check(); const timer = setInterval(check, 60_000); document.addEventListener('visibilitychange', onShow); window.addEventListener('focus', onShow);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onShow); window.removeEventListener('focus', onShow); };
  }, []);
  if (!ready) return null;
  return (
    <div role="status" className="no-print on-navy pop fixed inset-x-3 top-3 z-[60] mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-panel bg-midnight px-4 py-3 text-white shadow-pop">
      <span className="font-semibold">{t('A newer version of the system is ready. Your data stays as it is.')}</span>
      <button type="button" onClick={() => window.location.reload()} className="inline-flex min-h-11 items-center gap-2 rounded-ctl bg-cyan px-4 font-bold text-midnight hover:bg-white"><RefreshCw size={17} aria-hidden />{t('Update now')}</button>
    </div>
  );
}
