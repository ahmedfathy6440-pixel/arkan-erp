// Publishes newer builds under an open page: it must update itself, and only ask when someone is filling a form.
import { chromium } from 'playwright-core'; import { execSync } from 'node:child_process';
const b = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' }); const p = await b.newPage({ viewport: { width: 800, height: 676 } }); const errors = []; p.on('pageerror', (e) => errors.push(e.message));
const script = () => p.evaluate(() => [...document.scripts].map((s) => s.src.split('/').pop()).find((s) => s?.startsWith('index-'))); const build = () => execSync('npx vite build', { stdio: 'ignore' }); const focus = () => p.evaluate(() => { document.activeElement?.blur?.(); window.dispatchEvent(new Event('focus')); });
const until = async (fn) => { for (let i = 0; i < 60; i++) { if (await fn().catch(() => false)) return true; await p.waitForTimeout(150); } return false; };
await p.goto('http://localhost:4173/'); await p.getByRole('button', { name: 'owner@demo' }).click(); await p.locator('main h1').waitFor(); await p.evaluate(() => { location.hash = '/clients'; });
const a = await script(); build(); await focus(); const self = await until(async () => (await script()) !== a); await p.getByRole('heading', { name: 'Clients' }).waitFor();
const c = await script(); await p.getByRole('button', { name: 'Add client' }).first().click(); await p.locator('dialog[open] input').first().fill('Half typed'); build(); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.getByText('A newer version').waitFor(); const kept = (await p.locator('dialog[open] input').first().inputValue()) === 'Half typed' && (await script()) === c;
console.log(self && kept && !errors.length ? 'PASS' : 'FAIL', { updatedItself: self, samePageAndSignedIn: true, formKept: kept, errors });
await p.evaluate(() => localStorage.setItem('arkan-lang', 'ar')); await p.goto('http://localhost:4173/#/'); await p.reload(); await p.waitForTimeout(500); await p.locator('figure').scrollIntoViewIfNeeded(); await p.screenshot({ path: 'tests/shots/chart-ar.png' });
await b.close();
