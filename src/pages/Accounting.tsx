import { useState } from 'react';
import { Paperclip, Plus, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { run, useDb } from '../api/store';
import * as ops from '../api/ops';
import { accountName, ACCOUNTS, byId, chequeState, invoiceBalance, ledgerRows, r2, sum, trialBalance, type Receivable } from '../api/engine';
import type { Expense, ExpenseCategory, Invoice, PayMethod } from '../api/types';
import { addDays, addMonths, monthOf, monthStart, today } from '../api/dates';
import { go, useQuery } from '../router';
import {
  Button, Code, Confirm, DateField, DateInput, DateText, Empty, Facts, FilterSelect, IconButton, Modal, ModalForm, Money, NumberField, PageHead, Panel, Picker, SearchBox, SelectField, Stat, StatStrip,
  Status, Table, Tabs, TextField, TextLink, toast, useForm,
} from '../ui/kit';
import { CancelPayment, ChequeActions, METHOD, PaymentForm, zero } from './Money';
import { FilesPanel } from './Files';

export const CATEGORY: Record<ExpenseCategory, string> = { rent: 'Building rent', utilities: 'Utilities', salaries: 'Salaries', maintenance: 'Maintenance', marketing: 'Marketing', other: 'Other' };

export function AccountingPage({ tab, focus }: { tab: string; focus?: string }) {
  const { t } = useI18n(); const items = [['invoices', 'Invoices'], ['payments', 'Payments received'], ['cheques', 'Cheques'], ['expenses', 'Expenses'], ['ledger', 'General ledger'], ['accounts', 'Chart of accounts']] as const;
  const id = items.some((x) => x[0] === tab) ? tab : 'invoices';
  return (
    <>
      <PageHead title={t('Accounting')} />
      <Tabs label={t('Accounting')} value={id} onChange={(x) => go(`/accounting/${x}`)} items={items.map(([k, l]) => ({ id: k, label: t(l) }))} />
      {id === 'invoices' ? <Invoices focus={focus} /> : id === 'payments' ? <Payments /> : id === 'cheques' ? <Cheques /> : id === 'expenses' ? <Expenses /> : id === 'ledger' ? <Ledger /> : <Accounts />}
    </>
  );
}

export function Range({ from, to, set }: { from: string; to: string; set: (p: Record<string, string>) => void }) {
  const { t } = useI18n(); const m = monthStart(monthOf(today()));
  const presets: Record<string, [string, string]> = { month: [m, today()], last: [addMonths(m, -1), addDays(m, -1)], quarter: [addMonths(m, -2), today()], year: [addMonths(m, -11), today()] };
  const cur = Object.entries(presets).find(([, [a, b]]) => a === from && b === to)?.[0] ?? 'custom';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterSelect label={t('Period')} value={cur} onChange={(v) => { const p = presets[v]; if (p) set({ from: p[0], to: p[1] }); }} options={[['month', t('This month')], ['last', t('Last month')], ['quarter', t('Last 3 months')], ['year', t('Last 12 months')], ...(cur === 'custom' ? [['custom', t('Custom dates')] as [string, string]] : [])]} />
      <span className="w-40"><DateInput aria-label={t('From')} value={from} onChange={(v) => v !== 'invalid' && v && set({ from: v })} /></span><span className="w-40"><DateInput aria-label={t('To')} value={to} onChange={(v) => v !== 'invalid' && v && set({ to: v })} /></span>
    </div>
  );
}

/* ---------- invoices ---------- */
function Invoices({ focus }: { focus?: string }) {
  const { t, name } = useI18n(); const db = useDb(); const [q, set] = useQuery(); const text = (q.get('q') ?? '').toLowerCase(); const show = q.get('show') ?? ''; const [add, setAdd] = useState(false); const [credit, setCredit] = useState<Invoice | null>(null); const [pay, setPay] = useState<{ i: Invoice; r: Receivable } | null>(null);
  const rows = db.invoices.map((i) => ({ i, client: byId(db.clients, i.clientId), st: invoiceBalance(db, i) })).reverse().filter(({ i, client, st }) => (!focus || i.id === focus) && (!text || `${i.number} ${client?.name} ${client?.nameAr}`.toLowerCase().includes(text))
    && (!show || (show === 'credit' ? i.type === 'credit' : show === 'unpaid' ? !!st && st.balance > 0 : st?.status === 'overdue')));
  return (
    <Panel flush title={t('Invoices')} actions={<Button variant="primary" small icon={Plus} onClick={() => setAdd(true)}>{t('New invoice')}</Button>}>
      <div className="flex flex-wrap gap-2 border-b border-line p-3"><SearchBox value={q.get('q') ?? ''} onChange={(v) => set({ q: v })} placeholder={t('Search number or client')} /><FilterSelect label={t('Show')} value={show} onChange={(v) => set({ show: v })} options={[['', t('All invoices')], ['unpaid', t('Unpaid')], ['overdue', t('Overdue')], ['credit', t('Credit notes')]]} />{focus && <Button variant="ghost" onClick={() => go('/accounting/invoices')}>{t('Show all invoices')}</Button>}</div>
      <Table label={t('Invoices')} rows={rows} rowKey={(r) => r.i.id} empty={<Empty title={t('No invoices to show')} body={t('Contract invoices are issued by themselves on the due date. Use New invoice for other services.')} />} cols={[
        { key: 'n', head: t('Number'), sort: (r) => r.i.number, cell: (r) => <TextLink to={`/print/invoice/${r.i.id}`}><Code>{r.i.number}</Code></TextLink> }, { key: 'd', head: t('Date'), sort: (r) => r.i.date, cell: (r) => <DateText d={r.i.date} /> }, { key: 'c', head: t('Client'), sort: (r) => name(r.client), cell: (r) => <TextLink to={`/clients/${r.i.clientId}`} className="block min-w-44 text-ink!">{name(r.client)}</TextLink> },
        { key: 'net', head: t('Before VAT'), sort: (r) => r.i.net, end: true, cell: (r) => <Money n={r.i.type === 'credit' ? -r.i.net : r.i.net} /> }, { key: 'v', head: t('VAT'), end: true, cell: (r) => <Money n={r.i.type === 'credit' ? -r.i.vat : r.i.vat} /> }, { key: 't', head: t('Total'), sort: (r) => r.i.total, end: true, cell: (r) => <Money strong n={r.i.type === 'credit' ? -r.i.total : r.i.total} /> },
        { key: 's', head: t('Status'), sort: (r) => r.st?.status ?? 'credit', cell: (r) => <Status s={r.st?.status ?? 'credit'} /> },
        { key: 'a', head: t('Actions'), end: true, cell: (r) => r.st && r.st.balance > 0 ? <span className="inline-flex gap-1"><Button small onClick={() => setPay({ i: r.i, r: r.st! })}>{t('Pay')}</Button><Button small variant="ghost" onClick={() => setCredit(r.i)}>{t('Credit note')}</Button></span> : null },
      ]} />
      {add && <InvoiceForm onClose={() => setAdd(false)} />}{credit && <CreditForm inv={credit} onClose={() => setCredit(null)} />}{pay && <PaymentForm clientId={pay.i.clientId} contractId={pay.i.contractId} target={pay.r} onClose={() => setPay(null)} />}
    </Panel>
  );
}
function InvoiceForm({ onClose }: { onClose: () => void }) {
  const { t, name } = useI18n(); const db = useDb(); const f = useForm({ client: [] as string[], date: today(), due: addDays(today(), 7), account: '4090', note: '', lines: [{ desc: '', qty: 1, price: NaN }] }); const v = f.v; const rate = db.settings.vatRate; const net = sum(v.lines, (l) => r2(zero(l.qty) * zero(l.price)));
  const line = (i: number, p: Partial<(typeof v.lines)[0]>) => f.set((o) => ({ ...o, lines: o.lines.map((l, k) => (k === i ? { ...l, ...p } : l)) }));
  return (
    <ModalForm wide title={t('New tax invoice')} submit={t('Issue invoice')} onClose={onClose} onSubmit={() => { const inv = run('accounting', (d) => ops.createManualInvoice(d, { clientId: v.client[0] ?? '', date: v.date, dueDate: v.due, account: v.account, note: v.note, lines: v.lines.map((l) => ({ desc: l.desc, qty: zero(l.qty), price: zero(l.price) })) })); toast(t('Tax invoice {number} issued', { number: inv.number })); onClose(); }}>
      <Picker wide label={t('Client')} required placeholder={t('Search clients')} value={v.client} onChange={(client) => f.set({ ...v, client })} options={db.clients.map((c) => ({ id: c.id, label: name(c) }))} errors={['Choose a client.']} />
      <DateField label={t('Invoice date')} {...f.bind('date')} errors={['The due date cannot be before the invoice date.', 'The date cannot be in the future.']} /><DateField label={t('Due date')} {...f.bind('due')} />
      <SelectField wide label={t('Income account')} {...f.bind('account')} options={ACCOUNTS.filter((a) => a.type === 'income').map((a) => [a.code, t(a.name)])} />
      <div className="space-y-3 sm:col-span-2">{v.lines.map((l, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 sm:grid-cols-[1fr_90px_140px_auto]">
          <div className="max-sm:col-span-full"><TextField label={t('Description')} required value={l.desc} onChange={(desc) => line(i, { desc })} errors={i === 0 ? ['Each line needs a description, a quantity and a price above zero.'] : []} /></div>
          <NumberField label={t('Quantity')} value={l.qty} onChange={(qty) => line(i, { qty })} /><NumberField label={t('Price (AED)')} value={l.price} onChange={(price) => line(i, { price })} /><IconButton label={t('Remove line')} icon={X} disabled={v.lines.length === 1} onClick={() => f.set({ ...v, lines: v.lines.filter((_, k) => k !== i) })} />
        </div>))}<Button small icon={Plus} onClick={() => f.set({ ...v, lines: [...v.lines, { desc: '', qty: 1, price: NaN }] })}>{t('Add line')}</Button></div>
      <dl className="grid grid-cols-2 gap-1 rounded-ctl bg-sunken p-4 sm:col-span-2"><dt>{t('Before VAT')}</dt><dd className="text-end"><Money n={net} /></dd><dt>{t('VAT {rate}%', { rate })}</dt><dd className="text-end"><Money n={r2((net * rate) / 100)} /></dd><dt className="font-bold">{t('Total')}</dt><dd className="text-end"><Money strong n={r2(net + r2((net * rate) / 100))} /></dd></dl>
      <TextField wide label={t('Note on the invoice')} {...f.bind('note')} />
    </ModalForm>
  );
}
function CreditForm({ inv, onClose }: { inv: Invoice; onClose: () => void }) {
  const { t } = useI18n(); const db = useDb(); const bal = invoiceBalance(db, inv)!.balance; const f = useForm({ net: r2(bal / (1 + inv.vatRate / 100)), reason: '', date: today() }); const net = zero(f.v.net);
  return (
    <ModalForm title={t('Credit note for {number}', { number: inv.number })} submit={t('Issue credit note')} onClose={onClose} onSubmit={() => { const c = run('accounting', (d) => ops.createCreditNote(d, inv.id, net, f.v.reason, f.v.date)); toast(t('Credit note {number} issued', { number: c.number })); onClose(); }}>
      <p className="text-ink-2 sm:col-span-2">{t('Unpaid on this invoice')}: <Money n={bal} strong /></p><NumberField label={t('Amount before VAT (AED)')} required {...f.bind('net')} errors={['Enter an amount above zero.', 'The credit note with VAT is AED {total}, but only AED {balance} is unpaid on this invoice.']} hint={<>{t('With VAT')}: <Money n={r2(net * (1 + inv.vatRate / 100))} /></>} />
      <DateField label={t('Date')} {...f.bind('date')} errors={['The date cannot be in the future.']} /><TextField wide label={t('Reason')} required {...f.bind('reason')} errors={['Enter a reason.']} />
    </ModalForm>
  );
}

/* ---------- payments and cheques ---------- */
function Payments() {
  const { t, name } = useI18n(); const db = useDb(); const [q, set] = useQuery(); const text = (q.get('q') ?? '').toLowerCase(); const method = q.get('method') ?? ''; const [who, setWho] = useState(false); const [client, setClient] = useState<string | null>(null);
  const rows = [...db.payments].reverse().filter((p) => (!method || p.method === method) && (!text || `${p.receiptNo} ${p.reference} ${byId(db.clients, p.clientId)?.name} ${byId(db.clients, p.clientId)?.nameAr}`.toLowerCase().includes(text)));
  return (
    <Panel flush title={t('Payments received')} actions={<Button variant="primary" small icon={Plus} onClick={() => setWho(true)}>{t('Record payment')}</Button>}>
      <div className="flex flex-wrap gap-2 border-b border-line p-3"><SearchBox value={q.get('q') ?? ''} onChange={(v) => set({ q: v })} placeholder={t('Search receipt, client or reference')} /><FilterSelect label={t('Method')} value={method} onChange={(v) => set({ method: v })} options={[['', t('All methods')], ...(Object.keys(METHOD) as PayMethod[]).map((m): [string, string] => [m, t(METHOD[m])])]} /></div>
      <Table label={t('Payments received')} rows={rows} rowKey={(p) => p.id} initialSort={['d', -1]} empty={<Empty title={t('No payments to show')} body={t('Press Record payment when a client pays.')} />} cols={[
        { key: 'n', head: t('Receipt'), sort: (p) => p.receiptNo, cell: (p) => <TextLink to={`/print/receipt/${p.id}`}><Code>{p.receiptNo}</Code></TextLink> }, { key: 'd', head: t('Date'), sort: (p) => p.date, cell: (p) => <DateText d={p.date} /> }, { key: 'c', head: t('Client'), sort: (p) => name(byId(db.clients, p.clientId)), cell: (p) => <TextLink to={`/clients/${p.clientId}`} className="block min-w-44 text-ink!">{name(byId(db.clients, p.clientId))}</TextLink> },
        { key: 'm', head: t('Method'), sort: (p) => p.method, cell: (p) => <span className="whitespace-nowrap">{t(METHOD[p.method])}</span> }, { key: 'r', head: t('Reference'), cell: (p) => <Code>{p.reference || '-'}</Code> }, { key: 'a', head: t('Amount'), sort: (p) => p.amount, end: true, cell: (p) => <Money strong n={p.amount} /> }, { key: 's', head: t('Status'), cell: (p) => <Status s={p.status} /> }, { key: 'x', head: t('Actions'), end: true, cell: (p) => <CancelPayment p={p} /> },
      ]} />
      {who && <ChooseDebtor onClose={() => setWho(false)} onPick={(id) => { setWho(false); setClient(id); }} />}{client && <PaymentForm clientId={client} contractId={null} onClose={() => setClient(null)} />}
    </Panel>
  );
}
function ChooseDebtor({ onClose, onPick }: { onClose: () => void; onPick: (id: string) => void }) {
  const { t, name } = useI18n(); const db = useDb(); const [v, set] = useState<string[]>([]); const owed = new Map<string, number>(); for (const i of db.invoices) { const r = invoiceBalance(db, i); if (r && r.balance > 0) owed.set(i.clientId, r2((owed.get(i.clientId) ?? 0) + r.balance)); }
  for (const i of db.installments) if (!i.invoiceId && !i.cancelled && !owed.has(i.clientId)) owed.set(i.clientId, 0);
  return <ModalForm cols={false} title={t('Who is paying?')} submit={t('Continue')} onClose={onClose} onSubmit={() => { ops.need(v[0], 'Choose a client.'); onPick(v[0]); }}><div className="min-h-72"><Picker label={t('Client')} required placeholder={t('Search clients')} value={v} onChange={set} errors={['Choose a client.']} options={db.clients.filter((c) => owed.has(c.id)).sort((a, b) => owed.get(b.id)! - owed.get(a.id)!).map((c) => ({ id: c.id, label: name(c), note: owed.get(c.id) ? t('AED {amount} invoiced and unpaid', { amount: ops.aed(owed.get(c.id)!) }) : t('Future payments only') }))} /></div></ModalForm>;
}
function Cheques() {
  const { t, name, count } = useI18n(); const db = useDb(); const [q, set] = useQuery(); const s = q.get('status') ?? ''; const text = (q.get('q') ?? '').toLowerCase(); const of = (x: string) => db.cheques.filter((c) => chequeState(db, c) === x); const due = of('pending').filter((c) => c.date <= today());
  const rows = db.cheques.filter((c) => (!s || (s === 'due' ? due.includes(c) : chequeState(db, c) === s)) && (!text || `${c.number} ${c.bank} ${byId(db.clients, c.clientId)?.name} ${byId(db.clients, c.clientId)?.nameAr}`.toLowerCase().includes(text)));
  return (
    <>
      <StatStrip cols="grid-cols-2 lg:grid-cols-4"><Stat label={t('To deposit today')} value={<Money n={sum(due, (c) => c.amount)} />} note={count(due.length, 'cheque', 'cheques')} tone={due.length ? 'warn' : undefined} /><Stat label={t('Pending')} value={<Money n={sum(of('pending'), (c) => c.amount)} />} note={count(of('pending').length, 'cheque', 'cheques')} /><Stat label={t('At the bank')} value={<Money n={sum(of('deposited'), (c) => c.amount)} />} note={count(of('deposited').length, 'cheque', 'cheques')} /><Stat label={t('Bounced')} value={<Money n={sum(of('bounced'), (c) => c.amount)} />} note={count(of('bounced').length, 'cheque', 'cheques')} tone={of('bounced').length ? 'bad' : undefined} /></StatStrip>
      <Panel flush title={t('Cheques')}><div className="flex flex-wrap gap-2 border-b border-line p-3"><SearchBox value={q.get('q') ?? ''} onChange={(v) => set({ q: v })} placeholder={t('Search number, bank or client')} /><FilterSelect label={t('Status')} value={s} onChange={(v) => set({ status: v })} options={[['', t('All statuses')], ['due', t('To deposit today')], ['pending', t('Pending')], ['deposited', t('Deposited')], ['cleared', t('Cleared')], ['bounced', t('Bounced')], ['returned', t('Returned')]]} /></div>
        <Table label={t('Cheques')} rows={rows} rowKey={(c) => c.id} initialSort={['d', 1]} empty={<Empty title={t('No cheques to show')} body={t('Add cheques from the contract page, or choose the post-dated cheques plan for a new contract.')} />} cols={[
          { key: 'n', head: t('Number'), sort: (c) => c.number, cell: (c) => <Code className="font-semibold">{c.number}</Code> }, { key: 'b', head: t('Bank'), sort: (c) => c.bank, cell: (c) => <span className="whitespace-nowrap">{t(c.bank)}</span> }, { key: 'd', head: t('Cheque date'), sort: (c) => c.date, cell: (c) => <DateText d={c.date} /> }, { key: 'c', head: t('Client'), cell: (c) => <bdi className="block min-w-40">{name(byId(db.clients, c.clientId))}</bdi> }, { key: 'k', head: t('Contract'), cell: (c) => <TextLink to={`/contracts/${c.contractId}`}><Code>{byId(db.contracts, c.contractId)?.number}</Code></TextLink> },
          { key: 'a', head: t('Amount'), sort: (c) => c.amount, end: true, cell: (c) => <Money strong n={c.amount} /> }, { key: 's', head: t('Status'), sort: (c) => c.status, cell: (c) => <Status s={chequeState(db, c)} /> }, { key: 'x', head: t('Actions'), end: true, cell: (c) => <ChequeActions q={c} /> },
        ]} /></Panel>
    </>
  );
}

/* ---------- expenses ---------- */
function Expenses() {
  const { t } = useI18n(); const db = useDb(); const [q, set] = useQuery(); const cat = q.get('cat') ?? ''; const from = q.get('from') ?? addMonths(monthStart(monthOf(today())), -2), to = q.get('to') ?? today(); const [add, setAdd] = useState(false); const [del, setDel] = useState<Expense | null>(null); const [files, setFiles] = useState<Expense | null>(null);
  const rows = db.expenses.filter((e) => e.date >= from && e.date <= to && (!cat || e.category === cat));
  return (
    <Panel flush title={t('Expenses')} actions={<Button variant="primary" small icon={Plus} onClick={() => setAdd(true)}>{t('Add expense')}</Button>}>
      <div className="flex flex-wrap gap-2 border-b border-line p-3"><FilterSelect label={t('Category')} value={cat} onChange={(v) => set({ cat: v })} options={[['', t('All categories')], ...(Object.keys(CATEGORY) as ExpenseCategory[]).map((c): [string, string] => [c, t(CATEGORY[c])])]} /><Range from={from} to={to} set={set} /></div>
      <Table label={t('Expenses')} rows={rows} rowKey={(e) => e.id} initialSort={['d', -1]} empty={<Empty title={t('No expenses in this period')} body={t('Change the period, or add an expense.')} />} cols={[
        { key: 'd', head: t('Date'), sort: (e) => e.date, cell: (e) => <DateText d={e.date} /> }, { key: 'c', head: t('Category'), sort: (e) => e.category, cell: (e) => <span className="whitespace-nowrap">{t(CATEGORY[e.category])}</span> }, { key: 'x', head: t('Description'), cell: (e) => <span className="block min-w-44">{t(e.description)}{e.supplier && <span className="block text-sm text-ink-2">{t(e.supplier)}</span>}</span> }, { key: 'm', head: t('Method'), cell: (e) => <span className="whitespace-nowrap">{t(METHOD[e.method])}</span> },
        { key: 'n', head: t('Before VAT'), sort: (e) => e.net, end: true, cell: (e) => <Money n={e.net} /> }, { key: 'v', head: t('VAT'), end: true, cell: (e) => <Money n={e.vat} /> }, { key: 't', head: t('Total'), sort: (e) => e.total, end: true, cell: (e) => <Money strong n={e.total} /> },
        { key: 'a', head: t('Actions'), end: true, cell: (e) => <span className="inline-flex"><IconButton label={t('Attachments ({n})', { n: db.files.filter((f) => f.ownerId === e.id).length })} icon={Paperclip} onClick={() => setFiles(e)} />{!e.payrollRunId && <IconButton label={t('Delete expense')} icon={Trash2} className="hover:bg-bad-soft hover:text-bad" onClick={() => setDel(e)} />}</span> },
      ]} foot={<tr><td className="px-4 py-2.5" colSpan={4}>{t('Total')}</td><td className="px-3 text-end"><Money n={sum(rows, (e) => e.net)} /></td><td className="px-3 text-end"><Money n={sum(rows, (e) => e.vat)} /></td><td className="px-3 text-end"><Money n={sum(rows, (e) => e.total)} /></td><td /></tr>} />
      {add && <ExpenseForm onClose={() => setAdd(false)} />}
      {files && <Modal title={t('Attachments')} onClose={() => setFiles(null)}><div className="overflow-y-auto p-5"><div className="mb-4"><Facts items={[[t('Description'), t(files.description)], [t('Date'), <DateText d={files.date} />], [t('Total'), <Money n={files.total} />]]} /></div><FilesPanel bare ownerType="expense" ownerId={files.id} perm="accounting" /></div></Modal>}
      {del && <Confirm title={t('Delete this expense?')} body={t('The expense is removed and a reversing entry is posted to the ledger.')} submit={t('Delete expense')} onClose={() => setDel(null)} onConfirm={() => { run('accounting', (d) => ops.voidExpense(d, del.id)); toast(t('Expense deleted')); }} />}
    </Panel>
  );
}
function ExpenseForm({ onClose }: { onClose: () => void }) {
  const { t } = useI18n(); const rate = useDb().settings.vatRate; const f = useForm({ date: today(), category: 'utilities' as ExpenseCategory, description: '', supplier: '', net: NaN, vat: 0, method: 'bank' as PayMethod });
  return (
    <ModalForm title={t('Add expense')} submit={t('Save expense')} onClose={onClose} onSubmit={() => { run('accounting', (d) => ops.addExpense(d, { ...f.v, net: zero(f.v.net), vat: zero(f.v.vat) })); toast(t('Expense saved')); onClose(); }}>
      <SelectField label={t('Category')} value={f.v.category} onChange={(v) => f.set({ ...f.v, category: v as ExpenseCategory })} options={(Object.keys(CATEGORY) as ExpenseCategory[]).map((c) => [c, t(CATEGORY[c])])} /><DateField label={t('Date')} required {...f.bind('date')} errors={['The date cannot be in the future.']} />
      <TextField wide label={t('Description')} required {...f.bind('description')} errors={['Enter a description.']} /><NumberField label={t('Amount before VAT (AED)')} required value={f.v.net} onChange={(net) => f.set({ ...f.v, net, vat: r2((zero(net) * rate) / 100) })} errors={['Enter an amount above zero.']} />
      <NumberField label={t('VAT paid (AED)')} {...f.bind('vat')} hint={t('Set to 0 if the supplier did not charge VAT.')} /><TextField label={t('Supplier')} {...f.bind('supplier')} /><SelectField label={t('Method')} value={f.v.method} onChange={(v) => f.set({ ...f.v, method: v as PayMethod })} options={(['bank', 'cash', 'card'] as const).map((m) => [m, t(METHOD[m])])} />
      <p className="text-sm text-ink-2 sm:col-span-2">{t('After saving, attach the receipt with the paper clip button in the list.')}</p>
    </ModalForm>
  );
}

/* ---------- ledger ---------- */
function Ledger() {
  const { t } = useI18n(); const db = useDb(); const [q, set] = useQuery(); const from = q.get('from') ?? monthStart(monthOf(today())), to = q.get('to') ?? today(); const acc = q.get('acc') ?? ''; const rows = ledgerRows(db, from, to).filter((e) => !acc || e.lines.some((l) => l.account === acc)).sort((a, b) => b.date.localeCompare(a.date));
  const flat = rows.flatMap((e) => e.lines.map((l, i) => ({ e, l, i })));
  return (
    <Panel flush title={t('General ledger')}><div className="flex flex-wrap gap-2 border-b border-line p-3"><FilterSelect label={t('Account')} value={acc} onChange={(v) => set({ acc: v })} options={[['', t('All accounts')], ...ACCOUNTS.map((a): [string, string] => [a.code, `${a.code} ${t(a.name)}`])]} /><Range from={from} to={to} set={set} /></div>
      <Table page={40} label={t('General ledger')} rows={flat} rowKey={(x) => `${x.e.id}${x.i}`} empty={<Empty title={t('No entries in this period')} body={t('Every invoice, payment and expense posts here by itself.')} />} cols={[
        { key: 'd', head: t('Date'), cell: (x) => x.i === 0 ? <DateText d={x.e.date} /> : null }, { key: 'm', head: t('Entry'), cell: (x) => x.i === 0 ? <span className="block min-w-44">{t(x.e.memo, x.e.params)}</span> : null }, { key: 'a', head: t('Account'), cell: (x) => <span className="whitespace-nowrap"><Code className="text-ink-2">{x.l.account}</Code> {t(accountName(x.l.account))}</span> }, { key: 'dr', head: t('Debit'), end: true, cell: (x) => x.l.debit ? <Money n={x.l.debit} /> : null }, { key: 'cr', head: t('Credit'), end: true, cell: (x) => x.l.credit ? <Money n={x.l.credit} /> : null },
      ]} /></Panel>
  );
}
function Accounts() {
  const { t } = useI18n(); const rows = trialBalance(useDb()); const type = { asset: 'Asset', liability: 'Liability', equity: 'Equity', income: 'Income', expense: 'Expense' } as const;
  return <Panel flush title={t('Chart of accounts and balances today')}><Table page={50} label={t('Chart of accounts')} rows={rows} rowKey={(a) => a.code} empty={null} cols={[{ key: 'c', head: t('Code'), cell: (a) => <Code>{a.code}</Code> }, { key: 'n', head: t('Account'), cell: (a) => <TextLink to={`/accounting/ledger?acc=${a.code}&from=${addMonths(today(), -12)}&to=${today()}`}>{t(a.name)}</TextLink> }, { key: 't', head: t('Type'), cell: (a) => t(type[a.type]) }, { key: 'd', head: t('Debit'), end: true, cell: (a) => a.debit ? <Money n={a.debit} /> : '-' }, { key: 'r', head: t('Credit'), end: true, cell: (a) => a.credit ? <Money n={a.credit} /> : '-' }]}
    foot={<tr><td className="px-4 py-2.5" colSpan={3}>{t('Total')}</td><td className="px-3 text-end"><Money n={sum(rows, (a) => a.debit)} /></td><td className="px-3 pe-4 text-end"><Money n={sum(rows, (a) => a.credit)} /></td></tr>} /></Panel>;
}
