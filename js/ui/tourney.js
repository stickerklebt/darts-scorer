/* Turniere (Play › Turniere): Übersicht mit Klassen + Feldgröße, laufendes Turnier mit Turnierbaum, Sieger-Screen.
   Logik in js/tourney.js. Erste Ausbaustufe: Ergebnisse werden ausgewürfelt. Screens: 'tourney' (Übersicht), 'tourneyRun' (Turnier). */
import { S, ui } from '../store.js';
import { icon } from './svg.js';
import { esc, fmt } from './common.js';
import { CLASSES, classOf, capLabel, roundName, legsFor, myMatch, myPath, myStatus, outRound, meIndex } from '../tourney.js';

const bar = (back, title) => `<header class="bar pb-bar t-bar"><button class="sq" data-act="${back}" aria-label="Zurück">${icon('chevL', 2.6)}</button><span class="bar-title">${title}</span><span class="sq t-ph" aria-hidden="true"></span></header>`;
const CUP_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5a1.5 1.5 0 0 0 0 3H7"/><path d="M17 6h2.5a1.5 1.5 0 0 1 0 3H17"/><path d="M12 14v4"/><path d="M8.5 20h7"/></svg>';

/** Wie steht man in der Klasse da? (nur mit eigenem 501-Average) */
function standing(c, avg) {
  if (avg === null || avg === undefined) return '';
  // Favorit ab der Klassengrenze (bei den Open ab Ø 90), auf Augenhöhe bis 10 (Open 30) darunter
  const top = c.cap ?? 90, even = top - (c.cap ? 10 : 30);
  return avg >= top ? 'Favorit' : avg >= even ? 'Auf Augenhöhe' : 'Außenseiter';
}

/** Übersicht: oben ggf. „Turnier fortsetzen“ mit Löschknopf, darunter die fünf Turnier-Kästen (immer 32 Teilnehmer) */
export function tourneyLobbyView(myAvg) {
  const t = S.tourney;
  const resume = t && !t.done ? `<div class="t-resume-wrap">
    <button class="t-resume" data-act="tourneyRun"><span class="t-resume-ic" aria-hidden="true">${CUP_IC}</span><span class="ct"><b>Turnier fortsetzen</b><small><span>${esc(classOf(t.cls).name)}</span> · <span>${roundName(t.cur, t.rounds.length)}</span></small></span></button>
    <button class="t-resume-del" data-act="tDel" aria-label="Turnier löschen" title="Turnier löschen">${icon('trash', 1.8, 20)}</button>
    <button class="t-resume-go" data-act="tourneyRun" aria-label="Turnier fortsetzen">${icon('chevR', 2.4, 22)}</button>
  </div>` : '';
  const cards = CLASSES.map((c, idx) => {
    const st = standing(c, myAvg), ask = ui.tConfirm === c.id, isOpen = c.cap === null;
    return `<button class="t-card ${isOpen ? 'is-open' : ''} ${ask ? 'ask' : ''}" style="--ti:${idx}" data-act="tStart" data-v="${c.id}">
      <span class="t-card-ic" aria-hidden="true">${CUP_IC}</span>
      <span class="t-card-body">
        <b class="t-card-n">${c.name}</b>
        <span class="t-card-avg">${capLabel(c)}</span>
      </span>
      <span class="t-card-r">
        ${ask ? '<em class="t-cls-ask">Laufendes Turnier ersetzen?</em>' : st ? `<em class="t-cls-s ${st === 'Favorit' ? 'fav' : ''}">${st}</em>` : ''}
        <i class="t-go" aria-hidden="true">›</i>
      </span>
    </button>`;
  }).join('');
  return `${bar('home', 'Turniere')}<main class="page t-page">
    ${resume}
    <div class="t-cards">${cards}</div>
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
