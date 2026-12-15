import type { ReactNode } from 'react';
import { ChevronLeft, Printer } from 'lucide-react';
import { Logo, useCan, useUser } from '../App';
import { useI18n } from '../i18n';
import { useDb } from '../api/store';
import { byId, contractStatus, depositHeld, invoiceBalance, r2, receivables, totals, unitCodes } from '../api/engine';
import { contractMonths } from '../api/ops';
import { dmy, today } from '../api/dates';
import type { Client } from '../api/types';
import { Button, Code, DateText, Empty, LinkButton, Money, Status } from '../ui/kit';
import { TYPE_LABEL } from './Dashboard';
import { METHOD, PLAN } from './Money';
import { ReportBody, reportTitle } from './Reports';

/** Documents are full pages with their own link. The browser print dialog prints them or saves a PDF. */
export function PrintPage({ path }: { path: string }) {
  const { t } = useI18n(); const can = useCan(); const user = useUser(); const db = useDb(); const [, , kind = '', id = ''] = path.split('?')[0].split('/');
  let doc: ReactNode = null;
  if (kind === 'invoice' && (can('contracts.view') || can('accounting'))) doc = <InvoiceDoc id={id} />;
  else if (kind === 'receipt' && can('contracts.view')) doc = <ReceiptDoc id={id} />;
  else if (kind === 'contract' && can('contracts.view')) doc = <ContractDoc id={id} />;
  else if (kind === 'payslip' && (can('payroll') || (user.employeeId && byId(db.payslips, id)?.employeeId === user.employeeId))) doc = <PayslipDoc id={id} />;
  else if (kind.startsWith('report-') && can('reports')) doc = <ReportDoc id={kind.slice(7)} />;
  return (
    <div className="min-h-dvh pb-10 print:pb-0">
      <div className="no-print sticky top-0 z-10 mb-6 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2 md:px-6">
        <Button variant="ghost" onClick={() => (window.history.length > 1 ? window.history.back() : (window.location.hash = '/'))}><ChevronLeft size={17} className="flip" aria-hidden />{t('Back')}</Button>
        {doc && <Button variant="primary" icon={Printer} onClick={() => window.print()}>{t('Print or save PDF')}</Button>}
      </div>
      <main className="px-3 print:px-0">{doc ?? <Empty title={t('You do not have access to this page')} body={t('Your role does not include it. Sign in with another demo account to see it.')} action={<LinkButton to="/">{t('Go to the dashboard')}</LinkButton>} />}</main>
    </div>
  );
}
const Missing = () => { const { t } = useI18n(); return <Empty title={t('This document no longer exists')} body={t('The link may be old or mistyped.')} />; };

function Paper({ title, meta, children, wide }: { title: string; meta: [string, ReactNode][]; children: ReactNode; wide?: boolean }) {
  const { t, lang } = useI18n(); const s = useDb().settings;
  return (
    <article className="paper rounded-panel p-6 shadow-pop md:p-10" style={wide ? { width: '280mm' } : undefined}>
      <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-midnight pb-5">
        <div className="flex items-center gap-4"><span className="rounded-ctl bg-midnight px-3 py-2.5"><Logo className="h-11 w-auto" /></span><div><p className="font-display text-lg font-bold">{lang === 'ar' ? s.centerNameAr : s.centerName}</p><p className="text-sm text-ink-2">{lang === 'ar' ? s.addressAr : s.address}</p><p className="text-sm text-ink-2"><Code>{s.phone}</Code> &middot; <bdi>{s.email}</bdi></p>{s.trn && <p className="text-sm font-semibold">{t('TRN')}: <Code>{s.trn}</Code></p>}</div></div>
        <div className="text-end max-sm:text-start"><h1 className="text-2xl font-bold">{title}</h1><dl className="mt-1 grid grid-cols-[auto_auto] justify-end gap-x-4 text-sm max-sm:justify-start">{meta.map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-2">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></div>
      </header>
      {children}
    </article>
  );
}
function BillTo({ c, label }: { c?: Client; label: string }) { const { t, name } = useI18n(); return <div className="my-6"><p className="text-sm text-ink-2">{label}</p><p className="text-lg font-bold">{name(c)}</p><p className="text-sm">{t('TRN')}: <Code>{c?.trn || '-'}</Code> &middot; {t('License')}: <Code>{c?.licenseNo || '-'}</Code></p><p className="text-sm">{t(c?.contact ?? '')} &middot; <Code>{c?.phone}</Code></p></div>; }
const cell = 'border-b border-line px-2 py-2.5 align-top'; const head = `${cell} border-b-line-strong! text-start text-sm text-ink-2 font-semibold whitespace-nowrap`;

function InvoiceDoc({ id }: { id: string }) {
  const { t, num } = useI18n(); const db = useDb(); const inv = byId(db.invoices, id); if (!inv) return <Missing />;
  const s = db.settings; const st = invoiceBalance(db, inv); const credit = inv.type === 'credit'; const ref = byId(db.invoices, inv.refInvoiceId); const paid = st ? r2(st.paid + st.credited) : 0;
  return (
    <Paper title={t(credit ? 'Tax credit note' : 'Tax invoice')} meta={[[t('Number'), <Code>{inv.number}</Code>], [t('Date'), <DateText d={inv.date} />], credit ? [t('Against invoice'), <Code>{ref?.number}</Code>] : [t('Due date'), <DateText d={inv.dueDate} />]]}>
      <BillTo c={byId(db.clients, inv.clientId)} label={t('Bill to')} />
      <div className="overflow-x-auto"><table className="w-full border-collapse"><thead><tr><th className={head}>{t('Description')}</th><th className={`${head} text-end!`}>{t('Quantity')}</th><th className={`${head} text-end!`}>{t('Price')}</th><th className={`${head} text-end!`}>{t('Before VAT')}</th><th className={`${head} text-end!`}>{t('VAT {rate}%', { rate: inv.vatRate })}</th><th className={`${head} text-end!`}>{t('Total')}</th></tr></thead>
        <tbody>{inv.lines.map((l, i) => { const n = r2(l.qty * l.price); const v = r2((n * inv.vatRate) / 100); return <tr key={i}><td className={`${cell} min-w-48`}>{t(l.desc, l.params)}</td><td className={`${cell} text-end`}>{num(l.qty)}</td><td className={`${cell} text-end`}><Money n={l.price} /></td><td className={`${cell} text-end`}><Money n={n} /></td><td className={`${cell} text-end`}><Money n={v} /></td><td className={`${cell} text-end`}><Money n={r2(n + v)} /></td></tr>; })}</tbody></table></div>
      <dl className="ms-auto mt-5 grid w-full max-w-sm grid-cols-2 gap-y-1.5"><dt>{t('Total before VAT')}</dt><dd className="text-end"><Money n={inv.net} /></dd><dt>{t('VAT {rate}%', { rate: inv.vatRate })}</dt><dd className="text-end" data-testid="vat"><Money n={inv.vat} /></dd><dt className="border-t-2 border-midnight pt-2 text-lg font-bold">{t('Total with VAT')}</dt><dd className="border-t-2 border-midnight pt-2 text-end text-lg" data-testid="total"><Money n={inv.total} strong /></dd>{st && <><dt>{t('Paid and credited')}</dt><dd className="text-end"><Money n={paid} /></dd><dt className="font-bold">{t('Balance due')}</dt><dd className="text-end"><Money n={st.balance} strong /></dd></>}</dl>
      {inv.note && <p className="mt-6">{inv.note}</p>}
      {!credit && s.bankIban && <div className="mt-10 rounded-ctl bg-sunken p-4 text-sm"><p className="font-bold">{t('Bank details for payment')}</p><p>{t('Bank')}: {t(s.bankName)} &middot; {t('Account name')}: {t(s.bankAccountName)} &middot; {t('IBAN')}: <Code>{s.bankIban}</Code></p></div>}
    </Paper>
  );
}
function ReceiptDoc({ id }: { id: string }) {
  const { t } = useI18n(); const db = useDb(); const p = byId(db.payments, id); if (!p) return <Missing />;
  const what = (a: (typeof p.allocations)[0]) => { const i = byId(db.installments, a.id); const inv = byId(db.invoices, i ? i.invoiceId : a.id); return i?.kind === 'deposit' ? t('Security deposit') : inv ? t('Tax invoice {number}', { number: inv.number }) : t('Payment'); };
  return (
    <Paper title={t('Receipt')} meta={[[t('Number'), <Code>{p.receiptNo}</Code>], [t('Date'), <DateText d={p.date} />], [t('Method'), t(METHOD[p.method])], ...(p.reference ? [[t('Reference'), <Code>{p.reference}</Code>] as [string, ReactNode]] : [])]}>
      {p.status !== 'posted' && <p className="mt-5"><Status s={p.status} /></p>}<BillTo c={byId(db.clients, p.clientId)} label={t('Received from')} />
      <table className="w-full border-collapse"><thead><tr><th className={head}>{t('For')}</th><th className={`${head} text-end!`}>{t('Amount')}</th></tr></thead><tbody>{p.allocations.map((a, i) => <tr key={i}><td className={cell}>{what(a)}</td><td className={`${cell} text-end`}><Money n={a.amount} /></td></tr>)}<tr className="text-lg font-bold"><td className="px-2 py-4">{t('Total received')}</td><td className="px-2 text-end"><Money n={p.amount} /></td></tr></tbody></table>{p.note && <p className="mt-4">{p.note}</p>}
    </Paper>
  );
}
function ContractDoc({ id }: { id: string }) {
  const { t } = useI18n(); const db = useDb(); const c = byId(db.contracts, id); if (!c) return <Missing />;
  const rec = receivables(db, { contractId: id }); const tot = totals(rec); const items: [string, ReactNode][] = [[t('Type'), t(TYPE_LABEL[c.type])], [t('Units'), <Code className="whitespace-normal">{unitCodes(db, c)}</Code>], [t('Start date'), <DateText d={c.start} />], [t('End date'), <DateText d={c.end} />], [t('Duration'), t('{n} months', { n: contractMonths(c.start, c.end) })], [t('Payment plan'), t(PLAN[c.plan])], [t('Rent before VAT'), <Money n={c.rent} />], [t('Security deposit held'), <Money n={depositHeld(db, c)} />], ...(c.ejariNo ? [[t('Ejari or tenancy contract number'), <Code>{c.ejariNo}</Code>] as [string, ReactNode]] : [])];
  return (
    <Paper title={t('Contract summary')} meta={[[t('Number'), <Code>{c.number}</Code>], [t('Status'), <Status s={contractStatus(db, c)} />], [t('Printed on'), dmy(today())]]}>
      <BillTo c={byId(db.clients, c.clientId)} label={t('Client')} /><dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">{items.map(([k, v]) => <div key={k}><dt className="text-sm text-ink-2">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
      <h2 className="mt-8 mb-2 text-base font-bold">{t('Payment schedule')}</h2><div className="overflow-x-auto"><table className="w-full border-collapse"><thead><tr><th className={head}>{t('Payment')}</th><th className={head}>{t('Due date')}</th><th className={`${head} text-end!`}>{t('Total with VAT')}</th><th className={`${head} text-end!`}>{t('Paid')}</th><th className={head}>{t('Status')}</th></tr></thead><tbody>{rec.map((r) => <tr key={r.id}><td className={cell}>{r.isDeposit ? t('Security deposit') : t('Installment {n}', { n: r.seq })}</td><td className={cell}><DateText d={r.dueDate} /></td><td className={`${cell} text-end`}><Money n={r.total} /></td><td className={`${cell} text-end`}><Money n={r.paid} /></td><td className={cell}><Status s={r.status} /></td></tr>)}<tr className="font-bold"><td className="px-2 py-3" colSpan={2}>{t('Total')}</td><td className="px-2 text-end"><Money n={tot.total} /></td><td className="px-2 text-end"><Money n={tot.paid} /></td><td /></tr></tbody></table></div>
      {c.notes && <p className="mt-5">{c.notes}</p>}<div className="mt-16 grid grid-cols-2 gap-12 text-sm"><p className="border-t border-ink pt-2">{t('For the center')}</p><p className="border-t border-ink pt-2">{t('For the client')}</p></div>
    </Paper>
  );
}
function PayslipDoc({ id }: { id: string }) {
  const { t, name, month } = useI18n(); const db = useDb(); const p = byId(db.payslips, id); const e = byId(db.employees, p?.employeeId); if (!p || !e) return <Missing />;
  const rows: [string, number][] = [[t('Basic salary'), p.basic], [t('Allowances'), p.allowances], [t('Absence ({n} days)', { n: p.absentDays }), -p.absence], [t('Unpaid leave ({n} days)', { n: p.unpaidDays }), -p.unpaid], [t('Advances'), -p.advances], [t('Other deductions'), -p.other]];
  return (
    <Paper title={t('Payslip')} meta={[[t('Month'), month(p.month, true)], [t('Paid on'), <DateText d={byId(db.payrollRuns, p.runId)?.date} />]]}>
      <div className="my-6"><p className="text-lg font-bold">{name(e)}</p><p>{t(e.title)}, {t(e.department)}</p><p className="text-sm text-ink-2">{t('Bank')}: {t(e.bank)} &middot; {t('IBAN')}: <Code>{maskIban(e.iban)}</Code></p></div>
      <table className="w-full border-collapse"><tbody>{rows.map(([l, n]) => <tr key={l}><td className={cell}>{l}</td><td className={`${cell} text-end`}><Money n={n || 0} /></td></tr>)}<tr className="text-lg font-bold"><td className="px-2 py-4">{t('Net salary')}</td><td className="px-2 text-end"><Money n={p.net} /></td></tr></tbody></table>
    </Paper>
  );
}
function ReportDoc({ id }: { id: string }) { const { t } = useI18n(); return <Paper wide title={t(reportTitle(id))} meta={[[t('Printed on'), dmy(today())]]}><div className="mt-6 [&_a]:text-ink! [&_table]:text-[13px]"><ReportBody id={id} print /></div></Paper>; }
export const maskIban = (s: string) => (s ? `${s.slice(0, 4)} **** **** ${s.slice(-4)}` : '-');
