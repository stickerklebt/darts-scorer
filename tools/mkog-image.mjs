/* Open-Graph-Vorschaubild (1200×630) im Titan/Bordeaux-Stil der Startseite.
   Gerendert über das vorhandene Headless-Chromium (wie tools/mkhero-icon.mjs), weil die SVG-Filter
   (feTurbulence + feSpecularLighting) im Browser gerastert werden.
   Aufruf: node tools/mkog-image.mjs [server-url]  → schreibt dartvader-og.png im Repo-Wurzelverzeichnis. */
import { spawn } from 'node:child_process';
import { writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SERVER = process.argv[2] || 'http://127.0.0.1:8080';
const CH = [process.env.CHROME, '/opt/pw-browsers/chromium', '/root/.cache/ms-playwright/chromium-1140/chrome-linux/chrome', '/usr/bin/chromium']
  .find((p) => p && existsSync(p));
if (!CH) throw new Error('Kein Chrome gefunden – CHROME=/pfad/zu/chrome setzen');

const prof = mkdtempSync(join(tmpdir(), 'dvog-'));
const PORT = 9400 + Math.floor(Math.random() * 400);
const pr = spawn(CH, ['--headless', '--no-sandbox', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 60 && !targets; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch { await sleep(200); }
}
const ws = new WebSocket(targets.find((x) => x.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send('Page.enable');
await send('Page.navigate', { url: `${SERVER}/site/site.css` });
await sleep(700);

const starSvg = await ev(`(async () => {
  const { titanDefs, STAR_D } = await import('/js/ui/titanart.js');
  const depth = Array.from({ length: 10 }, (_, i) => {
    const k = 10 - i, g = 24 + i * 8;
    return '<path d="' + STAR_D + '" fill="rgb(' + g + ',' + g + ',' + (g + 4) + ')" transform="translate(0 ' + (k * 0.9).toFixed(2) + ')"/>';
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 212"><defs>'
    + titanDefs('ogStar', { k: 1.45, y0: 8, y1: 192, lx: 90, ly: -35, lz: 120 })
    + '</defs>' + depth
    + '<path d="' + STAR_D + '" fill="url(#ogStarG)" filter="url(#ogStarF)"/>'
    + '<path d="' + STAR_D + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9"/></svg>';
})()`);
if (!starSvg) throw new Error('Titan-Stern konnte nicht erzeugt werden (läuft der Server?)');

const pageHtml = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  @font-face {
    font-family: 'Bodoni Moda';
    src: url('${SERVER}/fonts/bodoni-moda.woff2') format('woff2');
    font-weight: 500;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; width: 1200px; height: 630px; overflow: hidden;
    background: #000;
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    position: relative; width: 1200px; height: 630px;
    background:
      radial-gradient(620px 420px at 22% 50%, rgba(179, 36, 63, 0.24), transparent 68%),
      radial-gradient(540px 420px at 78% 20%, rgba(255, 255, 255, 0.065), transparent 70%),
      radial-gradient(900px 600px at 50% 50%, #101014 0%, #050507 62%, #000000 100%);
    display: flex; align-items: center; justify-content: center;
    padding: 64px 86px;
  }
  .frame {
    position: absolute; inset: 22px; border-radius: 24px;
    border: 1px solid rgba(255, 255, 255, 0.11);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
    pointer-events: none;
  }
  .row {
    position: relative; z-index: 2;
    display: flex; align-items: center; gap: 68px; width: 100%;
  }
  .emblem {
    flex: none; width: 250px; height: 265px;
    filter: drop-shadow(0 28px 46px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 38px rgba(255, 255, 255, 0.12));
  }
  .emblem svg { display: block; width: 100%; height: 100%; }
  .copy { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; }
  .brand {
    font-size: 18px; font-weight: 700; letter-spacing: .28em; text-transform: uppercase;
    color: rgba(245, 245, 247, 0.62); margin: 0 0 16px;
  }
  .title {
    margin: 0; font-size: 82px; font-weight: 700; line-height: 0.98; letter-spacing: -.035em;
    background: linear-gradient(180deg, #ffffff 0%, #f1f3f5 28%, #c6cbd2 50%, #aeb3ba 58%, #dbdfe4 80%, #f5f6f8 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 3px 0 #3a3d42) drop-shadow(0 16px 28px rgba(0, 0, 0, 0.72));
  }
  .sub {
    margin: 26px 0 0; font-size: 27px; font-weight: 400; line-height: 1.38;
    color: #b4bac3; letter-spacing: -.01em; max-width: 640px;
  }
  .meta {
    margin-top: 34px; display: flex; align-items: center; gap: 18px;
  }
  .pill {
    display: inline-flex; align-items: center; padding: 11px 24px; border-radius: 999px;
    background: linear-gradient(180deg, hsl(348deg 56% 37%) 0%, hsl(346deg 66% 25%) 100%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 0 0 1px hsl(347deg 55% 45% / .55), 0 10px 24px rgba(0, 0, 0, 0.55);
    color: #fff; font-size: 19px; font-weight: 600; letter-spacing: .01em;
  }
  .domain {
    font-size: 20px; font-weight: 500; color: rgba(245, 245, 247, 0.55); letter-spacing: .02em;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="frame"></div>
    <div class="row">
      <div class="emblem">${starSvg}</div>
      <div class="copy">
        <p class="brand">Dartvader</p>
        <h1 class="title">Darts Scorer</h1>
        <p class="sub">501 &amp; Checkout Suggestions · Double Heatmap<br>Bots · 32-Player Tournaments · 30+ Party Games</p>
        <div class="meta">
          <span class="pill">Free · No Ads · In Your Browser</span>
          <span class="domain">dartvader.pro</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
await ev(`document.open(); document.write(${JSON.stringify(pageHtml)}); document.close(); 1`);
await sleep(700);
const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
writeFileSync('dartvader-og.png', Buffer.from(shot.result.data, 'base64'));

ws.close();
pr.kill();
await sleep(500);
try { rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
console.log('dartvader-og.png (1200x630) geschrieben');
