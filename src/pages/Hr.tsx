import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, LogIn, LogOut, Pencil, Plus } from 'lucide-react';
import { useCan, useUser } from '../App';
import { useI18n } from '../i18n';
import { run, useDb } from '../api/store';
import * as ops from '../api/ops';
import { ANNUAL_LEAVE, attendanceOn, byId, dayStatus, DOC_NAME, leaveBalance, monthAttendance, payrollPreview, sum } from '../api/engine';
import type { EmpDocType, Employee, LeaveRequest, LeaveType } from '../api/types';
import { addDays, lastMonths, monthEnd, monthOf, today } from '../api/dates';
import { go, useQuery } from '../router';
import {
  Button, CheckField, Code, csv, DateField, DateInput, DateText, Empty, Facts, FilterSelect, IconButton, LinkButton, ModalForm, Money, NumberField, PageHead, Panel, Picker, SelectField, Stat, StatStrip, Status, Table, Tabs, TextField,
  TextLink, TimeField, toast, useAct, useForm,
} from '../ui/kit';
import { Expiry } from './Clients';
import { DeleteButton } from './Delete';
import { Activity, FilesPanel } from './Files';
import { BANKS, zero } from './Money';
import { maskIban } from './Print';

export const LEAVE: Record<LeaveType, string> = { annual: 'Annual leave', sick: 'Sick leave', unpaid: 'Unpaid leave', other: 'Other leave' };

export function HrPage({ tab }: { tab?: string }) {
  const { t } = useI18n(); const can = useCan(); const db = useDb();
  const items = [...(can('attendance') || can('hr') ? [['today', 'Daily attendance']] : []), ...(can('hr') ? [['month', 'Monthly report'], ['leave', 'Leave requests'], ['employees', 'Employees']] : []), ...(can('payroll') ? [['payroll', 'Payroll']] : [])];
  const id = items.some((x) => x[0] === tab) ? tab! : items[0][0];
  return (
    <>
      <PageHead title={t('Staff')} /><Tabs label={t('Staff')} value={id} onChange={(x) => go(`/hr/${x}`)} items={items.map(([k, l]) => ({ id: k, label: t(l), n: k === 'leave' ? db.leaves.filter((l2) => l2.status === 'pending').length : undefined }))} />
      {id === 'today' ? <Daily /> : id === 'month' ? <Monthly /> : id === 'leave' ? <Leaves /> : id === 'employees' ? <Employees /> : <Payroll />}
    </>
  );
}

/* ---------- attendance ---------- */
function Daily() {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const act = useAct(); const [q, set] = useQuery(); const d = q.get('date') ?? today(); const isToday = d === today(); const [edit, setEdit] = useState<Employee | null>(null);
  const rows = db.employees.filter((e) => e.active).map((e) => { const rec = attendanceOn(db, e.id, d); return { e, rec, s: dayStatus(db, e, d, rec) }; }); const n = (...x: string[]) => rows.filter((r) => x.includes(r.s)).length;
  const move = (k: number) => { const x = addDays(d, k); if (x <= today()) set({ date: x === today() ? '' : x }); };
  return (
    <>
      <StatStrip cols="grid-cols-2 lg:grid-cols-4"><Stat label={t('Present')} value={`${n('present', 'late', 'early', 'lateEarly')} / ${rows.length}`} /><Stat label={t('Late')} value={n('late', 'lateEarly')} tone={n('late', 'lateEarly') ? 'warn' : undefined} /><Stat label={t('On leave')} value={n('leave')} /><Stat label={isToday ? t('Not checked in yet') : t('Absent')} value={isToday ? n('none') : n('absent')} tone={!isToday && n('absent') ? 'bad' : undefined} /></StatStrip>
      <Panel flush title={t('Attendance sheet')} actions={<div className="flex items-center gap-1"><IconButton label={t('Previous day')} icon={ChevronLeft} className="[&>svg]:rtl:-scale-x-100" onClick={() => move(-1)} /><span className="w-40"><DateInput aria-label={t('Date')} value={d} onChange={(v) => { if (v && v !== 'invalid' && v <= today()) set({ date: v === today() ? '' : v }); }} /></span><IconButton label={t('Next day')} icon={ChevronRight} disabled={isToday} className="[&>svg]:rtl:-scale-x-100" onClick={() => move(1)} /></div>}>
        <Table label={t('Attendance sheet')} rows={rows} rowKey={(r) => r.e.id} empty={<Empty title={t('No employees yet')} body={t('Add employees first, then record their attendance.')} />} cols={[
          { key: 'n', head: t('Employee'), sort: (r) => name(r.e), cell: (r) => <span className="block min-w-36">{can('hr') ? <TextLink to={`/hr/employees/${r.e.id}`}>{name(r.e)}</TextLink> : <b>{name(r.e)}</b>}<span className="block text-sm text-ink-2">{t(r.e.title)}</span></span> },
          { key: 'i', head: t('Check in'), sort: (r) => r.rec?.in ?? '', cell: (r) => <Code>{r.rec?.in || '-'}</Code> }, { key: 'o', head: t('Check out'), sort: (r) => r.rec?.out ?? '', cell: (r) => <Code>{r.rec?.out || '-'}</Code> }, { key: 's', head: t('Status'), sort: (r) => r.s, cell: (r) => <Status s={r.s} /> }, { key: 'x', head: t('Note'), cell: (r) => r.rec?.note || '-' },
          ...(can('attendance') ? [{ key: 'a', head: t('Actions'), end: true, cell: (r: (typeof rows)[0]) => <span className="inline-flex items-center gap-1">
            {isToday && !r.rec?.in && <Button small icon={LogIn} onClick={() => act(() => run('attendance', (x) => ops.checkIn(x, r.e.id)), '{name} checked in', { name: r.e.name })}>{t('Check in')}</Button>}
            {isToday && r.rec?.in && !r.rec.out && <Button small icon={LogOut} onClick={() => act(() => run('attendance', (x) => ops.checkOut(x, r.e.id)), '{name} checked out', { name: r.e.name })}>{t('Check out')}</Button>}
            {can('leave.approve') && <IconButton label={t('Correct times for {name}', { name: r.e.name })} icon={Pencil} onClick={() => setEdit(r.e)} />}{r.rec && <DeleteButton name={t('Attendance')} body="This day's check-in and check-out are removed." perm="leave.approve" onDelete={(d) => ops.deleteAttendance(d, r.rec!.id)} />}</span> }] : []),
        ]} />
        <p className="border-t border-line px-4 py-3 text-sm text-ink-2">{t('Shift starts at {start} and ends at {end}. Arrivals more than {grace} minutes late count as late.', { start: db.settings.shiftStart, end: db.settings.shiftEnd, grace: db.settings.graceMinutes })}</p>
      </Panel>
      {edit && <FixTimes e={edit} date={d} onClose={() => setEdit(null)} />}
    </>
  );
}
function FixTimes({ e, date, onClose }: { e: Employee; date: string; onClose: () => void }) {
  const { t, name } = useI18n(); const rec = attendanceOn(useDb(), e.id, date); const f = useForm({ in: rec?.in ?? '', out: rec?.out ?? '', note: rec?.note ?? '' });
  return <ModalForm title={t('Correct attendance')} submit={t('Save')} onClose={onClose} onSubmit={() => { run('leave.approve', (d) => ops.setAttendance(d, e.id, date, f.v.in, f.v.out, f.v.note)); toast(t('Attendance saved')); onClose(); }}><p className="sm:col-span-2"><b>{name(e)}</b>, <DateText d={date} /></p><TimeField label={t('Check in')} {...f.bind('in')} hint={t('24-hour time. Leave both empty to remove the record.')} errors={['Enter a check-in time first.']} /><TimeField label={t('Check out')} {...f.bind('out')} errors={['Check-out must be after check-in.']} /><TextField wide label={t('Note')} {...f.bind('note')} /></ModalForm>;
}
export function MonthPick({ value, onChange, back = 12 }: { value: string; onChange: (m: string) => void; back?: number }) { const { t, month } = useI18n(); return <FilterSelect label={t('Month')} value={value} onChange={onChange} options={lastMonths(back).reverse().map((m) => [m, month(m, true)])} />; }
function Monthly() {
  const { t, name, month } = useI18n(); const db = useDb(); const [q, set] = useQuery(); const m = q.get('month') ?? monthOf(today()); const who = byId(db.employees, q.get('emp')); const rows = db.employees.filter((e) => e.active).map((e) => ({ e, ...monthAttendance(db, e, m) }));
  const heads = [t('Employee'), t('Days present'), t('Late arrivals'), t('Left early'), t('Absent days'), t('Leave days'), t('Hours worked')];
  return (
    <>
      <Panel flush title={t('Attendance in {month}', { month: month(m, true) })} actions={<><MonthPick value={m} onChange={(v) => set({ month: v })} /><Button icon={Download} onClick={() => csv(`arkan-attendance-${m}`, [heads, ...rows.map((r) => [name(r.e), r.present, r.late, r.early, r.absent, r.leave, r.hours])])}>{t('Export CSV')}</Button></>}>
        <Table label={t('Monthly report')} rows={rows} rowKey={(r) => r.e.id} empty={<Empty title={t('No employees yet')} body={t('Add employees first, then record their attendance.')} />} cols={[
          { key: 'n', head: heads[0], sort: (r) => name(r.e), cell: (r) => <button type="button" className="min-h-9 text-start font-semibold text-action hover:underline" onClick={() => set({ emp: r.e.id })}>{name(r.e)}</button> }, ...(['present', 'late', 'early', 'absent', 'leave'] as const).map((k, i) => ({ key: k, head: heads[i + 1], end: true, sort: (r: (typeof rows)[0]) => r[k], cell: (r: (typeof rows)[0]) => <span className={`num ${k === 'absent' && r[k] ? 'font-bold text-bad' : k !== 'present' && k !== 'leave' && r[k] ? 'font-bold text-warn' : ''}`}>{r[k]}</span> })), { key: 'h', head: heads[6], end: true, sort: (r) => r.hours, cell: (r) => <span className="num">{r.hours.toFixed(1)}</span> }]} />
      </Panel>
      {who && <Panel flush className="mt-5" title={t('{name}, day by day', { name: who.name })} actions={<Button small onClick={() => set({ emp: '' })}>{t('Close')}</Button>}><DayList e={who} month={m} /></Panel>}
    </>
  );
}
export function DayList({ e, month }: { e: Employee; month: string }) { const { t } = useI18n(); const days = monthAttendance(useDb(), e, month).days.filter((d) => d.date <= today()); return <Table page={31} label={t('Attendance')} rows={days} rowKey={(d) => d.date} empty={<Empty title={t('No records')} body={t('Attendance for this month will appear here.')} />} cols={[{ key: 'd', head: t('Date'), cell: (d) => <DateText d={d.date} /> }, { key: 'i', head: t('Check in'), cell: (d) => <Code>{d.rec?.in || '-'}</Code> }, { key: 'o', head: t('Check out'), cell: (d) => <Code>{d.rec?.out || '-'}</Code> }, { key: 's', head: t('Status'), cell: (d) => <Status s={d.status} /> }, { key: 'n', head: t('Note'), cell: (d) => d.rec?.note || '-' }]} />; }

/* ---------- leave ---------- */
function Leaves() {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const me = useUser(); const act = useAct(); const [add, setAdd] = useState(false); const rows = [...db.leaves].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || b.from.localeCompare(a.from));
  return (
    <>
      <Panel flush title={t('Leave requests')} actions={can('leave.approve') ? <Button small variant="primary" icon={Plus} onClick={() => setAdd(true)}>{t('New request')}</Button> : undefined}><Table label={t('Leave requests')} rows={rows} rowKey={(l) => l.id} empty={<Empty title={t('No leave requests')} body={t('Employees send requests from their own workspace.')} />} cols={[
        { key: 'e', head: t('Employee'), cell: (l) => <span className="font-semibold whitespace-nowrap">{name(byId(db.employees, l.employeeId))}</span> }, ...leaveCols(t), { key: 'b', head: t('Days left this year'), end: true, cell: (l) => l.type === 'annual' ? <span className="num">{leaveBalance(db, l.employeeId).left}</span> : '-' }, { key: 's', head: t('Status'), cell: (l) => <span><Status s={l.status} />{l.decidedBy && <span className="block text-[13px] text-ink-2">{t('by {name}', { name: l.decidedBy })}</span>}</span> },
        { key: 'a', head: t('Actions'), end: true, cell: (l) => <span className="inline-flex gap-1">{l.status === 'pending' && can('leave.approve') && <span className="inline-flex gap-1"><Button small onClick={() => act(() => run('leave.approve', (d) => ops.decideLeave(d, l.id, true, me.name)), 'Leave approved')}>{t('Approve')}</Button><Button small variant="danger" onClick={() => act(() => run('leave.approve', (d) => ops.decideLeave(d, l.id, false, me.name)), 'Leave rejected')}>{t('Reject')}</Button></span> }<DeleteButton name={t(LEAVE[l.type])} body="The leave request is removed." perm="leave.approve" onDelete={(d) => ops.deleteLeave(d, l.id)} /></span> },
      ]} /></Panel>
      <Panel flush className="mt-5" title={t('Annual leave balance this year')}><Table label={t('Annual leave balance this year')} rows={db.employees.filter((e) => e.active).map((e) => ({ e, ...leaveBalance(db, e.id) }))} rowKey={(r) => r.e.id} empty={null} cols={[{ key: 'e', head: t('Employee'), cell: (r) => name(r.e) }, { key: 't', head: t('Entitled'), end: true, cell: (r) => r.entitled }, { key: 'u', head: t('Used'), end: true, cell: (r) => r.used }, { key: 'l', head: t('Left'), end: true, cell: (r) => <b>{r.left}</b> }]} /></Panel>
      {add && <LeaveForm onClose={() => setAdd(false)} />}
    </>
  );
}
export const leaveCols = (t: ReturnType<typeof useI18n>['t']) => [{ key: 't', head: t('Type'), cell: (l: LeaveRequest) => <span className="whitespace-nowrap">{t(LEAVE[l.type])}</span> }, { key: 'f', head: t('From'), cell: (l: LeaveRequest) => <DateText d={l.from} /> }, { key: 'o', head: t('To'), cell: (l: LeaveRequest) => <DateText d={l.to} /> }, { key: 'd', head: t('Days'), end: true, cell: (l: LeaveRequest) => l.days }, { key: 'r', head: t('Reason'), cell: (l: LeaveRequest) => <span className="block min-w-32">{t(l.reason) || '-'}</span> }];
export function LeaveForm({ employeeId, onClose }: { employeeId?: string; onClose: () => void }) {
  const { t, name } = useI18n(); const db = useDb(); const f = useForm({ emp: employeeId ? [employeeId] : [] as string[], type: 'annual' as LeaveType, from: addDays(today(), 7), to: addDays(today(), 9), reason: '' }); const bal = f.v.emp[0] ? leaveBalance(db, f.v.emp[0]) : null;
  return (
    <ModalForm title={t('Request leave')} submit={t('Send request')} onClose={onClose} onSubmit={() => { run(employeeId ? 'self' : 'leave.approve', (d) => ops.requestLeave(d, { employeeId: f.v.emp[0] ?? '', type: f.v.type, from: f.v.from, to: f.v.to, reason: f.v.reason })); toast(t('Leave request sent')); onClose(); }}>
      {!employeeId && <Picker wide label={t('Employee')} required placeholder={t('Search employees')} value={f.v.emp} onChange={(emp) => f.set({ ...f.v, emp })} options={db.employees.filter((e) => e.active).map((e) => ({ id: e.id, label: name(e) }))} errors={['Choose an employee.']} />}
      <SelectField wide label={t('Type')} value={f.v.type} onChange={(v) => f.set({ ...f.v, type: v as LeaveType })} options={(Object.keys(LEAVE) as LeaveType[]).map((k) => [k, t(LEAVE[k])])} hint={f.v.type === 'annual' && bal ? t('{n} of {total} annual leave days left this year.', { n: bal.left, total: ANNUAL_LEAVE }) : f.v.type === 'unpaid' ? t('Unpaid days are deducted from the salary.') : undefined} />
      <DateField label={t('First day')} required {...f.bind('from')} errors={['The end date cannot be before the start date.', 'There is already a leave request for these dates.']} /><DateField label={t('Last day')} required {...f.bind('to')} /><TextField wide label={t('Reason')} {...f.bind('reason')} />
    </ModalForm>
  );
}

/* ---------- employees ---------- */
function Employees() {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const [add, setAdd] = useState(false); const [old, setOld] = useState(false); const rows = db.employees.filter((e) => e.active !== old);
  const nextExpiry = (e: Employee) => db.employeeDocs.filter((d) => d.employeeId === e.id).sort((a, b) => a.expiry.localeCompare(b.expiry))[0];
  return (
    <Panel flush title={t('Employees')} actions={<><FilterSelect label={t('Show')} value={old ? 'old' : ''} onChange={(v) => setOld(v === 'old')} options={[['', t('Current staff')], ['old', t('Former staff')]]} />{can('hr.edit') && <Button variant="primary" icon={Plus} onClick={() => setAdd(true)}>{t('Add employee')}</Button>}</>}>
      <Table label={t('Employees')} rows={rows} rowKey={(e) => e.id} empty={<Empty title={t('No employees to show')} body={t('Employees you add or mark as former appear here.')} />} cols={[
        { key: 'n', head: t('Name'), sort: (e) => name(e), cell: (e) => <TextLink to={`/hr/employees/${e.id}`} className="whitespace-nowrap">{name(e)}</TextLink> }, { key: 't', head: t('Job title'), sort: (e) => t(e.title), cell: (e) => <span className="whitespace-nowrap">{t(e.title)}</span> }, { key: 'd', head: t('Department'), sort: (e) => t(e.department), cell: (e) => t(e.department) }, { key: 'j', head: t('Joined'), sort: (e) => e.joinDate, cell: (e) => <DateText d={e.joinDate} /> },
        ...(can('payroll') ? [{ key: 's', head: t('Monthly salary'), end: true, sort: (e: Employee) => e.basic + e.allowances, cell: (e: Employee) => <Money n={e.basic + e.allowances} /> }] : []), { key: 'x', head: t('Next document to expire'), sort: (e) => nextExpiry(e)?.expiry ?? '', cell: (e) => { const d = nextExpiry(e); return d ? <span className="inline-flex gap-2 whitespace-nowrap">{t(DOC_NAME[d.type])} <Expiry d={d.expiry} /></span> : '-'; } },        { key: 'del', head: t('Actions'), end: true, cell: (e) => <DeleteButton name={name(e)} body="The employee, their attendance, leave, documents and advances are removed. If they were paid in payroll, mark them as former staff instead." perm="hr.edit" onDelete={(d) => ops.deleteEmployee(d, e.id)} /> },

      ]} />{add && <EmployeeForm onClose={() => setAdd(false)} />}
    </Panel>
  );
}
function EmployeeForm({ e, onClose }: { e?: Employee; onClose: () => void }) {
  const { t } = useI18n(); const f = useForm<ops.EmployeeInput>(() => e ? { name: e.name, nameAr: e.nameAr, title: e.title, department: e.department, phone: e.phone, joinDate: e.joinDate, basic: e.basic, allowances: e.allowances, bank: e.bank, iban: e.iban, active: e.active } : { name: '', nameAr: '', title: '', department: '', phone: '+971 ', joinDate: today(), basic: NaN, allowances: 0, bank: BANKS[0], iban: '', active: true });
  return (
    <ModalForm wide title={e ? t('Edit employee') : t('Add employee')} submit={t('Save employee')} onClose={onClose} onSubmit={() => { const x = run('hr.edit', (d) => ops.saveEmployee(d, { ...f.v, phone: /\d{5}/.test(f.v.phone) ? f.v.phone : '', basic: zero(f.v.basic), allowances: zero(f.v.allowances) }, e?.id)); toast(t('Employee saved')); onClose(); if (!e) go(`/hr/employees/${x.id}`); }}>
      <TextField label={t('Full name')} required {...f.bind('name')} errors={['Enter the employee name.']} /><TextField label={t('Name in Arabic')} dir="rtl" {...f.bind('nameAr')} /><TextField label={t('Job title')} required {...f.bind('title')} errors={['Enter the job title.']} /><TextField label={t('Department')} {...f.bind('department')} /><TextField label={t('Phone')} {...f.bind('phone')} dir="ltr" inputMode="tel" errors={['Enter a valid phone number, for example +971 50 123 4567.']} /><DateField label={t('Join date')} required {...f.bind('joinDate')} errors={['Enter a valid date.']} />
      <NumberField label={t('Basic salary (AED per month)')} required {...f.bind('basic')} errors={['Enter a basic salary above zero.']} /><NumberField label={t('Allowances (AED per month)')} {...f.bind('allowances')} /><SelectField label={t('Bank')} {...f.bind('bank')} options={BANKS.map((b) => [b, t(b)])} /><TextField label={t('IBAN')} {...f.bind('iban')} dir="ltr" errors={['A UAE IBAN starts with AE followed by 21 digits.']} />
      {e && <div className="sm:col-span-2"><CheckField label={t('Works here now')} hint={t('Untick when the employee leaves. Their records stay.')} checked={f.v.active} onChange={(active) => f.set({ ...f.v, active })} /></div>}
    </ModalForm>
  );
}
export function EmployeePage({ id }: { id: string }) {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const e = byId(db.employees, id); const [dlg, setDlg] = useState<'edit' | 'advance' | EmpDocType | null>(null); const [m, setM] = useState(monthOf(today()));
  if (!e) return <Empty title={t('This employee no longer exists')} body={t('The link may be old or mistyped.')} action={<LinkButton to="/hr/employees">{t('All employees')}</LinkButton>} />;
  const pay = can('payroll'); const bal = leaveBalance(db, id); const att = monthAttendance(db, e, monthOf(today())); const docs = (Object.keys(DOC_NAME) as EmpDocType[]).map((type) => ({ type, doc: db.employeeDocs.find((d) => d.employeeId === id && d.type === type) })); const slips = db.payslips.filter((p) => p.employeeId === id).reverse(); const adv = db.advances.filter((a) => a.employeeId === id).reverse();
  return (
    <>
      <PageHead back="/hr/employees" backLabel={t('All employees')} title={name(e)} sub={<>{t(e.title)}, {t(e.department)}</>}>{pay && <Button onClick={() => setDlg('advance')}>{t('Give advance')}</Button>}{can('hr.edit') && <Button icon={Pencil} onClick={() => setDlg('edit')}>{t('Edit')}</Button>}<DeleteButton big name={name(e)} body="The employee, their attendance, leave, documents and advances are removed. If they were paid in payroll, mark them as former staff instead." perm="hr.edit" onDelete={(d) => ops.deleteEmployee(d, id)} after={() => go('/hr/employees')} /></PageHead>
      <StatStrip cols="grid-cols-2 lg:grid-cols-4"><Stat label={t('Days present this month')} value={att.present} /><Stat label={t('Late arrivals this month')} value={att.late} tone={att.late ? 'warn' : undefined} /><Stat label={t('Absent days this month')} value={att.absent} tone={att.absent ? 'bad' : undefined} /><Stat label={t('Annual leave left')} value={bal.left} note={t('of {n} days', { n: bal.entitled })} /></StatStrip>
      <div className="grid items-start gap-5 xl:grid-cols-[1.9fr_1fr]"><div className="grid min-w-0 gap-5">
        <Panel title={t('Details')}><Facts items={[[t('Phone'), <Code>{e.phone || '-'}</Code>], [t('Join date'), <DateText d={e.joinDate} />], ...(pay ? [[t('Basic salary'), <Money n={e.basic} />], [t('Allowances'), <Money n={e.allowances} />], [t('Bank'), t(e.bank)], [t('IBAN'), <Code>{maskIban(e.iban)}</Code>]] as [string, React.ReactNode][] : [])]} /></Panel>
        <Panel flush title={t('Attendance')} actions={<MonthPick value={m} onChange={setM} back={6} />}><DayList e={e} month={m} /></Panel>
        {pay && <Panel flush title={t('Payslips')}><Table label={t('Payslips')} rows={slips} rowKey={(p) => p.id} empty={<p className="px-4 py-5 text-ink-2">{t('No payslips yet.')}</p>} cols={slipCols(t)} /></Panel>}
      </div><div className="grid min-w-0 gap-5">
        <Panel flush title={t('Documents')}><ul className="divide-y divide-line">{docs.map(({ type, doc }) => <li key={type} className="flex items-center justify-between gap-3 px-4 py-2.5"><div><p className="font-semibold">{t(DOC_NAME[type])}</p><p className="text-sm text-ink-2">{doc ? <><Code>{doc.number}</Code> &middot; <Expiry d={doc.expiry} /></> : t('Not recorded')}</p></div>{can('hr.edit') && <IconButton label={t('Update {name}', { name: DOC_NAME[type] })} icon={Pencil} onClick={() => setDlg(type)} />}</li>)}</ul></Panel>
        {pay && <Panel title={t('Advances')}>{adv.length ? <ul className="space-y-2">{adv.map((a) => <li key={a.id} className="flex justify-between gap-3"><span><DateText d={a.date} /> &middot; {a.payrollRunId ? t('Deducted') : t('To deduct')}</span><span className="inline-flex items-center gap-1"><Money n={a.amount} strong />{!a.payrollRunId && <DeleteButton name={t('Advances')} body="The advance is removed from the accounts and will not be deducted." perm="payroll" onDelete={(d) => ops.deleteAdvance(d, a.id)} />}</span></li>)}</ul> : <p className="text-ink-2">{t('No advances given.')}</p>}</Panel>}
        <FilesPanel ownerType="employee" ownerId={id} perm={can('hr.edit') ? 'hr.edit' : null} /><Activity entity="employee" ids={[id]} />
      </div></div>
      {dlg === 'edit' && <EmployeeForm e={e} onClose={() => setDlg(null)} />}{dlg === 'advance' && <AdvanceForm e={e} onClose={() => setDlg(null)} />}{dlg && dlg !== 'edit' && dlg !== 'advance' && <DocForm employeeId={id} type={dlg} onClose={() => setDlg(null)} />}
    </>
  );
}
function DocForm({ employeeId, type, onClose }: { employeeId: string; type: EmpDocType; onClose: () => void }) { const { t } = useI18n(); const doc = useDb().employeeDocs.find((d) => d.employeeId === employeeId && d.type === type); const f = useForm({ number: doc?.number ?? '', expiry: doc?.expiry ?? '' }); return <ModalForm title={t('Update {name}', { name: DOC_NAME[type] })} submit={t('Save')} onClose={onClose} onSubmit={() => { run('hr.edit', (d) => ops.saveEmployeeDoc(d, { employeeId, type, ...f.v })); toast(t('Document saved')); onClose(); }}><TextField label={t('Number')} required {...f.bind('number')} dir="ltr" errors={['Enter the document number.']} /><DateField label={t('Expiry date')} required {...f.bind('expiry')} errors={['Enter a valid expiry date.']} /></ModalForm>; }
function AdvanceForm({ e, onClose }: { e: Employee; onClose: () => void }) { const { t } = useI18n(); const f = useForm({ amount: NaN, date: today(), note: '' }); return <ModalForm title={t('Give advance')} submit={t('Save advance')} onClose={onClose} onSubmit={() => { run('payroll', (d) => ops.addAdvance(d, { employeeId: e.id, date: f.v.date, amount: zero(f.v.amount), note: f.v.note })); toast(t('Advance saved. It will be deducted in the next payroll.')); onClose(); }}><NumberField label={t('Amount (AED)')} required {...f.bind('amount')} errors={['Enter an amount above zero.']} /><DateField label={t('Date')} {...f.bind('date')} errors={['The date cannot be in the future.']} /><TextField wide label={t('Note')} {...f.bind('note')} /></ModalForm>; }
export const slipCols = (t: ReturnType<typeof useI18n>['t']) => [{ key: 'm', head: t('Month'), cell: (p: { month: string }) => <Code>{p.month.split('-').reverse().join('/')}</Code> }, { key: 'g', head: t('Gross'), end: true, cell: (p: { basic: number; allowances: number }) => <Money n={p.basic + p.allowances} /> }, { key: 'd', head: t('Deductions'), end: true, cell: (p: { basic: number; allowances: number; net: number }) => <Money n={p.basic + p.allowances - p.net} /> }, { key: 'n', head: t('Net salary'), end: true, cell: (p: { net: number }) => <Money n={p.net} strong /> }, { key: 'a', head: t('Actions'), end: true, cell: (p: { id: string }) => <LinkButton small variant="ghost" to={`/print/payslip/${p.id}`}>{t('Payslip')}</LinkButton> }];

/* ---------- payroll ---------- */
function Payroll() {
  const { t, name, month } = useI18n(); const db = useDb(); const [q, set] = useQuery(); const m = q.get('month') ?? monthOf(today()); const done = db.payrollRuns.find((r) => r.month === m); const [other, setOther] = useState<Record<string, number>>({}); const [ask, setAsk] = useState(false);
  const lines = done ? db.payslips.filter((p) => p.runId === done.id).map((p) => ({ ...p, employee: byId(db.employees, p.employeeId)! })) : payrollPreview(db, m, other).map((l) => ({ ...l, id: l.employee.id })); const net = sum(lines, (l) => l.net);
  return (
    <>
      <Panel flush title={t('Payroll for {month}', { month: month(m, true) })} actions={<><MonthPick value={m} onChange={(v) => { setOther({}); set({ month: v }); }} back={6} />{done ? <Status s="paid" /> : <Button variant="primary" disabled={!lines.length} onClick={() => setAsk(true)}>{t('Run payroll')}</Button>}</>}>
        {!done && m === monthOf(today()) && <p className="border-b border-line bg-warn-soft px-4 py-2.5 text-sm font-semibold text-warn">{t('This month is not finished. Absences after today will not be deducted if you run it now.')}</p>}
        <Table label={t('Payroll')} rows={lines} rowKey={(l) => l.id} empty={<Empty title={t('Nobody to pay this month')} body={t('No active employee had joined by the end of this month.')} />} cols={[
          { key: 'n', head: t('Employee'), cell: (l) => <span className="font-semibold whitespace-nowrap">{name(l.employee)}</span> }, { key: 'b', head: t('Basic'), end: true, cell: (l) => <Money n={l.basic} /> }, { key: 'a', head: t('Allowances'), end: true, cell: (l) => <Money n={l.allowances} /> }, { key: 'x', head: t('Absence'), end: true, cell: (l) => l.absence ? <span className="text-bad"><Money n={-l.absence} /> ({l.absentDays})</span> : '-' }, { key: 'u', head: t('Unpaid leave'), end: true, cell: (l) => l.unpaid ? <span className="text-bad"><Money n={-l.unpaid} /> ({l.unpaidDays})</span> : '-' }, { key: 'v', head: t('Advances'), end: true, cell: (l) => l.advances ? <Money n={-l.advances} /> : '-' },
          { key: 'o', head: t('Other deductions'), end: true, cell: (l) => done ? (l.other ? <Money n={-l.other} /> : '-') : <input className="ctl num ms-auto w-24 text-end" dir="ltr" inputMode="decimal" aria-label={t('Other deductions for {name}', { name: l.employee.name })} placeholder="0" value={other[l.employee.id] || ''} onChange={(e) => setOther({ ...other, [l.employee.id]: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} /> }, { key: 't', head: t('Net salary'), end: true, cell: (l) => <Money n={l.net} strong /> },
          ...(done ? [{ key: 'p', head: t('Actions'), end: true, cell: (l: { id: string }) => <LinkButton small variant="ghost" to={`/print/payslip/${l.id}`}>{t('Payslip')}</LinkButton> }] : []),
        ]} foot={<tr><td className="px-4 py-2.5" colSpan={7}>{t('Total to pay')}</td><td className="px-3 text-end"><Money n={net} /></td>{done && <td />}</tr>} />
        <p className="border-t border-line px-4 py-3 text-sm text-ink-2">{t('One day of absence or unpaid leave costs 1/30 of basic salary and allowances.')}</p>
      </Panel>
      <Panel flush className="mt-5" title={t('Payroll history')}><Table label={t('Payroll history')} rows={[...db.payrollRuns].sort((a, b) => b.month.localeCompare(a.month))} rowKey={(r) => r.id} empty={<p className="px-4 py-5 text-ink-2">{t('No payroll has been run yet.')}</p>} cols={[{ key: 'm', head: t('Month'), cell: (r) => <button type="button" className="min-h-9 font-semibold text-action hover:underline" onClick={() => set({ month: r.month })}>{month(r.month, true)}</button> }, { key: 'd', head: t('Paid on'), cell: (r) => <DateText d={r.date} /> }, { key: 'g', head: t('Gross'), end: true, cell: (r) => <Money n={r.gross} /> }, { key: 'x', head: t('Deductions'), end: true, cell: (r) => <Money n={r.deductions} /> }, { key: 'n', head: t('Net paid'), end: true, cell: (r) => <Money n={r.net} strong /> }, { key: 'del', head: t('Actions'), end: true, cell: (r) => <DeleteButton name={month(r.month, true)} body="The payslips and the salary expense of this month are removed. You can run the month again." perm="payroll" onDelete={(d) => ops.deletePayrollRun(d, r.id)} /> }]} /></Panel>
      {ask && <ModalForm cols={false} title={t('Run payroll for {month}', { month: month(m, true) })} submit={t('Run payroll')} onClose={() => setAsk(false)} onSubmit={() => { run('payroll', (d) => ops.runPayroll(d, m, monthEnd(m) < today() ? monthEnd(m) : today(), other)); toast(t('Payroll done. Payslips are ready and the expense is posted.')); setAsk(false); setOther({}); }}><p>{t('{n} employees will be paid a total of', { n: lines.length })} <Money n={net} strong />.</p><p className="mt-2 text-ink-2">{t('Payslips are created and the salary expense is posted to accounting. A month can be run only once.')}</p></ModalForm>}
    </>
  );
}
