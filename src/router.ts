import { useSyncExternalStore } from 'react';
/** Hash routes work on any static host without server rewrites, and every record has a link that can be shared. */
const get = () => window.location.hash.slice(1) || '/';
const sub = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); };
export const usePath = () => useSyncExternalStore(sub, get);
export const go = (p: string) => { window.location.hash = p; };
export const href = (p: string) => `#${p}`;
/** Filters live in the URL, so Back returns to the same list. */
export function useQuery(): [URLSearchParams, (patch: Record<string, string>) => void] {
  const path = usePath(); const [base, q = ''] = path.split('?'); const params = new URLSearchParams(q);
  return [params, (patch) => {
    const n = new URLSearchParams(get().split('?')[1] ?? ''); for (const [k, v] of Object.entries(patch)) if (v) n.set(k, v); else n.delete(k);
    const s = n.toString(); window.history.replaceState(null, '', `#${base}${s ? `?${s}` : ''}`); window.dispatchEvent(new HashChangeEvent('hashchange'));
  }];
}
