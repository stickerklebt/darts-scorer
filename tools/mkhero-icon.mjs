/* App-Icon = Titan-Stern der Startseite (gebürstetes Titan wie die 501, Kanten, Glanzlicht, leichte Tiefe nach unten).
   Gerendert von einem vorhandenen Chrome/Chromium (nur Entwickler-Werkzeug, die App bleibt ohne Abhängigkeiten), weil der
   SVG-Filter (feTurbulence + feSpecularLighting) sich nicht ohne Browser rastern lässt.
   Aufruf: Server läuft (Standard http://127.0.0.1:8080), dann  node tools/mkhero-icon.mjs [server-url]
   → dartvader-180.png, dartvader-512.png, favicon.ico (64 px), dartvader.svg. Danach ?v= in den HTML-Dateien/Manifest + CACHE in play/sw.js hochzählen. */
import { spawn } from 'node:child_process';
import { writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SERVER = process.argv[2] || 'http://127.0.0.1:8080';
const CH = [process.env.CHROME, '/opt/pw-browsers/chromium', '/root/.cache/ms-playwright/chromium-1140/chrome-linux/chrome', '/usr/bin/chromium']
  .find((p) => p && existsSync(p));
if (!CH) throw new Error('Kein Chrome gefunden – CHROME=/pfad/zu/chrome setzen');
const prof = mkdtempSync(join(tmpdir(), 'dvicon-'));
const PORT = 9400 + Math.floor(Math.random() * 400);
const pr = spawn(CH, ['--headless', '--no-sandbox', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let t; for (let i = 0; i < 60 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch { await sleep(200); } }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send('Page.enable');
await send('Page.navigate', { url: `${SERVER}/site/site.css` }); // gleiche Herkunft → Modul-Import erlaubt
await sleep(800);
// Icon-SVG im Browser bauen (titanart.js braucht DOM), als Text zurückgeben
const svg = await ev(`(async () => {
  const { titanDefs, STAR_D } = await import('/js/ui/titanart.js');
  const S = 0.8, o = 100 * (1 - S);
  const at = (dy) => 'translate(' + o + ' ' + (o + dy).toFixed(2) + ') scale(' + S + ')';
  const depth = Array.from({ length: 8 }, (_, i) => { const k = 8 - i, g = 26 + i * 9;
    return '<path d="' + STAR_D + '" fill="rgb(' + g + ',' + g + ',' + (g + 4) + ')" transform="' + at(k * 0.75) + '"/>'; }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>'
    + '<radialGradient id="icBg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#17171a"/><stop offset=".6" stop-color="#070708"/><stop offset="1" stop-color="#000"/></radialGradient>'
    + '<radialGradient id="icGl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
    + titanDefs('icT', { k: 1.4, y0: 8, y1: 192, lx: 100, ly: -40, lz: 110 })
    + '</defs><rect width="200" height="200" fill="url(#icBg)"/><circle cx="100" cy="100" r="82" fill="url(#icGl)"/>' + depth
    + '<g transform="' + at(0) + '"><path d="' + STAR_D + '" fill="url(#icTG)" filter="url(#icTF)"/>'
    + '<path d="' + STAR_D + '" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/></g></svg>';
})()`);
if (!svg) throw new Error('SVG nicht erzeugt (läuft der Server?)');

async function shot(size) {
  await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
  await ev(`document.open(); document.write('<!doctype html><style>html,body{margin:0;background:#000}svg{display:block;width:100vw;height:100vh}</style>' + ${JSON.stringify(svg)}); document.close(); 1`);
  await sleep(500);
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: size, height: size, scale: 1 } });
  return Buffer.from(r.result.data, 'base64');
}
writeFileSync('dartvader-512.png', await shot(512));
writeFileSync('dartvader-180.png', await shot(180));
const p64 = await shot(64), h = Buffer.alloc(22);
h.writeUInt16LE(0, 0); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h[6] = 64; h[7] = 64; h[8] = 0; h[9] = 0;
h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(p64.length, 14); h.writeUInt32LE(22, 18);
writeFileSync('favicon.ico', Buffer.concat([h, p64]));
writeFileSync('dartvader.svg', svg + '\n');
ws.close(); pr.kill(); await sleep(600);
try { rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
console.log('dartvader-180.png, dartvader-512.png, favicon.ico, dartvader.svg geschrieben');
