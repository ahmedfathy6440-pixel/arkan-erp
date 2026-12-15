import { useMemo } from 'react';
import { FileSpreadsheet, Plus } from 'lucide-react';
import { useAlerts, useCan } from '../App';
import { useI18n } from '../i18n';
import { useDb } from '../api/store';
import { activeUnits, kpis, occupancy, profitLoss, unitStatusMap } from '../api/engine';
import type { UnitType } from '../api/types';
import { dmy, lastMonths, today } from '../api/dates';
import { href } from '../router';
import { cx, Empty, LinkButton, Money, PageHead, Panel, Stat, StatStrip, TextLink } from '../ui/kit';
import { MonthBars } from '../ui/charts';
import { AlertRow } from './Alerts';

export const TYPE_LABEL: Record<UnitType, string> = { office: 'Offices', dedicated: 'Dedicated desks', flexi: 'Flexi desks', ejari: 'Ejari desks', meeting: 'Meeting rooms' };
const CELL = { free: 'bg-surface border border-line-strong', occupied: 'bg-ok-mark', expiring: 'bg-warn-mark', expired: 'bg-bad-mark' };

export function Dashboard() {
  const { t, num, count } = useI18n(); const db = useDb(); const can = useCan(); const alerts = useAlerts().filter((a) => !a.snoozedUntil);
  const k = useMemo(() => kpis(db), [db]); const map = useMemo(() => unitStatusMap(db), [db]); const months = lastMonths(12); const pl = useMemo(() => profitLoss(db, lastMonths(12)), [db]);
  return (
    <>
      <PageHead title={t('Dashboard')} sub={t('Today is {date}', { date: dmy(today()) })}>{can('contracts.create') && <LinkButton to="/contracts?new=1" variant="primary" icon={Plus}>{t('New contract')}</LinkButton>}</PageHead>
      {!db.units.length && !db.clients.length && can('settings') && (
        <section className="on-navy mb-5 flex flex-wrap items-center justify-between gap-5 rounded-panel border border-navy-line bg-navy p-5 text-mist md:p-7">
          <div className="max-w-xl"><h2 className="text-xl font-bold text-white">{t('Start with your own data')}</h2><p className="mt-1">{t('The system is empty. Upload your Excel list of clients and contracts, or add the desks by hand.')}</p></div>
          <div className="flex flex-wrap gap-2"><a href={href('/excel')} className="inline-flex min-h-12 items-center gap-2 rounded-ctl bg-cyan px-5 font-bold text-midnight transition-colors hover:bg-white"><FileSpreadsheet size={19} aria-hidden />{t('Import from Excel')}</a><a href={href('/units')} className="inline-flex min-h-12 items-center rounded-ctl border border-mist-dim px-5 font-semibold text-white transition-colors hover:border-cyan hover:text-cyan">{t('Add by hand')}</a></div>
        </section>
      )}
      <StatStrip cols="grid-cols-2 lg:grid-cols-5">
        <Stat label={t('Active contracts')} value={num(k.active)} to="/contracts" />
        <Stat label={t('Ending in the next 30 days')} value={num(k.expiring30)} tone={k.expiring30 ? 'warn' : undefined} to="/contracts?days=30" />
        <Stat label={t('Total overdue')} value={<Money n={k.overdue} />} note={count(k.overdueCount, 'payment', 'payments')} tone={k.overdue ? 'bad' : undefined} to="/contracts?overdue=1" />
        <Stat label={t('Collected this month')} value={<Money n={k.collected} />} to={can('reports') ? '/reports/collections' : undefined} />
        <div className="bg-surface max-lg:col-span-2"><Stat label={t('Staff present today')} value={<span dir="ltr">{k.present} / {k.staff}</span>} to={can('attendance') || can('hr') ? '/hr' : undefined} /></div>
      </StatStrip>
      <div className="grid items-start gap-5 xl:grid-cols-[1.65fr_1fr]">
        <Panel flush title={t('Needs attention')} actions={<TextLink to="/alerts" className="inline-flex min-h-11 items-center">{t('See all {n} alerts', { n: alerts.length })}</TextLink>}>
          {alerts.length ? <ul tabIndex={0} aria-label={t('Needs attention')} className="max-h-[920px] overflow-y-auto max-md:max-h-[560px]">{alerts.map((a) => <AlertRow key={a.key} a={a} />)}</ul> : <Empty title={t('Nothing needs attention')} body={t('Contracts, payments, cheques and licenses that need attention will appear here.')} />}
        </Panel>
        <div className="grid gap-5 md:max-xl:grid-cols-2">
          <Panel title={t('Occupancy by unit type')}>
            <div className="space-y-5">{(['ejari', 'office', 'dedicated', 'flexi'] as const).map((type) => { const o = occupancy(db, type); return (
              <a key={type} href={href(`/units?type=${type}`)} className="group -m-1.5 block rounded-ctl p-1.5 hover:bg-sunken">
                <span className="mb-1.5 flex justify-between gap-3"><span className="font-semibold group-hover:text-action">{t(TYPE_LABEL[type])}</span><span className="num text-ink-2" dir="ltr"><span className="font-bold text-ink">{o.pct}%</span>&ensp;{o.used}/{o.total}</span></span>
                <span className="flex flex-wrap gap-[3px]" aria-hidden>{activeUnits(db, type).slice(0, 400).map((u) => <span key={u.id} className={cx('size-3 rounded-[2px]', CELL[map.get(u.id)!.status])} />)}</span></a>); })}</div>
            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-sm text-ink-2">{([['occupied', 'Occupied'], ['expiring', 'Expiring soon'], ['expired', 'Expired'], ['free', 'Free']] as const).map(([s, l]) => <li key={s} className="flex items-center gap-1.5"><span className={cx('size-3 rounded-[2px]', CELL[s])} aria-hidden />{t(l)}</li>)}</ul>
          </Panel>
          {can('reports') && <Panel title={t('Revenue, last 12 months')} actions={<TextLink to="/reports/pl" className="inline-flex min-h-11 items-center">{t('Profit and loss')}</TextLink>}><MonthBars months={months} values={pl.income} label={t('Revenue by month, before VAT')} /></Panel>}
        </div>
      </div>
    </>
  );
}
