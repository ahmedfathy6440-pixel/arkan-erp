// Cuts the ABC mark out of the ad artwork and removes the dark background, for use on navy surfaces.
// usage: node scripts/extract-logo.mjs <ad.png>
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
const src = 'data:image/png;base64,' + readFileSync(process.argv[2]).toString('base64');
const b = await chromium.launch({ channel: 'msedge' }); const p = await b.newPage();
const out = await p.evaluate(async (src) => {
  const img = new Image(); img.src = src; await img.decode();
  const cut = (x, y, w, h, outW, pad = 0, bg = null) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, -x, -y);
    const d = g.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) { const m = Math.max(d.data[i], d.data[i + 1], d.data[i + 2]); const a = Math.min(1, Math.max(0, (m - 62) / 70)); d.data[i + 3] = a * 255; }
    g.putImageData(d, 0, 0);
    const o = document.createElement('canvas'); const s = (outW - pad * 2) / w; o.width = outW; o.height = bg ? outW : Math.round(h * s); const q = o.getContext('2d'); q.imageSmoothingQuality = 'high';
    if (bg) { q.fillStyle = bg; q.fillRect(0, 0, o.width, o.height); }
    q.drawImage(c, pad, bg ? (outW - h * s) / 2 : 0, w * s, h * s); return o.toDataURL('image/png');
  };
  return { mark: cut(106, 82, 424, 218, 424), full: cut(106, 82, 868, 218, 868), fav: cut(106, 82, 424, 218, 128, 12, '#000d20') };
}, src);
for (const [k, f] of [['mark', 'brand/arkan-mark.png'], ['full', 'brand/arkan-logo.png'], ['fav', 'public/favicon.png']]) writeFileSync(f, Buffer.from(out[k].split(',')[1], 'base64'));
await p.setContent(`<body style="margin:0;background:#000d20;padding:30px"><img src="${out.full}" width=600><br><img src="${out.mark}" width=110><img src="${out.mark}" width=64><img src="${out.fav}">`); await p.screenshot({ path: process.argv[3], clip: { x: 0, y: 0, width: 700, height: 330 } });
await b.close();
