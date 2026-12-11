#!/usr/bin/env node
/* Screenshot-Werkzeug (nur für Entwickler – die App selbst bleibt ohne Abhängigkeiten).
   Startet den Server mit leerem Datenordner, meldet sich per „Nutzer simulieren“ an (Demo-Spieler, ein Jahr Daten)
   und fotografiert die wichtigsten Bildschirme reproduzierbar: feste Uhr (Playwright clock), fester Zufall (Math.random mit Seed),
   alle Animationen (CSS, Web Animations, SVG-<animate>) angehalten auf eine feste Zeit.

   Aufruf:  node tools/screens.mjs [--out shots/vorher] [--only play,stats] [--sizes iphone,mac] [--designs bordeaux,blaubeere,weiss]
                                   [--scale 1] [--perf] [--hook modul.mjs] [--css-ref <alte screens.css>]
   Braucht das vorinstallierte Playwright (require('playwright')), sonst: npm i -g playwright.
   --perf      misst zusätzlich Leistung (CDP-Metriken, laufende Animationen, Trace) auf Play, Stats, Doppel, 501-Spiel → perf.json
   --hook      Modul (export default async (page, info) => …) nach jedem Bild aufrufen, z. B. um Daten zu sammeln
   --css-ref   vergleicht in jedem Zustand die berechneten Stile aller Elemente mit einer alten css/screens.css (im selben DOM) → styles.json
   Ausgabe: <out>/<größe>-<design>-<name>.png (Ordner `shots/` steht in .gitignore). Vergleich: node tools/screens-diff.mjs A B */
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = createRequire(join(process.execPath, '../../lib/node_modules/'))('playwright'); }

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const OUT = resolve(arg('out', join(ROOT, 'shots', 'latest')));
const ONLY = arg('only', '') ? String(arg('only')).split(',') : null;
const SIZES = String(arg('sizes', 'iphone,mac')).split(',');
const DESIGNS = String(arg('designs', 'bordeaux,blaubeere,weiss')).split(',');
const SCALE = Number(arg('scale', 1));
const PERF = !!arg('perf', false);
const HOOK = arg('hook', '') ? resolve(String(arg('hook'))) : null; // Modul: export default async (page, { size, design, name }) => … nach jedem Bild
const CSS_REF = arg('css-ref', '') ? resolve(String(arg('css-ref'))) : null;
const FREEZE_AT = 2600; // ms: Zeitpunkt, auf den alle Animationen gesetzt werden
const T0 = new Date('2026-12-01T18:00:00+01:00');

const VIEWPORTS = {
  iphone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SCALE, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
  mac: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: SCALE },
  ipad: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: SCALE, userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
  ipadq: { viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true, deviceScaleFactor: SCALE, userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
};

const freePort = () => new Promise((ok) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

async function startServer() {
  const port = await freePort(), dataDir = mkdtempSync(join(tmpdir(), 'darts-shots-'));
  const proc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(ROOT, 'server/src/server.js')], { env: { ...process.env, PORT: String(port), DATA_DIR: dataDir }, stdio: ['ignore', 'ignore', 'pipe'] });
  let err = ''; proc.stderr.on('data', (d) => { err += d; });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(url); if (r.ok) return { url, stop: () => { proc.kill(); rmSync(dataDir, { recursive: true, force: true }); } }; } catch { /* startet noch */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Server startet nicht: ${err}`);
}

/* Im Browser: fester Zufall (mulberry32) – Bots, ovSeed, Zufallslinien sind so bei jedem Lauf gleich */
const INIT = () => {
  let a = 0x2f6a1c3d;
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem('darts.introSeen', '1'); } catch { /* egal */ }
};

/* Aktion der App auslösen wie ein Tipp: unsichtbarer Knopf mit data-act/data-* wird geklickt */
async function act(page, name, data = {}) {
  await page.evaluate(([name, data]) => {
    const b = document.createElement('button');
    b.dataset.act = name; for (const [k, v] of Object.entries(data)) b.dataset[k] = v;
    b.style.display = 'none'; document.body.append(b); b.click(); b.remove();
  }, [name, data]);
  await tick(page, 120);
}
/* Vorhandenes Element mit data-act anklicken (z. B. erste Zeile der Historie) */
async function clickSel(page, sel) { await page.evaluate((sel) => document.querySelector(sel)?.click(), sel); await tick(page, 120); }
const tick = (page, ms) => (page.fake ? page.clock.runFor(ms) : page.waitForTimeout(ms));
/* Direkt den App-Zustand ändern (gleiche Modul-Instanz) und neu zeichnen */
async function state(page, fn, arg) {
  await page.evaluate(async ([src, arg]) => { const st = await import('/js/store.js'); (0, eval)(`(${src})`)(st, arg); }, [fn.toString(), arg]);
  await act(page, 'more'); await act(page, 'more'); // nur neu zeichnen (schaltet ui.moreOpen hin und zurück)
}

async function freeze(page) {
  await page.evaluate((t) => {
    for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = t; } catch { /* egal */ } }
    for (const s of document.querySelectorAll('svg')) { try { s.pauseAnimations(); s.setCurrentTime(t / 1000); } catch { /* egal */ } }
    document.activeElement?.blur?.();
  }, FREEZE_AT);
}

/* ---- Bildschirme: [name, Schritte] – jeder Schritt startet auf Play (frisch angemeldet) ---- */
const home = async (p) => { await act(p, 'home'); await state(p, (st) => { st.ui.modal = null; st.ui.ovMore = false; st.ui.heatSel = null; st.ui.moreOpen = false; st.S.lineup = [{ id: st.S.mainId, team: 'A' }]; st.S.teamMode = false; }); };
const startVs = async (p, game, bots, opts = {}) => {
  await home(p);
  await state(p, (st, [game, bots, opts]) => { st.S.game = game; st.S.lineup = [{ id: st.S.mainId, team: 'A' }, ...bots.map((id) => ({ id, team: 'B' }))]; st.S.teamMode = false; st.S.anwurf = 'list'; Object.assign(st.S.opts[game] ||= {}, opts); st.S.screen = 'setup'; }, [game, bots, opts]);
  await act(p, 'start'); await tick(p, 600);
};
const SCREENS = [
  ['play', async (p) => { await home(p); }],
  ['party', async (p) => { await home(p); await act(p, 'partyBrowse'); }],
  ['setup-501', async (p) => { await home(p); await act(p, 'play501'); }],
  ['setup-501-more', async (p) => { await home(p); await act(p, 'play501'); await state(p, (st) => { st.ui.moreOpen = true; }); }],
  ['setup-501-teams', async (p) => {
    await home(p); await act(p, 'play501');
    await state(p, (st) => { st.S.lineup = [{ id: st.S.mainId, team: 'A' }]; });
    await act(p, 'addProfile', { v: 'sensei-wu' }); await act(p, 'addProfile', { v: 'shrek' });
  }],
  ['setup-x01', async (p) => { await home(p); await act(p, 'pick', { v: 'x01', var: 'other' }); }],
  ['stats-overview', async (p) => { await home(p); await act(p, 'tab', { v: 'stats' }); await act(p, 'statsSub', { v: 'overview' }); }],
  ['stats-overview-more', async (p) => { await home(p); await act(p, 'tab', { v: 'stats' }); await act(p, 'statsSub', { v: 'overview' }); await act(p, 'ovMore'); }],
  ['stats-doubles', async (p) => { await home(p); await act(p, 'tab', { v: 'stats' }); await tick(p, 2500); }],
  ['stats-doubles-sel', async (p) => { await home(p); await act(p, 'tab', { v: 'stats' }); await clickSel(p, 'tr[data-act="heat"]'); await tick(p, 2500); }],
  ['stats-scoring', async (p) => { await home(p); await act(p, 'tab', { v: 'stats' }); await act(p, 'statsSub', { v: 'more' }); }],
  ['more', async (p) => { await home(p); await act(p, 'tab', { v: 'friends' }); }],
  ['settings', async (p) => { await home(p); await act(p, 'settings'); }],
  ['history', async (p) => { await home(p); await act(p, 'history'); }],
  ['history-detail', async (p) => { await home(p); await act(p, 'history'); await clickSel(p, '[data-act="histOpen"]'); }],
  ['x01-keys', async (p) => { await startVs(p, 'x01', ['sensei-wu'], { start: 501, out: 'double', mode: 'legs', target: 3 }); }],
  ['x01-board', async (p) => {
    await startVs(p, 'x01', ['sensei-wu'], { start: 501, out: 'double', mode: 'legs', target: 3 });
    for (let i = 0; i < 2; i++) { for (const d of '180') await act(p, 'key', { v: d }); await tick(p, 400); await tick(p, 6000); }
  }],
  ['cricket', async (p) => { await startVs(p, 'cricket', ['shrek']); }],
  ['killer', async (p) => { await startVs(p, 'killer', ['shrek']); }],
  ['tictactoe', async (p) => { await startVs(p, 'tictactoe', ['shrek']); }],
  ['scram', async (p) => { await startVs(p, 'scram', ['shrek']); }],
  ['tourney', async (p) => { await home(p); await act(p, 'tourney'); }],
  ['tourney-run', async (p) => { await home(p); await act(p, 'tourney'); await clickSel(p, '.tmode-i.on'); }],
  ['tourney-run-r2', async (p) => {
    await home(p); await act(p, 'tourney'); await clickSel(p, '.tmode-i.on');
    await p.evaluate(async () => { const st = await import('/js/store.js'); const T = await import('/js/tourney.js'); T.recordMyMatch(st.S.tourney, { my: 2, their: 1, won: true }, () => 0.3); });
    await act(p, 'tourneyRun');
  }],
  ['result', async (p) => {
    await home(p);
    await state(p, (st) => { const m = [...st.S.matches].reverse().find((x) => x.game === 'x01' && x.done && x.winners); st.S.current = JSON.parse(JSON.stringify(m)); st.S.screen = 'result'; });
  }],
];
/* In Blaubeere/Weiß nur ein Teil */
const DESIGN_SET = new Set(['play', 'party', 'setup-501', 'stats-overview', 'stats-doubles', 'stats-scoring', 'more', 'settings', 'x01-keys', 'x01-board', 'cricket', 'result']);
const PERF_SET = ['play', 'stats-overview', 'stats-doubles', 'x01-keys'];

/* Berechnete Stile aller Elemente (+ ::before/::after) – für den Vergleich alte/neue CSS im selben DOM */
const dumpStyles = () => {
  const out = new Map(); let n = 0;
  const path = (el) => { const p = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { let i = 0; for (let s = e; (s = s.previousElementSibling);) i++; p.push(`${e.tagName.toLowerCase()}${e.classList.length ? '.' + [...e.classList].join('.') : ''}:${i}`); } return p.reverse().join('>'); };
  for (const el of document.querySelectorAll('*')) {
    if (el.closest('head, script, style')) continue;
    for (const ps of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, ps);
      if (ps && (cs.content === 'none' || cs.content === 'normal')) continue;
      const o = {}; for (let i = 0; i < cs.length; i++) { const k = cs[i]; o[k] = cs.getPropertyValue(k); }
      out.set(path(el) + (ps || ''), o); n++;
    }
  }
  window.__styles = out; return n;
};
const compareStyles = () => {
  const old = window.__styles, diffs = [];
  const path = (el) => { const p = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { let i = 0; for (let s = e; (s = s.previousElementSibling);) i++; p.push(`${e.tagName.toLowerCase()}${e.classList.length ? '.' + [...e.classList].join('.') : ''}:${i}`); } return p.reverse().join('>'); };
  const seen = new Set();
  for (const el of document.querySelectorAll('*')) {
    if (el.closest('head, script, style')) continue;
    for (const ps of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, ps), key = path(el) + (ps || '');
      if (ps && (cs.content === 'none' || cs.content === 'normal')) { if (old.has(key)) diffs.push({ key, prop: '(pseudo)', a: 'da', b: 'weg' }); continue; }
      seen.add(key);
      const o = old.get(key);
      if (!o) { diffs.push({ key, prop: '(pseudo)', a: 'weg', b: 'da' }); continue; }
      for (let i = 0; i < cs.length; i++) { const k = cs[i], v = cs.getPropertyValue(k); if (k.startsWith('--')) continue; if (o[k] !== v) diffs.push({ key, prop: k, a: o[k], b: v }); }
    }
  }
  return diffs;
};

async function cssSwap(page, which) {
  await page.evaluate(async (which) => {
    const l = document.querySelector('link[href*="screens.css"]');
    const href = `/css/screens.css?${which}`;
    if (l.getAttribute('href') === href) return;
    await new Promise((ok) => { const n = l.cloneNode(); n.href = href; n.onload = ok; n.onerror = ok; l.after(n); setTimeout(() => { l.remove(); ok(); }, 1500); n.addEventListener('load', () => l.remove()); });
  }, which);
}

async function perfMeasure(page, cdp, browser, name) {
  await cdp.send('Performance.enable');
  const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const anims = await page.evaluate(() => { const a = document.getAnimations(); return { all: a.length, running: a.filter((x) => x.playState === 'running').length, infinite: a.filter((x) => x.effect?.getTiming().iterations === Infinity && x.playState === 'running').length }; });
  const m0 = await met();
  await page.evaluate(() => { window.__fr = 0; const f = () => { window.__fr++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
  await page.waitForTimeout(4000);
  const trace = JSON.parse((await browser.stopTracing()).toString());
  const m1 = await met();
  const frames = await page.evaluate(() => window.__fr);
  const sum = (names) => +(trace.traceEvents.filter((e) => names.includes(e.name) && e.dur).reduce((a, e) => a + e.dur, 0) / 1000).toFixed(1);
  const d = (k) => m1[k] - m0[k];
  return {
    name, anims: anims.all, running: anims.running, infinite: anims.infinite, frames4s: frames,
    layouts: d('LayoutCount'), styleRecalcs: d('RecalcStyleCount'),
    layoutMs: +(d('LayoutDuration') * 1000).toFixed(1), styleMs: +(d('RecalcStyleDuration') * 1000).toFixed(1), scriptMs: +(d('ScriptDuration') * 1000).toFixed(1), taskMs: +(d('TaskDuration') * 1000).toFixed(1),
    paintMs: sum(['Paint', 'PaintImage', 'RasterTask']), compositeMs: sum(['CompositeLayers', 'Commit', 'UpdateLayer', 'Layerize']), nodes: m1.Nodes,
  };
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const srv = await startServer();
  const browser = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const perf = [], styleReport = [];
  const hook = HOOK ? (await import(HOOK)).default : null;
  try {
    for (const size of SIZES) {
      const ctx = await browser.newContext({ ...VIEWPORTS[size], locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block', bypassCSP: true });
      await ctx.addInitScript(() => { try { localStorage.setItem('darts.demoTour', '1'); } catch (e) { /* */ } }); // Demo-Tour (erster Demo-Start) überspringen
      if (CSS_REF) {
        const ref = readFileSync(CSS_REF, 'utf8');
        await ctx.route(/\/css\/screens\.css\?old$/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: ref }));
      }
      await ctx.addInitScript(INIT);
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.clock.install({ time: T0 }); page.fake = true;
      await page.goto(`${srv.url}play/?intro=off`);
      await tick(page, 1500);
      await page.evaluate(() => document.fonts.ready);
      // Anmeldung (vor dem Simulieren fotografieren)
      for (const design of DESIGNS) {
        if (ONLY && !ONLY.includes('auth')) break;
        if (design !== 'bordeaux') break;
        await freeze(page);
        await page.screenshot({ path: join(OUT, `${size}-${design}-auth.png`), fullPage: false });
      }
      await clickSel(page, '[data-act="simUser"]');
      await tick(page, 3000);
      if (CSS_REF) await cssSwap(page, 'new');
      for (const design of DESIGNS) {
        await act(page, 'theme', { v: design });
        for (const [name, run] of SCREENS) {
          if (ONLY && !ONLY.includes(name)) continue;
          if (design !== 'bordeaux' && !DESIGN_SET.has(name)) continue;
          await act(page, 'abortForce').catch(() => {});
          await state(page, (st) => { st.S.current = null; st.S.parked = []; st.ui.toast = null; });
          await run(page);
          await tick(page, 1800);
          await state(page, (st) => { st.ui.toast = null; });
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.evaluate(() => document.fonts.ready);
          await freeze(page);
          const file = `${size}-${design}-${name}.png`;
          const h = Math.min(2400, await page.evaluate(() => document.documentElement.scrollHeight));
          await page.screenshot({ path: join(OUT, file), fullPage: true, clip: { x: 0, y: 0, width: VIEWPORTS[size].viewport.width, height: Math.max(h, VIEWPORTS[size].viewport.height) } });
          if (CSS_REF) {
            const n = await page.evaluate(dumpStyles);
            await cssSwap(page, 'old'); await freeze(page);
            const diffs = await page.evaluate(compareStyles);
            await cssSwap(page, 'new'); await freeze(page);
            styleReport.push({ shot: file, elements: n, diffs: diffs.length, sample: diffs.slice(0, 40) });
            process.stdout.write(`${file}: ${diffs.length ? diffs.length + ' Stil-Unterschiede' : 'Stile gleich'}\n`);
          } else process.stdout.write(`${file}\n`);
          if (hook) await hook(page, { size, design, name, file });
        }
      }
      if (errs.length) process.stdout.write(`Fehler auf der Seite (${size}):\n  ${[...new Set(errs)].join('\n  ')}\n`);
      await ctx.close();
    }
    if (PERF) for (const size of SIZES) {
      // Leistung: echte Zeit (keine Spieluhr), Animationen laufen normal
      const ctx = await browser.newContext({ ...VIEWPORTS[size], locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block', bypassCSP: true });
      await ctx.addInitScript(() => { try { localStorage.setItem('darts.demoTour', '1'); } catch (e) { /* */ } }); // Demo-Tour (erster Demo-Start) überspringen
      await ctx.addInitScript(INIT);
      const page = await ctx.newPage();
      await page.goto(`${srv.url}play/?intro=off`); await tick(page, 1500);
      await clickSel(page, '[data-act="simUser"]'); await tick(page, 1500);
      for (const [name, run] of SCREENS) {
        if (!PERF_SET.includes(name)) continue;
        await act(page, 'abortForce').catch(() => {});
        await state(page, (st) => { st.S.current = null; st.S.parked = []; st.ui.toast = null; });
        await run(page); await tick(page, 2500);
        const cdp = await ctx.newCDPSession(page);
        perf.push({ size, ...(await perfMeasure(page, cdp, browser, name)) });
        await cdp.detach();
      }
      await ctx.close();
    }
  } finally { await browser.close(); srv.stop(); }
  if (PERF) { writeFileSync(join(OUT, 'perf.json'), JSON.stringify(perf, null, 1)); console.table(perf); }
  if (CSS_REF) writeFileSync(join(OUT, 'styles.json'), JSON.stringify(styleReport, null, 1));
  console.log(`fertig → ${OUT}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
