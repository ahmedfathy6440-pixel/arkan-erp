/**
 * Demo data. It replays 12 months of a business center day by day through the same operations the screens use,
 * so invoices, receipts, cheques and the ledger always agree. Dates are relative to the day it is loaded.
 *
 * All names are invented. Phone numbers sit in the unassigned +971 50 000 xxxx range on purpose, so a tester who
 * presses "Send WhatsApp" can never reach a real person.
 */
import { COLLECTIONS, type DB, type PaymentPlan, type UnitType, type User } from './types';
import { addDays, addMonths, datesBetween, monthEnd, monthOf, monthStart, nowTime, parse, shiftMonth, today } from './dates';
import * as ops from './ops';
import { byId, installmentState, r2 } from './engine';

const COMPANIES = `Al Noor Crescent General Trading LLC|نور الهلال للتجارة العامة ذ.م.م
Desert Falcon Logistics LLC|صقر الصحراء للخدمات اللوجستية ذ.م.م
Blue Lagoon Technical Services|البحيرة الزرقاء للخدمات الفنية
Golden Dune Contracting LLC|الكثيب الذهبي للمقاولات ذ.م.م
Pearl Coast Interiors LLC|ساحل اللؤلؤ للديكور ذ.م.م
Sidra Gate Consultancy|بوابة السدرة للاستشارات
Rawabi Horizon Foodstuff Trading|أفق الروابي لتجارة المواد الغذائية
Najmat Al Khaleej Electronics|نجمة الخليج للإلكترونيات
Oasis Bridge Cargo LLC|جسر الواحة للشحن ذ.م.م
Al Waha Star Cleaning Services|نجمة الواحة لخدمات التنظيف
Silver Palm Real Estate Brokers|النخلة الفضية للوساطة العقارية
Creek View Auto Spare Parts|إطلالة الخور لقطع غيار السيارات
Mada Vision Advertising|رؤية المدى للدعاية والإعلان
Burj Line Steel Fabrication|خط البرج لتشكيل الحديد
Sahel Green Landscaping LLC|ساحل الأخضر لتنسيق الحدائق ذ.م.م
Falaj Modern Plumbing Works|الفلج الحديث لأعمال السباكة
Noor Al Madar IT Solutions|نور المدار لحلول تقنية المعلومات
Coral Reef Travel and Tourism|الشعاب المرجانية للسفر والسياحة
Al Reem Valley Textiles Trading|وادي الريم لتجارة المنسوجات
Ghaf Tree Management Consultants|شجرة الغاف للاستشارات الإدارية
Marsa Al Bahar Marine Services|مرسى البحر للخدمات البحرية
Ruby Stone Tiles Trading|حجر الياقوت لتجارة البلاط
Qamar Digital Printing|قمر للطباعة الرقمية
Emirates Dawn Building Materials|فجر الإمارات لمواد البناء
Hilal Express Delivery Services|هلال إكسبرس لخدمات التوصيل
Zahra Garden Beauty Products|حديقة زهرة لمستحضرات التجميل
Al Safa Peak Engineering|قمة الصفا للهندسة
Dana Pearl Event Management|دانة لؤلؤ لتنظيم الفعاليات
Wadi Stone Transport LLC|حجر الوادي للنقل ذ.م.م
Al Manara Light Fixtures|المنارة لتجهيزات الإنارة
Sky Anchor Aviation Support|مرساة السماء لدعم الطيران
Khatt Al Reesh Stationery|خط الريش للقرطاسية
Royal Saffron Catering|الزعفران الملكي للتموين
Al Jood Medical Supplies|الجود للمستلزمات الطبية
Amwaj Cool Air Conditioning|أمواج لتكييف الهواء
Sharq Wood Carpentry LLC|خشب الشرق للنجارة ذ.م.م
Nakheel Shade Garments Trading|ظل النخيل لتجارة الملابس
Rimal Security Systems|رمال للأنظمة الأمنية
Bahar Blue Fish Trading|البحر الأزرق لتجارة الأسماك
Al Maha Plains Car Rental|سهول المها لتأجير السيارات
Tariq Al Hareer Carpets|طريق الحرير للسجاد
Smart Anchor E-Commerce|المرساة الذكية للتجارة الإلكترونية
Al Yasmeen Court Flowers|ساحة الياسمين للزهور
Madar Orbit Media Production|مدار للإنتاج الإعلامي
Iron Gate Scaffolding LLC|البوابة الحديدية للسقالات ذ.م.م
Al Barakah Spring Water Trading|نبع البركة لتجارة المياه
Lamsa Gold Perfumes|لمسة ذهب للعطور
Northern Star Equipment Rental|نجمة الشمال لتأجير المعدات
Al Fanar Education Services|الفنار للخدمات التعليمية
Bayan Tax and Accounting|بيان للضرائب والمحاسبة
Al Masar Typing and Documents Clearing|المسار للطباعة وتخليص المعاملات
Tawasul Business Setup Services|تواصل لخدمات تأسيس الأعمال
Al Ittihad Gate Typing Services|بوابة الاتحاد لخدمات الطباعة
First Step Company Formation|الخطوة الأولى لتأسيس الشركات
Al Wasl Link Corporate Services|رابط الوصل لخدمات الشركات
Horizon Nine Software House|أفق تسعة للبرمجيات
Mawj Design Studio|موج ستوديو للتصميم
Al Diwan Legal Translation|الديوان للترجمة القانونية
Petra Line Export Services|خط البتراء لخدمات التصدير
Noura Crafts Online Trading|نورة للحرف والتجارة الإلكترونية`.split('\n').map((l) => l.split('|'));

const FIRST = [['Ahmed', 'أحمد'], ['Fatima', 'فاطمة'], ['Yousef', 'يوسف'], ['Sana', 'سناء'], ['Imran', 'عمران'], ['Layla', 'ليلى'], ['Hassan', 'حسن'], ['Priya', 'بريا'], ['Tariq', 'طارق'], ['Noor', 'نور'], ['Samir', 'سمير'], ['Reem', 'ريم']];
const LAST = [['Al Marri', 'المري'], ['Qureshi', 'قريشي'], ['Haddad', 'حداد'], ['Nair', 'ناير'], ['Mansour', 'منصور'], ['Al Zaabi', 'الزعابي'], ['Siddiqui', 'صديقي'], ['Barakat', 'بركات'], ['Fernandes', 'فرنانديز'], ['Darwish', 'درويش']];
const NATIONS = ['United Arab Emirates', 'India', 'Pakistan', 'Egypt', 'Jordan', 'Syria', 'Philippines', 'Lebanon', 'Sudan', 'Bangladesh'];
const BANKS = ['Emirates NBD', 'Sharjah Islamic Bank', 'Abu Dhabi Commercial Bank', 'Mashreq', 'Dubai Islamic Bank'];

const STAFF: [string, string, string, string, number, number, number][] = [
  // name, arabic, title, department, basic, allowances, months employed
  ['Mariam Haddad', 'مريم حداد', 'Center manager', 'Management', 7000, 2000, 38],
  ['Omar Farouk', 'عمر فاروق', 'Accountant', 'Finance', 5000, 1400, 29],
  ['Aisha Rahman', 'عائشة رحمن', 'Receptionist', 'Front office', 3000, 900, 17],
  ['Joseph Mathew', 'جوزيف ماثيو', 'Operations assistant', 'Operations', 2400, 800, 22],
  ['Huda Salem', 'هدى سالم', 'Sales executive', 'Sales', 3500, 1100, 14],
  ['Bilal Ahmed', 'بلال أحمد', 'Public relations officer', 'Government services', 3800, 1200, 31],
  ['Grace Santos', 'غريس سانتوس', 'Administration assistant', 'Front office', 2600, 900, 19],
  ['Rajesh Kumar', 'راجيش كومار', 'Maintenance technician', 'Operations', 2200, 700, 26],
];

function blank(t: string, attendanceStart: string, dataMode: 'demo' | 'live'): DB {
  const db = {
    settings: {
      centerName: 'Arkan Business Center', centerNameAr: 'مركز أركان للأعمال', address: 'Al Taawun, Sharjah, United Arab Emirates', addressAr: 'التعاون، الشارقة، الإمارات العربية المتحدة',
      trn: '', phone: '+971527713455', email: '', logo: '', bankName: '', bankAccountName: 'Arkan Business Center', bankIban: '',
      alertDays: [60, 30, 14, 7], installmentDays: 7, licenseDays: 30, employeeDocDays: 30, shiftStart: '09:00', shiftEnd: '18:00', graceMinutes: 10, weekend: [0], attendanceStart,
      vatRate: 5, invoicePrefix: 'INV-{YYYY}-{NNNN}', invoiceNext: 1, creditPrefix: 'CN-{YYYY}-{NNNN}', creditNext: 1, receiptNext: 1, contractNext: 1, ejariPrefix: 'EJ-', seededOn: t, dataMode,
    },
  } as DB;
  for (const c of COLLECTIONS) (db as unknown as Record<string, unknown[]>)[c] = [];
  return db;
}

/**
 * An empty center for real data: no units, clients, contracts or staff. It keeps the center profile and the five
 * logins, so the team can sign in and start entering. The employee login is linked once the owner adds staff.
 */
export function emptyDb(): DB {
  const t = today(); const db = blank(t, t, 'live'); const now = `${t}T00:00:00`;
  const roles: [string, string, string, User['role']][] = [['Owner', 'المالك', 'owner@demo', 'owner'], ['Center manager', 'مدير المركز', 'manager@demo', 'manager'], ['Accountant', 'المحاسب', 'accounts@demo', 'accountant'], ['Receptionist', 'موظف الاستقبال', 'reception@demo', 'reception'], ['Employee', 'الموظف', 'staff@demo', 'employee']];
  db.users = roles.map(([name, nameAr, email, role], i) => ({ id: `user${i + 1}${Math.random().toString(36).slice(2, 10)}`, createdAt: now, updatedAt: now, createdBy: 'system', name, nameAr, email, password: 'demo123', role, employeeId: null, active: true }));
  return db;
}

interface Spec { client: number; type: UnitType; units: number; start: string; months: number; rent: number; plan: PaymentPlan; cheques?: number; deposit?: number; unpaid?: 'all' | 'part'; bounce?: boolean; endIn?: 'terminate' | 'renew'; then?: Partial<Spec> }

export function seed(): DB {
  let s = 20260;
  const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const t = today();
  const firstDay = addMonths(t, -17);
  const attendanceStart = monthStart(shiftMonth(monthOf(t), -1));

  const db = blank(t, attendanceStart, 'demo');
  db.settings = { ...db.settings, trn: '100000000000003', email: 'info@arkan.example', bankName: 'Demo Bank', bankIban: 'AE000000000000000000001' };
  ops.setActor('system'); ops.setStamp(firstDay);

  /* units */
  const unit = (code: string, type: UnitType, floor: string, size: number, capacity: number, priceMonthly: number, priceYearly: number) => ops.saveUnit(db, { code, type, floor, size, capacity, priceMonthly, priceYearly, notes: '' });
  for (let i = 1; i <= 12; i++) { const cap = [2, 2, 3, 3, 4, 4, 2, 3, 4, 5, 6, 8][i - 1]; unit(`OF-${String(i).padStart(2, '0')}`, 'office', i <= 6 ? '1' : '2', 70 + cap * 28, cap, 1900 + cap * 350, (1900 + cap * 350) * 11); }
  for (let i = 1; i <= 20; i++) unit(`DD-${String(i).padStart(2, '0')}`, 'dedicated', '2', 30, 1, 1100, 12000);
  for (let i = 1; i <= 10; i++) unit(`FX-${String(i).padStart(2, '0')}`, 'flexi', '2', 25, 1, 600, 6500);
  unit('MR-01', 'meeting', '1', 220, 8, 0, 0); unit('MR-02', 'meeting', '2', 140, 5, 0, 0);
  unit('EJ-001', 'ejari', '1', 20, 1, 320, 3500); ops.setEjariTotal(db, 120);

  /* clients */
  const licenseIn: Record<number, number> = { 3: 9, 17: 18, 29: 27, 41: -6 };
  COMPANIES.forEach(([name, nameAr], i) => {
    const f = FIRST[(i * 5) % FIRST.length], l = LAST[(i * 3) % LAST.length];
    ops.saveClient(db, {
      name, nameAr, contact: `${f[0]} ${l[0]}`, contactAr: `${f[1]} ${l[1]}`, phone: `+97150000${String(1001 + i * 7)}`, email: `info@${name.toLowerCase().replace(/ (llc|services|trading)\b/g, '').replace(/[^a-z]+/g, '-')}.example`,
      licenseNo: String(731000 + i * 613), licenseExpiry: addDays(t, licenseIn[i] ?? int(45, 350)), trn: i % 3 === 0 ? `100000000${String(200000 + i * 317)}` : '', nationality: NATIONS[(i * 7) % NATIONS.length], notes: '',
    });
  });

  /* staff and logins */
  STAFF.forEach(([name, nameAr, title, department, basic, allowances, months], i) => {
    const e = ops.saveEmployee(db, { name, nameAr, title, department, phone: `+97150000${2001 + i * 11}`, joinDate: addMonths(t, -months), basic, allowances, bank: BANKS[i % BANKS.length], iban: `AE${String(i + 11).padStart(2, '0')}0000000000000${String(400100 + i * 37)}`, active: true });
    const soon: Record<string, number> = { '2visa': 22, '3labour': 11 };
    (['passport', 'visa', 'eid', 'labour'] as const).forEach((type, k) => ops.saveEmployeeDoc(db, { employeeId: e.id, type, number: `${['P', 'V', '784-', 'LC'][k]}${7310000 + i * 4127 + k * 91}`, expiry: addDays(t, soon[`${i}${type}`] ?? int(75, 700)) }));
  });
  const user = (name: string, nameAr: string, email: string, role: User['role'], emp: number | null) => ops.saveUser(db, { name, nameAr, email, password: 'demo123', role, employeeId: emp === null ? null : db.employees[emp].id, active: true }, undefined, '');
  user('Khalid Nasser', 'خالد ناصر', 'owner@demo', 'owner', null); user('Mariam Haddad', 'مريم حداد', 'manager@demo', 'manager', 0); user('Omar Farouk', 'عمر فاروق', 'accounts@demo', 'accountant', 1);
  user('Aisha Rahman', 'عائشة رحمن', 'reception@demo', 'reception', 2); user('Joseph Mathew', 'جوزيف ماثيو', 'staff@demo', 'employee', 3);
  const uid = (email: string) => db.users.find((u) => u.email === email)!.id;

  /* contract plan. `ends(n)` gives the start of a 12 month contract that ends in n days. */
  const ends = (n: number, months = 12) => addMonths(addDays(t, n + 1), -months);
  const specs: Spec[] = [];
  const ejariEnds = [3, 6, 7, 12, 14, 13, 21, 26, 28, 30, 44, 47, 55, 60, -4, -11, -23, 268, 298, 323, 346];
  for (let i = ejariEnds.length; i < 55; i++) ejariEnds.push(72 + Math.round((i - 21) * 8.1));
  for (let i = 0; i < 55; i++) {
    const many = i >= 50; const e = ejariEnds[i];
    specs.push({ client: i, type: 'ejari', units: many ? 7 : 1, start: ends(e), months: 12, rent: many ? 7 * 2800 : [3200, 3500, 3500, 3800][i % 4], plan: 'one', unpaid: i === 19 ? 'part' : [17, 18, 20].includes(i) ? 'all' : undefined });
  }
  const office = (client: number, start: string, rent: number, plan: PaymentPlan, x: Partial<Spec> = {}): void => { specs.push({ client, type: 'office', units: 1, start, months: 12, rent, plan, cheques: 4, deposit: 2500, ...x }); };
  office(1, ends(10), 31000, 'quarterly'); office(6, ends(52), 29500, 'monthly'); office(9, ends(140), 36000, 'quarterly');
  // One cheque is always dated today. Short months can shift a schedule, so pick a start that lands back on today.
  const back = [6, 3, 9].find((k) => addMonths(addMonths(t, -k), k) === t) ?? 6;
  office(13, addMonths(t, -back), 38000, 'pdc');
  office(16, addMonths(addDays(t, -13), -3), 41000, 'pdc', { bounce: true }); office(23, addMonths(addDays(t, -34), -6), 34000, 'pdc', { bounce: true });
  office(26, ends(301), 48000, 'quarterly'); office(55, ends(236), 33000, 'monthly');
  office(33, addMonths(t, -17), 35000, 'quarterly', { endIn: 'renew', then: { rent: 37500 } }); // renewed contract with history
  const desk = (client: number, start: string, months: number, plan: PaymentPlan, x: Partial<Spec> = {}) => { specs.push({ client, type: 'dedicated', units: 1, start, months, rent: months * 1050, plan, deposit: 500, ...x }); };
  [[56, 38, 'monthly'], [57, 88, 'quarterly'], [58, 120, 'monthly'], [59, 155, 'one'], [11, 182, 'quarterly'], [18, 205, 'monthly'], [22, 231, 'quarterly'], [27, 246, 'monthly'], [31, 262, 'one'], [36, 283, 'monthly'], [40, 305, 'quarterly'], [43, 318, 'monthly'], [46, 334, 'quarterly'], [48, 352, 'one']]
    .forEach(([c, e, p]) => desk(c as number, ends(e as number), 12, p as PaymentPlan));
  [[4, 24], [12, 66], [20, 91], [34, 118], [38, 144], [45, 171]].forEach(([c, e]) => specs.push({ client: c, type: 'flexi', units: 1, start: ends(e, 6), months: 6, rent: 3300, plan: 'monthly' }));
  // short contracts that ended during the year
  office(2, addMonths(t, -13), 16500, 'monthly', { months: 6, endIn: 'terminate' }); office(8, addMonths(t, -12), 17400, 'monthly', { months: 6, endIn: 'terminate' }); office(21, addMonths(t, -11), 22000, 'quarterly', { months: 6, endIn: 'terminate' });
  [[-11, 24000], [-10, 19500], [-9, 15000], [-7, 15500], [-6, 18000], [-5, 13500]].forEach(([m, rent], i) => office([7, 15, 24, 32, 37, 44][i], addMonths(t, m), rent, 'one', { months: 3, endIn: 'terminate' }));
  [14, 19, 25, 30].forEach((c, i) => desk(c, addMonths(t, -13 + i), 6, 'monthly', { endIn: 'terminate' }));

  /* day-by-day replay */
  const queue = new Map<string, (() => void)[]>();
  const at = (d: string, fn: () => void) => { if (d > t) return; const k = d < firstDay ? firstDay : d; queue.set(k, [...(queue.get(k) ?? []), fn]); };
  let chequeNo = 100210;
  const payLater = (contractId: string, sp: Spec) => {
    const c = byId(db.contracts, contractId)!; const inst = db.installments.filter((i) => i.contractId === contractId);
    const lastDue = inst.filter((i) => i.kind === 'rent' && i.dueDate <= t).at(-1)?.id;
    for (const i of inst) {
      const late = int(0, 4); const cheque = db.cheques.find((q) => q.installmentId === i.id);
      if (cheque) {
        if (i.dueDate === t) continue;
        at(i.dueDate, () => ops.depositCheque(db, cheque.id, i.dueDate));
        if (sp.bounce && i.id === lastDue) at(addDays(i.dueDate, 3), () => ops.bounceCheque(db, cheque.id, addDays(i.dueDate, 3), 'Insufficient funds')); else at(addDays(i.dueDate, 2), () => ops.clearCheque(db, cheque.id, addDays(i.dueDate, 2)));
        continue;
      }
      const when = addDays(i.dueDate, i.kind === 'deposit' ? 0 : late);
      const unpaid = i.id === lastDue ? sp.unpaid : undefined; if (unpaid === 'all') continue;
      // Everything due up to today is paid, so only the planned installments stay overdue.
      at(when > t && i.dueDate < t ? t : when, () => {
        const st = installmentState(db, i); if (st.balance <= 0) return;
        const pick = (['bank', 'bank', 'card', 'cash'] as const)[int(0, 3)]; const method = pick === 'cash' && st.balance > 2000 ? 'bank' : pick;
        ops.recordPayment(db, { clientId: c.clientId, contractId, targetId: i.id, amount: unpaid === 'part' ? r2(Math.round(st.balance * 0.4)) : st.balance, date: when > t ? t : when, method, reference: method === 'bank' ? `TT${int(100000, 999999)}` : '', note: '' });
      });
    }
  };
  const open = (sp: Spec, previousId?: string) => at(sp.start, () => {
    const end = addDays(addMonths(sp.start, sp.months), -1); const prev = byId(db.contracts, previousId);
    const free = prev ? prev.unitIds : db.units.filter((u) => u.type === sp.type && !db.contracts.some((c) => c.unitIds.includes(u.id) && (c.stored === 'live' || (c.stored === 'renewed' && c.end >= sp.start)))).slice(0, sp.units).map((u) => u.id);
    const input: ops.ContractInput = { clientId: db.clients[sp.client].id, type: sp.type, unitIds: free, start: sp.start, end, rent: sp.rent, plan: sp.plan, chequeCount: sp.cheques ?? 1, deposit: prev ? 0 : sp.deposit ?? 0, ejariNo: sp.type === 'ejari' ? `TC-${int(1000000, 9999999)}` : '', notes: '', firstChequeNo: sp.plan === 'pdc' ? String((chequeNo += 10)) : '', chequeBank: sp.plan === 'pdc' ? BANKS[sp.client % BANKS.length] : '' };
    const c = prev ? ops.renewContract(db, prev.id, input) : ops.createContract(db, input);
    payLater(c.id, sp);
    if (sp.endIn === 'terminate') at(end, () => ops.terminateContract(db, c.id, { date: end, reason: 'Client moved to another location', refundDeposit: true, method: 'bank' }));
    if (sp.endIn === 'renew') open({ ...sp, endIn: undefined, ...sp.then, start: addDays(end, 1) }, c.id);
  });
  // Ejari desks are numbered in the order they were signed, oldest first.
  [...specs].sort((a, b) => a.start.localeCompare(b.start)).forEach((sp) => open(sp));

  at(firstDay, () => ops.post(db, firstDay, 'OPEN', 'Opening balance', {}, 'opening', 'opening', [{ account: '1010', debit: 150000, credit: 0 }, { account: '1000', debit: 5000, credit: 0 }, { account: '3000', debit: 0, credit: 155000 }]));
  for (let k = -12; k <= 0; k++) {
    const m = shiftMonth(monthOf(t), k); const d = (n: number) => `${m}-${String(n).padStart(2, '0')}`;
    const ex = (day: number, category: 'rent' | 'utilities' | 'maintenance' | 'marketing' | 'other', description: string, supplier: string, net: number, method: 'bank' | 'cash' | 'card', vat = true) => at(d(day), () => ops.addExpense(db, { date: d(day), category, description, supplier, net, vat: vat ? r2(net * 0.05) : 0, method }));
    ex(1, 'rent', 'Building rent', 'Building owner', 9500, 'bank'); ex(8, 'marketing', 'Online advertising', 'Advertising agency', int(900, 1900), 'card'); ex(12, 'utilities', 'Electricity, water and internet', 'Utility providers', int(1700, 2400), 'bank');
    ex(18, 'maintenance', 'Air conditioning and cleaning', 'Maintenance company', int(500, 1100), 'bank'); ex(22, 'other', 'Pantry and office supplies', 'Local supplier', int(350, 700), 'cash', false);
    if (k <= -2) at(d(28), () => ops.addExpense(db, { date: d(28), category: 'salaries', description: 'Staff salaries', supplier: '', net: 34200 + (k + 12) * 190, vat: 0, method: 'bank' }));
    [6, 15].forEach((day, j) => at(d(day), () => {
      const client = db.clients[(k + 12) * 3 + j + 5]; const id = ops.addBooking(db, { unitId: db.units.find((u) => u.code === `MR-0${j + 1}`)!.id, clientId: client.id, date: d(day), from: '11:00', to: '14:00', amount: 450, invoice: true });
      ops.recordPayment(db, { clientId: client.id, contractId: null, targetId: id!, amount: 472.5, date: d(day), method: 'card', reference: '', note: '' });
    }));
    at(d(20), () => {
      const client = db.clients[50 + ((k + 12) % 5)]; const inv = ops.createManualInvoice(db, { clientId: client.id, date: d(20), dueDate: d(20), account: '4090', note: '', lines: [{ desc: 'Typing and document clearing services', qty: 1, price: 5200 + ((k + 12) % 4) * 450 }] });
      ops.recordPayment(db, { clientId: client.id, contractId: null, targetId: inv.id, amount: inv.total, date: d(20), method: 'bank', reference: '', note: '' });
    });
  }
  /* attendance: last month and this month, with late days, one early exit and one absence */
  const workdays = datesBetween(attendanceStart, t).filter((d) => parse(d).getDay() !== 0);
  const lastMonthDays = workdays.filter((d) => d < monthStart(monthOf(t)));
  const absentOn = lastMonthDays[8], sickOn = [lastMonthDays[14], lastMonthDays[15]];
  const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  workdays.forEach((d, di) => at(d, () => db.employees.forEach((e, i) => {
    if ((i === 5 && d === absentOn) || (i === 6 && sickOn.includes(d))) return;
    const late = (i === 3 && di % 9 === 4) || (i === 7 && di % 11 === 6) || (i === 4 && di % 17 === 3);
    const tin = hm(late ? 9 * 60 + int(18, 46) : 8 * 60 + int(42, 64)); const out = hm(i === 4 && di === 10 ? 16 * 60 + 20 : 18 * 60 + int(0, 22));
    if (d === t) { if (i !== 3 && i !== 7 && tin <= nowTime()) ops.setAttendance(db, e.id, d, tin, '', ''); } else ops.setAttendance(db, e.id, d, tin, out, '');
  })));
  const last = shiftMonth(monthOf(t), -1);
  at(addDays(sickOn[0], -1), () => { const l = ops.requestLeave(db, { employeeId: db.employees[6].id, type: 'sick', from: sickOn[0], to: sickOn[1], reason: 'Medical certificate provided' }); ops.decideLeave(db, l.id, true, 'Mariam Haddad'); });
  at(`${last}-10`, () => ops.addAdvance(db, { employeeId: db.employees[7].id, date: `${last}-10`, amount: 500, note: '' }));
  at(monthEnd(last), () => ops.runPayroll(db, last, monthEnd(last)));
  at(t, () => {
    ops.requestLeave(db, { employeeId: db.employees[3].id, type: 'annual', from: addDays(t, 21), to: addDays(t, 30), reason: 'Family visit' });
    ops.requestLeave(db, { employeeId: db.employees[4].id, type: 'unpaid', from: addDays(t, 9), to: addDays(t, 11), reason: 'Personal matter' });
    [[2, '10:00', '12:00', 300], [3, '14:00', '16:00', 300]].forEach(([day, from, to, amount], j) => ops.addBooking(db, { unitId: db.units.find((u) => u.code === `MR-0${j + 1}`)!.id, clientId: db.clients[12 + j * 9].id, date: addDays(t, day as number), from: from as string, to: to as string, amount: amount as number, invoice: false }));
  });

  for (const d of datesBetween(firstDay, t)) {
    ops.setStamp(d);
    for (let i = 0; i < (queue.get(d)?.length ?? 0); i++) queue.get(d)![i]();
    ops.issueDueInvoices(db);
  }
  ops.setStamp(null);
  const expired = db.contracts.find((c) => c.stored === 'live' && c.end < t)!;
  ops.setActor(uid('reception@demo'));
  ops.alertAct(db, { alertKey: `contract_expired:${expired.id}`, action: 'contacted', date: addDays(t, -2), note: 'Client asked for a call back this week', clientId: expired.clientId, title: 'Ejari contract expired', params: {} });
  ops.setActor('system');
  return db;
}
