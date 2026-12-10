/* Turniere (Play › Turniere): Übersicht mit Klassen + Feldgröße, laufendes Turnier mit Turnierbaum, Sieger-Screen.
   Logik in js/tourney.js. Erste Ausbaustufe: Ergebnisse werden ausgewürfelt. Screens: 'tourney' (Übersicht), 'tourneyRun' (Turnier). */
import { S, ui } from '../store.js';
import { icon } from './svg.js';
import { esc, fmt } from './common.js';
import { CLASSES, SIZES, classOf, capLabel, roundName, legsFor, myMatch, myPath, myStatus, outRound, meIndex } from '../tourney.js';

const bar = (back, title) => `<header class="bar pb-bar t-bar"><button class="sq" data-act="${back}" aria-label="Zurück">${icon('chevL', 2.6)}</button><span class="bar-title">${title}</span><span class="sq t-ph" aria-hidden="true"></span></header>`;

/** Wie steht man in der Klasse da? (nur mit eigenem 501-Average) */
function standing(c, avg) {
  if (avg === null || avg === undefined) return '';
  // Favorit ab der Klassengrenze (bei den Open ab Ø 90), auf Augenhöhe bis 10 (Open 30) darunter
  const top = c.cap ?? 90, even = top - (c.cap ? 10 : 30);
  return avg >= top ? 'Favorit' : avg >= even ? 'Auf Augenhöhe' : 'Außenseiter';
}

/** Übersicht: oben ggf. „Turnier fortsetzen“, Feldgröße, dann die fünf Klassen (antippen = auslosen und los) */
export function tourneyLobbyView(myAvg) {
  const t = S.tourney, size = SIZES.includes(ui.tSize) ? ui.tSize : 16;
  const resume = t && !t.done ? `<button class="t-resume" data-act="tourneyRun"><span class="ct"><b>Turnier fortsetzen</b><small><span>${esc(classOf(t.cls).name)}</span> · <span>${roundName(t.cur, t.rounds.length)}</span></small></span>${icon('chevR', 2.4, 22)}</button>` : '';
  const rows = CLASSES.map((c) => {
    const st = standing(c, myAvg), ask = ui.tConfirm === c.id;
    return `<button class="t-cls ${ask ? 'ask' : ''}" data-act="tStart" data-v="${c.id}">
      <span class="t-cls-l"><b class="t-cls-n">${c.name}</b><small class="t-cls-c">${capLabel(c)}</small></span>
      ${ask ? '<em class="t-cls-ask">Laufendes Turnier ersetzen?</em>' : st ? `<em class="t-cls-s ${st === 'Favorit' ? 'fav' : ''}">${st}</em>` : ''}
      <i class="t-go" aria-hidden="true">›</i></button>`;
  }).join('');
  return `${bar('home', 'Turniere')}<main class="page t-page">
    ${resume}
    <div class="t-opts">
      <div class="t-size" role="radiogroup" aria-label="Teilnehmer"><span class="t-size-l">Teilnehmer</span>
        ${SIZES.map((n) => `<button class="${n === size ? 'on' : ''}" role="radio" aria-checked="${n === size}" data-act="tSize" data-v="${n}">${n}</button>`).join('')}</div>
      ${myAvg !== null && myAvg !== undefined ? `<span class="t-myavg"><span>Dein Ø</span> <b>${fmt(myAvg)}</b></span>` : ''}
    </div>
    <div class="t-list">${rows}</div>
    <p class="t-note">K.-o.-System gegen Bots. Testversion: Die Matches werden noch ausgewürfelt, nicht gespielt, und zählen nicht in der Statistik.</p>
  </main>`;
}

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

/** Laufendes Turnier: nächstes eigenes Match (oder „ausgeschieden“), Baum, Aufgeben */
export function tourneyRunView() {
  const t = S.tourney;
  if (!t) return tourneyLobbyView(null);
  if (t.done) return tourneyDoneView(t);
  const c = classOf(t.cls), R = t.rounds.length, st = myStatus(t), me = meIndex(t);
  let card;
  if (st === 'alive') {
    const m = myMatch(t), opp = t.players[m.a === me ? m.b : m.a], mine = t.players[me];
    card = `<section class="t-next">
      <small class="t-next-h"><span>${roundName(t.cur, R)}</span> · <span>First to</span> <span>${legsFor(t.cur, R)}</span> <span>Legs</span></small>
      <div class="t-vs"><span class="t-side t-me"><b>Du</b><i>${mine.avg !== null ? `<span>Ø</span> ${fmt(mine.avg)}` : '<span>ohne Ø</span>'}</i></span><span class="t-v">vs</span>
        <span class="t-side"><b>${esc(opp.name)}</b><i><span>Ø</span> ${fmt(opp.avg)}</i></span></div>
      <button class="t-play" data-act="tPlay">Match spielen</button></section>`;
  } else {
    card = `<section class="t-next out">
      <small class="t-next-h"><span>Ausgeschieden</span> · <span>${outRound(t)}</span></small>
      <p class="t-out-p"><span>Das Turnier läuft ohne dich weiter.</span></p>
      <button class="t-play" data-act="tPlay">Nächste Runde ansehen</button>
      <button class="t-link" data-act="tSimAll">Bis zum Sieger</button></section>`;
  }
  return `${bar('tourney', c.name)}<main class="page t-page t-run">
    <p class="t-meta"><span>${capLabel(c)}</span> · <span>${t.size}</span> <span>Teilnehmer</span></p>
    ${lastLine(t)}
    ${card}
    ${bracket(t)}
    <button class="t-quit ${ui.tQuit ? 'ask' : ''}" data-act="tQuit">${ui.tQuit ? 'Wirklich aufgeben? Nochmal tippen' : 'Turnier aufgeben'}</button>
  </main>`;
}

/** Turnier vorbei: Sieger groß, eigenes Abschneiden, eigener Weg, Nochmal/Fertig, darunter der Baum */
function tourneyDoneView(t) {
  const c = classOf(t.cls), champ = t.players[t.champion], st = myStatus(t);
  const path = myPath(t);
  const rows = path.map((x) => `<li class="${x.won ? 'won' : 'lost'}"><span class="tp-r">${x.round}</span><span class="tp-o">${esc(x.opp.name)}</span><b class="tp-sc">${x.my}:${x.their}</b></li>`).join('');
  return `${bar('tourney', c.name)}<main class="page t-page t-done">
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
