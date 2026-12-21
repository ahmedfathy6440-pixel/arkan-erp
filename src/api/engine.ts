/**
 * Derived facts. Nothing here writes. Contract status, balances, overdue amounts, alerts and reports are
 * always computed from stored records, so every screen shows the same number for the same question.
 */
import type {
  Attendance, Cheque, Client, Contract, ContractStatus, DB, Employee, ExpenseCategory, Installment, Invoice, LedgerLine, Unit, UnitType,
} from './types';
import { addDays, addMonths, datesBetween, diffDays, minutes, monthEnd, monthOf, monthStart, parse, today } from './dates';

export const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const sum = <T,>(a: T[], f: (x: T) => number) => r2(a.reduce((s, x) => s + f(x), 0));
export const byId = <T extends { id: string }>(a: T[], id: string | null | undefined) => (id ? a.find((x) => x.id === id) : undefined);

export class AppError extends Error {
  params: Record<string, string>;
  constructor(message: string, params: Record<string, string> = {}) { super(message); this.params = params; }
}

/* ---------- chart of accounts ---------- */
export type AccountType = 'asset' | 'liability' | 'equity' | 'income' | 'expense';
export const ACCOUNTS: { code: string; name: string; type: AccountType }[] = [
  { code: '1000', name: 'Cash on hand', type: 'asset' },
  { code: '1010', name: 'Bank account', type: 'asset' },
  { code: '1020', name: 'Cheques under collection', type: 'asset' },
  { code: '1100', name: 'Accounts receivable', type: 'asset' },
  { code: '1200', name: 'Input VAT recoverable', type: 'asset' },
  { code: '1300', name: 'Employee advances', type: 'asset' },
  { code: '2000', name: 'Output VAT payable', type: 'liability' },
  { code: '2100', name: 'Security deposits held', type: 'liability' },
  { code: '3000', name: "Owner's capital", type: 'equity' },
  { code: '4000', name: 'Office rent income', type: 'income' },
  { code: '4010', name: 'Dedicated desk income', type: 'income' },
  { code: '4020', name: 'Flexi desk income', type: 'income' },
  { code: '4030', name: 'Ejari desk income', type: 'income' },
  { code: '4040', name: 'Meeting room income', type: 'income' },
  { code: '4090', name: 'Other income', type: 'income' },
  { code: '5010', name: 'Building rent', type: 'expense' },
  { code: '5020', name: 'Utilities', type: 'expense' },
  { code: '5030', name: 'Salaries', type: 'expense' },
  { code: '5040', name: 'Maintenance', type: 'expense' },
  { code: '5050', name: 'Marketing', type: 'expense' },
  { code: '5090', name: 'Other expenses', type: 'expense' },
];
export const INCOME_ACCOUNT: Record<UnitType, string> = { office: '4000', dedicated: '4010', flexi: '4020', ejari: '4030', meeting: '4040' };
export const EXPENSE_ACCOUNT: Record<ExpenseCategory, string> = {
  rent: '5010', utilities: '5020', salaries: '5030', maintenance: '5040', marketing: '5050', other: '5090',
};

/* ---------- contracts and units ---------- */
export const maxAlertDays = (db: DB) => Math.max(0, ...db.settings.alertDays);

export function contractStatus(db: DB, c: Contract, t = today()): ContractStatus {
  if (c.stored !== 'live') return c.stored;
  if (c.end < t) return 'expired';
  return diffDays(t, c.end) <= maxAlertDays(db) ? 'expiring' : 'active';
}

/** The contract that holds a unit today. An expired contract still holds its unit until it is renewed or closed. */
export function unitContract(db: DB, unitId: string, t = today()): Contract | undefined {
  const c = db.contracts.filter((x) => x.unitIds.includes(unitId) && (x.stored === 'live' || (x.stored === 'renewed' && x.end >= t)));
  return c.find((x) => x.stored === 'live' && x.start <= t) ?? c.find((x) => x.stored === 'live') ?? c[0];
}
export type UnitStatus = 'free' | 'occupied' | 'expiring' | 'expired';
export function unitStatus(db: DB, unitId: string, t = today()): UnitStatus {
  const c = unitContract(db, unitId, t);
  if (!c) return 'free';
  const s = contractStatus(db, c, t);
  return s === 'expiring' || s === 'expired' ? s : 'occupied';
}
/** One pass over contracts instead of one per unit. Used by the desk board and the dashboard. */
export function unitStatusMap(db: DB): Map<string, { status: UnitStatus; contract?: Contract }> {
  const m = new Map<string, { status: UnitStatus; contract?: Contract }>();
  const held = new Set<string>();
  for (const c of db.contracts) if (c.stored === 'live' || c.stored === 'renewed') c.unitIds.forEach((u) => held.add(u));
  for (const u of db.units) {
    if (!held.has(u.id)) { m.set(u.id, { status: 'free' }); continue; }
    m.set(u.id, { status: unitStatus(db, u.id), contract: unitContract(db, u.id) });
  }
  return m;
}
export const activeUnits = (db: DB, type?: UnitType) => db.units.filter((u) => !u.archived && (!type || u.type === type));
export const unitCodes = (db: DB, c: Contract) => c.unitIds.map((id) => byId(db.units, id)?.code ?? '-').join(', ');
export function occupancy(db: DB, type: UnitType) {
  const map = unitStatusMap(db); const units = activeUnits(db, type);
  const used = units.filter((u) => map.get(u.id)!.status !== 'free').length;
  return { used, total: units.length, pct: units.length ? Math.round((used / units.length) * 100) : 0 };
}

/* ---------- receivables ---------- */
export type ReceivableStatus = 'paid' | 'partial' | 'overdue' | 'covered' | 'due' | 'upcoming' | 'cancelled';
export interface Receivable {
  kind: 'installment' | 'invoice'; id: string; clientId: string; contractId: string | null; dueDate: string;
  total: number; paid: number; credited: number; balance: number; covered: boolean; status: ReceivableStatus;
  daysLate: number; isDeposit: boolean; seq: number; invoiceId: string | null;
}
const paidFor = (db: DB, kind: 'installment' | 'invoice', id: string) =>
  r2(db.payments.reduce((s, p) => (p.status === 'reversed' ? s : s + p.allocations.reduce((a, x) => (x.kind === kind && x.id === id ? a + x.amount : a), 0)), 0));
const creditedFor = (db: DB, invoiceId: string | null) =>
  invoiceId ? sum(db.invoices.filter((i) => i.type === 'credit' && i.refInvoiceId === invoiceId), (i) => i.total) : 0;

function finish(db: DB, base: Omit<Receivable, 'paid' | 'credited' | 'balance' | 'covered' | 'status' | 'daysLate'>, cancelled: boolean, t: string): Receivable {
  const paid = paidFor(db, base.kind, base.id);
  const credited = creditedFor(db, base.invoiceId);
  const balance = cancelled ? 0 : Math.max(0, r2(base.total - paid - credited));
  const held = base.kind === 'installment' ? sum(db.cheques.filter((q) => q.installmentId === base.id && q.status === 'pending'), (q) => q.amount) : 0;
  const covered = balance > 0 && held >= balance - 0.005;
  const late = base.dueDate < t;
  const status: ReceivableStatus = cancelled ? 'cancelled' : balance <= 0 ? 'paid' : covered ? 'covered' : late ? 'overdue'
    : paid > 0 ? 'partial' : diffDays(t, base.dueDate) <= db.settings.installmentDays ? 'due' : 'upcoming';
  return { ...base, paid, credited, balance, covered, status, daysLate: status === 'overdue' ? diffDays(base.dueDate, t) : 0 };
}
export const installmentState = (db: DB, i: Installment, t = today()): Receivable => finish(db, {
  kind: 'installment', id: i.id, clientId: i.clientId, contractId: i.contractId, dueDate: i.dueDate, total: i.total,
  isDeposit: i.kind === 'deposit', seq: i.seq, invoiceId: i.invoiceId,
}, i.cancelled, t);
export const invoiceState = (db: DB, i: Invoice, t = today()): Receivable => finish(db, {
  kind: 'invoice', id: i.id, clientId: i.clientId, contractId: i.contractId, dueDate: i.dueDate, total: i.total, isDeposit: false, seq: 0, invoiceId: i.id,
}, false, t);

/** Everything a client can owe: contract installments plus manual invoices. */
export function receivables(db: DB, f: { clientId?: string; contractId?: string } = {}, t = today()): Receivable[] {
  const ok = (x: { clientId: string; contractId: string | null }) => (!f.clientId || x.clientId === f.clientId) && (!f.contractId || x.contractId === f.contractId);
  return [
    ...db.installments.filter(ok).map((i) => installmentState(db, i, t)),
    ...db.invoices.filter((i) => i.type === 'invoice' && !i.installmentId && ok(i)).map((i) => invoiceState(db, i, t)),
  ].sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.seq - b.seq);
}
/** Balance of an invoice, whether it came from a contract installment or was written by hand. */
export function invoiceBalance(db: DB, i: Invoice): Receivable | undefined {
  if (i.type === 'credit') return undefined;
  const inst = byId(db.installments, i.installmentId);
  return inst ? installmentState(db, inst) : invoiceState(db, i);
}
export const totals = (r: Receivable[]) => ({
  total: sum(r.filter((x) => x.status !== 'cancelled'), (x) => x.total), paid: sum(r, (x) => x.paid),
  balance: sum(r, (x) => x.balance), overdue: sum(r.filter((x) => x.status === 'overdue'), (x) => x.balance),
});
export const chequeState = (db: DB, q: Cheque) => (q.status === 'pending' && byId(db.installments, q.installmentId)?.cancelled ? 'returned' : q.status);

export function contractChain(db: DB, c: Contract): Contract[] {
  const out = [c]; let p = byId(db.contracts, c.previousContractId);
  while (p && !out.includes(p)) { out.push(p); p = byId(db.contracts, p.previousContractId); }
  return out;
}
/** A deposit follows the client through renewals, so it is summed over the whole contract chain. */
export function depositHeld(db: DB, c: Contract): number {
  const ids = contractChain(db, c).map((x) => x.id);
  const inn = sum(db.installments.filter((i) => i.kind === 'deposit' && ids.includes(i.contractId)), (i) =>
    sum(db.payments.filter((p) => p.status !== 'reversed'), (p) => p.allocations.reduce((s, a) => (a.id === i.id ? s + a.amount : s), 0)));
  const out = sum(db.ledger.filter((l) => l.sourceType === 'depositRefund' && ids.includes(l.sourceId)), (l) => sum(l.lines, (x) => (x.account === '2100' ? x.debit : 0)));
  return r2(inn - out);
}

/* ---------- attendance ---------- */
export type DayStatus = 'present' | 'late' | 'early' | 'lateEarly' | 'absent' | 'leave' | 'off' | 'none';
export function dayStatus(db: DB, e: Employee, date: string, rec?: Attendance, t = today()): DayStatus {
  const s = db.settings;
  if (rec?.in) {
    const late = minutes(rec.in) > minutes(s.shiftStart) + s.graceMinutes;
    const early = !!rec.out && minutes(rec.out) < minutes(s.shiftEnd);
    return late && early ? 'lateEarly' : late ? 'late' : early ? 'early' : 'present';
  }
  if (s.weekend.includes(parse(date).getDay())) return 'off';
  if (db.leaves.some((l) => l.employeeId === e.id && l.status === 'approved' && l.from <= date && l.to >= date)) return 'leave';
  if (date >= t || date < e.joinDate || date < s.attendanceStart) return 'none';
  return 'absent';
}
export const attendanceOn = (db: DB, employeeId: string, date: string) => db.attendance.find((a) => a.employeeId === employeeId && a.date === date);
export function monthAttendance(db: DB, e: Employee, month: string) {
  const days = datesBetween(monthStart(month), monthEnd(month)).map((d) => { const rec = attendanceOn(db, e.id, d); return { date: d, rec, status: dayStatus(db, e, d, rec) }; });
  const n = (...s: DayStatus[]) => days.filter((d) => s.includes(d.status)).length;
  return {
    days, present: n('present', 'late', 'early', 'lateEarly'), late: n('late', 'lateEarly'), early: n('early', 'lateEarly'), absent: n('absent'), leave: n('leave'),
    hours: r2(days.reduce((s, d) => s + (d.rec?.in && d.rec.out ? Math.max(0, minutes(d.rec.out) - minutes(d.rec.in)) / 60 : 0), 0)),
  };
}
export const ANNUAL_LEAVE = 30;
export function leaveBalance(db: DB, employeeId: string, year = today().slice(0, 4)) {
  const used = sum(db.leaves.filter((l) => l.employeeId === employeeId && l.type === 'annual' && l.status === 'approved' && l.from.startsWith(year)), (l) => l.days);
  return { entitled: ANNUAL_LEAVE, used, left: ANNUAL_LEAVE - used };
}

/* ---------- payroll ---------- */
export interface PayLine { employee: Employee; basic: number; allowances: number; absentDays: number; absence: number; unpaidDays: number; unpaid: number; advances: number; other: number; net: number }
export function payrollPreview(db: DB, month: string, other: Record<string, number> = {}): PayLine[] {
  const from = monthStart(month), to = monthEnd(month);
  return db.employees.filter((e) => e.active && e.joinDate <= to).map((e) => {
    const gross = r2(e.basic + e.allowances); const perDay = gross / 30;
    const absentDays = monthAttendance(db, e, month).absent;
    const unpaidDays = db.leaves.filter((l) => l.employeeId === e.id && l.type === 'unpaid' && l.status === 'approved')
      .reduce((s, l) => { const a = l.from > from ? l.from : from, b = l.to < to ? l.to : to; return a <= b ? s + diffDays(a, b) + 1 : s; }, 0);
    const absence = r2(Math.min(gross, absentDays * perDay));
    const unpaid = r2(Math.min(gross - absence, unpaidDays * perDay));
    const o = r2(Math.min(Math.max(0, other[e.id] ?? 0), gross - absence - unpaid));
    const advances = r2(Math.min(sum(db.advances.filter((a) => a.employeeId === e.id && !a.payrollRunId && a.date <= to), (a) => a.amount), gross - absence - unpaid - o));
    return { employee: e, basic: e.basic, allowances: e.allowances, absentDays, absence, unpaidDays, unpaid, advances, other: o, net: r2(gross - absence - unpaid - o - advances) };
  });
}

/* ---------- alerts ---------- */
export type AlertKind = 'contract_expiring' | 'contract_expired' | 'installment_due' | 'installment_overdue' | 'cheque_due' | 'cheque_bounced' | 'license' | 'employee_doc';
export interface Alert {
  key: string; kind: AlertKind; severity: 'danger' | 'warning' | 'info'; title: string; params: Record<string, string>;
  client?: Client; contract?: Contract; employee?: Employee; date: string; days: number; amount: number | null; link: string;
  snoozedUntil: string | null; contacted: { date: string; note: string } | null;
}
export const DOC_NAME = { passport: 'Passport', visa: 'Visa', eid: 'Emirates ID', labour: 'Labour card' } as const;

export function alerts(db: DB, t = today()): Alert[] {
  const out: Omit<Alert, 'snoozedUntil' | 'contacted'>[] = [];
  const S = db.settings; const maxDays = maxAlertDays(db);
  for (const c of db.contracts) {
    if (c.stored !== 'live') continue;
    const days = diffDays(t, c.end); const client = byId(db.clients, c.clientId); const link = `/contracts/${c.id}`;
    const params = { number: c.number, units: unitCodes(db, c) };
    if (days < 0) out.push({ key: `contract_expired:${c.id}`, kind: 'contract_expired', severity: 'danger', title: c.type === 'ejari' ? 'Ejari contract expired' : 'Contract expired', params, client, contract: c, date: c.end, days, amount: c.rent || null, link });
    else if (days <= maxDays) out.push({ key: `contract_expiring:${c.id}`, kind: 'contract_expiring', severity: days <= 14 ? 'danger' : 'warning', title: c.type === 'ejari' ? 'Ejari contract ending soon' : 'Contract ending soon', params, client, contract: c, date: c.end, days, amount: c.rent || null, link });
  }
  const bounced = new Set<string>();
  for (const q of db.cheques) {
    const inst = byId(db.installments, q.installmentId); if (!inst || inst.cancelled) continue;
    const c = byId(db.contracts, q.contractId); const client = byId(db.clients, q.clientId);
    const base = { client, contract: c, date: q.date, days: diffDays(t, q.date), link: `/contracts/${q.contractId}`, params: { number: q.number, bank: q.bank, units: c ? unitCodes(db, c) : '' } };
    if (q.status === 'pending' && q.date <= t) out.push({ ...base, key: `cheque_due:${q.id}`, kind: 'cheque_due', severity: 'info', title: 'Cheque due for deposit', amount: q.amount });
    if (q.status === 'bounced' && !bounced.has(inst.id)) {
      const st = installmentState(db, inst, t);
      if (st.balance > 0 && !st.covered) { bounced.add(inst.id); out.push({ ...base, key: `cheque_bounced:${q.id}`, kind: 'cheque_bounced', severity: 'danger', title: 'Bounced cheque', amount: st.balance }); }
    }
  }
  for (const r of receivables(db, {}, t)) {
    if (r.balance <= 0 || r.covered || bounced.has(r.id)) continue;
    const days = diffDays(t, r.dueDate); const c = byId(db.contracts, r.contractId); const client = byId(db.clients, r.clientId);
    const inv = byId(db.invoices, r.invoiceId);
    const base = { client, contract: c, date: r.dueDate, days, amount: r.balance, link: c ? `/contracts/${c.id}` : `/accounting/invoices/${r.id}`, params: { number: c?.number ?? inv?.number ?? '', units: c ? unitCodes(db, c) : '' } };
    if (days < 0) out.push({ ...base, key: `installment_overdue:${r.id}`, kind: 'installment_overdue', severity: 'danger', title: 'Payment overdue' });
    else if (days <= S.installmentDays) out.push({ ...base, key: `installment_due:${r.id}`, kind: 'installment_due', severity: 'info', title: 'Payment due soon' });
  }
  const dealt = new Set(db.contracts.filter((c) => c.stored === 'live').map((c) => c.clientId));
  for (const c of db.clients) {
    if (!c.licenseExpiry || !dealt.has(c.id)) continue;
    const days = diffDays(t, c.licenseExpiry);
    if (days <= S.licenseDays) out.push({ key: `license:${c.id}`, kind: 'license', severity: days < 0 ? 'danger' : 'warning', title: days < 0 ? 'Trade license expired' : 'Trade license expiring', params: { number: c.licenseNo }, client: c, date: c.licenseExpiry, days, amount: null, link: `/clients/${c.id}` });
  }
  for (const d of db.employeeDocs) {
    const e = byId(db.employees, d.employeeId); if (!e?.active) continue;
    const days = diffDays(t, d.expiry);
    if (days <= S.employeeDocDays) out.push({ key: `employee_doc:${d.id}`, kind: 'employee_doc', severity: days < 0 ? 'danger' : 'warning', title: days < 0 ? 'Employee document expired' : 'Employee document expiring', params: { doc: DOC_NAME[d.type], number: d.number }, employee: e, date: d.expiry, days, amount: null, link: `/hr/employees/${e.id}` });
  }
  const rank = { danger: 0, warning: 1, info: 2 };
  return out.map((a) => {
    const acts = db.alertActions.filter((x) => x.alertKey === a.key);
    const snooze = acts.filter((x) => x.action === 'snoozed').at(-1); const contact = acts.filter((x) => x.action === 'contacted').at(-1);
    return { ...a, snoozedUntil: snooze?.until && snooze.until > t ? snooze.until : null, contacted: contact ? { date: contact.date, note: contact.note } : null };
  }).sort((a, b) => rank[a.severity] - rank[b.severity] || a.days - b.days);
}

/* ---------- ledger and reports ---------- */
export const accountName = (code: string) => ACCOUNTS.find((a) => a.code === code)?.name ?? code;
export function ledgerRows(db: DB, from: string, to: string) { return db.ledger.filter((l) => l.date >= from && l.date <= to); }
export function trialBalance(db: DB, to = today()) {
  const m = new Map<string, LedgerLine>();
  for (const e of db.ledger) if (e.date <= to) for (const l of e.lines) {
    const x = m.get(l.account) ?? { account: l.account, debit: 0, credit: 0 }; x.debit += l.debit; x.credit += l.credit; m.set(l.account, x);
  }
  return ACCOUNTS.map((a) => { const x = m.get(a.code); const net = r2((x?.debit ?? 0) - (x?.credit ?? 0)); return { ...a, debit: net > 0 ? net : 0, credit: net < 0 ? -net : 0 }; });
}
/** Profit and loss by month, read from the ledger. Income positive, expenses positive. */
export function profitLoss(db: DB, months: string[]) {
  const rows = ACCOUNTS.filter((a) => a.type === 'income' || a.type === 'expense').map((a) => ({ ...a, values: months.map(() => 0) }));
  const ix = new Map(rows.map((r, i) => [r.code, i])); const mi = new Map(months.map((m, i) => [m, i]));
  for (const e of db.ledger) { const m = mi.get(monthOf(e.date)); if (m === undefined) continue; for (const l of e.lines) { const i = ix.get(l.account); if (i !== undefined) rows[i].values[m] += rows[i].type === 'income' ? l.credit - l.debit : l.debit - l.credit; } }
  rows.forEach((r) => { r.values = r.values.map(r2); });
  const tot = (type: AccountType) => months.map((_, m) => sum(rows.filter((r) => r.type === type), (r) => r.values[m]));
  const income = tot('income'), expense = tot('expense');
  return { rows, income, expense, net: income.map((v, i) => r2(v - expense[i])) };
}
export const BUCKETS = ['0-30', '31-60', '61-90', '90+'] as const;
export function aging(db: DB, t = today()) {
  const m = new Map<string, { client: Client; buckets: number[]; total: number }>();
  for (const r of receivables(db, {}, t)) {
    if (r.status !== 'overdue') continue;
    const client = byId(db.clients, r.clientId); if (!client) continue;
    const row = m.get(client.id) ?? { client, buckets: [0, 0, 0, 0], total: 0 };
    const b = r.daysLate <= 30 ? 0 : r.daysLate <= 60 ? 1 : r.daysLate <= 90 ? 2 : 3;
    row.buckets[b] = r2(row.buckets[b] + r.balance); row.total = r2(row.total + r.balance); m.set(client.id, row);
  }
  return [...m.values()].sort((a, b) => b.total - a.total);
}
export function vatSummary(db: DB, from: string, to: string) {
  const inv = db.invoices.filter((i) => i.date >= from && i.date <= to); const exp = db.expenses.filter((e) => e.date >= from && e.date <= to && e.vat > 0);
  const sales = inv.filter((i) => i.type === 'invoice'), credits = inv.filter((i) => i.type === 'credit');
  const netSales = r2(sum(sales, (i) => i.net) - sum(credits, (i) => i.net)); const output = r2(sum(sales, (i) => i.vat) - sum(credits, (i) => i.vat));
  const netPurchases = sum(exp, (e) => e.net); const input = sum(exp, (e) => e.vat);
  return { sales: sum(sales, (i) => i.net), salesVat: sum(sales, (i) => i.vat), credits: sum(credits, (i) => i.net), creditsVat: sum(credits, (i) => i.vat), netSales, output, netPurchases, input, net: r2(output - input) };
}
export function accountBook(db: DB, accounts: string[], from: string, to: string) {
  const hits = db.ledger.filter((l) => l.lines.some((x) => accounts.includes(x.account))).sort((a, b) => a.date.localeCompare(b.date));
  const val = (l: (typeof hits)[number]) => l.lines.filter((x) => accounts.includes(x.account)).reduce((s, x) => ({ d: s.d + x.debit, c: s.c + x.credit }), { d: 0, c: 0 });
  let bal = sum(hits.filter((l) => l.date < from), (l) => { const v = val(l); return v.d - v.c; });
  const opening = bal;
  const rows = hits.filter((l) => l.date >= from && l.date <= to).map((l) => { const v = val(l); bal = r2(bal + v.d - v.c); return { entry: l, debit: r2(v.d), credit: r2(v.c), balance: bal }; });
  return { opening, rows, closing: bal };
}
export function kpis(db: DB, t = today()) {
  const m = monthOf(t); const rec = receivables(db, {}, t);
  return {
    active: db.contracts.filter((c) => c.stored === 'live' && c.end >= t).length,
    expiring30: db.contracts.filter((c) => c.stored === 'live' && c.end >= t && diffDays(t, c.end) <= 30).length,
    overdue: totals(rec).overdue, overdueCount: rec.filter((r) => r.status === 'overdue').length,
    collected: sum(db.payments.filter((p) => p.status === 'posted' && monthOf(p.date) === m), (p) => p.amount),
    present: db.attendance.filter((a) => a.date === t && a.in).length, staff: db.employees.filter((e) => e.active).length,
  };
}
export const overlaps = (a: { start: string; end: string }, b: { start: string; end: string }) => a.start <= b.end && b.start <= a.end;
/** Units that can be contracted for a period. A live contract blocks its unit even after expiry, until it is closed. */
export function unitBlocker(db: DB, unitId: string, start: string, end: string, ignoreId?: string | null): Contract | undefined {
  return db.contracts.find((c) => c.id !== ignoreId && c.unitIds.includes(unitId) && (c.stored === 'live' ? start <= (c.end < today() ? '9999-12-31' : c.end) && end >= c.start : c.stored === 'renewed' && overlaps(c, { start, end })));
}
export const freeUnits = (db: DB, type: UnitType, start: string, end: string): Unit[] => activeUnits(db, type).filter((u) => !unitBlocker(db, u.id, start, end));
export const defaultEnd = (start: string, months: number) => addDays(addMonths(start, months), -1);
