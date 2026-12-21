/**
 * The only file that knows where data lives. v1: one IndexedDB database in the browser.
 * v2: replace load / persist / run with calls to the backend. Screens and business rules do not change.
 */
import Dexie, { type Table } from 'dexie';
import { useSyncExternalStore } from 'react';
import { COLLECTIONS, type DB, type FileRec } from './types';
import { issueDueInvoices, need, setActor } from './ops';
import { emptyDb, seed } from './seed';
import { can, type Perm } from './permissions';
import { byId } from './engine';

class Store extends Dexie {
  kv!: Table<{ key: string; value: unknown }, string>;
  constructor() { super('arkan-erp'); this.version(1).stores({ kv: '&key' }); }
}
const disk = new Store();
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('arkan-erp');

let db: DB | null = null;
let session: string | null = null;
/** False in browsers that block storage. The app still works, but changes are lost on refresh. */
export let persistent = true;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export const getDb = () => db!;
export const useDb = () => useSyncExternalStore(subscribe, getDb);
export const useSession = () => { const d = useDb(); const id = useSyncExternalStore(subscribe, () => session); const u = byId(d.users, id); return u?.active ? u : null; };

async function readDisk(): Promise<DB | null> {
  const main = await disk.kv.get('db'); if (!main) return null;
  const files = await disk.kv.get('files');
  return { ...(main.value as DB), files: (files?.value as FileRec[]) ?? [] };
}
async function persist(next: DB, filesChanged: boolean) {
  if (!persistent) return;
  try {
    await disk.transaction('rw', disk.kv, async () => {
      await disk.kv.put({ key: 'db', value: { ...next, files: [] } });
      if (filesChanged) await disk.kv.put({ key: 'files', value: next.files });
    });
    channel?.postMessage('changed');
  } catch (e) { console.warn('Storage is not available', e); persistent = false; emit(); }
}
/** Files can be megabytes, so only the list is copied, never the content. */
const copy = (d: DB): DB => { const { files, ...rest } = d; return { ...structuredClone(rest), files: [...files] }; };

export async function load() {
  try { db = await readDisk(); } catch { persistent = false; }
  // Data from before real data was allowed is demo data: it is cleared once, so every browser starts empty.
  const fresh = !db?.settings?.dataMode;
  if (!db || fresh) db = emptyDb();
  else { const next = copy(db); setActor('system'); if (issueDueInvoices(next)) db = next; }
  try { session = localStorage.getItem('arkan-session'); } catch { /* private window */ }
  await persist(db, fresh);
  if (channel) channel.onmessage = async () => { const d = await readDisk(); if (d) { db = d; emit(); } };
  emit();
}

/** Runs one business operation as a transaction: all of it is saved, or none of it. */
export function run<T>(perm: Perm | 'self', fn: (draft: DB) => T): T {
  const user = byId(db!.users, session);
  need(user && (perm === 'self' || can(user.role, perm)), 'Your role does not allow this action.');
  setActor(user.id);
  const next = copy(db!);
  const before = next.files.length;
  const out = fn(next);
  const filesChanged = next.files.length !== before;
  db = next; emit(); void persist(next, filesChanged);
  return out;
}

/** Runs an operation on a copy and throws the copy away: shows what would happen before anything is saved. */
export function rehearse<T>(fn: (draft: DB) => T): T { setActor(session ?? 'system'); return fn(copy(db!)); }

export function login(email: string, password: string): boolean {
  const u = db!.users.find((x) => x.active && x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password);
  if (!u) return false;
  session = u.id; try { localStorage.setItem('arkan-session', u.id); } catch { /* session lasts until refresh */ }
  emit(); return true;
}
export function logout() { session = null; try { localStorage.removeItem('arkan-session'); } catch { /* nothing stored */ } emit(); }

/** Resetting keeps the same person signed in, by email, because seeded ids change every time. */
async function replace(next: DB) {
  const email = byId(db!.users, session)?.email;
  db = next; session = next.users.find((u) => u.email === email && u.active)?.id ?? null;
  try { if (session) localStorage.setItem('arkan-session', session); else localStorage.removeItem('arkan-session'); } catch { /* ignore */ }
  emit(); await persist(next, true);
}
/** Puts back the data as it was, used to undo an import. */
export function restore(prev: DB) { need(byId(db!.users, session)?.role === 'owner', 'Your role does not allow this action.'); db = prev; emit(); void persist(prev, true); }
/** Loads data from a private link and signs the owner in. */
export async function openShared(data: DB, id: string) {
  need(data?.settings && COLLECTIONS.every((c) => Array.isArray(data[c])), 'This is not a valid Arkan ERP export file. Nothing was changed.');
  await replace({ ...data, settings: { ...data.settings, sharedId: id } }); const u = db!.users.find((x) => x.role === 'owner' && x.active); if (u) login(u.email, u.password);
}
export const resetDemo = () => replace(seed());
export const clearAll = () => replace(emptyDb());
export const exportJson = () => JSON.stringify({ app: 'arkan-erp', version: 1, exportedAt: new Date().toISOString(), data: db });
export async function importJson(text: string) {
  let parsed: { app?: string; version?: number; data?: DB };
  try { parsed = JSON.parse(text); } catch { parsed = {}; }
  const d = parsed.data;
  const valid = parsed.app === 'arkan-erp' && parsed.version === 1 && d && typeof d.settings === 'object'
    && COLLECTIONS.every((c) => Array.isArray(d[c]) && d[c].every((r) => r && typeof r.id === 'string')) && d.users.some((u) => u.role === 'owner' && u.active);
  need(valid, 'This is not a valid Arkan ERP export file. Nothing was changed.');
  await replace(d!);
}
