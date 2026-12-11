/* Einstieg: Rendering, Aktionen, Events. */
import { S, ui, save, flushSave, resetAll, ensureProfile, findProfile, profile, nameOf, sideName, nameTaken, uid, markRemoved, unmarkRemoved } from './store.js';
import { initOnline, invite, syncIfChanged, abortOnline, acceptInvite, declineInvite, queueConfirms, flushOutbox, loadConfirms, answerConfirm, startOnlineLoops } from './online.js';
import { myBannerData } from './ui/friends.js';
import { overview, setStatsModes, availableModes } from './stats.js';
import { onlineWaitView } from './ui/versus.js';
import { bruchView, bruchResult, clock } from './ui/bruch.js';
import * as BR from './bruch.js';
import { link, onLink, joinAsController, disconnect as camUnlink, resumeLink, send as camSend, readyCams } from './camera-link.js';
import { fuseThrows } from './camfuse.js';
import { labelOf } from './board-geometry.js';
import { openRemoteSetup, setupMessage, setupOpen } from './ui/camsetup.js';
import { camFrame, paintCamViews, keepPreview, camBigView } from './ui/camview.js';
import { parseScores, parseDarts, startVoice, stopVoice, voiceOn, voiceState, voiceSupported } from './voice.js';
import { openStation, closeStation, stationMessage, stationMode, stationTakeout, stationLinkChanged, stationDebug, camReady } from './ui/camstation.js';
import { createMatch } from './match.js';
import * as X from './x01.js';
import * as G from './party.js';
import * as C from './cricket.js';
import * as F from './football.js';
import { GAMES, MAX_PLAYERS } from './games.js';
import { esc, designOf } from './ui/common.js';
import { animPauseScan } from './ui/animpause.js';
import { tabsBar, playView, tabIndex } from './ui/play.js';
import { partyBrowseView, initPcar, pcarTap } from './ui/partybrowse.js';
import { tourneyLobbyView, tourneyRunView, tourneyAfterRender, initTourneyWheels, tAvgTap, tAvgStep, tModeTap, tModeStep } from './ui/tourney.js';
import { newTourney, playRound, playToEnd, recordMyMatch, myMatch, myPath, meIndex, classOf, modeOf, roundName, legsFor } from './tourney.js';
import { addTile, removeTile, partyTiles } from './partygames.js';
import { authView, landingView } from './ui/auth.js';
import { initPromoReveal } from './ui/promo.js';
import { friendsView, friendView } from './ui/friends.js';
import { historyView } from './ui/history.js';
import { restoreMatch, purgeMatch, historyRows, deleteMatch } from './history.js';
import { api } from './api.js';
import { auth, bootAuth, login, logout, forget, setUser, setOnChange, ensureMainProfile, syncNow, startDemo, exitDemo } from './sync.js';
import { statsView, SUBTABS, statsForShare } from './ui/stats-view.js';
import { shareStats } from './ui/sharecard.js';
import { initWheels } from './ui/wheel.js';
import { dartFromFile } from './dartscan.js';
import { cleanSpec, MAX_RINGS } from './dartspec.js';
import { compareView, comparePair } from './ui/compare.js';
import { setupView } from './ui/setup.js';
import { gameView } from './ui/game.js';
import { resultView } from './ui/result.js';
import { momentView } from './ui/moments.js';
import { fxRunning, stopFx } from './ui/fx.js';
import { isBot, bot, BOTS, planLines, registerTourneyBot } from './bots.js';
import { dartEngine, TWO_SIDES, MIN_TWO } from './engines.js';
import { x01BotDart, partyBotDart, partyValue, partyTurnDone, throwBull, throwAt, sigmaFor } from './botsim.js';
import { probeBotImages } from './ui/avatar.js';
import { seedDemo, removeDemo, generateSimUser } from './demo.js';
import { demoFriends, demoFriend } from './demofriends.js';
import { sheetView } from './ui/sheets.js';
import { crestLine, fuseReset } from './ui/svg.js';
import { translate } from './i18n.js';
import { introPrepare, runIntro, heroLeave, introBusy, introMode } from './intro.js';
import { metalLight } from './ui/metal501.js';
import { entryDone, entryPossible, label, setFavDouble } from './checkout.js';
import { USERNAME_MAX } from './limits.js';
import { createBulloff, bullThrow, bullUndo, bullNext, MM } from './bulloff.js';
import { bulloffView, loupeShow, loupeHide } from './ui/bulloff-view.js';
import { fieldAt, aimLoupe, aimLoupeHide, aimHover, AR, mmToAim, aimCenter } from './ui/aimboard.js';
import { callerView } from './ui/caller.js';
import { spotAskView, spotFromEvent } from './ui/dblspot.js';
import { loadCalls, clearCalls, playCall, warmCalls, startRecording, stopRecording, cancelRecording, isRecording, saveCall, deleteCall, playBuffer, callInfo } from './caller.js';

const $ = (s) => document.querySelector(s);

/* ---------------- Rendering ---------------- */
/* Statt den ganzen Bildschirm neu zu setzen (flackert, Animationen starten neu), wird nur angepasst,
   was sich wirklich geändert hat: gleiche Elemente bleiben stehen, nur Text/Attribute/Kinder werden aktualisiert. */
function morph(parent, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  patchChildren(parent, t.content);
}
function patchChildren(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  for (let i = 0; i < bn.length; i++) {
    if (i < an.length) patchNode(an[i], bn[i]);
    else a.appendChild(bn[i]);
  }
  for (let i = an.length - 1; i >= bn.length; i--) an[i].remove();
}
function patchNode(x, y) {
  if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && (x.namespaceURI !== y.namespaceURI || x.getAttribute('data-key') !== y.getAttribute('data-key')))) { x.replaceWith(y); return; }
  if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
  // Vom Nutzer eingeblendete Zahlen (reveal.js) überleben ein Neuzeichnen: Klassen rv-on/end und der gezoomte Diagramm-Ausschnitt bleiben
  if (x.classList.contains('rv-on') && (y.classList.contains('has-tg') || y.classList.contains('has-rv'))) y.classList.add('rv-on');
  if (x.classList.contains('end') && (y.classList.contains('dbl-scroll') || y.classList.contains('fl-scroll'))) y.classList.add('end');
  if (x.dataset?.crop && x.dataset.crop === y.getAttribute('data-crop')) y.setAttribute('viewBox', x.getAttribute('viewBox'));
  // data-live: Attribute setzt JS laufend selbst (Licht der 501, Klassen der Kachel) – beim Neuzeichnen nicht zurücksetzen, sonst springt es
  if (x.hasAttribute('data-live')) { patchChildren(x, y); return; }
  for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
  for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
  if (x.tagName === 'INPUT' && y.hasAttribute('value') && x !== document.activeElement) x.value = y.getAttribute('value');
  patchChildren(x, y);
}
/** Doppel-Reiter (breit): Liste rechts genau so hoch wie die Scheibe links */
function fitDblList() {
  const dl = document.querySelector('.dbl-layout');
  if (!dl) return;
  const board = dl.querySelector('.heat-board'), list = dl.querySelector('.dbl-scroll'), head = dl.querySelector('.dbl-head');
  if (!board || !list) return;
  if (innerWidth < 900) { list.style.maxHeight = ''; return; }
  const top = (head ? head.getBoundingClientRect().height + 10 : 0);
  list.style.maxHeight = `${Math.max(160, Math.round(board.getBoundingClientRect().height - top))}px`;
}
// iPhone/iPad: beim Scrollen blendet Safari die Adressleiste ein/aus → „resize“ mit neuer Höhe. Nur auf echte Breitenänderung reagieren,
// sonst wird beim Scrollen ständig neu eingepasst und der Inhalt springt.
let lastW = innerWidth;
const onWidth = (fn) => addEventListener('resize', () => { if (innerWidth === lastW) return; fn(); });
addEventListener('resize', () => { setTimeout(() => { lastW = innerWidth; }, 0); });
onWidth(() => { fitDblList(); fitCoRight(); });
/** Statistik › Überblick breit: rechte Spalte (Top 10 + High Finish) endet genau auf Höhe der letzten Karte links
    (offsetTop statt getBoundingClientRect – die Einblend-Animation verschiebt die Karten kurz) */
function fitCoRight() {
  const right = document.querySelector('.co-right'), left = document.querySelector('.co-left');
  if (!right || !left) return;
  if (innerWidth < 900) { right.style.removeProperty('--co-gap'); return; }
  const top = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
  let lastBottom = 0;
  for (const el of left.querySelectorAll('.record, .kv-c')) if (el.offsetParent) lastBottom = Math.max(lastBottom, top(el) + el.offsetHeight);
  if (!lastBottom) return;
  const gap = Math.max(0, Math.round(top(right) + right.offsetHeight - lastBottom));
  right.style.setProperty('--co-gap', `${gap}px`);
}
/* High Finish: Seite (3 Darts · 2 Darts) beim Wischen merken – die Punkte unten zeigen sie */
document.addEventListener('scroll', (e) => {
  const el = e.target;
  if (!el?.classList?.contains('hf-pages')) return;
  const pg = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
  const k = el.dataset.k || 'hfPage';
  if (pg !== ui[k]) { ui[k] = pg; const d = el.closest('.hf-card, .fc-card, .kv-carousel, .ch-car')?.querySelectorAll('.hf-dots button'); d?.forEach((x, i) => x.classList.toggle('on', i === pg)); }
  if (el.classList.contains('ch-pages')) fitChCar(el, pg);
}, true);
/** Diagramm-Karussell: so hoch wie das gerade sichtbare Diagramm – sonst sitzen die Punkte unter einem kürzeren Diagramm zu weit unten */
function fitChCar(p, pg = Math.round(p.scrollLeft / Math.max(1, p.clientWidth))) {
  const sl = p.querySelectorAll('.ch-slide')[pg];
  if (sl) p.style.height = `${sl.offsetHeight}px`;
}
const fitChCars = () => document.querySelectorAll('.ch-car .ch-pages').forEach((p) => fitChCar(p));
onWidth(() => fitChCars());
/* Browser-Verlauf: Zurück/Vor im Browser bleibt in der App. Ganz unten liegt die Startseite (Anmeldung bzw. Logo + „Weiter“),
   darüber ein Eintrag je Wechsel von Bildschirm/Reiter (Spielen, Statistik, More, Setup, Spiel, Historie …). Unter-Reiter/Fenster nicht. */
let navRestoring = false;
const navOf = () => (!auth.user || ui.landing || ui.auth?.step === 'reset' ? 'start' : `${S.screen}|${S.tab}|${S.screen === 'setup' ? S.game : ''}`);
function syncHistory() {
  const nav = navOf();
  if (navRestoring || nav === ui.navKey) { ui.navKey = nav; return; }
  const st = { nav, screen: S.screen, tab: S.tab, game: S.game };
  try {
    if (ui.navKey === undefined) { history.replaceState({ nav: 'start' }, ''); if (nav !== 'start') history.pushState(st, ''); }
    else if (nav === 'start') history.replaceState({ nav: 'start' }, ''); // abgemeldet: dieser Eintrag ist jetzt die Startseite
    else history.pushState(st, '');
  } catch (e) { /* z. B. zu viele Einträge – egal */ }
  ui.navKey = nav;
}
addEventListener('popstate', (e) => {
  const st = e.state;
  navRestoring = true;
  try {
    if (!st || st.nav === 'start') { if (auth.user) ui.landing = true; }
    else {
      ui.landing = false;
      if (S.screen === 'game' && st.screen !== 'game' && voiceOn()) stopVoice();
      S.screen = st.screen; S.tab = st.tab; if (st.game) S.game = st.game;
      ui.modal = null; ui.heatSel = null;
    }
    render(); window.scrollTo(0, 0);
  } finally { navRestoring = false; }
});

/* Demo-Tour (erster Demo-Start): je Reiter wird sein ganzer Bereich herausgezoomt und hell umrandet, der Reiter unten leuchtet,
   die anderen werden dunkler; darüber ein kurzer Satz mit Pfeil zum Reiter. Antippen = weiter. */
const reducedTour = () => S.prefs.motion === false || matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUR = [
  { tab: 'play', text: 'Hier wählst du deinen Spielmodus.' },
  { tab: 'stats', text: 'Hier siehst du deine Statistiken.' },
  { tab: 'friends', text: 'Hier findest du Freunde und Einstellungen.' },
];
/* Lichtkreide: Strich mit echt kreidiger, rauher Kante; großzügiger Filterbereich (kein abgeschnittenes Rechteck beim Schein) */
const CHALK = '<svg class="tour-defs" width="0" height="0" aria-hidden="true"><filter id="tourChalk" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".88" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.2" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
const tourView = () => {
  const st = TOUR[ui.tour - 1];
  return `<div class="tour-layer" data-act="tourNext" role="dialog" aria-label="Kurze Einführung"><div class="tour-cap"><b>${st.text}</b><small>Tippe zum Weiterfahren</small></div><i class="tour-arrow" aria-hidden="true"></i><i class="tour-frame" aria-hidden="true"></i><i class="tour-ring" aria-hidden="true"></i>${CHALK}</div>`;
};
/** Klassen am <html>: tour (Schritt läuft) · tour-zoom (Bereich herausgezoomt + Rahmen + Ring + Satz) · tour-hint (nach 5 s „Tippe zum Weiterfahren“) */
function tourApply() {
  const root = document.documentElement;
  if (!ui.tour || S.screen !== 'home') { root.classList.remove('tour', 'tour-zoom', 'tour-hint', 'tour-exit'); return; }
  root.classList.add('tour');
  root.classList.toggle('tour-zoom', !!ui.tourZoom);
  root.classList.toggle('tour-hint', !!ui.tourHint);
  root.classList.toggle('tour-exit', !!ui.tourExit);
  requestAnimationFrame(tourMeasure);
  // Reiter-Leiste fährt beim ersten Öffnen noch herein, Statistik baut sich noch auf → kurz danach nochmal messen
  clearTimeout(tourT1); clearTimeout(tourT2);
  tourT1 = setTimeout(tourMeasure, 350); tourT2 = setTimeout(tourMeasure, 900);
}
let tourT1 = 0, tourT2 = 0, tourHintT = 0;
/** Bereich herauszoomen, umranden, Ring um den Reiter; nach 5 s den Hinweis zum Weitertippen */
function tourZoomIn(delay = 0) {
  setTimeout(() => {
    if (!ui.tour) return;
    ui.tourZoom = true; ui.tourBusy = false; tourApply();
    clearTimeout(tourHintT);
    tourHintT = setTimeout(() => { if (ui.tour && ui.tourZoom) { ui.tourHint = true; tourApply(); } }, 5000);
  }, delay);
}
function tourMeasure() {
  if (!ui.tour) return;
  const root = document.documentElement;
  const page = document.querySelector('#app main.page'), tab = document.querySelector(`.tabs .tab[data-v="${TOUR[ui.tour - 1].tab}"]`);
  if (page) {
    const avail = innerHeight - 340; // oben Luft, unten Satz, Pfeil und Reiter
    // Tatsächliche Höhe der Kästen messen (ohne unnötigen Leerraum unten in der Seite)
    const kids = [...page.children].filter((c) => c.offsetHeight > 0);
    const contentH = kids.length ? Math.max(...kids.map((c) => c.offsetTop + c.offsetHeight)) + 12 : page.scrollHeight;
    const tz = Math.max(0.46, Math.min(0.84, avail / Math.max(1, contentH)));
    root.style.setProperty('--tz', String(tz));
    root.style.setProperty('--th', `${Math.round(avail / tz)}px`); // lange Seiten (Statistik): oben anschneiden statt winzig
    // Kreiderahmen genau um die verkleinerten Kästen (aus den unskalierten Maßen berechnet)
    const app = document.getElementById('app')?.getBoundingClientRect() || { left: 0, top: 0 };
    const w = page.offsetWidth, h = Math.min(contentH, avail / tz);
    for (const [k, v] of [['--fx', app.left + page.offsetLeft + (w - w * tz) / 2], ['--fy', app.top + page.offsetTop + 18], ['--fw', w * tz], ['--fh', h * tz]]) root.style.setProperty(k, `${Math.round(v)}px`);
  }
  if (tab) { // Ring genau um den Reiter, Pfeil über seiner Mitte
    const r = tab.getBoundingClientRect();
    root.style.setProperty('--ax', `${Math.round(r.left + r.width / 2)}px`);
    for (const [k, v] of [['--rx', r.left], ['--ry', r.top], ['--rw', r.width], ['--rh', r.height]]) root.style.setProperty(k, `${Math.round(v)}px`);
  }
}

/** Überblick beim Öffnen: Average oben, Doppelquote/Checkout und alle Tafel-Zahlen zählen sauber von 0 hoch */
function ovCountUp() {
  if (S.prefs.motion === false || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const els = [...document.querySelectorAll('.sub-overview .hero-stat b.shimmer, .sub-overview .record b, .sub-overview .tl-v')];
  els.forEach((el, k) => { el.classList.remove('ov-pop'); void el.offsetWidth; el.style.setProperty('--od', `${Math.min(k, 14) * 40}ms`); el.classList.add('ov-pop'); });
  const counters = els.map((el) => {
    const node = [...el.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.nodeValue));
    const m = node && /^(\s*)(\d+)(?:,(\d+))?(.*)$/s.exec(node.nodeValue);
    return m ? { el, node, pre: m[1], val: Number(`${m[2]}.${m[3] || 0}`), dec: (m[3] || '').length, post: m[4], hasT: el.hasAttribute('data-t') } : null;
  }).filter(Boolean);
  if (!counters.length) return;
  const t0 = performance.now(), ms = 850;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms), e = 1 - (1 - k) ** 3;
    for (const c of counters) {
      if (!c.node.isConnected) continue;
      const txt = `${c.pre}${(c.val * e).toFixed(c.dec).replace('.', ',')}${c.post}`;
      c.node.nodeValue = txt;
      if (c.hasT) c.el.dataset.t = txt.trim();
    }
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Eigener 501-Average für Turniere (Setzliste, „Favorit/Außenseiter“), ohne Spiele null */
const myAvg501 = () => (S.mainId ? overview(S.matches, S.mainId).avg ?? null : null);

function render() {
  fuseReset();
  setFavDouble(S.prefs.favDbl);
  setStatsModes(S.statsModes);
  if (auth.user) ensureMainProfile();
  save();
  const m = S.current;
  let html;
  if (!auth.user || ui.auth?.step === 'reset') html = authView();
  else if (ui.landing) html = landingView(auth.user.username);
  else if (S.screen === 'game' && m && !m.done) html = m.online && m.online.status !== 'active' ? onlineWaitView(m) : inBulloff() ? bulloffView() : gameView() + momentView();
  else if (S.screen === 'result' && m && m.done) html = tabsBar() + resultView();
  else if (S.screen === 'setup' && GAMES[S.game]) html = setupView(); // alle Partyspiele sind über die Galerie spielbar
  else if (S.screen === 'partyBrowse') html = partyBrowseView();
  else if (S.screen === 'tourney') html = tourneyLobbyView(myAvg501());
  else if (S.screen === 'tourneyRun' && S.tourney) html = tourneyRunView();
  else if (S.screen === 'compare' && S.profiles.length) html = compareView();
  else if (S.screen === 'friend' && ui.friend) html = friendView();
  else if (S.screen === 'history') html = historyView();
  else if (S.screen === 'bruch') html = bruchView();
  else if (S.screen === 'caller' && auth.user) html = callerView();
  else { S.screen = 'home'; html = tabsBar() + (S.tab === 'stats' ? statsView() : S.tab === 'friends' ? friendsView() : playView()); }
  ui.camLive = camLiveFor(m);
  html += sheetView() + camPill() + spotAskView(ui.dblSpot) + (S.screen === 'game' && ui.kbDart && S.prefs.dartInput === 'keys' ? `<div class="kbd-buf" aria-live="polite"><b>${ui.kbDart}</b><i></i></div>` : '');
  if (ui.tour && S.screen === 'home' && auth.user) html += tourView();
  if (auth.user?.demo) html += `<button class="demo-back-pill" data-act="demoExit" aria-label="Zurück zur Startseite">‹ Startseite</button>`;
  if (ui.toast) html += `<div class="toast">${esc(ui.toast)}</div>`;
  // Einstellungen: Sprache (nur Oberfläche, per Übersetzung des fertigen HTML) und Bewegung in den Kästen
  const root = document.documentElement, lang = S.prefs.lang === 'en' ? 'en' : 'de';
  if (root.lang !== lang) root.lang = lang;
  root.classList.toggle('no-motion', S.prefs.motion === false);
  root.classList.toggle('is-demo', !!auth.user?.demo); // Demo: Platz für den Zurück-Knopf oben rechts
  // Einstellungen › Design: Bordeaux (Standard), eine andere Akzentfarbe (html[data-design] dreht --acc-dh, tokens.css) oder Weiß (heller Modus)
  const design = designOf(S.prefs);
  if (root.dataset.design !== design) root.dataset.design = design;
  root.classList.toggle('theme-light', design === 'weiss');
  html = translate(html, lang);
  const app = $('#app');
  morph(app, html);
  animPauseScan(); // Daueranimationen nur im Bild und im Vordergrund
  metalLight(S.prefs.motion === false || matchMedia('(prefers-reduced-motion: reduce)').matches); // Licht auf der Titan-501 (pausiert, wenn unsichtbar)
  initPromoReveal(S.prefs.motion === false || matchMedia('(prefers-reduced-motion: reduce)').matches);
  syncHistory();
  const key = `${S.screen}:${S.tab}`;
  if (ui.lastKey && ui.lastKey !== key) { app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); }
  ui.lastKey = key;
  // Bot am Zug: Eingabebereich so hoch wie zuletzt die eigene Tastatur, damit die Karten oben nicht springen
  fitDblList();
  fitCoRight();
  initWheels((k, v) => { if (S.screen === 'setup' && S.opts[S.game]) { S.opts[S.game][k] = v; render(); } });
  fitChCars();
  initPcar((id) => { if (S.screen === 'partyBrowse' && ui.pcarId !== id) { ui.pcarId = id; render(); } });
  if (S.screen === 'tourney') initTourneyWheels(
    (cls) => { if (ui.tCls !== cls) { ui.tCls = cls; ui.tConfirm = null; render(); } },
    (mode) => { if (ui.tMode !== mode) { ui.tMode = mode; ui.tConfirm = null; render(); } },
  );
  tourApply();
  if (ui.ovAnim && S.screen === 'home' && S.tab === 'stats' && S.statsSub === 'overview') { ui.ovAnim = false; ovCountUp(); }
  if (S.screen === 'tourneyRun') tourneyAfterRender();
  const pad = app.querySelector('.game .pad');
  if (pad) {
    if (!pad.querySelector('.botpad')) { pad.style.minHeight = ''; pad.style.height = ''; ui.padH = pad.offsetHeight || ui.padH; }
    else if (ui.padH) pad.style.height = `${ui.padH}px`;
  }
  // Tab-Strich gleitet von der alten zur neuen Position
  const tl = $('.tabline');
  if (tl) {
    const to = S.screen === 'home' ? tabIndex() : 0;
    if (ui.tabFrom !== null && ui.tabFrom !== to) requestAnimationFrame(() => requestAnimationFrame(() => tl.style.setProperty('--i', to)));
    else tl.style.setProperty('--i', to);
    ui.tabFrom = to;
  }
  scheduleBot();
  syncIfChanged();
  camTurnSync();
  if (voiceOn() && !(S.screen === 'game' && S.current && !S.current.done)) stopVoice(); // Mikrofon nur im laufenden Spiel
  keepPreview(link.role === 'ctl' && S.screen === 'game' && !!ui.camLive);
  requestAnimationFrame(paintCamViews);
}

let toastTimer = null, autoTimer = null, gbarTimer = null;
function toast(msg) { ui.toast = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => { ui.toast = null; render(); }, 1800); }
let momentTimer = null;
function moment(mo, autoClose = 0) {
  ui.moment = mo;
  clearTimeout(momentTimer);
  if (autoClose) momentTimer = setTimeout(() => { if (ui.moment === mo) { ui.moment = null; render(); } }, autoClose);
}

/* ---------------- Ansage & Display an ---------------- */
let sayAfter = 0; // nach einer eigenen Ansage spricht die Computerstimme erst, wenn diese fertig ist
function say(txt) {
  if (!S.prefs.voice || !('speechSynthesis' in window) || voiceOn()) return; // Mikrofon an → App sagt nichts (sonst hört sie sich selbst)
  if (Date.now() < sayAfter) { setTimeout(() => say(txt), sayAfter - Date.now()); return; }
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'de-DE'; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) { /* */ }
}
let wakeLock = null;
async function requestWakeLock() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { wakeLock = null; }
}
function releaseWakeLock() { try { wakeLock && wakeLock.release(); } catch (e) { /* */ } wakeLock = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.screen === 'game') requestWakeLock(); });

/* ---------------- Match-Ablauf ---------------- */
const archive = (m) => { unmarkRemoved(m.id); S.matches.push(JSON.parse(JSON.stringify({ ...m, pending: [], endedAt: Date.now() }))); };
const unarchive = (m) => { const i = S.matches.findIndex((x) => x.id === m.id); if (i >= 0) { S.matches.splice(i, 1); markRemoved([m.id]); } };

function finish() {
  const m = S.current;
  m.endedAt = Date.now();
  archive(m);
  if (m.tourney && S.tourney && S.tourney.id === m.tourney.id && !S.tourney.done) {
    const mySide = m.sides.findIndex((sd) => sd.includes(S.mainId));
    const won = mySide >= 0 && !!m.winners?.includes(mySide);
    const my = m.game === 'x01' && mySide >= 0 ? X.legsWon(m, mySide) : (won ? 1 : 0);
    const their = m.game === 'x01' && mySide >= 0 ? X.legsWon(m, 1 - mySide) : (won ? 0 : 1);
    const myAvg = m.game === 'x01' && mySide >= 0 ? X.matchStats(m, { s: mySide }).avg : null;
    const oppAvg = m.game === 'x01' && mySide >= 0 ? X.matchStats(m, { s: 1 - mySide }).avg : null;
    recordMyMatch(S.tourney, { my, their, myAvg, oppAvg, won });
    ui.tLast = `${S.tourney.id}-${m.tourney.r}`;
  }
  queueConfirms(m);
  say(`${sideName(m.sides[m.winners[0]])} gewinnt`);
  ui.endLines = S.prefs.botTalk !== true ? null : botsInMatch(m).filter((id) => !bot(id).random).map((id) => ({ id, text: line(m, id, m.winners.includes(sideOfId(m, id)) ? 'win' : 'lose', 'end') })).filter((x) => x.text);
  ui.modal = null; ui.moment = null; ui.entry = ''; ui.mult = 1;
  S.screen = 'result';
  releaseWakeLock();
  render();
  window.scrollTo(0, 0);
}

function handle(res, spotAsked = false) {
  const m = S.current;
  if (res.type === 'error') { toast(res.msg); return render(); }
  const t = res.turn;
  // Checkout auf ein Doppel: zuerst groß „Wo hast du genau getroffen?“, erst danach Animation, Ansage, Leg-Info/Ergebnis
  if (!spotAsked) { const sp = spotNeeded(m, t, res); if (sp) { askSpot(sp, () => handle(res, true)); return; } }
  // Keine Wurf-Animationen mehr (auf Wunsch entfernt – dort kommt später etwas anderes hin)
  const anim = null;
  if (t && isBot(t.pid)) { if (bot(t.pid).random) randomLine(m, t.pid); else if (good(m, t)) speak(m, t.pid, 'good', 0.7); }
  if (t && !isBot(t.pid)) {
    const opp = botsInMatch(m).filter((id) => sideOfId(m, id) !== t.s && !bot(id).random);
    if (t.bust) opp.forEach((id) => speak(m, id, 'oppBust', 0.6));
    else if ((m.game === 'x01' ? t.score : m.game === 'highscore' ? t.v : 0) >= 140) opp.forEach((id) => speak(m, id, 'oppGood', 0.5));
  }
  // Eigener Caller: wirft der Hauptspieler eine eingesprochene Zahl, kommt seine Aufnahme statt der Computerstimme
  let own = 0;
  if (t && !t.bust && t.pid === S.mainId && !isBot(t.pid) && S.prefs.ownCalls !== false && !voiceOn() && (m.game === 'x01' || m.game === 'highscore')) {
    own = playCall(m.game === 'x01' ? t.score : t.v);
    if (own) sayAfter = Date.now() + own * 1000 + 250;
  }
  if (res.type === 'match') { if (anim) { render(); anim.then(finish); } else finish(); return; }
  if (m.game === 'x01') {
    if (res.type === 'bust') { toast('Überworfen'); say('Überworfen'); }
    else if (res.type === 'turn' && !own) say(t.score === 0 ? 'Kein Score' : t.score === 180 ? 'Einhundertachtzig!' : String(t.score));
    else if (res.type === 'leg' || res.type === 'set') {
      // Kein Leg-Fenster mehr mit „Weiter“: das Kästchen oben füllt sich, es geht direkt weiter
      say(`${res.type === 'set' ? 'Set' : 'Leg'}, ${sideName(m.sides[t.s])}`);
    }
  } else if (m.game === 'football') {
    if (res.event === 'goal') { const sc = t ? t.s : F.curSide(m); toast(`Tor! ${sideName(m.sides[sc])} · ${F.state(m, false).goals.join(' : ')}`); say('Tor!'); }
    else if (res.event === 'ball') say('Ball');
  } else if (res.type === 'halved') { toast(`Halbiert: ${res.before} → ${res.after}`); say('Halbiert'); }
  else if (res.type === 'half') { toast('Seitenwechsel – jetzt sind die Rollen getauscht'); say('Seitenwechsel'); }
  else if (res.type === 'innings') { toast('Innings vorbei – jetzt wird getauscht'); say('Seitenwechsel'); }
  else if (res.type === 'out') { toast(`${res.out.map((x) => sideName(m.sides[x])).join(' · ')} ${res.out.length > 1 ? 'sind' : 'ist'} raus`); say('Raus'); }
  else if (res.type === 'life') { toast(res.lives > 0 ? `Nicht überboten – noch ${res.lives} ${res.lives === 1 ? 'Leben' : 'Leben'}` : 'Raus!'); }
  else if (res.type === 'bust') { toast('Zu viel – zählt nicht'); say('Zu viel'); }
  else if (res.type === 'century') { toast('Century – genau 100!'); say('Century'); }
  else if (res.type === 'turn' && !own && t && Number.isFinite(t.v)) say(String(t.v));
  if (anim && res.type !== 'leg' && res.type !== 'set') anim.then(() => { if (S.current === m && !m.done) render(); });
  render();
}

/** Braucht dieser Checkout die Abfrage „wo genau im Doppel“? Nur Menschen, X01 Double Out, letzter Dart einzeln erfasst auf D1–D20 oder Bull. */
function spotNeeded(m, t, res) {
  if (!t || m.game !== 'x01' || !t.out || isBot(t.pid) || m.opts.out !== 'double') return null;
  if (!['leg', 'set', 'match'].includes(res.type) || (m.online && t.pid !== S.mainId)) return null;
  const last = t.throws?.[t.throws.length - 1];
  return last && last.m === 2 && ((last.n >= 1 && last.n <= 20) || last.n === 25) ? { n: last.n, dart: last } : null;
}
let spotNext = null;
function askSpot(sp, next) { spotNext = next; ui.dblSpot = { n: sp.n, dart: sp.dart, picked: null }; render(); }
function spotDone() { const next = spotNext; spotNext = null; ui.dblSpot = null; render(); next?.(); }
/* Gedrückt halten: der Dartvader-Stern folgt dem Finger/der Maus, loslassen wählt die Stelle */
const DS_STAR = 'M0 -1C.1 -.23 .23 -.1 1 0 .23 .1 .1 .23 0 1 -.1 .23 -.23 .1 -1 0 -.23 -.1 -.1 -.23 0 -1Z';
function dsStar(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse());
  const vb = svg.viewBox.baseVal, k = Math.max(vb.width, vb.height) * 0.06;
  let g = svg.querySelector('.ds-aim');
  if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'ds-aim'); g.innerHTML = `<circle r=".7" fill="#fff" opacity=".22"/><path d="${DS_STAR}" fill="#f4f6f9" stroke="#111" stroke-width=".06"/><circle r=".12" fill="#fff"/>`; svg.appendChild(g); }
  g.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${k.toFixed(1)})`);
}
let dsDrag = null;
document.addEventListener('pointerdown', (e) => {
  const svg = e.target.closest?.('svg[data-dspot]');
  if (!svg || !ui.dblSpot || ui.dblSpot.picked) return;
  e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (err) { /* */ }
  dsDrag = svg; dsStar(svg, e);
});
document.addEventListener('pointermove', (e) => {
  if (!dsDrag || !ui.dblSpot || ui.dblSpot.picked || !dsDrag.isConnected) return;
  e.preventDefault(); dsStar(dsDrag, e);
}, { passive: false });
document.addEventListener('pointercancel', () => { dsDrag = null; });
document.addEventListener('pointerup', (e) => {
  const svg = dsDrag && dsDrag.isConnected ? dsDrag : e.target.closest?.('svg[data-dspot]');
  dsDrag = null;
  if (!svg || !ui.dblSpot || ui.dblSpot.picked) return;
  const p = spotFromEvent(svg, e);
  ui.dblSpot.picked = p; ui.dblSpot.dart.spot = p;
  navigator.vibrate?.(10); render();
  setTimeout(spotDone, 550);
});

/** Wer hat die letzte Eingabe gemacht? (für Undo mit Bots) */
function lastEntryPid(m) {
  if (dartEngine(m)) return m.pending.length ? dartEngine(m).curThrower(m) : m.turns.length ? m.turns[m.turns.length - 1].pid : null;
  if (m.game === 'x01') {
    if (m.pending.length) return X.curThrower(m);
    for (let i = m.legs.length - 1; i >= 0; i--) { const ts = m.legs[i].turns; if (ts.length) return ts[ts.length - 1].pid; }
    return null;
  }
  return m.turns.length ? m.turns[m.turns.length - 1].pid : null;
}
/** Rückgängig: nimmt die letzte menschliche Eingabe zurück – Bot-Würfe danach werden mit zurückgenommen. */
function undo() {
  const m = S.current;
  if (!m) return;
  if (m.online && (m.done || lastEntryPid(m) !== S.mainId)) { toast('Rückgängig geht nur für deine eigene letzte Eingabe'); return render(); }
  clearTimeout(botTimer); botTimer = null;
  ui.modal = null; ui.moment = null; ui.entry = ''; ui.botTurn = null;
  if (m.done) { unarchive(m); m.endedAt = undefined; S.screen = 'game'; ui.endLines = null; requestWakeLock(); }
  for (let guard = 0; guard < 400; guard++) {
    const pid = lastEntryPid(m);
    if (pid === null) break;
    const ok = m.game === 'x01' ? X.undo(m) : dartEngine(m) ? dartEngine(m).undo(m) : G.undo(m);
    if (!ok || !isBot(pid)) break;
  }
  ui.botMarks = {};
  render();
}

/* ---------------- Bots: werfen selbst, Dart für Dart ---------------- */
const curThrowerOf = (m) => (m.game === 'x01' ? X.curThrower(m) : dartEngine(m) ? dartEngine(m).curThrower(m) : G.curThrower(m));
const botsInMatch = (m) => m.playerIds.filter(isBot);
const sideOfId = (m, id) => m.sides.findIndex((side) => side.includes(id));
const good = (m, t) => !t.bust && ((m.game === 'x01' ? t.score : t.v) >= 100 || (t.out && t.score >= 60));
let botTimer = null;
function scheduleBot() {
  const m = S.current;
  let who = null;
  if (S.screen === 'game' && m && !m.done && !ui.modal && !ui.moment && !ui.vs && !ui.dblSpot && !fxRunning()) {
    if (inBulloff()) { const s = bullNext(m.bull); if (!ui.boResult && s !== null && isBot(m.sides[s][0]) && !ui.boPending) who = 'bull'; }
    else if (isBot(curThrowerOf(m))) who = 'turn';
  }
  if (!who) { if (!ui.boPending || !inBulloff()) { clearTimeout(botTimer); botTimer = null; } return; }
  if (botTimer) return;
  const fresh = m.game === 'x01' || dartEngine(m) ? !m.pending.length : !(ui.botTurn?.darts?.length);
  botTimer = setTimeout(() => { botTimer = null; botStep(); }, who === 'bull' ? 900 : fresh ? 850 : 620);
}
function botStep() {
  const m = S.current;
  if (!m || m.done || S.screen !== 'game') return;
  if (inBulloff()) {
    const s = bullNext(m.bull);
    if (s === null || !isBot(m.sides[s][0])) return;
    ui.boPending = { ...throwBull(bot(m.sides[s][0]).sigma), fly: true };
    botTimer = setTimeout(() => { botTimer = null; if (ui.boPending && inBulloff()) bullPlace(ui.boPending.x, ui.boPending.y); }, 1100);
    render();
    return;
  }
  const pid = curThrowerOf(m);
  if (!isBot(pid)) return;
  const b = bot(pid);
  ui.botMarks ??= {};
  const E = dartEngine(m);
  if (E) { // Dart für Dart (Cricket, Mickey Mouse, Fußball, Killer, Tic Tac Toe, Scram)
    const s = E.curSide(m);
    if (!m.pending.length) ui.botMarks[s] = [];
    const aim = E.aim(m), d = throwAt(aim, sigmaFor(aim, b.sigma, b.dsigma));
    ui.botMarks[s] = [...(ui.botMarks[s] || []), { x: d.x, y: d.y, at: Date.now() }];
    handle(E.throwDart(m, d.n, d.m));
    return;
  }
  if (m.game === 'x01') {
    const s = X.curSide(m);
    if (!m.pending.length) ui.botMarks[s] = [];
    const d = x01BotDart(m, b.sigma, Math.random, b.dsigma);
    ui.botMarks[s] = [...(ui.botMarks[s] || []), { x: d.x, y: d.y, at: Date.now() }];
    handle(X.throwDart(m, d.n, d.m, { any: true }));
  } else {
    const s = G.curSide(m);
    if (!ui.botTurn || ui.botTurn.s !== s || ui.botTurn.mid !== m.id || ui.botTurn.n !== m.turns.length) { ui.botTurn = { s, mid: m.id, n: m.turns.length, darts: [] }; ui.botMarks[s] = []; }
    const d = partyBotDart(m, s, ui.botTurn.darts, b.sigma, Math.random, b.dsigma);
    ui.botTurn.darts.push(d);
    ui.botMarks[s] = [...ui.botMarks[s], { x: d.x, y: d.y, at: Date.now() }];
    if (partyTurnDone(m, s, ui.botTurn.darts)) {
      const darts = ui.botTurn.darts;
      ui.botTurn = null;
      handle(G.submit(m, partyValue(m, s, darts), darts.map((x) => ({ n: x.n, m: x.m, before: null, target: null }))));
    } else render();
  }
}

/* ---------------- Bot-Sprüche: max. 3 pro Spiel und Bot (Start · ein Moment · Ende) ---------------- */
function line(m, id, kind, slot) {
  const b = bot(id);
  ui.lines ??= {};
  const k = `${m.id}:${id}`, used = (ui.lines[k] ??= { slots: [], said: [] });
  if (used.slots.includes(slot) || used.slots.length >= 3) return null;
  const pool = (b.lines[kind] || []).filter((x) => !used.said.includes(x));
  if (!pool.length) return null;
  const text = pool[Math.floor(Math.random() * pool.length)];
  used.slots.push(slot); used.said.push(text);
  return text;
}
function speak(m, id, kind, chance = 1, slot = kind === 'start' ? 'start' : 'mid') {
  if (S.prefs.botTalk !== true) return; // Bot-Sprüche standardmäßig aus (Einstellungen › Bot-Sprüche)
  if (Math.random() > chance) return;
  const text = line(m, id, kind, slot);
  if (!text) return;
  ui.speech ??= {};
  ui.speech[id] = { text, until: Date.now() + 3800 };
  setTimeout(() => { if (S.screen === 'game') render(); }, 3900);
}
function greet(m) {
  botsInMatch(m).forEach((id, i) => setTimeout(() => {
    if (S.current !== m) return;
    const b = bot(id);
    if (!b.random) speak(m, id, 'start');
    else if (b.startLine) say1(id, b.startLine);
    render();
  }, 400 + i * 700));
}
/** Spruch direkt anzeigen (gleiche Sprechblase und Dauer wie bei den anderen Bots) */
function say1(id, text) {
  if (S.prefs.botTalk !== true) return;
  ui.speech ??= {};
  ui.speech[id] = { text, until: Date.now() + 3800 };
  setTimeout(() => { if (S.screen === 'game') render(); }, 3900);
}
/** Zufallssprüche: zu Spielbeginn ausgelost (Sprüche + Aufnahmen 2–8), hier nach der passenden eigenen Aufnahme gesagt */
function planBots(m) {
  ui.botPlans ??= {};
  ui.botPlans[m.id] = Object.fromEntries(botsInMatch(m).filter((id) => bot(id).random).map((id) => [id, { ...planLines(bot(id)), said: [] }]));
}
function randomLine(m, id) {
  const plan = ui.botPlans?.[m.id]?.[id];
  if (!plan) return;
  const n = m.game === 'x01' ? m.legs.reduce((a, l) => a + l.turns.filter((t) => t.pid === id).length, 0) : m.turns.filter((t) => t.pid === id).length;
  const k = plan.turns.indexOf(n);
  if (k < 0 || plan.said.includes(n)) return;
  plan.said.push(n);
  say1(id, plan.lines[k]);
}

/* ---------------- Ausbullen ---------------- */
const inBulloff = () => !!(S.current?.bull && !S.current.bull.done);
let boTimer = null;
function finishBulloff() {
  const m = S.current, b = m?.bull;
  clearTimeout(boTimer);
  if (!b || b.winner === null) return;
  b.done = true;
  m.first = b.winner;
  if (m.game === 'x01') m.legs[0].starter = b.winner;
  ui.boResult = null;
  greet(m);
  render();
}
function bullPlace(x, y) {
  const m = S.current, res = bullThrow(m.bull, x, y);
  ui.boPending = null;
  if (!res) return render();
  clearTimeout(boTimer);
  if (res.type === 'winner') { ui.boResult = res; boTimer = setTimeout(finishBulloff, 2800); }
  else if (res.type === 'tie') { ui.boResult = res; boTimer = setTimeout(() => { ui.boResult = null; render(); }, 2600); }
  render();
}
/** Neues Match anlegen (inkl. Ausbullen, wenn gewählt und mehr als eine Seite). */
function newMatch(game, sides, opts, first, bull) {
  if (game === 'x01' && opts.start === 501 && ui.x01Var !== 'other') opts = { ...opts, in: 'single', out: 'double' }; // 501-Karte: nie Double In, immer Double Out
  const m = createMatch(game, sides, opts, first);
  if (bull && sides.length > 1) m.bull = createBulloff(sides.length);
  ui.boPending = null; ui.boResult = null; ui.swapKey = undefined; ui.botMarks = {}; ui.botTurn = null; ui.speech = {}; ui.endLines = null;
  planBots(m);
  if (!m.bull) greet(m);
  return m;
}

function buildSides() {
  const L = S.lineup;
  if (!S.teamMode) return L.map((e) => [e.id]);
  const groups = new Map();
  for (const e of L) { if (!groups.has(e.team)) groups.set(e.team, []); groups.get(e.team).push(e.id); }
  return [...groups.keys()].sort().map((k) => groups.get(k));
}

function startGame() {
  if (!S.lineup.length) { toast('Mindestens ein Spieler'); return render(); }
  const sides = buildSides();
  if (S.teamMode && sides.length < 2) { toast('Mindestens zwei Teams nötig'); return render(); }
  if (!S.lineup.some((e) => !isBot(e.id))) { toast('Mindestens ein Mensch muss mitspielen'); return render(); }
  if (S.game === 'football' && (sides.length !== 2 || sides.some((x) => x.length !== 1))) { toast('Fußball spielt man einer gegen einen – genau zwei Spieler'); return render(); }
  if (TWO_SIDES.has(S.game) && S.game !== 'football' && sides.length !== 2) { toast(`${GAMES[S.game].title} spielt man mit genau zwei Seiten`); return render(); }
  if (MIN_TWO.has(S.game) && sides.length < 2) { toast(`${GAMES[S.game].title} braucht mindestens zwei Seiten`); return render(); }
  const fr = S.lineup.filter((e) => e.friend), remote = fr.filter((e) => e.friend.mode === 'remote'), guests = S.lineup.filter((e) => e.guest);
  if (remote.length && (remote.length > 1 || S.lineup.length !== 2 || S.teamMode || !S.lineup.some((e) => e.id === S.mainId))) {
    toast('Online spielst du allein gegen einen Freund – nur ihr zwei in der Liste'); return render();
  }
  S.current = newMatch(S.game, sides, S.opts[S.game], remote.length ? Math.floor(Math.random() * 2) : 0, S.anwurf === 'bull' && !remote.length);
  if (guests.length) S.current.names = { ...(S.current.names || {}), ...Object.fromEntries(guests.map((e) => [e.id, e.name])) };
  S.lineup = S.lineup.filter((e) => !e.guest); // Gäste gibt es nur für dieses Spiel – beim nächsten Mal neu eingeben
  if (fr.length) {
    const m = S.current, me = myBannerData();
    m.names = { ...(m.names || {}), [S.mainId]: nameOf(S.mainId), ...Object.fromEntries(fr.map((e) => [e.id, e.name])) };
    m.friends = fr.map((e) => ({ pid: e.id, uid: e.friend.uid, name: e.name, mode: e.friend.mode }));
    m.banners = { [S.mainId]: me, ...Object.fromEntries(fr.map((e) => [e.id, { name: e.name, avg: e.banner?.avg ?? null }])) };
  }
  if (CAM_GAMES.has(S.game) && S.prefs.camPlay === false) S.current.camera = false;
  addBanners(S.current);
  if (remote.length) {
    const m = S.current, f = remote[0];
    m.online = { gid: m.id, role: 'host', rev: 0, status: 'invited', other: f.name };
    S.screen = 'game'; ui.entry = ''; ui.modal = null; ui.moment = null; ui.mult = 1;
    render();
    invite(m, { uid: f.friend.uid, name: f.name }).then(render).catch((e) => { if (S.current === m) S.current = null; S.screen = 'setup'; toast(errMsg(e)); render(); });
    return;
  }
  showVs(S.current);
  warmCalls();
  S.screen = 'game';
  ui.entry = ''; ui.modal = null; ui.moment = null; ui.mult = 1;
  requestWakeLock();
  render();
}

/** Banner aller Seiten fürs VS-Intro (je Seite der Erste): ich mit Ø und Pokalen, Freunde wie vom Server, Bots mit ihrem Ø */
function addBanners(m) {
  if (m.sides.length < 2) return;
  const b = { ...(m.banners || {}) };
  for (const side of m.sides) {
    const id = side[0];
    if (b[id]) continue;
    b[id] = id === S.mainId ? myBannerData()
      : isBot(id) ? { name: bot(id).name, avg: bot(id).avg, bot: id }
      : profile(id) ? { name: nameOf(id), avg: overview(S.matches, id).avg }
      : { name: nameOf(id), avg: null };
  }
  m.banners = b;
}

/** VS-Intro mit Bannern gibt es nicht mehr (auf Wunsch komplett entfernt) – das Spiel beginnt sofort. */
function showVs() { ui.vs = null; }

function addToLineup(id) {
  if (!id) return;
  if (S.lineup.some((e) => e.id === id)) { toast(`${nameOf(id)} ist schon dabei`); return render(); }
  if (S.lineup.length >= MAX_PLAYERS) { toast(`Maximal ${MAX_PLAYERS} Spieler`); return render(); }
  const teams = S.lineup.map((e) => e.team);
  const team = teams.filter((t) => t === 'A').length <= teams.filter((t) => t === 'B').length ? 'A' : 'B';
  S.lineup.push({ id, team });
  render();
}

/* ---------------- Spieler hinzufügen: Live-Prüfung des Namens, Suche ---------------- */
function focusSheet() { if (ui.addTab === 'guest') setTimeout(() => $('#newPlayer')?.focus(), 60); }
/** Gast-Name: nicht wie ein Bot, ein Profil oder jemand, der schon mitspielt (Groß/Klein egal) */
const guestTaken = (n) => { const k = n.trim().toLowerCase(); return !!k && (nameTaken(n) || S.lineup.some((e) => nameOf(e.id).toLowerCase() === k)); };
function checkName() {
  const inp = $('#newPlayer'), hint = $('#nameHint'), btn = $('#addNewBtn');
  if (!inp) return;
  const n = inp.value.trim(), taken = guestTaken(n);
  if (hint) hint.textContent = taken ? `„${n}“ gibt es schon – bitte einen anderen Namen wählen.` : '';
  inp.classList.toggle('bad', taken);
  if (btn) btn.disabled = !n || taken;
}
/* ---------------- Konto & Freunde (Server) ---------------- */
const errMsg = (e) => e?.message || 'Unbekannter Fehler';
async function loadFriends() {
  if (!auth.user) return;
  ui.friends ??= {};
  if (auth.user.demo) { ui.friends.data = demoFriends(); ui.friends.error = null; render(); return; } // Demo: erfundene Freunde, kein Server
  try { ui.friends.data = await api('GET', 'api/friends'); ui.friends.error = null; }
  catch (e) { ui.friends.error = errMsg(e); }
  render();
}
let searchTimer = null, nameTimer = null, crTimer = null;
function searchFriends(q) {
  ui.fsearch = { ...(ui.fsearch || {}), q, busy: true, error: null };
  clearTimeout(searchTimer);
  if (q.length < 2) { ui.fsearch.users = null; render(); return; }
  if (auth.user?.demo) { ui.fsearch = { q, busy: false, error: 'In der Demo nicht verfügbar – melde dich an, um Freunde zu suchen.' }; render(); return; }
  searchTimer = setTimeout(async () => {
    try { const r = await api('GET', `api/users/search?q=${encodeURIComponent(q)}`); if (ui.fsearch?.q === q) ui.fsearch = { q, users: r.users }; }
    catch (e) { if (ui.fsearch?.q === q) ui.fsearch = { q, error: errMsg(e) }; }
    render();
  }, 250);
}
/** Live-Prüfung des Namens bei der Registrierung */
function checkAuthName(v) {
  const a = ui.auth, hint = $('#authNameHint');
  clearTimeout(nameTimer);
  if (!a || !hint) return;
  const n = v.trim();
  if (!n) { a.nameOk = false; a.nameHint = ''; hint.textContent = 'Freunde finden dich darüber · ohne Leerzeichen'; hint.className = 'name-hint'; return; }
  // Zu lang: sofort melden (ohne Server-Anfrage) – die Grenze steht nur hier, nicht schon vorher im Hinweis
  if (n.length > USERNAME_MAX) { a.nameOk = false; a.nameHint = `Benutzername zu lang – höchstens ${USERNAME_MAX} Zeichen.`; hint.textContent = a.nameHint; hint.className = 'name-hint bad'; return; }
  nameTimer = setTimeout(async () => {
    try {
      const r = await api('GET', `api/auth/username?name=${encodeURIComponent(n)}`);
      if ($('#authName')?.value.trim() !== n) return;
      a.nameOk = r.available; a.nameHint = r.available ? `„${r.name}“ ist frei.` : r.reason;
    } catch (e) { a.nameOk = false; a.nameHint = errMsg(e); }
    const h = $('#authNameHint'); if (h) { h.textContent = a.nameHint; h.className = `name-hint ${a.nameOk ? 'ok' : 'bad'}`; }
  }, 300);
}
async function authCall(fn) {
  const a = ui.auth;
  a.busy = true; a.error = null; render();
  try { await fn(); } catch (e) { a.error = errMsg(e); }
  a.busy = false; render();
}
async function friendCall(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(typeof okMsg === 'function' ? okMsg(r) : okMsg); }
  catch (e) { toast(errMsg(e)); }
  if (ui.fsearch?.q) searchFriends(ui.fsearch.q);
  await loadFriends();
}
async function openFriend(id) {
  const f = ui.friends?.data?.friends?.find((x) => x.id === id);
  ui.friend = { id, name: f?.username, data: null };
  S.screen = 'friend'; render(); window.scrollTo(0, 0);
  if (auth.user?.demo) { ui.friend.data = demoFriend(id); if (!ui.friend.data) ui.friend.error = 'Freund nicht gefunden'; render(); return; }
  try { const d = await api('GET', `api/friends/${encodeURIComponent(id)}`); if (ui.friend?.id === id) ui.friend.data = d; }
  catch (e) { if (ui.friend?.id === id) ui.friend.error = errMsg(e); }
  render();
}

document.addEventListener('input', (e) => {
  if (e.target.id === 'authName') checkAuthName(e.target.value);
  if (e.target.id === 'friendSearch') searchFriends(e.target.value.trim().replace(/^@/, ''));
  if (e.target.id === 'newPlayer') checkName();
  if (e.target.id === 'pbSearch') {
    const q = e.target.value.trim().toLowerCase(); ui.pbQ = e.target.value;
    let n = 0;
    document.querySelectorAll('.pb-grid .pbg-i').forEach((r) => { const ok = r.dataset.name.includes(q); r.hidden = !ok; if (ok) n++; });
    const nr = document.querySelector('.pbg-none'); if (nr) nr.hidden = n > 0;
  }
  if (e.target.id === 'pSearch') {
    const q = e.target.value.trim().toLowerCase();
    let n = 0;
    document.querySelectorAll('.plist-pick .srow[data-name]').forEach((r) => { const ok = r.dataset.name.includes(q); r.hidden = !ok; if (ok) n++; });
    const nr = document.querySelector('.nores'); if (nr) nr.hidden = n > 0;
  }
});

const throwOne = (m, n, mult) => (dartEngine(m) ? dartEngine(m).throwDart(m, n, mult) : X.throwDart(m, n, mult));

/* ---------------- Offene Spiele (bis zu 3) ---------------- */
const MAX_OPEN = 3;
/** Alle offenen Spiele: das aktuelle (falls nicht fertig) und die geparkten */
const openGames = () => [...(S.current && !S.current.done ? [S.current] : []), ...(S.parked || []).filter((x) => x && !x.done)];
/** Laufendes Spiel zur Seite legen (ganz vorn in die Liste), damit ein anderes starten kann */
function parkCurrent() {
  const m = S.current;
  if (!m || m.done || m.online) return;
  S.parked = [m, ...(S.parked || []).filter((x) => x.id !== m.id)].slice(0, MAX_OPEN - 1);
  S.current = null; ui.botMarks = {}; ui.botTurn = null; ui.aimPos = null;
}

/* ---------------- Aktionen ---------------- */
const field = (id) => ($(`#${id}`)?.value || '').trim();
/** Startpunkte der X01-Kachel unter Partyspiel (501 gibt es nur über die große Karte) */
const X01_OTHER = [101, 301, 701, 1001];

const actions = {
  /* Anmeldung: E-Mail oder Name → Passwort bzw. (nur mit E-Mail) Registrierung */
  authEmail() {
    const email = field('authEmail');
    if (!email) return $('#authEmail')?.focus();
    ui.auth.email = email;
    authCall(async () => {
      const r = await api('POST', 'api/auth/email', { email });
      // Mit Namen nur anmelden – ein neues Konto braucht eine E-Mail
      if (r.byName && !r.exists) { ui.auth.error = `Kein Konto mit dem Namen „${email}“. Neu hier? Dann mit deiner E-Mail registrieren.`; return; }
      ui.auth.step = r.exists ? 'login' : 'register';
      ui.auth.nameHint = ''; ui.auth.nameOk = false;
      setTimeout(() => $(r.exists ? '#authPw' : '#authName')?.focus(), 60);
    });
  },
  pwShow() { if (ui.auth) { ui.auth.show = !ui.auth.show; render(); } },
  authBack() { ui.auth = { step: 'email', email: ui.auth?.email || '' }; render(); setTimeout(() => $('#authEmail')?.focus(), 60); },
  authLogin() {
    const password = $('#authPw')?.value || '';
    if (!password) return $('#authPw')?.focus();
    authCall(async () => {
      const r = await api('POST', 'api/auth/login', { email: ui.auth.email, password });
      ui.auth = null; S.screen = 'home'; S.tab = 'play';
      await login(r.user);
      loadFriends(); loadCalls(r.user.id);
    });
  },
  authForgot() {
    authCall(async () => { await api('POST', 'api/auth/forgot', { email: ui.auth.email }); ui.auth.step = 'sent'; });
  },
  authReset() {
    const password = $('#authPw')?.value || '', pw2 = $('#authPw2')?.value || '';
    if (!password) return $('#authPw')?.focus();
    if (password !== pw2) { ui.auth.error = 'Die beiden Passwörter sind nicht gleich.'; return render(); }
    authCall(async () => {
      const r = await api('POST', 'api/auth/reset', { token: ui.auth.token, password });
      ui.auth = null; S.screen = 'home'; S.tab = 'play';
      await login(r.user);
      loadFriends(); loadCalls(r.user.id);
      toast('Neues Passwort gespeichert');
    });
  },
  authRegister() {
    const username = field('authName'), password = $('#authPw')?.value || '', pw2 = $('#authPw2')?.value || '';
    if (!username) return $('#authName')?.focus();
    if (password !== pw2) { ui.auth.error = 'Die beiden Passwörter sind nicht gleich.'; return render(); }
    authCall(async () => {
      const r = await api('POST', 'api/auth/register', { email: ui.auth.email, password, username });
      ui.auth = null; S.screen = 'home'; S.tab = 'play';
      await login(r.user);
      loadFriends(); loadCalls(r.user.id);
    });
  },
  /** Anmeldung / Startseite › Demo starten: episches Apple-Intro (Stern + DARTVADER Metallschrift), dahinter lädt sofort die Demo */
  simUser() {
    if (!startDemo('Demo-Spieler', (pid) => generateSimUser({ mainId: pid }))) { toast('Erst mit deinem Konto anmelden'); return; }
    ui.friends = null; loadFriends(); // Demo: erfundene Freunde gleich bereit
    ui.auth = null; S.screen = 'home'; S.tab = 'play';
    // Beim allerersten Demo-Start: kurze Tour durch die drei Reiter (danach nie wieder, auch nicht nach Neuladen)
    let seen = true;
    try { seen = !!localStorage.getItem('darts.demoTour'); localStorage.setItem('darts.demoTour', '1'); } catch (e) { seen = true; }
    if (!seen) { ui.tour = 1; ui.tourZoom = false; ui.tourHint = false; ui.tourBusy = true; tourZoomIn(reducedTour() ? 300 : 2500); }
    const reduced = S.prefs.motion === false || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      document.querySelector('.demo-splash')?.remove();
      const sp = document.createElement('div');
      sp.className = 'demo-splash';
      sp.setAttribute('role', 'status');
      sp.setAttribute('aria-label', 'Dartvader Demo startet');
      // schlicht: das App-Logo und darunter der Name – kein Rot, kein Lichtstreif
      sp.innerHTML = `<div class="ds-core">${crestLine({ size: 260 })}</div>`; // Stern + Name in Metall, wie das Start-Logo
      const done = () => {
        if (sp.dataset.bye) return;
        sp.dataset.bye = '1';
        sp.classList.add('out');
        setTimeout(() => sp.remove(), 520);
      };
      sp.addEventListener('click', done);
      document.body.appendChild(sp);
      setTimeout(done, 2050);
    }
    render(); window.scrollTo(0, 0);
  },
  /* Demo-Tour: Antippen irgendwo → nächster Schritt (Play → Stats → More → los geht's auf Play) */
  tourNext() {
    if (!ui.tour || ui.tourBusy) return;
    ui.tourBusy = true; ui.tourHint = false; clearTimeout(tourHintT);
    const next = ui.tour + 1;
    if (next > 3) { // Ende: sauber ausblenden, zurück zu Play und in einer ruhigen Bewegung auf volle Größe fahren
      ui.tourExit = true; tourApply();
      setTimeout(() => {
        ui.tour = 1; S.tab = 'play'; S.screen = 'home';
        render(); window.scrollTo(0, 0);
        requestAnimationFrame(() => {
          ui.tourZoom = false; tourApply();
          setTimeout(() => { ui.tour = null; ui.tourExit = false; ui.tourBusy = false; tourApply(); render(); }, 650);
        });
      }, 260);
      return;
    }
    // Rahmen und Zoom bleiben: oben gleitet die nächste Seite von rechts herein, unten wandert der Ring zum nächsten Reiter
    ui.tour = next; S.tab = TOUR[next - 1].tab; S.screen = 'home';
    if (S.tab === 'stats') { S.statsPeriod = 'all'; S.statsSub = 'more'; } // Statistik: der rechte Unter-Reiter (Verläufe)
    render(); window.scrollTo(0, 0);
    const page = document.querySelector('#app main.page');
    if (page) { page.classList.remove('tour-slide'); void page.offsetWidth; page.classList.add('tour-slide'); }
    tourZoomIn(700);
  },
  demoExit() {
    ui.modal = null; ui.showLogin = false; ui.auth = null; ui.toast = null;
    exitDemo(); render(); window.scrollTo(0, 0);
  },
  async logout() {
    ui.modal = null; ui.showLogin = true; toast('Wird gesichert …'); render();
    if (!(await logout())) { ui.modal = { type: 'logoutUnsynced' }; render(); return; }
    ui.friends = null; ui.fsearch = null; ui.friend = null; ui.toast = null; clearCalls(); render();
  },
  async logoutForce() { ui.modal = null; ui.showLogin = true; await logout(true); clearCalls(); ui.friends = null; ui.fsearch = null; ui.friend = null; render(); },
  pwOpen() { ui.modal = { type: 'password' }; render(); setTimeout(() => $('#pwOld')?.focus(), 60); },
  async pwSave() {
    const current = $('#pwOld')?.value || '', next = $('#pwNew')?.value || '';
    ui.modal = { type: 'password', busy: true }; render();
    try { await api('POST', 'api/me/password', { current, next }); ui.modal = null; toast('Passwort geändert'); }
    catch (e) { ui.modal = { type: 'password', error: errMsg(e) }; }
    render();
  },
  delAcct() { ui.modal = { type: 'delAcct' }; render(); setTimeout(() => $('#delPw')?.focus(), 60); },
  async delAcctForce() {
    const password = $('#delPw')?.value || '';
    ui.modal = { type: 'delAcct', busy: true }; render();
    try { await api('DELETE', 'api/me', { password }); forget(); clearCalls(); ui.modal = null; ui.friends = null; ui.fsearch = null; ui.auth = null; toast('Konto gelöscht'); }
    catch (e) { ui.modal = { type: 'delAcct', error: errMsg(e) }; }
    render();
  },
  /* Eigener Caller */
  callerOpen() { ui.modal = null; ui.caller = { sel: ui.caller?.sel ?? 180 }; S.screen = 'caller'; render(); window.scrollTo(0, 0); },
  crBack() { cancelRecording(); clearInterval(crTimer); ui.caller = null; S.screen = 'home'; S.tab = 'friends'; ui.modal = { type: 'settings' }; render(); window.scrollTo(0, 0); }, // zurück in die Einstellungen
  crSel(el) {
    if (isRecording()) return;
    ui.caller = { sel: Number(el.dataset.v) }; render();
    document.querySelector('.crec')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },
  async crRec() {
    const c = ui.caller;
    if (c.rec?.state === 'wait' || isRecording()) return;
    c.err = null; c.rec = { state: 'wait' }; render(); // erst „Mikrofon wird freigegeben …“, Stopp gibt es noch nicht
    try {
      await startRecording((lv) => { const el = $('#crLevel'); if (el) el.style.transform = `scaleX(${lv.toFixed(3)})`; });
    } catch (e) {
      c.rec = null; c.err = e.name === 'NotAllowedError' ? 'Kein Zugriff aufs Mikrofon – bitte in den Einstellungen des Browsers erlauben.' : errMsg(e); render(); return;
    }
    if (ui.caller !== c) { cancelRecording(); return; } // Screen inzwischen verlassen
    const t0 = Date.now(); // die 5 s zählen erst ab jetzt, nicht schon während der Mikrofon-Abfrage
    c.rec = { state: 'rec' }; render();
    clearInterval(crTimer);
    crTimer = setInterval(() => {
      const sec = (Date.now() - t0) / 1000, el = $('#crTime');
      if (el) el.textContent = `${sec.toFixed(1).replace('.', ',')} s`;
      if (sec >= 5) actions.crStop();
    }, 100);
  },
  async crStop() {
    clearInterval(crTimer);
    const c = ui.caller;
    if (!c || c.rec?.state !== 'rec' || !isRecording()) return; // Stopp nur, wenn die Aufnahme wirklich läuft
    try {
      const r = await stopRecording();
      if (!r) { c.rec = null; render(); return; }
      c.rec = { state: 'done', ...r }; playBuffer(r.buffer);
    }
    catch (e) { c.rec = null; c.err = errMsg(e); }
    render();
  },
  crPlayNew() { playBuffer(ui.caller?.rec?.buffer); },
  crPlay() { playCall(ui.caller.sel); },
  async crSave() {
    const c = ui.caller, r = c.rec;
    c.busy = true; render();
    try { await saveCall(c.sel, r.wav, r.buffer); c.rec = null; toast(`Ansage für ${c.sel} gespeichert`); }
    catch (e) { c.err = errMsg(e); }
    c.busy = false; render();
  },
  async crDel() {
    const c = ui.caller;
    try { await deleteCall(c.sel); toast(`Ansage für ${c.sel} gelöscht`); } catch (e) { c.err = errMsg(e); }
    render();
  },
  /* Spielhistorie */
  history() { ui.histFrom = S.tab; ui.openHist = null; ui.modal = null; S.screen = 'history'; render(); window.scrollTo(0, 0); },
  histBack() { S.screen = 'home'; S.tab = ui.histFrom || 'play'; ui.openHist = null; render(); window.scrollTo(0, 0); },
  histOpen(el) { ui.modal = { type: 'hist', id: el.dataset.v }; ui.mdLeg = null; ui.mdRounds = false; render(); document.querySelector('.sheet')?.scrollTo(0, 0); }, // Details als Fenster in der Mitte
  mdLeg(el) { const i = Number(el.dataset.v); ui.mdLeg = ui.mdLeg === i ? null : i; render(); }, // Match-Details: Leg auf-/zuklappen (jede Aufnahme)
  mdRounds() { ui.mdRounds = !ui.mdRounds; render(); }, // Partyspiel: Verlauf Runde für Runde
  histFilter(el) { ui.histFilter = el.dataset.v; ui.openHist = null; render(); },
  histDel(el) {
    const r = historyRows(S.matches, S.mainId).find((x) => x.id === el.dataset.v);
    if (!r) return;
    const label = `${r.game === 'x01' && r.start ? r.start : GAMES[r.game]?.title || r.game} · ${new Date(r.date).toLocaleDateString('de-DE')} · ${r.result}`;
    ui.modal = { type: 'histDel', id: r.id, label }; render();
  },
  histDelForce() {
    const id = ui.modal?.id;
    ui.modal = null; ui.openHist = null;
    if (id && deleteMatch(S, id)) toast('Spiel gelöscht');
    render();
  },
  /* Freunde */
  friendsReload() { ui.friends = null; render(); loadFriends(); },
  friendAdd(el) { friendCall(() => api('POST', 'api/friends', { username: el.dataset.v }), (r) => (r.status === 'friend' ? `Ihr seid jetzt Freunde` : `Anfrage an ${r.user.username} gesendet`)); },
  friendAccept(el) { friendCall(() => api('POST', `api/friends/${encodeURIComponent(el.dataset.v)}/accept`, {}), 'Freund hinzugefügt'); },
  friendDecline(el) { friendCall(() => api('DELETE', `api/friends/${encodeURIComponent(el.dataset.v)}`), 'Anfrage abgelehnt'); },
  friendCancel(el) { friendCall(() => api('DELETE', `api/friends/${encodeURIComponent(el.dataset.v)}`), 'Anfrage zurückgezogen'); },
  friendOpen(el) { openFriend(el.dataset.v); },
  friendRemove() { ui.modal = { type: 'friendRemove', name: ui.friend?.data?.user?.username || ui.friend?.name || '' }; render(); },
  async friendRemoveForce() {
    const id = ui.friend?.id;
    ui.modal = null;
    S.screen = 'home'; S.tab = 'friends'; ui.friend = null;
    await friendCall(() => api('DELETE', `api/friends/${encodeURIComponent(id)}`), 'Freund entfernt');
  },
  backFriends() { S.screen = 'home'; S.tab = 'friends'; ui.friend = null; render(); window.scrollTo(0, 0); loadFriends(); },
  tab(el) {
    const to = el.dataset.v, quiet = S.prefs.motion === false || matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Play verlassen: die Kästen verschwinden schnell nacheinander, erst dann wechselt der Reiter
    if (S.screen === 'home' && S.tab === 'play' && to !== 'play' && !quiet && !ui.plGo) {
      const pg = document.querySelector('#app main.page');
      if (pg && !ui.plOut) {
        ui.plOut = true;
        [...pg.children].forEach((k, i) => k.animate([{ opacity: 1, transform: 'none', filter: 'none' }, { opacity: 0, transform: 'translateY(-10px) scale(.96)', filter: 'blur(4px)' }],
          { duration: 150, delay: i * 40, easing: 'ease-in', fill: 'forwards' }));
        setTimeout(() => { ui.plOut = false; ui.plGo = true; try { actions.tab(el); } finally { ui.plGo = false; } }, 240);
      }
      return;
    }
    const enterPlay = to === 'play' && (S.tab !== 'play' || S.screen !== 'home') && !quiet; // Play: Kästen erscheinen gleich einzeln
    if (el.dataset.v === 'stats' && S.tab !== 'stats') { S.statsPeriod = 'all'; S.statsSub = 'doubles'; } // Statistik startet immer mit „Gesamt“ und im Reiter Doppel
    S.tab = el.dataset.v; S.screen = 'home'; if (S.current && S.current.done) S.current = null;
    ui.kvPage = 0; // Überblick: Karten-Box auf Seite 1
    render(); window.scrollTo(0, 0);
    if (enterPlay) {
      const pg = document.querySelector('#app main.page');
      [...(pg?.children || [])].forEach((k, i) => k.animate([{ opacity: 0, transform: 'translateY(14px) scale(.97)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'none' }],
        { duration: 340, delay: i * 50, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }));
    }
    if (S.tab === 'friends') { loadFriends(); loadConfirms(); }
  },
  rename() { ui.modal = { type: 'rename' }; render(); setTimeout(() => $('#nameField')?.focus(), 50); },
  async saveName() {
    const n = field('nameField');
    if (!n) return;
    if (n === auth.user?.username) { ui.modal = null; return render(); }
    const other = findProfile(n);
    if (other && other.id !== S.mainId) { ui.modal = { type: 'rename', error: `„${other.name}“ ist schon einer deiner Mitspieler.` }; return render(); }
    try { const r = await api('PATCH', 'api/me', { username: n }); setUser(r.user); ui.modal = null; toast('Name geändert'); }
    catch (e) { ui.modal = { type: 'rename', error: errMsg(e) }; }
    render();
  },
  settings() { ui.modal = { type: 'settings' }; render(); },
  profileOpen() { ui.modal = { type: 'profile' }; render(); },
  dartRemove() { delete S.prefs.myDart; render(); },
  /** Eigenen Dart nachjustieren (Profil): Flight-Form, Rillen ±, Metall, Flight-Farbe */
  dartSet(el) {
    const sp = cleanSpec(S.prefs.myDart); if (!sp) return;
    const k = el.dataset.k, v = el.dataset.v;
    if (k === 'shape') sp.flight.shape = v;
    else if (k === 'metal') sp.metal = v;
    else if (k === 'color') sp.flight.colors = [v];
    else if (k === 'tex') { if (v === 'off') sp.flight.texOff = true; else delete sp.flight.texOff; }
    else if (k === 'rings') {
      // gleichmäßig über die bisherige Grip-Zone verteilen (ohne erkannte Zone: Mitte des Barrels)
      const r = sp.rings, n = Math.max(0, Math.min(MAX_RINGS, r.length + Number(v)));
      const a = r.length > 1 ? r[0] : 0.2, b = r.length > 1 ? r[r.length - 1] : 0.8;
      sp.rings = Array.from({ length: n }, (_, i) => +(n === 1 ? (a + b) / 2 : a + (b - a) * i / (n - 1)).toFixed(3));
    }
    S.prefs.myDart = sp; render();
  },
  /* Rekord-Karte/Zeile in der Statistik → Leg bzw. Match im Detail */
  rec(el) {
    const d = el.dataset, num = (v) => (v === '' || v === undefined ? null : Number(v));
    ui.modal = { type: 'leg', mid: d.m, li: num(d.l), ti: num(d.t), pid: d.p }; ui.mdLeg = null; ui.mdRounds = false; render();
    document.querySelector('.sheet')?.scrollTo(0, 0);
  },
  statsWho() { S.statsPid = S.mainId; render(); }, // keine Spielerwahl mehr – immer der Hauptspieler
  statsPick(el) { S.statsPid = el.dataset.v; ui.modal = null; ui.heatSel = null; render(); },
  period(el) { S.statsPeriod = el.dataset.v; if (ui.modal?.type === 'period') ui.modal = null; render(); },
  periodPick() { ui.modal = { type: 'period' }; render(); },
  statsMode(el) { // Modus für die Statistik an/aus; mindestens einer bleibt (sonst wieder 501)
    const k = el.dataset.v, cur = Array.isArray(S.statsModes) && S.statsModes.length ? S.statsModes : ['501'];
    const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
    S.statsModes = next.length ? next : ['501']; render();
  },
  statsModesReset() { S.statsModes = ['501']; render(); },
  theme(el) { S.prefs.design = el.dataset.v; S.prefs.neon = false; render(); }, // Einstellungen › Design (Farbe)
  dblSort(el) { // Doppel-Tabelle: nach Spalte sortieren, gleiche Spalte nochmal = Richtung umdrehen
    const k = el.dataset.v, cur = ui.dblSort || { k: 'rate', dir: -1 };
    ui.dblSort = cur.k === k ? { k, dir: -cur.dir } : { k, dir: k === 'k' ? 1 : -1 }; render();
  },
  landingGo() { ui.landing = false; render(); window.scrollTo(0, 0); }, // Startseite → App (neuer Verlauf-Eintrag)
  ovMore() { ui.ovMore = !ui.ovMore; render(); }, // Überblick: Top 10, Auffällig, High Finish erst nach „Mehr“
  statsParty() { // Partyspiele (alle X01-Varianten) an/aus
    const extra = availableModes(S.matches, S.mainId).filter((k) => k !== '501');
    const on = Array.isArray(S.statsModes) && S.statsModes.some((k) => k !== '501');
    S.statsModes = on ? ['501'] : ['501', ...extra]; render();
  },
  statsFold(el) { ui.statsOpen ??= new Set(); const k = el.dataset.v; if (ui.statsOpen.has(k)) ui.statsOpen.delete(k); else ui.statsOpen.add(k); render(); },
  statsSub(el) { ui.ovAnim = el.dataset.v === 'overview'; S.statsSub = el.dataset.v; ui.heatSel = null; ui.kvPage = 0; render(); window.scrollTo(0, 0); },
  heat(el) { ui.heatSel = ui.heatSel === el.dataset.v ? null : el.dataset.v; ui.dblCurve = null; render(); },
  openMatch(el) { ui.openMatch = ui.openMatch === el.dataset.v ? null : el.dataset.v; render(); },
  compare() { const [a, b] = comparePair(); S.cmpA = a; S.cmpB = b; S.screen = 'compare'; render(); window.scrollTo(0, 0); },
  backStats() { S.screen = 'home'; S.tab = 'stats'; render(); window.scrollTo(0, 0); },
  cmpWho(el) { ui.modal = { type: 'pickCmp', k: el.dataset.k }; render(); },
  cmpPick(el) { if (el.dataset.k === 'a') S.cmpA = el.dataset.v; else S.cmpB = el.dataset.v; ui.modal = null; render(); },
  play501() {
    const pid = S.statsPid && profile(S.statsPid) ? S.statsPid : S.mainId;
    S.game = 'x01'; S.opts.x01.start = 501;
    if (!S.lineup.some((e) => e.id === pid)) S.lineup.unshift({ id: pid, team: 'A' });
    S.lineup = S.lineup.slice(0, MAX_PLAYERS);
    S.screen = 'setup'; render(); window.scrollTo(0, 0);
  },
  wipe() { ui.modal = { type: 'wipe' }; render(); },
  demoWipe() { ui.modal = { type: 'demoWipe' }; render(); },
  demoWipeForce() { removeDemo(S); ui.modal = null; toast('Testdaten entfernt'); render(); },
  wipeForce() { resetAll(); ui.modal = null; releaseWakeLock(); render(); },
  home() {
    ui.modal = null; ui.moment = null; ui.entry = '';
    if (S.current && S.current.done) S.current = null;
    S.screen = 'home'; S.tab = 'play'; releaseWakeLock(); render();
  },
  pick(el) {
    // 501-Kachel: Stoff dehnt sich aus der Kachel auf Vollbild, dann wie bisher ins Setup
    if (el.classList?.contains('silk-hero') && introBusy()) return; // keine Stoff-Animation mehr beim Antippen – direkt ins Setup
    if (el.dataset.v === 'bruch') { S.screen = 'bruch'; render(); window.scrollTo(0, 0); return; }
    ui.rulesOpen = false;
    ui.setupFrom = S.screen === 'partyBrowse' ? 'partyBrowse' : null; // Zurück im Setup führt dorthin, woher man kam
    S.game = el.dataset.v; S.screen = 'setup'; ui.moreOpen = false;
    // X01: die große Karte ist immer 501; die Kachel unter Partyspiel spielt alle anderen Startpunkte (101 · 301 · 701 · 1001)
    if (S.game === 'x01') {
      ui.x01Var = el.dataset.var === 'other' ? 'other' : '501';
      const o = S.opts.x01;
      if (ui.x01Var === '501') o.start = 501;
      else if (o.start === 501 || !X01_OTHER.includes(o.start)) o.start = 301;
    }
    render(); window.scrollTo(0, 0);
  },
  /* Bruchchallenge */
  bruchStart(el) { S.bruch = BR.start(Number(el.dataset.v)); requestWakeLock(); render(); window.scrollTo(0, 0); },
  bruchTick(el) {
    const b = S.bruch; if (!b) return;
    const i = Number(el.dataset.v); b.done[i] = !b.done[i];
    if (BR.allDone(b)) bruchEnd('won'); else render();
  },
  bruchQuit() { if (S.bruch) bruchEnd('quit'); },
  bruchAgain() { ui.modal = null; S.screen = 'bruch'; render(); },
  bruchCancel() { ui.modal = { type: 'bruchCancel' }; render(); },
  bruchCancelForce() { S.bruch = null; ui.modal = null; releaseWakeLock(); toast('Challenge abgebrochen'); render(); }, // nichts gespeichert
  more() { ui.moreOpen = !ui.moreOpen; render(); },
  anwurf(el) { S.anwurf = el.dataset.v; render(); },
  resume(el) {
    const id = el?.dataset?.v;
    if (id && S.current?.id !== id) { // ein geparktes Spiel holen, das laufende parken
      const i = (S.parked || []).findIndex((x) => x.id === id);
      if (i < 0) return render();
      const [m] = S.parked.splice(i, 1);
      parkCurrent();
      S.current = m; ui.entry = ''; ui.modal = null; ui.moment = null; ui.mult = 1; ui.botMarks = {}; ui.botTurn = null; ui.swapKey = undefined; ui.aimPos = null;
    }
    if (!S.current || S.current.done) return render();
    S.screen = 'game'; requestWakeLock(); render();
  },
  opt(el) {
    const o = S.opts[S.game], k = el.dataset.k, v = el.dataset.v;
    o[k] = /^\d+$/.test(v) ? Number(v) : v;
    if (k === 'mode' && S.game === 'x01') o.target = o.mode === 'sets' ? 1 : 3; // Umschalten: Legs → First to 3, Sets → First to 1
    render();
  },
  teamMode(el) {
    S.teamMode = el.dataset.v === '1';
    if (S.teamMode) S.lineup.forEach((e, i) => { e.team = i === 0 ? 'A' : 'B'; });
    render();
  },
  teamSwap(el) { const e = S.lineup[Number(el.dataset.v)]; if (e) e.team = e.team === 'A' ? 'B' : 'A'; ui.prowSel = null; render(); }, // Team-Spalten: Pfeil wechselt die Seite
  team(el) {
    const e = S.lineup[Number(el.dataset.v)], letters = 'ABCDEF'.slice(0, Math.max(2, Math.min(6, S.lineup.length)));
    e.team = letters[(letters.indexOf(e.team) + 1) % letters.length];
    render();
  },
  addPlayer(el) { ui.addTeam = el?.dataset?.team || null; if (!ui.friends?.data) loadFriends(); ui.addFriend = null; ui.modal = { type: 'addPlayer' }; if (!['friend', 'guest', 'bot'].includes(ui.addTab)) ui.addTab = 'friend'; render(); focusSheet(); },
  addTab(el) { ui.addTab = el.dataset.v; ui.addFriend = null; render(); focusSheet(); if (el.dataset.v === 'friend') loadFriends(); },
  addFriendPick(el) { ui.addFriend = el.dataset.v; render(); },
  addFriendBack() { ui.addFriend = null; render(); },
  addFriend(el) {
    const f = (ui.friends?.data?.friends || []).find((x) => x.id === el.dataset.v), mode = el.dataset.mode;
    if (!f?.pid) return;
    if (S.lineup.some((e) => e.id === f.pid)) { toast(`${f.username} ist schon dabei`); return render(); }
    if (S.lineup.length >= MAX_PLAYERS) { toast(`Maximal ${MAX_PLAYERS} Spieler`); return render(); }
    if (mode === 'remote') {
      // Online: nur du gegen diesen Freund – andere Mitspieler fliegen raus, du kommst rein
      S.lineup = S.lineup.filter((e) => e.id === S.mainId);
      if (!S.lineup.length && S.mainId) S.lineup.push({ id: S.mainId, team: 'A' });
      S.teamMode = false;
    } else S.lineup = S.lineup.filter((e) => e.friend?.mode !== 'remote');
    const teams = S.lineup.map((e) => e.team);
    const team = teams.filter((t) => t === 'A').length <= teams.filter((t) => t === 'B').length ? 'A' : 'B';
    S.lineup.push({ id: f.pid, team, name: f.username, friend: { uid: f.id, mode }, banner: { avg: f.avg } });
    ui.modal = null; ui.addFriend = null;
    toast(mode === 'remote' ? `${f.username} spielt auf seinem Gerät` : `${f.username} spielt hier mit`);
    render();
  },
  async inviteYes(el) {
    ui.modal = null; (ui.inviteSeen ??= new Set()).add(el.dataset.v);
    if (S.current && !S.current.done && !S.current.online && (S.parked || []).length < MAX_OPEN - 1) parkCurrent(); // eigenes Spiel nicht verlieren
    try {
      await acceptInvite(el.dataset.v);
      S.screen = 'game'; ui.entry = ''; ui.moment = null; ui.mult = 1;
      warmCalls(); requestWakeLock(); showVs(S.current);
    } catch (e) { toast(errMsg(e)); }
    render();
  },
  inviteNo(el) { ui.modal = null; declineInvite(el.dataset.v); render(); },
  async confirmAns(el) {
    try { await answerConfirm(el.dataset.v, el.dataset.ok === '1'); toast(el.dataset.ok === '1' ? 'Spiel übernommen' : 'Spiel abgelehnt'); }
    catch (e) { toast(errMsg(e)); }
    render();
  },
  vsClose() { ui.vs = null; render(); },
  /* Kamera (Beta): an/aus, Vorschlag übernehmen (Einzeldart/Cricket) oder verwerfen */
  /* Kamera: Menü (Kamera-Gerät · Nur dieses Gerät · Kamera-Gerät verbinden), Korrektur, Aufnahme beenden, Darts gezogen */
  cam() { ui.modal = { type: 'camMenu' }; render(); },
  camAsDevice() { ui.modal = null; render(); openStation('cam', stationHooks); },
  camSingle() { ui.modal = null; render(); openStation('single', stationHooks); },
  camConnect() { ui.modal = { type: 'camConnect' }; render(); setTimeout(() => $('#camCode')?.focus(), 60); },
  async camJoin() {
    const code = $('#camCode')?.value || '';
    ui.modal = { type: 'camConnect', busy: true }; render();
    try { await joinAsController(code); ui.modal = null; toast('Kamera-Gerät verbunden'); }
    catch (e) { ui.modal = { type: 'camConnect', error: errMsg(e) }; }
    render();
  },
  /* Kamera einrichten vom anderen Gerät (gleiches Konto): verbinden und Assistent öffnen */
  async camRemote(el) {
    try {
      const codes = ui.camMine || [];
      if (link.role !== 'ctl') { if (!codes.length) { toast('Keine Kamera gefunden – am Handy in VIP › Kamera starten'); return; } for (const c of codes) await joinAsController(c); }
      const code = el?.dataset?.v || link.cams.find((c) => !c.calibrated)?.code || link.cams[0]?.code;
      const cam = link.cams.find((c) => c.code === code);
      if (code) openRemoteSetup({ code, n: `${cam?.n || 1}${cam?.device ? ` · ${cam.device}` : ''}`, toast, onDone: () => render() });
    } catch (e) { toast(errMsg(e)); }
    render();
  },
  /* Dieses Gerät wird die Regie: mit allen Kameras im Konto verbinden */
  async camBeMain() {
    try { for (const c of ui.camMine || []) await joinAsController(c); toast('Regie – Kameras verbunden'); } catch (e) { toast(errMsg(e)); }
    render();
  },
  camDrop(el) { camUnlink(el.dataset.v); render(); },
  /* Regie steuert das Handy fern: Objektiv, Pause, Debug, Beenden */
  camCtl(el) { const code = el.dataset.v; ui.modal = { type: 'camCtl', code }; camSend({ type: 'listCams' }, code); render(); },
  camLens(el) { camSend({ type: 'useCam', id: el.dataset.v }, ui.modal?.code); toast('Objektiv wird gewechselt – danach neu einrichten'); },
  camPause() { const c = link.cams.find((x) => x.code === ui.modal?.code); if (c) camSend({ type: c.paused ? 'resume' : 'pause' }, c.code); },
  camDbg() { S.prefs.camDebug = !S.prefs.camDebug; camSend({ type: 'debug', on: S.prefs.camDebug }, ui.modal?.code); render(); },
  camStopRemote() { const code = ui.modal?.code; camSend({ type: 'stop' }, code); setTimeout(() => camUnlink(code), 800); ui.modal = null; toast('Kamera wird beendet'); render(); },
  camResumeYes() { ui.modal = null; render(); openStation('cam', stationHooks); },
  camResumeNo() { ui.modal = null; camUnlink(); render(); },
  camOff() { ui.modal = null; if (stationMode()) closeStation(); if (link.role) camUnlink(); ui.ct = null; render(); },
  camSlot(el) { ui.modal = { type: 'camFix', i: Number(el.dataset.v) }; ui.fixMult = 1; render(); },
  camFixMult(el) { ui.fixMult = Number(el.dataset.v); render(); },
  camFixSet(el) {
    const i = ui.modal?.i, d = ui.ct?.darts?.[i]; if (!d) return;
    const n = Number(el.dataset.n), mult = n === 0 ? 1 : n === 25 ? Number(el.dataset.m || 1) : ui.fixMult;
    Object.assign(d, { n, m: mult, label: labelOf({ n, m: mult }), conf: 1, fixed: true });
    if (link.role === 'ctl') camSend({ type: 'throwCorrected', id: d.id, label: d.label }, d.code || null);
    ui.modal = null; render();
  },
  camMiss() {
    const i = Number.isInteger(ui.camSel) ? ui.camSel : null;
    if (i !== null && ui.ct?.darts?.[i]) { Object.assign(ui.ct.darts[i], { n: 0, m: 1, label: 'MISS', conf: 1, fixed: true, ax: undefined, ay: undefined }); ui.camSel = null; return render(); }
    camAdd({ id: `m${Date.now()}`, n: 0, m: 1, label: 'MISS', conf: 1 });
  },
  camSel(el) { const i = Number(el.dataset.v); ui.camSel = ui.camSel === i ? null : i; if (ui.ct) { clearTimeout(commitTimer); clearInterval(tickTimer); ui.ct.deadline = null; } render(); },
  /* Mikrofon: Punkte ansagen („37“, „Bust“, „nichts“, „null“) */
  mic() {
    // Pausiert (Safari wollte für den Neustart einen Tipp) → weiter zuhören statt ausschalten
    if (voiceOn() && voiceState() !== 'paused') { stopVoice(); ui.micHeard = ''; return render(); }
    if (!voiceSupported()) { toast('Spracheingabe geht in diesem Browser nicht'); return; }
    if (ui.modal?.type === 'micDenied') ui.modal = null;
    ui.micHeard = '';
    startVoice({ text: onVoice, state: onVoiceState });
    render();
  },
  camBig() { ui.modal = { type: 'camBig' }; render(); },
  camKeys() { ui.camManual = !ui.camManual; ui.camSel = null; render(); },
  camEnd() { commitCam(true); },
  camOk() { commitCam(true); },
  camPulled() { if (link.role === 'ctl') camSend({ type: 'takeout' }); stationTakeout(); if (ui.ct && !ui.ct.darts.length) ui.ct = null; toast('Darts gezogen'); render(); },
  addNew() {
    // Gast: kein Profil, keine Statistik – nur für dieses Spiel (danach wieder aus der Aufstellung)
    const n = field('newPlayer');
    if (!n) return $('#newPlayer')?.focus();
    if (guestTaken(n)) { checkName(); return $('#newPlayer')?.focus(); }
    if (S.lineup.length >= MAX_PLAYERS) { toast(`Maximal ${MAX_PLAYERS} Spieler`); return render(); }
    if (S.lineup.some((e) => e.friend?.mode === 'remote')) { toast('Online spielst du nur gegen deinen Freund'); return render(); }
    const teams = S.lineup.map((e) => e.team);
    const team = teams.filter((t) => t === 'A').length <= teams.filter((t) => t === 'B').length ? 'A' : 'B';
    S.lineup.push({ id: uid('g'), team, name: n, guest: true });
    ui.modal = null;
    render();
  },
  addProfile(el) { if (ui.modal?.type === 'addPlayer') ui.modal = null; addToLineup(el.dataset.v); },
  // Spieler antippen → Hoch/Entfernen ein-/ausblenden
  prowSel(el) { const i = Number(el.dataset.v); ui.prowSel = ui.prowSel === i ? null : i; render(); },
  pdel(el) { S.lineup.splice(Number(el.dataset.v), 1); ui.prowSel = null; render(); },
  pup(el) { const i = Number(el.dataset.v), L = S.lineup; [L[i - 1], L[i]] = [L[i], L[i - 1]]; ui.prowSel = i - 1; render(); },
  pshuffle() { const L = S.lineup; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } render(); },
  /* Bis zu 3 offene Spiele: ein laufendes wird beim Start eines neuen geparkt (S.parked). Erst beim 4. kommt der Hinweis.
     Online-Spiele lassen sich nicht parken (der Freund wartet) – dafür bleibt die Nachfrage „Neues Spiel?“. */
  start() {
    const cur = S.current && !S.current.done ? S.current : null;
    if (cur?.online) { ui.modal = { type: 'confirmNew' }; return render(); }
    if (openGames().length >= MAX_OPEN) { ui.modal = { type: 'tooMany' }; return render(); }
    parkCurrent(); startGame();
  },
  startForce() { startGame(); },
  key(el) {
    // Schnelles Tippen: steht noch eine fertige Aufnahme im Feld (automatische Übernahme läuft noch), wird sie JETZT gebucht
    // und die neue Ziffer beginnt die nächste Aufnahme – nichts wird verschluckt
    if (ui.entry && (ui.quickFlash || entryDone(ui.entry))) {
      clearTimeout(autoTimer); ui.quickFlash = false; actions.ok();
      const m = S.current;
      if (S.screen !== 'game' || !m || m.done || ui.modal || isBot(curThrowerOf(m))) return;
    }
    const next = (ui.entry + el.dataset.v).replace(/^0+(?=\d)/, '');
    if (Number(next) > 180) { toast('Maximal 180'); return render(); }
    if (!entryPossible(next)) { toast(`${next} ist nicht möglich`); return render(); }
    ui.entry = next; render();
    // Keine Ziffer kann mehr folgen (z. B. 43 → 430+ gibt es nicht) → ohne OK übernehmen, kurz sichtbar lassen
    clearTimeout(autoTimer);
    if (entryDone(next)) autoTimer = setTimeout(() => { if (ui.entry === next && S.screen === 'game' && !ui.modal) actions.ok(); }, 220);
  },
  back() { clearTimeout(autoTimer); if (ui.entry) { ui.entry = ui.entry.slice(0, -1); render(); } else undo(); },
  ok() {
    clearTimeout(autoTimer); ui.quickFlash = false;
    // Leeres OK direkt nach einer Buchung (Doppeltipp bzw. OK nach automatischer Übernahme) bucht KEINE 0
    if (ui.entry === '' && Date.now() - (ui.lastSubmitAt || 0) < 700) return;
    actions.submit(ui.entry === '' ? 0 : parseInt(ui.entry, 10));
  },
  /** Schnellwahl: Zahl erst kurz groß im Eingabefeld zeigen (zur Kontrolle), dann übernehmen */
  quick(el) {
    const v = Number(el.dataset.v), m = S.current;
    clearTimeout(autoTimer);
    ui.entry = String(v); ui.quickFlash = true; render();
    autoTimer = setTimeout(() => {
      ui.quickFlash = false;
      if (S.current === m && ui.entry === String(v) && S.screen === 'game' && !ui.modal) { clearTimeout(autoTimer); actions.submit(v); }
      else render();
    }, 420);
  },
  submit(v) { ui.entry = ''; ui.lastSubmitAt = Date.now(); const m = S.current; handle(m.game === 'x01' ? X.submitSum(m, v) : G.submit(m, v)); },
  hits(el) { handle(G.submit(S.current, Number(el.dataset.v))); },
  mult(el) { ui.mult = Number(el.dataset.v); render(); },
  dart(el) {
    const n = Number(el.dataset.v), mult = n === 0 ? 1 : ui.mult; ui.mult = 1;
    if (ui.aimPos) ui.aimPos = ui.aimPos.slice(0, S.current.pending.length); // Daneben-Knopf: keine Position
    handle(throwOne(S.current, n, mult));
  },
  bull(el) { ui.mult = 1; handle(throwOne(S.current, 25, Number(el.dataset.v))); },
  board(el) { ui.mult = 1; handle(throwOne(S.current, Number(el.dataset.n), Number(el.dataset.m))); },
  /** Dart von der Scheibe (Position in Scheiben-Einheiten) */
  aimDart(x, y) {
    if (notMyTurn()) return;
    // Kamera-Scheibe: ausgewählten Kasten korrigieren – sonst selbst einen Dart eintragen
    if (ui.camPadOn) {
      const f = fieldAt(x, y), d = { n: f.n, m: f.n === 0 ? 1 : f.m, z: f.z, ax: Math.round(x * 10) / 10, ay: Math.round(y * 10) / 10, label: labelOf(f), conf: 1, fixed: true };
      const i = Number.isInteger(ui.camSel) ? ui.camSel : null;
      if (i !== null && ui.ct?.darts?.[i]) {
        const old = ui.ct.darts[i]; Object.assign(old, d, { id: old.id, code: old.code, snapshot: old.snapshot });
        if (link.role === 'ctl') camSend({ type: 'throwCorrected', id: old.id, label: d.label }, old.code || null);
        ui.camSel = null; render();
      } else camAdd({ id: `h${Date.now()}`, ...d, fixed: false });
      return;
    }
    const m = S.current, d = fieldAt(x, y);
    ui.aimPos = (ui.aimPos || []).slice(0, m.pending.length);
    ui.aimPos.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    ui.mult = 1;
    handle(throwOne(m, d.n, d.n === 0 ? 1 : d.m));
  },
  dartInput(el) { S.prefs.dartInput = el.dataset.v; render(); },
  /* Turniere (Play › Turniere, js/tourney.js): Average-Walze + quadratische Modus-Walze (immer 32 Teilnehmer). */
  tourney() { S.screen = 'tourney'; ui.tConfirm = null; ui.tQuit = false; render(); window.scrollTo(0, 0); },
  tourneyRun() { if (!S.tourney) { actions.tourney(); return; } S.screen = 'tourneyRun'; ui.tQuit = false; render(); window.scrollTo(0, 0); },
  tDel() { if (!S.tourney) return; ui.modal = { type: 'tDel' }; render(); },
  tDelForce() { S.tourney = null; ui.modal = null; ui.tConfirm = null; ui.tQuit = false; render(); toast('Turnier gelöscht'); },
  tAvgTap(el) { tAvgTap(el); },
  tAvgStep(el) { tAvgStep(Number(el.dataset.v)); },
  tModeStep(el) { tModeStep(Number(el.dataset.v)); },
  tModeTap(el) {
    if (!tModeTap(el)) return;
    const cls = ui.tCls || 'u40', mode = el.dataset.v || ui.tMode || '501';
    const key = `${cls}:${mode}`;
    if (S.tourney && !S.tourney.done && ui.tConfirm !== key) { ui.tConfirm = key; render(); return; }
    ui.tConfirm = null; ui.tLast = null; ui.tQuit = false;
    S.tourney = newTourney({ cls, mode, size: 32, me: { id: S.mainId, name: nameOf(S.mainId), avg: myAvg501() } });
    S.screen = 'tourneyRun'; render(); window.scrollTo(0, 0);
  },
  tStart(el) {
    const cls = el.dataset.v || ui.tCls || 'u40', mode = ui.tMode || '501';
    const key = `${cls}:${mode}`;
    if (S.tourney && !S.tourney.done && ui.tConfirm !== key) { ui.tConfirm = key; render(); return; }
    ui.tConfirm = null; ui.tLast = null; ui.tQuit = false;
    S.tourney = newTourney({ cls, mode, size: 32, me: { id: S.mainId, name: nameOf(S.mainId), avg: myAvg501() } });
    S.screen = 'tourneyRun'; render(); window.scrollTo(0, 0);
  },
  tPlay() {
    const t = S.tourney;
    if (!t || t.done) return;
    const match = myMatch(t);
    if (!match) {
      playRound(t);
      ui.tQuit = false; render();
      if (t.done) window.scrollTo(0, 0);
      return;
    }
    // Echtes spielbares Match gegen den Turnier-Bot starten
    const me = meIndex(t), opp = t.players[match.a === me ? match.b : match.a];
    const oppBot = registerTourneyBot(opp);
    const R = t.rounds.length, ft = legsFor(t.cur, R), md = modeOf(t.mode), cls = classOf(t.cls);
    const game = md.id === 'cricket' ? 'cricket' : 'x01';
    const opts = game === 'cricket'
      ? { ...(S.opts.cricket || {}), mode: 'points' }
      : { start: md.id === '301' ? 301 : 501, in: md.id === 'doublein' ? 'double' : 'single', out: 'double', mode: 'legs', target: ft };
    const prevVar = ui.x01Var;
    if (md.id === 'doublein') ui.x01Var = 'other';
    parkCurrent();
    S.current = newMatch(game, [[S.mainId], [oppBot.id]], opts, 0, false);
    ui.x01Var = prevVar;
    S.current.names = { [S.mainId]: nameOf(S.mainId), [oppBot.id]: opp.name };
    S.current.tourney = { id: t.id, cls: t.cls, mode: t.mode, name: `${md.name} · ${cls.name}`, round: roundName(t.cur, R), r: t.cur };
    S.screen = 'game'; ui.tQuit = false;
    requestWakeLock(); render(); window.scrollTo(0, 0);
  },
  tSimAll() { if (!S.tourney) return; playToEnd(S.tourney); ui.tQuit = false; render(); window.scrollTo(0, 0); },
  tQuit() {
    if (!ui.tQuit) { ui.tQuit = true; render(); return; }
    S.tourney = null; ui.tQuit = false; S.screen = 'tourney'; render(); window.scrollTo(0, 0);
  },
  tAgain() {
    const t = S.tourney;
    if (!t) return;
    S.tourney = newTourney({ cls: t.cls, mode: t.mode || '501', size: 32, me: { id: S.mainId, name: nameOf(S.mainId), avg: myAvg501() } });
    ui.tLast = null; ui.tQuit = false; render(); window.scrollTo(0, 0);
  },
  tClose() { S.tourney = null; S.screen = 'tourney'; render(); window.scrollTo(0, 0); },
  partyBrowse(el) { S.screen = 'partyBrowse'; ui.partyEdit = false; ui.pbHi = el?.dataset?.hi || null; render(); window.scrollTo(0, 0); }, // data-hi: diesen Modus hervorheben (z. B. X01 aus dem Setup)
  partyAdd(el) { addTile(S.prefs, el.dataset.v); toast('Auf deinem Play-Reiter'); render(); },
  partyDel(el) { removeTile(S.prefs, el.dataset.v); render(); },
  async shareStats() { // Statistik › Überblick ganz unten: wichtigste Zahlen als Bild teilen
    try { const { st, name } = statsForShare(); const r = await shareStats(st, name, S.prefs.lang === 'en'); if (r === 'downloaded') toast('Bild gespeichert'); }
    catch (e) { toast('Teilen hat nicht geklappt'); }
  },
  trashOpen() { ui.modal = { type: 'trash' }; render(); },
  trashRestore(el) { if (restoreMatch(S, el.dataset.v)) { toast('Spiel zurückgeholt'); } render(); },
  trashPurge(el) { purgeMatch(S, el.dataset.v); render(); },
  promoLogin() { ui.showLogin = true; render(); window.scrollTo(0, 0); setTimeout(() => document.getElementById('authEmail')?.focus(), 60); }, // Landingpage → Anmeldung
  promoBack() { ui.showLogin = false; render(); window.scrollTo(0, 0); },
  promoTab(el) { ui.promoTab = el.dataset.v; render(); },
  promoJump(el) {
    const t = document.getElementById(el.dataset.v);
    if (!t) return;
    const y = t.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top: Math.max(0, y), behavior: S.prefs.motion === false ? 'auto' : 'smooth' });
  },
  legal(el) { ui.modal = { type: 'legal', k: el.dataset.v }; render(); document.querySelector('.sheet')?.scrollTo(0, 0); }, // Impressum · Datenschutz
  pcarStep(el) { const w = document.querySelector('.pcar'); w?.scrollBy({ left: Number(el.dataset.v) * 250, behavior: 'smooth' }); },
  pbGrid() { ui.pbGrid = !ui.pbGrid; ui.pbQ = ''; render(); window.scrollTo(0, 0); if (ui.pbGrid) setTimeout(() => document.getElementById('pbSearch')?.focus(), 60); }, // Partyspiele: Walze <-> alle Spiele (Raster + Suche)
  rulesToggle() { ui.rulesOpen = !ui.rulesOpen; render(); }, // Setup: Erklärung des Spiels auf-/zuklappen
  setupBack() { if (ui.setupFrom === 'partyBrowse') { S.screen = 'partyBrowse'; render(); window.scrollTo(0, 0); } else actions.home(); },
  pcarTap(el) { if (pcarTap(el)) actions.pick(el); }, // Partyspiele-Walze: Mitte antippen = spielen, sonst dorthin drehen
  pbInfo(el) { ui.pbOpen = ui.pbOpen === el.dataset.v ? null : el.dataset.v; render(); }, // Erklärung erst nach Antippen
  partyEdit() { ui.partyEdit = !ui.partyEdit; render(); },
  spotSkip() { if (ui.dblSpot) spotDone(); },
  chKind(el) { if (el.dataset.m === 'dist') ui.distKind = el.dataset.v; else ui.avgKind = el.dataset.v; ui.chMenu = null; render(); },
  favDbl(el) { S.prefs.favDbl = Number(el.dataset.v); setFavDouble(S.prefs.favDbl); render(); },
  lang(el) { S.prefs.lang = el.dataset.v === 'en' ? 'en' : 'de'; render(); },
  /* Cricket-Tafel: Zahl antippen = Dart (Single/Double/Triple), Daneben, Weiter = restliche Darts als daneben */
  ckHit(el) { handle(C.throwDart(S.current, Number(el.dataset.n), Number(el.dataset.m))); },
  dHit(el) { const m = S.current; handle(dartEngine(m).throwDart(m, Number(el.dataset.n), Number(el.dataset.m || 1))); }, // Killer · Tic Tac Toe · Scram
  ckMiss() { const m = S.current; handle((dartEngine(m) || C).throwDart(m, 0, 1)); },
  fbHit(el) { handle(F.throwDart(S.current, Number(el.dataset.n), Number(el.dataset.m))); }, // Fußball: Bull, Bullseye, Tor, daneben
  ckNext() {
    const m = S.current, k = 3 - m.pending.length;
    let res = null;
    for (let i = 0; i < k; i++) { res = C.throwDart(m, 0, 1); if (res.type !== 'dart') break; }
    if (res) handle(res);
  },
  boOk() { if (ui.boPending) bullPlace(ui.boPending.x, ui.boPending.y); },
  boUndo() { if (ui.boPending) ui.boPending = null; else bullUndo(S.current.bull); render(); },
  boDone() { finishBulloff(); },
  boTie() { clearTimeout(boTimer); ui.boResult = null; render(); },
  dblCurve(el) { ui.dblCurve = ui.dblCurve === el.dataset.v ? null : el.dataset.v; render(); },
  hfPage(el) { const k = Number(el.dataset.v); ui[el.dataset.k || 'hfPage'] = k; if (el.closest('.ch-car')) { render(); return; } const p = el.closest('.hf-card, .fc-card, .kv-carousel, .ch-car')?.querySelector('.hf-pages'); p?.scrollTo({ left: k * p.clientWidth, behavior: 'smooth' }); const d = el.closest('.hf-card, .fc-card, .kv-carousel, .ch-car')?.querySelectorAll('.hf-dots button'); d?.forEach((x, i) => x.classList.toggle('on', i === k)); },
  chStep(el) {
    const box = el.closest('.ch-car'), n0 = box?.querySelectorAll('.ch-dots button').length || 0;
    if (box && !box.querySelector('.hf-pages')) { const key = el.dataset.k || 'avgPage'; ui[key] = Math.max(0, Math.min(n0 - 1, (Number(ui[key]) || 0) + Number(el.dataset.v))); render(); return; }
    const p = box?.querySelector('.hf-pages');
    if (!p) return;
    const n = p.children.length, cur = Math.round(p.scrollLeft / Math.max(1, p.clientWidth));
    const next = Math.max(0, Math.min(n - 1, cur + Number(el.dataset.v)));
    ui[el.dataset.k || 'avgPage'] = next;
    p.scrollTo({ left: next * p.clientWidth, behavior: 'smooth' });
    box.querySelectorAll('.hf-dots button').forEach((x, i) => x.classList.toggle('on', i === next));
  },
  /* Spiel: Kamera und Mikrofon erscheinen erst nach Tipp auf den leeren Bereich oben (blenden ein, nach 6 s wieder aus) */
  gbarTap() { ui.gbarOpen = Date.now(); render(); clearTimeout(gbarTimer); gbarTimer = setTimeout(() => { ui.gbarOpen = 0; render(); }, 6000); },
  momentClose() { ui.moment = null; clearTimeout(momentTimer); render(); },
  undo() { undo(); },
  gear() { ui.modal = { type: 'gear' }; render(); },
  pref(el) { const k = el.dataset.k; S.prefs[k] = !S.prefs[k]; if (k === 'camDebug') { stationHooks.debug = S.prefs.camDebug; stationDebug(S.prefs.camDebug); } if (k === 'voice' && !S.prefs.voice) try { speechSynthesis.cancel(); } catch (e) { /* */ } render(); },
  abort() { ui.modal = { type: 'abort' }; render(); },
  // Laufendes Spiel vom Startbildschirm löschen (Mülleimer auf „Spiel fortsetzen“) – mit Nachfrage
  discardCurrent(el) {
    const id = el?.dataset?.v || S.current?.id, m = openGames().find((x) => x.id === id);
    if (!m) return;
    ui.modal = { type: 'discard', id }; render();
  },
  discardForce() {
    const id = ui.modal?.id; ui.modal = null;
    if (S.current && !S.current.done && (!id || S.current.id === id)) { if (S.current.online) abortOnline(); S.current = null; ui.moment = null; }
    else if (id && S.parked?.some((x) => x.id === id)) S.parked = S.parked.filter((x) => x.id !== id);
    else return render();
    toast('Spiel gelöscht'); render();
  },
  abortForce() { if (S.current?.online) abortOnline(); S.current = null; ui.modal = null; ui.moment = null; S.screen = 'home'; releaseWakeLock(); render(); },
  closeModal() { ui.modal = null; render(); },
  scrim() { ui.modal = null; render(); },
  rematch() {
    const m = S.current;
    if (m.online) { toast('Für eine Revanche lade deinen Freund neu ein'); return render(); }
    S.current = newMatch(m.game, m.sides, m.opts, m.first + 1, !!m.bull);
    if (m.names) S.current.names = m.names;
    if (m.friends) S.current.friends = m.friends;
    if (m.banners) { S.current.banners = m.banners; showVs(S.current); }
    S.screen = 'game'; ui.entry = ''; ui.modal = null; ui.moment = null; ui.mult = 1;
    requestWakeLock(); render();
  },
};

const INPUT_ACTS = new Set(['key', 'back', 'ok', 'quick', 'hits', 'mult', 'dart', 'bull', 'board', 'ckHit', 'ckMiss', 'ckNext', 'fbHit', 'camMiss', 'camEnd', 'camOk', 'camFixSet', 'camSel']);
/** Online: nur wer dran ist, darf eingeben */
const notMyTurn = () => { const m = S.current; return !!(m?.online && !m.done && S.screen === 'game' && curThrowerOf(m) !== S.mainId); };
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (INPUT_ACTS.has(el.dataset.act) && notMyTurn()) { toast(`${nameOf(curThrowerOf(S.current))} ist dran`); render(); return; }
  // Bot am Zug: Eingabe bleibt sichtbar, ist aber gesperrt – nur „Rückgängig“ (nimmt die letzte eigene Eingabe zurück) geht
  if (INPUT_ACTS.has(el.dataset.act) && S.screen === 'game' && S.current && !S.current.done && !inBulloff() && isBot(curThrowerOf(S.current))) {
    if (el.dataset.act === 'back') undo();
    return;
  }
  if (el.dataset.act === 'scrim' && e.target !== el) return;
  actions[el.dataset.act]?.(el);
});
/* Lange auf den Reiter „Statistik“ drücken (0,5 s) → Zeitraum wählen; der Klick danach wird verschluckt */
let lpTimer = null, lpFired = false;
document.addEventListener('pointerdown', (e) => {
  const t = e.target.closest('.tab[data-v="stats"]');
  if (!t) return;
  lpFired = false; clearTimeout(lpTimer);
  lpTimer = setTimeout(() => { lpFired = true; navigator.vibrate?.(12); actions.tab(t); actions.periodPick(); }, 500);
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) document.addEventListener(ev, () => clearTimeout(lpTimer));
document.addEventListener('click', (e) => { if (lpFired && e.target.closest('.tab[data-v="stats"]')) { lpFired = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.tab[data-v="stats"]')) e.preventDefault(); });

/* Scoring: einmal auf einen umschaltbaren Titel tippen (Average · First 9 bzw. Verteilung · Aufnahmen im Leg) → Menü; Tippen daneben schließt */
document.addEventListener('click', (e) => {
  const pk = e.target.closest?.('.ch-pick');
  if (pk) { e.stopImmediatePropagation(); e.preventDefault(); ui.chMenu = ui.chMenu === pk.dataset.m ? null : pk.dataset.m; render(); return; }
  if (ui.chMenu && !e.target.closest('.ch-menu')) { ui.chMenu = null; e.stopImmediatePropagation(); e.preventDefault(); render(); }
}, true);
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.ch-pick')) e.preventDefault(); });

/* Statistik: Unter-Reiter wechseln nur per Antippen der Pille – kein Wischen mehr (am Handy schaltete man beim Scrollen aus Versehen um). */
/* Eigener Dart: Foto gewählt → erkennen, nachzeichnen, im Profil (prefs, wird synchronisiert) speichern */
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'dartFile' || !e.target.files?.[0]) return;
  const file = e.target.files[0];
  ui.dartBusy = true; render();
  try { S.prefs.myDart = await dartFromFile(file); toast('Dein Dart ist da'); }
  catch (err) { toast(err.message || 'Dart nicht erkannt'); }
  finally { ui.dartBusy = false; render(); }
});
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input')) {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'newPlayer') actions.addNew();
    else if (e.target.id === 'nameField') actions.saveName();
    else if (e.target.id === 'authEmail') actions.authEmail();
    else if (e.target.id === 'authPw' && ui.auth?.step === 'login') actions.authLogin();
    else if (e.target.id === 'authName' || (e.target.id === 'authPw' && ui.auth?.step === 'register')) (e.target.id === 'authName' ? $('#authPw') : $('#authPw2'))?.focus();
    else if (e.target.id === 'authPw2') actions.authRegister();
    else if (e.target.id === 'pwNew') actions.pwSave();
    else if (e.target.id === 'delPw') actions.delAcctForce();
    else if (e.target.id === 'camCode') actions.camJoin();
    return;
  }
  const m = S.current;
  if (fxRunning()) { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') stopFx(); return; }
  if (S.screen !== 'game' || ui.modal || !m || m.done || m.game === 'atc' || inBulloff() || isBot(curThrowerOf(m)) || notMyTurn()) return;
  if (ui.moment) { if (e.key === 'Enter' || e.key === 'Escape') actions.momentClose(); return; }
  if (m.game === 'x01' && X.inputMode(m) === 'darts') { if (!e.metaKey && !e.ctrlKey && !e.altKey) kbDartKey(e); return; }
  if (dartEngine(m)) { if (e.key === 'Backspace') undo(); return; }
  if (/^\d$/.test(e.key)) actions.key({ dataset: { v: e.key } });
  else if (e.key === 'Enter') actions.ok();
  else if (e.key === 'Backspace') actions.back();
});

/* Checkout per Tastatur (MacBook): erst S / D / T, dann die Zahl – „T20“, „S3“, „D5“; „B“ = Bull, „0“ = daneben, „S25“ = 25.
   Eindeutige Eingaben zählen sofort (T5, D16), „T1“/„D2“ warten kurz auf eine zweite Ziffer (oder Enter/Leertaste). */
let kbTimer = null;
function kbCommit() {
  clearTimeout(kbTimer); kbTimer = null;
  const b = ui.kbDart || ''; ui.kbDart = '';
  const mm = /^([SDT])(\d{1,2})$/.exec(b);
  if (!mm) { if (b) render(); return; }
  const mult = { S: 1, D: 2, T: 3 }[mm[1]], n = Number(mm[2]);
  if (!((n >= 1 && n <= 20) || (n === 25 && mult < 3))) { toast(`${b} gibt es nicht`); render(); return; }
  kbThrow({ n, m: mult });
}
function kbThrow(d) {
  const m = S.current;
  if (!m || m.done || X.inputMode(m) !== 'darts' || isBot(curThrowerOf(m)) || notMyTurn()) return render();
  if (document.getElementById('dartBoard')) { const p = aimCenter(d); actions.aimDart(p.x, p.y); }
  else { if (ui.aimPos) ui.aimPos = ui.aimPos.slice(0, m.pending.length); ui.mult = 1; handle(throwOne(m, d.n, d.m)); }
}
function kbDartKey(e) {
  const k = e.key.length === 1 ? e.key.toUpperCase() : e.key, b = ui.kbDart || '';
  if (k === 'Backspace') { e.preventDefault(); if (b) { ui.kbDart = b.slice(0, -1); clearTimeout(kbTimer); render(); } else undo(); return; }
  if (k === 'Escape') { ui.kbDart = ''; clearTimeout(kbTimer); render(); return; }
  if (k === 'Enter' || k === ' ') { e.preventDefault(); if (b) kbCommit(); return; }
  if (k === 'S' || k === 'D' || k === 'T') { clearTimeout(kbTimer); if (/\d$/.test(b)) kbCommit(); ui.kbDart = k; render(); return; }
  if (k === 'B') { clearTimeout(kbTimer); ui.kbDart = ''; kbThrow({ n: 25, m: b === 'S' ? 1 : 2 }); return; }
  if (k === 'M' || (k === '0' && !b)) { clearTimeout(kbTimer); ui.kbDart = ''; kbThrow({ n: 0, m: 1 }); return; }
  if (!/^\d$/.test(k) || !b) return;
  const nb = b + k, digits = nb.slice(1);
  if (digits.length > 2) return;
  ui.kbDart = nb; clearTimeout(kbTimer);
  // fertig, sobald keine weitere Ziffer mehr ein Feld ergeben kann (1x, 2x → warten; 3–9, zweistellig → sofort)
  if (digits.length === 2 || Number(digits) >= 3 || digits === '0') return kbCommit();
  render(); kbTimer = setTimeout(kbCommit, 900);
}

/* ---------------- Kamera (Beta): erkannte Darts als Vorschlag ---------------- */
/* Kamera-Erkennung im Spiel: Würfe vom Kamera-Gerät (oder vom eigenen Gerät) landen in ui.ct.darts (3 Slots),
   nach 3 Darts bzw. „Aufnahme beenden“ 2 s Zeit zum Korrigieren, dann gewertet (Dart für Dart über die Engine).
   Bots, fremder Zug online, Ausbullen und VS-Intro: Kamera-Würfe werden ignoriert. Manuelle Eingabe geht immer. */
const CAM_GAMES = new Set(['x01', 'cricket']);
function camLiveFor(m) {
  if (!m || m.done || !CAM_GAMES.has(m.game) || m.camera === false) return false;
  return camReady().ready;
}
function camAdd(d) {
  const m = S.current;
  if (S.screen !== 'game' || !camLiveFor(m) || inBulloff() || ui.vs || isBot(curThrowerOf(m)) || notMyTurn()) return;
  ui.ct ??= { darts: [] };
  if (ui.ct.darts.length >= 3) return;
  ui.ct.darts.push(d);
  // Erst nach 3 s werten – und nur, wenn die Kamera sich sicher ist; sonst wartet sie auf OK
  if (ui.ct.darts.length === 3 && S.prefs.camAuto !== false && ui.ct.darts.every((x) => x.conf >= 0.7)) armCommit();
  render();
}
let commitTimer = null, tickTimer = null;
function armCommit() {
  clearTimeout(commitTimer); clearInterval(tickTimer);
  ui.ct.deadline = Date.now() + 3000;
  commitTimer = setTimeout(() => commitCam(true), 3000);
  tickTimer = setInterval(() => { const el = document.querySelector('.cb-count b'); if (el && ui.ct?.deadline) el.textContent = Math.max(0, Math.ceil((ui.ct.deadline - Date.now()) / 1000)); }, 200);
}
/** Aufnahme werten: erkannte (ggf. korrigierte) Darts in die Engine, fehlende als daneben, wenn die Aufnahme noch offen ist */
function commitCam(fill) {
  clearTimeout(commitTimer); clearInterval(tickTimer);
  const m = S.current, ct = ui.ct; ui.ct = null; ui.camSel = null;
  if (!m || m.done || !ct) return render();
  if (ui.modal?.type === 'camFix') ui.modal = null;
  const one = (n, mult) => (m.game === 'cricket' ? C.throwDart(m, n, mult) : X.throwDart(m, n, mult, { any: true }));
  let res = null, k = 0;
  for (const d of ct.darts) { res = one(d.n, d.n === 0 ? 1 : d.m); k++; if (res.type !== 'dart') break; }
  while (fill && res?.type === 'dart' && k < 3) { res = one(0, 1); k++; }
  if (!res && fill) { for (let i = 0; i < 3; i++) { res = one(0, 1); if (res.type !== 'dart') break; } }
  if (res) handle(res); else render();
}
/** Kamera-Wurf annehmen (Nachricht `throw`). Mehrere Kameras: kurz (1,2 s) auf die anderen warten und zusammenführen. */
let fuse = null;
function camThrowPos(msg) { if (!Number.isFinite(msg.boardX)) return {}; const [ax, ay] = mmToAim(msg.boardX, msg.boardY); return { ax, ay }; }
function camThrow(msg, code = null) {
  if (readyCams() < 2) return addThrow(msg, code);
  if (fuse && !fuse.list.some((x) => x.code === code)) { fuse.list.push({ ...msg, code }); if (fuse.list.length >= readyCams()) flushFuse(); return; }
  if (fuse) flushFuse();
  fuse = { list: [{ ...msg, code }], timer: setTimeout(flushFuse, 1200) };
}
function flushFuse() { if (!fuse) return; clearTimeout(fuse.timer); const list = fuse.list; fuse = null; const f = fuseThrows(list); addThrow(f, f.code); }
function addThrow(msg, code) {
  camAdd({ id: msg.id, code, n: msg.segment, m: msg.multiplier || 1, label: msg.label, conf: msg.confidence ?? 1, snapshot: msg.snapshot || null, x: msg.boardX, y: msg.boardY, ...camThrowPos(msg) });
}
const stationHooks = {
  toast, debug: !!S.prefs.camDebug,
  onThrow: camThrow,
  onTakeout() { if (ui.ct && !ui.ct.darts.length) ui.ct = null; render(); },
  onMoved() { link.moved = true; toast('Kamera verrutscht – bitte neu kalibrieren'); render(); },
  onCalibrated() { link.moved = false; render(); },
  onClose() { ui.ct = null; render(); },
};
onLink({
  change() { stationLinkChanged(); render(); },
  message(m, code) {
    if (link.role === 'cam') { stationMessage(m); return; }
    if (setupMessage(m, code)) return;
    if (m.type === 'frame' && !m.still) { camFrame(m, code); return; }
    if (m.type === 'throw') camThrow(m, code);
    else if (m.type === 'calibrationStatus') { lastTurnKey = ''; render(); }
    else if (m.type === 'takeout') { if (ui.ct && !ui.ct.darts.length) ui.ct = null; render(); }
    else if (m.type === 'cameraMoved') { link.moved = true; toast('Kamera verrutscht – bitte am Kamera-Gerät neu kalibrieren'); render(); }
    else if (m.type === 'hello') { lastTurnKey = ''; camTurnSync(); }
  },
});
/** Wer ist dran? → an das Kamera-Gerät (Anzeige dort, Bot = Kamera wartet) */
let lastTurnKey = '';
function camTurnSync() {
  if (!(link.role === 'ctl' && link.status === 'connected') && stationMode() !== 'single') return;
  const m = S.current, live = S.screen === 'game' && m && !m.done;
  const who = live && !inBulloff() ? curThrowerOf(m) : null;
  const key = `${m?.id}:${who}:${live}`;
  if (key === lastTurnKey) return;
  lastTurnKey = key;
  const msg = { type: 'turnChanged', name: who ? nameOf(who) : '', bot: who ? isBot(who) : false };
  if (link.role === 'ctl') camSend(msg); else stationMessage(msg);
}
/** Kleine Statusanzeige oben (Steuer-Gerät bzw. Ein-Geräte-Modus) */
function camPill() {
  if (link.role === 'ctl') {
    const n = link.cams.length, ready = readyCams();
    const [cls, txt] = link.moved ? ['bad', 'Kamera verrutscht'] : link.status === 'connected' ? (link.calibrated ? ['ok', n > 1 ? `${ready}/${n} Kameras bereit` : 'Kamera verbunden'] : ['wait', 'Kamera: nicht eingerichtet']) : link.status === 'lost' ? ['bad', 'Getrennt'] : ['wait', 'Verbinde …'];
    return `<button class="campill ${cls}" data-act="cam">● ${txt}</button>`;
  }
  if (stationMode() === 'single') return `<button class="campill ${link.moved ? 'bad' : 'ok'}" data-act="cam">● ${link.moved ? 'Kamera verrutscht' : 'Kamera (dieses Gerät)'}</button>`;
  return '';
}


/* Läuft im selben Konto ein Kamera-Gerät? Dann zeigt der Startbildschirm die Kamera zum Einrichten (alle 5 s nachsehen). */
setInterval(async () => {
  if (!auth.user || link.role === 'cam' || document.hidden || S.screen !== 'home') return;
  try {
    const r = await api('GET', 'api/camlink/mine'), codes = r.codes || [];
    // Regie: neue Kamera im Konto gleich mitverbinden
    if (link.role === 'ctl') for (const c of codes) if (!link.cams.some((x) => x.code === c)) { await joinAsController(c).catch(() => {}); toast('Weitere Kamera verbunden – bitte einrichten'); }
    if (codes.join() !== (ui.camMine || []).join()) { ui.camMine = codes; render(); }
  } catch { /* offline */ }
}, 5000);

/* Statistik › Doppel: offenes Doppel-Fenster schließt, sobald man irgendwo daneben tippt */
document.addEventListener('click', (e) => {
  if (!ui.heatSel || S.screen !== 'home' || S.tab !== 'stats') return;
  if (e.target.closest?.('.dbl-info, [data-act="heat"], .hb-fld, .subpop, .tabs, .sheet')) return;
  ui.heatSel = null; ui.dblCurve = null; render();
});

/* ---------------- Mikrofon: angesagte Punktzahlen eintragen ---------------- */
/** Zustand der Spracherkennung: blockiert → Fenster mit „Nochmal fragen“ (statt nur einer Meldung), sonst nur neu zeichnen */
function onVoiceState(st) {
  if ((st === 'denied' || st === 'nosiri') && S.screen === 'game') { ui.micHeard = ''; ui.modal = { type: 'micDenied', why: st }; }
  render();
}
function onVoice(text) {
  if (window.speechSynthesis?.speaking) return; // nur falls doch gerade etwas gesprochen wird
  const m = S.current;
  // Checkout-Modus (Rest ≤ 170): Dart für Dart ansagen – „Triple 20, Single 5, Double 16“ – jeder Dart landet auf der Scheibe rechts
  if (m && !m.done && m.game === 'x01' && X.inputMode(m) === 'darts' && S.screen === 'game' && !ui.modal && !ui.vs && !inBulloff()) {
    const darts = parseDarts(text);
    ui.micHeard = darts.length ? `Gehört: ${darts.map((d) => (d.n === 0 ? '0' : label(d))).join(' · ')}` : `„${String(text).trim().slice(0, 30)}“`;
    for (const d of darts) {
      if (isBot(curThrowerOf(m)) || notMyTurn() || m.done || X.inputMode(m) !== 'darts') break;
      const p = aimCenter(d);
      actions.aimDart(p.x, p.y);
    }
    return render();
  }
  const scores = parseScores(text);
  ui.micHeard = scores.length ? `Gehört: ${scores.map((v) => (v === 0 ? '0' : v)).join(' · ')}` : `„${String(text).trim().slice(0, 30)}“`;
  if (!scores.length || S.screen !== 'game' || !m || m.done || m.game !== 'x01' || ui.modal || ui.vs || inBulloff()) return render();
  for (const v of scores) {
    const who = curThrowerOf(m);
    if (isBot(who) || notMyTurn() || m.done) break;
    ui.entry = '';
    const res = X.submitSum(m, v, { voice: true });
    handle(res);
    if (res.type === 'error' || res.type === 'match' || res.type === 'leg' || res.type === 'set') break;
  }
  render();
}

/* ---------------- Bruchchallenge: Ende und Countdown ---------------- */
function bruchEnd(reason) {
  const b = S.bruch; if (!b || !S.mainId) return;
  const m = BR.toMatch(b, S.mainId);
  S.matches.push(m); S.bruch = null; releaseWakeLock();
  ui.modal = { type: 'bruchResult', won: reason === 'won', reason, done: b.done.filter(Boolean).length, took: m.endedAt - m.startedAt };
  render();
}
setInterval(() => {
  const b = S.bruch; if (!b) return;
  if (BR.left(b) <= 0) { bruchEnd(BR.allDone(b) ? 'won' : 'time'); return; }
  const el = document.getElementById('brClock');
  if (el) el.textContent = clock(BR.left(b));
}, 1000);

/* ---------------- Ausbullen: Finger halten, Lupe, loslassen setzt ---------------- */
let drag = null;
function boardPoint(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse());
  const r = Math.hypot(q.x, q.y), k = r > MM.edge ? MM.edge / r : 1; // nicht außerhalb der Scheibe
  return { x: q.x * k, y: q.y * k };
}
document.addEventListener('pointerdown', (e) => {
  const svg = e.target.closest?.('#boBoard .realboard');
  if (!svg || !inBulloff() || ui.boResult || ui.modal) return;
  const bs = bullNext(S.current.bull);
  if (bs === null || isBot(S.current.sides[bs][0])) return;
  e.preventDefault();
  drag = { svg, id: e.pointerId };
  try { svg.setPointerCapture(e.pointerId); } catch (err) { /* */ }
  const p = boardPoint(svg, e);
  loupeShow(svg, p.x, p.y, e.clientX, e.clientY);
});
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  e.preventDefault();
  const p = boardPoint(drag.svg, e);
  loupeShow(drag.svg, p.x, p.y, e.clientX, e.clientY);
}, { passive: false });
function endDrag(e, place) {
  if (!drag || e.pointerId !== drag.id) return;
  const p = boardPoint(drag.svg, e);
  drag = null; loupeHide();
  if (place) { ui.boPending = p; render(); }
}
document.addEventListener('pointerup', (e) => endDrag(e, true));
document.addEventListener('pointercancel', (e) => endDrag(e, false));

/* ---------------- Eingabe-Scheibe: halten → Lupe, loslassen setzt den Dart ---------------- */
let aim = null;
function aimPoint(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse());
  const r = Math.hypot(q.x, q.y), k = r > AR.edge ? AR.edge / r : 1;
  return { x: q.x * k, y: q.y * k };
}
document.addEventListener('pointerdown', (e) => {
  const svg = e.target.closest?.('#dartBoard .aimboard');
  if (!svg || ui.modal || ui.moment || fxRunning() || S.screen !== 'game') return;
  e.preventDefault();
  const p = aimPoint(svg, e);
  aim = { svg, id: e.pointerId, p, cx: e.clientX, cy: e.clientY, shown: false };
  try { svg.setPointerCapture(e.pointerId); } catch (err) { /* */ }
  aimHover(svg, fieldAt(p.x, p.y));
  // Lupe erst nach kurzem Halten – ein schneller Tipp setzt direkt
  aim.timer = setTimeout(() => { if (aim) { aim.shown = true; aimLoupe(svg, aim.p.x, aim.p.y, aim.cx, aim.cy); } }, 140);
});
document.addEventListener('pointermove', (e) => {
  if (!aim || e.pointerId !== aim.id) return;
  e.preventDefault();
  aim.p = aimPoint(aim.svg, e); aim.cx = e.clientX; aim.cy = e.clientY;
  aimHover(aim.svg, fieldAt(aim.p.x, aim.p.y));
  if (!aim.shown) { aim.shown = true; clearTimeout(aim.timer); }
  aimLoupe(aim.svg, aim.p.x, aim.p.y, aim.cx, aim.cy);
}, { passive: false });
function aimEnd(e, place) {
  if (!aim || e.pointerId !== aim.id) return;
  const { p, svg, timer } = aim;
  aim = null; clearTimeout(timer); aimLoupeHide(); aimHover(svg, null);
  if (place) actions.aimDart(p.x, p.y);
}
document.addEventListener('pointerup', (e) => aimEnd(e, true));
document.addEventListener('pointercancel', (e) => aimEnd(e, false));

/* ---------------- Start ---------------- */
/* Einmaliger Neustart der Daten (Wunsch nach Update 3): alle Matches/Statistiken und alle Spieler außer dem
   Hauptspieler löschen, keine Testdaten mehr einfügen. Läuft genau einmal (S.cleanV). */
/* Einmalig: Anwurf wieder auf „wer oben steht“ (Ausbullen gibt es nur noch unter „Mehr Optionen“) */
if (!S.anwurfV) { S.anwurf = 'list'; S.anwurfV = 1; }
/* Einmalig: Einzeldarts standardmäßig über die neue Scheibe eingeben (Tastatur bleibt in den Einstellungen wählbar). */
/* Einmalig: X01-Kachel von Play nehmen (steht jetzt ganz oben in der Partyspiel-Galerie) */
if (!S.partyV) { if (Array.isArray(S.prefs.partyTiles)) S.prefs.partyTiles = S.prefs.partyTiles.filter((x) => x !== 'x01'); S.partyV = 1; }
if (!S.aimV) { S.prefs.dartInput = 'board'; S.aimV = 1; }
if (!S.cleanV) {
  S.matches = []; S.current = null;
  S.profiles = S.profiles.filter((p) => p.id === S.mainId);
  S.lineup = S.mainId ? [{ id: S.mainId, team: 'A' }] : [];
  S.statsPid = null; S.cmpA = null; S.cmpB = null; S.teamMode = false;
  if (S.screen !== 'home') { S.screen = 'home'; S.tab = 'play'; }
  S.demoSeeded = true; S.cleanV = 1;
  save();
}
seedDemo(S);   // Testdaten einmalig (Kennzeichen demo: true, in den Einstellungen entfernbar)
setOnChange(() => render());
if (S.screen === 'friend') S.screen = 'home';
S.statsPeriod = 'all';
S.statsSub = 'doubles'; // beim Start immer der mittlere Reiter (Doppel)
S.tab = 'play'; // beim Öffnen der App immer im Reiter „Spielen“ (ein laufendes Spiel bleibt offen)
render();
initOnline({
  render, toast, loggedIn: () => !!auth.user,
  finished: () => finish(),
  ended: (status) => {
    const other = S.current?.online?.other || 'Dein Freund';
    toast(status === 'declined' ? `${other} hat abgelehnt` : 'Das Online-Spiel wurde beendet');
    S.current = null; S.screen = status === 'declined' ? 'setup' : 'home'; ui.vs = null; releaseWakeLock(); render();
  },
  updated: (prev, cur, started) => {
    if (started) { requestWakeLock(); warmCalls(); showVs(cur); toast(`${cur.online.other} ist dabei – los geht's`); }
  },
});
startOnlineLoops();
// Link aus der Passwort-Mail: ?reset=TOKEN → Schritt „Neues Passwort“ (Token sofort aus der Adresszeile nehmen)
{
  const reset = new URLSearchParams(location.search).get('reset');
  if (reset) { history.replaceState(null, '', location.pathname); ui.auth = { step: 'reset', token: reset, email: '' }; }
}
const bootP = bootAuth(); // setzt auth.user sofort aus dem gespeicherten Stand
// Intro (Seide & Titan) beim Öffnen auf dem Reiter Play: voll beim ersten Mal, danach kurz; nicht überspringbar
// Beim Öffnen immer auf Play (außer ein Spiel läuft gerade) – sonst blieb z. B. das Setup vom letzten Mal offen und das Intro fiel aus
if (!(S.screen === 'game' && S.current && !S.current.done) && !ui.auth) { S.screen = 'home'; S.tab = 'play'; }
const introOn = !!auth.user && S.screen === 'home' && S.tab === 'play' && !ui.auth && introMode().kind !== 'off';
if (introOn) { introPrepare(); render(); requestAnimationFrame(() => runIntro()); }
// Zurück in die App nach ≥ 30 s im Hintergrund (Home-Screen-App wird oft nicht neu geladen) → Kurzversion erneut
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (!hiddenAt || Date.now() - hiddenAt < 30000 || introBusy()) return;
  if (!auth.user || S.screen !== 'home' || S.tab !== 'play' || ui.modal || introMode().kind === 'off') return;
  introPrepare(); render(); requestAnimationFrame(() => runIntro({ kind: 'short' }));
});
bootP.then(async () => {
  if (!auth.user) return;
  loadFriends(); loadCalls(auth.user.id); loadConfirms(); flushOutbox();
  // QR/Link vom Kamera-Gerät: ?join=CODE → als Steuer-Gerät verbinden
  const join = new URLSearchParams(location.search).get('join');
  if (join) {
    history.replaceState(null, '', location.pathname);
    try { await joinAsController(join); toast('Kamera-Gerät verbunden'); } catch (e) { toast(errMsg(e)); }
  } else if (resumeLink() === 'cam') { ui.modal = { type: 'camResume' }; }
  render();
});

/* Average auf der Spielerkarte: beim App-Start einmal wie an einem Spielautomaten von 0 hochrattern, dann einrasten */
function rollAvg(tries = 0) {
  const el = document.querySelector('.me-avg b');
  if (!el) { if (tries < 20 && !ui.avgRolled) setTimeout(() => rollAvg(tries + 1), 150); return; }
  const target = parseFloat(String(el.textContent).replace(',', '.'));
  ui.avgRolled = true;
  if (!Number.isFinite(target) || target <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fmt1 = (v) => v.toFixed(1).replace('.', ','), t0 = performance.now(), dur = 1300;
  el.classList.add('rolling');
  const step = (now) => {
    const e = document.querySelector('.me-avg b');
    if (!e) return;
    const p = Math.min(1, (now - t0) / dur), ease = 1 - (1 - p) ** 3;
    const jitter = (1 - p) * (Math.random() - 0.5) * target * 0.6; // schnelles Rattern, wird zum Ende ruhiger
    const v = p < 1 ? Math.max(0, target * ease + jitter) : target;
    e.textContent = fmt1(v); e.dataset.t = fmt1(v);
    if (p < 1) requestAnimationFrame(step);
    else { e.classList.remove('rolling'); e.classList.add('landed'); setTimeout(() => e.classList.remove('landed'), 800); }
  };
  requestAnimationFrame(step);
}
setTimeout(() => rollAvg(), 950); // nach dem Splash
probeBotImages(() => render());
const splash = document.createElement('div');
splash.className = 'splash';
splash.innerHTML = crestLine({ size: 220 });
// Startseite (nicht angemeldet): kein Vollbild-Splash – der Hero ist sofort sichtbar
if (!introOn && auth.user) {
  document.body.appendChild(splash);
  setTimeout(() => { splash.classList.add('out'); setTimeout(() => splash.remove(), 500); }, 900);
}
if (S.screen === 'game') requestWakeLock();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // Neue Version übernommen → einmal neu laden, damit nicht der alte Stand weiterläuft. Nie mitten im Spiel und nie in der Demo
  // (die lebt nur bis zum Neuladen – sonst landet, wer nach einem Update gleich „Demo ansehen“ drückt, wieder auf der Startseite):
  // dann erst, sobald man Spiel bzw. Demo verlässt (Prüfung jede Sekunde).
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  const reloadWhenIdle = () => {
    if (reloading) return;
    if ((S.screen === 'game' && S.current && !S.current.done) || auth.user?.demo) { setTimeout(reloadWhenIdle, 1000); return; }
    reloading = true; save(); flushSave(); location.reload();
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) reloadWhenIdle(); });
  navigator.serviceWorker.register('sw.js').then((r) => {
    r.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
}
