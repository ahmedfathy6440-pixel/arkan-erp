import { useMemo, useState } from 'react';
import { Banknote, FileSpreadsheet, Mail, MessageCircle, Pencil, Phone, Plus } from 'lucide-react';
import { DeleteButton } from './Delete';
import { useAlerts, useCan } from '../App';
import { useI18n } from '../i18n';
import { run, useDb } from '../api/store';
import { deleteClient, saveClient, type ClientInput } from '../api/ops';
import { byId, contractStatus, receivables, totals, unitCodes } from '../api/engine';
import { diffDays, today } from '../api/dates';
import { go, useQuery } from '../router';
import {
  Badge, Button, Code, DateField, DateText, Empty, Facts, FilterSelect, LinkButton, ModalForm, Money, PageHead, Panel, SearchBox, SelectField, Stat, StatStrip, Status, Table, TextField, TextLink, toast, useForm,
} from '../ui/kit';
import { AlertRow } from './Alerts';
import { DeletePayment, METHOD, PaymentForm } from './Money';
import { Activity, FilesPanel } from './Files';
import { waLink } from './messages';

const NATIONS = ['United Arab Emirates', 'Bahrain', 'Bangladesh', 'China', 'Egypt', 'France', 'Germany', 'India', 'Iran', 'Iraq', 'Italy', 'Jordan', 'Kuwait', 'Lebanon', 'Morocco', 'Nepal', 'Oman', 'Pakistan', 'Palestine', 'Philippines', 'Russia', 'Saudi Arabia', 'Sri Lanka', 'Sudan', 'Syria', 'Tunisia', 'Turkey', 'Ukraine', 'United Kingdom', 'United States', 'Yemen', 'Other country'];

/** Shows the expiry state in words as well as colour. */
export function Expiry({ d }: { d: string }) {
  const { t } = useI18n(); const n = d ? diffDays(today(), d) : 999;
  return <span className="inline-flex items-center gap-2"><DateText d={d} />{n < 0 ? <Badge tone="bad">{t('Expired')}</Badge> : n <= 30 ? <Badge tone="warn">{t('Expiring soon')}</Badge> : null}</span>;
}

export function ClientsPage() {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const [q, set] = useQuery(); const text = (q.get('q') ?? '').toLowerCase(); const show = q.get('show') ?? ''; const [add, setAdd] = useState(false);
  const data = useMemo(() => db.clients.map((c) => ({ c, tot: totals(receivables(db, { clientId: c.id })), units: db.contracts.filter((k) => k.clientId === c.id && k.stored === 'live').flatMap((k) => k.unitIds).length })), [db]);
  const rows = data.filter(({ c, tot, units }) => (!text || `${c.name} ${c.nameAr} ${c.contact} ${c.contactAr} ${c.phone} ${c.licenseNo}`.toLowerCase().includes(text))
    && (!show || (show === 'overdue' ? tot.overdue > 0 : show === 'license' ? !!c.licenseExpiry && diffDays(today(), c.licenseExpiry) <= 30 : units === 0)));
  return (
    <>
      <PageHead title={t('Clients')} sub={t('{n} clients shown', { n: rows.length })}>{can('settings') && <LinkButton icon={FileSpreadsheet} to="/excel">{t('Import from Excel')}</LinkButton>}{can('clients.edit') && <Button variant="primary" icon={Plus} onClick={() => setAdd(true)}>{t('Add client')}</Button>}</PageHead>
      <Panel flush>
        <div className="flex flex-wrap gap-2 border-b border-line p-3"><SearchBox value={q.get('q') ?? ''} onChange={(v) => set({ q: v })} placeholder={t('Search name, contact, phone or license')} />
          <FilterSelect label={t('Show')} value={show} onChange={(v) => set({ show: v })} options={[['', t('All clients')], ['overdue', t('With overdue payments')], ['license', t('License ending or expired')], ['none', t('Without an active contract')]]} /></div>
        <Table label={t('Clients')} rows={rows} rowKey={(r) => r.c.id} initialSort={['name', 1]} empty={<Empty title={t('No clients to show')} body={t(text || show ? 'Change the search or the filter to see more clients.' : 'Add a client, then create their first contract.')} action={can('clients.edit') ? <Button icon={Plus} onClick={() => setAdd(true)}>{t('Add client')}</Button> : undefined} />} cols={[
          { key: 'name', head: t('Company'), sort: (r) => name(r.c), cell: (r) => <TextLink to={`/clients/${r.c.id}`} className="block min-w-44"><bdi>{name(r.c)}</bdi></TextLink> },
          { key: 'contact', head: t('Contact person'), sort: (r) => t(r.c.contact), cell: (r) => <span className="whitespace-nowrap">{t(r.c.contact)}</span> }, { key: 'phone', head: t('Phone'), cell: (r) => <Code>{r.c.phone}</Code> },
          { key: 'lic', head: t('License expiry'), sort: (r) => r.c.licenseExpiry, cell: (r) => <Expiry d={r.c.licenseExpiry} /> }, { key: 'units', head: t('Units'), sort: (r) => r.units, end: true, cell: (r) => <span className="num">{r.units}</span> },
          { key: 'bal', head: t('Open balance'), sort: (r) => r.tot.balance, end: true, cell: (r) => <Money n={r.tot.balance} /> }, { key: 'due', head: t('Overdue'), sort: (r) => r.tot.overdue, end: true, cell: (r) => (r.tot.overdue ? <Money n={r.tot.overdue} tone="bad" /> : '-') },
          { key: 'x', head: t('Actions'), end: true, cell: (r) => <DeleteButton name={name(r.c)} body="The client and their files are removed. Delete their contracts and invoices first." perm="contracts.manage" onDelete={(d) => deleteClient(d, r.c.id)} /> },
        ]} />
      </Panel>
      {add && <ClientForm onClose={() => setAdd(false)} onSaved={(id) => go(`/clients/${id}`)} />}
    </>
  );
}

const BLANK: ClientInput = { name: '', nameAr: '', contact: '', contactAr: '', phone: '+971 ', email: '', licenseNo: '', licenseExpiry: '', trn: '', nationality: NATIONS[0], notes: '' };
export function ClientForm({ id, onClose, onSaved }: { id?: string; onClose: () => void; onSaved?: (id: string) => void }) {
  const { t } = useI18n(); const c = byId(useDb().clients, id);
  const f = useForm<ClientInput>(() => (c ? { name: c.name, nameAr: c.nameAr, contact: c.contact, contactAr: c.contactAr, phone: c.phone, email: c.email, licenseNo: c.licenseNo, licenseExpiry: c.licenseExpiry, trn: c.trn, nationality: c.nationality, notes: c.notes } : BLANK));
  return (
    <ModalForm wide title={t(c ? 'Edit client' : 'Add client')} submit={t('Save client')} onClose={onClose} onSubmit={() => { const x = run('clients.edit', (d) => saveClient(d, { ...f.v, phone: /\d{5}/.test(f.v.phone) ? f.v.phone : '' }, id, !!c && !c.phone)); toast(t('Client saved')); onClose(); onSaved?.(x.id); }}>
      <TextField label={t('Company name')} required {...f.bind('name')} errors={['Enter the company name.', 'A client with this name already exists.']} /><TextField label={t('Company name in Arabic')} dir="rtl" {...f.bind('nameAr')} />
      <TextField label={t('Contact person')} required {...f.bind('contact')} errors={['Enter the contact person.']} /><TextField label={t('Contact person in Arabic')} dir="rtl" {...f.bind('contactAr')} />
      <TextField label={t('Phone')} required {...f.bind('phone')} type="tel" inputMode="tel" dir="ltr" errors={['Enter a valid phone number, for example +971 50 123 4567.']} hint={t('WhatsApp reminders go to this number.')} />
      <TextField label={t('Email')} {...f.bind('email')} type="email" dir="ltr" errors={['Enter a valid email address.']} />
      <TextField label={t('Trade license number')} {...f.bind('licenseNo')} dir="ltr" /><DateField label={t('License expiry')} {...f.bind('licenseExpiry')} errors={['Enter a valid date.']} />
      <TextField label={t('TRN (tax number)')} {...f.bind('trn')} dir="ltr" inputMode="numeric" errors={['A TRN has 15 digits.']} hint={t('15 digits. Leave empty if not registered for VAT.')} />
      <SelectField label={t('Nationality of signatory')} {...f.bind('nationality')} options={NATIONS.map((n) => [n, t(n)])} /><TextField wide area label={t('Notes')} {...f.bind('notes')} />
    </ModalForm>
  );
}

export function ClientPage({ id }: { id: string }) {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const c = byId(db.clients, id); const alerts = useAlerts().filter((a) => a.client?.id === id); const [dlg, setDlg] = useState<'edit' | 'delete' | 'pay' | null>(null);
  if (!c) return <Empty title={t('This client no longer exists')} body={t('It may have been deleted.')} action={<LinkButton to="/clients">{t('All clients')}</LinkButton>} />;
  const tot = totals(receivables(db, { clientId: id })); const contracts = db.contracts.filter((x) => x.clientId === id).sort((a, b) => b.start.localeCompare(a.start));
  const pays = db.payments.filter((p) => p.clientId === id).sort((a, b) => b.date.localeCompare(a.date)); const invoices = db.invoices.filter((i) => i.clientId === id).sort((a, b) => b.date.localeCompare(a.date));
  const acts = db.alertActions.filter((a) => a.clientId === id).reverse(); const units = contracts.filter((x) => x.stored === 'live').map((x) => unitCodes(db, x)).join(', ');
  return (
    <>
      <PageHead back="/clients" backLabel={t('All clients')} title={<bdi>{name(c)}</bdi>} sub={<span className="flex flex-wrap gap-x-4"><span>{t(c.contact)}</span>
        {c.phone && <a className="inline-flex items-center gap-1.5 text-action hover:underline" href={`tel:${c.phone}`}><Phone size={15} aria-hidden /><Code>{c.phone}</Code></a>}{c.email && <a className="inline-flex items-center gap-1.5 text-action hover:underline" href={`mailto:${c.email}`}><Mail size={15} aria-hidden /><bdi>{c.email}</bdi></a>}</span>}>
        {can('contracts.create') && <LinkButton variant="primary" icon={Plus} to={`/contracts?new=1&client=${id}`}>{t('New contract')}</LinkButton>}
        {tot.balance > 0 && can('payments') && <Button icon={Banknote} variant={can('contracts.create') ? 'secondary' : 'primary'} onClick={() => setDlg('pay')}>{t('Record payment')}</Button>}
        {c.phone && <LinkButton external icon={MessageCircle} to={waLink(c.phone, '')}>{t('WhatsApp')}</LinkButton>}
        {can('clients.edit') && <Button icon={Pencil} onClick={() => setDlg('edit')}>{t('Edit')}</Button>}
        <DeleteButton big name={name(c)} body="The client and their files are removed. Delete their contracts and invoices first." perm="contracts.manage" onDelete={(d) => deleteClient(d, id)} after={() => go('/clients')} />
      </PageHead>
      <StatStrip cols="grid-cols-2 lg:grid-cols-4">
        <Stat label={t('Open balance')} value={<Money n={tot.balance} />} /><Stat label={t('Overdue')} value={<Money n={tot.overdue} />} tone={tot.overdue ? 'bad' : undefined} /><Stat label={t('Paid so far')} value={<Money n={tot.paid} />} />
        <Stat label={t('Units now')} value={<Code className="block truncate">{units || '-'}</Code>} />
      </StatStrip>
      <div className="grid items-start gap-5 xl:grid-cols-[1.9fr_1fr]">
        <div className="grid min-w-0 gap-5">
          {alerts.length > 0 && <Panel flush title={t('Needs attention')}><ul>{alerts.map((a) => <AlertRow key={a.key} a={a} />)}</ul></Panel>}
          <Panel flush title={t('Contracts')}><Table label={t('Contracts')} rows={contracts} rowKey={(x) => x.id} empty={<Empty title={t('No contracts yet')} body={t('Create the first contract to start tracking rent and renewals.')} />} cols={[
            { key: 'n', head: t('Contract'), cell: (x) => <TextLink to={`/contracts/${x.id}`}><Code>{x.number}</Code></TextLink> }, { key: 'u', head: t('Units'), cell: (x) => <Code className="block max-w-52 truncate">{unitCodes(db, x)}</Code> },
            { key: 's', head: t('Start date'), cell: (x) => <DateText d={x.start} /> }, { key: 'e', head: t('End date'), cell: (x) => <DateText d={x.end} /> }, { key: 'r', head: t('Rent'), end: true, cell: (x) => x.rent ? <Money n={x.rent} /> : <span className="text-sm text-warn">{t('Not entered')}</span> }, { key: 'st', head: t('Status'), cell: (x) => <Status s={contractStatus(db, x)} /> },
          ]} /></Panel>
          <Panel flush title={t('Invoices')}><Table page={10} label={t('Invoices')} rows={invoices} rowKey={(x) => x.id} empty={<p className="px-4 py-5 text-ink-2">{t('No invoices yet.')}</p>} cols={[
            { key: 'n', head: t('Number'), cell: (x) => <TextLink to={`/print/invoice/${x.id}`}><Code>{x.number}</Code></TextLink> }, { key: 'd', head: t('Date'), cell: (x) => <DateText d={x.date} /> }, { key: 't', head: t('Type'), cell: (x) => t(x.type === 'credit' ? 'Credit note' : 'Tax invoice') },
            { key: 'a', head: t('Total with VAT'), end: true, cell: (x) => <Money n={x.type === 'credit' ? -x.total : x.total} /> },
          ]} /></Panel>
          <Panel flush title={t('Payments received')}><Table page={10} label={t('Payments received')} rows={pays} rowKey={(p) => p.id} empty={<p className="px-4 py-5 text-ink-2">{t('No payments recorded yet.')}</p>} cols={[
            { key: 'no', head: t('Receipt'), cell: (p) => <TextLink to={`/print/receipt/${p.id}`}><Code>{p.receiptNo}</Code></TextLink> }, { key: 'd', head: t('Date'), cell: (p) => <DateText d={p.date} /> }, { key: 'm', head: t('Method'), cell: (p) => t(METHOD[p.method]) },
            { key: 'a', head: t('Amount'), end: true, cell: (p) => <Money n={p.amount} strong /> }, { key: 's', head: t('Status'), cell: (p) => <Status s={p.status} /> }, { key: 'x', head: t('Actions'), end: true, cell: (p) => <DeletePayment p={p} /> },
          ]} /></Panel>
        </div>
        <div className="grid min-w-0 gap-5">
          <Panel title={t('Company details')} className="[&_dl]:xl:grid-cols-1!"><Facts items={[[t('Trade license number'), <Code>{c.licenseNo || '-'}</Code>], [t('License expiry'), <Expiry d={c.licenseExpiry} />], [t('TRN (tax number)'), <Code>{c.trn || '-'}</Code>], [t('Nationality of signatory'), t(c.nationality)], [t('Notes'), c.notes]]} /></Panel>
          <FilesPanel ownerType="client" ownerId={id} perm={can('clients.edit') ? 'clients.edit' : null} />
          <Panel title={t('Alert history')}>{acts.length ? <ol className="space-y-3">{acts.map((a) => <li key={a.id} className="border-s-2 border-line ps-3"><p><span className="font-semibold">{t(a.action === 'contacted' ? 'Contacted' : 'Snoozed')}</span>: {t(a.title)}{a.note && `. ${t(a.note)}`}</p><p className="text-sm text-ink-2"><DateText d={a.date} /> &middot; {name(byId(db.users, a.createdBy))}</p></li>)}</ol> : <p className="text-ink-2">{t('Calls, messages and snoozes for this client will be listed here.')}</p>}</Panel>
          <Activity entity="client" ids={[id]} />
        </div>
      </div>
      {dlg === 'edit' && <ClientForm id={id} onClose={() => setDlg(null)} />}
      {dlg === 'pay' && <PaymentForm clientId={id} contractId={null} onClose={() => setDlg(null)} />}
    </>
  );
}
