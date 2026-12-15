import { useMemo, useState } from 'react';
import { Archive, ArchiveRestore, CalendarPlus, LayoutGrid, Pencil, Plus, Rows3, SlidersHorizontal } from 'lucide-react';
import { useCan } from '../App';
import { useI18n } from '../i18n';
import { run, useDb } from '../api/store';
import { addBooking, archiveUnit, deleteBooking, deleteUnit, saveUnit, setEjariPrefix, setEjariTotal } from '../api/ops';
import { activeUnits, byId, occupancy, unitStatusMap, type UnitStatus } from '../api/engine';
import type { Unit, UnitType } from '../api/types';
import { addDays, dmy, today } from '../api/dates';
import { href, useQuery } from '../router';
import { Button, CheckField, Code, Confirm, cx, DateField, DateText, Empty, FilterSelect, IconButton, LinkButton, ModalForm, Money, NumberField, PageHead, Panel, Picker, SearchBox, SelectField, Status, Table, Tabs, TextField, TextLink, TimeField, toast, useAct, useForm, type Column } from '../ui/kit';
import { TYPE_LABEL } from './Dashboard';
import { DeleteButton } from './Delete';

const TYPES: UnitType[] = ['ejari', 'office', 'dedicated', 'flexi', 'meeting'];
const TILE: Record<UnitStatus, string> = { free: 'bg-surface border-line-strong text-ink-2 hover:border-action', occupied: 'bg-ok-soft border-ok-mark/55 text-ok hover:border-ok', expiring: 'bg-warn-soft border-warn-mark/60 text-warn hover:border-warn', expired: 'bg-bad-soft border-bad-mark/65 text-bad hover:border-bad' };

export function UnitsPage() {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const [q, set] = useQuery(); const act = useAct();
  const type = (TYPES.includes(q.get('type') as UnitType) ? q.get('type') : 'ejari') as UnitType; const status = q.get('status') ?? ''; const text = (q.get('q') ?? '').toLowerCase(); const view = q.get('view') ?? (type === 'meeting' ? 'table' : 'grid');
  const [edit, setEdit] = useState<Unit | 'new' | null>(null); const [setup, setSetup] = useState(false); const [arch, setArch] = useState<Unit | null>(null); const [book, setBook] = useState<string | null>(null);
  const map = useMemo(() => unitStatusMap(db), [db]); const info = (u: Unit) => { const x = map.get(u.id)!; return { status: x.status, contract: x.contract, client: byId(db.clients, x.contract?.clientId) }; };
  const all = db.units.filter((u) => u.type === type && (status === 'archived' ? u.archived : !u.archived)).sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
  const rows = all.filter((u) => { const x = info(u); return (!status || status === 'archived' || x.status === status) && (!text || `${u.code} ${x.client?.name ?? ''} ${x.client?.nameAr ?? ''}`.toLowerCase().includes(text)); });
  const counts = (s: UnitStatus) => activeUnits(db, type).filter((u) => map.get(u.id)!.status === s).length; const o = occupancy(db, type);
  const cols: Column<Unit>[] = [
    { key: 'code', head: t('Unit'), sort: (u) => u.code, cell: (u) => <Code className="font-bold">{u.code}</Code> },
    ...(type === 'meeting' ? [] : [{ key: 'status', head: t('Status'), sort: (u: Unit) => info(u).status, cell: (u: Unit) => <Status s={u.archived ? 'archived' : info(u).status} /> },
      { key: 'client', head: t('Client'), sort: (u: Unit) => name(info(u).client), cell: (u: Unit) => { const x = info(u); return x.contract ? <TextLink to={`/contracts/${x.contract.id}`}>{name(x.client)}</TextLink> : '-'; } },
      { key: 'end', head: t('Contract ends'), sort: (u: Unit) => info(u).contract?.end ?? '', cell: (u: Unit) => <DateText d={info(u).contract?.end} /> }] as Column<Unit>[]),
    { key: 'floor', head: t('Floor'), sort: (u) => u.floor, cell: (u) => u.floor }, { key: 'size', head: t('Size (sq ft)'), sort: (u) => u.size, end: true, cell: (u) => <span className="num">{u.size}</span> }, { key: 'cap', head: t('Capacity'), sort: (u) => u.capacity, end: true, cell: (u) => <span className="num">{u.capacity}</span> },
    ...(type === 'meeting' ? [] : [{ key: 'pm', head: t('Monthly price'), sort: (u: Unit) => u.priceMonthly, end: true, cell: (u: Unit) => <Money n={u.priceMonthly} /> }, { key: 'py', head: t('Yearly price'), sort: (u: Unit) => u.priceYearly, end: true, cell: (u: Unit) => <Money n={u.priceYearly} /> }] as Column<Unit>[]),
    { key: 'act', head: t('Actions'), end: true, cell: (u) => <span className="inline-flex">{type === 'meeting' && can('contracts.create') && !u.archived && <Button small icon={CalendarPlus} onClick={() => setBook(u.id)}>{t('Book')}</Button>}{can('contracts.create') && type !== 'meeting' && !u.archived && info(u).status === 'free' && <LinkButton small variant="ghost" to={`/contracts?new=1&unit=${u.id}`}>{t('Rent out')}</LinkButton>}
      {can('units.edit') && <><IconButton label={t('Edit {name}', { name: u.code })} icon={Pencil} onClick={() => setEdit(u)} />{u.archived ? <IconButton label={t('Restore {name}', { name: u.code })} icon={ArchiveRestore} onClick={() => act(() => run('units.edit', (d) => archiveUnit(d, u.id, false)), 'Unit restored')} /> : <IconButton label={t('Archive {name}', { name: u.code })} icon={Archive} onClick={() => setArch(u)} />}</>}<DeleteButton name={u.code} body="The unit is removed. A unit used in contracts cannot be deleted: delete the contracts first, or archive it." perm="units.edit" onDelete={(d) => deleteUnit(d, u.id)} /></span> },
  ];
  return (
    <>
      <PageHead title={t('Units')} sub={type === 'meeting' ? undefined : t('{used} of {total} taken, {free} free', { used: o.used, total: o.total, free: o.total - o.used })}>
        {can('units.edit') && type === 'ejari' && <Button icon={SlidersHorizontal} onClick={() => setSetup(true)}>{t('Set total Ejari desks')}</Button>}
        {type === 'meeting' && can('contracts.create') && <Button icon={CalendarPlus} onClick={() => setBook('')}>{t('New booking')}</Button>}
        {can('units.edit') && <Button variant="primary" icon={Plus} onClick={() => setEdit('new')}>{t('Add unit')}</Button>}
      </PageHead>
      <Tabs label={t('Unit type')} value={type} onChange={(x) => set({ type: x, status: '', q: '', view: '' })} items={TYPES.map((x) => ({ id: x, label: t(TYPE_LABEL[x]), n: activeUnits(db, x).length }))} />
      <Panel flush>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <SearchBox value={q.get('q') ?? ''} onChange={(v) => set({ q: v })} placeholder={t('Search by unit or client')} />
          {type !== 'meeting' && <FilterSelect label={t('Status')} value={status} onChange={(v) => set({ status: v, view: v === 'archived' ? 'table' : view })} options={[['', t('All statuses')], ...(['free', 'occupied', 'expiring', 'expired'] as const).map((s): [string, string] => [s, `${t({ free: 'Free', occupied: 'Occupied', expiring: 'Expiring soon', expired: 'Expired' }[s])} (${counts(s)})`]), ['archived', t('Archived')]]} />}
          {type !== 'meeting' && <div className="ms-auto flex rounded-ctl border border-line-strong p-0.5" role="group" aria-label={t('View')}>{([['grid', LayoutGrid, 'Board'], ['table', Rows3, 'Table']] as const).map(([v, I, l]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => set({ view: v })} className={cx('inline-flex min-h-9 items-center gap-2 rounded-[4px] px-3 text-sm font-semibold max-md:min-h-11', view === v ? 'bg-action text-on-action' : 'text-ink-2 hover:text-ink')}><I size={16} aria-hidden />{t(l)}</button>)}</div>}
        </div>
        {view === 'grid' && type !== 'meeting' && rows.length > 0 ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(118px,1fr))] gap-2 p-3 max-sm:grid-cols-3" data-testid="board">{rows.map((u) => {
            const x = info(u); const label = x.contract ? `${u.code}, ${name(x.client)}, ${t('ends {date}', { date: dmy(x.contract.end) })}` : `${u.code}, ${t('Free')}`;
            const body = <><Code className="block text-[15px] font-bold rtl:text-right">{u.code}</Code><span className="block truncate text-[12.5px]">{x.client ? <bdi>{name(x.client)}</bdi> : t('Free')}</span></>; const c = cx('block min-h-14 min-w-0 rounded-ctl border px-2.5 py-1.5 transition-colors', TILE[x.status]);
            return <li key={u.id} className="min-w-0">{x.contract ? <a title={label} aria-label={`${label}, ${t({ free: 'Free', occupied: 'Occupied', expiring: 'Expiring soon', expired: 'Expired' }[x.status])}`} href={href(`/contracts/${x.contract.id}`)} className={c}>{body}</a> : can('contracts.create') ? <a title={label} href={href(`/contracts?new=1&unit=${u.id}`)} className={c}>{body}</a> : <span title={label} className={c}>{body}</span>}</li>;
          })}</ul>
        ) : <Table label={t('Units')} rows={rows} cols={cols} rowKey={(u) => u.id} empty={<Empty title={t('No units to show')} body={t(status || text ? 'Change the search or the status filter to see more units.' : 'Add your first unit to start renting it out.')} action={can('units.edit') && !status && !text ? <Button variant="primary" icon={Plus} onClick={() => setEdit('new')}>{t('Add unit')}</Button> : undefined} />} />}
      </Panel>
      {type === 'meeting' && <Bookings />}
      {edit && <UnitForm unit={edit === 'new' ? undefined : edit} type={type} onClose={() => setEdit(null)} />}
      {setup && <EjariSetup onClose={() => setSetup(false)} />}
      {book !== null && <BookingForm unitId={book} onClose={() => setBook(null)} />}
      {arch && <Confirm danger={false} title={t('Archive {name}', { name: arch.code })} body={t('The unit leaves all lists and occupancy figures. You can restore it later from the Archived filter.')} submit={t('Archive')} onClose={() => setArch(null)} onConfirm={() => { run('units.edit', (d) => archiveUnit(d, arch.id, true)); toast(t('Unit archived')); }} />}
    </>
  );
}

function UnitForm({ unit, type, onClose }: { unit?: Unit; type: UnitType; onClose: () => void }) {
  const { t } = useI18n(); const f = useForm(() => unit ? { code: unit.code, type: unit.type, floor: unit.floor, size: unit.size, capacity: unit.capacity, priceMonthly: unit.priceMonthly, priceYearly: unit.priceYearly, notes: unit.notes } : { code: '', type, floor: '1', size: 100, capacity: 1, priceMonthly: 0, priceYearly: 0, notes: '' });
  const n = (x: number) => (Number.isFinite(x) ? x : 0);
  return (
    <ModalForm title={unit ? t('Edit {name}', { name: unit.code }) : t('Add unit')} submit={t('Save unit')} onClose={onClose} onSubmit={() => { run('units.edit', (d) => saveUnit(d, { ...f.v, size: n(f.v.size), capacity: n(f.v.capacity), priceMonthly: n(f.v.priceMonthly), priceYearly: n(f.v.priceYearly) }, unit?.id)); toast(t('Unit saved')); onClose(); }}>
      <TextField label={t('Unit code')} required {...f.bind('code')} dir="ltr" errors={['Enter a unit code.', 'Another unit already uses the code {code}.']} />
      <SelectField label={t('Type')} value={f.v.type} onChange={(v) => f.set({ ...f.v, type: v as UnitType })} options={TYPES.map((x) => [x, t(TYPE_LABEL[x])])} errors={['This unit has contracts, so its type cannot change.']} />
      <TextField label={t('Floor')} {...f.bind('floor')} /><NumberField label={t('Size (sq ft)')} {...f.bind('size')} /><NumberField label={t('Capacity (people)')} whole {...f.bind('capacity')} errors={['Capacity must be at least 1.']} /><span className="max-sm:hidden" />
      <NumberField label={t('Monthly price (AED)')} {...f.bind('priceMonthly')} hint={t('Before VAT')} /><NumberField label={t('Yearly price (AED)')} {...f.bind('priceYearly')} hint={t('Before VAT')} /><TextField wide area label={t('Notes')} {...f.bind('notes')} />
    </ModalForm>
  );
}
function EjariSetup({ onClose }: { onClose: () => void }) {
  const { t } = useI18n(); const db = useDb(); const o = occupancy(db, 'ejari'); const f = useForm({ total: o.total, prefix: db.settings.ejariPrefix }); const diff = Number.isFinite(f.v.total) ? f.v.total - o.total : 0;
  return (
    <ModalForm title={t('Set total Ejari desks')} submit={t('Apply')} onClose={onClose} onSubmit={() => {
      const r = run('units.edit', (d) => { setEjariPrefix(d, f.v.prefix); return setEjariTotal(d, f.v.total); });
      toast(r.added ? t('{n} free desks added', { n: r.added }) : r.removed ? t('{n} free desks removed', { n: r.removed }) : t('Saved')); onClose();
    }}>
      <NumberField label={t('Total Ejari desks')} whole required {...f.bind('total')} errors={['Enter a whole number between 0 and 2000.']} hint={diff > 0 ? t('{n} new free desks will be added.', { n: diff }) : diff < 0 ? t('{n} free desks will be removed, starting from the highest number.', { n: -diff }) : t('Now: {total} desks, {used} taken.', { total: o.total, used: o.used })} />
      <TextField label={t('Desk number prefix')} required {...f.bind('prefix')} dir="ltr" errors={['Enter a prefix of 1 to 8 characters that does not end in a number, for example EJ-.', 'Other units already use this prefix.']} hint={<>{t('Desks will look like')} <Code className="font-semibold">{f.v.prefix}001</Code></>} />
      <p className="text-ink-2 sm:col-span-2">{t('Occupied desks are never removed.')}</p>
    </ModalForm>
  );
}

function Bookings() {
  const { t, name } = useI18n(); const db = useDb(); const can = useCan(); const [past, setPast] = useState(false); const d0 = today();
  const rows = db.bookings.filter((b) => (past ? b.date < d0 : b.date >= d0)).sort((a, b) => (past ? -1 : 1) * `${a.date}${a.from}`.localeCompare(`${b.date}${b.from}`));
  return (
    <Panel flush className="mt-5" title={t('Meeting room bookings')} actions={<FilterSelect label={t('Period')} value={past ? 'past' : ''} onChange={(v) => setPast(v === 'past')} options={[['', t('Today and later')], ['past', t('Past')]]} />}>
      <Table label={t('Meeting room bookings')} rows={rows} rowKey={(b) => b.id} empty={<Empty title={t('No bookings')} body={t('Press New booking to reserve a room for a client.')} />} cols={[
        { key: 'date', head: t('Date'), cell: (b) => <DateText d={b.date} /> }, { key: 'time', head: t('Time'), cell: (b) => <Code>{b.from} - {b.to}</Code> }, { key: 'room', head: t('Room'), cell: (b) => <Code>{byId(db.units, b.unitId)?.code}</Code> }, { key: 'client', head: t('Client'), cell: (b) => <TextLink to={`/clients/${b.clientId}`}>{name(byId(db.clients, b.clientId))}</TextLink> }, { key: 'amount', head: t('Amount before VAT'), end: true, cell: (b) => <Money n={b.amount} /> },
        { key: 'act', head: t('Actions'), end: true, cell: (b) => <span className="inline-flex items-center gap-1">{b.cancelled && <Status s="cancelled" />}{b.invoiceId && can('accounting') && <LinkButton small variant="ghost" to={`/print/invoice/${b.invoiceId}`}>{t('Invoice')}</LinkButton>}<DeleteButton name={`${byId(db.units, b.unitId)?.code} ${b.date.split('-').reverse().join('/')}`} body="The booking and its unpaid invoice are removed. If the invoice is paid, delete the payment first." perm="contracts.create" onDelete={(d) => deleteBooking(d, b.id)} /></span> },
      ]} />
    </Panel>
  );
}
function BookingForm({ unitId, onClose }: { unitId: string; onClose: () => void }) {
  const { t, name } = useI18n(); const db = useDb(); const rooms = activeUnits(db, 'meeting'); const f = useForm({ unitId: unitId || rooms[0]?.id || '', client: [] as string[], date: addDays(today(), 1), from: '10:00', to: '12:00', amount: 300, invoice: true });
  return (
    <ModalForm title={t('New booking')} submit={t('Save booking')} onClose={onClose} onSubmit={() => { run('contracts.create', (d) => addBooking(d, { unitId: f.v.unitId, clientId: f.v.client[0] ?? '', date: f.v.date, from: f.v.from, to: f.v.to, amount: Number.isFinite(f.v.amount) ? f.v.amount : 0, invoice: f.v.invoice })); toast(t('Booking saved')); onClose(); }}>
      <SelectField label={t('Room')} {...f.bind('unitId')} options={rooms.map((r) => [r.id, r.code])} errors={['Choose a room.', 'The room is already booked from {from} to {to}.']} /><DateField label={t('Date')} required {...f.bind('date')} errors={['Enter a valid date.']} />
      <TimeField label={t('From')} {...f.bind('from')} errors={['The end time must be after the start time.']} /><TimeField label={t('To')} {...f.bind('to')} />
      <Picker wide label={t('Client')} required placeholder={t('Search clients')} value={f.v.client} onChange={(client) => f.set({ ...f.v, client })} options={db.clients.map((c) => ({ id: c.id, label: name(c) }))} errors={['Choose a client.']} />
      <NumberField label={t('Amount before VAT (AED)')} {...f.bind('amount')} /><div className="sm:pt-5"><CheckField label={t('Issue a tax invoice now')} checked={f.v.invoice} onChange={(invoice) => f.set({ ...f.v, invoice })} /></div>
    </ModalForm>
  );
}
