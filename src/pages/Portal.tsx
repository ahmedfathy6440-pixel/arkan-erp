import { useState } from 'react';
import { LogIn, LogOut, Plus } from 'lucide-react';
import { useUser } from '../App';
import { useI18n } from '../i18n';
import { run, useDb } from '../api/store';
import { checkIn, checkOut, deleteLeave } from '../api/ops';
import { DeleteButton } from './Delete';
import { attendanceOn, byId, dayStatus, leaveBalance } from '../api/engine';
import { dmy, monthOf, today } from '../api/dates';
import { Button, Code, Empty, PageHead, Panel, Status, Table, TextField, useAct } from '../ui/kit';
import { DayList, LEAVE, leaveCols, LeaveForm, MonthPick, slipCols } from './Hr';

/** What an employee sees: today's check-in first, then their own leave, attendance and payslips. */
export function Portal() {
  const { t, name } = useI18n(); const u = useUser(); const db = useDb(); const act = useAct(); const e = byId(db.employees, u.employeeId); const [note, setNote] = useState(''); const [ask, setAsk] = useState(false); const [m, setM] = useState(monthOf(today()));
  if (!e) return <Empty title={t('Your login is not linked to an employee record')} body={t('Ask the owner to link it in Settings, Users.')} />;
  const rec = attendanceOn(db, e.id, today()); const bal = leaveBalance(db, e.id); const done = !!rec?.out;
  const press = () => { if (act(() => run('self', (d) => (rec?.in ? checkOut(d, e.id, note) : checkIn(d, e.id, note))), rec?.in ? 'You are checked out' : 'You are checked in')) setNote(''); };
  return (
    <>
      <PageHead title={t('Hello, {name}', { name: e.name })} sub={t('Today is {date}', { date: dmy(today()) })} />
      <section className="on-navy mb-5 grid gap-6 rounded-panel border border-line bg-midnight p-5 text-mist md:grid-cols-[1fr_minmax(0,360px)] md:items-center md:p-8">
        <div><div className="flex gap-10"><div><p className="text-mist-dim">{t('Check in')}</p><p className="font-display text-4xl font-bold text-white"><Code>{rec?.in || '--:--'}</Code></p></div><div><p className="text-mist-dim">{t('Check out')}</p><p className="font-display text-4xl font-bold text-white"><Code>{rec?.out || '--:--'}</Code></p></div></div><div className="mt-4"><Status s={dayStatus(db, e, today(), rec)} /></div></div>
        {done ? <p className="text-lg font-semibold text-white">{t('Your day is complete. See you next time.')}</p> : <div className="space-y-3 [&_.ctl]:border-navy-line [&_label]:text-mist"><TextField label={t('Note (optional)')} value={note} onChange={setNote} /><button type="button" onClick={press} className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-ctl bg-cyan text-lg font-bold text-midnight transition-colors hover:bg-white active:translate-y-px">{rec?.in ? <LogOut size={21} className="flip" aria-hidden /> : <LogIn size={21} className="flip" aria-hidden />}{t(rec?.in ? 'Check out' : 'Check in')}</button></div>}
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel flush title={t('My leave')} actions={<Button small variant="primary" icon={Plus} onClick={() => setAsk(true)}>{t('Request leave')}</Button>}><p className="border-b border-line px-4 py-3">{t('{n} of {total} annual leave days left this year.', { n: bal.left, total: bal.entitled })}</p>
          <Table label={t('My leave')} rows={db.leaves.filter((l) => l.employeeId === e.id).reverse()} rowKey={(l) => l.id} empty={<Empty title={t('No leave requests')} body={t('Press Request leave to send one to your manager.')} />} cols={[...leaveCols(t), { key: 's', head: t('Status'), cell: (l) => <Status s={l.status} /> }, { key: 'a', head: t('Actions'), end: true, cell: (l) => l.status === 'pending' ? <DeleteButton self name={t(LEAVE[l.type])} body="The leave request is removed." perm="portal" onDelete={(d) => deleteLeave(d, l.id, e.id)} /> : null }]} /></Panel>
        <Panel flush title={t('My payslips')}><Table label={t('My payslips')} rows={db.payslips.filter((p) => p.employeeId === e.id).reverse()} rowKey={(p) => p.id} empty={<Empty title={t('No payslips yet.')} body={t('Your payslip appears here after payroll is run.')} />} cols={slipCols(t)} /></Panel>
        <Panel flush className="xl:col-span-2" title={t('My attendance')} actions={<MonthPick value={m} onChange={setM} back={3} />}><DayList e={e} month={m} /></Panel>
      </div>
      {ask && <LeaveForm employeeId={e.id} onClose={() => setAsk(false)} />}
      <span className="sr-only">{name(e)}</span>
    </>
  );
}
