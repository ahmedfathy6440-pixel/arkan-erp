import { useState } from 'react';
import { Banknote, CalendarClock, CheckCheck, Clock3, FileWarning, IdCard, Landmark, Mail, MessageCircle, MoveRight, type LucideIcon } from 'lucide-react';
import { useAlerts, useCan } from '../App';
import { useI18n, type T } from '../i18n';
import { run, useDb } from '../api/store';
import { alertAct, normalizePhone, unsnooze, validPhone } from '../api/ops';
import type { Alert, AlertKind } from '../api/engine';
import { today } from '../api/dates';
import { useQuery } from '../router';
import { Badge, Button, CheckField, Code, cx, DateField, DateText, Empty, FilterSelect, LinkButton, Modal, ModalForm, Money, PageHead, Panel, SearchBox, Tabs, TextField, TextLink, toast, useAct, useForm } from '../ui/kit';
import { copyText, reminder, waLink } from './messages';

const ICON: Record<AlertKind, LucideIcon> = { contract_expiring: CalendarClock, contract_expired: FileWarning, installment_due: Banknote, installment_overdue: Banknote, cheque_due: Landmark, cheque_bounced: Landmark, license: FileWarning, employee_doc: IdCard };
export const whenText = (t: T, days: number) => days === 0 ? t('Today') : days === 1 ? t('Tomorrow') : days > 0 ? t('In {n} days', { n: days }) : days === -1 ? t('1 day late') : t('{n} days late', { n: -days });

export function AlertRow({ a }: { a: Alert }) {
  const { t, lang, name } = useI18n(); const s = useDb().settings; const act = useAct(); const can = useCan(); const [open, setOpen] = useState<'wa' | 'contact' | null>(null); const Icon = ICON[a.kind];
  const ref = { alertKey: a.key, clientId: a.client?.id ?? null, title: a.title, params: a.params };
  // The accountant reaches manual invoices; other roles open the client instead.
  const link = a.link.startsWith('/accounting') && !can('accounting') ? `/clients/${a.client?.id}` : a.link;
  const mail = async () => { const m = reminder(a, s, lang); const ok = await copyText(`${lang === 'ar' ? 'الموضوع' : 'Subject'}: ${m.subject}\n\n${m.body}`); toast(t(ok ? 'Email text copied. Paste it into your email.' : 'The browser did not allow copying.'), !ok); };
  return (
    <li className="flex gap-3 border-b border-line px-4 py-3 last:border-0" data-alert={a.key}>
      <span className={cx('mt-0.5 grid size-9 shrink-0 place-items-center rounded-ctl', a.severity === 'danger' ? 'bg-bad-soft text-bad' : a.severity === 'warning' ? 'bg-warn-soft text-warn' : 'bg-action-soft text-action-dark')}><Icon size={18} aria-hidden /></span>
      <div className="min-w-0 grow">
        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <div className="min-w-0"><p className="font-bold">{t(a.title)}{a.params.doc && <span className="font-semibold">: {t(a.params.doc)}</span>}</p><p className="text-ink-2"><TextLink to={link} className="text-ink!">{name(a.client ?? a.employee)}</TextLink>{a.params.units && <> &middot; <Code>{a.params.units.length > 34 ? `${a.params.units.slice(0, 34)}...` : a.params.units}</Code></>}</p></div>
          <div className="text-end max-sm:flex max-sm:w-full max-sm:gap-3 max-sm:text-start"><p className={cx('font-bold', a.severity === 'danger' ? 'text-bad' : a.severity === 'warning' ? 'text-warn' : 'text-ink')}>{whenText(t, a.days)}</p><p className="text-sm text-ink-2"><DateText d={a.date} />{a.amount !== null && <>&ensp;<Money n={a.amount} /></>}</p></div>
        </div>
        {(a.contacted || a.snoozedUntil) && <p className="mt-1 flex flex-wrap gap-2">{a.contacted && <Badge tone="ok">{t('Contacted on {date}', { date: a.contacted.date.split('-').reverse().join('/') })}</Badge>}{a.snoozedUntil && <Badge tone="idle">{t('Snoozed until {date}', { date: a.snoozedUntil.split('-').reverse().join('/') })}</Badge>}{a.contacted?.note && <span className="text-sm text-ink-2">{t(a.contacted.note)}</span>}</p>}
        <div className={'-ms-2 mt-1 flex flex-wrap [&>*]:px-2 max-sm:-ms-14 max-sm:grid max-sm:grid-cols-2 max-sm:[&>*]:justify-start max-sm:[&>*]:px-2'}>
          <Button small variant="ghost" icon={MessageCircle} onClick={() => setOpen('wa')}>{t('Send WhatsApp')}</Button>
          <Button small variant="ghost" icon={CheckCheck} onClick={() => setOpen('contact')}>{t('Mark as contacted')}</Button>
          {a.snoozedUntil ? <Button small variant="ghost" icon={Clock3} onClick={() => act(() => run('alerts', (d) => unsnooze(d, a.key)), 'The alert is active again')}>{t('Wake up')}</Button>
            : <Button small variant="ghost" icon={Clock3} onClick={() => act(() => run('alerts', (d) => alertAct(d, { ...ref, action: 'snoozed', note: '' })), 'Snoozed for 7 days. Find it in the Snoozed tab.')}>{t('Snooze 7 days')}</Button>}
          <Button small variant="ghost" icon={Mail} onClick={mail}>{t('Copy email text')}</Button>
          <LinkButton small variant="ghost" icon={MoveRight} to={link} className="[&>svg]:rtl:-scale-x-100">{t('Open')}</LinkButton>
        </div>
      </div>
      {open === 'wa' && <WhatsApp a={a} onClose={() => setOpen(null)} onSent={() => act(() => run('alerts', (d) => alertAct(d, { ...ref, action: 'contacted', note: 'WhatsApp message' })))} />}
      {open === 'contact' && <Contacted a={a} onClose={() => setOpen(null)} />}
    </li>
  );
}

function WhatsApp({ a, onClose, onSent }: { a: Alert; onClose: () => void; onSent: () => void }) {
  const { t, lang } = useI18n(); const s = useDb().settings; const [phone, setPhone] = useState(a.client?.phone ?? a.employee?.phone ?? ''); const [ml, setMl] = useState<'en' | 'ar'>(lang); const [text, setText] = useState(reminder(a, s, lang).body); const [log, setLog] = useState(true);
  const ok = validPhone(phone); const demo = normalizePhone(phone).startsWith('+97150000');
  return (
    <Modal title={t('WhatsApp reminder')} onClose={onClose}>
      <div className="space-y-4 overflow-y-auto p-5">
        <TextField label={t('Phone number')} value={phone} onChange={setPhone} dir="ltr" inputMode="tel" hint={ok ? (demo ? t('This is a demo number that reaches nobody. Type your own number to receive the message.') : undefined) : t('Enter a valid phone number, for example +971 50 123 4567.')} />
        <div><span className="mb-1 block text-sm font-semibold">{t('Message language')}</span><div className="flex gap-2" data-lang-switch>{(['en', 'ar'] as const).map((l) => <Button key={l} small aria-pressed={ml === l} variant={ml === l ? 'primary' : 'secondary'} onClick={() => { setMl(l); setText(reminder(a, s, l).body); }}>{l === 'en' ? 'English' : 'العربية'}</Button>)}</div></div>
        <label className="block"><span className="mb-1 block text-sm font-semibold">{t('Message, edit it as you like')}</span><textarea className="ctl min-h-60" dir={ml === 'ar' ? 'rtl' : 'ltr'} data-message value={text} onChange={(e) => setText(e.target.value)} /></label>
        <CheckField label={t('Mark this alert as contacted today')} checked={log} onChange={setLog} />
      </div>
      <div className="flex justify-end gap-2 border-t border-line px-5 py-3"><Button onClick={onClose}>{t('Cancel')}</Button>{ok && text.trim() ? <LinkButton external variant="primary" icon={MessageCircle} to={waLink(normalizePhone(phone), text)} onClick={() => { if (log) onSent(); setTimeout(onClose, 50); }}>{t('Open WhatsApp')}</LinkButton> : <Button variant="primary" disabled>{t('Open WhatsApp')}</Button>}</div>
    </Modal>
  );
}
function Contacted({ a, onClose }: { a: Alert; onClose: () => void }) {
  const { t } = useI18n(); const f = useForm({ date: today(), note: '' });
  return <ModalForm title={t('Mark as contacted')} submit={t('Save')} onClose={onClose} onSubmit={() => { run('alerts', (d) => alertAct(d, { alertKey: a.key, clientId: a.client?.id ?? null, title: a.title, params: a.params, action: 'contacted', ...f.v })); toast(t('Saved. The alert stays until the issue is solved.')); onClose(); }}>
    <DateField label={t('Date')} required {...f.bind('date')} errors={['The date cannot be in the future.']} /><TextField wide area label={t('Note')} placeholder={t('What did the client say?')} {...f.bind('note')} /></ModalForm>;
}

const GROUPS: Record<string, AlertKind[]> = { contracts: ['contract_expiring', 'contract_expired'], payments: ['installment_due', 'installment_overdue'], cheques: ['cheque_due', 'cheque_bounced'], documents: ['license', 'employee_doc'] };
export function AlertsPage() {
  const { t, name } = useI18n(); const all = useAlerts(); const [q, set] = useQuery(); const group = q.get('type') ?? ''; const tab = q.get('tab') ?? 'open'; const text = (q.get('q') ?? '').toLowerCase();
  const open = all.filter((a) => !a.snoozedUntil), snoozed = all.filter((a) => a.snoozedUntil);
  const rows = (tab === 'snoozed' ? snoozed : tab === 'waiting' ? open.filter((a) => !a.contacted) : open).filter((a) => (!group || GROUPS[group].includes(a.kind)) && (!text || `${name(a.client ?? a.employee)} ${a.client?.name ?? ''} ${a.params.units ?? ''} ${a.params.number ?? ''}`.toLowerCase().includes(text)));
  return (
    <>
      <PageHead title={t('Alerts')} sub={t('An alert leaves this list only when the issue is solved: renewed, paid, cleared or updated.')} />
      <Tabs label={t('Alerts')} value={tab} onChange={(x) => set({ tab: x === 'open' ? '' : x })} items={[{ id: 'open', label: t('Open alerts'), n: open.length }, { id: 'waiting', label: t('Not contacted yet'), n: open.filter((a) => !a.contacted).length }, { id: 'snoozed', label: t('Snoozed'), n: snoozed.length }]} />
      <Panel flush>
        <div className="flex flex-wrap gap-2 border-b border-line p-3"><SearchBox value={q.get('q') ?? ''} onChange={(v) => set({ q: v })} placeholder={t('Search by client or unit')} /><FilterSelect label={t('Alert type')} value={group} onChange={(v) => set({ type: v })} options={[['', t('All types')], ['contracts', t('Contracts')], ['payments', t('Payments')], ['cheques', t('Cheques')], ['documents', t('Licenses and documents')]]} /></div>
        {rows.length ? <ul>{rows.map((a) => <AlertRow key={a.key} a={a} />)}</ul> : <Empty title={t(tab === 'snoozed' ? 'Nothing is snoozed' : 'No alerts here')} body={t(tab === 'snoozed' ? 'Alerts you snooze wait here for 7 days, then return to the open list.' : 'Contracts, payments, cheques and licenses that need attention will appear here.')} />}
      </Panel>
    </>
  );
}
