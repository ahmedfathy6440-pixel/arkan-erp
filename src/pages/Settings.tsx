import { useRef, useState, type ReactNode } from 'react';
import { CircleAlert, Download, Pencil, Plus, RotateCcw, Upload } from 'lucide-react';
import { Logo, useUser } from '../App';
import { useI18n, type Params } from '../i18n';
import { clearAll, exportJson, importJson, resetDemo, run, useDb } from '../api/store';
import { deleteUser, formatNumber, saveSettings, saveUser, setEjariPrefix } from '../api/ops';
import { DeleteButton } from './Delete';
import { AppError } from '../api/engine';
import { ROLE_ABOUT, ROLE_NAME } from '../api/permissions';
import type { Role, Settings, User } from '../api/types';
import { today } from '../api/dates';
import { go } from '../router';
import { Badge, Button, CheckField, Code, Confirm, download, ModalForm, NumberField, PageHead, Panel, SelectField, Table, Tabs, TextField, TimeField, toast, useForm } from '../ui/kit';

const TABS = [['center', 'Center profile'], ['rules', 'Alerts and hours'], ['numbers', 'Invoices and numbers'], ['users', 'Users and roles'], ['data', 'Language and data']] as const;
export function SettingsPage({ tab }: { tab: string }) {
  const { t } = useI18n(); const id = TABS.some((x) => x[0] === tab) ? tab : 'center';
  return <><PageHead title={t('Settings')} /><Tabs label={t('Settings')} value={id} onChange={(x) => go(`/settings/${x}`)} items={TABS.map(([k, l]) => ({ id: k, label: t(l) }))} />{id === 'center' ? <Center /> : id === 'rules' ? <Rules /> : id === 'numbers' ? <Numbers /> : id === 'users' ? <UsersTab /> : <Data />}</>;
}
/** A settings page saves with one button and shows the reason when a value is refused. */
function Form({ title, onSave, children }: { title: string; onSave: () => void; children: ReactNode }) {
  const { t } = useI18n(); const [err, setErr] = useState<{ m: string; p: Params } | null>(null);
  return <form noValidate className="max-w-3xl" onSubmit={(e) => { e.preventDefault(); setErr(null); try { onSave(); toast(t('Settings saved')); } catch (x) { if (x instanceof AppError) setErr({ m: x.message, p: x.params }); else throw x; } }}><Panel title={title}><div className="grid gap-4 sm:grid-cols-2">{children}</div><div className="mt-6 flex flex-wrap items-center gap-4"><Button type="submit" variant="primary">{t('Save settings')}</Button>{err && <p role="alert" className="flex gap-2 font-semibold text-bad"><CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />{t(err.m, err.p)}</p>}</div></Panel></form>;
}
const pick = <K extends keyof Settings>(s: Settings, ...k: K[]) => Object.fromEntries(k.map((x) => [x, s[x]])) as Pick<Settings, K>;
const save = (p: Partial<Settings>) => run('settings', (d) => saveSettings(d, p));

function Center() {
  const { t } = useI18n(); const s = useDb().settings; const f = useForm(pick(s, 'centerName', 'centerNameAr', 'address', 'addressAr', 'trn', 'phone', 'email', 'bankName', 'bankAccountName', 'bankIban', 'logo')); const input = useRef<HTMLInputElement>(null);
  const logo = (file?: File) => { if (!file) return; if (file.size > 1024 * 1024) { toast(t('The logo can be up to 1 MB.'), true); return; } const r = new FileReader(); r.onload = () => f.set((o) => ({ ...o, logo: String(r.result) })); r.readAsDataURL(file); };
  return (
    <Form title={t('Center profile')} onSave={() => save(f.v)}>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2"><span className="rounded-ctl bg-midnight px-5 py-4">{f.v.logo ? <img src={f.v.logo} alt={t('New logo')} className="h-12 w-auto" /> : <Logo className="h-12 w-auto" />}</span><div><div className="flex flex-wrap gap-2"><Button icon={Upload} onClick={() => input.current?.click()}>{t('Change logo')}</Button>{f.v.logo && <Button variant="ghost" onClick={() => f.set({ ...f.v, logo: '' })}>{t('Use the Arkan logo')}</Button>}</div><p className="mt-1 text-sm text-ink-2">{t('A transparent PNG for dark backgrounds works best.')}</p></div><input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => logo(e.target.files?.[0])} /></div>
      <TextField label={t('Center name')} required {...f.bind('centerName')} /><TextField label={t('Center name in Arabic')} required dir="rtl" {...f.bind('centerNameAr')} /><TextField label={t('Address')} {...f.bind('address')} /><TextField label={t('Address in Arabic')} dir="rtl" {...f.bind('addressAr')} />
      <TextField label={t('TRN (tax number)')} {...f.bind('trn')} dir="ltr" inputMode="numeric" hint={t('Printed on every tax invoice. 15 digits.')} /><TextField label={t('Phone')} {...f.bind('phone')} dir="ltr" /><TextField label={t('Email')} {...f.bind('email')} dir="ltr" /><TextField label={t('Bank')} {...f.bind('bankName')} /><TextField label={t('Account name')} {...f.bind('bankAccountName')} /><TextField label={t('IBAN')} {...f.bind('bankIban')} dir="ltr" />
    </Form>
  );
}
function Rules() {
  const { t } = useI18n(); const s = useDb().settings; const f = useForm({ ...pick(s, 'installmentDays', 'licenseDays', 'employeeDocDays', 'shiftStart', 'shiftEnd', 'graceMinutes', 'weekend'), days: s.alertDays.join(', ') });
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return (
    <Form title={t('Alerts and hours')} onSave={() => { const { days, ...rest } = f.v; save({ ...rest, alertDays: days.split(/[,،\s]+/).filter(Boolean).map(Number) }); }}>
      <TextField wide label={t('Contract alerts, days before the end')} required {...f.bind('days')} dir="ltr" hint={t('Separate with commas, for example 60, 30, 14, 7. The largest number decides when a contract becomes Expiring soon.')} /><NumberField label={t('Payment due alert, days before')} whole {...f.bind('installmentDays')} /><NumberField label={t('Trade license alert, days before')} whole {...f.bind('licenseDays')} /><NumberField label={t('Employee document alert, days before')} whole {...f.bind('employeeDocDays')} /><NumberField label={t('Late after, minutes')} whole {...f.bind('graceMinutes')} />
      <TimeField label={t('Shift starts')} {...f.bind('shiftStart')} /><TimeField label={t('Shift ends')} {...f.bind('shiftEnd')} /><fieldset className="sm:col-span-2"><legend className="mb-1 text-sm font-semibold">{t('Weekly days off')}</legend><div className="flex flex-wrap gap-x-6">{DAYS.map((d, i) => <CheckField key={d} label={t(d)} checked={f.v.weekend.includes(i)} onChange={(on) => f.set({ ...f.v, weekend: on ? [...f.v.weekend, i] : f.v.weekend.filter((x) => x !== i) })} />)}</div></fieldset>
    </Form>
  );
}
function Numbers() {
  const { t } = useI18n(); const s = useDb().settings; const f = useForm(pick(s, 'vatRate', 'invoicePrefix', 'creditPrefix', 'ejariPrefix'));
  return (
    <Form title={t('Invoices and numbers')} onSave={() => run('settings', (d) => { const { ejariPrefix, ...rest } = f.v; setEjariPrefix(d, ejariPrefix); saveSettings(d, rest); })}>
      <NumberField label={t('VAT rate (%)')} {...f.bind('vatRate')} hint={t('Applies to new contracts and invoices only.')} /><TextField label={t('Ejari desk prefix')} {...f.bind('ejariPrefix')} dir="ltr" hint={<>{t('Desks will look like')} <Code>{f.v.ejariPrefix}001</Code></>} /><TextField label={t('Invoice number format')} {...f.bind('invoicePrefix')} dir="ltr" hint={<>{t('Next number')}: <Code>{formatNumber(f.v.invoicePrefix, s.invoiceNext, today())}</Code></>} /><TextField label={t('Credit note number format')} {...f.bind('creditPrefix')} dir="ltr" hint={<>{t('Next number')}: <Code>{formatNumber(f.v.creditPrefix, s.creditNext, today())}</Code></>} />
      <p className="text-sm text-ink-2 sm:col-span-2">{t('In a number format, {year} is the year and {number} is the running number.', { year: '{YYYY}', number: '{NNNN}' })}</p>
    </Form>
  );
}
function UsersTab() {
  const { t, name } = useI18n(); const db = useDb(); const me = useUser(); const [edit, setEdit] = useState<User | 'new' | null>(null);
  return (
    <Panel flush title={t('Users and roles')} actions={<Button variant="primary" small icon={Plus} onClick={() => setEdit('new')}>{t('Add user')}</Button>}>
      <Table label={t('Users and roles')} rows={db.users} rowKey={(u) => u.id} empty={null} cols={[{ key: 'n', head: t('Name'), cell: (u) => <span className="font-semibold whitespace-nowrap">{name(u)}</span> }, { key: 'e', head: t('Email'), cell: (u) => <bdi>{u.email}</bdi> }, { key: 'r', head: t('Role'), cell: (u) => <span className="block min-w-44">{t(ROLE_NAME[u.role])}<span className="block text-sm text-ink-2">{t(ROLE_ABOUT[u.role])}</span></span> }, { key: 's', head: t('Status'), cell: (u) => <Badge tone={u.active ? 'ok' : 'idle'}>{t(u.active ? 'Active' : 'Blocked')}</Badge> }, { key: 'a', head: t('Actions'), end: true, cell: (u) => <span className="inline-flex gap-1"><Button small icon={Pencil} onClick={() => setEdit(u)}>{t('Edit')}</Button><DeleteButton name={name(u)} body="This login is removed. The person can no longer sign in." perm="settings" onDelete={(d) => deleteUser(d, u.id, me.id)} /></span> }]} />
      <p className="border-t border-line px-4 py-3 text-sm text-ink-2">{t('Demo logins only protect this browser. Do not use real passwords in this test version.')}</p>{edit && <UserForm u={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </Panel>
  );
}
function UserForm({ u, onClose }: { u?: User; onClose: () => void }) {
  const { t, name } = useI18n(); const me = useUser(); const db = useDb(); const f = useForm({ name: u?.name ?? '', nameAr: u?.nameAr ?? '', email: u?.email ?? '', password: u?.password ?? '', role: u?.role ?? ('reception' as Role), employeeId: u?.employeeId ?? '', active: u?.active ?? true });
  return (
    <ModalForm title={u ? t('Edit user') : t('Add user')} submit={t('Save user')} onClose={onClose} onSubmit={() => { run('settings', (d) => saveUser(d, { ...f.v, email: f.v.email.trim(), employeeId: f.v.employeeId || null }, u?.id, me.id)); toast(t('User saved')); onClose(); }}>
      <TextField label={t('Name')} required {...f.bind('name')} errors={['Enter the user name.']} /><TextField label={t('Name in Arabic')} dir="rtl" {...f.bind('nameAr')} /><TextField label={t('Email')} required {...f.bind('email')} dir="ltr" errors={['Enter a valid email address.', 'Another user already uses this email.']} /><TextField label={t('Password')} required {...f.bind('password')} dir="ltr" hint={t('At least 6 characters')} errors={['The password needs at least 6 characters.']} />
      <SelectField label={t('Role')} value={f.v.role} onChange={(v) => f.set({ ...f.v, role: v as Role })} options={(Object.keys(ROLE_NAME) as Role[]).map((r) => [r, t(ROLE_NAME[r])])} hint={t(ROLE_ABOUT[f.v.role])} errors={['You cannot remove your own owner access.']} /><SelectField label={t('Employee record')} {...f.bind('employeeId')} options={[['', t('Not linked')], ...db.employees.map((e): [string, string] => [e.id, name(e)])]} errors={['Link this user to an employee record.']} /><CheckField label={t('Can sign in')} checked={f.v.active} onChange={(active) => f.set({ ...f.v, active })} />
    </ModalForm>
  );
}
function Data() {
  const { t, lang, setLang } = useI18n(); const db = useDb(); const [reset, setReset] = useState<'demo' | 'clear' | null>(null); const demo = db.settings.dataMode === 'demo'; const [file, setFile] = useState<{ name: string; text: string } | null>(null); const input = useRef<HTMLInputElement>(null);
  return (
    <div className="grid max-w-3xl gap-5">
      <Panel title={t('Language')}><div className="flex gap-2" data-lang-switch><Button aria-pressed={lang === 'en'} variant={lang === 'en' ? 'primary' : 'secondary'} onClick={() => setLang('en')}>English</Button><Button aria-pressed={lang === 'ar'} variant={lang === 'ar' ? 'primary' : 'secondary'} onClick={() => setLang('ar')}>العربية</Button></div></Panel>
      <Panel title={t('Share your test data')}><p className="mb-4 text-ink-2">{t('Everything you enter stays in this browser. To show a colleague what you did, export a file and let them import it. Importing replaces what is in their browser.')}</p><div className="flex flex-wrap gap-2"><Button icon={Download} onClick={() => { download(`arkan-erp-${today()}.json`, exportJson(), 'application/json'); toast(t('Export file saved to your downloads')); }}>{t('Export all data')}</Button><Button icon={Upload} onClick={() => input.current?.click()}>{t('Import a file')}</Button></div>
        <input ref={input} type="file" hidden data-testid="import" accept="application/json,.json" onChange={async (e) => { const x = e.target.files?.[0]; if (x) setFile({ name: x.name, text: await x.text() }); e.target.value = ''; }} /></Panel>
      <Panel title={t('Start again')}><p className="mb-4 text-ink-2">{t(demo ? 'This browser has demo data. Clear it to enter the center real data.' : 'This browser has the center own data. Demo data is invented data for training and testing.')}</p>
        <div className="flex flex-wrap gap-2"><Button variant="danger" icon={RotateCcw} onClick={() => setReset('clear')}>{t('Clear all data')}</Button><Button icon={RotateCcw} onClick={() => setReset('demo')}>{t('Load demo data')}</Button></div></Panel>
      {reset === 'clear' && <Confirm title={t('Clear all data?')} body={t('All units, clients, contracts, invoices, payments and staff in this browser are erased. Logins and the center profile stay. Export first if you want to keep a copy. This cannot be undone.')} submit={t('Clear all data')} onClose={() => setReset(null)} onConfirm={async () => { await clearAll(); toast(t('All data cleared. The system is empty.')); }} />}
      {reset === 'demo' && <Confirm title={t('Load demo data?')} body={t('Everything entered in this browser is erased and replaced with invented demo data. Export first if you want to keep it. This cannot be undone.')} submit={t('Load demo data')} onClose={() => setReset(null)} onConfirm={async () => { await resetDemo(); toast(t('Demo data loaded')); }} />}
      {file && <Confirm title={t('Import this file?')} body={<><bdi className="font-semibold">{file.name}</bdi><br />{t('Everything in this browser is replaced with the data in the file. This cannot be undone.')}</>} submit={t('Import and replace')} onClose={() => setFile(null)} onConfirm={async () => { await importJson(file.text); toast(t('Data imported')); }} />}
      {demo && <p className="text-sm text-ink-2">{t('Demo data loaded on {date}', { date: db.settings.seededOn.split('-').reverse().join('/') })}</p>}
    </div>
  );
}
