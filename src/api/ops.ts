/**
 * Every write in the system. Each function validates first, then changes the draft it is given.
 * The store runs them inside a transaction, so a thrown AppError leaves the data untouched.
 */
import type {
  Allocation, Base, Booking, Cheque, Client, Contract, DB, Employee, EmployeeDocument, Expense, FileRec, Installment, Invoice, InvoiceLine, LeaveRequest,
  LedgerLine, PaymentPlan, PayMethod, Settings, Unit, UnitType, User,
} from './types';
import { addDays, addMonths, diffDays, isDate, minutes, monthEnd, monthOf, nowTime, today } from './dates';
import {
  AppError, byId, chequeState, depositHeld, EXPENSE_ACCOUNT, INCOME_ACCOUNT, installmentState, invoiceBalance, payrollPreview, r2, receivables, sum, unitBlocker,
  unitContract, type Receivable,
} from './engine';

/* ---------- context ---------- */
let actor = 'system';
let stampDate: string | null = null;
export const setActor = (id: string) => { actor = id; };
/** The seed uses this to write history with past dates. */
export const setStamp = (d: string | null) => { stampDate = d; };
const currentDay = () => stampDate ?? today();
const now = () => (stampDate ? `${stampDate}T09:00:00` : `${today()}T${nowTime()}:00`);
const uid = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, '').slice(0, 16);
const base = (): Base => ({ id: uid(), createdAt: now(), updatedAt: now(), createdBy: actor });
const touch = <T extends Base>(x: T, patch: Partial<T>) => Object.assign(x, patch, { updatedAt: now() });
export function need(cond: unknown, message: string, params?: Record<string, string>): asserts cond { if (!cond) throw new AppError(message, params); }
const find = <T extends { id: string }>(a: T[], id: string): T => { const x = byId(a, id); need(x, 'This record no longer exists. Refresh the page.'); return x; };
export const aed = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const log = (db: DB, entity: string, entityId: string, message: string, params?: Record<string, string>) => { db.activity.push({ ...base(), entity, entityId, message, params }); };
const money = (n: number) => Number.isFinite(n) && n > 0;

export function post(db: DB, date: string, ref: string, memo: string, params: Record<string, string>, sourceType: string, sourceId: string, lines: LedgerLine[]) {
  const l = lines.filter((x) => x.debit || x.credit).map((x) => ({ ...x, debit: r2(x.debit), credit: r2(x.credit) }));
  need(Math.abs(sum(l, (x) => x.debit) - sum(l, (x) => x.credit)) < 0.005, 'The ledger entry does not balance.');
  if (l.length) db.ledger.push({ ...base(), date, ref, memo, params, sourceType, sourceId, lines: l });
}
const dr = (account: string, n: number): LedgerLine => ({ account, debit: n, credit: 0 });
const cr = (account: string, n: number): LedgerLine => ({ account, debit: 0, credit: n });
const moneyAccount = (m: PayMethod) => (m === 'cash' ? '1000' : '1010');

export const formatNumber = (fmt: string, n: number, date: string) =>
  fmt.replace('{YYYY}', date.slice(0, 4)).replace(/\{(N+)\}/, (_, x: string) => String(n).padStart(x.length, '0'));

/* ---------- units ---------- */
export interface UnitInput { code: string; type: UnitType; floor: string; size: number; capacity: number; priceMonthly: number; priceYearly: number; notes: string }
export function saveUnit(db: DB, input: UnitInput, id?: string) {
  const code = input.code.trim();
  need(code, 'Enter a unit code.');
  need(!db.units.some((u) => u.id !== id && !u.archived && u.code.toLowerCase() === code.toLowerCase()), 'Another unit already uses the code {code}.', { code });
  need(input.priceMonthly >= 0 && input.priceYearly >= 0 && input.size >= 0, 'Amounts cannot be negative.');
  need(input.capacity >= 1, 'Capacity must be at least 1.');
  if (id) {
    const u = find(db.units, id);
    need(u.type === input.type || !db.contracts.some((c) => c.unitIds.includes(id)), 'This unit has contracts, so its type cannot change.');
    touch(u, { ...input, code }); log(db, 'unit', id, 'Unit {code} updated', { code });
    return u;
  }
  const u: Unit = { ...base(), ...input, code, archived: false };
  db.units.push(u); log(db, 'unit', u.id, 'Unit {code} added', { code });
  return u;
}
export function archiveUnit(db: DB, id: string, archived: boolean) {
  const u = find(db.units, id);
  if (archived) {
    const c = unitContract(db, id);
    need(!c, 'Unit {code} is held by contract {number}. Terminate the contract first.', { code: u.code, number: c?.number ?? '' });
  } else need(!db.units.some((x) => x.id !== id && !x.archived && x.code === u.code), 'Another unit already uses the code {code}.', { code: u.code });
  touch(u, { archived }); log(db, 'unit', id, archived ? 'Unit {code} archived' : 'Unit {code} restored', { code: u.code });
}
const ejariCode = (prefix: string, n: number) => `${prefix}${String(n).padStart(3, '0')}`;
const codeNumber = (code: string) => Number(code.match(/(\d+)$/)?.[1] ?? 0);
export function setEjariTotal(db: DB, total: number) {
  need(Number.isInteger(total) && total >= 0 && total <= 2000, 'Enter a whole number between 0 and 2000.');
  const desks = db.units.filter((u) => u.type === 'ejari' && !u.archived).sort((a, b) => codeNumber(a.code) - codeNumber(b.code));
  const blocked = (u: Unit) => db.contracts.some((c) => c.unitIds.includes(u.id) && (c.stored === 'live' || c.stored === 'draft' || (c.stored === 'renewed' && c.end >= today())));
  const held = desks.filter(blocked).length;
  need(total >= held, 'Cannot reduce to {total} desks. {held} desks are held by contracts, and occupied desks are never removed. The lowest total you can set now is {held}. Terminate contracts first to go lower.', { total: String(total), held: String(held) });
  let added = 0, removed = 0;
  if (total > desks.length) {
    const used = new Set(desks.map((d) => codeNumber(d.code)));
    const tpl = desks[0];
    for (let n = 1; added < total - desks.length; n++) {
      if (used.has(n)) continue;
      const code = ejariCode(db.settings.ejariPrefix, n);
      const old = db.units.find((u) => u.type === 'ejari' && u.archived && codeNumber(u.code) === n);
      if (old) touch(old, { archived: false, code });
      else db.units.push({ ...base(), code, type: 'ejari', floor: tpl?.floor ?? '1', size: tpl?.size ?? 20, capacity: 1, priceMonthly: tpl?.priceMonthly ?? 300, priceYearly: tpl?.priceYearly ?? 3000, archived: false, notes: '' });
      added++;
    }
  } else {
    for (const u of desks.filter((d) => !blocked(d)).reverse()) {
      if (desks.length - removed === total) break;
      // Desks with past contracts are archived, so contract history keeps its desk number.
      if (db.contracts.some((c) => c.unitIds.includes(u.id))) touch(u, { archived: true });
      else db.units = db.units.filter((x) => x.id !== u.id);
      removed++;
    }
  }
  if (added || removed) log(db, 'unit', 'ejari', 'Ejari desks set to {total}', { total: String(total) });
  return { added, removed };
}
export function setEjariPrefix(db: DB, prefix: string) {
  const p = prefix.trim();
  need(p && p.length <= 8 && !/\d$/.test(p), 'Enter a prefix of 1 to 8 characters that does not end in a number, for example EJ-.');
  if (p === db.settings.ejariPrefix) return;
  need(!db.units.some((u) => u.type !== 'ejari' && u.code.startsWith(p)), 'Other units already use this prefix.');
  // Only desks numbered by the system change. Codes such as 401-12 come from the municipality and must stay.
  const old = db.settings.ejariPrefix; db.units.filter((u) => u.type === 'ejari' && u.code.startsWith(old) && /^\d+$/.test(u.code.slice(old.length))).forEach((u) => touch(u, { code: ejariCode(p, codeNumber(u.code)) }));
  db.settings.ejariPrefix = p; log(db, 'settings', 'settings', 'Ejari prefix set to {prefix}', { prefix: p });
}

/* ---------- clients ---------- */
export type ClientInput = Omit<Client, keyof Base>;
export const normalizePhone = (s: string) => {
  const d = s.replace(/[^\d+]/g, '').replace(/^00/, '+');
  return /^05\d{8}$/.test(d) ? `+971${d.slice(1)}` : /^9715\d{8}$/.test(d) ? `+${d}` : /^5\d{8}$/.test(d) ? `+971${d}` : d;
};
export const validPhone = (s: string) => { const p = normalizePhone(s); return /^\+\d{9,15}$/.test(p) && (!p.startsWith('+971') || /^\+971\d{8,9}$/.test(p)); };
/** `phoneOptional` is for imported lists, where the phone is often missing. The form still asks for it. */
export function saveClient(db: DB, input: ClientInput, id?: string, phoneOptional = false) {
  need(input.name.trim(), 'Enter the company name.');
  need(input.contact.trim(), 'Enter the contact person.');
  need(validPhone(input.phone) || (phoneOptional && !input.phone), 'Enter a valid phone number, for example +971 50 123 4567.');
  need(!input.email || /^\S+@\S+\.\S+$/.test(input.email), 'Enter a valid email address.');
  const trn = input.trn.replace(/\s/g, '');
  need(!trn || /^\d{15}$/.test(trn), 'A TRN has 15 digits.');
  need(!input.licenseExpiry || isDate(input.licenseExpiry), 'Enter a valid date.');
  need(!db.clients.some((c) => c.id !== id && c.name.trim().toLowerCase() === input.name.trim().toLowerCase()), 'A client with this name already exists.');
  const data = { ...input, name: input.name.trim(), phone: normalizePhone(input.phone), trn };
  if (id) { const c = find(db.clients, id); touch(c, data); log(db, 'client', id, 'Client details updated'); return c; }
  const c: Client = { ...base(), ...data };
  db.clients.push(c); log(db, 'client', c.id, 'Client added');
  return c;
}

/* ---------- contracts ---------- */
export interface ContractInput {
  clientId: string; type: UnitType; unitIds: string[]; start: string; end: string; rent: number; plan: PaymentPlan; chequeCount: number;
  deposit: number; ejariNo: string; notes: string; draft?: boolean;
  /** Imported lists such as the municipality's have no amounts: the contract is kept and its rent is entered later. */
  rentUnknown?: boolean; firstChequeNo?: string; chequeBank?: string;
}
export const contractMonths = (start: string, end: string) => Math.max(1, Math.round(diffDays(start, addDays(end, 1)) / 30.4375));
export function schedule(input: Pick<ContractInput, 'start' | 'end' | 'rent' | 'plan' | 'chequeCount'>, vatRate: number) {
  const months = contractMonths(input.start, input.end);
  const n = input.plan === 'one' ? 1 : input.plan === 'monthly' ? months : input.plan === 'quarterly' ? Math.ceil(months / 3) : Math.max(1, input.chequeCount);
  const step = input.plan === 'quarterly' ? 3 : input.plan === 'monthly' ? 1 : months / n;
  const each = Math.floor((input.rent / n) * 100) / 100;
  return Array.from({ length: n }, (_, i) => {
    const net = i === n - 1 ? r2(input.rent - each * (n - 1)) : each;
    const vat = r2((net * vatRate) / 100);
    const dueDate = Number.isInteger(step * i) ? addMonths(input.start, step * i) : addDays(input.start, Math.round(step * i * 30.4375));
    return { seq: i + 1, dueDate, net, vat, total: r2(net + vat) };
  });
}
function validateContract(db: DB, x: ContractInput, ignoreId?: string | null) {
  need(byId(db.clients, x.clientId), 'Choose a client.');
  need(x.unitIds.length, 'Choose at least one unit.');
  need(isDate(x.start) && isDate(x.end), 'Enter a valid start and end date.');
  need(x.end > x.start, 'The end date must be after the start date.');
  need(money(x.rent) || (x.rentUnknown && x.rent === 0), 'Enter a rent amount above zero.');
  need(x.deposit >= 0, 'Amounts cannot be negative.');
  need(x.plan !== 'pdc' || (Number.isInteger(x.chequeCount) && x.chequeCount >= 1 && x.chequeCount <= 24), 'Enter between 1 and 24 cheques.');
  if (x.draft) return;
  for (const id of x.unitIds) {
    const b = unitBlocker(db, id, x.start, x.end, ignoreId);
    need(!b, 'Unit {code} is held by contract {number} in this period.', { code: byId(db.units, id)?.code ?? '', number: b?.number ?? '' });
  }
}
function activate(db: DB, c: Contract, x: Pick<ContractInput, 'firstChequeNo' | 'chequeBank'>) {
  if (c.deposit > 0) db.installments.push({ ...base(), contractId: c.id, clientId: c.clientId, kind: 'deposit', seq: 0, dueDate: c.start, net: c.deposit, vat: 0, total: c.deposit, invoiceId: null, cancelled: false });
  const rows = c.rent > 0 ? schedule({ ...c, chequeCount: c.installmentsCount }, c.vatRate) : [];
  const first = (x.firstChequeNo ?? '').trim();
  const bank = (x.chequeBank ?? '').trim();
  need(c.plan !== 'pdc' || !first || bank, 'Enter the bank.');
  rows.forEach((s, i) => {
    const inst: Installment = { ...base(), ...s, contractId: c.id, clientId: c.clientId, kind: 'rent', invoiceId: null, cancelled: false };
    db.installments.push(inst);
    if (c.plan === 'pdc' && first) {
      const number = /^\d+$/.test(first) ? String(Number(first) + i).padStart(first.length, '0') : `${first}-${i + 1}`;
      db.cheques.push({ ...base(), contractId: c.id, clientId: c.clientId, installmentId: inst.id, number, bank, date: s.dueDate, amount: s.total, status: 'pending', statusDate: currentDay(), paymentId: null, note: '' });
    }
  });
  c.installmentsCount = rows.length; c.stored = 'live';
}
export function createContract(db: DB, x: ContractInput, previous?: Contract) {
  validateContract(db, x, previous?.id);
  const s = db.settings;
  const c: Contract = {
    ...base(), number: `C-${x.start.slice(0, 4)}-${String(s.contractNext++).padStart(4, '0')}`, type: x.type, clientId: x.clientId, unitIds: [...x.unitIds], start: x.start, end: x.end,
    rent: r2(x.rent), plan: x.plan, installmentsCount: x.chequeCount, deposit: r2(x.deposit), vatRate: s.vatRate, ejariNo: x.ejariNo.trim(), notes: x.notes, stored: 'draft',
    previousContractId: previous?.id ?? null, nextContractId: null, terminatedOn: null, terminationReason: '',
  };
  db.contracts.push(c); log(db, 'contract', c.id, x.draft ? 'Draft contract {number} saved' : 'Contract {number} created', { number: c.number });
  if (!x.draft) { activate(db, c, x); issueDueInvoices(db); }
  return c;
}
export function activateDraft(db: DB, id: string, x: Pick<ContractInput, 'firstChequeNo' | 'chequeBank'> = {}) {
  const c = find(db.contracts, id); need(c.stored === 'draft', 'Only a draft can be activated.');
  validateContract(db, { ...c, chequeCount: c.installmentsCount || 1 }, id);
  activate(db, c, x); touch(c, {}); log(db, 'contract', id, 'Contract {number} activated', { number: c.number }); issueDueInvoices(db);
}
/** Fills in the rent of a contract that came without one. This creates its payment schedule and invoices. */
export function setContractRent(db: DB, id: string, x: { rent: number; plan: PaymentPlan; cheques: number }) {
  const c = find(db.contracts, id); need(c.rent === 0 && c.stored !== 'draft', 'The rent of this contract is already set.'); need(money(x.rent), 'Enter a rent amount above zero.');
  need(x.plan !== 'pdc' || (Number.isInteger(x.cheques) && x.cheques >= 1 && x.cheques <= 24), 'Enter between 1 and 24 cheques.');
  const stored = c.stored; touch(c, { rent: r2(x.rent), plan: x.plan, installmentsCount: x.plan === 'pdc' ? x.cheques : 1 });
  const deposit = c.deposit; c.deposit = 0; activate(db, c, {}); c.deposit = deposit; c.stored = stored;
  log(db, 'contract', id, 'Rent set to AED {amount}', { amount: aed(c.rent) }); issueDueInvoices(db);
}
/** Money received with no invoice in the system, such as takings copied from a cash sheet. `deposit` is money held for the client. */
export function recordIncome(db: DB, x: { clientId: string; amount: number; date: string; method: PayMethod; reference: string; note: string; deposit?: boolean }) {
  need(byId(db.clients, x.clientId), 'Choose a client.'); need(money(x.amount), 'Enter an amount above zero.'); need(isDate(x.date) && x.date <= currentDay(), 'The payment date cannot be in the future.');
  const { deposit, ...rest } = x; const p = { ...base(), ...rest, amount: r2(x.amount), contractId: null, chequeId: null, receiptNo: `RC-${x.date.slice(0, 4)}-${String(db.settings.receiptNext++).padStart(4, '0')}`, status: 'posted' as const, allocations: [] };
  db.payments.push(p); post(db, x.date, p.receiptNo, 'Receipt {number}', { number: p.receiptNo }, 'payment', p.id, [dr(moneyAccount(x.method), p.amount), cr(deposit ? '2100' : '4030', p.amount)]);
  log(db, 'client', x.clientId, 'Payment of AED {amount} recorded, receipt {number}', { amount: aed(p.amount), number: p.receiptNo }); return p;
}
export function updateContract(db: DB, id: string, patch: { ejariNo: string; notes: string }) { touch(find(db.contracts, id), patch); log(db, 'contract', id, 'Contract details updated'); }
/**
 * Removes a contract that was entered by mistake, with its schedule, cheques and invoices, as if it never existed.
 * Money received must be cancelled first, so nothing paid can disappear without a trace.
 */
export function deleteContract(db: DB, id: string) {
  const c = find(db.contracts, id);
  need(!c.nextContractId, 'This contract was renewed. Delete the newer contract {number} first.', { number: byId(db.contracts, c.nextContractId)?.number ?? '' });
  const paid = db.payments.filter((p) => p.status !== 'reversed' && p.contractId === id);
  need(!paid.length, 'Contract {number} has payments {list}. Delete the payments first.', { number: c.number, list: paid.map((p) => p.receiptNo).join(', ') });
  const inv = new Set(db.invoices.filter((i) => i.contractId === id).map((i) => i.id));
  db.ledger = db.ledger.filter((l) => !((l.sourceType === 'invoice' || l.sourceType === 'credit') && inv.has(l.sourceId)) && !(l.sourceType === 'depositRefund' && l.sourceId === id));
  db.invoices = db.invoices.filter((i) => !inv.has(i.id));
  // Bounced cheques leave a reversed payment behind: those entries cancel out and leave with the contract.
  const trail = new Set([...db.payments.filter((p) => p.contractId === id).map((p) => p.id), ...db.cheques.filter((q) => q.contractId === id).map((q) => q.id)]);
  db.ledger = db.ledger.filter((l) => !trail.has(l.sourceId)); db.payments = db.payments.filter((p) => p.contractId !== id);
  db.installments = db.installments.filter((i) => i.contractId !== id);
  db.cheques = db.cheques.filter((q) => q.contractId !== id);
  db.files = db.files.filter((f) => f.ownerId !== id);
  db.contracts = db.contracts.filter((x) => x.id !== id);
  const prev = byId(db.contracts, c.previousContractId);
  if (prev) { touch(prev, { stored: 'live', nextContractId: null }); log(db, 'contract', prev.id, 'Renewal {number} was deleted, this contract is current again', { number: c.number }); }
  log(db, 'client', c.clientId, 'Contract {number} deleted', { number: c.number });
}
export function renewContract(db: DB, id: string, x: ContractInput) {
  const old = find(db.contracts, id); need(old.stored === 'live', 'Only an active or expired contract can be renewed.');
  need(x.start > old.start, 'The renewal must start after the old contract started.');
  const c = createContract(db, { ...x, draft: false }, old);
  touch(old, { stored: 'renewed', nextContractId: c.id });
  log(db, 'contract', old.id, 'Renewed as contract {number}', { number: c.number }); log(db, 'contract', c.id, 'Renewal of contract {number}', { number: old.number });
  return c;
}
export function terminateContract(db: DB, id: string, x: { date: string; reason: string; refundDeposit: boolean; method: PayMethod }) {
  const c = find(db.contracts, id); need(c.stored === 'live', 'Only an active or expired contract can be terminated.');
  need(isDate(x.date) && x.date <= currentDay() && x.date >= c.start, 'The termination date must be between the contract start and today.');
  for (const i of db.installments.filter((q) => q.contractId === id && !q.cancelled && q.dueDate > x.date)) {
    const st = installmentState(db, i); if (st.paid > 0) continue;
    if (i.invoiceId && st.balance > 0) createCreditNote(db, i.invoiceId, r2(i.net - st.credited / (1 + c.vatRate / 100)), 'Contract terminated', currentDay());
    touch(i, { cancelled: true });
  }
  const held = depositHeld(db, c);
  if (x.refundDeposit && held > 0) {
    post(db, currentDay(), c.number, 'Deposit refund, contract {number}', { number: c.number }, 'depositRefund', c.id, [dr('2100', held), cr(moneyAccount(x.method), held)]);
    log(db, 'contract', id, 'Security deposit of AED {amount} refunded', { amount: aed(held) });
  }
  touch(c, { stored: 'terminated', terminatedOn: x.date, terminationReason: x.reason }); log(db, 'contract', id, 'Contract terminated');
}

/* ---------- invoices ---------- */
export const LINE_DESC: Record<UnitType, string> = {
  office: 'Private office rent, {units}, contract {number}, installment {seq} of {count}',
  dedicated: 'Dedicated desk rent, {units}, contract {number}, installment {seq} of {count}',
  flexi: 'Flexi desk access, {units}, contract {number}, installment {seq} of {count}',
  ejari: 'Ejari desk and tenancy contract, {units}, contract {number}, installment {seq} of {count}',
  meeting: 'Meeting room hire, {units}, contract {number}, installment {seq} of {count}',
};
export function issueInvoice(db: DB, installmentId: string, date: string) {
  const i = find(db.installments, installmentId); if (i.invoiceId || i.kind === 'deposit' || i.cancelled) return;
  const c = find(db.contracts, i.contractId); const s = db.settings;
  const inv: Invoice = {
    ...base(), number: formatNumber(s.invoicePrefix, s.invoiceNext++, date), type: 'invoice', date, dueDate: i.dueDate, clientId: c.clientId, contractId: c.id, installmentId, refInvoiceId: null,
    lines: [{ desc: LINE_DESC[c.type], params: { units: c.unitIds.map((u) => byId(db.units, u)?.code ?? '').join(', '), number: c.number, seq: String(i.seq), count: String(c.installmentsCount) }, qty: 1, price: i.net }],
    vatRate: c.vatRate, net: i.net, vat: i.vat, total: i.total, account: INCOME_ACCOUNT[c.type], note: '',
  };
  db.invoices.push(inv); touch(i, { invoiceId: inv.id });
  post(db, date, inv.number, 'Tax invoice {number}', { number: inv.number }, 'invoice', inv.id, [dr('1100', inv.total), cr(inv.account, inv.net), cr('2000', inv.vat)]);
  log(db, 'contract', c.id, 'Tax invoice {number} issued for AED {amount}', { number: inv.number, amount: aed(inv.total) });
}
/** Runs on every app open: installments that have fallen due get their tax invoice. */
export function issueDueInvoices(db: DB) {
  const t = currentDay();
  const due = db.installments.filter((i) => !i.invoiceId && !i.cancelled && i.kind === 'rent' && i.dueDate <= t).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  due.forEach((i) => issueInvoice(db, i.id, i.dueDate));
  return due.length;
}
export interface ManualInvoiceInput { clientId: string; date: string; dueDate: string; lines: InvoiceLine[]; account: string; note: string }
export function createManualInvoice(db: DB, x: ManualInvoiceInput) {
  need(byId(db.clients, x.clientId), 'Choose a client.');
  need(isDate(x.date) && isDate(x.dueDate) && x.dueDate >= x.date, 'The due date cannot be before the invoice date.');
  need(x.date <= currentDay(), 'The date cannot be in the future.');
  need(x.lines.length && x.lines.every((l) => l.desc.trim() && l.qty > 0 && l.price > 0), 'Each line needs a description, a quantity and a price above zero.');
  const s = db.settings; const net = sum(x.lines, (l) => r2(l.qty * l.price)); const vat = r2((net * s.vatRate) / 100);
  const inv: Invoice = { ...base(), ...x, contractId: null, number: formatNumber(s.invoicePrefix, s.invoiceNext++, x.date), type: 'invoice', installmentId: null, refInvoiceId: null, vatRate: s.vatRate, net, vat, total: r2(net + vat) };
  db.invoices.push(inv);
  post(db, x.date, inv.number, 'Tax invoice {number}', { number: inv.number }, 'invoice', inv.id, [dr('1100', inv.total), cr(inv.account, net), cr('2000', vat)]);
  log(db, 'client', x.clientId, 'Tax invoice {number} issued for AED {amount}', { number: inv.number, amount: aed(inv.total) });
  return inv;
}
export function createCreditNote(db: DB, invoiceId: string, net: number, reason: string, date: string) {
  const inv = find(db.invoices, invoiceId); need(inv.type === 'invoice', 'A credit note can only be issued against an invoice.');
  need(money(net), 'Enter an amount above zero.'); need(reason.trim(), 'Enter a reason.');
  need(isDate(date) && date <= currentDay(), 'The date cannot be in the future.');
  const vat = r2((net * inv.vatRate) / 100), total = r2(net + vat); const bal = invoiceBalance(db, inv)!.balance;
  need(total <= bal + 0.011, 'The credit note with VAT is AED {total}, but only AED {balance} is unpaid on this invoice.', { total: aed(total), balance: aed(bal) });
  const s = db.settings;
  const cn: Invoice = {
    ...base(), number: formatNumber(s.creditPrefix, s.creditNext++, date), type: 'credit', date, dueDate: date, clientId: inv.clientId, contractId: inv.contractId, installmentId: inv.installmentId,
    refInvoiceId: inv.id, lines: [{ desc: reason, qty: 1, price: net }], vatRate: inv.vatRate, net: r2(net), vat, total, account: inv.account, note: '',
  };
  db.invoices.push(cn);
  post(db, date, cn.number, 'Credit note {number} for {invoice}', { number: cn.number, invoice: inv.number }, 'credit', cn.id, [dr(inv.account, cn.net), dr('2000', vat), cr('1100', total)]);
  log(db, inv.contractId ? 'contract' : 'client', inv.contractId ?? inv.clientId, 'Credit note {number} issued for AED {amount}', { number: cn.number, amount: aed(total) });
  return cn;
}

/* ---------- payments and cheques ---------- */
function allocate(open: Receivable[], amount: number): Allocation[] {
  let left = amount; const out: Allocation[] = [];
  for (const r of open) {
    if (left <= 0.004) break;
    const a = r2(Math.min(left, r.balance));
    if (a > 0) { out.push({ kind: r.kind, id: r.id, amount: a }); left = r2(left - a); }
  }
  return out;
}
interface SettleInput { clientId: string; contractId: string | null; amount: number; method: PayMethod; reference: string; note: string; chequeId: string | null }
function settle(db: DB, date: string, x: SettleInput, alloc: Allocation[], clearing: boolean) {
  let deposit = 0;
  for (const a of alloc) {
    if (a.kind !== 'installment') continue;
    const i = find(db.installments, a.id);
    if (i.kind === 'deposit') deposit = r2(deposit + a.amount);
    else issueInvoice(db, i.id, date < i.dueDate ? date : i.dueDate); // paying early brings the tax point forward
  }
  const p = { ...base(), ...x, date, receiptNo: `RC-${date.slice(0, 4)}-${String(db.settings.receiptNext++).padStart(4, '0')}`, status: clearing ? 'clearing' as const : 'posted' as const, allocations: alloc };
  db.payments.push(p);
  post(db, date, p.receiptNo, 'Receipt {number}', { number: p.receiptNo }, 'payment', p.id, [dr(clearing ? '1020' : moneyAccount(x.method), x.amount), cr('1100', r2(x.amount - deposit)), cr('2100', deposit)]);
  log(db, x.contractId ? 'contract' : 'client', x.contractId ?? x.clientId, 'Payment of AED {amount} recorded, receipt {number}', { amount: aed(x.amount), number: p.receiptNo });
  return p;
}
export interface PaymentInput { clientId: string; contractId: string | null; targetId?: string; amount: number; date: string; method: PayMethod; reference: string; note: string }
export function recordPayment(db: DB, { targetId, ...x }: PaymentInput) {
  need(money(x.amount), 'Enter an amount above zero.'); need(isDate(x.date) && x.date <= currentDay(), 'The payment date cannot be in the future.');
  let open = receivables(db, { clientId: x.clientId, ...(x.contractId ? { contractId: x.contractId } : {}) }).filter((r) => r.balance > 0);
  if (targetId) open = [...open.filter((r) => r.id === targetId), ...open.filter((r) => r.id !== targetId)];
  const max = sum(open, (r) => r.balance); const amount = r2(x.amount);
  need(amount <= max + 0.004, 'The amount is more than the open balance of AED {balance}.', { balance: aed(max) });
  return settle(db, x.date, { ...x, amount, chequeId: null }, allocate(open, amount), false);
}
export function addCheque(db: DB, x: { installmentId: string; number: string; bank: string; date: string; amount: number }) {
  const i = find(db.installments, x.installmentId); const number = x.number.trim();
  need(number, 'Enter the cheque number.'); need(x.bank.trim(), 'Enter the bank.'); need(isDate(x.date), 'Enter a valid date.'); need(money(x.amount), 'Enter an amount above zero.');
  const left = r2(installmentState(db, i).balance - sum(db.cheques.filter((q) => q.installmentId === i.id && q.status === 'pending'), (q) => q.amount));
  need(x.amount <= left + 0.004, 'This installment has AED {balance} left to cover by cheque.', { balance: aed(Math.max(0, left)) });
  need(!db.cheques.some((q) => q.number === number && q.bank === x.bank), 'This cheque number is already recorded for {bank}.', { bank: x.bank });
  const q: Cheque = { ...base(), contractId: i.contractId, clientId: i.clientId, installmentId: i.id, number, bank: x.bank, date: x.date, amount: r2(x.amount), status: 'pending', statusDate: currentDay(), paymentId: null, note: '' };
  db.cheques.push(q); log(db, 'contract', i.contractId, 'Cheque {number} added for AED {amount}', { number, amount: aed(q.amount) });
  return q;
}
export function depositCheque(db: DB, id: string, date: string) {
  const q = find(db.cheques, id); need(chequeState(db, q) === 'pending', 'Only a pending cheque can be deposited.');
  need(isDate(date) && date <= currentDay(), 'The date cannot be in the future.');
  need(q.date <= date, 'This cheque is dated {date}. It cannot be deposited before that day.', { date: q.date.split('-').reverse().join('/') });
  const st = installmentState(db, find(db.installments, q.installmentId));
  need(st.balance + 0.004 >= q.amount, 'The installment has only AED {balance} left, less than the cheque. Return the cheque to the client.', { balance: aed(st.balance) });
  const p = settle(db, date, { clientId: q.clientId, contractId: q.contractId, amount: q.amount, method: 'cheque', reference: q.number, note: '', chequeId: q.id }, [{ kind: 'installment', id: q.installmentId, amount: q.amount }], true);
  touch(q, { status: 'deposited', statusDate: date, paymentId: p.id }); log(db, 'contract', q.contractId, 'Cheque {number} deposited', { number: q.number });
}
export function clearCheque(db: DB, id: string, date: string) {
  const q = find(db.cheques, id); need(q.status === 'deposited', 'Deposit the cheque before marking it cleared.');
  need(isDate(date) && date >= q.statusDate && date <= currentDay(), 'The clearing date must be between the deposit date and today.');
  touch(find(db.payments, q.paymentId!), { status: 'posted', date }); touch(q, { status: 'cleared', statusDate: date });
  post(db, date, q.number, 'Cheque {number} cleared', { number: q.number }, 'chequeCleared', q.id, [dr('1010', q.amount), cr('1020', q.amount)]);
  log(db, 'contract', q.contractId, 'Cheque {number} cleared', { number: q.number });
}
export function bounceCheque(db: DB, id: string, date: string, note = '') {
  const q = find(db.cheques, id); need(q.status !== 'bounced' && chequeState(db, q) !== 'returned', 'This cheque is already bounced or returned.');
  need(isDate(date) && date <= currentDay(), 'The date cannot be in the future.');
  const p = byId(db.payments, q.paymentId);
  if (p) {
    const deposit = find(db.installments, q.installmentId).kind === 'deposit';
    post(db, date, q.number, 'Cheque {number} bounced', { number: q.number }, 'chequeBounced', q.id, [dr(deposit ? '2100' : '1100', q.amount), cr(q.status === 'cleared' ? '1010' : '1020', q.amount)]);
    touch(p, { status: 'reversed' });
  }
  touch(q, { status: 'bounced', statusDate: date, note });
  log(db, 'contract', q.contractId, 'Cheque {number} bounced, AED {amount} is owed again', { number: q.number, amount: aed(q.amount) });
}

/* ---------- expenses ---------- */
export interface ExpenseInput { date: string; category: Expense['category']; description: string; supplier: string; net: number; vat: number; method: PayMethod }
export function addExpense(db: DB, x: ExpenseInput) {
  need(isDate(x.date) && x.date <= currentDay(), 'The date cannot be in the future.'); need(x.description.trim(), 'Enter a description.'); need(money(x.net) && x.vat >= 0, 'Enter an amount above zero.');
  const e: Expense = { ...base(), ...x, net: r2(x.net), vat: r2(x.vat), total: r2(x.net + x.vat), payrollRunId: null };
  db.expenses.push(e);
  post(db, x.date, 'EXP', x.description, {}, 'expense', e.id, [dr(EXPENSE_ACCOUNT[x.category], e.net), dr('1200', e.vat), cr(moneyAccount(x.method), e.total)]);
  return e;
}

/* ---------- alerts ---------- */
export function alertAct(db: DB, x: { alertKey: string; action: 'contacted' | 'snoozed'; note: string; date?: string; clientId: string | null; title: string; params: Record<string, string>; days?: number }) {
  const date = x.date ?? today(); need(isDate(date) && date <= today(), 'The date cannot be in the future.');
  db.alertActions.push({ ...base(), alertKey: x.alertKey, action: x.action, date, note: x.note, until: x.action === 'snoozed' ? addDays(date, x.days ?? 7) : null, clientId: x.clientId, title: x.title, params: x.params });
}
export function unsnooze(db: DB, alertKey: string) { db.alertActions = db.alertActions.filter((a) => !(a.alertKey === alertKey && a.action === 'snoozed')); }

/* ---------- HR ---------- */
export type EmployeeInput = Omit<Employee, keyof Base>;
export function saveEmployee(db: DB, x: EmployeeInput, id?: string) {
  need(x.name.trim(), 'Enter the employee name.'); need(x.title.trim(), 'Enter the job title.'); need(isDate(x.joinDate), 'Enter a valid date.');
  need(money(x.basic) && x.allowances >= 0, 'Enter a basic salary above zero.');
  need(!x.phone || validPhone(x.phone), 'Enter a valid phone number, for example +971 50 123 4567.');
  const iban = x.iban.replace(/\s/g, '').toUpperCase(); need(!iban || /^AE\d{21}$/.test(iban), 'A UAE IBAN starts with AE followed by 21 digits.');
  const data = { ...x, phone: normalizePhone(x.phone), iban };
  if (id) { const e = find(db.employees, id); touch(e, data); log(db, 'employee', id, 'Employee details updated'); return e; }
  const e: Employee = { ...base(), ...data };
  db.employees.push(e); log(db, 'employee', e.id, 'Employee added');
  return e;
}
export function saveEmployeeDoc(db: DB, x: Omit<EmployeeDocument, keyof Base>) {
  need(isDate(x.expiry), 'Enter a valid expiry date.'); need(x.number.trim(), 'Enter the document number.');
  const old = db.employeeDocs.find((d) => d.employeeId === x.employeeId && d.type === x.type);
  if (old) touch(old, x); else db.employeeDocs.push({ ...base(), ...x });
  log(db, 'employee', x.employeeId, 'Document updated');
}
export function checkIn(db: DB, employeeId: string, note = '') {
  const d = today(); need(!db.attendance.some((a) => a.employeeId === employeeId && a.date === d && a.in), 'Already checked in today.');
  db.attendance.push({ ...base(), employeeId, date: d, in: nowTime(), out: '', note });
}
export function checkOut(db: DB, employeeId: string, note = '') {
  const a = db.attendance.find((x) => x.employeeId === employeeId && x.date === today() && x.in); need(a, 'Check in first.'); need(!a.out, 'Already checked out today.');
  touch(a, { out: nowTime(), note: [a.note, note].filter(Boolean).join('. ') });
}
export function setAttendance(db: DB, employeeId: string, date: string, tin: string, tout: string, note: string) {
  need(date <= currentDay(), 'The date cannot be in the future.');
  const a = db.attendance.find((x) => x.employeeId === employeeId && x.date === date);
  if (!tin) { need(!tout, 'Enter a check-in time first.'); if (a) db.attendance = db.attendance.filter((x) => x !== a); return; }
  need(!tout || minutes(tout) > minutes(tin), 'Check-out must be after check-in.');
  if (a) touch(a, { in: tin, out: tout, note }); else db.attendance.push({ ...base(), employeeId, date, in: tin, out: tout, note });
}
export function requestLeave(db: DB, x: { employeeId: string; type: LeaveRequest['type']; from: string; to: string; reason: string }) {
  need(x.employeeId, 'Choose an employee.');
  need(isDate(x.from) && isDate(x.to) && x.to >= x.from, 'The end date cannot be before the start date.');
  need(!db.leaves.some((l) => l.employeeId === x.employeeId && l.status !== 'rejected' && l.from <= x.to && l.to >= x.from), 'There is already a leave request for these dates.');
  const l: LeaveRequest = { ...base(), ...x, days: diffDays(x.from, x.to) + 1, status: 'pending', decidedBy: '', decidedOn: null };
  db.leaves.push(l); return l;
}
export function decideLeave(db: DB, id: string, approve: boolean, by: string) {
  const l = find(db.leaves, id); need(l.status === 'pending', 'This request was already decided.');
  touch(l, { status: approve ? 'approved' : 'rejected', decidedBy: by, decidedOn: currentDay() }); log(db, 'employee', l.employeeId, approve ? 'Leave request approved' : 'Leave request rejected');
}
export function addAdvance(db: DB, x: { employeeId: string; date: string; amount: number; note: string }) {
  need(money(x.amount), 'Enter an amount above zero.'); need(isDate(x.date) && x.date <= currentDay(), 'The date cannot be in the future.');
  const e = find(db.employees, x.employeeId); const a = { ...base(), ...x, amount: r2(x.amount), payrollRunId: null }; db.advances.push(a);
  post(db, x.date, 'ADV', 'Salary advance, {name}', { name: e.name }, 'advance', a.id, [dr('1300', a.amount), cr('1010', a.amount)]);
  log(db, 'employee', e.id, 'Salary advance of AED {amount} given', { amount: aed(a.amount) });
}
export function runPayroll(db: DB, month: string, date: string, other: Record<string, number> = {}) {
  need(!db.payrollRuns.some((r) => r.month === month), 'Payroll for this month was already run.'); need(month <= monthOf(currentDay()), 'Payroll cannot be run for a future month.');
  need(isDate(date) && date <= currentDay(), 'The date cannot be in the future.');
  const lines = payrollPreview(db, month, other); need(lines.length, 'There are no active employees to pay.');
  const net = sum(lines, (l) => l.net), advances = sum(lines, (l) => l.advances), cost = r2(net + advances), gross = sum(lines, (l) => l.basic + l.allowances);
  const runId = uid(); const label = month.split('-').reverse().join('/');
  const exp: Expense = { ...base(), date, category: 'salaries', description: 'Staff salaries', supplier: '', net: cost, vat: 0, total: cost, method: 'bank', payrollRunId: runId };
  db.expenses.push(exp);
  db.payrollRuns.push({ ...base(), id: runId, month, date, gross, deductions: r2(gross - net), net, expenseId: exp.id });
  for (const { employee, ...l } of lines) {
    db.payslips.push({ ...base(), ...l, runId, employeeId: employee.id, month });
    let left = l.advances;
    const open = db.advances.filter((q) => q.employeeId === employee.id && !q.payrollRunId && q.date <= monthEnd(month)).sort((p, q) => p.date.localeCompare(q.date));
    for (const a of open) {
      if (left <= 0.004) break;
      // An advance larger than the salary is split: the rest stays open for next month.
      if (a.amount > left + 0.004) { db.advances.push({ ...a, id: uid(), amount: r2(a.amount - left) }); a.amount = left; }
      left = r2(left - a.amount); touch(a, { payrollRunId: runId });
    }
  }
  post(db, date, `PAY-${month}`, 'Payroll {month}', { month: label }, 'payroll', runId, [dr('5030', cost), cr('1300', advances), cr('1010', net)]);
  return runId;
}

/* ---------- meeting rooms ---------- */
export function addBooking(db: DB, { invoice, ...x }: Pick<Booking, 'unitId' | 'clientId' | 'date' | 'from' | 'to' | 'amount'> & { invoice: boolean }) {
  need(byId(db.units, x.unitId), 'Choose a room.'); need(byId(db.clients, x.clientId), 'Choose a client.'); need(isDate(x.date), 'Enter a valid date.');
  need(x.from && x.to && minutes(x.to) > minutes(x.from), 'The end time must be after the start time.'); need(x.amount >= 0, 'Amounts cannot be negative.');
  const clash = db.bookings.find((b) => !b.cancelled && b.unitId === x.unitId && b.date === x.date && b.from < x.to && b.to > x.from);
  need(!clash, 'The room is already booked from {from} to {to}.', { from: clash?.from ?? '', to: clash?.to ?? '' });
  const room = find(db.units, x.unitId); let invoiceId: string | null = null; const t = currentDay();
  if (invoice && x.amount > 0) invoiceId = createManualInvoice(db, {
    clientId: x.clientId, date: t, dueDate: x.date > t ? x.date : t, account: '4040', note: '',
    lines: [{ desc: 'Meeting room {code}, {date}, {from} to {to}', params: { code: room.code, date: x.date.split('-').reverse().join('/'), from: x.from, to: x.to }, qty: 1, price: x.amount }],
  }).id;
  db.bookings.push({ ...base(), ...x, invoiceId, cancelled: false });
  return invoiceId;
}

/* ---------- files, users, settings ---------- */
export const MAX_FILE = 4 * 1024 * 1024;
export function addFile(db: DB, x: Omit<FileRec, keyof Base>) { need(x.size <= MAX_FILE, 'Files can be up to 4 MB.'); db.files.push({ ...base(), ...x }); log(db, x.ownerType, x.ownerId, 'File {name} attached', { name: x.name }); }
export function deleteFile(db: DB, id: string) { const f = find(db.files, id); db.files = db.files.filter((x) => x.id !== id); log(db, f.ownerType, f.ownerId, 'File {name} removed', { name: f.name }); }
export function saveUser(db: DB, x: Omit<User, keyof Base>, id: string | undefined, me: string) {
  need(x.name.trim(), 'Enter the user name.'); need(/^\S+@\S+$/.test(x.email), 'Enter a valid email address.'); need(x.password.length >= 6, 'The password needs at least 6 characters.');
  need(!db.users.some((u) => u.id !== id && u.email.toLowerCase() === x.email.toLowerCase()), 'Another user already uses this email.'); need(x.role !== 'employee' || x.employeeId, 'Link this user to an employee record.');
  if (id && id === me) need(x.role === 'owner' && x.active, 'You cannot remove your own owner access.');
  if (id) touch(find(db.users, id), x); else db.users.push({ ...base(), ...x });
}
export function saveSettings(db: DB, patch: Partial<Settings>) {
  const s = { ...db.settings, ...patch }; const trn = s.trn.replace(/\s/g, '');
  need(s.centerName.trim() && s.centerNameAr.trim(), 'Enter the center name.'); need(!trn || /^\d{15}$/.test(trn), 'A TRN has 15 digits.');
  need(s.alertDays.length && s.alertDays.every((d) => Number.isInteger(d) && d > 0 && d <= 365), 'Alert days must be whole numbers between 1 and 365.');
  need([s.installmentDays, s.licenseDays, s.employeeDocDays, s.graceMinutes].every((n) => Number.isInteger(n) && n >= 0 && n <= 365), 'Enter whole numbers between 0 and 365.');
  need(minutes(s.shiftEnd) > minutes(s.shiftStart), 'The shift must end after it starts.'); need(s.vatRate >= 0 && s.vatRate <= 100, 'Enter a VAT rate between 0 and 100.');
  need(/\{N+\}/.test(s.invoicePrefix) && /\{N+\}/.test(s.creditPrefix), 'The number format must contain {example} for the running number.', { example: '{NNNN}' });
  db.settings = { ...s, trn, alertDays: [...new Set(s.alertDays)].sort((a, b) => b - a) }; log(db, 'settings', 'settings', 'Settings updated');
}

/* ---------- deleting ----------
 * Every record can be deleted. When others depend on it, the message says what to delete first, so nothing is left
 * half-linked. Ledger entries go with the record that made them, so the books stay balanced.
 */
const dropLedger = (db: DB, ids: Set<string>) => { db.ledger = db.ledger.filter((l) => !ids.has(l.sourceId)); };
const list = (a: string[]) => a.slice(0, 6).join(', ') + (a.length > 6 ? ' ...' : '');

export function deleteUnit(db: DB, id: string) {
  const u = find(db.units, id); const used = db.contracts.filter((c) => c.unitIds.includes(id));
  need(!used.length, 'Unit {code} is used in contracts {list}. Delete those contracts first, or archive the unit to hide it.', { code: u.code, list: list(used.map((c) => c.number)) });
  need(!db.bookings.some((b) => b.unitId === id), 'Unit {code} has meeting room bookings. Delete them first.', { code: u.code });
  db.units = db.units.filter((x) => x.id !== id); log(db, 'unit', 'units', 'Unit {code} deleted', { code: u.code });
}
export function deleteClient(db: DB, id: string) {
  const c = find(db.clients, id); const k = db.contracts.filter((x) => x.clientId === id);
  need(!k.length, '{name} has contracts {list}. Delete those contracts first.', { name: c.name, list: list(k.map((x) => x.number)) });
  const inv = db.invoices.filter((i) => i.clientId === id && i.type === 'invoice');
  need(!inv.length, '{name} has invoices {list}. Delete those invoices first.', { name: c.name, list: list(inv.map((x) => x.number)) });
  need(!db.bookings.some((b) => b.clientId === id), '{name} has meeting room bookings. Delete them first.', { name: c.name });
  const pays = db.payments.filter((p) => p.clientId === id);
  dropLedger(db, new Set(pays.map((p) => p.id))); db.payments = db.payments.filter((p) => p.clientId !== id);
  db.alertActions = db.alertActions.filter((a) => a.clientId !== id); db.files = db.files.filter((f) => f.ownerId !== id);
  db.clients = db.clients.filter((x) => x.id !== id); log(db, 'client', 'clients', 'Client {name} deleted', { name: c.name });
}
/** A payment and its ledger entries go. What it paid is owed again. Cheque payments are handled on the cheque. */
export function deletePayment(db: DB, id: string) {
  const p = find(db.payments, id);
  need(!p.chequeId, 'This payment came from cheque {number}. Delete or bounce the cheque instead.', { number: byId(db.cheques, p.chequeId)?.number ?? '' });
  dropLedger(db, new Set([id])); db.payments = db.payments.filter((x) => x.id !== id);
  log(db, p.contractId ? 'contract' : 'client', p.contractId ?? p.clientId, 'Payment {number} of AED {amount} deleted', { number: p.receiptNo, amount: aed(p.amount) });
}
export function deleteCheque(db: DB, id: string) {
  const q = find(db.cheques, id);
  need(q.status === 'pending' || q.status === 'bounced', 'Cheque {number} is at the bank or cleared. Mark it bounced first if it did not pay.', { number: q.number });
  if (q.paymentId) { dropLedger(db, new Set([q.paymentId, q.id])); db.payments = db.payments.filter((p) => p.id !== q.paymentId); }
  db.cheques = db.cheques.filter((x) => x.id !== id); log(db, 'contract', q.contractId, 'Cheque {number} deleted', { number: q.number });
}
/** Only invoices written by hand. Contract invoices go with their contract, or are reduced with a credit note. */
export function deleteInvoice(db: DB, id: string) {
  const i = find(db.invoices, id); const c = byId(db.contracts, i.contractId);
  need(!i.installmentId || i.type === 'credit', 'Invoice {number} belongs to contract {contract}. Delete the contract, or issue a credit note.', { number: i.number, contract: c?.number ?? '' });
  const credits = db.invoices.filter((x) => x.refInvoiceId === id);
  const paid = db.payments.filter((p) => p.allocations.some((a) => a.kind === 'invoice' && a.id === id));
  need(!paid.length, 'Invoice {number} has payments {list}. Delete the payments first.', { number: i.number, list: list(paid.map((p) => p.receiptNo)) });
  const ids = new Set([id, ...credits.map((x) => x.id)]); dropLedger(db, ids); db.invoices = db.invoices.filter((x) => !ids.has(x.id));
  db.bookings.forEach((b) => { if (b.invoiceId && ids.has(b.invoiceId)) b.invoiceId = null; });
  log(db, 'client', i.clientId, 'Invoice {number} deleted', { number: i.number });
}
export function deleteBooking(db: DB, id: string) {
  const b = find(db.bookings, id); if (b.invoiceId && byId(db.invoices, b.invoiceId)) deleteInvoice(db, b.invoiceId);
  db.bookings = db.bookings.filter((x) => x.id !== id);
}
export function deleteExpense(db: DB, id: string) {
  const e = find(db.expenses, id); need(!e.payrollRunId, 'This expense is a payroll run. Delete the payroll run in Staff, Payroll.');
  dropLedger(db, new Set([id])); db.expenses = db.expenses.filter((x) => x.id !== id); db.files = db.files.filter((f) => f.ownerId !== id);
}
export function deletePayrollRun(db: DB, id: string) {
  const r = find(db.payrollRuns, id); dropLedger(db, new Set([id]));
  db.expenses = db.expenses.filter((x) => x.id !== r.expenseId); db.payslips = db.payslips.filter((p) => p.runId !== id); db.payrollRuns = db.payrollRuns.filter((x) => x.id !== id);
  db.advances.forEach((a) => { if (a.payrollRunId === id) a.payrollRunId = null; });
  log(db, 'payroll', id, 'Payroll {month} deleted', { month: r.month.split('-').reverse().join('/') });
}
export function deleteEmployee(db: DB, id: string) {
  const e = find(db.employees, id); const runs = [...new Set(db.payslips.filter((p) => p.employeeId === id).map((p) => p.month.split('-').reverse().join('/')))];
  need(!runs.length, '{name} was paid in payroll {list}. Delete those payroll runs first, or mark the employee as former staff.', { name: e.name, list: list(runs) });
  const adv = db.advances.filter((a) => a.employeeId === id); dropLedger(db, new Set(adv.map((a) => a.id)));
  db.advances = db.advances.filter((a) => a.employeeId !== id); db.attendance = db.attendance.filter((a) => a.employeeId !== id); db.leaves = db.leaves.filter((l) => l.employeeId !== id);
  db.employeeDocs = db.employeeDocs.filter((d) => d.employeeId !== id); db.files = db.files.filter((f) => f.ownerId !== id);
  db.users.forEach((u) => { if (u.employeeId === id) u.employeeId = null; }); db.employees = db.employees.filter((x) => x.id !== id);
}
export function deleteAdvance(db: DB, id: string) { const a = find(db.advances, id); need(!a.payrollRunId, 'This advance was already deducted in payroll. Delete that payroll run first.'); dropLedger(db, new Set([id])); db.advances = db.advances.filter((x) => x.id !== id); }
export function deleteLeave(db: DB, id: string, own?: string) { const l = find(db.leaves, id); need(!own || (l.employeeId === own && l.status === 'pending'), 'Only a pending request can be cancelled.'); db.leaves = db.leaves.filter((x) => x.id !== id); }
export function deleteUser(db: DB, id: string, me: string) { need(id !== me, 'You cannot delete your own login.'); find(db.users, id); db.users = db.users.filter((u) => u.id !== id); }
export function deleteAttendance(db: DB, id: string) { find(db.attendance, id); db.attendance = db.attendance.filter((a) => a.id !== id); }
