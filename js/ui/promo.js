/* Produkt-Startseite (Apple-Produktseiten-Ästhetik für Dartvader):
   Schwebendes iPad im dunklen Studio-Raum mit dem echten PLAY-Reiter, ruhige Statements,
   schlanke Kamera-Sektion, Statistik-Statement + interaktive Bühne, schlichte Freunde-Sektion,
   offizieller Website-Footer inkl. Instagram @dartvader.pro. */
import { S, ui } from '../store.js';
import { renderDart } from './dartart.js';
import { icon, metalBadge } from './svg.js';
import { metal501 } from './metal501.js';
import { realBoard, heatBoard } from './board.js';

const STAR_PATH = 'M12 1C12.48 9.28 14.72 11.52 23 12C14.72 12.48 12.48 14.72 12 23C11.52 14.72 9.28 12.48 1 12C9.28 11.52 11.52 9.28 12 1Z';
const starSvg = (size, cls = '') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}" fill="currentColor"/></svg>`;
const instaSvg = () => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none"/></svg>`;

/* Mini-Doppel-Heatmap-SVG für die interaktive Bühne */
function heatmapPreviewSvg() {
  const hot = [0.92, 0.35, 0.28, 0.86, 0.45, 0.72, 0.22, 0.62, 0.3, 0.78, 0.4, 0.55, 0.25, 0.68, 0.32, 0.96, 0.48, 0.74, 0.38, 0.88];
  const colorOf = (t) => (t > 0.9 ? '#f4f6f9' : t > 0.78 ? '#e24c6b' : t > 0.6 ? '#b3243f' : t > 0.4 ? '#6e1429' : '#2a0913');
  let segs = '';
  const r1 = 80, r2 = 94, rIn = 46, rOut = 54;
  for (let i = 0; i < 20; i++) {
    const a0 = ((i * 18 - 9) - 90) * Math.PI / 180;
    const a1 = ((i * 18 + 9) - 90) * Math.PI / 180;
    const x1 = (Math.cos(a0) * r2).toFixed(1), y1 = (Math.sin(a0) * r2).toFixed(1);
    const x2 = (Math.cos(a1) * r2).toFixed(1), y2 = (Math.sin(a1) * r2).toFixed(1);
    const x3 = (Math.cos(a1) * r1).toFixed(1), y3 = (Math.sin(a1) * r1).toFixed(1);
    const x4 = (Math.cos(a0) * r1).toFixed(1), y4 = (Math.sin(a0) * r1).toFixed(1);
    const tx1 = (Math.cos(a0) * rOut).toFixed(1), ty1 = (Math.sin(a0) * rOut).toFixed(1);
    const tx2 = (Math.cos(a1) * rOut).toFixed(1), ty2 = (Math.sin(a1) * rOut).toFixed(1);
    const tx3 = (Math.cos(a1) * rIn).toFixed(1), ty3 = (Math.sin(a1) * rIn).toFixed(1);
    const tx4 = (Math.cos(a0) * rIn).toFixed(1), ty4 = (Math.sin(a0) * rIn).toFixed(1);
    segs += `<path d="M${x1} ${y1}A${r2} ${r2} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 0 0 ${x4} ${y4}Z" fill="${colorOf(hot[i])}" stroke="#08080a" stroke-width="1.2"/>`;
    segs += `<path d="M${tx1} ${ty1}A${rOut} ${rOut} 0 0 1 ${tx2} ${ty2}L${tx3} ${ty3}A${rIn} ${rIn} 0 0 0 ${tx4} ${ty4}Z" fill="rgba(255,255,255,.04)" stroke="#08080a" stroke-width="1"/>`;
  }
  const stars = [[-54, -67], [-47, -71], [-51, -63], [-42, -74], [-58, -62]].map(([x, y]) =>
    `<g transform="translate(${x} ${y}) scale(0.32) translate(-12 -12)"><path d="${STAR_PATH}" fill="#ffffff" stroke="#08080a" stroke-width="4" paint-order="stroke fill"/></g>`
  ).join('');
  return `<svg class="ap-hm-svg" viewBox="-114 -114 228 228" role="img" aria-label="Doppel-Heatmap">
    <circle r="106" fill="#09090b" stroke="rgba(255,255,255,.12)" stroke-width="1.2"/>
    <circle r="79" fill="#0d0d10" stroke="rgba(255,255,255,.06)" stroke-width="1"/>
    ${segs}
    <circle r="13" fill="#18181c" stroke="rgba(255,255,255,.1)" stroke-width="1"/>
    <circle r="6" fill="#b3243f"/>
    ${stars}
  </svg>`;
}

/* Average-Verlauf wie im Statistik-Reiter (Scoring › Average gesamt): rote Linie mit weißen Punkten, die über die Spiele ansteigt */
function avgLinePreviewSvg() {
  const vals = [48.2, 46.9, 50.4, 52.1, 51.6, 54.8, 56.2, 55.4, 58.9, 60.3, 59.1, 62.4, 63.8, 63.1, 65.7, 67.2, 66.4, 68.9, 70.6, 72.0];
  const W = 420, H = 230, L = 14, R = 14, T = 22, B = 26, lo = 44, hi = 76, n = vals.length;
  const x = (i) => L + (i / (n - 1)) * (W - L - R), y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const grid = [50, 60, 70].map((v) => `<path d="M${L} ${y(v).toFixed(1)}H${W - R}" stroke="rgba(238,240,243,.16)" stroke-dasharray="3 5"/>`).join('');
  const pts = vals.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`);
  const area = `M${pts[0]}L${pts.slice(1).join('L')}L${x(n - 1).toFixed(1)} ${H - B}L${x(0).toFixed(1)} ${H - B}Z`;
  const dots = vals.map((v, i) => `<rect x="${(x(i) - 3.2).toFixed(1)}" y="${(y(v) - 3.2).toFixed(1)}" width="6.4" height="6.4" fill="#f5f5f7" stroke="#08080a" stroke-width="1"/>`).join('');
  return `<svg class="ap-line-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Average-Verlauf steigt">
    <defs><linearGradient id="apAvgFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3243f" stop-opacity=".35"/><stop offset="1" stop-color="#b3243f" stop-opacity="0"/></linearGradient>
      <linearGradient id="apAvgLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f1c33"/><stop offset="1" stop-color="#ff5a7a"/></linearGradient></defs>
    ${grid}<path d="M${L} ${H - B}H${W - R}" stroke="rgba(238,240,243,.35)"/>
    <path d="${area}" fill="url(#apAvgFill)"/>
    <path d="M${pts.join('L')}" fill="none" stroke="url(#apAvgLine)" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}
    <text x="${x(n - 1).toFixed(1)}" y="${(y(vals[n - 1]) - 12).toFixed(1)}" text-anchor="end" class="ap-line-v">72,0</text>
  </svg>`;
}

/* Mini-Balkendiagramm für die interaktive Bühne („Checkout & Doppel gestellt“) */
function coPreviewSvg() {
  const data = [
    ['2–40', 57, 91], ['41–60', 42, 84], ['61–80', 26, 72], ['81–100', 14, 58],
    ['101–120', 11, 46], ['121–140', 5, 31], ['141–160', 3, 21], ['161–170', 0, 12],
  ];
  const W = 420, H = 196, base = 164, top = 26, maxH = base - top;
  const bw = (W - 24) / data.length;
  const bars = data.map(([lbl, co, set], i) => {
    const x = 12 + i * bw + 6, w = bw - 12;
    const hOut = (set / 100) * maxH, yOut = base - hOut;
    const hIn = (co / 100) * maxH, yIn = base - hIn;
    const cx = x + w / 2;
    return `<rect x="${x.toFixed(1)}" y="${yOut.toFixed(1)}" width="${w.toFixed(1)}" height="${hOut.toFixed(1)}" rx="3" fill="none" stroke="rgba(238,240,243,.58)" stroke-width="1.4"/>
      ${hIn > 0 ? `<rect x="${x.toFixed(1)}" y="${yIn.toFixed(1)}" width="${w.toFixed(1)}" height="${hIn.toFixed(1)}" rx="2.5" fill="#b3243f"/>` : ''}
      <text x="${cx.toFixed(1)}" y="${H - 8}" class="ap-cb-x" text-anchor="middle">${lbl}</text>`;
  }).join('');
  return `<svg class="ap-co-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Checkout-Quote je Rest">
    <line x1="12" y1="${base}" x2="${W - 12}" y2="${base}" stroke="rgba(255,255,255,.16)" stroke-width="1"/>
    ${bars}
  </svg>
  <div class="ap-co-leg"><span><i class="f"></i>Gecheckt</span><span><i class="o"></i>Doppel gestellt</span></div>`;
}

function statsStageBody(tab) {
  if (tab === 'co') {
    return `<div class="ap-stage-grid">
      <div class="ap-stage-vis">${coPreviewSvg()}</div>
      <div class="ap-stage-copy">
        <span class="ap-kicker">CHECKOUT-ANALYSE</span>
        <h3>Nicht nur wie oft du checkst – sondern wie oft du dich stellst.</h3>
        <p>Checkout-Quote je Rest – auf einen Blick.</p>
        <div class="ap-mini-metrics">
          <div><b>57 %</b><small>Checkout 2–40</small></div>
          <div><b>84 %</b><small>Gestellt 41–60</small></div>
        </div>
      </div>
    </div>`;
  }
  if (tab === 'coach') {
    return `<div class="ap-stage-grid">
      <div class="ap-stage-vis ap-coach-cards">
        <div class="ap-cc">
          <small>MATCHDART-NERVEN</small>
          <b>28,2 %</b>
          <p>bei Matchdarts · sonst 26,8 %. <span>Nerven wie Drahtseile.</span></p>
        </div>
        <div class="ap-cc">
          <small>ENTSCHEIDUNGSLEG</small>
          <b>+4,8 Ø</b>
          <p>Ø 75,3 im letzten möglichen Leg. <span>Du lebst für den Showdown.</span></p>
        </div>
        <div class="ap-cc">
          <small>ERSTER VERSUCH</small>
          <b>31,4 %</b>
          <p>beim ersten Dart aufs Doppel · Nachwerfen 24,1 %. <span>Der erste sitzt.</span></p>
        </div>
      </div>
      <div class="ap-stage-copy">
        <span class="ap-kicker">AUTOMATISCHES COACHING</span>
        <h3>Erkenne deine Muster, wenn es wirklich zählt.</h3>
        <p>Wie du unter Druck wirfst.</p>
        <div class="ap-mini-metrics">
          <div><b>81,45</b><small>First 9 Average</small></div>
          <div><b>83,5 %</b><small>Break-Quote</small></div>
        </div>
      </div>
    </div>`;
  }
  return `<div class="ap-stage-grid">
    <div class="ap-stage-vis ap-hm-wrap">
      ${heatmapPreviewSvg()}
      <div class="ap-hm-pill"><span>D16</span><b>38,4 %</b><small>Inside 64 % · Outside 36 %</small></div>
    </div>
    <div class="ap-stage-copy">
      <span class="ap-kicker">PRÄZISION AUF DOPPEL</span>
      <h3>Sieh auf den Millimeter, wo du im Doppel triffst.</h3>
      <p>Wo du deine Doppel wirklich triffst.</p>
      <div class="ap-mini-metrics">
        <div><b>26,8 %</b><small>Doppelquote</small></div>
        <div><b>3,7</b><small>Ø Darts pro Check</small></div>
      </div>
    </div>
  </div>`;
}


/* Hero: ein Dartpfeil (wie ein echter: klare Flight, gerillter Silber-Barrel, lange Spitze) zeigt nach rechts,
   dahinter klein und leicht unscharf viele Teile der App – damit man auf einen Blick alles sieht. */
const HERO_DART = { v: 1, len: { flight: 0.25, shaft: 0.17, barrel: 0.3, tip: 0.28 }, profile: [0.78, 0.9, 0.96, 1, 1, 1, 1, 1, 1, 0.97, 0.9, 0.8], thick: 0.05,
  rings: Array.from({ length: 16 }, (_, i) => +(0.12 + i * 0.05).toFixed(2)), metal: 'silver', tone: '#a9aeb6', shaft: '#d8dce2',
  flight: { shape: 'standard', colors: ['#e9ecf0'], aspect: 1.15 } };
function heroCollage() {
  const tile = (id, name) => `<div class="hc-ptile">${metalBadge(id, 44)}<b>${name}</b></div>`;
  const parts = [
    ['c501', '<div class="hc-501"><b>501</b><small>DOUBLE OUT</small></div>'],
    ['cparty', '<div class="hc-party">PARTYSPIELE</div>'],
    ['cavg', '<div class="hc-stat"><small>AVERAGE</small><b>40,04</b></div>'],
    ['cdbl', '<div class="hc-stat"><small>DOPPELQUOTE</small><b>33,2 %</b></div>'],
    ['cheat', `<div class="hc-heat">${heatmapPreviewSvg()}</div>`],
    ['cbars', `<div class="hc-bars">${coPreviewSvg()}</div>`],
    ['cscore', '<div class="hc-score"><span>LASSE</span><b>81</b><i>T20 · T19 · D12</i></div>'],
    ['ctiles', `<div class="hc-tiles">${tile('cricket', 'Cricket')}${tile('killer', 'Killer')}${tile('football', 'Fußball')}${tile('shanghai', 'Shanghai')}</div>`],
    ['ctabs', '<div class="hc-tabs"><b>PLAY</b><span>STATS</span><span>MORE</span></div>'],
    ['c180', '<div class="hc-180"><small>ANGESAGT</small><b>180</b></div>'],
    ['chist', '<div class="hc-hist"><p><i class="w">W</i>gegen Krähe<em>07.12.</em></p><p><i class="l">L</i>gegen Graf Morast<em>06.12.</em></p><p><i class="w">W</i>gegen Baron Volt<em>05.12.</em></p></div>'],
    ['cbot', '<div class="hc-stat"><small>BESTES LEG</small><b>15 Darts</b></div>'],
  ];
  return `<div class="hc" aria-hidden="true">${parts.map(([k, h]) => `<div class="hc-p ${k}">${h}</div>`).join('')}</div>`;
}

const BENTO = {
  k501: '<div class="bk-501"><b>501</b><small>DOUBLE OUT</small></div>',
  score: '<div class="bk-score"><span>REST</span><b>81</b><i>T20 · T19 · D12</i></div>',
  k180: '<div class="bk-180"><small>ANGESAGT</small><b>180</b></div>',
  avg: '<div class="bk-avg"><small>AVERAGE</small><b>72,04</b><em>Doppelquote 33 %</em></div>',
  tiles: () => `<div class="bk-tiles">${[['cricket', 'Cricket'], ['killer', 'Killer'], ['football', 'Fußball'], ['shanghai', 'Shanghai']].map(([id, n]) => `<div class="bk-pt">${metalBadge(id, 54)}<b>${n}</b></div>`).join('')}</div>`,
};

/** Was der Statistik-Reiter alles zeigt (Beispielwerte) – läuft als zwei Bänder durchs Bild */
const STAT_ROWS = [
  [['72,04', 'Average'], ['81,45', 'First 9'], ['33 %', 'Doppelquote'], ['141', 'Höchstes Checkout'], ['15', 'Bestes Leg'], ['12', '180er'], ['48', '140+'], ['212', '100+'],
   ['D16', 'Lieblingsdoppel'], ['3,2', 'Darts pro Checkout'], ['T19', 'Triple im Finish'], ['64 %', 'Inside / Outside']],
  [['38 %', 'Break-Quote'], ['61 %', 'Zuerst im Finish'], ['27 %', 'Comeback'], ['28 %', 'Matchdart-Nerven'], ['+4,8', 'Entscheidungsleg'], ['31 %', 'Erster Versuch'],
   ['57 %', 'Checkout 2–40'], ['84 %', 'Doppel gestellt'], ['22 %', 'High Finish 3 Darts'], ['↗', 'Average-Verlauf'], ['▮▮▮', 'Verteilung der Aufnahmen'], ['184', 'Spiele in der Historie']],
];

/** Tiefe der Karten: dünne Metall-Lagen hinter der Front (wie die Seitenkante eines iPhones) */
const SLAB = Array.from({ length: 9 }, (_, i) => `<i style="--z:${i + 1}"></i>`).join('');
/* Statistik-Abschnitt: Heatmap wie in der App mit Beispielwerten eines erfahrenen Spielers */
const DEMO_RATIO = { D16: 1.75, D20: 1.45, D8: 1.35, D10: 1.15, D4: 1.05, D12: 0.95, D18: 0.9, D2: 0.85, D6: 0.75, D14: 0.7, D1: 0.6, D9: 0.55, D5: 0.6, D19: 0.65, D3: 0.5, D17: 0.55, D11: 0.5, D13: 0.45, D7: 0.5, D15: 0.48, Bull: 0.8 };
const DEMO_FIELDS = Object.fromEntries(Object.keys(DEMO_RATIO).map((k) => [k, { attempts: 60, hits: 20 }]));
const DEMO_RATING = Object.fromEntries(Object.entries(DEMO_RATIO).map(([k, ratio]) => [k, { ratio, top: k === 'D16' ? 1 : 0 }]));
/** Rand der Scheibe: dünne Metall-Lagen dahinter = Dicke (wie eine echte Scheibe) */
const DISC = Array.from({ length: 10 }, (_, i) => `<i style="--z:${i + 1}"></i>`).join('');
const STAR_D = 'M100 8 C103 70 130 97 192 100 C130 103 103 130 100 192 C97 130 70 103 8 100 C70 97 97 70 100 8Z';
/** 3D-Chromstern: viele dünne Lagen hintereinander geben ihm Tiefe (dreht sich langsam um die Hochachse), vorne poliertes Chrom mit Glanzlicht */
function star3d() {
  const layers = Array.from({ length: 18 }, (_, i) => {
    const z = (i - 17) * 1.1, front = i === 17, shade = Math.round(34 + i * 6);
    return `<svg class="st3-l ${front ? 'front' : ''}" viewBox="0 0 200 200" style="transform:translateZ(${z.toFixed(1)}px)">${front
      ? '<use href="#st3Front"/>' : `<path d="${STAR_D}" fill="rgb(${shade},${shade},${shade + 4})"/>`}</svg>`;
  }).join('');
  return `<div class="st3" role="img" aria-label="Dartvader-Stern"><svg width="0" height="0" class="st3-defs" aria-hidden="true"><defs>
    <linearGradient id="st3G" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#e6e9ee"/><stop offset=".4" stop-color="#9aa0a8"/><stop offset=".5" stop-color="#fbfcfd"/><stop offset=".62" stop-color="#7d838d"/><stop offset=".8" stop-color="#dfe3e8"/><stop offset="1" stop-color="#5e636c"/></linearGradient>
    <radialGradient id="st3H" cx=".38" cy=".32" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <g id="st3Front"><path d="${STAR_D}" fill="url(#st3G)"/><path d="${STAR_D}" fill="url(#st3H)"/><path d="${STAR_D}" fill="none" stroke="#ffffff" stroke-opacity=".85" stroke-width="1.2"/>
      <path d="M100 8 L100 192 M8 100 L192 100" stroke="#ffffff" stroke-opacity=".35" stroke-width=".8"/></g></defs></svg>
    <div class="st3-spin">${layers}</div></div>`;
}
/** Hintergrund des Heros: feine Ringe und Segmentlinien wie ein Dartboard, silbern, fast unsichtbar */
function heroRings() {
  const spokes = Array.from({ length: 20 }, (_, i) => { const a = ((i * 18 + 9) * Math.PI) / 180; return `<path d="M${(500 + 120 * Math.sin(a)).toFixed(1)} ${(500 - 120 * Math.cos(a)).toFixed(1)}L${(500 + 470 * Math.sin(a)).toFixed(1)} ${(500 - 470 * Math.cos(a)).toFixed(1)}"/>`; }).join('');
  return `<svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="hrF" cx=".5" cy=".5" r=".5"><stop offset=".15" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="hrM"><rect width="1000" height="1000" fill="url(#hrF)"/></mask></defs>
    <g mask="url(#hrM)" fill="none" stroke="#c9ced5" stroke-width="1"><circle cx="500" cy="500" r="470"/><circle cx="500" cy="500" r="430"/><circle cx="500" cy="500" r="300"/><circle cx="500" cy="500" r="262"/><circle cx="500" cy="500" r="120"/>${spokes}</g></svg>`;
}
const CHROME_STOPS = '<stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#d5d9df"/><stop offset=".48" stop-color="#7f858e"/><stop offset=".56" stop-color="#ffffff"/><stop offset=".78" stop-color="#a9aeb6"/><stop offset="1" stop-color="#eef0f3"/>';
/** Partyspiele: drei Chrom-Symbole der App (wie auf der Partyspiele-Walze) im Dreieck */
const partyArt = () => `<span class="dvm-badges">${['cricket', 'killer', 'shanghai'].map((g) => metalBadge(g, 48)).join('')}</span>`;
/** Mikrofon in Chrom (Korb mit Gitter, Bügel, Fuß) – im Stil der App-Symbole */
function micArt() {
  return `<svg viewBox="0 0 120 160" aria-hidden="true"><defs><linearGradient id="micG" gradientUnits="userSpaceOnUse" x1="20" y1="0" x2="100" y2="160">${CHROME_STOPS}</linearGradient>
    <clipPath id="micC"><rect x="36" y="8" width="48" height="82" rx="24"/></clipPath>
    <filter id="micF" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b"/>
      <feSpecularLighting in="b" surfaceScale="3" specularConstant="1.1" specularExponent="24" lighting-color="#fff" result="sp"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting>
      <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/><feComposite in="sp2" in2="SourceGraphic" operator="arithmetic" k2=".7" k3="1" result="lit"/>
      <feDropShadow in="lit" dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".8"/></filter></defs>
    <g filter="url(#micF)">
      <rect x="36" y="8" width="48" height="82" rx="24" fill="#0b0b0d" stroke="url(#micG)" stroke-width="4"/>
      <g clip-path="url(#micC)" stroke="url(#micG)" stroke-width="1.3" opacity=".8">${Array.from({ length: 10 }, (_, i) => `<path d="M30 ${14 + i * 8}H90"/>`).join('')}${Array.from({ length: 7 }, (_, i) => `<path d="M${40 + i * 6.7} 0V96"/>`).join('')}</g>
      <rect x="34" y="46" width="52" height="8" rx="3" fill="url(#micG)"/>
      <path d="M24 64 V72 a36 36 0 0 0 72 0 V64" fill="none" stroke="url(#micG)" stroke-width="5" stroke-linecap="round"/>
      <path d="M60 108 V134 M38 138 H82" stroke="url(#micG)" stroke-width="6" stroke-linecap="round"/>
    </g>
    <path d="M43 22 Q47 13 58 12" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".9"/></svg>`;
}
/** Turniere: symmetrischer Turnierbaum, links und rechts je 4 → 2 → 1, in der Mitte der Dartvader-Stern als Sieger */
function bracketArt() {
  const side = (m) => { // m = 1 (links) oder -1 (rechts gespiegelt um x = 60)
    const X = (x) => (m === 1 ? x : 120 - x);
    let d = '';
    [26, 50, 70, 94].forEach((y, i) => { if (i % 2 === 0) { const y2 = [26, 50, 70, 94][i + 1], ym = (y + y2) / 2; d += `M${X(6)} ${y}H${X(20)}Q${X(26)} ${y} ${X(26)} ${y + 6}V${y2 - 6}Q${X(26)} ${y2} ${X(20)} ${y2}H${X(6)}M${X(26)} ${ym}H${X(36)}`; } });
    d += `M${X(36)} 38V82M${X(36)} 60H${X(48)}`;
    return d;
  };
  return `<svg viewBox="0 0 120 120"><defs><linearGradient id="brG" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="120" y2="110">${CHROME_STOPS}</linearGradient></defs>
    <path d="${side(1)}${side(-1)}" fill="none" stroke="url(#brG)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
    ${[26, 50, 70, 94].map((y) => `<circle cx="6" cy="${y}" r="2.6" fill="url(#brG)"/><circle cx="114" cy="${y}" r="2.6" fill="url(#brG)"/>`).join('')}
    <path d="${STAR_D}" transform="translate(60 60) scale(.085) translate(-100 -100)" fill="url(#brG)"/></svg>`;
}
export function promoView() {
  const lang = S.prefs.lang === 'en' ? 'en' : 'de';
  const tab = ['heatmap', 'co', 'coach'].includes(ui.promoTab) ? ui.promoTab : 'heatmap';

  return `<div class="stage promo ap">
    <header class="ap-nav">
      <div class="ap-wrap ap-nav-in">
        <button class="ap-brand" data-act="promoJump" data-v="pr-top">${starSvg(18, 'ap-brand-ic')}<span>Dartvader</span></button>
        <div class="ap-nav-act">
          <button class="ap-nav-demo" data-act="simUser">Demo ansehen</button>
          <button class="ap-nav-cta" data-act="promoLogin">Anmelden</button>
        </div>
      </div>
    </header>

    <!-- Wie die Apple-Startseite: übereinander gestapelte Kacheln, je Kachel EINE Aussage (Titel · eine Zeile · zwei Knöpfe · Bild),
         darunter ein Raster kleinerer Kacheln. Wer nur scrollt, kennt nach wenigen Sekunden alles Wichtige. -->
    <!-- Hero wie ein Plakat: „Darts auf Profi-Niveau.“ (EN: „Throw like a pro.“) in Bodoni Moda Chrom, dazwischen der 3D-Chromstern -->
    <section id="pr-top" class="dvh">
      <div class="dvh-mid">
      <h1 class="dvh-word" aria-label="Darts auf Profi-Niveau."><span class="dvh-ln" style="--i:0" aria-hidden="true"><span>Darts auf</span></span><span class="dvh-ln" style="--i:1" aria-hidden="true"><span>Profi-Niveau.</span></span></h1>
      <div class="dvh-icon" aria-hidden="true"><div class="dvh-bob">${star3d()}</div><i class="dvh-shadow"></i></div>
      </div>
      <div class="dvh-foot"><button class="ap-pill dvh-cta" data-act="promoLogin">Kostenlos anmelden</button></div>
    </section>

    <!-- Drei Spielarten als dunkle Glas-Karten mit Metall-Zeichen (links Cricket, Mitte 501, rechts Turnierbaum) -->
    <section id="pr-modes" class="dvm ap-rev">
      <h2 class="dvm-h">Wähle dein Spiel.</h2>
      <div class="dvm-stage">
        <button class="dvm-p dvm-l" data-act="simUser" aria-label="Cricket in der Demo ansehen"><span class="dvm-float"><span class="dvm-slab" aria-hidden="true">${SLAB}</span><span class="dvm-card"><span class="dvm-art dvm-cricket">${metalBadge('cricket', 120)}</span></span></span></button>
        <button class="dvm-p dvm-c" data-act="simUser" aria-label="501 in der Demo ansehen"><span class="dvm-float"><span class="dvm-slab" aria-hidden="true">${SLAB}</span><span class="dvm-card dvm-501">${metal501('')}</span></span></button>
        <button class="dvm-p dvm-r" data-act="simUser" aria-label="Turniere in der Demo ansehen"><span class="dvm-float"><span class="dvm-slab" aria-hidden="true">${SLAB}</span><span class="dvm-card"><span class="dvm-art">${bracketArt()}</span></span></span></button>
      </div>
      <p class="dvm-sub">Von schnellen Partyspielen über klassisches 501 bis hin zu kompletten 32er-Turnieren – jeder Modus, ein Board.</p>
    </section>

    <!-- Statistik: links die Doppel-Heatmap frontal leicht nach rechts gedreht; rechts „Deine Quote für jedes Doppel.“ in Bodoni Moda -->
    <section id="pr-stats" class="dvs ap-rev">
      <div class="dvs-stage">
        <div class="dvs-board" aria-hidden="true"><div class="dvs-float"><span class="dvs-slab">${DISC}</span><span class="dvs-face">${heatBoard(DEMO_FIELDS, null, DEMO_RATING)}</span></div><i class="dvs-shadow"></i></div>
        <h2 class="dvs-h"><span>Deine Quote</span><span>für <em class="dvs-red">jedes</em></span><span class="dvs-red">Doppel.</span></h2>
      </div>
      <p class="dvs-more">Und viele weitere Statistiken.</p>
    </section>

    <!-- Fließender Feature-Bereich im gleichen Obsidian-/Bodoni-Chrom-Stil: 30+ Partyspiele · Eigener Caller · Spiel gegen Freunde -->
    <section id="pr-features" class="dvf ap-rev">
      <div class="dvf-row">
        <div class="dvf-copy">
          <h3 class="dvf-h">30+ Partyspiele.</h3>
          <p class="dvf-p">Cricket, Shanghai, Killer, Fußball, Bob’s 27 und mehr – alles direkt spielbar.</p>
        </div>
        <div class="dvf-vis dvf-party" aria-hidden="true">
          ${[['cricket', 'Cricket'], ['shanghai', 'Shanghai'], ['killer', 'Killer'], ['football', 'Fußball'], ['bobs27', 'Bob’s 27'], ['atc', 'Around the Clock']].map(([id, name]) => `<div class="dvf-pt">${metalBadge(id, 46)}<span>${name}</span></div>`).join('')}
        </div>
      </div>

      <div class="dvf-row rev">
        <div class="dvf-copy">
          <h3 class="dvf-h">Sei dein eigener Caller.</h3>
          <p class="dvf-p">Nimm deine 180 auf – deine eigene Stimme ruft jeden Wurf an.</p>
        </div>
        <div class="dvf-vis dvf-caller" aria-hidden="true">
          <span class="dvf-micbig">${micArt()}</span>
        </div>
      </div>

      <div class="dvf-row">
        <div class="dvf-copy">
          <h3 class="dvf-h">Spiel gegen Freunde.</h3>
          <p class="dvf-p">Fordere deine Freunde live online heraus – jeder wirft an seinem eigenen Board, die App zählt in Echtzeit mit. Vergleicht eure Averages, Doppelquoten und Bestleistungen direkt im Profil.</p>
        </div>
        <div class="dvf-vis dvf-friends" aria-hidden="true">
          <div class="dvf-live"><i class="dvf-dot"></i><span>LIVE · 501 · FIRST TO 3 LEGS</span></div>
          <div class="dvf-board2">
            <div class="dvf-pl on"><span class="dvf-pn">DU</span><b class="dvf-pr rn" data-n="141">141</b><span class="dvf-plg">2 Legs · Ø 74,2</span></div>
            <div class="dvf-pl"><span class="dvf-pn">MAX</span><b class="dvf-pr rn" data-n="184">184</b><span class="dvf-plg">1 Leg · Ø 68,5</span></div>
          </div>
        </div>
      </div>
    </section>

    <section class="ap-tile ap-t-close ap-rev">
      <div class="ap-close-star" aria-hidden="true">${starSvg(44)}</div>
      <h2 class="ap-t-h">Kostenlos. Werbefrei.</h2>
      <p class="ap-t-sub">Ein Konto, alle Geräte.</p>
      <div class="ap-t-links"><button class="ap-pill" data-act="promoLogin">Kostenlos anmelden</button></div><button class="ap-demo-link" data-act="simUser">Demo ansehen ›</button>
    </section>

    <div class="ap-sticky" aria-hidden="false"><button class="ap-pill" data-act="promoLogin">Kostenlos anmelden</button></div>

    <footer class="ap-foot">
      <div class="ap-wrap">
        <div class="ap-foot-grid">
          <div class="ap-foot-brand">
            <span class="ap-foot-logo">${starSvg(14)} <b>Dartvader</b></span>
            <p class="ap-foot-desc">Darts-Scorer im Browser mit Kamera-Erkennung, Statistiken, Bots und über 30 Partyspielen. Kostenlos &amp; werbefrei.</p>
            <a class="ap-insta" href="https://www.instagram.com/dartvader.pro" target="_blank" rel="noopener noreferrer">${instaSvg()}<span>@dartvader.pro</span></a>
          </div>
          <div class="ap-foot-col">
            <h4>Produkt</h4>
            <button data-act="simUser">Live-Demo starten</button>
            <button data-act="promoLogin">Anmelden / Konto anlegen</button>
            <button data-act="lang" data-v="${lang === 'en' ? 'de' : 'en'}">${lang === 'en' ? 'Sprache: Deutsch' : 'Language: English'}</button>
          </div>
          <div class="ap-foot-col">
            <h4>Rechtliches</h4>
            <button data-act="legal" data-v="imprint">Impressum</button>
            <button data-act="legal" data-v="privacy">Datenschutz</button>
            <button data-act="legal" data-v="terms">Nutzungsbedingungen</button>
          </div>
          <div class="ap-foot-col">
            <h4>Community</h4>
            <a href="https://www.instagram.com/dartvader.pro" target="_blank" rel="noopener noreferrer">Instagram (@dartvader.pro)</a>
            <button data-act="legal" data-v="imprint">Kontakt</button>
          </div>
        </div>
        <div class="ap-foot-bot">
          <span>© 2026 Dartvader. Alle Rechte vorbehalten.</span>
          <div class="ap-foot-mini">
            <button data-act="legal" data-v="imprint">Impressum</button>
            <button data-act="legal" data-v="privacy">Datenschutz</button>
            <button data-act="legal" data-v="terms">Nutzungsbedingungen</button>
            <a href="https://www.instagram.com/dartvader.pro" target="_blank" rel="noopener noreferrer">Instagram</a>
          </div>
        </div>
      </div>
    </footer>
  </div>`;
}

/* Ruhige Apple-Scroll-Choreografie: Sektionen gleiten beim Erreichen des Viewports weich ins Bild */
let revObs = null;
const tilted = new WeakSet();
export function initPromoReveal(reduced = false) {
  const stage = document.querySelector('.stage.promo .dvm-stage');
  if (stage && !reduced && !tilted.has(stage) && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    tilted.add(stage);
    stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); stage.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); stage.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); });
    stage.addEventListener('pointerleave', () => { stage.style.setProperty('--mx', '0'); stage.style.setProperty('--my', '0'); });
  }
  const els = document.querySelectorAll('.stage.promo .ap-rev');
  if (!els.length) { revObs?.disconnect(); revObs = null; return; }
  if (reduced || typeof IntersectionObserver === 'undefined') {
    els.forEach((el) => el.classList.add('in'));
    return;
  }
  if (!revObs) {
    revObs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('in'); revObs?.unobserve(e.target); }
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  }
  const vh = window.innerHeight || 900;
  els.forEach((el) => {
    if (el.dataset.revNow || el.getBoundingClientRect().top < vh * 0.92) el.classList.add('in');
    else if (!el.classList.contains('in')) revObs.observe(el);
  });
}
