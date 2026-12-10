/* Produkt-Startseite (vor der Anmeldung), Klassen `.stage.promo.dv` / `.dv-*`.
   Ruhig und präzise statt Template-Glanz: League Gothic für Zahlen und Titel, Cinzel für Spielernamen,
   Bordeaux als einzige Akzentfarbe, Haarlinien statt Glas/Glow. Rechts im Hero ein bedienbares 501-Scoreboard
   (rechnet mit der echten Checkout-Tabelle aus checkout.js). Alle Texte deutsch – `translate()` in main.js übersetzt. */
import { S } from '../store.js';
import { route, label, POSS, BOGEYS } from '../checkout.js';
import { translate, tr as trText } from '../i18n.js';

/* Logo: zwei Flügel + roter Keil (kein Stern) */
export const dvMark = (size) => `<svg class="dv-mark" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" aria-hidden="true">
  <polygon points="2.5,3.5 8,3.5 11.2,15.5 11.2,21" fill="currentColor"/>
  <polygon points="21.5,3.5 16,3.5 12.8,15.5 12.8,21" fill="currentColor"/>
  <polygon points="10.4,3.5 13.6,3.5 12,11.5" fill="#b3243f"/>
</svg>`;
const instaSvg = () => `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>`;
const INSTA = 'https://www.instagram.com/dartvader.pro';

/* Offizielle Reihenfolge im Uhrzeigersinn, oben die 20 */
export const BOARD_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const pt = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return [+(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2)]; };

/* Feines Drahtschema der Scheibe hinter dem Hero (1px, kaum sichtbar) */
function heroWireSvg() {
  const circles = [16, 40, 206, 224, 326, 344, 378].map((r) => `<circle r="${r}" fill="none" stroke="rgba(238,240,243,0.085)" stroke-width="1"/>`).join('');
  let spokes = '';
  for (let i = 0; i < 20; i++) {
    const [x1, y1] = pt(40, i * 18 - 9), [x2, y2] = pt(344, i * 18 - 9);
    spokes += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(238,240,243,0.075)" stroke-width="1"/>`;
  }
  return `<svg viewBox="-390 -390 780 780" width="100%" height="100%" aria-hidden="true">${circles}${spokes}</svg>`;
}

/* Doppelquote je Feld (Beispielwerte), stärkstes Feld D16 */
const DBL_RATES = { 20: 0.37, 1: 0.14, 18: 0.24, 4: 0.21, 13: 0.16, 6: 0.19, 10: 0.34, 15: 0.11, 2: 0.22, 17: 0.13,
  3: 0.12, 19: 0.18, 7: 0.10, 16: 0.44, 8: 0.38, 11: 0.14, 14: 0.17, 9: 0.15, 12: 0.28, 5: 0.13 };
const rateColor = (r) => (r >= 0.4 ? '#eef0f3' : r >= 0.3 ? '#b3243f' : r >= 0.2 ? '#6e1429' : '#232329');
function heatmapSvg() {
  let paths = '', labels = '';
  BOARD_ORDER.forEach((num, i) => {
    const c = i * 18, rate = DBL_RATES[num];
    const [ox0, oy0] = pt(96, c - 8.4), [ox1, oy1] = pt(96, c + 8.4), [ix1, iy1] = pt(74, c + 8.4), [ix0, iy0] = pt(74, c - 8.4);
    paths += `<path d="M${ox0},${oy0} A96,96 0 0,1 ${ox1},${oy1} L${ix1},${iy1} A74,74 0 0,0 ${ix0},${iy0} Z" fill="${rateColor(rate)}"><title>D${num}: ${Math.round(rate * 100)} %</title></path>`;
    const [tx0, ty0] = pt(56, c - 8.4), [tx1, ty1] = pt(56, c + 8.4), [bx1, by1] = pt(49, c + 8.4), [bx0, by0] = pt(49, c - 8.4);
    paths += `<path d="M${tx0},${ty0} A56,56 0 0,1 ${tx1},${ty1} L${bx1},${by1} A49,49 0 0,0 ${bx0},${by0} Z" fill="#1b1b21"/>`;
    const [lx, ly] = pt(111, c), hi = [16, 20, 8, 10].includes(num);
    labels += `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central" font-size="${hi ? 9.5 : 8}" fill="${hi ? '#eef0f3' : '#656974'}">${num}</text>`;
  });
  return `<svg viewBox="-124 -124 248 248" role="img" aria-label="Doppelquote je Feld, stärkstes Feld D16 mit 44 Prozent">
    <circle r="70" fill="none" stroke="#1f1f26" stroke-width="1"/><circle r="15" fill="#1e1e25" stroke="#2c2c35" stroke-width="1"/><circle r="7" fill="#6e1429"/>
    ${paths}${labels}</svg>`;
}

/* Average-Verlauf der letzten 20 Matches, flach */
function avgChartSvg() {
  const vals = [65.1, 63.8, 66.4, 67.2, 64.9, 68.5, 67.1, 69.8, 68.4, 70.6, 69.2, 71.5, 73.1, 70.4, 72.8, 74.2, 76.8, 73.5, 71.9, 72.04];
  const W = 460, H = 220, L = 32, R = 12, T = 16, B = 18, lo = 58, hi = 80, n = vals.length;
  const x = (i) => L + (i / (n - 1)) * (W - L - R), y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const grid = [60, 65, 70, 75, 80].map((g) => `<line x1="${L}" y1="${y(g).toFixed(1)}" x2="${W - R}" y2="${y(g).toFixed(1)}" stroke="#222229" stroke-width="1"/>
    <text x="${L - 8}" y="${y(g).toFixed(1)}" text-anchor="end" dominant-baseline="central" font-size="10" fill="#686c77">${g}</text>`).join('');
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  const area = `M${x(0).toFixed(1)},${H - B} L${pts.join(' L')} L${x(n - 1).toFixed(1)},${H - B} Z`;
  const dots = vals.map((v, i) => (i === n - 1
    ? `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4.2" fill="#eef0f3" stroke="#b3243f" stroke-width="2"/>`
    : `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.3" fill="#b3243f"/>`)).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average-Verlauf über 20 Matches von 65,1 auf 72,04">
    ${grid}<path d="${area}" fill="rgba(179,36,63,0.12)"/>
    <polyline points="${pts.join(' ')}" fill="none" stroke="#b3243f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>`;
}

/* ---------- Hero-Scoreboard: 501 Double Out, zwei Spieler, Summen-Eingabe ---------- */
const QUICK = [41, 45, 60, 81, 100, 141];
const start = () => ({
  turn: 0, input: '', note: '', bad: false,
  players: [{ name: 'LASSE', score: 141, scored: 360, darts: 15, last: 100 }, { name: 'MARCO', score: 174, scored: 327, darts: 15, last: 60 }],
});
let sb = start();
let sbTimer = 0;

const fmtAvg = (p) => ((p.scored / Math.max(1, p.darts)) * 3).toFixed(1).replace('.', ',');
const dartName = (d) => label(d).replace(/^S/, '');
/** Checkout-Anzeige für einen Rest: Weg aus der echten Tabelle, sonst „Kein Finish“ */
export function sbCheckout(rest) {
  const r = rest >= 2 && rest <= 170 && !BOGEYS.includes(rest) ? route(rest, 3) : null;
  return r ? r.map(dartName) : null;
}
/** Eine Aufnahme anwenden (reine Logik, ohne DOM). Gibt den neuen Zustand zurück; `done` = Leg gecheckt. */
export function sbApply(state, value) {
  const st = structuredClone(state), n = Number(value);
  st.input = ''; st.bad = false; st.note = '';
  if (!Number.isInteger(n) || n < 0 || n > 180 || !POSS.has(n)) { st.note = `${n} GEHT NICHT MIT 3 DARTS`; st.bad = true; return st; }
  const p = st.players[st.turn], next = p.score - n;
  p.darts += 3;
  if (next === 0 && sbCheckout(p.score)) {
    p.score = 0; p.scored += n; p.last = n; st.note = `GAME SHOT · ${p.name} CHECKT ${n}`; st.done = true;
    return st;
  }
  if (next < 2) { p.last = 0; st.note = `BUST · ${p.name} BLEIBT AUF ${p.score}`; st.bad = true; }
  else { p.score = next; p.scored += n; p.last = n; }
  st.turn = 1 - st.turn;
  return st;
}

const tr = (s) => (S.prefs.lang === 'en' ? trText(s) : s);
function coHtml(rest) {
  const co = sbCheckout(rest);
  return co ? co.map((d) => `<span>${d}</span>`).join('') : '<span>Kein Finish</span>';
}
function playerCard(p, i) {
  const co = sbCheckout(p.score);
  return `<div class="dv-sbp${sb.turn === i && !sb.done ? ' is-active' : ''}" data-i="${i}">
    <div class="dv-sbp-top"><span class="dv-sbp-name">${p.name}</span><span class="dv-pips" aria-label="1 Leg gewonnen"><i class="is-won"></i><i></i><i></i></span></div>
    <div class="dv-sbp-score">${p.score}</div>
    <div class="dv-sbp-co${co ? '' : ' dv-sbp-co-empty'}">${coHtml(p.score)}</div>
    <div class="dv-sbp-stats"><span>Ø <b>${fmtAvg(p)}</b></span><span>LETZTE <b>${p.last}</b></span><span>DOPPEL <b>${i ? '28 %' : '36 %'}</b></span></div>
  </div>`;
}
const sbLabel = () => sb.note || `${sb.players[sb.turn].name} AM OCHE`;

/* Nach einer Eingabe nur das Scoreboard neu malen (nicht die ganze App) */
function paintBoard(root) {
  const cards = root.querySelector('.dv-sb-players');
  if (!cards) return;
  cards.innerHTML = translate(sb.players.map(playerCard).join(''), S.prefs.lang === 'en' ? 'en' : 'de');
  const who = root.querySelector('.dv-sb-entry-who');
  who.textContent = tr(sbLabel());
  who.classList.toggle('is-bust', sb.bad);
  root.querySelector('.dv-sb-entry-val').textContent = sb.input || '0';
}
function submit(root, v) {
  clearTimeout(sbTimer);
  sb = sbApply(sb, v);
  paintBoard(root);
  if (sb.done) sbTimer = setTimeout(() => { sb = start(); const r = document.querySelector('.stage.promo.dv .dv-sb'); if (r) paintBoard(r); }, 1800);
}
function onBoardClick(e) {
  const root = e.currentTarget, b = e.target.closest('button');
  if (!b) return;
  if (b.classList.contains('dv-sb-reset')) { clearTimeout(sbTimer); sb = start(); paintBoard(root); return; }
  if (sb.done) return;
  if (b.dataset.q) { submit(root, b.dataset.q); return; }
  const k = b.dataset.k;
  if (!k) return;
  if (k === 'back') { sb.input = sb.input.slice(0, -1); sb.note = ''; sb.bad = false; }
  else if (k === 'ok') { submit(root, sb.input || '0'); return; }
  else if (sb.input.length < 3) {
    const c = (sb.input + k).replace(/^0+(\d)/, '$1');
    if (Number(c) <= 180) { sb.input = c; sb.note = ''; sb.bad = false; }
  }
  paintBoard(root);
}

function scoreboard() {
  return `<div class="dv-sb" role="region" aria-label="Interaktive 501-Scoreboard-Vorschau">
    <div class="dv-sb-turn" aria-hidden="true"></div>
    <div class="dv-sb-bar"><span class="dv-sb-mode">501 · DOUBLE OUT</span>
      <span class="dv-sb-meta-right"><span>FIRST TO 3</span><button type="button" class="dv-sb-reset" title="Leg zurücksetzen" aria-label="Leg zurücksetzen">↺</button></span></div>
    <div class="dv-sb-players">${sb.players.map(playerCard).join('')}</div>
    <div class="dv-sb-entry"><span class="dv-sb-entry-who${sb.bad ? ' is-bust' : ''}">${sbLabel()}</span><span class="dv-sb-entry-val">${sb.input || '0'}</span></div>
    <div class="dv-sb-quick" aria-label="Schnellwerte">${QUICK.map((q) => `<button type="button" data-q="${q}">${q}</button>`).join('')}</div>
    <div class="dv-sb-keys" aria-label="Ziffernblock">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<button type="button" data-k="${k}">${k}</button>`).join('')}<button type="button" class="dv-key-muted" data-k="back" aria-label="Löschen">⌫</button><button type="button" data-k="0">0</button><button type="button" class="dv-key-ok" data-k="ok">OK</button></div>
  </div>`;
}

const LEDGER = [['Average', '72,04'], ['First 9', '81,45'], ['Doppelquote', '33 %'], ['Höchstes Checkout', '141'], ['Bestes Leg', '15 Darts'], ['Darts pro Checkout', '3,2'],
  ['Erster Versuch', '31 %'], ['Checkout 2–40', '57 %'], ['Doppel gestellt', '84 %'], ['High Finish (3 Darts)', '22 %'], ['Break-Quote', '38 %'], ['Entscheidungsleg', '+4,8']];

export function promoView() {
  const lang = S.prefs.lang === 'en' ? 'en' : 'de';
  const nav = [['pr-cam', 'Kamera'], ['pr-stats', 'Statistiken'], ['pr-modes', 'Spielmodi'], ['pr-faq', 'FAQ']];
  return `<div class="stage promo dv" id="pr-top">
    <div class="dv-grain" aria-hidden="true"></div>
    <header class="dv-nav"><div class="dv-wrap dv-nav-in">
      <button type="button" class="dv-brand" data-act="promoJump" data-v="pr-top" aria-label="DartVader Startseite">${dvMark(20)}<span class="dv-wordmark">DARTVADER</span></button>
      <nav class="dv-links" aria-label="Bereiche">${nav.map(([id, t]) => `<button type="button" data-act="promoJump" data-v="${id}">${t}</button>`).join('')}</nav>
      <div class="dv-nav-act"><button type="button" class="dv-btn-ghost" data-act="simUser">Demo ansehen</button><button type="button" class="dv-btn-primary dv-btn-sm" data-act="promoLogin">Anmelden</button></div>
    </div></header>

    <main>
      <section class="dv-hero">
        <div class="dv-hero-wire" aria-hidden="true">${heroWireSvg()}</div>
        <div class="dv-wrap dv-hero-grid">
          <div class="dv-hero-copy">
            <p class="dv-kicker">Browser-App · Ohne Download</p>
            <h1 class="dv-h1">Darts auf<br><span class="dv-nowrap">Profi-Niveau</span></h1>
            <p class="dv-lead">Scoren per Tipp, Stimme oder Handy-Kamera. Mit echten Checkout-Daten, realistischen Bots und über 30 Partyspielen – kostenlos und werbefrei.</p>
            <div class="dv-hero-actions"><button type="button" class="dv-btn-primary" data-act="promoLogin">Kostenlos anmelden</button><button type="button" class="dv-btn-outline" data-act="simUser">Live-Demo starten</button></div>
            <dl class="dv-hero-meta">
              <div><dt>Preis</dt><dd>0 € · Kein Abo</dd></div>
              <div><dt>Geräte</dt><dd>Handy, Tablet &amp; PC</dd></div>
              <div><dt>Kamera</dt><dd>Optional, kein Spezialboard</dd></div>
            </dl>
          </div>
          <div class="dv-hero-board-col">
            ${scoreboard()}
            <div class="dv-sb-foot"><span>Echte Bedienlogik – tipp eine Aufnahme ein</span><button type="button" class="dv-inline-link" data-act="simUser">Vollbild-Demo →</button></div>
          </div>
        </div>
      </section>

      <section id="pr-cam" class="dv-sec"><div class="dv-wrap dv-cam-grid">
        <div class="dv-cam-copy">
          <p class="dv-index">01 / Kamera-Erkennung</p>
          <h2 class="dv-h2">Handy ans Board,<br>Tablet zählt mit</h2>
          <p class="dv-body">Ein Smartphone filmt dein normales Sisal-Board. DartVader erkennt jeden Treffer und schickt ihn direkt an dein Tablet oder deinen Laptop – ohne teures Spezialboard. Steckt ein Pfeil verdeckt, korrigierst du ihn mit einem Tipp.</p>
          <dl class="dv-spec-list">
            <div><dt>Setup</dt><dd>Jedes reguläre Sisal-Board + beliebiges Handy</dd></div>
            <div><dt>Live-Sync</dt><dd>Automatische Übertragung auf Tablet, PC oder TV</dd></div>
            <div><dt>Kontrolle</dt><dd>Jede Aufnahme jederzeit manuell korrigierbar</dd></div>
          </dl>
        </div>
        <div class="dv-cam-stage">
          <figure class="dv-cam-feed">
            <img src="assets/promo/board-cam.jpg" alt="Kamerabild eines Sisal-Dartboards während der Treffererkennung" width="450" height="800" loading="lazy" decoding="async">
            <div class="dv-cam-reticle" aria-hidden="true"><i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i></div>
            <div class="dv-cam-badge"><i class="dv-rec-dot" aria-hidden="true"></i><span>LIVE · KAMERA 1</span></div>
            <figcaption>1 · Handy filmt das Board</figcaption>
          </figure>
          <div class="dv-cam-dock" aria-label="Live-Auswertung auf dem Tablet">
            <div class="dv-cam-dock-head"><span>SYNC · TABLET</span><span class="dv-cam-status">VERBUNDEN</span></div>
            <div class="dv-cam-rest"><small>REST</small><strong>81</strong><span class="dv-cam-hint">Vorschlag: T19 · D12</span></div>
            <div class="dv-cam-darts">
              <div class="dv-dart-slot is-hit"><small>DART 1</small><b>T20</b><span>60</span></div>
              <div class="dv-dart-slot"><small>DART 2</small><b>–</b><span>bereit</span></div>
              <div class="dv-dart-slot"><small>DART 3</small><b>–</b><span>bereit</span></div>
            </div>
            <div class="dv-cam-dock-foot"><span>2 · Tablet zählt automatisch</span><span>Tipp zum Korrigieren</span></div>
          </div>
        </div>
      </div></section>

      <section id="pr-stats" class="dv-sec dv-sec-alt"><div class="dv-wrap">
        <div class="dv-sec-head">
          <div><p class="dv-index">02 / Statistiken</p><h2 class="dv-h2">Zahlen, die zeigen,<br>wo du Legs gewinnst</h2></div>
          <p class="dv-sec-note">Automatisch aus jedem Match berechnet – von deiner Doppelquote auf jedem einzelnen Feld bis zu Entscheidungslegs unter Druck.</p>
        </div>
        <div class="dv-charts">
          <article class="dv-panel">
            <div class="dv-panel-head"><div><h3>Doppelquote pro Feld</h3><p>Letzte 184 gespeicherte Spiele</p></div><div class="dv-panel-kpi"><strong>D16</strong><span>44 % Quote</span></div></div>
            <div class="dv-hm-box">${heatmapSvg()}</div>
            <div class="dv-hm-legend" aria-label="Legende Trefferquote">
              <span><i style="background:#232329"></i>&lt; 20 %</span><span><i style="background:#6e1429"></i>20–30 %</span><span><i style="background:#b3243f"></i>30–40 %</span><span><i style="background:#eef0f3"></i>40 %+</span>
            </div>
          </article>
          <article class="dv-panel">
            <div class="dv-panel-head"><div><h3>Average-Verlauf</h3><p>3-Dart-Schnitt der letzten 20 Matches</p></div><div class="dv-panel-kpi"><strong>72,04</strong><span class="is-pos">+4,8 Trend</span></div></div>
            <div class="dv-line-box">${avgChartSvg()}</div>
            <div class="dv-line-foot"><span>Match #165 · 65,1</span><span>Bestwert · 76,8</span><span>Aktuell · 72,04</span></div>
          </article>
        </div>
        <dl class="dv-ledger" aria-label="Wichtigste Kennzahlen">${LEDGER.map(([k, v]) => `<div><dt>${k}</dt><dd${k === 'Entscheidungsleg' ? ' class="is-accent"' : ''}>${v}</dd></div>`).join('')}</dl>
        <p class="dv-ledger-more">Außerdem enthalten: 180er, 140+, 100+, Triple im Finish, Inside/Outside-Quote, Aufnahmen-Verteilung, Zuerst im Finish, Comebacks, Matchdart-Nerven und deine komplette Match-Historie.</p>
      </div></section>

      <section id="pr-modes" class="dv-sec"><div class="dv-wrap">
        <div class="dv-sec-head"><div><p class="dv-index">03 / Spielmodi &amp; Extras</p><h2 class="dv-h2">Alles drin für Solo,<br>Training und Abendrunde</h2></div></div>
        <ol class="dv-feature-rows">
          <li class="dv-frow">
            <div class="dv-frow-title"><span>01</span><h3>Mikrofon &amp; Caller</h3></div>
            <p class="dv-frow-desc">Punkte einfach laut ansagen – die Hände bleiben an den Pfeilen. Auf Wunsch nimmst du deine eigene Stimme als Caller auf.</p>
            <div class="dv-specimen dv-spec-voice" aria-hidden="true">
              <div class="dv-bars">${[28, 56, 92, 68, 44, 82, 36].map((h) => `<i style="height:${h}%"></i>`).join('')}</div>
              <span class="dv-voice-quote">„Hundertachtzig“</span><strong class="dv-voice-num">180</strong>
            </div>
          </li>
          <li class="dv-frow">
            <div class="dv-frow-title"><span>02</span><h3>30+ Partyspiele</h3></div>
            <p class="dv-frow-desc">Vom präzisen Doppel-Training bis zur vollen Runde am Wochenende – alle Regeln und Punkte direkt geführt.</p>
            <div class="dv-specimen dv-spec-games">${['Cricket', 'Shanghai', 'Killer', 'Bob’s 27', 'Golf', 'Halve It', 'ATC'].map((g) => `<span>${g}</span>`).join('')}<span class="is-more">+24</span></div>
          </li>
          <li class="dv-frow">
            <div class="dv-frow-title"><span>03</span><h3>Bots von Ø 30 bis 100</h3></div>
            <p class="dv-frow-desc">Trainiere gegen abgestufte Gegner mit realistischen Aufnahmen und Finish-Versuchen – exakt auf deinem Niveau.</p>
            <div class="dv-specimen dv-spec-bots"><div><b>Ø 35</b><span>Start</span></div><div><b>Ø 55</b><span>Liga</span></div><div><b>Ø 75</b><span>Verein</span></div><div class="is-top"><b>Ø 100</b><span>Obsidian</span></div></div>
          </li>
          <li class="dv-frow">
            <div class="dv-frow-title"><span>04</span><h3>Online mit Freunden</h3></div>
            <p class="dv-frow-desc">Live gegeneinander spielen, Legs synchron verfolgen und eure Statistiken über alle Duelle hinweg vergleichen.</p>
            <div class="dv-specimen dv-spec-online" aria-hidden="true"><span class="dv-ol-name">DU</span><strong class="dv-ol-score">2 : 1</strong><span class="dv-ol-name">TIM</span><span class="dv-ol-tag"><i></i>LIVE</span></div>
          </li>
        </ol>
      </div></section>

      <section id="pr-faq" class="dv-sec dv-sec-alt"><div class="dv-wrap dv-faq-grid">
        <div><p class="dv-index">04 / Fragen</p><h2 class="dv-h2">Kurz gefragt</h2><p class="dv-body dv-faq-sub">Noch etwas offen? Schreib einfach über Instagram oder direkt über den Kontakt im Impressum.</p></div>
        <dl class="dv-faq-list">
          <div><dt>Was kostet DartVader?</dt><dd>Nichts. Keine Werbung, kein Abo.</dd></div>
          <div><dt>Brauche ich eine Kamera?</dt><dd>Nein. Tippen geht immer – die Kamera ist ein Extra mit deinem Handy.</dd></div>
          <div><dt>Was passiert mit meinen Daten?</dt><dd>Sie gehören dir: gesichert in deinem Konto, nie weitergegeben.</dd></div>
        </dl>
      </div></section>

      <section class="dv-close"><div class="dv-wrap"><div class="dv-close-box">
        <div><h2 class="dv-h2">Kostenlos. Werbefrei.</h2><p class="dv-body">Ein Konto, alle Geräte. In Sekunden spielbereit.</p></div>
        <div class="dv-hero-actions"><button type="button" class="dv-btn-primary" data-act="promoLogin">Kostenlos anmelden</button><button type="button" class="dv-btn-outline" data-act="simUser">Demo ansehen</button></div>
      </div></div></section>
    </main>

    <footer class="dv-foot">
      <div class="dv-wrap dv-foot-grid">
        <div class="dv-foot-brand">
          <span class="dv-brand">${dvMark(16)}<b class="dv-wordmark">DARTVADER</b></span>
          <p class="dv-foot-desc">Darts-Scorer im Browser mit Kamera-Erkennung, Statistiken, Bots und über 30 Partyspielen. Kostenlos &amp; werbefrei.</p>
          <a class="dv-insta" href="${INSTA}" target="_blank" rel="noopener noreferrer">${instaSvg()}<span>@dartvader.pro</span></a>
        </div>
        <div class="dv-foot-col"><h4>Produkt</h4>
          <button type="button" data-act="simUser">Live-Demo starten</button>
          <button type="button" data-act="promoLogin">Anmelden / Konto anlegen</button>
          <button type="button" data-act="lang" data-v="${lang === 'en' ? 'de' : 'en'}">${lang === 'en' ? 'Sprache: Deutsch' : 'Language: English'}</button>
        </div>
        <div class="dv-foot-col"><h4>Rechtliches</h4>
          <button type="button" data-act="legal" data-v="imprint">Impressum</button>
          <button type="button" data-act="legal" data-v="privacy">Datenschutz</button>
          <button type="button" data-act="legal" data-v="terms">Nutzungsbedingungen</button>
        </div>
        <div class="dv-foot-col"><h4>Community</h4>
          <a href="${INSTA}" target="_blank" rel="noopener noreferrer">Instagram (@dartvader.pro)</a>
          <button type="button" data-act="legal" data-v="imprint">Kontakt</button>
        </div>
      </div>
      <div class="dv-wrap dv-foot-bot">
        <span>© 2026 DartVader. Alle Rechte vorbehalten.</span>
        <div class="dv-foot-mini">
          <button type="button" data-act="legal" data-v="imprint">Impressum</button>
          <button type="button" data-act="legal" data-v="privacy">Datenschutz</button>
          <button type="button" data-act="legal" data-v="terms">Nutzungsbedingungen</button>
          <a href="${INSTA}" target="_blank" rel="noopener noreferrer">Instagram</a>
        </div>
      </div>
    </footer>
  </div>`;
}

/* Nach jedem render(): Scoreboard-Listener genau einmal pro Element binden. morph() lässt das Element stehen
   (dann bleibt der Listener); nach Demo ↔ Startseite ist es ein neues Element und wird neu gebunden. */
const bound = new WeakSet();
export function initPromoReveal() {
  const board = document.querySelector('.stage.promo.dv .dv-sb');
  if (!board || bound.has(board)) return;
  bound.add(board);
  board.addEventListener('click', onBoardClick);
}
