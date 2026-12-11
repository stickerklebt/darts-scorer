/* Produkt-Startseite (Apple-Produktseiten-Ästhetik für Dartvader):
   Schwebendes iPad im dunklen Studio-Raum mit dem echten PLAY-Reiter, ruhige Statements,
   schlanke Kamera-Sektion, Statistik-Statement + interaktive Bühne, schlichte Freunde-Sektion,
   offizieller Website-Footer inkl. Instagram @dartvader.pro. */
import { S, ui } from '../store.js';
import { renderDart } from './dartart.js';
import { metalBadge } from './svg.js';
import { metal501 } from './metal501.js';
import { realBoard } from './board.js';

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
    <div class="st3-spin">${layers}</div><i class="st3-glow"></i></div>`;
}
/** Hintergrund des Heros: feine Ringe und Segmentlinien wie ein Dartboard, silbern, fast unsichtbar */
function heroRings() {
  const spokes = Array.from({ length: 20 }, (_, i) => { const a = ((i * 18 + 9) * Math.PI) / 180; return `<path d="M${(500 + 120 * Math.sin(a)).toFixed(1)} ${(500 - 120 * Math.cos(a)).toFixed(1)}L${(500 + 470 * Math.sin(a)).toFixed(1)} ${(500 - 470 * Math.cos(a)).toFixed(1)}"/>`; }).join('');
  return `<svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="hrF" cx=".5" cy=".5" r=".5"><stop offset=".15" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="hrM"><rect width="1000" height="1000" fill="url(#hrF)"/></mask></defs>
    <g mask="url(#hrM)" fill="none" stroke="#c9ced5" stroke-width="1"><circle cx="500" cy="500" r="470"/><circle cx="500" cy="500" r="430"/><circle cx="500" cy="500" r="300"/><circle cx="500" cy="500" r="262"/><circle cx="500" cy="500" r="120"/>${spokes}</g></svg>`;
}
const CHROME_STOPS = '<stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#d5d9df"/><stop offset=".48" stop-color="#7f858e"/><stop offset=".56" stop-color="#ffffff"/><stop offset=".78" stop-color="#a9aeb6"/><stop offset="1" stop-color="#eef0f3"/>';
/** Partyspiele: zwei gekreuzte Darts (Chrom), in der Mitte ein kleiner Funke */
function partyArt() {
  // Dart waagerecht: Spitze rechts, Barrel, Schaft, Flight links – dann gedreht
  const dart = (rot) => `<g transform="rotate(${rot} 60 60)"><path d="M100 60 L84 60" stroke="url(#paG)" stroke-width="2" stroke-linecap="round"/><rect x="58" y="55.5" width="27" height="9" rx="4" fill="url(#paG)"/>
    <path d="M58 60 L38 60" stroke="url(#paG)" stroke-width="3.2"/><path d="M40 60 L18 46 L24 60 L18 74 Z" fill="url(#paG)"/><path d="M62 57.5 h20" stroke="#ffffff" stroke-opacity=".7" stroke-width="1"/></g>`;
  return `<svg viewBox="0 0 120 120"><defs><linearGradient id="paG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="120" y2="120">${CHROME_STOPS}</linearGradient></defs>${dart(-45)}${dart(-135)}
    <path d="M60 50 C61 57 63 59 70 60 C63 61 61 63 60 70 C59 63 57 61 50 60 C57 59 59 57 60 50Z" fill="#ffffff"/><circle cx="60" cy="60" r="11" fill="#ffffff" opacity=".12"/></svg>`;
}
/** Turniere: Turnierbaum (8 → 4 → 2 → 1), Chrom, mit hellem Siegerpunkt */
function bracketArt() {
  const L = [];
  for (let i = 0; i < 4; i++) { const y1 = 14 + i * 26, y2 = y1 + 13; L.push(`M8 ${y1}H30V${y2}H8M30 ${y1 + 6.5}H44`); }
  for (let i = 0; i < 2; i++) { const y1 = 20.5 + i * 52, y2 = y1 + 26; L.push(`M44 ${y1}H62V${y2}H44M62 ${y1 + 13}H78`); }
  L.push('M78 33.5H94V85.5H78M94 59.5H110');
  return `<svg viewBox="0 0 120 120"><defs><linearGradient id="brG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="120" y2="120">${CHROME_STOPS}</linearGradient></defs>
    <path d="${L.join('')}" fill="none" stroke="url(#brG)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="110" cy="59.5" r="5" fill="#ffffff"/><circle cx="110" cy="59.5" r="10" fill="#ffffff" opacity=".18"/></svg>`;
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
    <!-- Hero wie ein Plakat: riesig „THROW LIKE A PRO.“ in Chrom, dazwischen ein 3D-Chromstern, dahinter feine Dartboard-Ringe aus Silber -->
    <section id="pr-top" class="dvh">
      <div class="dvh-rings" aria-hidden="true">${heroRings()}</div>
      <div class="dvh-mid">
      <h1 class="dvh-word" aria-label="Throw like a pro."><span class="dvh-ln" style="--i:0" aria-hidden="true"><span>Throw like</span></span><span class="dvh-ln" style="--i:1" aria-hidden="true"><span>a pro.</span></span></h1>
      <div class="dvh-icon" aria-hidden="true"><div class="dvh-bob">${star3d()}</div><i class="dvh-shadow"></i></div>
      </div>
      <div class="dvh-foot"><button class="ap-pill dvh-cta" data-act="promoLogin">Kostenlos anmelden</button></div>
      <i class="dvh-scroll" aria-hidden="true"></i>
    </section>

    <!-- Drei Spielarten als schwebende Karten im Raum (links Partyspiele, Mitte 501, rechts Turniere), neigen sich langsam und folgen der Maus -->
    <section id="pr-modes" class="dvm ap-rev">
      <h2 class="dvm-h">Wähl dein Spiel.</h2>
      <div class="dvm-stage">
        <button class="dvm-p dvm-l" data-act="simUser" aria-label="Partyspiele in der Demo ansehen"><span class="dvm-float"><span class="dvm-slab" aria-hidden="true">${SLAB}</span><span class="dvm-card"><span class="dvm-art">${partyArt()}</span><b class="dvm-name">Partyspiele</b></span></span></button>
        <button class="dvm-p dvm-c" data-act="simUser" aria-label="501 in der Demo ansehen"><span class="dvm-float"><span class="dvm-slab" aria-hidden="true">${SLAB}</span><span class="dvm-card dvm-501">${metal501('Klassisch')}</span></span></button>
        <button class="dvm-p dvm-r" data-act="simUser" aria-label="Turniere in der Demo ansehen"><span class="dvm-float"><span class="dvm-slab" aria-hidden="true">${SLAB}</span><span class="dvm-card"><span class="dvm-art">${bracketArt()}</span><b class="dvm-name">Turniere</b></span></span></button>
      </div>
      <i class="dvm-scroll" aria-hidden="true"></i>
    </section>

    <section id="pr-cam" class="ap-tile ap-rev">
      <h2 class="ap-t-h">Kamera-Erkennung.</h2>
      <div class="ap-t-vis">
        <!-- Handy filmt das echte Board (Foto) → Tablet zählt -->
        <ol class="ap-steps">
          <li class="ap-step">
            <div class="ap-dev ap-dev-phone ap-dev-cam" aria-hidden="true">
              <img src="assets/promo/board-cam.jpg" alt="" width="450" height="800" loading="lazy" decoding="async">
              <i class="ap-dev-lens"></i><i class="ap-cam-frame"></i><i class="ap-cam-hit"></i><i class="ap-cam-rec">REC</i>
            </div>
            <b>Handy filmt das Board</b>
          </li>
          <li class="ap-step-link" aria-hidden="true"><span></span><span></span></li>
          <li class="ap-step">
            <div class="ap-dev ap-dev-tab" aria-hidden="true"><div class="ap-dev-scr"><small>Rest</small><strong>81</strong><span>T20 · 60</span></div></div>
            <b>Tablet zählt automatisch</b>
          </li>
        </ol>
      </div>
    </section>

    <section id="pr-stats" class="ap-tile ap-t-alt ap-rev">
      <h2 class="ap-t-h">Statistiken, die coachen.</h2>
      <div class="ap-t-vis ap-t-duo">
        <div class="ap-hm-wrap">${heatmapPreviewSvg()}<p class="ap-vis-cap">Für jedes Doppel deine Quote.</p></div>
        <div class="ap-t-co ap-avgline">${avgLinePreviewSvg()}<p class="ap-vis-cap">Dein Average – Spiel für Spiel nach oben.</p></div>
      </div>
      <!-- Die ganze Bandbreite: zwei Laufbänder mit allem, was der Statistik-Reiter misst -->
      <h3 class="ap-wall-h">Und das ist erst der Anfang.</h3>
      <div class="ap-wall" aria-label="Alle Statistiken">
        ${STAT_ROWS.map((row, k) => `<div class="ap-wall-row ${k % 2 ? 'rev' : ''}"><div class="ap-wall-track">${[...row, ...row].map(([v, l]) => `<span class="ap-chip"><b>${v}</b>${l}</span>`).join('')}</div></div>`).join('')}
      </div>
    </section>

    <section id="pr-modes" class="ap-grid ap-rev">
      <div class="ap-tile sm"><h3 class="ap-t-h">Mikrofon &amp; Caller.</h3><p class="ap-t-sub">Punkte ansagen. Deine Stimme als Caller.</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>ANGESAGT</small><b class="ap-ph-n">180</b><b class="ap-ph-refl">180</b><span class="ap-ph-foot">Hundertachtzig!</span></div></div></div>
      <div class="ap-tile sm ap-t-alt"><h3 class="ap-t-h">30+ Partyspiele.</h3><p class="ap-t-sub">Cricket, Shanghai, Killer, Bob’s 27 …</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>PARTYSPIELE</small><b class="ap-ph-n">30+</b><b class="ap-ph-refl">30+</b><span class="ap-ph-foot">Cricket · Killer · Golf</span></div></div></div>
      <div class="ap-tile sm ap-t-alt"><h3 class="ap-t-h">Bots von Ø 30 bis 100.</h3><p class="ap-t-sub">Ein Gegner für jede Stärke.</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>BOT</small><b class="ap-ph-n">Ø 100</b><b class="ap-ph-refl">Ø 100</b><span class="ap-ph-foot">Der Obsidian</span></div></div></div>
      <div class="ap-tile sm"><h3 class="ap-t-h">Online mit Freunden.</h3><p class="ap-t-sub">Statistiken vergleichen, live gegeneinander spielen.</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>ONLINE</small><b class="ap-ph-n">2 : 1</b><b class="ap-ph-refl">2 : 1</b><span class="ap-ph-foot">Legs · live</span></div></div></div>
    </section>

    <section class="ap-tile ap-t-alt ap-faq ap-rev">
      <h2 class="ap-t-h">Kurz gefragt.</h2>
      <dl class="ap-faq-l">
        <div><dt>Was kostet Dartvader?</dt><dd>Nichts. Keine Werbung, kein Abo.</dd></div>
        <div><dt>Brauche ich eine Kamera?</dt><dd>Nein. Tippen geht immer – die Kamera ist ein Extra mit deinem Handy.</dd></div>
        <div><dt>Was passiert mit meinen Daten?</dt><dd>Sie gehören dir: gesichert in deinem Konto, nie weitergegeben.</dd></div>
      </dl>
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
