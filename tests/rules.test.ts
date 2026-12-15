import { beforeEach, describe, expect, it, vi } from 'vitest';
import { seed } from '../src/api/seed';
import * as ops from '../src/api/ops';
import * as E from '../src/api/engine';
import { addDays, addMonths, lastMonths, monthOf, shiftMonth, today } from '../src/api/dates';
import type { DB } from '../src/api/types';

let db: DB;
beforeEach(() => { db = seed(); });
const t = today();
const balanced = () => db.ledger.every((e) => Math.abs(E.sum(e.lines, (l) => l.debit) - E.sum(e.lines, (l) => l.credit)) < 0.005);
/** The ledger and the operational records must tell the same story. */
const arMatches = () => {
  const tb = E.trialBalance(db, '2999-12-31'); const ar = tb.find((a) => a.code === '1100')!; const dep = tb.find((a) => a.code === '2100')!;
  const open = E.receivables(db).filter((r) => !r.isDeposit && r.invoiceId);
  expect(E.r2(ar.debit - ar.credit)).toBeCloseTo(E.sum(open, (r) => r.balance), 2);
  expect(dep.debit).toBe(0);
  expect(balanced()).toBe(true);
};
const newEjari = (days: number) => {
  const c = ops.saveClient(db, { name: 'Test Co', nameAr: '', contact: 'Tester', contactAr: '', phone: '0501234567', email: '', licenseNo: '1', licenseExpiry: addDays(t, 300), trn: '', nationality: '', notes: '' });
  const end = addDays(t, days); const start = addMonths(addDays(end, 1), -12);
  const u = E.freeUnits(db, 'ejari', start, end)[0];
  return { c, u, k: ops.createContract(db, { clientId: c.id, type: 'ejari', unitIds: [u.id], start, end, rent: 3500, plan: 'one', chequeCount: 1, deposit: 0, ejariNo: 'X', notes: '' }) };
};

describe('seed', () => {
  it('matches the brief', () => {
    const n = (type: never) => E.activeUnits(db, type).length;
    expect([n('office' as never), n('dedicated' as never), n('flexi' as never), n('ejari' as never), n('meeting' as never)]).toEqual([12, 20, 10, 120, 2]);
    expect(db.clients).toHaveLength(60); expect(db.employees).toHaveLength(8);
    expect(E.occupancy(db, 'ejari').used).toBe(85);
    expect(E.receivables(db).filter((r) => r.status === 'overdue')).toHaveLength(6);
    expect(db.cheques.filter((q) => q.status === 'bounced')).toHaveLength(2);
    expect(db.contracts.filter((c) => c.stored === 'renewed')).toHaveLength(1);
    expect(db.leaves.filter((l) => l.status === 'pending')).toHaveLength(2);
    expect(db.payrollRuns).toHaveLength(1);
    const abs = db.employees.reduce((s, e) => s + E.monthAttendance(db, e, shiftMonth(monthOf(t), -1)).absent + E.monthAttendance(db, e, monthOf(t)).absent, 0);
    expect(abs).toBe(1);
    expect(E.aging(db).reduce((s, r) => s.map((x, i) => x + r.buckets[i]), [0, 0, 0, 0]).every((x) => x > 0)).toBe(true);
    expect(E.alerts(db).some((a) => a.kind === 'cheque_due')).toBe(true);
    const pl = E.profitLoss(db, lastMonths(12)); expect(pl.income.every((x) => x > 0)).toBe(true);
    arMatches();
  });
});

describe('demo data on any day', () => {
  it.each(['2026-12-15T08:00', '2027-01-01T10:00', '2027-01-31T23:50', '2027-02-28T09:30', '2027-03-01T00:05', '2028-02-29T12:00', '2027-05-30T12:00', '2027-08-31T12:00'])('loads on %s', (now) => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(now));
    try {
      db = seed();
      expect(E.receivables(db).filter((r) => r.status === 'overdue')).toHaveLength(6); expect(E.occupancy(db, 'ejari').used).toBe(85); expect(db.cheques.filter((q) => q.status === 'bounced')).toHaveLength(2); expect(db.payrollRuns).toHaveLength(1);
      expect(E.alerts(db).some((a) => a.kind === 'cheque_due')).toBe(true); expect(balanced()).toBe(true); arMatches();
    } finally { vi.useRealTimers(); }
  });
});

describe('ejari desks', () => {
  it('grows to 150, refuses 50, shrinks to the occupied count', () => {
    expect(ops.setEjariTotal(db, 150)).toEqual({ added: 30, removed: 0 });
    expect(E.activeUnits(db, 'ejari')).toHaveLength(150);
    expect(() => ops.setEjariTotal(db, 50)).toThrow(/Cannot reduce/); expect(E.activeUnits(db, 'ejari')).toHaveLength(150);
    ops.setEjariTotal(db, 85); expect(E.occupancy(db, 'ejari')).toMatchObject({ used: 85, total: 85 });
    ops.setEjariTotal(db, 120); const codes = E.activeUnits(db, 'ejari').map((u) => u.code); expect(new Set(codes).size).toBe(120);
  });
});

describe('contracts', () => {
  it('alerts on a contract ending in 10 days and clears on renewal', () => {
    const { k, u } = newEjari(10); const key = `contract_expiring:${k.id}`;
    expect(E.alerts(db).find((a) => a.key === key)?.days).toBe(10);
    const n = ops.renewContract(db, k.id, { clientId: k.clientId, type: 'ejari', unitIds: [u.id], start: addDays(k.end, 1), end: addMonths(k.end, 12), rent: 3600, plan: 'one', chequeCount: 1, deposit: 0, ejariNo: 'Y', notes: '' });
    expect(E.alerts(db).some((a) => a.contract?.id === k.id && a.kind.startsWith('contract'))).toBe(false);
    expect(n.previousContractId).toBe(k.id); expect(k.nextContractId).toBe(n.id); arMatches();
  });
  it('refuses a unit that is already held', () => {
    const { c, u } = newEjari(10);
    expect(() => ops.createContract(db, { clientId: c.id, type: 'ejari', unitIds: [u.id], start: t, end: addDays(t, 90), rent: 1, plan: 'one', chequeCount: 1, deposit: 0, ejariNo: '', notes: '' })).toThrow(/held by contract/);
  });
  it('schedules sum to the rent', () => {
    for (const plan of ['one', 'quarterly', 'monthly', 'pdc'] as const) for (const rent of [1000, 33333.33, 10000.01]) for (const chequeCount of [1, 5, 7]) {
      const s = ops.schedule({ start: '2026-01-31', end: '2027-01-30', rent, plan, chequeCount }, 5); expect(E.sum(s, (x) => x.net)).toBeCloseTo(rent, 2); expect(s.every((x) => x.net > 0)).toBe(true);
    }
  });
  it('terminates, cancels future installments and refunds the deposit', () => {
    const c = db.contracts.find((x) => x.stored === 'live' && x.type === 'office' && x.plan === 'monthly')!;
    expect(E.depositHeld(db, c)).toBe(2500);
    ops.terminateContract(db, c.id, { date: t, reason: 'x', refundDeposit: true, method: 'bank' });
    expect(E.depositHeld(db, c)).toBe(0); expect(E.unitStatus(db, c.unitIds[0])).toBe('free'); arMatches();
  });
});

describe('money', () => {
  it('partial payment lowers overdue everywhere', () => {
    const r = E.receivables(db).find((x) => x.status === 'overdue')!; const before = E.kpis(db).overdue; const aged = E.sum(E.aging(db), (x) => x.total);
    expect(aged).toBe(before);
    ops.recordPayment(db, { clientId: r.clientId, contractId: r.contractId, targetId: r.id, amount: 100, date: t, method: 'cash', reference: '', note: '' });
    expect(E.kpis(db).overdue).toBeCloseTo(before - 100, 2); expect(E.sum(E.aging(db), (x) => x.total)).toBeCloseTo(before - 100, 2);
    expect(() => ops.recordPayment(db, { clientId: r.clientId, contractId: r.contractId, amount: 1e7, date: t, method: 'cash', reference: '', note: '' })).toThrow(/more than/); arMatches();
  });
  it('bounces a cleared, deposited and pending cheque back to owed', () => {
    for (const status of ['cleared', 'pending'] as const) {
      const q = db.cheques.find((x) => x.status === status && x.date <= t)!; const before = E.totals(E.receivables(db, { contractId: q.contractId })).balance;
      if (status === 'pending') { ops.depositCheque(db, q.id, t); expect(E.totals(E.receivables(db, { contractId: q.contractId })).balance).toBeCloseTo(before - q.amount, 2); arMatches(); }
      ops.bounceCheque(db, q.id, t); expect(E.alerts(db).some((a) => a.key === `cheque_bounced:${q.id}`)).toBe(true);
      expect(E.totals(E.receivables(db, { contractId: q.contractId })).balance).toBeCloseTo(status === 'pending' ? before : before + q.amount, 2); arMatches();
    }
  });
  it('credit notes reduce VAT and cannot exceed the unpaid balance', () => {
    const r = E.receivables(db).find((x) => x.status === 'overdue')!; const inv = E.byId(db.invoices, r.invoiceId)!; const v = E.vatSummary(db, '2000-01-01', t).output;
    ops.createCreditNote(db, inv.id, 100, 'Discount', t); expect(E.vatSummary(db, '2000-01-01', t).output).toBeCloseTo(v - 5, 2);
    expect(() => ops.createCreditNote(db, inv.id, 1e6, 'x', t)).toThrow(); arMatches();
  });
});

describe('delete', () => {
  it('payment, then contract, then client, with the books balanced at each step', () => {
    const { c, k } = newEjari(200); const bal = () => E.totals(E.receivables(db, { contractId: k.id })).balance; const b0 = bal();
    const p = ops.recordPayment(db, { clientId: c.id, contractId: k.id, amount: 1000, date: t, method: 'cash', reference: '', note: '' }); expect(bal()).toBeCloseTo(b0 - 1000, 2);
    expect(() => ops.deleteContract(db, k.id)).toThrow(/Delete the payments first/); expect(() => ops.deleteClient(db, c.id)).toThrow(/has contracts/);
    ops.deletePayment(db, p.id); expect(bal()).toBeCloseTo(b0, 2); arMatches();
    ops.deleteContract(db, k.id); expect(E.unitStatus(db, k.unitIds[0])).toBe('free'); arMatches();
    ops.deleteClient(db, c.id); expect(E.byId(db.clients, c.id)).toBeUndefined(); arMatches();
  });
  it('a contract with a bounced cheque, a renewal, cheques and units', () => {
    const q = db.cheques.find((x) => x.status === 'bounced')!; const k = E.byId(db.contracts, q.contractId)!;
    const paid = db.payments.filter((p) => p.contractId === k.id && p.status !== 'reversed'); expect(() => ops.deletePayment(db, paid.find((p) => p.chequeId)!.id)).toThrow(/cheque/);
    expect(() => ops.deleteCheque(db, db.cheques.find((x) => x.status === 'cleared' && x.contractId === k.id)!.id)).toThrow(/bank or cleared/);
    ops.deleteCheque(db, q.id); arMatches(); expect(() => ops.deleteUnit(db, k.unitIds[0])).toThrow(/used in contracts/);
    const renewed = db.contracts.find((x) => x.stored === 'renewed')!; expect(() => ops.deleteContract(db, renewed.id)).toThrow(/newer contract/);
    const next = E.byId(db.contracts, renewed.nextContractId)!; db.payments.filter((p) => p.contractId === next.id && !p.chequeId).forEach((p) => ops.deletePayment(db, p.id));
    ops.deleteContract(db, next.id); expect(renewed.stored).toBe('live'); arMatches();
    const free = E.activeUnits(db, 'ejari').find((u) => !db.contracts.some((c) => c.unitIds.includes(u.id)))!; ops.deleteUnit(db, free.id); expect(E.byId(db.units, free.id)).toBeUndefined();
  });
  it('invoices, bookings, expenses, payroll, employees, advances, users', () => {
    const contractInv = db.invoices.find((i) => i.installmentId)!; expect(() => ops.deleteInvoice(db, contractInv.id)).toThrow(/belongs to contract/);
    const manual = db.invoices.find((i) => i.type === 'invoice' && !i.installmentId && !db.bookings.some((b) => b.invoiceId === i.id))!; expect(() => ops.deleteInvoice(db, manual.id)).toThrow(/Delete the payments first/);
    db.payments.filter((p) => p.allocations.some((a) => a.id === manual.id)).forEach((p) => ops.deletePayment(db, p.id)); ops.deleteInvoice(db, manual.id); arMatches();
    const b = db.bookings.find((x) => !x.invoiceId)!; ops.deleteBooking(db, b.id); expect(db.bookings.includes(b)).toBe(false);
    const run = db.payrollRuns[0]; expect(() => ops.deleteExpense(db, run.expenseId)).toThrow(/payroll run/); const emp = db.payslips[0].employeeId;
    expect(() => ops.deleteEmployee(db, emp)).toThrow(/paid in payroll/); ops.deletePayrollRun(db, run.id); expect(db.payslips).toHaveLength(0); arMatches();
    ops.deleteExpense(db, db.expenses[0].id); arMatches(); ops.deleteEmployee(db, emp); expect(E.byId(db.employees, emp)).toBeUndefined(); arMatches();
    const adv = db.advances[0]; if (adv) { ops.deleteAdvance(db, adv.id); arMatches(); }
    const me = db.users[0].id; expect(() => ops.deleteUser(db, me, me)).toThrow(/own login/); ops.deleteUser(db, db.users[1].id, me); expect(db.users).toHaveLength(4);
  });
});

describe('payroll', () => {
  it('posts the expense once and deducts absence and advances', () => {
    const last = db.payslips; expect(last.filter((p) => p.absentDays === 1)).toHaveLength(1); expect(last.filter((p) => p.advances === 500)).toHaveLength(1);
    const m = monthOf(t); const before = E.profitLoss(db, [m]).expense[0]; const id = ops.runPayroll(db, m, t); const run = E.byId(db.payrollRuns, id)!;
    expect(db.payslips.filter((p) => p.runId === id)).toHaveLength(8); expect(E.profitLoss(db, [m]).expense[0]).toBeCloseTo(before + E.byId(db.expenses, run.expenseId)!.total, 2);
    expect(() => ops.runPayroll(db, m, t)).toThrow(/already run/); arMatches();
  });
});
