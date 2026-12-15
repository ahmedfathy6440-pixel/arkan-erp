// Opens the app, publishes a newer build under it, and checks that the page offers the update and loads it.
import { chromium } from 'playwright-core'; import { execSync } from 'node:child_process';
const b = await chromium.launch({ channel: 'msedge' }); const p = await b.newPage(); const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.goto('http://localhost:4173/'); await p.getByRole('button', { name: 'owner@demo' }).click(); await p.locator('main h1').waitFor();
const before = await p.evaluate(() => [...document.scripts].map((s) => s.src.split('/').pop()).find((s) => s?.startsWith('index-')));
const version = await p.getByText(/^Version/).textContent();
execSync('npx vite build', { stdio: 'ignore' }); // new build time, new file name
await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.getByRole('button', { name: 'Update now' }).click({ timeout: 10000 });
await p.locator('main h1').waitFor(); const after = await p.evaluate(() => [...document.scripts].map((s) => s.src.split('/').pop()).find((s) => s?.startsWith('index-')));
console.log(before !== after && !errors.length ? 'PASS' : 'FAIL', before, '->', after, '|', version, '| still signed in:', await p.getByRole('heading', { name: 'Dashboard' }).isVisible(), errors);
await b.close();
