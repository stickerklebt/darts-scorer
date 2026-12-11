/* Tabs (Spielen · Statistik · Freunde) und Tab „Spielen“. Die Anmeldung steht in ui/auth.js. */
import { S, ui } from '../store.js';
import { auth } from '../sync.js';
import { GAMES } from '../games.js';
import { esc, fmt, pcVars, matchSummary } from './common.js';
import { incomingCount } from './friends.js';
import { link } from '../camera-link.js';
import { partyTiles, partyInfo } from '../partygames.js';
import { tileArt } from './partybrowse.js';
import { metal501, METAL_STOPS } from './metal501.js';
import { cricketArt, bracketArt } from './titanart.js';
import { cornerOrnament, badge, metalBadge, stars, icon, heroArt, fuse, sparkles, MODE_COLORS } from './svg.js';

/** Helles, klares Silber-Metall für „Partyspiele“ und „Turniere“ (ohne das dunkle Mittelband der 501, damit Bodoni klar lesbar bleibt) */
const PB_WORD_STOPS = [[0, '#ffffff'], [0.24, '#eef1f5'], [0.5, '#c6cbd3'], [0.72, '#f4f6f9'], [1, '#b8bec7']]
  .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
/** Wort in Bodoni-Silber (gleiche Schrift wie die 501, aber ohne #mtlF-Filter, damit die feinen Haarstriche nicht verschluckt werden) */
const titanWord = (w, len, id) => `<svg class="pb-word" viewBox="0 0 ${len} 128" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="22" x2="0" y2="112">${PB_WORD_STOPS}</linearGradient></defs>
  <text x="${len / 2}" y="104" text-anchor="middle" textLength="${len - 8}" lengthAdjust="spacing" fill="url(#${id})">${w}</text></svg>`;

/** Wort + Breite je Sprache: natürliche Breite in Bodoni 104 px (gemessen) + ~15 je Buchstabenabstand – sonst staucht textLength längere
    Wörter (englisch „Tournaments“ sah zerquetscht aus). Englisch steht direkt hier, weil i18n nur den Text, nicht die Breite tauscht. */
const PB_WORDS = {
  de: { party: ['Partyspiele', 880], tour: ['Turniere', 640] },
  en: { party: ['Party games', 900], tour: ['Tournaments', 970] },
};
export const TABS = ['play', 'stats', 'friends'];
export const tabIndex = () => Math.max(0, TABS.indexOf(S.tab));

/* Symbole der Haupt-Reiter (gefüllt wie iOS, 24er Raster): Dartpfeil (fliegt nach links unten), Balken, Kacheln + Kreis */
const TAB_IC = {
  play: '<g transform="rotate(-45 12 12)"><path d="M-3.2 12 4.6 11v2Z"/><rect x="4.4" y="9.8" width="8.6" height="4.4" rx="1.9"/><rect x="12.6" y="11.2" width="5.6" height="1.6" rx=".7"/><path d="M17.4 12 21.6 6.6h5.4l-1.6 5.4 1.6 5.4h-5.4Z"/><rect x="5.6" y="9.8" width=".7" height="4.4" fill="#000" opacity=".35"/><rect x="7.4" y="9.8" width=".7" height="4.4" fill="#000" opacity=".35"/><rect x="9.2" y="9.8" width=".7" height="4.4" fill="#000" opacity=".35"/></g>',
  stats: '<rect x="2.6" y="13" width="5" height="8.6" rx="1.4"/><rect x="9.5" y="7.6" width="5" height="14" rx="1.4"/><rect x="16.4" y="2.4" width="5" height="19.2" rx="1.4"/>',
  friends: '<rect x="2.6" y="2.6" width="8.4" height="8.4" rx="2.3"/><rect x="13" y="2.6" width="8.4" height="8.4" rx="2.3"/><rect x="2.6" y="13" width="8.4" height="8.4" rx="2.3"/><circle cx="17.2" cy="17.2" r="4.4"/>',
};
/* Verläufe: Chrom (nicht gewählt) und Bordeaux-Metall (gewählt) – Akzentfarben als style, damit var() greift */
const TAB_DEFS = `<svg class="tab-defs" width="0" height="0" aria-hidden="true"><defs>
  <linearGradient id="tabChrome" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#d5d9df"/><stop offset=".46" stop-color="#7f858e"/><stop offset=".56" stop-color="#ffffff"/><stop offset=".74" stop-color="#a9aeb6"/><stop offset="1" stop-color="#f4f6f8"/></linearGradient>
  <linearGradient id="tabBdx" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop offset="0" style="stop-color:hsl(calc(348deg + var(--acc-dh)) 62% 66%)"/><stop offset=".34" style="stop-color:hsl(calc(347deg + var(--acc-dh)) 60% 46%)"/><stop offset=".5" style="stop-color:hsl(calc(345deg + var(--acc-dh)) 72% 24%)"/><stop offset=".62" style="stop-color:hsl(calc(348deg + var(--acc-dh)) 62% 58%)"/><stop offset=".82" style="stop-color:hsl(calc(346deg + var(--acc-dh)) 66% 34%)"/><stop offset="1" style="stop-color:hsl(calc(347deg + var(--acc-dh)) 60% 50%)"/></linearGradient>
</defs></svg>`;

/** Haupt-Reiter unten: schwebende Glasleiste aus Metall, je Reiter Symbol + Wort; darunter gleitet eine Glaslinse (`.tabline`)
    zum gewählten Reiter. Finger auf der Leiste ziehen → die Linse folgt, loslassen wählt (wie die iOS-Leiste, `initTabDrag`). */
export function tabsBar() {
  const i = tabIndex(), n = incomingCount();
  const tab = (k, label, x, extra = '') => `<button class="tab lgt ${i === x ? 'on' : ''}" data-act="tab" data-v="${k}"><svg class="lgi" viewBox="0 0 24 24" aria-hidden="true">${TAB_IC[k]}</svg><span>${label}</span>${extra}</button>`;
  return `<nav class="tabs lg">${TAB_DEFS}<div class="tabs-in lgbar">
    <i class="tabline lg-lens" style="--i:${ui.tabFrom ?? i}" aria-hidden="true"></i>
    ${tab('play', 'Play', 0)}${tab('stats', 'Stats', 1)}${tab('friends', 'More', 2, n ? `<i class="tab-badge">${n}</i>` : '')}
  </div></nav>`;
}

/* Ziehen auf einer Glasleiste (.lgbar: Haupt-Reiter und Statistik-Pille): die Linse folgt dem Finger, der Reiter darunter leuchtet vor; loslassen = diesen Reiter öffnen.
   Ein normaler Tipp bleibt ein Klick (data-act="tab"). */
let tDrag = null;
document.addEventListener('pointerdown', (e) => {
  const inn = e.target.closest?.('.lgbar');
  if (!inn || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const lens = inn.querySelector('.lg-lens'), r = inn.getBoundingClientRect();
  tDrag = { inn, lens, r, n: inn.querySelectorAll('.lgt').length, x0: e.clientX, moved: false, id: e.pointerId, k: null };
});
document.addEventListener('pointermove', (e) => {
  if (!tDrag || e.pointerId !== tDrag.id) return;
  const { inn, lens, r, n } = tDrag;
  if (!tDrag.moved && Math.abs(e.clientX - tDrag.x0) < 8) return;
  if (!tDrag.moved) { tDrag.moved = true; inn.classList.add('dragging'); try { inn.setPointerCapture(e.pointerId); } catch { /* egal */ } }
  const w = r.width / n, left = Math.max(0, Math.min(r.width - w, e.clientX - r.left - w / 2));
  lens.style.setProperty('--x', `${left}px`);
  const k = Math.round(left / w);
  if (k !== tDrag.k) { tDrag.k = k; inn.querySelectorAll('.lgt').forEach((b, j) => b.classList.toggle('hot', j === k)); navigator.vibrate?.(4); }
});
function endTabDrag(e, cancel) {
  if (!tDrag || (e && e.pointerId !== tDrag.id)) return;
  const { inn, lens, moved, k } = tDrag;
  tDrag = null;
  if (!moved) return;
  inn.classList.remove('dragging');
  inn.querySelectorAll('.lgt.hot').forEach((b) => b.classList.remove('hot'));
  lens.style.removeProperty('--x');
  // den Klick, den der Browser nach dem Ziehen noch schickt, verschlucken
  const stop = (ev) => { if (ev.target?.dataset?.lgsyn) return; ev.stopImmediatePropagation(); ev.preventDefault(); document.removeEventListener('click', stop, true); };
  document.addEventListener('click', stop, true); setTimeout(() => document.removeEventListener('click', stop, true), 80);
  if (cancel || k === null) return;
  lens.style.setProperty('--i', k);
  const btn = inn.querySelectorAll('.lgt')[k];
  if (btn && !btn.classList.contains('on')) setTimeout(() => { const b = document.createElement('button'); b.dataset.act = btn.dataset.act; b.dataset.v = btn.dataset.v; b.dataset.lgsyn = '1'; b.style.display = 'none'; document.body.append(b); b.click(); b.remove(); }, 0);
}
document.addEventListener('pointerup', (e) => endTabDrag(e, false));
document.addEventListener('pointercancel', (e) => endTabDrag(e, true));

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
      <span class="pb-logo" aria-hidden="true">${cricketArt('plCr')}</span>${titanWord(...PB_WORDS[S.prefs.lang === 'en' ? 'en' : 'de'].party, 'plWp')}</button>
    <button class="party-big tour-big" data-act="tourney" aria-label="Turniere"><span class="pg-ring" aria-hidden="true"></span>
      <span class="pb-logo" aria-hidden="true">${bracketArt('plBr')}</span>${titanWord(...PB_WORDS[S.prefs.lang === 'en' ? 'en' : 'de'].tour, 'plWt')}</button>
    ${auth.user?.demo ? `<section class="demo-cta-card">
      <span class="demo-cta-kicker">Demo-Modus</span>
      <h2>Eigene Spiele &amp; Quoten speichern</h2>
      <p>Kostenlos, werbefrei und auf jedem Gerät synchronisiert – in 10 Sekunden startklar.</p>
      <button type="button" class="btn red big" data-act="demoSignup">Kostenloses Konto anlegen</button>
      <button type="button" class="demo-cta-sub" data-act="demoLogin">Schon ein Konto? Anmelden</button>
    </section>` : `<a class="pl-home" href="/" aria-label="Startseite">${icon('chevL', 2.4)}<span>Zurück</span></a>`}
  </main>`;
}
