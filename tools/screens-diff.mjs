#!/usr/bin/env node
/* Vergleich zweier Screenshot-Ordner (von tools/screens.mjs) – nur Entwickler-Werkzeug.
   Die Bilder werden im Browser (Playwright/Chromium) per Canvas verglichen: je Bild Prozent geänderter Pixel
   (streng: jede Abweichung; grob: Kanal-Abweichung > --tol, Standard 24 = Antialiasing-Rauschen ignoriert) und ein Diff-Bild
   (Original abgedunkelt, geänderte Pixel rot, nur grobe Abweichungen kräftig).

   Aufruf:  node tools/screens-diff.mjs shots/vorher shots/nachher [--out shots/diff] [--tol 24] [--only bordeaux]
   Ausgabe: Tabelle in der Konsole, <out>/<bild>.png und <out>/diff.json */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = createRequire(join(process.execPath, '../../lib/node_modules/'))('playwright'); }

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const [A, B] = args.filter((x, i) => !x.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))).map((p) => resolve(p));
if (!A || !B) { console.error('Aufruf: node tools/screens-diff.mjs <ordner-vorher> <ordner-nachher> [--out dir] [--tol 24] [--only text]'); process.exit(1); }
const OUT = resolve(arg('out', join(B, '..', 'diff')));
const TOL = Number(arg('tol', 24));
const ONLY = arg('only', '');
mkdirSync(OUT, { recursive: true });

const files = readdirSync(A).filter((f) => f.endsWith('.png') && (!ONLY || f.includes(ONLY)));
const browser = await pw.chromium.launch();
const page = await browser.newPage();
await page.setContent('<canvas id=c></canvas>');
const rows = [];
for (const f of files) {
  if (!existsSync(join(B, f))) { rows.push({ bild: f, streng: 'fehlt', grob: 'fehlt' }); continue; }
  const a = `data:image/png;base64,${readFileSync(join(A, f)).toString('base64')}`;
  const b = `data:image/png;base64,${readFileSync(join(B, f)).toString('base64')}`;
  const r = await page.evaluate(async ([a, b, tol]) => {
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
    const px = (img) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.fillStyle = '#ff00ff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const da = px(ia), db = px(ib);
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d'), out = x.createImageData(w, h), o = out.data;
    let strict = 0, coarse = 0, minY = h, maxY = -1;
    for (let i = 0; i < da.length; i += 4) {
      const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
      const g = (da[i] + da[i + 1] + da[i + 2]) / 12;
      o[i] = g; o[i + 1] = g; o[i + 2] = g; o[i + 3] = 255;
      if (d > 0) { strict++; o[i] = Math.max(g, 120); }
      if (d > tol) { coarse++; o[i] = 255; o[i + 1] = 30; o[i + 2] = 60; const y = (i / 4 / w) | 0; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    x.putImageData(out, 0, 0);
    const blob = await c.convertToBlob({ type: 'image/png' });
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { strict: strict / (w * h) * 100, coarse: coarse / (w * h) * 100, size: ia.width === ib.width && ia.height === ib.height ? `${w}×${h}` : `${ia.width}×${ia.height} → ${ib.width}×${ib.height}`, rows: maxY < 0 ? '' : `${minY}–${maxY}`, png: btoa(s) };
  }, [a, b, TOL]);
  writeFileSync(join(OUT, f), Buffer.from(r.png, 'base64'));
  rows.push({ bild: f, größe: r.size, streng: +r.strict.toFixed(3), grob: +r.coarse.toFixed(3), zeilen: r.rows });
}
await browser.close();
writeFileSync(join(OUT, 'diff.json'), JSON.stringify(rows, null, 1));
console.table(rows);
const bad = rows.filter((r) => typeof r.grob !== 'number' || r.grob > 0);
console.log(bad.length ? `${bad.length} von ${rows.length} Bildern mit groben Abweichungen (> ${TOL}) → ${OUT}` : `alle ${rows.length} Bilder ohne grobe Abweichung → ${OUT}`);
