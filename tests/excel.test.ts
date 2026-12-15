import { describe, expect, it } from 'vitest';
import writeXlsx from 'write-excel-file/universal-single-thread';
import readXlsx from 'read-excel-file/universal-single-thread';
import { emptyDb, seed } from '../src/api/seed';
import * as X from '../src/api/excel';
import * as E from '../src/api/engine';
import { addDays, addMonths, dmy, today } from '../src/api/dates';

const t = today(); const opt = { rentHasVat: false };
const text = { type: { office: 'Offices', dedicated: 'Dedicated desks', flexi: 'Flexi desks', ejari: 'Ejari desks', meeting: 'Meeting rooms' }, plan: { one: 'One payment', quarterly: 'Quarterly', monthly: 'Monthly', pdc: 'Post-dated cheques' }, method: { bank: 'Bank transfer', cash: 'Cash', card: 'Card', cheque: 'Cheque' }, category: { rent: 'Building rent', utilities: 'Utilities', salaries: 'Salaries', maintenance: 'Maintenance', marketing: 'Marketing', other: 'Other' }, status: (s: string) => s } as const;
const plain = (s: string) => s;

describe('reading cells', () => {
  it('dates, day first, in every usual shape', () => {
    for (const x of ['05/03/2026', '5-3-2026', '5.3.26', '2026-03-05', '2026/3/5', '5 Mar 2026', '5-Mar-26', 'March 5, 2026', '٠٥/٠٣/٢٠٢٦', 46086, new Date('2026-03-05T00:00:00Z')]) expect(X.toDate(x), String(x)).toBe('2026-03-05');
    expect(X.toDate('03/25/2026')).toBe('2026-03-25'); for (const x of ['', null, 'soon', '31/02/2026', 5]) expect(X.toDate(x)).toBeNull();
  });
  it('numbers with currency, commas and Arabic digits', () => { for (const [x, y] of [['AED 3,500.50', 3500.5], ['٣٬٥٠٠', 3500], ['3500 درهم', 3500], ['1,234,567', 1234567], [12, 12], ['3,5', 3.5]] as const) expect(X.toNumber(x), String(x)).toBe(y); expect(X.toNumber('-')).toBeNull(); expect(X.toNumber('')).toBeNull(); });
});

describe('one sheet with everything, in Arabic, with a title above it', () => {
  const end = addDays(t, 10);
  const rows: X.Cell[][] = [['كشف عملاء مركز أركان'], [], ['م', 'اسم العميل', 'رقم الموبايل', 'رقم الرخصة', 'تاريخ انتهاء الرخصة', 'رقم المكتب', 'بداية العقد', 'نهاية العقد', 'قيمة العقد', 'المدفوع'],
    [1, 'شركة النور للتجارة', '0501234567', 778899, '30/06/2027', 'EJ-5', dmy(addMonths(addDays(end, 1), -12)), dmy(end), '3,500', 3675], [2, 'مؤسسة الأمل', '', 55, '', 7, dmy(t), '', 4000, 1000],
    [3, 'شركة بدون تاريخ', '0509999999', '', '', 'EJ-9', '', '', 3000, ''], [4, 'شركة النور للتجارة', '', '', '', 12, dmy(t), dmy(addDays(addMonths(t, 12), -1)), 3000, ''], ['', '', '', '', '', '', '', '', '', '']];
  it('is understood without any help', () => {
    const p = X.planSheet('Sheet1', rows); expect(p.header).toBe(2); expect(p.kind).toBe('contracts'); expect(p.map).toMatchObject({ client: 1, phone: 2, licenseNo: 3, licenseExpiry: 4, units: 5, start: 6, end: 7, rent: 8, paid: 9 });
    const db = emptyDb(); const r = X.applyImport(db, [p], opt);
    expect(r.added).toMatchObject({ contracts: 3, clients: 2, units: 3 }); expect(r.errors).toHaveLength(1); expect(r.errors[0].row).toBe(6); expect(db.clients.some((c) => c.name === 'شركة بدون تاريخ')).toBe(false);
    expect(db.units.map((u) => u.code).sort()).toEqual(['EJ-007', 'EJ-012', 'EJ-5']); const noor = db.clients.find((c) => c.name === 'شركة النور للتجارة')!; expect(noor).toMatchObject({ phone: '+971501234567', licenseNo: '778899', licenseExpiry: '2027-06-30' });
    expect(E.totals(E.receivables(db, { contractId: db.contracts.find((c) => c.end === end)!.id })).balance).toBe(0); expect(E.alerts(db).some((a) => a.kind === 'contract_expiring' && a.days === 10)).toBe(true);
    const again = X.applyImport(db, [p], opt); expect(again.added.contracts).toBe(0); expect(again.existing).toBe(3); expect(db.contracts).toHaveLength(3);
  });
  it('can take the VAT out of the amounts', () => { const db = emptyDb(); X.applyImport(db, [X.planSheet('S', [['Client', 'Desk', 'Start', 'End', 'Amount'], ['A', 'EJ-1', dmy(t), dmy(addMonths(t, 12)), 3675]])], { rentHasVat: true }); expect(db.contracts[0].rent).toBe(3500); });
});

describe('history on the same desk', () => {
  it('links renewals of one client and closes contracts of the one before', () => {
    const s = addMonths(t, -30); const row = (c: string, from: string) => [c, 'EJ-001', from, addDays(addMonths(from, 12), -1), 3000]; const db = emptyDb();
    const r = X.applyImport(db, [X.planSheet('Ejari', [['Tenant', 'Desk no', 'From', 'To', 'Rent'], row('B LLC', addMonths(s, 24)), row('B LLC', addMonths(s, 12)), row('A LLC', s)])], opt);
    expect(r.errors).toEqual([]); const by = (n: string) => db.contracts.filter((c) => E.byId(db.clients, c.clientId)!.name === n).map((c) => c.stored); expect(by('A LLC')).toEqual(['terminated']); expect(by('B LLC')).toEqual(['renewed', 'live']); expect(E.occupancy(db, 'ejari')).toMatchObject({ used: 1, total: 1 });
  });
  it('refuses two clients on one desk at the same time, and keeps the rest', () => {
    const db = emptyDb(); const r = X.applyImport(db, [X.planSheet('S', [['Client', 'Unit', 'Start date', 'End date', 'Rent'], ['A', 'EJ-1', dmy(t), dmy(addMonths(t, 12)), 1], ['B', 'EJ-1', dmy(t), dmy(addMonths(t, 12)), 1], ['C', 'EJ-2', dmy(t), dmy(addMonths(t, 12)), 1]])], opt);
    expect(r.added.contracts).toBe(2); expect(r.errors[0].message).toMatch(/held by contract/); expect(db.clients.map((c) => c.name)).toEqual(['A', 'C']);
  });
});

describe('real .xlsx files', () => {
  const write = (sheets: X.OutSheet[]) => writeXlsx(sheets.map((s) => ({ sheet: s.name, data: [s.head.map((value) => ({ value, type: String })), ...s.rows.map((r) => r.map((value) => (value instanceof Date ? { value, type: Date, format: 'dd/mm/yyyy' } : value === '' || value === undefined ? null : value)))] })) as never).toBlob();
  const read = async (b: Blob) => ((await readXlsx(b as never)) as unknown as { sheet: string; data: X.Cell[][] }[]).map((s) => X.planSheet(s.sheet, s.data));
  it('export of the whole demo center can be imported into an empty one', async () => {
    const src = seed(); const plans = await read(await write(X.exportSheets(src, plain, false, text))); expect(plans.map((p) => p.kind)).toEqual(['units', 'clients', 'contracts', 'payments', 'expenses', 'employees', '', '', '', '']);
    const db = emptyDb(); const r = X.applyImport(db, plans, opt);
    expect(db.units).toHaveLength(E.activeUnits(src).length); expect(db.clients).toHaveLength(60); expect(db.contracts).toHaveLength(src.contracts.length); expect(db.employees).toHaveLength(8); expect(db.expenses).toHaveLength(src.expenses.length);
    expect(db.contracts.filter((c) => c.stored === 'live')).toHaveLength(src.contracts.filter((c) => c.stored === 'live').length); expect(E.occupancy(db, 'ejari').used).toBe(85); expect(E.occupancy(db, 'office').used).toBe(E.occupancy(src, 'office').used);
    expect(r.errors.every((e) => e.message.startsWith('The amount is more than'))).toBe(true); // payments of hand-written invoices, which are not part of the import
    for (const e of db.ledger) expect(Math.abs(E.sum(e.lines, (l) => l.debit) - E.sum(e.lines, (l) => l.credit))).toBeLessThan(0.005);
    console.warn('round trip errors', r.errors.length, 'notes', r.notes.length);
  });
  it('the empty templates add nothing, in both languages', async () => { for (const ar of [false, true]) { const db = emptyDb(); const r = X.applyImport(db, await read(await write(X.templateSheets(plain, ar))), opt); expect(r.errors).toEqual([]); expect(db.clients.length + db.units.length + db.contracts.length + db.employees.length).toBe(0); } });
  it('Arabic and English template headers all match their own column', () => { for (const k of X.KINDS) for (const key of ['label', 'ar'] as const) { const m = X.matchColumns(X.FIELDS[k].map((x) => x[key]), k); X.FIELDS[k].forEach((x, i) => expect(m[x.key], `${k} ${x.key} ${key}`).toBe(i)); } });
});
