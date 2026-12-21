/**
 * Turns spreadsheet rows into real records, through the same operations the screens use.
 * It accepts the template as well as the center's own lists: column names are matched in Arabic and English, one sheet
 * may hold clients, desks and contracts together, and a bad row is reported without stopping the good ones.
 */
import type { Client, Contract, DB, ExpenseCategory, PaymentPlan, PayMethod, Unit, UnitType } from './types';
import { addDays, addMonths, isDate, today } from './dates';
import { activeUnits, AppError, byId, contractStatus, DOC_NAME, r2, receivables, sum, unitBlocker } from './engine';
import * as ops from './ops';

export type Cell = string | number | boolean | Date | null | undefined;
export type Kind = 'units' | 'clients' | 'employees' | 'contracts' | 'payments' | 'expenses';
export interface Field { key: string; label: string; ar: string; type: 'text' | 'number' | 'date'; required?: boolean; also: string }
const f = (key: string, label: string, ar: string, type: Field['type'], also: string, required = false): Field => ({ key, label, ar, type, also, required });

const CLIENT_INFO = [
  f('contact', 'Contact person', 'الشخص المسؤول', 'text', 'contact|contact name|person|manager|owner|signatory|responsible|المسؤول|المدير|اسم المدير|جهة الاتصال|المالك|صاحب الشركة|اسم الشخص'),
  f('phone', 'Phone', 'الهاتف', 'text', 'phone number|mobile|mobile number|mobile no|tel|telephone|whatsapp|contact number|contact no|الجوال|رقم الجوال|الموبايل|رقم الموبايل|رقم الهاتف|التليفون|رقم التليفون|واتساب'),
  f('email', 'Email', 'البريد الإلكتروني', 'text', 'e mail|email address|mail|الايميل|البريد'),
  f('licenseNo', 'Trade license number', 'رقم الرخصة التجارية', 'text', 'license|licence|license no|licence no|license number|trade license|trade licence|trade licence number|الرخصة|رقم الرخصة|الرخصة التجارية'),
  f('licenseExpiry', 'License expiry', 'انتهاء الرخصة', 'date', 'licence expiry|license expiry date|license end|trade license expiry|license exp|تاريخ انتهاء الرخصة|نهاية الرخصة|انتهاء الرخصة التجارية'),
  f('trn', 'TRN (tax number)', 'الرقم الضريبي', 'text', 'trn|trn number|tax number|vat number|tax registration number|الرقم الضريبى'),
];
/** Labels double as the headers of the template and of the Excel export, in both languages. */
export const FIELDS: Record<Kind, Field[]> = {
  units: [
    f('code', 'Unit', 'الوحدة', 'text', 'unit code|unit no|unit number|code|desk|desk no|desk number|office|office no|office number|room|رمز الوحدة|رقم الوحدة|رقم المكتب|المكتب|الديسك|رقم الديسك|الرمز|الكود|كود', true),
    f('type', 'Type', 'النوع', 'text', 'unit type|category|kind|نوع الوحدة|نوع المكتب'), f('floor', 'Floor', 'الطابق', 'text', 'level|الدور'), f('size', 'Size (sq ft)', 'المساحة (قدم مربع)', 'number', 'size|area|sqft|sq ft|المساحة'),
    f('capacity', 'Capacity', 'السعة', 'number', 'people|persons|seats|عدد الأشخاص|الأشخاص'), f('priceMonthly', 'Monthly price', 'السعر الشهري', 'number', 'monthly|monthly rent|price per month|الإيجار الشهري|شهري'),
    f('priceYearly', 'Yearly price', 'السعر السنوي', 'number', 'yearly|annual|annual price|annual rent|yearly rent|price|price per year|الإيجار السنوي|سنوي|السعر'), f('notes', 'Notes', 'ملاحظات', 'text', 'note|remarks|comment|ملاحظة|الملاحظات'),
  ],
  clients: [
    f('name', 'Company name', 'اسم الشركة', 'text', 'company|client|client name|customer|customer name|tenant|tenant name|name|business name|trade name|العميل|اسم العميل|الشركة|المستأجر|اسم المستأجر|الاسم|الاسم التجاري|المنشأة', true),
    f('nameAr', 'Company name in Arabic', 'اسم الشركة بالعربية', 'text', 'arabic name|company arabic|name in arabic|الاسم العربي|الاسم بالعربي|الاسم بالعربية'),
    ...CLIENT_INFO, f('nationality', 'Nationality of signatory', 'جنسية المفوض بالتوقيع', 'text', 'nationality|country|الجنسية'), f('notes', 'Notes', 'ملاحظات', 'text', 'note|remarks|comment|ملاحظة|الملاحظات'),
  ],
  contracts: [
    f('client', 'Client', 'العميل', 'text', 'client name|company|company name|customer|customer name|tenant|tenant name|name|business name|trade name|اسم العميل|الشركة|اسم الشركة|المستأجر|اسم المستأجر|الاسم|المنشأة', true),
    f('units', 'Units', 'الوحدات', 'text', 'unit|unit no|unit number|unit code|desk|desk no|desk number|desks|office|office no|office number|الوحدة|رقم الوحدة|المكتب|رقم المكتب|الديسك|رقم الديسك|المكاتب'),
    f('type', 'Type', 'النوع', 'text', 'unit type|contract type|category|نوع الوحدة|نوع العقد|نوع المكتب'),
    f('start', 'Start date', 'تاريخ البداية', 'date', 'start|from|contract start|start of contract|issue date|beginning|commencement|بداية العقد|تاريخ بداية العقد|البداية|من|من تاريخ|تاريخ البدء|تاريخ العقد'),
    f('end', 'End date', 'تاريخ النهاية', 'date', 'end|to|until|expiry|expiry date|contract end|contract expiry|renewal date|expires|نهاية العقد|تاريخ نهاية العقد|تاريخ انتهاء العقد|انتهاء العقد|النهاية|إلى|الى تاريخ|تاريخ الانتهاء|الانتهاء|تاريخ التجديد'),
    f('months', 'Months', 'عدد الأشهر', 'number', 'duration|duration months|period|term|المدة|مدة العقد|الشهور|عدد الشهور'),
    f('rent', 'Rent before VAT', 'الإيجار قبل الضريبة', 'number', 'rent|amount|contract amount|contract value|value|price|total|total rent|annual rent|rent amount|الإيجار|قيمة الإيجار|قيمة العقد|المبلغ|القيمة|السعر|الإجمالي|مبلغ العقد'),
    f('plan', 'Payment plan', 'خطة الدفع', 'text', 'plan|payment terms|installments|طريقة السداد|نظام الدفع|الدفعات'), f('cheques', 'Number of cheques', 'عدد الشيكات', 'number', 'cheques|checks|no of cheques|الشيكات|عدد الدفعات'),
    f('deposit', 'Security deposit', 'مبلغ التأمين', 'number', 'deposit|التأمين|تأمين'), f('paid', 'Paid so far', 'المدفوع حتى الآن', 'number', 'paid|paid amount|amount paid|received|collected|المدفوع|المبلغ المدفوع|المسدد|المحصل'),
    f('ejariNo', 'Ejari or tenancy contract number', 'رقم عقد إيجاري أو عقد الإيجار', 'text', 'ejari|ejari no|ejari number|tenancy contract|tenancy contract no|contract number|contract no|رقم ايجاري|رقم العقد|رقم عقد الإيجار'), f('status', 'Status', 'الحالة', 'text', 'contract status|حالة العقد'),
    ...CLIENT_INFO, f('notes', 'Notes', 'ملاحظات', 'text', 'note|remarks|comment|ملاحظة|الملاحظات'),
  ],
  payments: [
    f('client', 'Client', 'العميل', 'text', 'client name|company|company name|customer|tenant|name|اسم العميل|الشركة|اسم الشركة|المستأجر|الاسم', true), f('unit', 'Unit', 'الوحدة', 'text', 'units|desk|desk no|office|unit no|رقم الوحدة|المكتب|رقم المكتب'),
    f('amount', 'Amount', 'المبلغ', 'number', 'paid|payment|paid amount|value|received|المدفوع|الدفعة|القيمة|قيمة الدفعة', true), f('date', 'Payment date', 'تاريخ الدفع', 'date', 'date|paid on|received on|التاريخ|تاريخ السداد|تاريخ الدفعة'),
    f('method', 'Method', 'طريقة الدفع', 'text', 'payment method|paid by|mode|الطريقة|نوع الدفع|طريقة السداد'), f('reference', 'Reference', 'المرجع', 'text', 'ref|reference no|receipt|receipt no|transaction|رقم الإيصال|الإيصال|رقم المرجع'), f('notes', 'Note', 'ملاحظة', 'text', 'notes|remarks|ملاحظات'),
  ],
  expenses: [
    f('date', 'Date', 'التاريخ', 'date', 'expense date|paid on|تاريخ المصروف', true), f('category', 'Category', 'الفئة', 'text', 'type|expense type|النوع|نوع المصروف|البند'), f('description', 'Description', 'الوصف', 'text', 'details|expense|item|المصروف|البيان|التفاصيل'),
    f('supplier', 'Supplier', 'المورد', 'text', 'vendor|paid to|الجهة|المدفوع له'), f('net', 'Amount before VAT', 'المبلغ قبل الضريبة', 'number', 'amount|net|value|cost|المبلغ|القيمة|التكلفة', true), f('vat', 'VAT', 'ضريبة القيمة المضافة', 'number', 'tax|vat amount|الضريبة'), f('method', 'Method', 'طريقة الدفع', 'text', 'payment method|paid by|الطريقة'),
  ],
  employees: [
    f('name', 'Full name', 'الاسم الكامل', 'text', 'name|employee|employee name|staff|staff name|الاسم|اسم الموظف|الموظف', true), f('nameAr', 'Name in Arabic', 'الاسم بالعربية', 'text', 'arabic name|الاسم العربي|الاسم بالعربي'), f('title', 'Job title', 'المسمى الوظيفي', 'text', 'title|position|job|role|designation|الوظيفة|المسمى|المهنة'),
    f('department', 'Department', 'القسم', 'text', 'dept|section|الإدارة'), f('phone', 'Phone', 'الهاتف', 'text', 'mobile|phone number|mobile number|الجوال|الموبايل|رقم الهاتف|رقم الجوال'), f('joinDate', 'Join date', 'تاريخ الالتحاق', 'date', 'joined|joining date|start date|hire date|تاريخ التعيين|تاريخ الانضمام|تاريخ المباشرة|تاريخ البداية'),
    f('basic', 'Basic salary', 'الراتب الأساسي', 'number', 'basic|salary|total salary|monthly salary|الراتب|الأساسي|المرتب', true), f('allowances', 'Allowances', 'البدلات', 'number', 'allowance|housing|البدل|بدلات'), f('bank', 'Bank', 'البنك', 'text', 'bank name|اسم البنك'), f('iban', 'IBAN', 'الآيبان', 'text', 'iban number|account|account number|رقم الحساب|الايبان|ايبان'),
    f('passport', 'Passport expiry', 'انتهاء جواز السفر', 'date', 'passport|passport expiry date|انتهاء الجواز|الجواز'), f('visa', 'Visa expiry', 'انتهاء التأشيرة', 'date', 'visa|visa expiry date|انتهاء الإقامة|الإقامة|التأشيرة'), f('eid', 'Emirates ID expiry', 'انتهاء الهوية الإماراتية', 'date', 'emirates id|eid|eid expiry|انتهاء الهوية|الهوية'), f('labour', 'Labour card expiry', 'انتهاء بطاقة العمل', 'date', 'labour card|labor card|labour card expiry date|بطاقة العمل'),
  ],
};
export const KIND_LABEL: Record<Kind, string> = { units: 'Units', clients: 'Clients', contracts: 'Contracts', employees: 'Employees', payments: 'Payments received', expenses: 'Expenses' };
export const KINDS = Object.keys(KIND_LABEL) as Kind[];

/* ---------- reading cells ---------- */
const LATIN = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/٫/g, '.').replace(/٬/g, ',');
/** Same words, same key: ignores case, accents, punctuation, hamza shapes and the Arabic "al" prefix. */
export const norm = (x: Cell) => LATIN(String(x ?? '')).toLowerCase().normalize('NFKD').replace(/[̀-ًͯ-ْـ‎‏]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9ء-ي]+/g, ' ').trim().split(' ').map((w) => (w.length > 4 && w.startsWith('ال') ? w.slice(2) : w)).join(' ');
export const isBlank = (x: Cell) => x === null || x === undefined || (typeof x === 'string' && !x.trim());
const pad = (n: number) => String(n).padStart(2, '0');
export const toText = (x: Cell) => (isBlank(x) ? '' : x instanceof Date ? (toDate(x) ?? '') : typeof x === 'number' ? (Number.isInteger(x) ? x.toFixed(0) : String(x)) : String(x).replace(/\s+/g, ' ').trim());
export function toNumber(x: Cell): number | null {
  if (isBlank(x)) return null; if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const s = LATIN(String(x)).replace(/[^\d.,-]/g, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.').replace(/^\.+|\.+$/g, ''); const n = Number(s); return s && Number.isFinite(n) ? n : null;
}
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** Day first, as written in the UAE. Returns YYYY-MM-DD, or null when it is not a date. */
export function toDate(x: Cell): string | null {
  if (isBlank(x)) return null;
  if (x instanceof Date) return Number.isNaN(x.getTime()) ? null : x.toISOString().slice(0, 10); // Excel dates arrive as midnight UTC
  if (typeof x === 'number') return x > 20000 && x < 80000 ? new Date(Math.round((x - 25569) * 864e5)).toISOString().slice(0, 10) : null;
  const s = LATIN(String(x)).trim().toLowerCase(); const ok = (y: number, m: number, d: number) => { const v = `${y < 100 ? 2000 + y : y}-${pad(m)}-${pad(d)}`; return m >= 1 && m <= 12 && isDate(v) ? v : null; };
  let m = s.match(/^(\d{4})\D(\d{1,2})\D(\d{1,2})/); if (m) return ok(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})\s*[/.\-\s]\s*(\d{1,2})\s*[/.\-\s]\s*(\d{4}|\d{2})(?!\d)/); if (m) return ok(+m[3], +m[2], +m[1]) ?? ok(+m[3], +m[1], +m[2]);
  m = s.match(/^(\d{1,2})\W*([a-z]{3})[a-z]*\W*(\d{4}|\d{2})/); if (m && MON.includes(m[2])) return ok(+m[3], MON.indexOf(m[2]) + 1, +m[1]);
  m = s.match(/^([a-z]{3})[a-z]*\W*(\d{1,2})\W+(\d{4})/); if (m && MON.includes(m[1])) return ok(+m[3], MON.indexOf(m[1]) + 1, +m[2]);
  return null;
}
export function parseCsv(text: string): string[][] {
  const s = text.replace(/^﻿/, ''); const sep = (s.split('\n')[0].match(/;/g)?.length ?? 0) > (s.split('\n')[0].match(/,/g)?.length ?? 0) ? ';' : ','; const rows: string[][] = [[]]; let cell = '', quoted = false;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (quoted) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; } else if (c === '"') quoted = true; else if (c === sep) { rows.at(-1)!.push(cell); cell = ''; } else if (c === '\n') { rows.at(-1)!.push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); } else cell += c; }
  rows.at(-1)!.push(cell.replace(/\r$/, '')); return rows;
}

/* ---------- understanding a sheet ---------- */
export interface SheetPlan { sheet: string; rows: Cell[][]; header: number; kind: Kind | ''; map: Record<string, number> }
const names = (x: Field) => [x.label, x.ar, ...x.also.split('|')].map(norm);
/** Columns of land registry forms that share words with ours, such as the total area, which is not a total amount. */
const NOT_OURS = /(^| )(area|sqm|ownership|plot|gov|bedrooms?|bathrooms?|investment|building|property|مساحه|سند|ارض|حمامات|غرف|استثمار|ملك|مبني)( |$)/;
/** 100 for the same words, less for a header that only contains the name (such as a mobile column with extra words). */
function score(raw: Cell, x: Field): number {
  // Official forms write both languages in one header, on two lines.
  const parts = String(raw ?? '').split(/[\r\n]+/).map(norm).filter(Boolean); if (parts.length > 1) return Math.max(...parts.map((p) => score(p, x)));
  const header = parts[0]; if (!header) return 0; let best = 0;
  if (x.key !== 'size' && NOT_OURS.test(header)) return 0;
  names(x).forEach((n, i) => { if (header === n) best = Math.max(best, 100 - Math.min(i, 20) * 0.1); else if (n.length > 3 && ` ${header} `.includes(` ${n} `)) best = Math.max(best, 40 + n.length); });
  return best;
}
export function matchColumns(header: Cell[], kind: Kind): Record<string, number> {
  const pairs = FIELDS[kind].flatMap((x) => header.map((h, col) => ({ key: x.key, col, s: score(h, x) }))).filter((p) => p.s > 0).sort((a, b) => b.s - a.s);
  const map: Record<string, number> = {}; const used = new Set<number>();
  for (const p of pairs) if (!(p.key in map) && !used.has(p.col)) { map[p.key] = p.col; used.add(p.col); }
  return map;
}
/** The header is not always in row 1: lists often start with a title. */
export function findHeader(rows: Cell[][]): number {
  let best = 0, top = 0; rows.slice(0, 15).forEach((r, i) => { const n = Math.max(...KINDS.map((k) => Object.keys(matchColumns(r, k)).length)); if (n > top) { top = n; best = i; } }); return best;
}
export function guessKind(sheet: string, map: (k: Kind) => Record<string, number>): Kind | '' {
  const s = norm(sheet);
  // These sheets of the export are for reading only. Counting an invoice or a cheque as money received would be wrong.
  if (['invoices', 'cheques', 'checks', 'attendance', 'leave requests', 'guide', 'الفواتير', 'الشيكات', 'الحضور', 'طلبات الإجازة', 'دليل'].some((x) => norm(x) === s)) return '';
  const named = KINDS.find((k) => [KIND_LABEL[k], ...({ units: ['الوحدات', 'المكاتب', 'offices', 'desks'], clients: ['العملاء', 'customers', 'companies', 'tenants'], contracts: ['العقود', 'ejari', 'ايجاري', 'tenancy'], employees: ['الموظفون', 'الموظفين', 'staff'], payments: ['المدفوعات', 'المدفوعات المستلمة', 'payments', 'receipts'], expenses: ['المصروفات', 'المصاريف'] }[k])].some((n) => ` ${s} `.includes(` ${norm(n)} `)));
  const has = (k: Kind, ...keys: string[]) => { const m = map(k); return keys.every((x) => x in m); }; const ready = (k: Kind) => has(k, ...FIELDS[k].filter((x) => x.required).map((x) => x.key));
  if (named && ready(named)) return named;
  if (has('contracts', 'client', 'end') || has('contracts', 'client', 'start')) return has('employees', 'basic', 'title') ? 'employees' : 'contracts';
  if (has('employees', 'name', 'basic')) return 'employees';
  if (has('payments', 'client', 'amount', 'date')) return 'payments';
  if (has('expenses', 'date', 'net') && (has('expenses', 'category') || has('expenses', 'description'))) return 'expenses';
  if (has('clients', 'name') && (has('clients', 'phone') || has('clients', 'licenseNo') || has('clients', 'contact'))) return 'clients';
  if (has('units', 'code') && Object.keys(map('units')).length > 1) return 'units';
  return '';
}
export function planSheet(sheet: string, rows: Cell[][]): SheetPlan {
  const header = findHeader(rows); const map = (k: Kind) => matchColumns(rows[header] ?? [], k); const kind = guessKind(sheet, map); return { sheet, rows, header, kind, map: kind ? map(kind) : {} };
}
export const dataRows = (p: SheetPlan) => p.rows.map((cells, i) => ({ cells, row: i + 1 })).slice(p.header + 1).filter((r) => Object.values(p.map).some((c) => !isBlank(r.cells[c])));

/* ---------- words to values ---------- */
const pick = <T extends string>(x: string, table: [T, string][]): T | null => { const n = norm(x); if (!n) return null; for (const [v, words] of table) if (words.split('|').some((w) => ` ${n} `.includes(` ${norm(w)} `))) return v; return null; };
const TYPE = (x: string) => pick<UnitType>(x, [['ejari', 'ejari|ejari desks|ejari desk|virtual|tenancy|ايجاري|إيجاري|افتراضي|افتراضية|عقد ايجاري'], ['dedicated', 'dedicated|fixed|مخصص|مخصصة|المخصصة|ثابت'], ['flexi', 'flexi|flexible|hot|hot desk|مرن|مرنة|المرنة|فليكسي'], ['meeting', 'meeting|meeting rooms|conference|اجتماع|اجتماعات|الاجتماعات'], ['office', 'office|offices|private|مكتب|المكاتب|مكاتب|خاص']]);
const PLANS = (x: string) => pick<PaymentPlan>(x, [['pdc', 'pdc|cheque|cheques|check|checks|post dated cheques|شيك|شيكات|مؤجلة'], ['monthly', 'monthly|month|12|شهري|شهرياً|شهريا'], ['quarterly', 'quarterly|quarter|4|ربع سنوي|كل 3 أشهر'], ['one', 'one|one payment|single|full|yearly|annual|1|cash|دفعة واحدة|كامل|سنوي|كاش|نقدا']]);
const METHOD = (x: string) => pick<PayMethod>(x, [['cheque', 'cheque|check|شيك'], ['card', 'card|visa|credit card|بطاقة|فيزا|شبكة'], ['cash', 'cash|نقد|نقدا|نقداً|كاش'], ['bank', 'bank|transfer|bank transfer|بنك|تحويل|حوالة']]);
const CATEGORY = (x: string) => pick<ExpenseCategory>(x, [['rent', 'rent|building rent|إيجار|إيجار المبنى'], ['salaries', 'salary|salaries|wages|رواتب|راتب'], ['utilities', 'utilities|utility|electricity|water|internet|sewa|dewa|telephone|كهرباء|مياه|ماء|إنترنت|مرافق|المرافق'], ['maintenance', 'maintenance|repair|cleaning|صيانة|نظافة|تنظيف'], ['marketing', 'marketing|advertising|ads|تسويق|إعلانات|إعلان']]);
const STATUS = (x: string) => pick<'terminated' | 'draft'>(x, [['terminated', 'terminated|cancelled|canceled|closed|تم الإنهاء|ملغي|ملغى|مغلق'], ['draft', 'draft|مسودة']]);
/** EJ-001, ej 1 and EJ1 are the same desk. */
const unitKey = (s: string) => (norm(s).match(/\d+|[^\d\s]+/g) ?? []).map((x) => x.replace(/^0+(?=\d)/, '')).join('-');
/** "401 - 03 - ب" and "401-03 ب" are written the same way. */
const tidyCode = (s: string) => s.replace(/\s*-\s*/g, '-').replace(/-(?=[\u0621-\u064a])/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- importing ---------- */
export interface Issue { sheet: string; row: number; message: string; params?: Record<string, string> }
export interface ImportResult { added: Record<Kind, number>; existing: number; errors: Issue[]; notes: Issue[] }
type Row = (key: string) => Cell;
const CUT = 3000;

export function applyImport(db: DB, plans: SheetPlan[], opt: { rentHasVat: boolean }): ImportResult {
  const out: ImportResult = { added: { units: 0, clients: 0, employees: 0, contracts: 0, payments: 0, expenses: 0 }, existing: 0, errors: [], notes: [] };
  const hasPayments = plans.some((p) => p.kind === 'payments'); const t = today(); const clients0 = db.clients.length, units0 = db.units.length, contracts0 = db.contracts.length;
  const clientBy = (name: string): Client | undefined => { const n = norm(name); return db.clients.find((c) => norm(c.name) === n || (!!c.nameAr && norm(c.nameAr) === n)); };
  const unitBy = (code: string): Unit | undefined => { const k = unitKey(code); return db.units.find((u) => !u.archived && unitKey(u.code) === k); };

  const order: Kind[] = ['units', 'clients', 'employees', 'contracts', 'payments', 'expenses'];
  for (const kind of order) for (const p of plans.filter((x) => x.kind === kind)) {
    let rows = dataRows(p); const at = (r: { cells: Cell[] }): Row => (key) => (p.map[key] === undefined || p.map[key] < 0 ? null : r.cells[p.map[key]]);
    if (rows.length > CUT) { out.errors.push({ sheet: p.sheet, row: CUT, message: 'Only the first {n} rows are read. Split the file into smaller ones.', params: { n: String(CUT) } }); rows = rows.slice(0, CUT); }
    // Older contracts first, so a renewal finds the contract it continues.
    if (kind === 'contracts') rows = [...rows].sort((a, b) => (toDate(at(a)('start')) ?? toDate(at(a)('end')) ?? '').localeCompare(toDate(at(b)('start')) ?? toDate(at(b)('end')) ?? ''));
    for (const r of rows) {
      const v = at(r); const note = (message: string, params?: Record<string, string>) => notes.push({ sheet: p.sheet, row: r.row, message, params }); const notes: Issue[] = [];
      const before = snapshot(db);
      try {
        const done = kind === 'units' ? unit(v) : kind === 'clients' ? !!client(v, 'name', note, true) : kind === 'employees' ? employee(v, note) : kind === 'contracts' ? contract(v, p, note) : kind === 'payments' ? payment(v) : expense(v);
        if (!done) out.existing++; else if (kind !== 'units' && kind !== 'clients' && kind !== 'contracts') out.added[kind]++;
        out.notes.push(...notes);
      } catch (e) {
        Object.assign(db, before); if (!(e instanceof AppError)) throw e; out.errors.push({ sheet: p.sheet, row: r.row, message: e.message, params: e.params });
      }
    }
  }
  // Counted at the end, because contract rows also add the clients and units they mention.
  out.added.clients = db.clients.length - clients0; out.added.units = db.units.length - units0; out.added.contracts = db.contracts.length - contracts0;
  return out;

  /* Each function returns false when the record is already there, so importing the same file twice adds nothing. */
  function unit(v: Row): boolean {
    const code = toText(v('code')); ops.need(code, 'Enter a unit code.'); if (unitBy(code)) return false;
    const m = toNumber(v('priceMonthly')), y = toNumber(v('priceYearly')); makeUnit(code, TYPE(toText(v('type'))) ?? typeOfCode(code), m ?? r2((y ?? 0) / 12), y ?? r2((m ?? 0) * 12), { floor: toText(v('floor')) || '1', size: toNumber(v('size')) ?? 0, capacity: Math.max(1, Math.round(toNumber(v('capacity')) ?? 1)), notes: toText(v('notes')) }); return true;
  }
  function makeUnit(code: string, type: UnitType, priceMonthly: number, priceYearly: number, x: Partial<ops.UnitInput> = {}) {
    const full = /^\d+$/.test(code) && type === 'ejari' ? `${db.settings.ejariPrefix}${code.padStart(3, '0')}` : code; return unitBy(full) ?? ops.saveUnit(db, { floor: '1', size: 0, capacity: 1, notes: '', ...x, code: full, type, priceMonthly, priceYearly });
  }
  function typeOfCode(code: string): UnitType { const n = norm(code); return TYPE(code) ?? (/^(of|off|o)\W*\d/.test(n) ? 'office' : /^(dd|ded)\W*\d/.test(n) ? 'dedicated' : /^(fx|fl|hd)\W*\d/.test(n) ? 'flexi' : /^(mr|meet)\W*\d/.test(n) ? 'meeting' : 'ejari'); }

  function client(v: Row, key: 'name' | 'client', note: (m: string, p?: Record<string, string>) => void, strict = false): Client | null {
    const name = toText(v(key)); ops.need(name, 'Enter the company name.'); const found = clientBy(name); if (found && strict) return null;
    const raw = toText(v('phone')); const phone = raw && ops.validPhone(raw) ? raw : ''; const email = toText(v('email')); const trn = toText(v('trn')).replace(/\D/g, ''); const expiry = toDate(v('licenseExpiry'));
    if (found) { // the same client on a second contract row: only fill what is still missing
      if (!found.phone && phone) found.phone = ops.normalizePhone(phone); if (!found.licenseNo) found.licenseNo = toText(v('licenseNo')); if (!found.licenseExpiry && expiry) found.licenseExpiry = expiry; return found;
    }
    if (raw && !phone) note('The phone number {value} is not valid, so it was left empty.', { value: raw }); if (!isBlank(v('licenseExpiry')) && !expiry) note('The date {value} was not understood, so it was left empty.', { value: toText(v('licenseExpiry')) });
    const arabic = /[ء-ي]/.test(name);
    const c = ops.saveClient(db, {
      name, nameAr: toText(v('nameAr')) || (arabic ? name : ''), contact: toText(v('contact')) || name, contactAr: '', phone, email: /^\S+@\S+\.\S+$/.test(email) ? email : '', licenseNo: toText(v('licenseNo')), licenseExpiry: expiry ?? '',
      trn: trn.length === 15 ? trn : '', nationality: toText(v('nationality')) || 'United Arab Emirates', notes: strict ? toText(v('notes')) : '',
    }, undefined, true);
    return c;
  }

  function contract(v: Row, p: SheetPlan, note: (m: string, p?: Record<string, string>) => void): boolean {
    // A desk with no tenant is a free desk, not a mistake.
    if (!toText(v('client')) && toText(v('units')) && isBlank(v('start')) && isBlank(v('end'))) { const code = tidyCode(toText(v('units'))); if (unitBy(code)) return false; makeUnit(code, TYPE(toText(v('type'))) ?? typeOfCode(code), 0, 0); return true; }
    ops.need(toText(v('client')), 'Choose a client.');
    const months = toNumber(v('months')); let start = toDate(v('start')), end = toDate(v('end'));
    for (const k of ['start', 'end']) ops.need(isBlank(v(k)) || toDate(v(k)), 'The date {value} was not understood. Write it as DD/MM/YYYY.', { value: toText(v(k)) });
    ops.need(start || end, 'Enter a valid start and end date.'); const span = months && months > 0 ? Math.round(months) : 12;
    if (!start) { start = addMonths(addDays(end!, 1), -span); note('There is no start date, so it was set to {n} months before the end.', { n: String(span) }); }
    if (!end) { end = addDays(addMonths(start, span), -1); if (!months) note('There is no end date, so the contract was set to 12 months.'); }
    ops.need(end > start, 'The end date must be after the start date.');
    let type = TYPE(toText(v('type'))); const codes = toText(v('units')).split(/[,،;+&\n/]| and | و /).map(tidyCode).filter(Boolean); const known = codes.map((c) => unitBy(c) ?? (/^\d+$/.test(c) ? unitBy(`${db.settings.ejariPrefix}${c}`) : undefined));
    type = known.find((u) => !!u)?.type ?? type ?? (codes.length ? typeOfCode(codes[0]) : null) ?? TYPE(p.sheet) ?? 'ejari'; ops.need(type !== 'meeting', 'Meeting rooms are booked by the hour, not by contract.');
    const n = ops.contractMonths(start, end); let rent = toNumber(v('rent')); if (rent !== null && opt.rentHasVat) rent = r2(rent / (1 + db.settings.vatRate / 100));
    if (!rent) { rent = r2(sum(known.filter((u) => !!u), (u) => (u.priceYearly * n) / 12)); note(rent > 0 ? 'There is no rent, so the unit price was used.' : 'There is no rent in the file. Enter it later on the contract page.'); }
    ops.need(rent >= 0, 'Enter a rent amount above zero.');
    const c = client(v, 'client', note)!; const each = codes.length || 1; const yearly = r2((rent / each / n) * 12);
    let unitIds = codes.map((code, i) => (known[i] ?? makeUnit(code, type!, r2(yearly / 12), yearly)).id); let auto = false;
    if (!codes.length) {
      const same = db.contracts.find((x) => x.clientId === c.id && x.type === type && x.start === start && x.end === end); if (same) return false;
      const mine = db.contracts.find((x) => x.clientId === c.id && x.type === type && x.stored === 'live' && x.end < start!);
      const free = mine ? null : activeUnits(db, type).find((u) => !db.contracts.some((x) => x.unitIds.includes(u.id) && x.stored !== 'terminated')); auto = !mine;
      unitIds = mine ? mine.unitIds : [(free ?? nextUnit(type, yearly)).id];
    }
    if (db.contracts.some((x) => x.clientId === c.id && x.start === start && x.unitIds.some((u) => unitIds.includes(u)))) return false;
    if (auto) note('There is no unit number, so unit {code} was used.', { code: byId(db.units, unitIds[0])!.code });
    // An older contract on the same unit: the same client continues it, another client means it had ended.
    let prev: Contract | undefined;
    for (const id of unitIds) { const b = unitBlocker(db, id, start, end); if (!b || b.stored !== 'live' || b.end >= start) continue; if (b.clientId === c.id && b.unitIds.length === unitIds.length && b.unitIds.every((u) => unitIds.includes(u))) prev = b; else if (b.end <= t) ops.terminateContract(db, b.id, { date: b.end, reason: '', refundDeposit: false, method: 'bank' }); }
    const cheques = Math.round(toNumber(v('cheques')) ?? 0); const plan = PLANS(toText(v('plan'))) ?? (cheques > 1 ? 'pdc' : 'one'); const status = STATUS(toText(v('status')));
    const input: ops.ContractInput = { clientId: c.id, type, unitIds, start, end, rent, plan, chequeCount: Math.min(24, Math.max(1, cheques || (plan === 'pdc' ? 4 : 1))), deposit: Math.max(0, toNumber(v('deposit')) ?? 0), ejariNo: toText(v('ejariNo')), notes: toText(v('notes')), draft: status === 'draft', rentUnknown: rent === 0 };
    const k = prev && !input.draft ? ops.renewContract(db, prev.id, input) : ops.createContract(db, input);
    const paid = hasPayments || input.draft || rent === 0 ? 0 : r2(toNumber(v('paid')) ?? 0);
    if (paid > 0) {
      const open = sum(receivables(db, { contractId: k.id }), (x) => x.balance); if (paid > open + 0.004) note('The paid amount is more than the contract total, so only AED {amount} was recorded.', { amount: ops.aed(open) });
      ops.recordPayment(db, { clientId: c.id, contractId: k.id, amount: Math.min(paid, open), date: start <= t ? start : t, method: 'bank', reference: '', note: '' });
    }
    if (status === 'terminated' && start <= t) ops.terminateContract(db, k.id, { date: end < t ? end : t, reason: '', refundDeposit: false, method: 'bank' });
    return true;
  }
  function nextUnit(type: UnitType, yearly: number): Unit { const prefix = { ejari: db.settings.ejariPrefix, office: 'OF-', dedicated: 'DD-', flexi: 'FX-', meeting: 'MR-' }[type]; for (let i = 1; ; i++) { const code = `${prefix}${String(i).padStart(type === 'ejari' ? 3 : 2, '0')}`; if (!db.units.some((u) => u.code === code)) return makeUnit(code, type, r2(yearly / 12), yearly); } }

  function payment(v: Row): boolean {
    const name = toText(v('client')); ops.need(name, 'Choose a client.'); const c = clientBy(name); ops.need(c, 'The client {name} is not in the system. Add the client or the contract first.', { name });
    const amount = toNumber(v('amount')); ops.need(amount !== null && amount > 0, 'Enter an amount above zero.'); ops.need(isBlank(v('date')) || toDate(v('date')), 'The date {value} was not understood. Write it as DD/MM/YYYY.', { value: toText(v('date')) });
    const date = toDate(v('date')) ?? t; const reference = toText(v('reference')); const u = toText(v('unit')).split(/[,،;]/)[0]; const id = u ? unitBy(u)?.id : undefined;
    if (db.payments.some((x) => x.clientId === c.id && x.date === date && Math.abs(x.amount - amount) < 0.005 && x.reference === reference)) return false;
    const k = id ? db.contracts.filter((x) => x.clientId === c.id && x.unitIds.includes(id) && sum(receivables(db, { contractId: x.id }), (q) => q.balance) >= amount - 0.004).sort((a, b) => Math.abs(Date.parse(a.start) - Date.parse(date)) - Math.abs(Date.parse(b.start) - Date.parse(date)))[0] : undefined;
    ops.recordPayment(db, { clientId: c.id, contractId: k?.id ?? null, amount, date, method: METHOD(toText(v('method'))) ?? 'bank', reference, note: toText(v('notes')) }); return true;
  }
  function expense(v: Row): boolean {
    const date = toDate(v('date')); ops.need(date, 'The date {value} was not understood. Write it as DD/MM/YYYY.', { value: toText(v('date')) || '-' }); const net = toNumber(v('net')); ops.need(net !== null && net > 0, 'Enter an amount above zero.');
    const category = CATEGORY(`${toText(v('category'))} ${toText(v('description'))}`) ?? 'other'; const description = toText(v('description')) || toText(v('category')) || 'Other expenses';
    if (db.expenses.some((x) => x.date === date && x.description === description && Math.abs(x.net - net) < 0.005)) return false;
    ops.addExpense(db, { date, category, description, supplier: toText(v('supplier')), net, vat: Math.max(0, toNumber(v('vat')) ?? 0), method: METHOD(toText(v('method'))) ?? 'bank' }); return true;
  }
  function employee(v: Row, note: (m: string, p?: Record<string, string>) => void): boolean {
    const name = toText(v('name')); ops.need(name, 'Enter the employee name.'); if (db.employees.some((e) => norm(e.name) === norm(name))) return false;
    const raw = toText(v('phone')); const phone = raw && ops.validPhone(raw) ? raw : ''; if (raw && !phone) note('The phone number {value} is not valid, so it was left empty.', { value: raw }); const iban = toText(v('iban')).replace(/\s/g, '').toUpperCase(); const ibanOk = /^AE\d{21}$/.test(iban); if (iban && !ibanOk) note('The IBAN is not valid, so it was left empty.');
    const e = ops.saveEmployee(db, { name, nameAr: toText(v('nameAr')) || (/[ء-ي]/.test(name) ? name : ''), title: toText(v('title')) || 'Employee', department: toText(v('department')), phone, joinDate: toDate(v('joinDate')) ?? t, basic: toNumber(v('basic')) ?? 0, allowances: Math.max(0, toNumber(v('allowances')) ?? 0), bank: toText(v('bank')), iban: ibanOk ? iban : '', active: true });
    for (const type of Object.keys(DOC_NAME) as (keyof typeof DOC_NAME)[]) { const expiry = toDate(v(type)); if (expiry) ops.saveEmployeeDoc(db, { employeeId: e.id, type, number: '-', expiry }); } return true;
  }
}
/** Enough to undo a row that failed half way: lists are copied, records inside them are only added to. */
const snapshot = (db: DB): Partial<DB> => Object.fromEntries(Object.entries(db).map(([k, x]) => [k, Array.isArray(x) ? [...x] : { ...x }])) as Partial<DB>;

/* ---------- exporting ---------- */
export interface OutSheet { name: string; head: string[]; rows: Cell[][] }
const day = (s: string | null | undefined) => (s ? new Date(`${s}T00:00:00Z`) : null);
/** Every list in the system. The first six sheets have the template columns, so they can be imported again. */
export function exportSheets(db: DB, t: (s: string, p?: Record<string, string>) => string, ar: boolean, text: { type: Record<UnitType, string>; plan: Record<PaymentPlan, string>; method: Record<PayMethod, string>; category: Record<ExpenseCategory, string>; status: (s: string) => string }): OutSheet[] {
  const head = (k: Kind) => FIELDS[k].map((x) => (ar ? x.ar : x.label)); const cl = (id: string) => { const c = byId(db.clients, id); return c ? (ar && c.nameAr) || c.name : ''; }; const codes = (c: Contract) => c.unitIds.map((u) => byId(db.units, u)?.code ?? '').join(', ');
  const rows = <T,>(k: Kind, list: T[], get: (x: T) => Record<string, Cell>): OutSheet => ({ name: t(KIND_LABEL[k]), head: head(k), rows: list.map((x) => { const o = get(x); return FIELDS[k].map((q) => o[q.key] ?? null); }) });
  const info = (c?: Client) => ({ contact: c?.contact, phone: c?.phone, email: c?.email, licenseNo: c?.licenseNo, licenseExpiry: day(c?.licenseExpiry), trn: c?.trn }); const emp = (id: string) => { const e = byId(db.employees, id); return e ? (ar && e.nameAr) || e.name : ''; };
  const doc = (id: string, type: string) => day(db.employeeDocs.find((d) => d.employeeId === id && d.type === type)?.expiry);
  return [
    rows('units', activeUnits(db), (u) => ({ ...u, type: t(text.type[u.type]) })), rows('clients', db.clients, (c) => ({ ...c, ...info(c), nationality: t(c.nationality) })),
    rows('contracts', [...db.contracts].sort((a, b) => a.start.localeCompare(b.start)), (c) => ({ client: cl(c.clientId), units: codes(c), type: t(text.type[c.type]), start: day(c.start), end: day(c.end), months: ops.contractMonths(c.start, c.end), rent: c.rent || null, plan: t(text.plan[c.plan]), cheques: c.plan === 'pdc' ? c.installmentsCount : null, deposit: c.deposit, paid: sum(receivables(db, { contractId: c.id }), (x) => x.paid), ejariNo: c.ejariNo, status: t(text.status(contractStatus(db, c))), ...info(byId(db.clients, c.clientId)), notes: c.notes })),
    rows('payments', db.payments.filter((p) => p.status !== 'reversed').sort((a, b) => a.date.localeCompare(b.date)), (p) => { const c = byId(db.contracts, p.contractId); return { client: cl(p.clientId), unit: c ? codes(c) : '', amount: p.amount, date: day(p.date), method: t(text.method[p.method]), reference: p.reference || p.receiptNo, notes: p.note }; }),
    rows('expenses', db.expenses, (e) => ({ ...e, date: day(e.date), category: t(text.category[e.category]), description: t(e.description), supplier: t(e.supplier), method: t(text.method[e.method]) })),
    rows('employees', db.employees, (e) => ({ ...e, title: t(e.title), department: t(e.department), joinDate: day(e.joinDate), bank: t(e.bank), passport: doc(e.id, 'passport'), visa: doc(e.id, 'visa'), eid: doc(e.id, 'eid'), labour: doc(e.id, 'labour') })),
    { name: t('Invoices'), head: ['Number', 'Date', 'Due date', 'Client', 'Type', 'Amount before VAT', 'VAT', 'Total'].map((x) => t(x)), rows: db.invoices.map((i) => { const s = i.type === 'credit' ? -1 : 1; return [i.number, day(i.date), day(i.dueDate), cl(i.clientId), t(i.type === 'credit' ? 'Credit note' : 'Tax invoice'), s * i.net, s * i.vat, s * i.total]; }) },
    { name: t('Cheques'), head: ['Number', 'Bank', 'Cheque date', 'Client', 'Amount', 'Status'].map((x) => t(x)), rows: db.cheques.map((q) => [q.number, t(q.bank), day(q.date), cl(q.clientId), q.amount, t(text.status(q.status))]) },
    { name: t('Attendance'), head: ['Employee', 'Date', 'Check in', 'Check out', 'Note'].map((x) => t(x)), rows: db.attendance.map((a) => [emp(a.employeeId), day(a.date), a.in, a.out, a.note]) },
    { name: t('Leave requests'), head: ['Employee', 'From', 'To', 'Days', 'Status', 'Reason'].map((x) => t(x)), rows: db.leaves.map((l) => [emp(l.employeeId), day(l.from), day(l.to), l.days, t(text.status(l.status)), t(l.reason)]) },
  ];
}
const EXAMPLE: Record<string, string> = { code: 'EJ-001', units: 'EJ-001', unit: 'EJ-001', type: 'Ejari', start: '01/01/2026', end: '31/12/2026', licenseExpiry: '30/06/2026', date: '01/01/2026', joinDate: '01/01/2025', passport: '01/01/2028', visa: '01/01/2027', eid: '01/01/2027', labour: '01/01/2027', phone: '0501234567', rent: '3500', amount: '3675', paid: '3675', basic: '3000', net: '500', months: '12', iban: 'AE000000000000000000001', trn: '15' };
/** Empty sheets with the right headers, plus a guide. Nothing in it is imported by mistake. */
export function templateSheets(t: (s: string) => string, ar: boolean): OutSheet[] {
  const kinds: Kind[] = ['contracts', 'units', 'clients', 'payments', 'expenses', 'employees'];
  return [...kinds.map((k) => ({ name: t(KIND_LABEL[k]), head: FIELDS[k].map((x) => (ar ? x.ar : x.label)), rows: [] as Cell[][] })),
    { name: t('Guide'), head: [t('Sheet'), t('Column'), t('Must be filled'), t('Example')], rows: kinds.flatMap((k) => FIELDS[k].map((x) => [t(KIND_LABEL[k]), ar ? x.ar : x.label, x.required ? t('Yes') : '', EXAMPLE[x.key] ?? ''])) }];
}
