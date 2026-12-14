import { useRef } from 'react';
import { Download, Paperclip, Trash2 } from 'lucide-react';
import { useI18n } from '../i18n';
import { run, useDb } from '../api/store';
import { addFile, deleteFile, MAX_FILE } from '../api/ops';
import type { Perm } from '../api/permissions';
import type { FileRec } from '../api/types';
import { Button, DateText, IconButton, Panel, toast, useAct, useForm } from '../ui/kit';

const KINDS: Record<FileRec['ownerType'], string[]> = { contract: ['Contract PDF', 'Trade license', 'Passport', 'Emirates ID', 'Other'], client: ['Trade license', 'Passport', 'Emirates ID', 'Tax certificate', 'Other'], expense: ['Receipt', 'Other'], employee: ['Passport', 'Visa', 'Emirates ID', 'Labour card', 'Other'] };
const read = (f: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(f); });

export function FilesPanel({ ownerType, ownerId, perm, bare }: { ownerType: FileRec['ownerType']; ownerId: string; perm: Perm | null; bare?: boolean }) {
  const { t } = useI18n(); const files = useDb().files.filter((f) => f.ownerId === ownerId); const act = useAct(); const f = useForm({ kind: KINDS[ownerType][0] }); const input = useRef<HTMLInputElement>(null);
  const add = async (list: FileList | null) => { for (const file of list ?? []) { if (file.size > MAX_FILE) { toast(t('Files can be up to 4 MB.'), true); continue; } const data = await read(file); act(() => run(perm!, (d) => addFile(d, { ownerType, ownerId, docType: f.v.kind, name: file.name, mime: file.type || 'application/octet-stream', size: file.size, data })), 'File attached'); } if (input.current) input.current.value = ''; };
  const body = (
    <>
      {files.length ? <ul className="divide-y divide-line">{files.map((x) => <li key={x.id} className="flex items-center gap-3 py-2"><Paperclip size={17} className="shrink-0 text-ink-2" aria-hidden /><div className="min-w-0 grow"><bdi className="block truncate font-semibold">{x.name}</bdi><span className="text-sm text-ink-2">{t(x.docType)} &middot; <DateText d={x.createdAt} /></span></div>
        <a href={x.data} download={x.name} aria-label={t('Download {name}', { name: x.name })} className="grid size-11 place-items-center rounded-ctl text-action hover:bg-action-soft"><Download size={18} aria-hidden /></a>{perm && <IconButton label={t('Delete {name}', { name: x.name })} icon={Trash2} className="hover:bg-bad-soft hover:text-bad" onClick={() => act(() => run(perm, (d) => deleteFile(d, x.id)), 'File removed')} />}</li>)}</ul>
        : <p className="text-ink-2">{t('No files yet. Attach PDF or image files up to 4 MB.')}</p>}
      {perm && <div className="mt-3 flex flex-wrap gap-2"><select className="ctl w-auto" aria-label={t('File type')} {...{ value: f.v.kind }} onChange={(e) => f.set({ kind: e.target.value })}>{KINDS[ownerType].map((k) => <option key={k} value={k}>{t(k)}</option>)}</select><Button icon={Paperclip} onClick={() => input.current?.click()}>{t('Attach file')}</Button><input ref={input} type="file" multiple hidden accept="application/pdf,image/*" onChange={(e) => void add(e.target.files)} /></div>}
    </>
  );
  return bare ? body : <Panel title={t('Files')}>{body}</Panel>;
}
export function Activity({ entity, ids }: { entity: string; ids: string[] }) {
  const { t, name } = useI18n(); const db = useDb(); const rows = db.activity.filter((a) => a.entity === entity && ids.includes(a.entityId)).reverse().slice(0, 40);
  return <Panel title={t('Activity log')}>{rows.length ? <ol className="space-y-3">{rows.map((a) => { const u = db.users.find((x) => x.id === a.createdBy); return <li key={a.id} className="border-s-2 border-line ps-3"><p>{t(a.message, a.params)}</p><p className="text-sm text-ink-2"><DateText d={a.createdAt} /> &middot; {u ? name(u) : t('System')}</p></li>; })}</ol> : <p className="text-ink-2">{t('Nothing recorded yet.')}</p>}</Panel>;
}
