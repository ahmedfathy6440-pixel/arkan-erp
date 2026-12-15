// Lists interface strings that have no Arabic translation. Exit code 1 when any is missing.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const files = []; const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) && files.push(join(d, e.name)); }; walk('src');
const ar = readFileSync('src/i18n/ar.ts', 'utf8'); const have = new Set(ar.split('\n').filter((l) => l.includes('|')).map((l) => l.slice(0, l.indexOf('|'))));
const want = new Map(); const skip = /^(Asia\/Dubai|2-digit|280mm|2visa|3labour|\{YYYY\}|\{NNNN\}|Al Taawun|Mariam Haddad$|M[0-9.]|[A-Z][a-z]+(Up|Down|Left|Right)$|Escape$|Enter$|Segoe|text\/|Content|Arkan ERP|Subject|Storage is|INV-|CN-|OF-|EJ-|AE\d|PAY-|TT|RC-|LC$|MR-|DD-|FX-|P$|V$|C-|AED \$|GET|English$|Switch to English)/;
for (const f of files) {
  if (/ar\.ts$|vite-env|messages\.ts$/.test(f)) continue; let s = readFileSync(f, 'utf8');
  if (f.endsWith('seed.ts')) s = s.replace(/const (FIRST|LAST) = .*\n/g, '').replace(/\[?'[^']*', '[\u0600-\u06FF ]+'/g, '').replace(/user\('.*\n/g, '');
  const add = (k) => { if (/[A-Za-z]{2}/.test(k) && !skip.test(k)) want.set(k, f.replace(/\\/g, '/').replace('src/', '')); };
  for (const m of s.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) { const k = m[1].replace(/\\'/g, "'"); if (/^[A-Z0-9{]/.test(k) && !/^[A-Z_0-9]+$/.test(k)) add(k); }
  for (const m of s.matchAll(/"([A-Z][^"\n]*)"/g)) if (!/=/.test(s[m.index - 1])) add(m[1]);
  for (const m of s.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) add(m[1].replace(/\\'/g, "'"));
  for (const m of s.matchAll(/\b(?:body|title|label)="([^"]*[a-z][^"]*)"/g)) add(m[1]);
}
const miss = [...want].filter(([k]) => !have.has(k)); for (const [k, f] of miss) console.log(`${process.argv.includes('-v') ? f + ' | ' : ''}${k}`);
console.error(`${want.size} strings, ${miss.length} without Arabic`); process.exit(miss.length ? 1 : 0);
