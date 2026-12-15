// Screenshots of the main screens. usage: node tests/shots.mjs [url]
import { chromium } from 'playwright-core'; import { mkdirSync } from 'node:fs';
const URL = process.argv[2] ?? 'http://localhost:4173/'; mkdirSync('tests/shots', { recursive: true });
const b = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
for (const [tag, w, h, lang] of [['en', 1440, 900, 'en'], ['ar', 1440, 900, 'ar'], ['mob', 390, 844, 'en'], ['mobar', 390, 844, 'ar']]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); await p.goto(URL); await p.evaluate((x) => localStorage.setItem('arkan-lang', x), lang); await p.reload(); await p.waitForTimeout(400);
  const enter = async (i) => { await p.locator('section ul button').nth(i).click(); await p.waitForTimeout(250); };
  await enter(0);
  await p.evaluate(() => { location.hash = '/settings/data'; }); await p.getByRole('button', { name: /Load demo data|تحميل بيانات تجريبية/ }).first().click(); await p.locator('dialog[open] button[type=submit]').click(); await p.waitForTimeout(5500);
  const ids = await p.evaluate(async () => { const r = indexedDB.open('arkan-erp'); await new Promise((s) => { r.onsuccess = s; }); const g = r.result.transaction('kv').objectStore('kv').get('db'); await new Promise((s) => { g.onsuccess = s; }); const d = g.result.value; const c = d.contracts.find((x) => x.plan === 'pdc'); const n = d.contracts.find((x) => x.previousContractId); return { c: c.id, n: n.id, cl: c.clientId, e: d.employees[3].id, i: d.invoices.at(-1).id, s: d.payslips[3].id }; });
  const list = { dash: '/', alerts: '/alerts', units: '/units?type=ejari', rooms: '/units?type=meeting', contracts: '/contracts', contract: `/contracts/${ids.c}`, newc: '/contracts?new=1&unit=', client: `/clients/${ids.cl}`, invoices: '/accounting/invoices', cheques: '/accounting/cheques', ledger: '/accounting/ledger', pl: '/reports/pl', vat: '/reports/vat', aging: '/reports/aging', hr: '/hr/today', emp: `/hr/employees/${ids.e}`, payroll: '/hr/payroll', settings: '/settings/center', data: '/settings/data', excel: '/excel', unitst: '/units?type=ejari&view=table', invoice: `/print/invoice/${ids.i}`, summary: `/print/contract/${ids.n}`, payslip: `/print/payslip/${ids.s}` };
  for (const [k, v] of Object.entries(list)) { await p.evaluate((x) => { location.hash = '/alerts'; location.hash = x; }, v); await p.waitForTimeout(250); await p.screenshot({ path: `tests/shots/${tag}-${k}.png` }); }
  await p.evaluate(() => localStorage.removeItem('arkan-session')); await p.goto(URL); await p.reload(); await p.waitForTimeout(300); await p.screenshot({ path: `tests/shots/${tag}-login.png` }); await enter(4); await p.screenshot({ path: `tests/shots/${tag}-portal.png` });
}
await b.close();
