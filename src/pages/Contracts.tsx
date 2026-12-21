import { useMemo, useState, type ReactNode } from 'react';
import { Ban, Banknote, FileSpreadsheet, FileText, Landmark, Pencil, Plus, Printer, RefreshCw } from 'lucide-react';
import { DeleteButton } from './Delete';
import { useCan } from '../App';
import { useI18n } from '../i18n';
import { run, useDb } from '../api/store';
import * as ops from '../api/ops';
import { byId, contractChain, contractStatus, depositHeld, freeUnits, r2, receivables, sum, totals, unitCodes, chequeState, type Receivable } from '../api/engine';
import type { Contract, PaymentPlan, PayMethod, UnitType } from '../api/types';
import { addDays, addMonths, diffDays, isDate, today } from '../api/dates';
import { go, useQuery } from '../router';
import {
  Badge, Button, CheckField, Code, DateField, DateText, Empty, Facts, FilterSelect, LinkButton, ModalForm, Money, NumberField, PageHead, Panel, Picker, SearchBox, SelectField, Stat,
  StatStrip, Status, Table, TextField, TextLink, toast, useAct, useForm, type Column,
} from '../ui/kit';
import { TYPE_LABEL } from './Dashboard';
import { Activity, FilesPanel } from './Files';
import { ClientForm } from './Clients';
import { BANKS, DeletePayment, ChequeActions, ChequeForm, METHOD, PaymentForm, PLAN, zero } from './Money';

const RENTABLE = ['ejari', 'office', 'dedicated', 'flexi'] as const;
const NO_FILTERS = { q: '', type: '', status: '', days: '', overdue: '' };

/* ---------- list ---------- */
export function ContractsPage() {
  const { t, name, money } = useI18n(); const db = useDb(); const can = useCan(); const [q, set] = useQuery();
  const g = (k: string) => q.get(k) ?? ''; const text = g('q').toLowerCase(); const d0 = today();
  const data = useMemo(() => db.contracts.map((c) => ({ c, client: byId(db.clients, c.clientId), status: contractStatus(db, c), units: unitCodes(db, c), tot: totals(receivables(db, { contractId: c.id })) })), [db]);
  type R = (typeof data)[number];
  const rows = data.filter(({ c, client, status, units, tot }) =>
    (!g('type') || c.type === g('type'))
    && (g('status') === 'all' || (g('status') ? status === g('status') : !['renewed', 'terminated'].includes(status) || !!text || (!!g('overdue') && tot.overdue > 0)))
    && (!g('days') || (c.stored === 'live' && c.end >= d0 && diffDays(d0, c.end) <= Number(g('days'))))
    && (!g('overdue') || tot.overdue > 0)
    && (!text || `${c.number} ${units} ${c.ejariNo} ${client?.name} ${client?.nameAr}`.toLowerCase().includes(text)));
  const cols: Column<R>[] = [
    { key: 'number', head: t('Contract'), sort: (r) => r.c.number, cell: (r) => <TextLink to={`/contracts/${r.c.id}`}><Code>{r.c.number}</Code></TextLink> },
    { key: 'client', head: t('Client'), sort: (r) => name(r.client), cell: (r) => <bdi className="block min-w-44">{name(r.client)}</bdi> },
    { key: 'type', head: t('Type'), sort: (r) => r.c.type, cell: (r) => <span className="whitespace-nowrap">{t(TYPE_LABEL[r.c.type])}</span> },
    { key: 'units', head: t('Units'), sort: (r) => r.units, cell: (r) => <Code>{r.c.unitIds.length > 2 ? `${r.units.split(', ').slice(0, 2).join(', ')} +${r.c.unitIds.length - 2}` : r.units}</Code> },
    { key: 'end', head: t('Ends'), sort: (r) => r.c.end, cell: (r) => <DateText d={r.c.end} /> },
    { key: 'status', head: t('Status'), sort: (r) => r.status, cell: (r) => <Status s={r.status} /> },
    { key: 'rent', head: t('Rent'), sort: (r) => r.c.rent, end: true, cell: (r) => r.c.rent ? <Money n={r.c.rent} /> : <span className="text-sm whitespace-nowrap text-warn">{t('Not entered')}</span> },
    { key: 'due', head: t('Overdue'), sort: (r) => r.tot.overdue, end: true, cell: (r) => (r.tot.overdue ? <Money n={r.tot.overdue} tone="bad" /> : '-') },
    { key: 'x', head: t('Actions'), end: true, cell: (r) => <DeleteButton name={r.c.number} body="Use this for a contract entered by mistake. The contract, its schedule, cheques and invoices are removed and the unit becomes free. Delete its payments first. To end a real contract, use Terminate instead." perm="contracts.manage" onDelete={(d) => ops.deleteContract(d, r.c.id)} /> },
  ];
  const filtered = Object.keys(NO_FILTERS).some((k) => g(k)); const overdue = sum(rows, (r) => r.tot.overdue);
  const create = <Button variant="primary" icon={Plus} onClick={() => set({ new: '1' })}>{t('New contract')}</Button>;
  return (
    <>
      <PageHead title={t('Contracts')} sub={overdue ? t('{n} contracts shown, {amount} overdue', { n: rows.length, amount: money(overdue) }) : t('{n} contracts shown', { n: rows.length })}>{can('settings') && <LinkButton icon={FileSpreadsheet} to="/excel">{t('Import from Excel')}</LinkButton>}{can('contracts.create') && create}</PageHead>
      <Panel flush>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <SearchBox value={g('q')} onChange={(v) => set({ q: v })} placeholder={t('Search number, client or unit')} />
          <FilterSelect label={t('Type')} value={g('type')} onChange={(v) => set({ type: v })} options={[['', t('All types')], ...RENTABLE.map((x): [string, string] => [x, t(TYPE_LABEL[x])])]} />
          <FilterSelect label={t('Status')} value={g('status')} onChange={(v) => set({ status: v })} options={[['', t('Current contracts')], ['all', t('All statuses')], ['active', t('Active')], ['expiring', t('Expiring soon')], ['expired', t('Expired')], ['draft', t('Draft')], ['renewed', t('Renewed')], ['terminated', t('Terminated')]]} />
          <FilterSelect label={t('Ending within')} value={g('days')} onChange={(v) => set({ days: v })} options={[['', t('Any end date')], ...[7, 14, 30, 60, 90].map((n): [string, string] => [String(n), t('Ends within {n} days', { n })])]} />
          <Button aria-pressed={!!g('overdue')} variant={g('overdue') ? 'primary' : 'secondary'} onClick={() => set({ overdue: g('overdue') ? '' : '1' })}>{t('Overdue only')}</Button>
          {filtered && <Button variant="ghost" onClick={() => set(NO_FILTERS)}>{t('Clear filters')}</Button>}
        </div>
        <Table label={t('Contracts')} rows={rows} cols={cols} rowKey={(r) => r.c.id} initialSort={['end', 1]} empty={filtered
          ? <Empty title={t('No contracts match')} body={t('Change or clear the filters to see more contracts.')} action={<Button onClick={() => set(NO_FILTERS)}>{t('Clear filters')}</Button>} />
          : <Empty title={t('No contracts yet')} body={t('Create the first contract to start tracking rent and renewals.')} action={can('contracts.create') ? create : undefined} />} />
      </Panel>
      {g('new') && can('contracts.create') && <ContractForm unitId={g('unit')} clientId={g('client')} onClose={() => set({ new: '', unit: '', client: '' })} />}
    </>
  );
}

/* ---------- create and renew ---------- */
export function ContractForm({ unitId, clientId, renew, onClose }: { unitId?: string; clientId?: string; renew?: Contract; onClose: () => void }) {
  const { t, name, date } = useI18n(); const db = useDb(); const unit = byId(db.units, unitId); const [newClient, setNewClient] = useState(false);
  const f = useForm(() => {
    const common = { ejariNo: '', notes: '', firstCheque: '', bank: BANKS[0], draft: false, deposit: 0 };
    if (renew) {
      const start = addDays(renew.end, 1); const months = ops.contractMonths(renew.start, renew.end);
      return { ...common, client: [renew.clientId], type: renew.type, units: renew.unitIds, months: String([1, 3, 6, 12, 24].includes(months) ? months : 12), start, end: addDays(addMonths(start, months), -1), rent: renew.rent || NaN, plan: renew.plan, cheques: renew.plan === 'pdc' ? renew.installmentsCount : 4 };
    }
    const type: UnitType = unit && unit.type !== 'meeting' ? unit.type : 'ejari'; const start = today();
    return { ...common, client: clientId ? [clientId] : [] as string[], type, units: unit ? [unit.id] : [] as string[], months: '12', start, end: addDays(addMonths(start, 12), -1), rent: unit?.priceYearly ?? NaN, plan: 'one' as PaymentPlan, cheques: 4 };
  });
  const v = f.v; const datesOk = isDate(v.start) && isDate(v.end) && v.end > v.start;
  const free = useMemo(() => (datesOk ? freeUnits(db, v.type, v.start, v.end) : []), [db, v.type, v.start, v.end, datesOk]);
  const listPrice = (ids: string[], months: number) => {
    const u = ids.map((id) => byId(db.units, id)).filter((x) => !!x);
    return u.length ? r2(sum(u, (x) => (months >= 12 ? (x.priceYearly * months) / 12 : x.priceMonthly * months))) : NaN;
  };
  const setTerm = (start: string, months: string) => { const m = Number(months); f.set({ ...v, start, months, ...(m && isDate(start) ? { end: addDays(addMonths(start, m), -1) } : {}), ...(renew || !m ? {} : { rent: listPrice(v.units, m) }) }); };
  const rows = datesOk && v.rent > 0 ? ops.schedule({ start: v.start, end: v.end, rent: v.rent, plan: v.plan, chequeCount: zero(v.cheques) || 1 }, db.settings.vatRate) : [];
  const submit = () => {
    const input: ops.ContractInput = {
      clientId: v.client[0] ?? '', type: v.type, unitIds: v.units, start: v.start, end: v.end, rent: zero(v.rent), plan: v.plan, chequeCount: zero(v.cheques), deposit: zero(v.deposit), ejariNo: v.ejariNo,
      notes: v.notes, draft: v.draft, firstChequeNo: v.plan === 'pdc' ? v.firstCheque : '', chequeBank: v.bank,
    };
    const c = run('contracts.create', (d) => (renew ? ops.renewContract(d, renew.id, input) : ops.createContract(d, input)));
    toast(t(renew ? 'Contract renewed. The old alert is closed.' : v.draft ? 'Draft saved' : 'Contract created')); onClose(); go(`/contracts/${c.id}`);
  };
  const unitOptions = [...free, ...v.units.filter((id) => !free.some((u) => u.id === id)).map((id) => byId(db.units, id)!)].map((u) => ({ id: u.id, label: u.code }));
  const held = renew ? depositHeld(db, renew) : 0;
  return (
    <>
      <ModalForm wide title={renew ? t('Renew contract {number}', { number: renew.number }) : t('New contract')} submit={t(renew ? 'Renew contract' : v.draft ? 'Save draft' : 'Create contract')} onClose={onClose} onSubmit={submit}>
        {renew ? (
          <div className="sm:col-span-2"><Facts items={[[t('Client'), name(byId(db.clients, renew.clientId))], [t('Units'), <Code>{unitCodes(db, renew)}</Code>], [t('Old contract ends'), <DateText d={renew.end} />]]} /></div>
        ) : <>
          <div className="sm:col-span-2">
            <Picker label={t('Client')} required placeholder={t('Search clients')} value={v.client} onChange={(client) => f.set({ ...v, client })} options={db.clients.map((c) => ({ id: c.id, label: name(c), note: c.licenseNo ? t('License {number}', { number: c.licenseNo }) : undefined }))} errors={['Choose a client.']} />
            <Button small variant="ghost" icon={Plus} className="-ms-3 mt-1" onClick={() => setNewClient(true)}>{t('Add a new client')}</Button>
          </div>
          <SelectField label={t('Unit type')} value={v.type} onChange={(x) => f.set({ ...v, type: x as UnitType, units: [], rent: NaN })} options={RENTABLE.map((x) => [x, t(TYPE_LABEL[x])])} />
          <Picker multi label={t('Units')} required placeholder={t('{n} free in this period', { n: free.length })} value={v.units} onChange={(units) => f.set({ ...v, units, rent: listPrice(units, Number(v.months) || (datesOk ? ops.contractMonths(v.start, v.end) : 12)) })} options={unitOptions} errors={['Choose at least one unit.', 'Unit {code} is held by contract {number} in this period.']} />
        </>}
        <SelectField label={t('Duration')} value={v.months} onChange={(m) => setTerm(v.start, m)} options={[...[1, 3, 6, 12, 24].map((m): [string, string] => [String(m), m === 1 ? t('1 month') : t('{n} months', { n: m })]), ['0', t('Custom dates')]]} /><span className="max-sm:hidden" />
        <DateField label={t('Start date')} required value={v.start} onChange={(s) => setTerm(s, v.months)} errors={['Enter a valid start and end date.', 'The renewal must start after the old contract started.']} />
        <DateField label={t('End date')} required value={v.end} onChange={(end) => f.set({ ...v, end, months: '0' })} errors={['The end date must be after the start date.']} />
        <NumberField label={t('Rent for the whole period (AED)')} required {...f.bind('rent')} hint={t('Before VAT. VAT {rate}% is added.', { rate: db.settings.vatRate })} errors={['Enter a rent amount above zero.']} />
        <NumberField label={renew ? t('Extra security deposit (AED)') : t('Security deposit (AED)')} {...f.bind('deposit')} hint={held ? t('AED {amount} is already held and carries over.', { amount: ops.aed(held) }) : t('No VAT on deposits.')} />
        <SelectField label={t('Payment plan')} value={v.plan} onChange={(p) => f.set({ ...v, plan: p as PaymentPlan })} options={(Object.keys(PLAN) as PaymentPlan[]).map((p) => [p, t(PLAN[p])])} />
        {v.plan === 'pdc' ? <NumberField label={t('Number of cheques')} whole {...f.bind('cheques')} errors={['Enter between 1 and 24 cheques.']} /> : <span className="max-sm:hidden" />}
        {v.plan === 'pdc' && <>
          <TextField label={t('First cheque number')} {...f.bind('firstCheque')} dir="ltr" hint={t('The next numbers are filled in order. Leave empty to add cheques later.')} />
          <SelectField label={t('Bank')} {...f.bind('bank')} options={BANKS.map((b) => [b, t(b)])} />
        </>}
        {v.type === 'ejari' && <TextField wide label={t('Ejari or tenancy contract number')} {...f.bind('ejariNo')} dir="ltr" />}
        <TextField wide area size={2} label={t('Notes')} {...f.bind('notes')} />
        {!renew && <div className="sm:col-span-2"><CheckField label={t('Save as draft')} hint={t('A draft does not hold the unit and creates no invoices.')} checked={v.draft} onChange={(draft) => f.set({ ...v, draft })} /></div>}
        {rows.length > 0 && (
          <div className="rounded-ctl bg-sunken p-4 sm:col-span-2">
            <p className="flex flex-wrap justify-between gap-2 font-bold"><span>{t('Payment schedule')}</span><span>{t('Total with VAT')}: <Money n={sum(rows, (r) => r.total)} /></span></p>
            <ul className="mt-2 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">{rows.slice(0, 12).map((r) => <li key={r.seq} className="flex justify-between"><bdi className="num">{date(r.dueDate)}</bdi><Money n={r.total} /></li>)}</ul>
            {rows.length > 12 && <p className="mt-1 text-sm text-ink-2">{t('and {n} more', { n: rows.length - 12 })}</p>}
          </div>
        )}
      </ModalForm>
      {newClient && <ClientForm onClose={() => setNewClient(false)} onSaved={(id) => f.set((o) => ({ ...o, client: [id] }))} />}
    </>
  );
}

/* ---------- contract page ---------- */
type Dialog = 'rent' | 'renew' | 'end' | 'pay' | 'cheque' | 'edit' | 'delete' | null;
export function ContractPage({ id }: { id: string }) {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const act = useAct(); const c = byId(db.contracts, id);
  const [dlg, setDlg] = useState<Dialog>(null); const [target, setTarget] = useState<Receivable | undefined>();
  if (!c) return <Empty title={t('This contract no longer exists')} body={t('It may have been a draft that was deleted.')} action={<LinkButton to="/contracts">{t('All contracts')}</LinkButton>} />;
  const client = byId(db.clients, c.clientId); const status = contractStatus(db, c); const rec = receivables(db, { contractId: id }); const tot = totals(rec);
  const inst = new Map(db.installments.filter((i) => i.contractId === id).map((i) => [i.id, i]));
  const cheques = db.cheques.filter((q) => q.contractId === id).sort((a, b) => a.date.localeCompare(b.date));
  const pays = db.payments.filter((p) => p.contractId === id).sort((a, b) => b.date.localeCompare(a.date));
  const latest = db.invoices.filter((i) => i.contractId === id && i.type === 'invoice').sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const newer: Contract[] = []; for (let n = byId(db.contracts, c.nextContractId); n && !newer.includes(n); n = byId(db.contracts, n.nextContractId)) newer.unshift(n);
  const days = diffDays(today(), c.end); const live = c.stored === 'live'; const create = can('contracts.create'); const payable = can('payments');
  const pay = (r?: Receivable) => { setTarget(r); setDlg('pay'); }; const coverable = rec.some((r) => r.kind === 'installment' && r.balance > 0 && !r.covered); const held = depositHeld(db, c);
  const facts: [string, ReactNode][] = [
    [t('Type'), t(TYPE_LABEL[c.type])], [t('Start date'), <DateText d={c.start} />],
    [t('End date'), <><DateText d={c.end} />{live && <span className={days < 0 ? 'text-bad' : 'text-ink-2'}> ({days < 0 ? t('{n} days ago', { n: -days }) : t('{n} days left', { n: days })})</span>}</>],
    [t('Duration'), t('{n} months', { n: ops.contractMonths(c.start, c.end) })], [t('Rent before VAT'), c.rent ? <Money n={c.rent} /> : t('Not entered')], [t('VAT'), `${c.vatRate}%`], [t('Payment plan'), t(PLAN[c.plan])], [t('Security deposit held'), <Money n={held} />],
    ...(c.type === 'ejari' ? [[t('Ejari or tenancy contract number'), <Code>{c.ejariNo || '-'}</Code>] as [string, ReactNode]] : []),
    [t('Trade license'), <><Code>{client?.licenseNo || '-'}</Code>{client?.licenseExpiry && <>, <DateText d={client.licenseExpiry} /></>}</>],
    ...(c.stored === 'terminated' ? [[t('Terminated on'), <><DateText d={c.terminatedOn} />{c.terminationReason && `, ${t(c.terminationReason)}`}</>] as [string, ReactNode]] : []), [t('Notes'), c.notes],
  ];
  return (
    <>
      <PageHead back="/contracts" backLabel={t('All contracts')} title={<span className="flex flex-wrap items-center gap-3"><Code>{c.number}</Code><Status s={status} /></span>} sub={<><TextLink to={`/clients/${c.clientId}`}>{name(client)}</TextLink> &middot; <Code className="whitespace-normal">{unitCodes(db, c)}</Code></>}>
        {live && create && <Button variant="primary" icon={RefreshCw} onClick={() => setDlg('renew')}>{t('Renew')}</Button>}
        {tot.balance > 0 && payable && <Button variant={live && create ? 'secondary' : 'primary'} icon={Banknote} onClick={() => pay()}>{t('Record payment')}</Button>}
        {coverable && payable && <Button icon={Landmark} onClick={() => { setTarget(undefined); setDlg('cheque'); }}>{t('Add cheque')}</Button>}
        {c.stored === 'draft' && create && <Button variant="primary" onClick={() => act(() => run('contracts.create', (d) => ops.activateDraft(d, id)), 'Contract activated')}>{t('Activate')}</Button>}
        <LinkButton icon={Printer} to={`/print/contract/${id}`}>{t('Print summary')}</LinkButton>
        {latest && <LinkButton icon={FileText} to={`/print/invoice/${latest.id}`}>{t('Print tax invoice')}</LinkButton>}
        {create && <Button icon={Pencil} onClick={() => setDlg('edit')}>{t('Edit')}</Button>}
        {live && can('contracts.manage') && <Button variant="danger" icon={Ban} onClick={() => setDlg('end')}>{t('Terminate')}</Button>}
        <DeleteButton big name={c.number} body="Use this for a contract entered by mistake. The contract, its schedule, cheques and invoices are removed and the unit becomes free. Delete its payments first. To end a real contract, use Terminate instead." perm="contracts.manage" onDelete={(d) => ops.deleteContract(d, id)} after={() => go('/contracts')} />
      </PageHead>
      {!c.rent && c.stored !== 'draft' && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-panel border border-warn-mark/60 bg-warn-soft px-4 py-3 text-warn"><p className="font-semibold">{t('This contract came from a list without amounts. Enter the rent to track its payments and invoices.')}</p>{create && <Button variant="primary" icon={Banknote} onClick={() => setDlg('rent')}>{t('Enter the rent')}</Button>}</div>}
      <StatStrip cols="grid-cols-2 lg:grid-cols-4">
        <Stat label={t('Total with VAT and deposit')} value={<Money n={tot.total} />} /><Stat label={t('Paid')} value={<Money n={tot.paid} />} /><Stat label={t('Open balance')} value={<Money n={tot.balance} />} />
        <Stat label={t('Overdue')} value={<Money n={tot.overdue} />} tone={tot.overdue ? 'bad' : undefined} />
      </StatStrip>
      <div className="grid items-start gap-5 2xl:grid-cols-[2.4fr_1fr]">
        <div className="grid min-w-0 gap-5">
          <Panel title={t('Details')}><Facts items={facts} /></Panel>
          <Panel flush title={t('Payment schedule')}><Table label={t('Payment schedule')} rows={rec} rowKey={(r) => r.id} empty={<Empty title={t('No schedule yet')} body={t(c.stored === 'draft' ? 'Activate the draft to create the payment schedule.' : 'Enter the rent to create the payment schedule.')} />} cols={[
            { key: 'n', head: t('Payment'), cell: (r) => <span className="whitespace-nowrap">{r.isDeposit ? t('Security deposit') : t('Installment {n}', { n: r.seq })}</span> },
            { key: 'due', head: t('Due date'), cell: (r) => <DateText d={r.dueDate} /> },
            { key: 'net', head: t('Before VAT'), end: true, cell: (r) => <Money n={inst.get(r.id)?.net ?? 0} /> }, { key: 'vat', head: t('VAT'), end: true, cell: (r) => <Money n={inst.get(r.id)?.vat ?? 0} /> },
            { key: 'total', head: t('Total'), end: true, cell: (r) => <Money n={r.total} strong /> }, { key: 'paid', head: t('Paid'), end: true, cell: (r) => (r.paid ? <Money n={r.paid} /> : '-') },
            { key: 's', head: t('Status'), cell: (r) => <span className="inline-flex items-center gap-2"><Status s={r.status} />{r.status === 'overdue' && <span className="text-sm whitespace-nowrap text-bad">{t('{n} days late', { n: r.daysLate })}</span>}</span> },
            { key: 'a', head: t('Actions'), end: true, cell: (r) => <span className="inline-flex gap-1">
              {r.balance > 0 && payable && <Button small onClick={() => pay(r)}>{t('Pay')}</Button>}
              {r.invoiceId ? <LinkButton small variant="ghost" to={`/print/invoice/${r.invoiceId}`}>{t('Invoice')}</LinkButton>
                : !r.isDeposit && r.status !== 'cancelled' && can('accounting') ? <Button small variant="ghost" onClick={() => act(() => run('accounting', (d) => ops.issueInvoice(d, r.id, today())), 'Tax invoice issued')}>{t('Issue invoice')}</Button> : null}</span> },
          ]} /></Panel>
          <Panel flush title={t('Cheques')} actions={coverable && payable ? <Button small icon={Plus} onClick={() => { setTarget(undefined); setDlg('cheque'); }}>{t('Add cheque')}</Button> : undefined}>
            <Table label={t('Cheques')} rows={cheques} rowKey={(q) => q.id} empty={<p className="px-4 py-5 text-ink-2">{t('No cheques on this contract.')}</p>} cols={[
              { key: 'no', head: t('Number'), cell: (q) => <Code className="font-semibold">{q.number}</Code> }, { key: 'bank', head: t('Bank'), cell: (q) => <span className="whitespace-nowrap">{t(q.bank)}</span> }, { key: 'date', head: t('Cheque date'), cell: (q) => <DateText d={q.date} /> },
              { key: 'amount', head: t('Amount'), end: true, cell: (q) => <Money n={q.amount} /> }, { key: 's', head: t('Status'), cell: (q) => <Status s={chequeState(db, q)} /> }, { key: 'a', head: t('Actions'), end: true, cell: (q) => <ChequeActions q={q} /> },
            ]} />
          </Panel>
          <Panel flush title={t('Payments received')}><Table label={t('Payments received')} rows={pays} rowKey={(p) => p.id} empty={<p className="px-4 py-5 text-ink-2">{t('No payments recorded yet.')}</p>} cols={[
            { key: 'no', head: t('Receipt'), cell: (p) => <TextLink to={`/print/receipt/${p.id}`}><Code>{p.receiptNo}</Code></TextLink> }, { key: 'd', head: t('Date'), cell: (p) => <DateText d={p.date} /> }, { key: 'm', head: t('Method'), cell: (p) => t(METHOD[p.method]) },
            { key: 'r', head: t('Reference'), cell: (p) => <Code>{p.reference || '-'}</Code> }, { key: 'a', head: t('Amount'), end: true, cell: (p) => <Money n={p.amount} strong /> }, { key: 's', head: t('Status'), cell: (p) => <Status s={p.status} /> }, { key: 'x', head: t('Actions'), end: true, cell: (p) => <DeletePayment p={p} /> },
          ]} /></Panel>
        </div>
        <div className="grid min-w-0 items-start gap-5 md:max-2xl:grid-cols-3">
          <Panel title={t('Contract history')}><ol className="space-y-3">{[...newer, c, ...contractChain(db, c).slice(1)].map((x) => (
            <li key={x.id} className={`border-s-[3px] ps-3 ${x.id === c.id ? 'border-action' : 'border-line'}`}>
              <div className="flex flex-wrap items-center gap-2">{x.id === c.id ? <Code className="font-bold">{x.number}</Code> : <TextLink to={`/contracts/${x.id}`}><Code>{x.number}</Code></TextLink>}<Status s={contractStatus(db, x)} />{x.id === c.id && <Badge tone="idle">{t('This contract')}</Badge>}</div>
              <p className="text-sm text-ink-2"><DateText d={x.start} /> - <DateText d={x.end} />, <Money n={x.rent} /></p>
            </li>))}</ol></Panel>
          <FilesPanel ownerType="contract" ownerId={id} perm={create ? 'contracts.create' : null} />
          <Activity entity="contract" ids={[id]} />
        </div>
      </div>
      {dlg === 'rent' && <RentForm c={c} onClose={() => setDlg(null)} />}
      {dlg === 'renew' && <ContractForm renew={c} onClose={() => setDlg(null)} />}
      {dlg === 'pay' && <PaymentForm clientId={c.clientId} contractId={id} target={target} onClose={() => setDlg(null)} />}
      {dlg === 'cheque' && <ChequeForm contractId={id} onClose={() => setDlg(null)} />}
      {dlg === 'end' && <Terminate c={c} held={held} onClose={() => setDlg(null)} />}
      {dlg === 'edit' && <EditContract c={c} onClose={() => setDlg(null)} />}
    </>
  );
}
function RentForm({ c, onClose }: { c: Contract; onClose: () => void }) {
  const { t } = useI18n(); const rate = useDb().settings.vatRate; const f = useForm({ rent: NaN, plan: 'one' as PaymentPlan, cheques: 4 });
  return (
    <ModalForm title={t('Enter the rent')} submit={t('Save')} onClose={onClose} onSubmit={() => { run('contracts.create', (d) => ops.setContractRent(d, c.id, { rent: zero(f.v.rent), plan: f.v.plan, cheques: zero(f.v.cheques) })); toast(t('Saved')); onClose(); }}>
      <NumberField wide label={t('Rent for the whole period (AED)')} required {...f.bind('rent')} hint={t('Before VAT. VAT {rate}% is added.', { rate })} errors={['Enter a rent amount above zero.']} />
      <SelectField label={t('Payment plan')} value={f.v.plan} onChange={(p) => f.set({ ...f.v, plan: p as PaymentPlan })} options={(Object.keys(PLAN) as PaymentPlan[]).map((p) => [p, t(PLAN[p])])} />{f.v.plan === 'pdc' && <NumberField label={t('Number of cheques')} whole {...f.bind('cheques')} errors={['Enter between 1 and 24 cheques.']} />}
      <p className="text-sm text-ink-2 sm:col-span-2">{t('Payments that have already fallen due will show as overdue until you record them.')}</p>
    </ModalForm>
  );
}
function EditContract({ c, onClose }: { c: Contract; onClose: () => void }) {
  const { t } = useI18n(); const f = useForm({ ejariNo: c.ejariNo, notes: c.notes });
  return (
    <ModalForm title={t('Edit contract details')} submit={t('Save')} onClose={onClose} cols={false} onSubmit={() => { run('contracts.create', (d) => ops.updateContract(d, c.id, f.v)); toast(t('Saved')); onClose(); }}>
      <div className="space-y-4"><p className="text-ink-2">{t('Dates, rent and units cannot change after a contract is created. Renew or terminate it instead.')}</p><TextField label={t('Ejari or tenancy contract number')} {...f.bind('ejariNo')} dir="ltr" /><TextField area label={t('Notes')} {...f.bind('notes')} /></div>
    </ModalForm>
  );
}
function Terminate({ c, held, onClose }: { c: Contract; held: number; onClose: () => void }) {
  const { t } = useI18n(); const f = useForm({ date: today(), reason: '', refundDeposit: held > 0, method: 'bank' as PayMethod });
  return (
    <ModalForm danger title={t('Terminate contract {number}', { number: c.number })} submit={t('Terminate contract')} onClose={onClose} onSubmit={() => { run('contracts.manage', (d) => ops.terminateContract(d, c.id, f.v)); toast(t('Contract terminated. The unit is free.')); onClose(); }}>
      <p className="text-ink-2 sm:col-span-2">{t('The unit becomes free and payments due after this date are cancelled. Money already owed stays on the client balance.')}</p>
      <DateField label={t('Termination date')} required {...f.bind('date')} errors={['The termination date must be between the contract start and today.']} /><TextField label={t('Reason')} {...f.bind('reason')} />
      {held > 0 && <div className="sm:col-span-2"><CheckField label={t('Refund the security deposit of AED {amount} by bank transfer', { amount: ops.aed(held) })} checked={f.v.refundDeposit} onChange={(refundDeposit) => f.set({ ...f.v, refundDeposit })} /></div>}
    </ModalForm>
  );
}
