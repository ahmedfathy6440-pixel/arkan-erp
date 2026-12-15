import { useMemo, useRef, useState } from 'react';
import { Check, CircleAlert, Download, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import { useI18n } from '../i18n';
import { getDb, rehearse, restore, run, useDb } from '../api/store';
import { applyImport, dataRows, exportSheets, FIELDS, isBlank, KIND_LABEL, KINDS, matchColumns, parseCsv, planSheet, templateSheets, toText, type Cell, type ImportResult, type Issue, type Kind, type OutSheet, type SheetPlan } from '../api/excel';
import type { DB } from '../api/types';
import { today } from '../api/dates';
import { Button, CheckField, cx, LinkButton, PageHead, Panel, STATUS, Table, toast } from '../ui/kit';
import { CATEGORY } from './Accounting';
import { TYPE_LABEL } from './Dashboard';
import { METHOD, PLAN } from './Money';

/** The Excel libraries load only when they are needed, so the first page stays fast. */
async function saveWorkbook(sheets: OutSheet[], file: string, rtl: boolean) {
  const write = (await import('write-excel-file/universal-single-thread')).default as unknown as (s: unknown[]) => { toBlob(): Promise<Blob> };
  const cell = (value: Cell) => (isBlank(value) ? null : value instanceof Date ? { value, type: Date, format: 'dd/mm/yyyy' } : typeof value === 'number' ? { value, type: Number } : { value: String(value), type: String });
  const blob = await write(sheets.map((s) => ({
    sheet: s.name, rightToLeft: rtl, stickyRowsCount: 1, columns: s.head.map((h, i) => ({ width: Math.min(44, Math.max(13, h.length + 3, ...s.rows.slice(0, 60).map((r) => (r[i] instanceof Date ? 12 : String(r[i] ?? '').length + 2)))) })),
    data: [s.head.map((value) => ({ value, type: String, fontWeight: 'bold', backgroundColor: '#071a33', textColor: '#ffffff' })), ...s.rows.map((r) => r.map(cell))],
  }))).toBlob();
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = file; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function readFile(file: File): Promise<{ sheet: string; data: Cell[][] }[]> {
  if (/\.csv$/i.test(file.name)) return [{ sheet: file.name.replace(/\.csv$/i, ''), data: parseCsv(await file.text()) }];
  const read = (await import('read-excel-file/universal-single-thread')).default as unknown as (b: Blob) => Promise<{ sheet: string; data: Cell[][] }[]>;
  return read(file);
}

export function ExcelPage() {
  const { t, lang } = useI18n(); const db = useDb(); const input = useRef<HTMLInputElement>(null); const ar = lang === 'ar';
  const [plans, setPlans] = useState<SheetPlan[] | null>(null); const [name, setName] = useState(''); const [problem, setProblem] = useState(''); const [busy, setBusy] = useState(false); const [vat, setVat] = useState(false);
  const [done, setDone] = useState<{ result: ImportResult; before: DB } | null>(null);
  const check = useMemo<ImportResult | null>(() => { if (!plans?.some((p) => p.kind)) return null; try { return rehearse((d) => applyImport(d, plans, { rentHasVat: vat })); } catch (e) { console.error(e); return null; } }, [plans, vat, db]);
  const total = (r: ImportResult) => KINDS.reduce((s, k) => s + r.added[k], 0);

  const open = async (file?: File) => {
    if (input.current) input.current.value = ''; if (!file) return; setProblem(''); setDone(null); setPlans(null); setName(file.name);
    if (/\.(xls|xlsm|xlsb|ods|numbers)$/i.test(file.name)) { setProblem('This file type cannot be read. Open it in Excel, choose Save as, pick Excel Workbook, then upload the new file.'); return; }
    setBusy(true);
    try {
      const sheets = (await readFile(file)).filter((s) => s.data.some((r) => r.some((c) => !isBlank(c)))); const next = sheets.map((s) => planSheet(s.sheet, s.data));
      if (!next.length) setProblem('The file is empty.'); else setPlans(next);
    } catch (e) { console.warn(e); setProblem('The file could not be opened. Check that it is an Excel file and that it has no password.'); }
    setBusy(false);
  };
  const doImport = () => { const before = getDb(); try { const result = run('settings', (d) => applyImport(d, plans!, { rentHasVat: vat })); setDone({ result, before }); setPlans(null); window.scrollTo(0, 0); toast(t('Data imported')); } catch (e) { console.error(e); toast(t('Something went wrong. Nothing was saved. Try again.'), true); } };
  const make = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); toast(t('The Excel file is in your downloads')); } catch (e) { console.error(e); toast(t('Something went wrong. Nothing was saved. Try again.'), true); } setBusy(false); };
  const set = (i: number, patch: Partial<SheetPlan>) => setPlans((ps) => ps!.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  const word = { type: TYPE_LABEL, plan: PLAN, method: METHOD, category: CATEGORY, status: (s: string) => STATUS[s]?.[1] ?? s };

  return (
    <>
      <PageHead title={t('Excel')} sub={t('Bring your lists in from Excel, or take everything out to Excel.')} />
      <div className="grid max-w-5xl gap-5">
        {done && <Done result={done.result} undo={() => { restore(done.before); setDone(null); toast(t('The import was undone')); }} />}
        <Panel title={t('Import from Excel')}>
          <p className="mb-4 max-w-2xl text-ink-2">{t('Upload your own file as it is, in Arabic or English. One sheet with clients, desks and contracts together is fine. You will see what was understood before anything is saved.')}</p>
          <div className="flex flex-wrap gap-2"><Button variant="primary" icon={Upload} disabled={busy} onClick={() => input.current?.click()}>{busy ? t('One moment') : t('Choose an Excel file')}</Button><Button icon={FileSpreadsheet} disabled={busy} onClick={() => make(() => saveWorkbook(templateSheets(t, ar), ar ? 'نموذج-أركان.xlsx' : 'arkan-template.xlsx', ar))}>{t('Download an empty template')}</Button></div>
          <input ref={input} type="file" hidden data-testid="excel" accept=".xlsx,.csv,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" onChange={(e) => void open(e.target.files?.[0])} />
          {name && <p className="mt-3 text-ink-2">{t('File')}: <bdi className="font-semibold text-ink">{name}</bdi></p>}
          {problem && <p role="alert" className="mt-3 flex gap-2 font-semibold text-bad"><CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />{t(problem)}</p>}
        </Panel>
        {plans && <>
          {plans.map((p, i) => <SheetCard key={`${p.sheet}${i}`} p={p} onChange={(patch) => set(i, patch)} />)}
          <Panel title={t('Check before saving')}>
            {plans.some((p) => p.kind === 'contracts') && <div className="mb-2 border-b border-line pb-2"><CheckField label={t('The rent in my file already includes VAT')} hint={t('Tick this if the amounts are what the client pays in total.')} checked={vat} onChange={setVat} /></div>}
            {!check ? <p className="font-semibold text-warn">{t('Choose what each sheet contains, above.')}</p> : <>
              <Counts r={check} /><Issues title="These rows have a problem and will not be added" list={check.errors} bad /><Issues title="Good to know" list={check.notes} />
              <div className="mt-5 flex flex-wrap items-center gap-3"><Button variant="primary" icon={Check} disabled={!total(check)} onClick={doImport}>{t('Add {n} records to the system', { n: total(check) })}</Button><Button onClick={() => { setPlans(null); setName(''); }}>{t('Cancel')}</Button></div>
              {!total(check) && <p className="mt-2 text-ink-2">{t(check.existing ? 'Everything in this file is already in the system.' : 'Nothing can be added yet. Check the columns above.')}</p>}
            </>}
          </Panel>
        </>}
        <Panel title={t('Export to Excel')}>
          <p className="mb-4 max-w-2xl text-ink-2">{t('One file with a sheet for each list: units, clients, contracts, payments, expenses, staff, invoices, cheques, attendance and leave. Someone else can upload it on this same page on their own device.')}</p>
          <Button icon={Download} disabled={busy} onClick={() => make(() => saveWorkbook(exportSheets(db, t, ar, word), `${ar ? 'أركان' : 'arkan'}-${today()}.xlsx`, ar))}>{t('Download everything as Excel')}</Button>
          <p className="mt-3 text-sm text-ink-2">{t('To move an exact copy with files, invoice numbers and history, use Export all data in Settings, Language and data.')}</p>
        </Panel>
      </div>
    </>
  );
}

function SheetCard({ p, onChange }: { p: SheetPlan; onChange: (x: Partial<SheetPlan>) => void }) {
  const { t, lang } = useI18n(); const header = p.rows[p.header] ?? []; const n = p.kind ? dataRows(p).length : 0; const missing = p.kind ? FIELDS[p.kind].filter((x) => x.required && !(p.map[x.key] >= 0)) : []; const first = p.rows[p.header + 1] ?? [];
  const used = p.kind ? FIELDS[p.kind].filter((x) => p.map[x.key] >= 0) : []; const label = (x: { label: string; ar: string }) => (lang === 'ar' ? x.ar : x.label);
  return (
    <Panel title={<bdi>{p.sheet}</bdi>} actions={<label className="flex items-center gap-2"><span className="text-sm text-ink-2">{t('This sheet contains')}</span><select className="ctl w-auto" value={p.kind} onChange={(e) => { const kind = e.target.value as Kind | ''; onChange({ kind, map: kind ? matchColumns(header, kind) : {} }); }}><option value="">{t('Ignore this sheet')}</option>{KINDS.map((k) => <option key={k} value={k}>{t(KIND_LABEL[k])}</option>)}</select></label>}>
      {!p.kind ? <p className="text-ink-2">{t('This sheet will not be imported. If it has useful data, choose what it contains.')}</p> : <>
        <p>{t('{n} rows, {m} columns understood', { n, m: used.length })}{used.length > 0 && <>: <span className="text-ink-2">{used.map(label).join(lang === 'ar' ? '، ' : ', ')}</span></>}</p>
        {missing.length > 0 && <p role="alert" className="mt-2 font-semibold text-bad">{t('Choose the column for')}: {missing.map(label).join(', ')}</p>}
        <details className="mt-3" open={missing.length > 0 || undefined}><summary className="inline-flex min-h-11 items-center font-semibold text-action">{t('Check or change the columns')}</summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{FIELDS[p.kind].map((x) => { const c = p.map[x.key] ?? -1; return (
            <label key={x.key} className="block min-w-0"><span className="mb-1 block text-sm font-semibold">{label(x)}{x.required && <span className="text-bad" aria-hidden> *</span>}</span>
              <select className={cx('ctl', c < 0 && 'text-ink-2')} value={c} onChange={(e) => onChange({ map: { ...p.map, [x.key]: Number(e.target.value) } })}><option value={-1}>{t('Not in the file')}</option>{header.map((h, i) => (isBlank(h) ? null : <option key={i} value={i}>{toText(h)}</option>))}</select>
              {c >= 0 && !isBlank(first[c]) && <span className="mt-0.5 block truncate text-[13px] text-ink-2">{t('For example')}: <bdi>{toText(first[c])}</bdi></span>}</label>); })}</div></details>
      </>}
    </Panel>
  );
}
function Counts({ r }: { r: ImportResult }) {
  const { t } = useI18n(); const list = KINDS.filter((k) => r.added[k]);
  return <div className="flex flex-wrap gap-x-8 gap-y-3 py-1">{list.map((k) => <div key={k}><span className="num block font-display text-2xl font-bold">{r.added[k]}</span><span className="text-sm text-ink-2">{t(KIND_LABEL[k])}</span></div>)}{r.existing > 0 && <div><span className="num block font-display text-2xl font-bold text-ink-2">{r.existing}</span><span className="text-sm text-ink-2">{t('Already in the system')}</span></div>}{r.errors.length > 0 && <div><span className="num block font-display text-2xl font-bold text-bad">{r.errors.length}</span><span className="text-sm text-ink-2">{t('Rows with a problem')}</span></div>}</div>;
}
function Issues({ title, list, bad }: { title: string; list: Issue[]; bad?: boolean }) {
  const { t } = useI18n(); if (!list.length) return null;
  return <details className="mt-4 rounded-ctl border border-line" open={bad}><summary className={cx('min-h-11 px-4 py-2.5 font-semibold', bad ? 'text-bad' : 'text-ink')}>{t(title)} ({list.length})</summary><Table page={10} label={t(title)} rows={list.map((x, i) => ({ ...x, i }))} rowKey={(x) => String(x.i)} empty={null} cols={[{ key: 'r', head: t('Row in Excel'), cell: (x) => <span className="num font-semibold">{x.row}</span> }, { key: 's', head: t('Sheet'), cell: (x) => <bdi className="whitespace-nowrap">{x.sheet}</bdi> }, { key: 'm', head: t('What is wrong'), cell: (x) => <span className="block min-w-56">{t(x.message, x.params)}</span> }]} /></details>;
}
function Done({ result, undo }: { result: ImportResult; undo: () => void }) {
  const { t } = useI18n();
  return <Panel title={<span className="inline-flex items-center gap-2 text-ok"><Check size={19} aria-hidden />{t('Your data is in the system')}</span>}><Counts r={result} /><Issues title="These rows were not added. Fix them in Excel and upload the file again: the rest will not be added twice." list={result.errors} bad /><div className="mt-5 flex flex-wrap gap-2"><LinkButton variant="primary" to="/">{t('Go to the dashboard')}</LinkButton><LinkButton to="/contracts">{t('Contracts')}</LinkButton><Button variant="danger" icon={RotateCcw} onClick={undo}>{t('Undo this import')}</Button></div></Panel>;
}
