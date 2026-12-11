/* Turniere (Play › Turniere): oben wischbare Average-Walze (< 30 … < 80 · ALL) in Metallschrift,
   darunter wischbare quadratische Rauchglas-Kästen für die Turnier-Modi (501 Double Out, Cricket, 501 Double In).
   Logik in js/tourney.js. Screens: 'tourney' (Übersicht), 'tourneyRun' (Turnier). */
import { S, ui } from '../store.js';
import { icon } from './svg.js';
import { cricketArt } from './titanart.js';
import { metal501 } from './metal501.js';
import { esc, fmt } from './common.js';
import { CLASSES, MODES, classOf, modeOf, capLabel, roundName, legsFor, myMatch, myPath, myStatus, outRound, meIndex } from '../tourney.js';

const bar = (back, title) => `<header class="bar pb-bar t-bar"><button class="sq" data-act="${back}" aria-label="Zurück">${icon('chevL', 2.6)}</button><span class="bar-title">${title}</span><span class="sq t-ph" aria-hidden="true"></span></header>`;
const CUP_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5a1.5 1.5 0 0 0 0 3H7"/><path d="M17 6h2.5a1.5 1.5 0 0 1 0 3H17"/><path d="M12 14v4"/><path d="M8.5 20h7"/></svg>';

const AVG_ITEM = 58;   // Zeilenhöhe im vertikalen Apple-Wecker-Zahlenrad (muss zu .tavg-i in CSS passen)
const MODE_ITEM = 250; // Breite einer Modus-Karte in .tmode-car (wie Partyspiele .pcar)

/** Artwork je Turnier-Modus: Cricket-Zeichen bzw. die Titan-501 der Play-Kachel mit „Double Out“/„Double In“ */
function modeArt(m) {
  if (m.id === 'cricket') return `<span class="tm-art">${cricketArt('tmCr')}</span>`;
  return metal501('', 'tm-501'); // Titan-501 wie auf Play, ohne Untertitel – der Modus steht als Name darunter
}

/** Übersicht: ggf. „Turnier fortsetzen“ mit Löschknopf, oben Average-Walze (< 30 … < 80 · ALL), darunter Modus-Walze */
export function tourneyLobbyView() {
  const t = S.tourney;
  const cls = classOf(ui.tCls || 'u40'), ci = CLASSES.indexOf(cls);
  const mode = modeOf(ui.tMode || '501'), mi = MODES.indexOf(mode);
  ui.tCls = cls.id; ui.tMode = mode.id;

  const resume = t && !t.done ? `<div class="t-resume-wrap">
    <button class="t-resume" data-act="tourneyRun"><span class="t-resume-ic" aria-hidden="true">${CUP_IC}</span><span class="ct"><b>Turnier fortsetzen</b><small><span>${esc(modeOf(t.mode).name)}</span> · <span>${esc(classOf(t.cls).name)}</span> · <span>${roundName(t.cur, t.rounds.length)}</span></small></span></button>
    <button class="t-resume-del" data-act="tDel" aria-label="Turnier löschen" title="Turnier löschen">${icon('trash', 1.8, 20)}</button>
    <button class="t-resume-go" data-act="tourneyRun" aria-label="Turnier fortsetzen">${icon('chevR', 2.4, 22)}</button>
  </div>` : '';

  const avgItems = CLASSES.map((c, k) => `<button class="tavg-i ${k === ci ? 'on' : ''}" data-act="tAvgTap" data-v="${c.id}" data-i="${k}" aria-label="${esc(c.name)}">
    <span class="tavg-n">${c.cap ? c.cap : 'All'}</span><span class="tavg-u">${c.cap ? 'er Average' : 'Average'}</span>
  </button>`).join('');

  const modeItems = MODES.map((m, k) => {
    const ask = ui.tConfirm === `${cls.id}:${m.id}`;
    return `<button class="tmode-i ${k === mi ? 'on' : ''} ${ask ? 'ask' : ''}" data-act="tModeTap" data-v="${m.id}" data-i="${k}" aria-label="${esc(m.name)}">
      <span class="tmode-tile">${modeArt(m)}</span>
      <b class="tmode-name">${esc(m.label || m.name)}</b>
      ${ask ? '<em class="t-cls-ask">Laufendes Turnier ersetzen?</em>' : ''}
    </button>`;
  }).join('');

  return `${bar('home', 'Turniere')}<main class="page t-page t-lobby">
    ${resume}
    <div class="tavg-drum-wrap">
      <i class="tavg-band" aria-hidden="true"></i>
      <div class="tavg-drum" data-i="${ci}" tabindex="0" role="listbox" aria-label="Average-Stufe wählen">
        <div class="tavg-track">${avgItems}</div>
      </div>
    </div>
    <div class="tmode-wrap">
      <button class="tcar-arrow l" data-act="tModeStep" data-v="-1" aria-label="Vorheriger Modus" ${mi === 0 ? 'disabled' : ''}>${icon('chevL', 2.4, 26)}</button>
      <div class="tmode-car" data-i="${mi}" tabindex="0" role="listbox" aria-label="Turnier-Modus wählen">
        <div class="tmode-track">${modeItems}</div>
      </div>
      <button class="tcar-arrow r" data-act="tModeStep" data-v="1" aria-label="Nächster Modus" ${mi === MODES.length - 1 ? 'disabled' : ''}>${icon('chevR', 2.4, 26)}</button>
    </div>
  </main>`;
}

/* ---------------- Walzen-Steuerung: vertikales 3D-Zahlenrad (Apple-Wecker-Stil) + waagerechte Modus-Walze ---------------- */
let onAvgPick = () => {}, onModePick = () => {};
const wheelBusy = new WeakMap(), wheelSettle = new WeakMap(), lastDrumTick = new WeakMap();
const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
let hapticEl = null;
function drumTick() {
  if (!PHONE) return;
  if (navigator.vibrate) { navigator.vibrate(5); return; }
  if (!hapticEl) {
    hapticEl = document.createElement('label');
    hapticEl.setAttribute('aria-hidden', 'true');
    hapticEl.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;left:-10px;top:0';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.setAttribute('switch', ''); cb.tabIndex = -1;
    hapticEl.appendChild(cb); document.body.appendChild(hapticEl);
  }
  hapticEl.click();
}

/** 3D-Zylinder-Optik wie beim Apple-Wecker: Mitte voll & scharf, oben/unten nach hinten gekrümmt */
function shadeDrum(w) {
  const mid = w.scrollTop + w.clientHeight / 2;
  for (const el of w.querySelectorAll('.tavg-i')) {
    const c = el.offsetTop + el.offsetHeight / 2;
    const dy = (c - mid) / AVG_ITEM;
    const ad = Math.abs(dy);
    const deg = Math.max(-64, Math.min(64, -dy * 26));
    const sc = Math.max(0.74, 1 - Math.min(1, ad / 2.5) * 0.24);
    const op = Math.max(0.14, 1 - Math.min(1, ad / 1.85) * 0.82);
    el.style.transform = `perspective(420px) rotateX(${deg.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
    el.style.opacity = op.toFixed(3);
  }
}

function shadeWheel(w, itemW, sel) {
  const mid = w.scrollLeft + w.clientWidth / 2;
  for (const el of w.querySelectorAll(sel)) {
    const c = el.offsetLeft + el.offsetWidth / 2;
    const d = Math.min(1, Math.abs(c - mid) / (itemW * 1.55));
    el.style.transform = `scale(${(1 - d * 0.42).toFixed(3)})`;
    el.style.opacity = (1 - d * 0.66).toFixed(3);
  }
}

export function initTourneyWheels(pickAvg, pickMode) {
  if (pickAvg) onAvgPick = pickAvg;
  if (pickMode) onModePick = pickMode;
  const aw = document.querySelector('.tavg-drum');
  if (aw) {
    const target = Number(aw.dataset.i) * AVG_ITEM;
    if (!wheelBusy.get(aw) && Math.abs(aw.scrollTop - target) > 2) aw.scrollTop = target;
    shadeDrum(aw);
  }
  const mw = document.querySelector('.tmode-car');
  if (mw) {
    const target = Number(mw.dataset.i) * MODE_ITEM;
    if (!wheelBusy.get(mw) && Math.abs(mw.scrollLeft - target) > 2) mw.scrollLeft = target;
    shadeWheel(mw, MODE_ITEM, '.tmode-i');
  }
}

document.addEventListener('scroll', (e) => {
  const w = e.target;
  if (w.classList?.contains('tavg-drum')) {
    wheelBusy.set(w, true);
    requestAnimationFrame(() => shadeDrum(w));
    const cur = Math.max(0, Math.min(CLASSES.length - 1, Math.round(w.scrollTop / AVG_ITEM)));
    if (lastDrumTick.has(w) && lastDrumTick.get(w) !== cur) drumTick();
    lastDrumTick.set(w, cur);
    clearTimeout(wheelSettle.get(w));
    wheelSettle.set(w, setTimeout(() => {
      wheelBusy.set(w, false);
      const k = Math.max(0, Math.min(CLASSES.length - 1, Math.round(w.scrollTop / AVG_ITEM)));
      if (k !== Number(w.dataset.i)) { w.dataset.i = String(k); onAvgPick(CLASSES[k].id); }
    }, 130));
    return;
  }
  if (w.classList?.contains('tmode-car')) {
    wheelBusy.set(w, true);
    requestAnimationFrame(() => shadeWheel(w, MODE_ITEM, '.tmode-i'));
    clearTimeout(wheelSettle.get(w));
    wheelSettle.set(w, setTimeout(() => {
      wheelBusy.set(w, false);
      const k = Math.max(0, Math.min(MODES.length - 1, Math.round(w.scrollLeft / MODE_ITEM)));
      if (k !== Number(w.dataset.i)) { w.dataset.i = String(k); onModePick(MODES[k].id); }
    }, 130));
  }
}, true);

/** Antippen auf Zahlenrad: Zahl darüber/darunter dreht weich in die Mitte */
export function tAvgTap(el) {
  const w = el.closest('.tavg-drum');
  if (!w) return;
  const k = Number(el.dataset.i);
  w.scrollTo({ top: k * AVG_ITEM, behavior: 'smooth' });
  onAvgPick(CLASSES[k].id);
}
export function tAvgStep(dir) {
  const w = document.querySelector('.tavg-drum');
  if (!w) return;
  const k = Math.max(0, Math.min(CLASSES.length - 1, Math.round(w.scrollTop / AVG_ITEM) + dir));
  w.scrollTo({ top: k * AVG_ITEM, behavior: 'smooth' });
  onAvgPick(CLASSES[k].id);
}
/** Antippen auf Modus-Walze: Mitte → Turnier starten (true), Nachbar → erst sauber in die Mitte drehen (false) */
export function tModeTap(el) {
  const w = el.closest('.tmode-car');
  if (!w) return true;
  const k = Number(el.dataset.i);
  const cur = Math.max(0, Math.min(MODES.length - 1, Math.round(w.scrollLeft / MODE_ITEM)));
  if (k === cur && k === Number(w.dataset.i)) return true;
  w.dataset.i = String(k);
  w.scrollTo({ left: k * MODE_ITEM, behavior: 'smooth' });
  onModePick(MODES[k].id);
  return false;
}
export function tModeStep(dir) {
  const w = document.querySelector('.tmode-car');
  if (!w) return;
  const k = Math.max(0, Math.min(MODES.length - 1, Math.round(w.scrollLeft / MODE_ITEM) + dir));
  w.scrollTo({ left: k * MODE_ITEM, behavior: 'smooth' });
  onModePick(MODES[k].id);
}

/* Maus-Ziehen auf vertikalem Zahlenrad (y) und waagerechter Modus-Walze (x) */
let tDrag = null;
document.addEventListener('pointerdown', (e) => {
  const w = e.target.closest?.('.tavg-drum, .tmode-car');
  if (!w || e.pointerType === 'touch') return;
  const vert = w.classList.contains('tavg-drum');
  tDrag = { w, vert, itemW: vert ? AVG_ITEM : MODE_ITEM, start: vert ? e.clientY : e.clientX, pos: vert ? w.scrollTop : w.scrollLeft, moved: false, last: vert ? e.clientY : e.clientX, lastT: performance.now(), v: 0 };
  w.style.scrollSnapType = 'none';
  w.classList.add('dragging');
});
document.addEventListener('pointermove', (e) => {
  if (!tDrag) return;
  const cur = tDrag.vert ? e.clientY : e.clientX;
  const d = cur - tDrag.start;
  if (Math.abs(d) > 4) tDrag.moved = true;
  if (tDrag.vert) tDrag.w.scrollTop = tDrag.pos - d;
  else tDrag.w.scrollLeft = tDrag.pos - d;
  const now = performance.now();
  tDrag.v = (cur - tDrag.last) / Math.max(1, now - tDrag.lastT); tDrag.last = cur; tDrag.lastT = now;
});
function endTDrag() {
  if (!tDrag) return;
  const { w, vert, itemW, v, moved } = tDrag;
  tDrag = null;
  w.classList.remove('dragging');
  const raw = vert ? w.scrollTop : w.scrollLeft;
  const goal = Math.max(0, Math.round((raw - v * 140) / itemW) * itemW);
  w.style.scrollSnapType = '';
  w.scrollTo(vert ? { top: goal, behavior: 'smooth' } : { left: goal, behavior: 'smooth' });
  if (moved) { const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, true), 50); }
}
document.addEventListener('pointerup', endTDrag);
document.addEventListener('pointercancel', endTDrag);

/** Ein Match im Turnierbaum (zwei Zeilen, Sieger hell) */
function matchBox(t, m, me) {
  const row = (pi, sc, side) => {
    if (pi === null) return '<div class="tb-p tbd"><i class="tb-s"></i><span class="tb-n">–</span><b class="tb-sc"></b></div>';
    const p = t.players[pi], st = m.w === null ? '' : m.w === side ? 'win' : 'lose';
    return `<div class="tb-p ${st} ${pi === me ? 'is-me' : ''}"><i class="tb-s">${p.seed}</i><span class="tb-n">${pi === me ? 'Du' : esc(p.name)}</span><b class="tb-sc">${m.w === null ? '' : sc}</b></div>`;
  };
  return `<div class="tb-m ${m.a === me || m.b === me ? 'has-me' : ''}">${row(m.a, m.sa, 0)}${row(m.b, m.sb, 1)}</div>`;
}
/** Turnierbaum: eine Spalte je Runde, Paare mit Klammer zur nächsten Runde; waagerecht scrollbar */
function bracket(t) {
  const me = meIndex(t), R = t.rounds.length;
  const cols = t.rounds.map((ms, r) => {
    const pairs = [];
    for (let i = 0; i < ms.length; i += 2) pairs.push(`<div class="tb-pair ${ms.length === 1 ? 'one' : ''}">${ms.slice(i, i + 2).map((m) => matchBox(t, m, me)).join('')}</div>`);
    return `<div class="tb-col ${!t.done && r === t.cur ? 'now' : ''}" data-r="${r}"><h3 class="tb-h"><span>${roundName(r, R)}</span><small><span>First to</span> <span>${legsFor(r, R)}</span></small></h3><div class="tb-body">${pairs.join('')}</div></div>`;
  }).join('');
  return `<div class="tb-scroll" data-key="tb-${t.id}"><div class="tb" style="--m:${t.rounds[0].length}">${cols}</div></div>`;
}

/** Letztes eigenes Ergebnis (nach „Match spielen“) */
function lastLine(t) {
  const p = myPath(t), x = p[p.length - 1];
  if (!x || ui.tLast !== `${t.id}-${x.r}`) return '';
  return `<p class="t-last ${x.won ? 'won' : 'lost'}"><b>${x.won ? 'Gewonnen' : 'Verloren'}</b> <span class="t-last-sc">${x.my}:${x.their}</span> <span>gegen</span> <span>${esc(x.opp.name)}</span><span class="t-last-avg"><span>Dein Ø</span> <span>${fmt(x.avg)}</span></span></p>`;
}

/** Kurzname für die Vorschau der nächsten Runde */
const nm = (t, pi, me) => (pi === null ? '–' : pi === me ? '<span>Du</span>' : `<span translate="no">${esc(t.players[pi].name)}</span>`);

/** Ein Match im eigenen Ausschnitt: Setzplatz · Name · Ø · Stand, Sieger hell */
function myBox(t, m, me, cls = '') {
  const row = (pi, sc, side) => {
    if (pi === null) return '<div class="tm-p tbd"><i class="tm-s"></i><span class="tm-n">–</span><b class="tm-sc"></b></div>';
    const p = t.players[pi], st = m.w === null ? '' : m.w === side ? 'win' : 'lose';
    return `<div class="tm-p ${st} ${pi === me ? 'is-me' : ''}"><i class="tm-s">${p.seed}</i><span class="tm-n"${pi === me ? '' : ' translate="no"'}>${pi === me ? 'Du' : esc(p.name)}</span><b class="tm-sc">${m.w === null ? (p.avg !== null ? `<small>Ø ${fmt(p.avg)}</small>` : '') : sc}</b></div>`;
  };
  return `<div class="tm-box ${cls} ${m.a === me || m.b === me ? 'has-me' : ''}">${row(m.a, m.sa, 0)}${row(m.b, m.sb, 1)}</div>`;
}
/** Nächste Runde als Vorschau: je Zeile die beiden möglichen Gegner aus der Vorrunde („Du / X“, „Y / Z“) */
function nextBox(t, r, i, me) {
  const feed = (k) => { const m = t.rounds[r][k]; return `<div class="tm-p tm-pre ${m.a === me || m.b === me ? 'is-me' : ''}"><span class="tm-n">${nm(t, m.a, me)} <em>/</em> ${nm(t, m.b, me)}</span></div>`; };
  const a = i & ~1;
  return `<div class="tm-box tm-next">${feed(a)}${feed(a + 1)}</div>`;
}
/** Fortschritt: ein Punkt je Runde (geschafft · jetzt · später) */
function steps(t, r0, out) {
  const R = t.rounds.length;
  return `<ol class="t-steps" aria-hidden="true">${t.rounds.map((_, r) => `<li class="${r < r0 ? 'done' : r === r0 ? (out ? 'out' : 'now') : ''}"><i></i><span>${roundName(r, R)}</span></li>`).join('')}</ol>`;
}
/** Nur der eigene Ausschnitt des Baums: eigenes Match + das Nachbar-Match, daraus die Paarung der nächsten Runde */
function myBracket(t) {
  const me = meIndex(t), R = t.rounds.length, st = myStatus(t);
  if (st === 'alive') {
    const r = t.cur, ms = t.rounds[r], i = ms.findIndex((m) => m.a === me || m.b === me);
    const head = `<h3 class="t-mb-h"><span>${roundName(r, R)}</span> <small><span>First to</span> <span>${legsFor(r, R)}</span></small></h3>`;
    if (r === R - 1) return `${steps(t, r)}<section class="t-mb one">${head}<div class="t-mb-l">${myBox(t, ms[i], me)}</div></section>`;
    const top = i & ~1, sib = (k) => myBox(t, ms[k], me, k === i ? 'mine' : 'sib');
    return `${steps(t, r)}<section class="t-mb">
      <div class="t-mb-c">${head}<div class="t-mb-l">${sib(top)}${sib(top + 1)}</div></div>
      <i class="t-mb-k" aria-hidden="true"></i>
      <div class="t-mb-c nx"><h3 class="t-mb-h"><span>${roundName(r + 1, R)}</span> <small><span>First to</span> <span>${legsFor(r + 1, R)}</span></small></h3><div class="t-mb-r">${nextBox(t, r, i, me)}</div></div>
    </section>`;
  }
  const lost = myPath(t).find((x) => !x.won);
  const r = lost ? lost.r : t.cur, m = t.rounds[r].find((x) => x.a === me || x.b === me);
  return `${steps(t, r, true)}<section class="t-mb one"><h3 class="t-mb-h"><span>${roundName(r, R)}</span></h3><div class="t-mb-l">${m ? myBox(t, m, me) : ''}</div></section>`;
}

/** Laufendes Turnier: oben nur der eigene Ausschnitt des Baums, darunter der Start-Kasten im Stil der Play-Kästen */
export function tourneyRunView() {
  const t = S.tourney;
  if (!t) return tourneyLobbyView();
  if (t.done) return tourneyDoneView(t);
  const c = classOf(t.cls), md = modeOf(t.mode), R = t.rounds.length, st = myStatus(t), me = meIndex(t);
  const quit = `<button class="t-quit ${ui.tQuit ? 'ask' : ''}" data-act="tQuit">${ui.tQuit ? 'Wirklich aufgeben? Nochmal tippen' : 'Turnier aufgeben'}</button>`;
  let card;
  if (st === 'alive') {
    const m = myMatch(t), opp = t.players[m.a === me ? m.b : m.a], mine = t.players[me];
    card = `<small class="t-card-h"><span>Dein Match</span></small>
      <div class="t-duel"><span class="t-dp t-dpme"><b>Du</b><i>${mine.avg !== null ? `<span>Ø</span> ${fmt(mine.avg)}` : '<span>ohne Ø</span>'}</i></span><span class="t-dv">vs</span>
        <span class="t-dp"><b translate="no">${esc(opp.name)}</b><i><span>Ø</span> ${fmt(opp.avg)}</i></span></div>
      <button class="start-go t-go" data-act="tPlay"><span class="sg-bg" aria-hidden="true"></span><span class="sg-t">Start</span></button>${quit}`;
  } else {
    card = `<small class="t-card-h out"><span>Ausgeschieden</span> · <span>${outRound(t)}</span></small>
      <p class="t-out-p"><span>Das Turnier läuft ohne dich weiter.</span></p>
      <button class="start-go t-go" data-act="tPlay"><span class="sg-bg" aria-hidden="true"></span><span class="sg-t">Weiter</span></button>
      <button class="t-link" data-act="tSimAll">Bis zum Sieger</button>`;
  }
  return `${bar('tourney', `${md.name} · ${c.short}`)}<main class="page t-page t-run t-mine">
    ${lastLine(t)}
    ${myBracket(t)}
    <section class="t-card">${card}</section>
  </main>`;
}

/** Turnier vorbei: Sieger groß, eigenes Abschneiden, eigener Weg, Nochmal/Fertig, darunter der Baum */
function tourneyDoneView(t) {
  const c = classOf(t.cls), md = modeOf(t.mode), champ = t.players[t.champion], st = myStatus(t);
  const path = myPath(t);
  const rows = path.map((x) => `<li class="${x.won ? 'won' : 'lost'}"><span class="tp-r">${x.round}</span><span class="tp-o">${esc(x.opp.name)}</span><b class="tp-sc">${x.my}:${x.their}</b></li>`).join('');
  return `${bar('tourney', `${md.name} · ${c.short}`)}<main class="page t-page t-done">
    <section class="t-win">
      <small class="t-win-h">${st === 'champion' ? 'Turniersieg' : 'Turniersieger'}</small>
      <h2 class="t-win-n">${st === 'champion' ? esc(t.players[meIndex(t)].name) : esc(champ.name)}</h2>
      <p class="t-win-sub">${st === 'champion' ? `<span>${t.size}</span> <span>Teilnehmer</span> · <span>${capLabel(c)}</span>` : `<span>Du bist ausgeschieden</span> · <span>${outRound(t)}</span>`}</p>
      <ol class="t-path">${rows}</ol>
      <div class="t-acts"><button class="t-play" data-act="tAgain">Nochmal</button><button class="t-link" data-act="tClose">Fertig</button></div>
    </section>
    ${bracket(t)}
  </main>`;
}

/** Nach dem Zeichnen: Baum waagerecht zur laufenden Runde scrollen (nur wenn sich die Runde geändert hat) */
export function tourneyAfterRender() {
  const sc = document.querySelector('.tb-scroll'), col = sc?.querySelector('.tb-col.now') || sc?.querySelector('.tb-col:last-child');
  if (!sc || !col) return;
  const key = `${S.tourney?.id}|${S.tourney?.cur}|${S.tourney?.done}`;
  if (ui.tbScrollKey === key) return;
  ui.tbScrollKey = key;
  sc.scrollLeft = Math.max(0, col.offsetLeft - 16);
}
