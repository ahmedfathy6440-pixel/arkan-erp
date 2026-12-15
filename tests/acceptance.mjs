// Runs the 14 acceptance tests of the brief in a real browser.
// usage: npm run build && npm run preview   (in one terminal)   then   npm run e2e [url]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const URL = process.argv[2] ?? 'http://localhost:4173/';
mkdirSync('tests/shots', { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const problems = []; const results = [];
const watch = (p) => { p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${p.url().split('#')[1] ?? ''} ${m.text().slice(0, 240)}`)); p.on('pageerror', (e) => problems.push(`${p.url()} ${e.message}`)); return p; };
const newCtx = (o = {}) => browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, ...o });
const ok = (c, m) => { if (!c) throw new Error(m); };
const test = async (n, name, fn) => { try { const note = await fn(); results.push([n, true, name, note ?? '']); } catch (e) { results.push([n, false, name, e.message.split('\n')[0]]); await page.screenshot({ path: `tests/shots/fail-${n}.png` }).catch(() => {}); } };

let ctx = await newCtx(); let page = watch(await ctx.newPage()); page.setDefaultTimeout(7000);
const go = async (h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(120); };
const login = async (email) => { await page.goto(URL); await page.evaluate(() => localStorage.removeItem('arkan-session')); await page.reload(); await page.getByRole('button', { name: email }).click(); await page.locator('main h1').first().waitFor(); };
const bell = async () => Number(await page.getByTestId('bell').textContent());
const num = (s) => Number(s.replace(/[^\d.-]/g, ''));
const dialog = () => page.locator('dialog[open]').last();
const closeDialog = () => dialog().getByRole('button', { name: 'Close' }).click();
const read = (fn, arg) => page.evaluate(async ([f, a]) => { const r = indexedDB.open('arkan-erp'); const db = await new Promise((s) => { r.onsuccess = () => s(r.result); }); const g = db.transaction('kv').objectStore('kv').get('db'); const v = await new Promise((s) => { g.onsuccess = () => s(g.result.value); }); db.close(); return new Function('d', 'a', `return (${f})(d, a)`)(v, a); }, [fn.toString(), arg]);
const dmyIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };

await test(1, 'Fresh browser starts empty, every screen works, real data can be entered', async () => {
  await page.goto(URL); for (const e of ['owner@demo', 'manager@demo', 'accounts@demo', 'reception@demo', 'staff@demo']) await page.getByRole('button', { name: e }).waitFor();
  await login('owner@demo'); const c = await read((d) => [d.clients.length, d.units.length, d.contracts.length, d.employees.length, d.ledger.length, d.settings.dataMode]); ok(c.slice(0, 5).every((x) => x === 0) && c[5] === 'live', `not empty: ${c}`);
  const empty = ['/', '/alerts', '/units?type=ejari', '/units?type=office', '/units?type=meeting', '/contracts', '/clients', '/accounting/invoices', '/accounting/payments', '/accounting/cheques', '/accounting/expenses', '/accounting/ledger', '/accounting/accounts', '/reports/pl', '/reports/aging', '/reports/collections', '/reports/vat', '/reports/cash', '/hr/today', '/hr/month', '/hr/leave', '/hr/employees', '/hr/payroll', '/settings/center', '/settings/rules', '/settings/numbers', '/settings/users', '/settings/data', '/print/report-pl'];
  for (const s of empty) { await go(s); await page.waitForTimeout(90); ok((await page.getByText('This screen could not be shown').count()) === 0, `${s} crashed`); }
  // The owner can set up the center from nothing: desks, a client, a contract, then it shows on the dashboard.
  await go('/units?type=ejari'); await page.getByRole('button', { name: 'Set total Ejari desks' }).click(); await dialog().getByLabel('Total Ejari desks').fill('20'); await dialog().getByRole('button', { name: 'Apply' }).click(); await page.waitForTimeout(200); ok((await page.getByTestId('board').locator('li').count()) === 20, 'desks');
  await go('/settings/numbers'); await page.getByRole('button', { name: 'Save settings' }).click(); await page.getByText('Settings saved').waitFor();
  await go('/clients'); await page.getByRole('button', { name: 'Add client' }).first().click(); await dialog().getByLabel('Company name', { exact: false }).first().fill('First Real Client LLC'); await dialog().getByLabel('Contact person', { exact: false }).first().fill('Real Person'); await dialog().getByLabel('Phone').fill('0501112233'); await dialog().getByRole('button', { name: 'Save client' }).click();
  await page.getByRole('link', { name: 'New contract' }).click(); await dialog().getByRole('combobox', { name: 'Units' }).click(); await dialog().locator('li[role=option]').first().click(); await dialog().getByLabel('Rent for the whole period (AED)').fill('4000'); await dialog().getByRole('button', { name: 'Create contract' }).click(); await page.getByRole('heading', { name: 'Payment schedule' }).waitFor();
  const inv = await read((d) => d.invoices.length); ok(inv === 1, 'no invoice'); await page.getByRole('link', { name: 'Print tax invoice' }).click(); await page.getByRole('heading', { name: 'Tax invoice' }).waitFor(); ok(!(await page.locator('article').innerText()).includes('Bank details'), 'empty bank block');
  // Undo mistakes: pay, cancel the payment, delete the contract, delete the client.
  await page.goBack(); await page.getByRole('heading', { name: 'Payment schedule' }).waitFor(); await page.getByRole('button', { name: 'Record payment' }).first().click(); await dialog().getByLabel('Amount (AED)').fill('1000'); await dialog().getByRole('button', { name: 'Save payment' }).click();
  await page.getByRole('button', { name: 'Cancel payment' }).click(); await dialog().getByLabel('Reason').fill('Entered by mistake'); await dialog().getByRole('button', { name: 'Cancel payment' }).click(); await page.getByText('Cancelled or bounced').first().waitFor();
  await page.getByRole('button', { name: 'Delete contract' }).click(); await dialog().getByRole('button', { name: 'Delete contract' }).click(); await page.getByRole('heading', { name: 'Contracts' }).waitFor();
  await go('/clients'); await page.getByRole('link', { name: 'First Real Client LLC' }).click(); await page.getByRole('button', { name: 'Delete' }).click(); await dialog().getByRole('button', { name: 'Delete' }).click(); await page.getByRole('heading', { name: 'Clients' }).waitFor();
  const left = await read((d) => [d.clients.length, d.contracts.length, d.invoices.length, d.payments.length, d.units.filter((u) => !u.archived).length]); ok(left.join() === '0,0,0,0,20', `left ${left}`);
  // A browser that still has the old demo data is cleared once.
  await page.evaluate(async () => { const r = indexedDB.open('arkan-erp'); await new Promise((s) => { r.onsuccess = s; }); const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); const g = st.get('db'); await new Promise((s) => { g.onsuccess = s; }); const v = g.result.value; delete v.settings.dataMode; st.put({ key: 'db', value: v }); await new Promise((s) => { tx.oncomplete = s; }); r.result.close(); });
  await page.reload(); await page.getByRole('button', { name: 'owner@demo' }).waitFor(); ok((await read((d) => d.clients.length)) === 0, 'old data kept');
  // The 13 tests below need the demo data, loaded the way a trainer would.
  await login('owner@demo'); await go('/settings/data'); await page.getByRole('button', { name: 'Load demo data' }).first().click(); await dialog().getByRole('button', { name: 'Load demo data' }).click(); await page.getByText('Demo data loaded', { exact: true }).waitFor(); await page.waitForTimeout(300);
  ok((await bell()) > 5, 'bell is empty'); return `empty, ${empty.length} screens fine, contract and payment entered then undone, old demo cleared`;
});

await test(2, 'Ejari desks 120 to 150, then 50 is refused', async () => {
  await go('/units?type=ejari'); const tiles = () => page.getByTestId('board').locator('li').count(); ok((await tiles()) === 120, 'not 120');
  const set = async (n) => { await page.getByRole('button', { name: 'Set total Ejari desks' }).click(); await dialog().getByLabel('Total Ejari desks').fill(String(n)); await dialog().getByRole('button', { name: 'Apply' }).click(); };
  await set(150); await page.waitForTimeout(250); ok((await tiles()) === 150, 'not 150'); await set(50); const msg = await dialog().getByRole('alert').textContent(); ok(/85 desks are held/.test(msg), msg); await closeDialog(); ok((await tiles()) === 150, 'desks were removed'); return msg.slice(0, 60);
});

let before;
await test(3, 'New client and Ejari contract ending in 10 days raises an alert', async () => {
  before = await bell(); await go('/clients'); await page.getByRole('button', { name: 'Add client' }).click();
  await dialog().getByLabel('Company name', { exact: false }).first().fill('Acceptance Test Trading'); await dialog().getByLabel('Contact person', { exact: false }).first().fill('Test Person'); await dialog().getByLabel('Phone').fill('0501234567'); await dialog().getByRole('button', { name: 'Save client' }).click();
  await page.getByRole('heading', { name: 'Acceptance Test Trading' }).waitFor(); await page.getByRole('link', { name: 'New contract' }).click(); await dialog().getByRole('combobox', { name: 'Units' }).click(); await dialog().locator('li[role=option]').first().click(); await dialog().getByLabel('End date').fill(dmyIn(10)); await dialog().getByRole('button', { name: 'Create contract' }).click();
  await page.getByText('10 days left').waitFor(); const now = await bell(); ok(now > before, `bell ${before} then ${now}`); await go('/'); await page.locator('[data-alert^="contract_expiring"]', { hasText: 'Acceptance Test Trading' }).first().waitFor(); return `bell ${before} to ${now}`;
});

await test(4, 'Send WhatsApp opens the right number with a message', async () => {
  await go('/alerts?q=Acceptance'); const row = page.locator('[data-alert^="contract_expiring"]').first(); await row.getByRole('button', { name: 'Send WhatsApp' }).click(); const link = await dialog().getByRole('link', { name: 'Open WhatsApp' }).getAttribute('href');
  ok(link.startsWith('https://wa.me/971501234567?text='), link); const text = decodeURIComponent(link.split('text=')[1]); ok(/Test Person/.test(text) && /renewal/.test(text), text); ok((await dialog().getByRole('link', { name: 'Open WhatsApp' }).getAttribute('target')) === '_blank', 'not a new tab'); await closeDialog();
  await row.getByRole('button', { name: 'Mark as contacted' }).click(); await dialog().getByLabel('Note').fill('Will renew'); await dialog().getByRole('button', { name: 'Save' }).click(); await row.getByText('Will renew').waitFor(); ok(await row.isVisible(), 'alert vanished after contact'); return text.slice(0, 70).replace(/\n+/g, ' ');
});

await test(5, 'Renewal closes the alert and links both contracts', async () => {
  await page.locator('[data-alert^="contract_expiring"]').first().getByRole('link', { name: 'Open', exact: true }).click(); await page.getByText('10 days left').waitFor(); const old = await page.locator('main h1 bdi').first().textContent(); await page.getByRole('button', { name: 'Renew', exact: true }).click(); await dialog().getByLabel('Duration').selectOption('12'); await dialog().getByRole('button', { name: 'Renew contract' }).click();
  await page.waitForFunction((o) => document.querySelector('main h1 bdi')?.textContent !== o, old); await page.getByRole('link', { name: old }).first().waitFor(); await go('/alerts?q=Acceptance'); await page.waitForTimeout(150); ok((await page.locator('[data-alert^="contract_"]').count()) === 0, 'alert still there'); return `${old} renewed`;
});

await test(6, 'Part payment updates contract, client, dashboard and aging', async () => {
  await go('/reports/aging'); const aging = num(await page.getByTestId('aging-total').textContent()); const dash = async () => { await go('/'); return num(await page.locator('a', { hasText: 'Total overdue' }).locator('bdi').first().textContent()); }; const d0 = await dash(); ok(Math.abs(d0 - aging) < 0.01, `dashboard ${d0} aging ${aging}`);
  await go('/contracts?overdue=1'); await page.locator('tbody tr').first().getByRole('link').first().click(); await page.getByRole('heading', { name: 'Payment schedule' }).waitFor(); const row = page.locator('tr', { hasText: 'days late' }).first(); const stat = () => page.locator('main div', { hasText: /^Overdue/ }).locator('bdi').first().textContent().then(num); const c0 = await stat();
  await row.getByRole('button', { name: 'Pay' }).click(); await dialog().getByLabel('Amount (AED)').fill('500'); await dialog().getByRole('button', { name: 'Save payment' }).click(); await page.waitForTimeout(250); ok(Math.abs((await stat()) - (c0 - 500)) < 0.01, 'contract');
  await page.locator('main header a[href*="/clients/"]').click(); await page.getByRole('heading', { name: 'Company details' }).waitFor(); ok(Math.abs((await stat()) - (c0 - 500)) < 0.01, 'client'); ok(Math.abs((await dash()) - (d0 - 500)) < 0.01, 'dashboard'); await go('/reports/aging'); ok(Math.abs(num(await page.getByTestId('aging-total').textContent()) - (aging - 500)) < 0.01, 'aging'); return `${d0} to ${d0 - 500}`;
});

await test(7, 'Bounced cheque returns the balance and raises an alert', async () => {
  await go('/accounting/cheques?status=cleared'); const row = page.locator('tbody tr').first(); const link = await row.getByRole('link').first().getAttribute('href'); const amount = num(await row.locator('td').nth(5).textContent()); await go(link.slice(1)); await page.getByRole('heading', { name: 'Cheques' }).waitFor();
  const bal = () => page.locator('main div', { hasText: /^Open balance/ }).locator('bdi').first().textContent().then(num); const b0 = await bal(); const n0 = await page.locator('main').evaluate(() => 0); void n0; const bell0 = await bell(); await page.locator('tr', { hasText: 'Cleared' }).first().getByRole('button', { name: 'Mark bounced' }).click(); await dialog().getByRole('button', { name: 'Mark bounced' }).click(); await page.waitForTimeout(250);
  ok(Math.abs((await bal()) - (b0 + amount)) < 0.01, `balance ${b0} then ${await bal()}`); ok((await bell()) === bell0 + 1, 'no alert'); return `balance up by ${amount}`;
});

await test(8, 'Tax invoice shows TRN, VAT 5% and correct totals', async () => {
  await go('/accounting/invoices'); await page.locator('tbody tr').first().getByRole('link').first().click(); await page.getByRole('heading', { name: 'Tax invoice' }).waitFor(); const t = await page.locator('article').innerText(); ok(/100000000000003/.test(t), 'TRN'); ok(/VAT 5%/.test(t), 'VAT'); const n = await read((d, no) => { const i = d.invoices.find((x) => x.number === no); return [i.net, i.vat, i.total]; }, (t.match(/INV-\d+-\d+/) ?? [])[0]);
  const vat = num(await page.getByTestId('vat').textContent()), total = num(await page.getByTestId('total').textContent()); ok(Math.abs(vat - n[0] * 0.05) < 0.01 && Math.abs(total - n[0] - vat) < 0.01, `${n}`); const pdf = await page.pdf({ format: 'A4' }); ok(pdf.length > 5000, 'pdf'); return `${n[0]} + ${n[1]} = ${n[2]}`;
});

await test(9, 'Staff checks in and out, manager sees it', async () => {
  await login('staff@demo'); await page.getByRole('button', { name: 'Check in' }).click(); await page.getByRole('button', { name: 'Check out' }).waitFor(); await page.getByRole('button', { name: 'Check out' }).click(); await page.getByText('Your day is complete').waitFor(); ok((await page.getByRole('link', { name: 'Accounting' }).count()) === 0, 'menu leak'); await go('/accounting'); ok((await page.getByRole('heading', { name: 'Accounting' }).count()) === 0, 'route leak');
  await login('manager@demo'); await go('/hr/today'); const r = await page.locator('tr', { hasText: 'Joseph Mathew' }).innerText(); ok((r.match(/\d\d:\d\d/g) ?? []).length === 2, r); return r.replace(/\s+/g, ' ').slice(0, 70);
});

await test(10, 'Payroll creates payslips, expense and P&L entry', async () => {
  await login('accounts@demo'); const m = new Date().toISOString().slice(0, 7); const sal = (d, mo) => d.ledger.filter((e) => e.date.startsWith(mo)).flatMap((e) => e.lines).filter((l) => l.account === '5030').reduce((s, l) => s + l.debit - l.credit, 0); const s0 = await read(sal, m); await go('/hr/payroll'); await page.getByRole('button', { name: 'Run payroll' }).click(); await dialog().getByRole('button', { name: 'Run payroll' }).click(); await page.getByRole('link', { name: 'Payslip', exact: true }).first().waitFor();
  ok((await page.getByRole('link', { name: 'Payslip', exact: true }).count()) === 8, 'payslips'); await page.waitForTimeout(250); const s1 = await read(sal, m); ok(s1 > s0, 'ledger'); await go('/reports/pl'); ok((await page.locator('tr', { hasText: 'Salaries' }).innerText()).includes(Math.round(s1).toLocaleString('en-US').slice(0, 4)), 'P&L'); await go('/accounting/expenses'); await page.getByText('Staff salaries').first().waitFor(); return `salaries ${s0} to ${s1.toFixed(2)}`;
});

const SCREENS = ['/', '/alerts', '/alerts?tab=snoozed', '/units?type=ejari', '/units?type=office&view=table', '/units?type=meeting', '/contracts', '/contracts?new=1', '/clients', '/accounting/invoices', '/accounting/payments', '/accounting/cheques', '/accounting/expenses', '/accounting/ledger', '/accounting/accounts', '/reports/pl', '/reports/aging', '/reports/collections', '/reports/vat', '/reports/cash', '/hr/today', '/hr/month', '/hr/leave', '/hr/employees', '/hr/payroll', '/settings/center', '/settings/rules', '/settings/numbers', '/settings/users', '/settings/data'];
const detail = () => read((d) => { const c = d.contracts.find((x) => x.plan === 'pdc'); return [`/contracts/${c.id}`, `/clients/${c.clientId}`, `/hr/employees/${d.employees[3].id}`, `/print/invoice/${d.invoices.at(-1).id}`, `/print/receipt/${d.payments.at(-1).id}`, `/print/contract/${c.id}`, `/print/payslip/${d.payslips[0].id}`, '/print/report-pl', '/print/report-vat']; });

await test(11, 'Arabic: full RTL and no English left on any screen', async () => {
  await login('owner@demo'); await page.getByRole('button', { name: 'التبديل إلى العربية' }).click(); ok((await page.evaluate(() => document.documentElement.dir)) === 'rtl', 'dir'); const left = new Set(); let n = 0;
  for (const s of [...SCREENS, ...(await detail())]) {
    await go('/alerts'); await go(s); await page.waitForTimeout(130); n++;
    const words = await page.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const p = w.currentNode.parentElement; if (p.closest('[data-lang-switch],script,style') || !p.checkVisibility()) continue; const t = w.currentNode.textContent.trim(); if (/[A-Za-z]{3,}/.test(t)) out.push(t); } document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach((e) => { if (e.closest('[data-lang-switch]')) return; for (const a of ['placeholder', 'aria-label', 'title', 'alt']) { const t = e.getAttribute(a); if (t && /[A-Za-z]{3,}/.test(t)) out.push(`@${a}: ${t}`); } }); return out; });
    // Emails, document numbers, number formats and what testers typed are data, not interface text.
    for (const x of words) if (!/Switch to English|@demo|\.example|^(INV|CN|RC)-|\{YYYY\}|Acceptance Test|Test Person|INV-\d|RC-\d|demo123/.test(x)) left.add(`${s}: ${x.slice(0, 70)}`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 1) left.add(`${s}: page is ${wide}px too wide`);
  }
  const miss = await page.evaluate(() => [...window.__missing]); ok(!left.size, [...left].slice(0, 12).join(' || ')); await page.getByRole('button', { name: 'Switch to English' }).first().click().catch(() => {}); return `${n} screens, untranslated keys: ${miss.length}${miss.length ? ` ${miss.slice(0, 5)}` : ''}`;
});

await test(12, 'Export, reset, import brings everything back', async () => {
  await page.evaluate(() => localStorage.setItem('arkan-lang', 'en')); await login('owner@demo'); await go('/settings/data'); const has = () => read((d) => [d.clients.some((c) => c.name === 'Acceptance Test Trading'), d.units.length, d.ledger.length, d.payrollRuns.length]); const a = await has();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export all data' }).click()]); const path = 'tests/shots/export.json'; await dl.saveAs(path); await page.getByRole('button', { name: 'Load demo data' }).first().click(); await dialog().getByRole('button', { name: 'Load demo data' }).click(); await page.getByText('Demo data loaded', { exact: true }).waitFor(); await page.waitForTimeout(300); const b = await has(); ok(!b[0], 'reset kept data');
  await page.getByTestId('import').setInputFiles(path); await dialog().getByRole('button', { name: 'Import and replace' }).click(); await page.getByText('Data imported').waitFor(); await page.waitForTimeout(300); ok(JSON.stringify(await has()) === JSON.stringify(a), `${await has()} vs ${a}`);
  await page.getByTestId('import').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"x":1}') }); await dialog().getByRole('button', { name: 'Import and replace' }).click(); ok(/not a valid/.test(await dialog().getByRole('alert').textContent()), 'bad file accepted'); await closeDialog(); await page.reload(); ok((await has())[0], 'lost after refresh'); return `${a[2]} ledger entries restored`;
});

await test(13, 'Mobile 390px: menu collapses, tables scroll, alerts usable', async () => {
  const m = await newCtx({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const desktop = page; page = watch(await m.newPage()); page.setDefaultTimeout(7000); const bad = [];
  await page.goto(URL); ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 391, 'login too wide'); await page.getByRole('button', { name: 'Owner' }).first().click(); await page.locator('main h1').waitFor(); await go('/settings/data'); await page.getByRole('button', { name: 'Load demo data' }).first().click(); await dialog().getByRole('button', { name: 'Load demo data' }).click(); await page.getByText('Demo data loaded', { exact: true }).waitFor(); await go('/'); ok(!(await page.getByRole('navigation').isVisible()), 'sidebar open'); await page.getByRole('button', { name: 'Open menu' }).click(); await page.getByRole('link', { name: 'Contracts', exact: true }).click(); await page.waitForTimeout(350); ok(!(await page.getByRole('navigation').isVisible()), 'menu stays open');
  for (const s of [...SCREENS, ...(await detail())]) { await go('/clients'); await go(s); await page.waitForTimeout(130); const w = await page.evaluate(() => document.documentElement.scrollWidth); if (w > 391) bad.push(`${s} ${w}px`); }
  ok(!bad.length, bad.join(', ')); await go('/alerts'); await page.locator('[data-alert]').first().getByRole('button', { name: 'Snooze 7 days' }).click(); await page.waitForTimeout(150); await go('/alerts?tab=snoozed'); ok((await page.locator('[data-alert]').count()) === 1, 'snooze'); await m.close(); page = desktop; return `${SCREENS.length + 9} screens fit`;
});

await test(14, 'No console errors on any screen', async () => {
  for (const u of ['owner@demo', 'manager@demo', 'accounts@demo', 'reception@demo', 'staff@demo']) { await login(u); for (const s of u === 'owner@demo' ? [...SCREENS, ...(await detail())] : ['/', '/alerts', '/units', '/contracts', '/clients', '/accounting', '/reports', '/hr', '/settings']) { await go(s); await page.waitForTimeout(70); ok((await page.getByText('This screen could not be shown').count()) === 0, `${u} ${s} crashed`); } }
  ok(!problems.length, [...new Set(problems)].slice(0, 6).join(' || ')); return 'five roles, all screens';
});

await browser.close();
for (const [n, pass, name, note] of results) console.log(`${pass ? 'PASS' : 'FAIL'}  ${String(n).padStart(2)}  ${name}  -  ${note}`);
if (problems.length) console.log('console:', [...new Set(problems)].slice(0, 8).join('\n'));
process.exit(results.every((r) => r[1]) ? 0 : 1);
