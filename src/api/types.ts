/** Data model. Every record carries the Base fields so it can move to Postgres unchanged in v2. */
export interface Base { id: string; createdAt: string; updatedAt: string; createdBy: string }

export type UnitType = 'office' | 'dedicated' | 'flexi' | 'ejari' | 'meeting';
export interface Unit extends Base {
  code: string; type: UnitType; floor: string; size: number; capacity: number;
  priceMonthly: number; priceYearly: number; archived: boolean; notes: string;
}

export interface Client extends Base {
  name: string; nameAr: string; contact: string; contactAr: string; phone: string; email: string;
  licenseNo: string; licenseExpiry: string; trn: string; nationality: string; notes: string;
}

export type PaymentPlan = 'one' | 'quarterly' | 'monthly' | 'pdc';
/** Only lifecycle facts are stored. Active / Expiring / Expired are always derived from the dates. */
export type StoredStatus = 'draft' | 'live' | 'renewed' | 'terminated';
export type ContractStatus = 'draft' | 'active' | 'expiring' | 'expired' | 'renewed' | 'terminated';
export interface Contract extends Base {
  number: string; type: UnitType; clientId: string; unitIds: string[];
  start: string; end: string; rent: number; plan: PaymentPlan; installmentsCount: number;
  deposit: number; vatRate: number; ejariNo: string; notes: string; stored: StoredStatus;
  previousContractId: string | null; nextContractId: string | null;
  terminatedOn: string | null; terminationReason: string;
}

export interface Installment extends Base {
  contractId: string; clientId: string; kind: 'rent' | 'deposit'; seq: number; dueDate: string;
  net: number; vat: number; total: number; invoiceId: string | null; cancelled: boolean;
}

export type ChequeStatus = 'pending' | 'deposited' | 'cleared' | 'bounced';
export interface Cheque extends Base {
  contractId: string; clientId: string; installmentId: string; number: string; bank: string;
  date: string; amount: number; status: ChequeStatus; statusDate: string; paymentId: string | null; note: string;
}

export type PayMethod = 'cash' | 'bank' | 'card' | 'cheque';
export interface Allocation { kind: 'installment' | 'invoice'; id: string; amount: number }
export interface Payment extends Base {
  receiptNo: string; date: string; clientId: string; contractId: string | null; amount: number;
  method: PayMethod; reference: string; note: string; chequeId: string | null;
  /** clearing = cheque at the bank, not yet cleared. reversed = bounced. */
  status: 'posted' | 'clearing' | 'reversed'; allocations: Allocation[];
}

export interface InvoiceLine { desc: string; params?: Record<string, string>; qty: number; price: number }
export interface Invoice extends Base {
  number: string; type: 'invoice' | 'credit'; date: string; dueDate: string; clientId: string;
  contractId: string | null; installmentId: string | null; refInvoiceId: string | null;
  lines: InvoiceLine[]; vatRate: number; net: number; vat: number; total: number; account: string; note: string;
}

export type ExpenseCategory = 'rent' | 'utilities' | 'salaries' | 'maintenance' | 'marketing' | 'other';
export interface Expense extends Base {
  date: string; category: ExpenseCategory; description: string; supplier: string; net: number; vat: number;
  total: number; method: PayMethod; payrollRunId: string | null;
}

export interface LedgerLine { account: string; debit: number; credit: number }
export interface LedgerEntry extends Base {
  date: string; ref: string; memo: string; params?: Record<string, string>;
  sourceType: string; sourceId: string; lines: LedgerLine[];
}

export interface AlertAction extends Base {
  alertKey: string; action: 'contacted' | 'snoozed'; date: string; note: string; until: string | null;
  clientId: string | null; title: string; params: Record<string, string>;
}

export interface Employee extends Base {
  name: string; nameAr: string; title: string; department: string; phone: string; joinDate: string;
  basic: number; allowances: number; bank: string; iban: string; active: boolean;
}
export type EmpDocType = 'passport' | 'visa' | 'eid' | 'labour';
export interface EmployeeDocument extends Base { employeeId: string; type: EmpDocType; number: string; expiry: string }
export interface Attendance extends Base { employeeId: string; date: string; in: string; out: string; note: string }
export type LeaveType = 'annual' | 'sick' | 'unpaid' | 'other';
export interface LeaveRequest extends Base {
  employeeId: string; type: LeaveType; from: string; to: string; days: number; reason: string;
  status: 'pending' | 'approved' | 'rejected'; decidedBy: string; decidedOn: string | null;
}
export interface Advance extends Base { employeeId: string; date: string; amount: number; note: string; payrollRunId: string | null }
export interface PayrollRun extends Base { month: string; date: string; gross: number; deductions: number; net: number; expenseId: string }
export interface Payslip extends Base {
  runId: string; employeeId: string; month: string; basic: number; allowances: number;
  absentDays: number; absence: number; unpaidDays: number; unpaid: number; advances: number; other: number; net: number;
}

export interface Booking extends Base {
  unitId: string; clientId: string; date: string; from: string; to: string; amount: number; invoiceId: string | null; cancelled: boolean;
}

export type Role = 'owner' | 'manager' | 'accountant' | 'reception' | 'employee';
export interface User extends Base {
  name: string; nameAr: string; email: string; password: string; role: Role; employeeId: string | null; active: boolean;
}

export interface FileRec extends Base {
  ownerType: 'contract' | 'client' | 'expense' | 'employee'; ownerId: string; docType: string; name: string; mime: string; size: number; data: string;
}
export interface ActivityLog extends Base {
  entity: string; entityId: string; message: string; params?: Record<string, string>;
}

export interface Settings {
  centerName: string; centerNameAr: string; address: string; addressAr: string; trn: string; phone: string; email: string; logo: string;
  bankName: string; bankAccountName: string; bankIban: string;
  alertDays: number[]; installmentDays: number; licenseDays: number; employeeDocDays: number;
  shiftStart: string; shiftEnd: string; graceMinutes: number; weekend: number[]; attendanceStart: string;
  vatRate: number; invoicePrefix: string; invoiceNext: number; creditPrefix: string; creditNext: number;
  receiptNext: number; contractNext: number; ejariPrefix: string; seededOn: string;
  /** live = the center's own data. Missing in data made before real data was allowed. */
  dataMode?: 'demo' | 'live';
  /** The private link this data came from, so opening the same link again never overwrites newer work. */
  sharedId?: string;
}

export interface DB {
  settings: Settings;
  units: Unit[]; clients: Client[]; contracts: Contract[]; installments: Installment[]; cheques: Cheque[];
  payments: Payment[]; invoices: Invoice[]; expenses: Expense[]; ledger: LedgerEntry[]; alertActions: AlertAction[];
  employees: Employee[]; employeeDocs: EmployeeDocument[]; attendance: Attendance[]; leaves: LeaveRequest[];
  advances: Advance[]; payrollRuns: PayrollRun[]; payslips: Payslip[]; bookings: Booking[];
  users: User[]; files: FileRec[]; activity: ActivityLog[];
}
export type Collection = Exclude<keyof DB, 'settings'>;
export const COLLECTIONS: Collection[] = [
  'units', 'clients', 'contracts', 'installments', 'cheques', 'payments', 'invoices', 'expenses', 'ledger', 'alertActions',
  'employees', 'employeeDocs', 'attendance', 'leaves', 'advances', 'payrollRuns', 'payslips', 'bookings', 'users', 'files', 'activity',
];
