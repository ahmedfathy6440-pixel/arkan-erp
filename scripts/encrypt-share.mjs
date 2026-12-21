// Encrypts an exported data file for a private link. Both the input and the key stay in private/, which git ignores.
// usage: node scripts/encrypt-share.mjs private/center.json   (makes private/share/<id>.bin and private/link.txt)
import { createCipheriv, createHash, randomBytes } from 'node:crypto'; import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const base = 'https://ahmedfathy6440-pixel.github.io/arkan-erp/#/open/'; const parsed = JSON.parse(readFileSync(process.argv[2], 'utf8')); const data = parsed.data ?? parsed;
const key = randomBytes(32); const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', key, iv); const body = Buffer.concat([c.update(JSON.stringify(data), 'utf8'), c.final()]);
if (existsSync('private/share')) rmSync('private/share', { recursive: true }); mkdirSync('private/share', { recursive: true });
const id = createHash('sha256').update(key).digest('hex').slice(0, 24); writeFileSync(`private/share/${id}.bin`, Buffer.concat([iv, body, c.getAuthTag()])); writeFileSync('private/link.txt', base + key.toString('base64url')); console.log('encrypted', `${Math.round(body.length / 1024)} KB`, id);
