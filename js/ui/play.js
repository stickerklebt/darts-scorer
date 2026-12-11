/* Tabs (Spielen · Statistik · Freunde) und Tab „Spielen“. Die Anmeldung steht in ui/auth.js. */
import { S, ui } from '../store.js';
import { GAMES } from '../games.js';
import { esc, fmt, pcVars, matchSummary } from './common.js';
import { incomingCount } from './friends.js';
import { link } from '../camera-link.js';
import { partyTiles, partyInfo } from '../partygames.js';
import { tileArt } from './partybrowse.js';
import { metal501, METAL_STOPS } from './metal501.js';
import { cornerOrnament, badge, metalBadge, stars, icon, heroArt, fuse, sparkles, MODE_COLORS } from './svg.js';

const PLAY_BRACKET = (() => {
  const STAR_D = 'M100 8 C103 70 130 97 192 100 C130 103 103 130 100 192 C97 130 70 103 8 100 C70 97 97 70 100 8Z';
  const side = (m) => {
    const X = (x) => (m === 1 ? x : 120 - x);
    let d = '';
    [26, 50, 70, 94].forEach((y, i) => { if (i % 2 === 0) { const y2 = [26, 50, 70, 94][i + 1], ym = (y + y2) / 2; d += `M${X(6)} ${y}H${X(20)}Q${X(26)} ${y} ${X(26)} ${y + 6}V${y2 - 6}Q${X(26)} ${y2} ${X(20)} ${y2}H${X(6)}M${X(26)} ${ym}H${X(36)}`; } });
    return d + `M${X(36)} 38V82M${X(36)} 60H${X(48)}`;
  };
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="plBrG" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="120" y2="110">${METAL_STOPS}</linearGradient></defs>
    <path d="${side(1)}${side(-1)}" fill="none" stroke="url(#plBrG)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
    ${[26, 50, 70, 94].map((y) => `<circle cx="6" cy="${y}" r="2.6" fill="url(#plBrG)"/><circle cx="114" cy="${y}" r="2.6" fill="url(#plBrG)"/>`).join('')}
    <path d="${STAR_D}" transform="translate(60 60) scale(.085) translate(-100 -100)" fill="url(#plBrG)"/></svg>`;
})();

export const TABS = ['play', 'stats', 'friends'];
export const tabIndex = () => Math.max(0, TABS.indexOf(S.tab));

export function tabsBar() {
  const i = tabIndex(), n = incomingCount();
  // Symbole aus Chrom: Strich mit Silber-Verlauf (gemeinsamer Verlauf #tabChrome im unsichtbaren SVG)
  const ic = (k) => icon(k, 2).replace(/currentColor/g, 'url(#tabChrome)');
  return `<nav class="tabs"><svg class="tab-defs" width="0" height="0" aria-hidden="true"><defs><linearGradient id="tabChrome" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22">
    <stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#d5d9df"/><stop offset=".46" stop-color="#7f858e"/><stop offset=".56" stop-color="#ffffff"/><stop offset=".74" stop-color="#a9aeb6"/><stop offset="1" stop-color="#f4f6f8"/></linearGradient></defs></svg><div class="tabs-in">
    <button class="tab noic ${i === 0 ? 'on' : ''}" data-act="tab" data-v="play"><span>Play</span></button>
    <button class="tab noic ${i === 1 ? 'on' : ''}" data-act="tab" data-v="stats"><span>Stats</span></button>
    <button class="tab noic ${i === 2 ? 'on' : ''}" data-act="tab" data-v="friends"><span>More</span>${n ? `<i class="tab-badge">${n}</i>` : ''}</button>
    <i class="tabline" style="--i:${ui.tabFrom ?? i}"></i>
  </div></nav>`;
}

/** Kamera auf dem Startbildschirm. Regie: alle Kameras mit Stand und „Einrichten“. Läuft im Konto schon eine Kamera und dieses
    Gerät ist noch nichts: wählen – Regie (hier wird gespielt) oder weitere Kamera (filmt mit). */
export function camBlock() {
  if (link.role === 'ctl') {
    const rows = link.cams.map((c) => {
      const st = c.status !== 'connected' ? (c.status === 'lost' ? 'getrennt' : 'verbinde …') : c.moved ? 'verrutscht' : c.calibrated ? 'bereit' : 'nicht eingerichtet';
      const ok = c.status === 'connected' && c.calibrated && !c.moved;
      return `<div class="cam-li ${ok ? 'ok' : ''}"><span>${icon('cam', 1.9, 20)} Kamera ${c.n}${c.device ? ` · ${c.device}` : ''}<small>${st}${c.paused ? ' · pausiert' : ''}</small></span>
        <button class="cam-x" data-act="camCtl" data-v="${c.code}" aria-label="Kamera steuern">${icon('gear', 1.8, 18)}</button>
        <button class="btn ${ok ? 'line' : 'red'}" data-act="camRemote" data-v="${c.code}">${ok ? 'Neu einrichten' : 'Einrichten'}</button>
        <button class="cam-x" data-act="camDrop" data-v="${c.code}" aria-label="Kamera trennen">×</button></div>`;
    }).join('');
    return `<div class="cam-card main">${icon('board', 1.9, 30)}<span><b>Regie</b><small>Hier wird gespielt. Weitere Kamera: an einem anderen Gerät anmelden › Kamera wählen.</small></span></div>
      <div class="cam-list">${rows}</div>`;
  }
  if (ui.camMine?.length) return `<div class="cam-card big pick">${icon('cam', 1.9, 34)}<span><b>${ui.camMine.length > 1 ? `${ui.camMine.length} Kameras laufen` : 'Eine Kamera läuft'} in deinem Konto</b>
      <small>Wie soll dieses Gerät mitmachen?</small></span></div>
    <div class="cam-pick"><button class="btn red" data-act="camBeMain"><b>Regie</b><small>Hier wird gespielt</small></button>
      <button class="btn line" data-act="camAsDevice"><b>Kamera</b><small>Dieses Gerät filmt mit</small></button></div>`;
  return ''; // kein extra Kamera-Knopf – dafür gibt es die Kachel „Kamera“
}

/** Zwei metallische Linien in der 501-Kachel: laufen nur durch die Ecken (nie durch die Zahl) und sehen bei jedem Neuladen
    etwas anders aus (Zufall einmal pro Seitenaufruf, damit sie beim Neuzeichnen nicht springen). Box 1000 × 560. */
const r = (a, b) => a + Math.random() * (b - a);
const CORNERS = ['tl', 'tr', 'bl', 'br'].sort(() => Math.random() - 0.5).slice(0, 2);
function cornerCurve(c) {
  // Grundform für oben links; die anderen Ecken gespiegelt
  // immer deutlich gebogen (Bogen schmiegt sich in die Ecke), Anfang am oberen Rand, Ende am Seitenrand – nie durch 501/Double Out
  const p = [[r(250, 420), -20], [r(30, 110), r(-10, 30)], [r(-10, 30), r(30, 110)], [-20, r(200, 330)]];
  const fx = c[1] === 'r', fy = c[0] === 'b';
  const q = p.map(([x, y]) => [fx ? 1000 - x : x, fy ? 560 - y : y]).map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(0)}`);
  return `M${q[0]} C${q[1]} ${q[2]} ${q[3]}`;
}
const LINES = CORNERS.map(cornerCurve);
const silkLines = () => `<svg class="silk-lines" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true"><defs>
  <linearGradient id="slG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="560"><stop offset="0" stop-color="#5d6168"/><stop offset=".18" stop-color="#e9edf1"/><stop offset=".3" stop-color="#8a9098"/><stop offset=".42" stop-color="#2c2c2c"/><stop offset=".55" stop-color="#c9ced5"/><stop offset=".68" stop-color="#ffffff"/><stop offset=".8" stop-color="#7d838d"/><stop offset="1" stop-color="#d6dae0"/></linearGradient>
  <radialGradient id="slL" data-live="1" gradientUnits="userSpaceOnUse" cx="500" cy="-100" r="190"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".35" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  ${LINES.map((d, i) => `<path class="sl-sh" d="${d}"/><path class="sl" d="${d}"/><path class="sl-hi" d="${d}"/><path class="sl-lit" d="${d}"/><path class="sl-run" d="${d}" pathLength="100" style="animation-delay:-${i * 6}s"/>`).join('')}</svg>`;

/** Kurzer Stand eines offenen Spiels (X01: Reste, sonst Spielstand) */
function openState(m) {
  try {
    if (m.game === 'x01') { const l = m.legs[m.legs.length - 1]; return `Leg ${m.legs.length} · ${m.sides.map((_, s) => l.turns.reduce((r, t) => (t.s === s ? r - t.score : r), m.opts.start)).join(' : ')}`; }
  } catch { /* */ }
  return '';
}
/** Eine Zeile „Spiel fortsetzen“: Text antippen oder Pfeil = weiterspielen, Mülleimer links neben dem Pfeil (mit Nachfrage) */
const resumeRow = (m) => `<div class="resume-wrap" data-key="r-${m.id}"><button class="resume" data-act="resume" data-v="${m.id}"><span class="rs-pause pglow c0" aria-label="pausiert"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg></span><span class="ct"><b>Spiel fortsetzen</b><small>${matchSummary(m)}${openState(m) ? ` · ${openState(m)}` : ''}</small></span></button>
  <button class="resume-del" data-act="discardCurrent" data-v="${m.id}" aria-label="Spiel löschen" title="Spiel löschen">${icon('trash', 1.8, 21)}</button>
  <button class="resume-go" data-act="resume" data-v="${m.id}" aria-label="Weiterspielen">${icon('chevR', 2.4, 22)}</button></div>`;

export function playView() {
  // Bis zu 3 offene Spiele untereinander (das zuletzt gespielte zuerst)
  const open = [...(S.current && !S.current.done ? [S.current] : []), ...(S.parked || []).filter((x) => x && !x.done)];
  // Partyspiele, X01 (andere Startwerte) als letzte Kachel – die große 501-Karte startet direkt 501
  return `<main class="page">
    ${open.length ? `<div class="resume-list">${open.map(resumeRow).join('')}</div>` : ''}
    <section class="hero hero-go silk-hero" data-live="1" data-act="pick" data-v="x01" role="button" tabindex="0" aria-label="501 spielen">
      <i class="hero-ring" aria-hidden="true"></i>
      ${metal501()}
    </section>
    <button class="party-big" data-act="partyBrowse" aria-label="Partyspiele"><span class="pg-ring" aria-hidden="true"></span>
      <span class="pb-logo pb-crk" aria-hidden="true">${metalBadge('cricket', 120)}</span>
      <span class="pb-title">Partyspiele</span></button>
    <button class="party-big tour-big" data-act="tourney" aria-label="Turniere"><span class="pg-ring" aria-hidden="true"></span>
      <span class="pb-logo" aria-hidden="true">${PLAY_BRACKET}</span>
      <span class="pb-title">Turniere</span></button>
  </main>`;
}
