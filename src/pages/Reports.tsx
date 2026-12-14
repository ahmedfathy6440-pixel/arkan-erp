import type { ReactNode } from 'react';
import { Download, Printer } from 'lucide-react';
import { useI18n } from '../i18n';
import { useDb } from '../api/store';
import { accountBook, aging, BUCKETS, byId, profitLoss, r2, sum, vatSummary } from '../api/engine';
import { addMonths, dmy, lastMonths, monthOf, monthStart, today } from '../api/dates';
import { go, usePath, useQuery } from '../router';
import { Button, Code, csv, cx, DateText, Empty, FilterSelect, LinkButton, Money, PageHead, Panel, Table, Tabs, TextLink } from '../ui/kit';
import { Range } from './Accounting';
import { METHOD } from './Money';

const TABS = [['pl', 'Profit and loss'], ['aging', 'Receivables aging'], ['collections', 'Collections'], ['vat', 'VAT summary'], ['cash', 'Cash and bank book']] as const;

export function ReportsPage({ tab }: { tab: string }) {
  const { t } = useI18n(); const id = TABS.some((x) => x[0] === tab) ? tab : 'pl';
  return (
    <>
      <PageHead title={t('Reports')} /><Tabs label={t('Reports')} value={id} onChange={(x) => go(`/reports/${x}`)} items={TABS.map(([k, l]) => ({ id: k, label: t(l) }))} />
      <ReportBody id={id} />
    </>
  );
}
/** The same component feeds the screen and the printed page, so both always show the same figures. */
export function ReportBody({ id, print }: { id: string; print?: boolean }) { return id === 'aging' ? <Aging print={print} /> : id === 'collections' ? <Collections print={print} /> : id === 'vat' ? <Vat print={print} /> : id === 'cash' ? <CashBook print={print} /> : <ProfitLoss print={print} />; }

function Frame({ id, title, filters, rows, children, print, period }: { period?: string; id: string; title: string; filters?: ReactNode; rows: (string | number)[][]; children: ReactNode; print?: boolean }) {
  const { t } = useI18n(); const q = usePath().split('?')[1];
  if (print) return <><p className="mb-3 font-semibold">{title}{period && <>, {period}</>}</p>{children}</>;
  return <Panel flush title={title} actions={<><Button small icon={Download} onClick={() => csv(`arkan-${id}-${today()}`, rows)}>{t('Export CSV')}</Button><LinkButton small icon={Printer} to={`/print/report-${id}${q ? `?${q}` : ''}`}>{t('Print or save PDF')}</LinkButton></>}>{filters && <div className="flex flex-wrap gap-2 border-b border-line p-3">{filters}</div>}{children}</Panel>;
}
const useRange = (back: number): [string, string, (p: Record<string, string>) => void] => { const [q, set] = useQuery(); return [q.get('from') ?? addMonths(monthStart(monthOf(today())), -back), q.get('to') ?? today(), set]; };
const th = 'border-b border-line bg-sunken px-3 py-2 text-[13px] font-semibold text-ink-2 whitespace-nowrap';

function ProfitLoss({ print }: { print?: boolean }) {
  const { t, month, num } = useI18n(); const db = useDb(); const [q, set] = useQuery(); const n = Number(q.get('months') ?? (print ? 6 : 12)); const months = lastMonths([3, 6, 12].includes(n) ? n : 12); const pl = profitLoss(db, months);
  const group = (type: string) => pl.rows.filter((r) => r.type === type && r.values.some((v) => v)); const cell = (v: number) => <bdi className={cx('num', v < 0 && 'text-bad')}>{num(v)}</bdi>;
  const line = (label: string, values: number[], strong?: boolean) => <tr key={label} className={cx('border-b border-line', strong && 'bg-sunken font-bold')}><th scope="row" className={cx('sticky start-0 px-4 py-2 text-start whitespace-nowrap', strong ? 'bg-sunken font-bold' : 'bg-surface font-normal')}>{label}</th>{values.map((v, i) => <td key={i} className="px-3 text-end">{cell(v)}</td>)}<td className="px-4 text-end font-bold">{cell(sum(values, (x) => x))}</td></tr>;
  const csvRow = (l: string, v: number[]) => [l, ...v, sum(v, (x) => x)];
  const rows = [[t('AED'), ...months.map((m) => month(m, true)), t('Total')], ...group('income').map((r) => csvRow(t(r.name), r.values)), csvRow(t('Total income'), pl.income), ...group('expense').map((r) => csvRow(t(r.name), r.values)), csvRow(t('Total expenses'), pl.expense), csvRow(t('Net profit'), pl.net)];
  return (
    <Frame id="pl" print={print} title={t('Profit and loss by month, in AED before VAT')} rows={rows} filters={<FilterSelect label={t('Period')} value={String(months.length)} onChange={(v) => set({ months: v })} options={[3, 6, 12].map((x) => [String(x), t('Last {n} months', { n: x })])} />}>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t('Profit and loss')}><table className="w-full border-collapse text-[14.5px]"><thead><tr><th className={cx(th, 'sticky start-0 ps-4 text-start')}>{t('Account')}</th>{months.map((m) => <th key={m} className={cx(th, 'text-end')}>{month(m)} <span className="num">{m.slice(2, 4)}</span></th>)}<th className={cx(th, 'pe-4 text-end')}>{t('Total')}</th></tr></thead>
        <tbody>{group('income').map((r) => line(t(r.name), r.values))}{line(t('Total income'), pl.income, true)}{group('expense').map((r) => line(t(r.name), r.values))}{line(t('Total expenses'), pl.expense, true)}{line(t('Net profit'), pl.net, true)}</tbody></table></div>
    </Frame>
  );
}
function Aging({ print }: { print?: boolean }) {
  const { t, name } = useI18n(); const db = useDb(); const rows = aging(db); const tot = BUCKETS.map((_, i) => sum(rows, (r) => r.buckets[i])); const all = sum(rows, (r) => r.total); const heads = BUCKETS.map((b) => t('{n} days', { n: b }));
  return (
    <Frame id="aging" print={print} title={t('Overdue by client and age')} rows={[[t('Client'), ...heads, t('Total')], ...rows.map((r) => [name(r.client), ...r.buckets, r.total]), [t('Total'), ...tot, all]]}>
      <Table page={print ? 500 : 25} label={t('Receivables aging')} rows={rows} rowKey={(r) => r.client.id} empty={<Empty title={t('Nobody is late')} body={t('Every payment that has fallen due is paid or covered by a cheque.')} />} cols={[
        { key: 'c', head: t('Client'), sort: (r) => name(r.client), cell: (r) => <TextLink to={`/clients/${r.client.id}`} className="block min-w-44">{name(r.client)}</TextLink> }, ...BUCKETS.map((b, i) => ({ key: b, head: heads[i], end: true, sort: (r: (typeof rows)[0]) => r.buckets[i], cell: (r: (typeof rows)[0]) => (r.buckets[i] ? <Money n={r.buckets[i]} /> : '-') })), { key: 't', head: t('Total'), end: true, sort: (r) => r.total, cell: (r) => <Money n={r.total} strong /> },
      ]} foot={<tr><td className="px-4 py-2.5">{t('Total')}</td>{tot.map((x, i) => <td key={i} className="px-3 text-end"><Money n={x} /></td>)}<td className="px-3 pe-4 text-end" data-testid="aging-total"><Money n={all} /></td></tr>} />
      <p className="border-t border-line px-4 py-3 text-sm text-ink-2">{t('Payments covered by a cheque in hand are not counted as overdue.')}</p>
    </Frame>
  );
}
function Collections({ print }: { print?: boolean }) {
  const { t, name } = useI18n(); const db = useDb(); const [from, to, set] = useRange(0); const rows = db.payments.filter((p) => p.status === 'posted' && p.date >= from && p.date <= to).sort((a, b) => a.date.localeCompare(b.date)); const by = (['bank', 'cash', 'card', 'cheque'] as const).map((m) => [m, sum(rows.filter((p) => p.method === m), (p) => p.amount)] as const); const total = sum(rows, (p) => p.amount);
  return (
    <Frame period={`${dmy(from)} - ${dmy(to)}`} id="collections" print={print} title={t('Money collected')} filters={<Range from={from} to={to} set={set} />} rows={[[t('Date'), t('Receipt'), t('Client'), t('Method'), t('Amount')], ...rows.map((p) => [dmy(p.date), p.receiptNo, name(byId(db.clients, p.clientId)), t(METHOD[p.method]), p.amount]), [t('Total'), '', '', '', total]]}>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 border-b border-line px-4 py-3">{by.map(([m, v]) => <div key={m}><dt className="text-sm text-ink-2">{t(METHOD[m])}</dt><dd><Money n={v} strong /></dd></div>)}</dl>
      <Table page={print ? 2000 : 25} label={t('Collections')} rows={rows} rowKey={(p) => p.id} empty={<Empty title={t('No payments in this period')} body={t('Choose a longer period to see more.')} />} cols={[{ key: 'd', head: t('Date'), sort: (p) => p.date, cell: (p) => <DateText d={p.date} /> }, { key: 'n', head: t('Receipt'), cell: (p) => <TextLink to={`/print/receipt/${p.id}`}><Code>{p.receiptNo}</Code></TextLink> }, { key: 'c', head: t('Client'), sort: (p) => name(byId(db.clients, p.clientId)), cell: (p) => name(byId(db.clients, p.clientId)) }, { key: 'm', head: t('Method'), sort: (p) => p.method, cell: (p) => t(METHOD[p.method]) }, { key: 'a', head: t('Amount'), end: true, sort: (p) => p.amount, cell: (p) => <Money n={p.amount} /> }]}
        foot={<tr><td className="px-4 py-2.5" colSpan={4}>{t('Total')}</td><td className="px-3 pe-4 text-end"><Money n={total} /></td></tr>} />
    </Frame>
  );
}
function Vat({ print }: { print?: boolean }) {
  const { t } = useI18n(); const db = useDb(); const [from, to, set] = useRange(2); const v = vatSummary(db, from, to);
  const rows: [string, number, number, boolean?][] = [[t('Sales, tax invoices'), v.sales, v.salesVat], [t('Less credit notes'), -v.credits, -v.creditsVat], [t('Output VAT'), v.netSales, v.output, true], [t('Purchases with VAT'), v.netPurchases, v.input], [t('Input VAT'), v.netPurchases, v.input, true]];
  return (
    <Frame period={`${dmy(from)} - ${dmy(to)}`} id="vat" print={print} title={t('VAT summary for the period')} filters={<Range from={from} to={to} set={set} />} rows={[[`${dmy(from)} - ${dmy(to)}`, t('Amount before VAT'), t('VAT')], ...rows.map(([a, b, c]) => [a, b, c]), [t(v.net >= 0 ? 'Net VAT to pay' : 'Net VAT to recover'), '', r2(Math.abs(v.net))]]}>
      <div className="overflow-x-auto"><table className="w-full max-w-3xl border-collapse"><thead><tr><th className={cx(th, 'ps-4 text-start')}>{t('Item')}</th><th className={cx(th, 'text-end')}>{t('Amount before VAT')}</th><th className={cx(th, 'text-end')}>{t('VAT')}</th></tr></thead><tbody>{rows.map(([a, b, c, strong]) => <tr key={a} className={cx('border-b border-line', strong && 'bg-sunken font-bold')}><td className="px-4 py-2.5">{a}</td><td className="px-3 text-end"><Money n={b} /></td><td className="px-3 text-end"><Money n={c} /></td></tr>)}<tr className="text-lg font-bold"><td className="px-4 py-4">{t(v.net >= 0 ? 'Net VAT to pay' : 'Net VAT to recover')}</td><td /><td className="px-3 text-end"><Money n={Math.abs(v.net)} /></td></tr></tbody></table></div>
      <p className="border-t border-line px-4 py-3 text-sm text-ink-2">{t('A guide for the VAT return, based on invoice dates. Your accountant should check it before filing.')}</p>
    </Frame>
  );
}
function CashBook({ print }: { print?: boolean }) {
  const { t } = useI18n(); const db = useDb(); const [from, to, set] = useRange(0); const [q] = useQuery(); const acc = q.get('acc') ?? '1010'; const list = acc === 'both' ? ['1000', '1010'] : [acc === '1000' ? '1000' : '1010']; const b = accountBook(db, list, from, to); const label = { '1010': 'Bank account', '1000': 'Cash on hand', both: 'Cash and bank together' }[acc] ?? 'Bank account';
  return (
    <Frame period={`${dmy(from)} - ${dmy(to)}`} id="cash" print={print} title={t(label)} filters={<><FilterSelect label={t('Account')} value={acc} onChange={(v) => set({ acc: v })} options={[['1010', t('Bank account')], ['1000', t('Cash on hand')], ['both', t('Cash and bank together')]]} /><Range from={from} to={to} set={set} /></>} rows={[[t('Date'), t('Entry'), t('In'), t('Out'), t('Balance')], [dmy(from), t('Opening balance'), '', '', b.opening], ...b.rows.map((r) => [dmy(r.entry.date), t(r.entry.memo, r.entry.params), r.debit, r.credit, r.balance]), [dmy(to), t('Closing balance'), '', '', b.closing]]}>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 border-b border-line px-4 py-3">{([['Opening balance', b.opening], ['In', sum(b.rows, (r) => r.debit)], ['Out', sum(b.rows, (r) => r.credit)], ['Closing balance', b.closing]] as const).map(([l, v]) => <div key={l}><dt className="text-sm text-ink-2">{t(l)}</dt><dd><Money n={v} strong /></dd></div>)}</dl>
      <Table page={print ? 2000 : 25} label={t('Cash and bank book')} rows={b.rows} rowKey={(r) => r.entry.id} empty={<Empty title={t('No entries in this period')} body={t('Choose a longer period to see more.')} />} cols={[{ key: 'd', head: t('Date'), cell: (r) => <DateText d={r.entry.date} /> }, { key: 'm', head: t('Entry'), cell: (r) => <span className="block min-w-44">{t(r.entry.memo, r.entry.params)}</span> }, { key: 'i', head: t('In'), end: true, cell: (r) => (r.debit ? <Money n={r.debit} /> : '-') }, { key: 'o', head: t('Out'), end: true, cell: (r) => (r.credit ? <Money n={r.credit} /> : '-') }, { key: 'b', head: t('Balance'), end: true, cell: (r) => <Money n={r.balance} strong /> }]} />
    </Frame>
  );
}
export const reportTitle = (id: string) => TABS.find((x) => x[0] === id)?.[1] ?? 'Report';
