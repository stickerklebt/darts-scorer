/* Spiel-Screen: Scoreboard + Eingabe (Summe, Einzeldart-Tastatur, Dartscheibe) */
import { S, ui, nameOf, isTeam, possessive } from '../store.js';
import * as X from '../x01.js';
import * as G from '../party.js';
import * as C from '../cricket.js';
import * as F from '../football.js';
import * as K from '../killer.js';
import * as TT from '../tictactoe.js';
import * as SC from '../scram.js';
import * as SB from '../shutbox.js';
import { route, setupFor, label } from '../../shared/checkout.js';
import { GAMES } from '../games.js';
import { esc, fmt, pcVars, seg, quickOn, lastOn } from './common.js';
import { throwerOf } from '../match.js';
import { quickScores } from '../../shared/stats.js';
import { icon } from './svg.js';
import { fieldAt, fieldName, aimBoard, ROMAN, mmToAim } from './aimboard.js';
import { labelOf } from '../board-geometry.js';
import { camThumb } from './camview.js';
import { voiceOn, voiceState, voiceSupported } from '../voice.js';
import { realBoard } from './board.js';
import { isBot, bot } from '../../shared/bots.js';
import { PLAYER_COLORS } from './svg.js';

const whoText = (m, s, thrower) => (isBot(thrower) ? `${nameOf(thrower)} wirft` : isTeam(m.sides[s]) ? `${possessive(nameOf(thrower))} Wurf` : `${nameOf(thrower)} ist dran`);
const chipCls = (d) => (d.n === 25 && d.m === 2 ? 'b' : d.m === 2 ? 'd' : '');

/** Ø, Doppelquote und Letzte (dieses Spiels) sind in den Einstellungen abschaltbar (Letzte am Handy standardmäßig aus) */
const statsShown = (stats) => stats.filter(([k]) => !(k === 'Ø' && S.prefs.showAvg === false) && !(k === 'Doppel' && S.prefs.showDbl === false) && !(k === 'Letzte' && !lastOn(S.prefs)));
/** Menschen im Spiel – bei 1 gegen 1 oder nur einem echten Spieler braucht es keine „… ist dran“-Zeile */
const humans = (m) => m.playerIds.filter((id) => !isBot(id)).length;
export const showWho = (m) => m.sides.length > 2 && humans(m) > 1;
const pctTxt = (r) => (r === null || r === undefined ? '–' : `${Math.round(r * 100)} %`);

/* Ziffern-Roller mit Boden-Spiegelung (wie im Pushr-Stil): nur geänderte Ziffern rollen weich ein,
   unveränderte Ziffern bleiben ruhig stehen, Spiegelung darunter läuft synchron mit. */
const odoState = new Map();
function odoDigits(str, prevStr, dir, seq) {
  const cur = String(str ?? ''), prev = prevStr == null ? null : String(prevStr);
  const chars = [...cur], pChars = prev ? [...prev] : null;
  const off = pChars ? pChars.length - chars.length : 0;
  return chars.map((ch, i) => {
    const oldCh = pChars ? (pChars[i + off] ?? '') : ch;
    if (!pChars || oldCh === ch) return `<i class="od-d"><b class="od-cur">${esc(ch)}</b></i>`;
    return `<i class="od-d roll ${dir}" data-key="od-${seq}-${i}">`
      + (oldCh ? `<b class="od-old" aria-hidden="true">${esc(oldCh)}</b>` : '')
      + `<b class="od-new">${esc(ch)}</b></i>`;
  }).join('');
}
function odoScore(val, key) {
  const str = String(val ?? '');
  let st = odoState.get(key);
  let animatePrev = null;
  if (!st) { st = { val: str, dir: 'dn', seq: 0 }; odoState.set(key, st); }
  else if (st.val !== str) {
    const a = Number(st.val), b = Number(str);
    st.dir = Number.isFinite(a) && Number.isFinite(b) && b > a ? 'up' : 'dn';
    animatePrev = st.val; st.val = str; st.seq++;
  }
  const inner = odoDigits(st.val, animatePrev, st.dir, st.seq);
  return `<span class="od-wrap"><span class="od-main">${inner}</span><span class="od-ref" aria-hidden="true">${inner}</span></span>`;
}

function scoreboard(items, cur, swap) {
  items = items.map((it) => ({ ...it, stats: statsShown(it.stats) }));
  const anim = (s) => (s === cur && swap ? 'swap' : '');
  const mid = S.current?.id || 'g';
  if (items.length <= 2) {
    return `<div class="duo ${items.length === 1 ? 'solo' : ''}">${items.map((it, s) => `<div class="sbp ${s === cur ? 'on' : 'off'} ${it.bot ? 'is-bot' : ''} ${anim(s)}" style="${pcVars(s)}">
      <div class="sbp-head"><span class="sbp-name">${esc(it.name)}</span>${it.extra || ''}<span class="sbp-gap"></span>${it.right}</div>
      ${it.team ? `<div class="sbp-team">${it.team}</div>` : ''}
      <div class="sbp-rem"><div class="sbp-co ${it.co ? '' : 'empty'}">${it.co || '&nbsp;'}</div>${odoScore(it.big, `${mid}:${s}`)}</div>
      ${it.stats.length ? `<div class="sbp-stats">${it.stats.map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join('')}</div>` : ''}
    </div>`).join('')}</div>`;
  }
  return `<div class="rows">${items.map((it, s) => `<div class="sbr ${s === cur ? 'on' : 'off'} ${anim(s)}" style="${pcVars(s)}">
    <span class="sbr-c"></span>
    <span class="sbr-n"><b>${esc(it.name)}</b>
      <small>${[it.team ? `<span class="whob">${it.team}</span>` : '', it.rowInfo, ...it.stats.slice(0, 2).map(([k, v]) => `${k} <b>${v}</b>`)].filter(Boolean).join(' · ')}</small></span>
    ${it.extra || ''}
    <span class="sbr-rem">${it.big}${it.co ? `<span class="sbr-co">${it.co}</span>` : ''}</span>
  </div>`).join('')}</div>`;
}

/** Bot-Bereich in der Karte: kein Mini-Dartboard neben dem Namen mehr – nur ggf. die kurze Sprechblase */
function botBox(m, s, next) {
  const side = m.sides[s], botId = isBot(next) ? next : side.find(isBot);
  if (!botId) return '';
  const sp = ui.speech?.[botId];
  return sp && sp.until > Date.now() ? `<div class="botbox"><div class="speech">${esc(sp.text)}</div></div>` : '';
}

/** Teamzeile: alle Mitglieder, der nächste Werfer hervorgehoben. */
const teamLine = (side, next) => `<span class="tt">TEAM</span>${side.map((id) => (id === next ? `<b>${esc(nameOf(id))}</b>` : esc(nameOf(id)))).join(' · ')}`;

/** Gewonnene Legs als Kästchen: wenige Legs groß und deutlich, viele klein; ab 8 nur noch die Zahl */
/** Sets-Modus: oben mittig 3 kleine Kästchen für die Legs im laufenden Set, darunter die großen für die Sets (bis zu 7) */
/* Gewonnene Legs/Sets: im Kästchen „+“ = mit eigenem Anwurf gewonnen, „−“ = Break (gegen den Anwurf gewonnen) */
const mark = (k) => (k ? `<b>${k === 'b' ? '−' : '+'}</b>` : '');
const pipRow = (kinds, total) => Array.from({ length: total }, (_, i) => `<i class="${kinds[i] ? `w ${kinds[i]}` : ''}">${mark(kinds[i])}</i>`).join('');
/** Legs, die Seite s gewonnen hat (optional nur in Set `set`): 'h' eigener Anwurf, 'b' Break */
const legKinds = (m, s, set = null) => m.legs.filter((l) => l.winner === s && (set === null || l.set === set)).map((l) => (l.starter === s ? 'h' : 'b'));
/** Gewonnene Sets: zählt, wer im ersten Leg des Sets angeworfen hat */
function setKinds(m, s) {
  const out = [], last = m.legs.length ? m.legs[m.legs.length - 1].set : 1;
  for (let k = 1; k <= last; k++) if (X.legsInSet(m, s, k) >= X.LEGS_PER_SET) { const first = m.legs.find((l) => l.set === k); out.push(first && first.starter === s ? 'h' : 'b'); }
  return out;
}
const setPips = (m, s, total, set) => `<span class="setpips"><span class="sp-legs">${pipRow(legKinds(m, s, set), X.LEGS_PER_SET)}</span>
  <span class="sp-sets ${total > 4 ? 'many' : ''}">${pipRow(setKinds(m, s), total)}</span></span>`;
const pips = (m, s, total) => { const k = legKinds(m, s); return total > 7 ? `<span class="setlbl">${k.length}</span>` : `<span class="pips ${total > 4 ? 'many' : ''}">${pipRow(k, total)}</span>`; };

/** Kamera-Erkennung: 3 Dart-Slots (antippen = korrigieren), kleines Board mit den Treffern, Miss, Aufnahme beenden,
    Darts gezogen; nach 3 Darts 2 s Countdown (oder OK, wenn „automatisch übernehmen“ aus ist). */
function camBar(m, thrower) {
  if (!ui.camLive) return '';
  if (isBot(thrower) || (m.online && thrower !== S.mainId)) return `<div class="cambar idle"><span class="cb-wait">${icon('cam', 1.9, 16)} Kamera wartet – ${esc(nameOf(thrower))} ist dran</span></div>`;
  const d = ui.ct?.darts || [];
  const slot = (i) => {
    const x = d[i];
    if (!x) return `<span class="cb-slot empty">${ROMAN[i]}</span>`;
    return `<button class="cb-slot ${x.conf < 0.7 ? 'check' : ''}" data-act="camSlot" data-v="${i}"><b>${x.n === 0 ? '0' : esc(x.label)}</b><small>${x.conf < 0.7 ? 'Bitte prüfen' : x.fixed ? 'korrigiert' : `${x.n * x.m}`}</small></button>`;
  };
  const marks = d.filter((x) => Number.isFinite(x.x)).map((x, i) => ({ x: x.x, y: x.y, color: x.conf < 0.7 ? '#eef1f6' : '#eef0f3', fly: false, n: i }));
  const auto = S.prefs.camAuto !== false;
  const end = d.length === 3
    ? (auto && ui.ct?.deadline ? `<span class="cb-count">Wertung in <b>${Math.max(0, Math.ceil((ui.ct.deadline - Date.now()) / 1000))}</b> s</span>` : '<button class="btn red" data-act="camOk">OK</button>')
    : `<button class="btn line" data-act="camEnd" ${d.length ? '' : 'disabled'}>Aufnahme beenden</button>`;
  return `<div class="cambar"><div class="cb-slots">${slot(0)}${slot(1)}${slot(2)}</div><div class="cb-mini">${realBoard(marks, 11)}</div>
    <div class="cb-acts"><button class="btn line" data-act="camMiss" ${d.length >= 3 ? 'disabled' : ''}>Miss / 0</button>${end}<button class="btn line" data-act="camPulled">Darts gezogen</button></div>
    ${m.game === 'x01' && ui.camManual ? '<button class="btn line cb-back" data-act="camKeys">Zur Kamera-Scheibe</button>' : ''}</div>`;
}

/** Kamera-Spiel: große Scheibe mit Punkten, wo die Darts stecken; darunter 3 Kästen. Kasten antippen → aufs richtige Feld tippen. */
function camPad(m, thrower) {
  const d = ui.ct?.darts || [], sel = Number.isInteger(ui.camSel) ? ui.camSel : null;
  const hits = d.map((x) => ({ n: x.n, m: x.m, z: x.z || (Number.isFinite(x.ax) && x.n && x.n !== 25 && x.m === 1 ? fieldAt(x.ax, x.ay).z : undefined), x: x.ax, y: x.ay }));
  const slot = (i) => {
    const x = d[i];
    if (!x) return `<span class="cp-slot empty">${ROMAN[i]}. Dart</span>`;
    return `<button class="cp-slot ${x.conf < 0.7 ? 'check' : ''} ${sel === i ? 'sel' : ''}" data-act="camSel" data-v="${i}"><b>${x.n === 0 ? '0' : esc(labelOf(x).replace('BULL', 'Bull'))}</b>
      <small>${sel === i ? 'jetzt aufs Feld tippen' : x.conf < 0.7 ? 'bitte prüfen' : x.fixed ? 'korrigiert' : 'antippen zum Ändern'}</small></button>`;
  };
  const auto = S.prefs.camAuto !== false;
  const end = d.length === 3
    ? (auto && ui.ct?.deadline ? `<span class="cb-count">Wertung in <b>${Math.max(0, Math.ceil((ui.ct.deadline - Date.now()) / 1000))}</b> s</span>` : '<button class="btn red" data-act="camOk">OK</button>')
    : `<button class="btn line" data-act="camEnd" ${d.length ? '' : 'disabled'}>Aufnahme beenden</button>`;
  const unsure = d.some((x) => x.conf < 0.7);
  const hint = d.length === 3 && unsure && sel === null ? 'Die Kamera ist sich nicht sicher – gelbe Kästen prüfen, dann OK' : sel !== null ? 'Tippe auf das Feld, das wirklich getroffen wurde' : d.length < 3 ? `${esc(nameOf(thrower))} wirft – die Kamera trägt jeden Dart ein` : 'Alles richtig? Sonst Kasten antippen';
  return `<div class="campad"><div class="cp-head"><span>${hint}</span><b>Rest ${X.curRem(m) - X.pendingSum(m) - d.reduce((a, x) => a + x.n * x.m, 0)}</b></div>
    <div class="cp-board"><div class="aimbox" id="dartBoard">${aimBoard(hits)}</div></div>
    <div class="cp-slots">${slot(0)}${slot(1)}${slot(2)}</div>
    <div class="cp-acts"><button class="btn line" data-act="camMiss">${sel !== null ? 'War daneben' : 'Miss / 0'}</button>${end}<button class="btn line" data-act="camPulled">Darts gezogen</button><button class="btn line" data-act="camKeys">Tastatur</button></div></div>`;
}

/** Wer hat die letzte fertige Aufnahme geworfen? */
function lastTurnPid(m) {
  if (m.game === 'x01') { for (let i = m.legs.length - 1; i >= 0; i--) { const ts = m.legs[i].turns; if (ts.length) return ts[ts.length - 1].pid; } return null; }
  return m.turns.length ? m.turns[m.turns.length - 1].pid : null;
}

export function gameView() {
  const m = S.current;
  let title, sub, cur, board, hint, pad, thrower, isBoard = false;
  const curNow = m.game === 'x01' ? X.curSide(m) : G.curSide(m);
  const swapKey = `${m.id}:${curNow}:${m.game === 'x01' ? m.legs.length : 0}`;
  const swap = ui.swapKey !== undefined && ui.swapKey !== swapKey;
  ui.swapKey = swapKey;
  if (m.game === 'x01') {
    const l = X.leg(m); cur = X.curSide(m); thrower = X.curThrower(m);
    const ps = X.pendingSum(m), sets = X.isSets(m);
    // Handy: nur das Wichtigste (der Teil in <em> fällt dort weg)
    title = `${m.opts.start}<em> · ${X.dblIn(m) ? 'Double In · ' : ''}${m.opts.out === 'double' ? 'Double Out' : 'Single Out'}</em>`;
    sub = sets ? `Set ${l.set} · Leg ${m.legs.filter((x) => x.set === l.set).length}<em> · First to ${m.opts.target} Sets</em>` : `Leg ${m.legs.length}<em> · First to ${m.opts.target} Legs</em>`;
    // Checkout-Weg nur für menschliche Spieler – beim Bot niemals seinen Weg anzeigen;
    // während der Bot wirft, bleibt der eigene Checkout-Weg ruhig auf der eigenen Karte stehen (kein Springen)
    const botNow = isBot(thrower);
    const coSide = botNow ? nextHumanSide(m, cur) : cur;
    const coRem = coSide === null ? 0 : X.rem(m, l, coSide) - (coSide === cur ? ps : 0);
    const coLeft = coSide === cur ? 3 - m.pending.length : 3;
    const coIn = coSide !== null && X.isIn(m, l, coSide);
    let co = '';
    if (coSide !== null) {
      if (!coIn) co = '<span class="co-c now d">Double In</span>';
      else if (coRem <= X.DART_INPUT_MAX && m.opts.out === 'double' && S.prefs.hints) {
        const r = route(coRem, coLeft);
        if (r) co = r.map((d, i) => `<span class="co-c ${i === 0 ? 'now' : `nxt n${i}`} ${chipCls(d)}">${label(d)}</span>`).join('<i class="co-sep" aria-hidden="true"></i>');
        else { const su = setupFor(coRem, coLeft); if (su) co = `<span class="co-c now">${label(su.dart)}</span><i class="co-sep" aria-hidden="true"></i><span class="co-c nxt">${su.leave}</span>`; }
      }
    }
    const items = m.sides.map((side, s) => {
      const st = X.matchStats(m, { s });
      const mine = l.turns.filter((t) => t.s === s), last = mine[mine.length - 1];
      const next = throwerOf(m, s, X.sideTurnCount(m, s));
      return {
        name: nameOf(next), bot: isBot(next), team: isTeam(side) ? teamLine(side, next) : '', starter: s === l.starter, extra: botBox(m, s, next),
        big: X.rem(m, l, s) - (s === cur ? ps : 0), co: s === coSide ? co : '',
        right: sets ? (m.opts.target <= 7 ? setPips(m, s, m.opts.target, l.set) : `<span class="setlbl">S${X.setsWon(m, s)} · L${X.legsInSet(m, s, l.set)}</span>`) : pips(m, s, m.opts.target),
        rowInfo: sets ? `S <b>${X.setsWon(m, s)}</b> L <b>${X.legsInSet(m, s, l.set)}</b>` : `Legs <b>${X.legsWon(m, s)}</b>`,
        stats: [['Ø', fmt(st.avg)], ['Letzte', last ? (last.bust ? 'Bust' : last.score) : '–'], ...(m.opts.out === 'double' ? [['Doppel', pctTxt(st.dRate)]] : [])],
      };
    });
    board = scoreboard(items, cur, swap && !isBot(thrower));
    hint = showWho(m) ? `<div class="ticker"><span class="tk-w">${esc(whoText(m, cur, thrower))}</span></div>` : '';
    if (isBot(thrower)) {
      // Bot wirft: die eigene Eingabe bleibt stehen (gesperrt). Im Checkout-Bereich wirft er sichtbar auf genau diese Scheibe.
      const hs = nextHumanSide(m, cur), hp = hs === null ? null : throwerOf(m, hs, X.sideTurnCount(m, hs));
      const hMode = hs === null ? 'sum' : (X.rem(m, l, hs) <= X.DART_INPUT_MAX || !X.isIn(m, l, hs) ? 'darts' : 'sum');
      isBoard = hMode === 'darts' && S.prefs.dartInput === 'board';
      pad = isBoard ? botBoardPad(m, thrower, cur) : hMode === 'darts' ? dartPad(m, hp, true) : sumPad(m, hp, true);
    } else {
      const mode = X.inputMode(m);
      isBoard = mode === 'darts' && S.prefs.dartInput === 'board';
      pad = mode === 'darts' ? (isBoard ? boardPad(m) : dartPad(m, thrower)) : sumPad(m, thrower);
    }
  } else if (C.isCk(m)) {
    cur = C.curSide(m); thrower = C.curThrower(m);
    const st = C.state(m), pts = m.opts.mode !== 'close', NT = C.targetsOf(m).length;
    title = `${GAMES[m.game].title} · ${C.cut(m) ? 'wenigste Punkte' : pts ? 'Mit Punkten' : 'Nur Schließen'}`;
    sub = `Runde ${C.round(m) + 1} von ${C.rounds(m)}`;
    const items = m.sides.map((side, s) => {
      const turns = m.turns.filter((t) => t.s === s), last = turns[turns.length - 1];
      const next = throwerOf(m, s, turns.length);
      const closed = C.targetsOf(m).filter((t) => st.marks[s][t] >= 3).length;
      const mpr = ckMpr(m, s);
      return {
        name: nameOf(next), team: isTeam(side) ? teamLine(side, next) : '', starter: s === m.first,
        right: `<span class="ck-cl-badge" title="Geschlossene Felder">${s === cur ? '<i class="ck-act-dot"></i>' : ''}<b>${closed}/${NT}</b></span>`,
        rowInfo: `Zu <b>${closed}/${NT}</b> · MPR <b>${fmt(mpr, 2)}</b>`, extra: botBox(m, s, next),
        big: pts ? st.pts[s] : `${closed}<small style="font-size:.4em;color:var(--muted)">/${NT}</small>`,
        stats: [['Avg. MPR', fmt(mpr, 2)]],
      };
    });
    board = scoreboard(items, cur, swap && !isBot(thrower));
    hint = showWho(m) ? `<div class="ticker"><span class="tk-w">${esc(whoText(m, cur, thrower))}</span></div>` : '';
    pad = ckBoard(m, st, cur, isBot(thrower)) + ckPcPad(m, st, cur, thrower, isBot(thrower)); // Mobil: klassische Tafel, PC/iPad: Eingabe-Spalte
  } else if (m.game === 'killer') {
    cur = K.curSide(m); thrower = K.curThrower(m);
    const st = K.state(m);
    title = 'Killer'; sub = `${K.LIVES} Leben · erst das eigene Doppel`;
    const items = m.sides.map((side, s) => {
      const turns = m.turns.filter((t) => t.s === s), next = throwerOf(m, s, turns.length);
      return { name: nameOf(next), team: isTeam(side) ? teamLine(side, next) : '', starter: s === m.first, right: '', rowInfo: `D${st.kn[s]}`, extra: botBox(m, s, next),
        big: st.lives[s] > 0 ? '♥'.repeat(st.lives[s]) : '✕', stats: [['Zahl', `D${st.kn[s]}`], ['Killer', st.killer[s] ? '✓' : '–'], ['Leben', st.lives[s]]] };
    });
    board = scoreboard(items, cur, swap && !isBot(thrower));
    hint = `<div class="ticker"><span class="tk-l">${st.killer[cur] ? 'Killer – nimm Leben' : 'Ziel'}</span><span class="tk-target"><b>${st.killer[cur] ? 'Gegner-Doppel' : `D${st.kn[cur]}`}</b></span></div>`;
    pad = killPad(m, st, cur, isBot(thrower));
  } else if (m.game === 'tictactoe') {
    cur = TT.curSide(m); thrower = TT.curThrower(m);
    const st = TT.state(m);
    title = 'Tic Tac Toe'; sub = 'Drei in einer Reihe';
    const items = m.sides.map((side, s) => {
      const turns = m.turns.filter((t) => t.s === s), next = throwerOf(m, s, turns.length);
      const n = st.own.filter((x) => x === s).length;
      return { name: nameOf(next), team: isTeam(side) ? teamLine(side, next) : '', starter: s === m.first, right: '', rowInfo: `${n} Felder`, extra: botBox(m, s, next),
        big: s === 0 ? '✕' : '◯', stats: [['Felder', n], ['Aufnahmen', turns.length], ['Frei', st.own.filter((x) => x === null).length]] };
    });
    board = scoreboard(items, cur, swap && !isBot(thrower));
    hint = '';
    pad = tttPad(m, st, cur, isBot(thrower));
  } else if (m.game === 'scram') {
    cur = SC.curSide(m); thrower = SC.curThrower(m);
    const st = SC.state(m);
    title = 'Scram'; sub = `Hälfte ${st.half + 1} von 2 · Runde ${st.round + 1} von ${SC.roundsPerHalf(m)}`;
    const items = m.sides.map((side, s) => {
      const turns = m.turns.filter((t) => t.s === s), next = throwerOf(m, s, turns.length);
      return { name: nameOf(next), team: isTeam(side) ? teamLine(side, next) : '', starter: s === m.first, right: '', rowInfo: s === st.stopper ? 'Stopper' : 'Scorer', extra: botBox(m, s, next),
        big: st.pts[s], stats: [['Rolle', s === st.stopper ? 'Stopper' : 'Scorer'], ['Zu', `${st.closed.size}/21`], ['Hälfte', st.half + 1]] };
    });
    board = scoreboard(items, cur, swap && !isBot(thrower));
    hint = `<div class="ticker scram-strip">${SC.NUMS.map((n) => `<span class="sc-n ${st.closed.has(n) ? 'zu' : ''}">${n === 25 ? 'B' : n}</span>`).join('')}</div>`;
    pad = dartPad(m, thrower, isBot(thrower));
  } else if (m.game === 'shutbox') {
    cur = SB.curSide(m); thrower = SB.curThrower(m);
    const st = SB.state(m), R = SB.roundsOf(m);
    title = 'Klappe zu';
    const items = m.sides.map((side, s) => {
      const turns = m.turns.filter((t) => t.s === s), next = throwerOf(m, s, turns.length);
      return { name: nameOf(next), team: isTeam(side) ? teamLine(side, next) : '', starter: s === m.first, right: '', rowInfo: `Offen <b>${st.open[s].size}</b>`, extra: botBox(m, s, next),
        big: st.sum[s], stats: [['Offen', [...st.open[s]].join(' ') || '–'], ['Zu', 9 - st.open[s].size], ['Runde', `${Math.min(R, turns.length + 1)}/${R}`]] };
    });
    board = scoreboard(items, cur, swap && !isBot(thrower));
    hint = showWho(m) ? `<div class="ticker"><span class="tk-w">${esc(whoText(m, cur, thrower))}</span></div>` : '';
    pad = shutPad(m, st, cur, isBot(thrower));
  } else if (m.game === 'football') {
    cur = F.curSide(m); thrower = F.curThrower(m);
    const st = F.state(m);
    title = 'Fußball';
    sub = `Tore bis ${F.target(m)}`;
    const items = m.sides.map((side, s) => {
      const turns = m.turns.filter((t) => t.s === s);
      return {
        name: nameOf(side[0]), team: '', starter: s === m.first, right: '', extra: botBox(m, s, side[0]),
        rowInfo: `Tor <b>D${F.goalOf(m, s)}</b>${st.ball === s ? ' · <b class="fb-has">Ball</b>' : ''}`,
        big: `${st.goals[s]}${st.ball === s ? '<i class="fb-ball" aria-label="hat den Ball"></i>' : ''}`,
        stats: [['Tor', `D${F.goalOf(m, s)}`], ['Ball', st.ball === s ? 'Ja' : '–'], ['Aufnahmen', turns.length]],
      };
    });
    board = scoreboard(items, cur, swap && !isBot(thrower));
    const tgt = st.ball === cur ? `D${F.targetOf(m, cur)}` : 'Bull';
    hint = `<div class="ticker"><span class="tk-l">${st.ball === cur ? 'Aufs Tor' : st.ball === null ? 'Ball frei' : 'Ball holen'}</span><span class="tk-target"><b>${tgt}</b></span>${showWho(m) ? `<span class="tk-w">·</span><span class="tk-w">${esc(whoText(m, cur, thrower))}</span>` : ''}</div>`;
    pad = fbPad(m, st, cur, isBot(thrower));
  } else {
    cur = G.curSide(m); thrower = G.curThrower(m);
    const round = G.round(m);
    title = GAMES[m.game].title;
    sub = !Number.isFinite(G.rounds(m)) ? `Runde ${round + 1}` : `Runde ${round + 1} von ${G.rounds(m)}`;
    const items = m.sides.map((side, s) => {
      const turns = m.turns.filter((t) => t.s === s), last = turns[turns.length - 1];
      const done = m.game === 'atc' && G.atcPos(m, s) >= G.atcTotal(m);
      const next = throwerOf(m, s, turns.length);
      return {
        name: nameOf(next), team: isTeam(side) ? teamLine(side, next) : '', starter: s === m.first, right: '', rowInfo: '', extra: botBox(m, s, next),
        ...partyCard(m, s, turns, last, done),
      };
    });
    board = scoreboard(items, cur, swap && !isBot(thrower));
    let tgt = '', tl = 'Ziel';
    if (m.game === 'shanghai') tgt = String(round + 1);
    else if (m.game === 'bermuda') tgt = G.halfLabel(G.BERMUDA[round]);
    else if (m.game === 'hare') { const st = G.hareState(m); tl = cur === st.h ? 'Hase' : 'Jäger'; tgt = String(G.courseAt(st.pos[cur] + 1)); }
    else if (m.game === 'ecricket') { const st = G.ecState(m); tl = st.next === 'bowl' ? 'Werfer' : 'Schläger'; tgt = st.next === 'bowl' ? 'Bull' : 'über 40'; }
    else if (m.game === 'fives') { tl = 'Noch'; tgt = `${G.fivesTarget(m) - G.fivesScore(m, cur)} Pkt`; }
    else if (m.game === 'ko') { tl = 'K.-o.'; tgt = `Runde ${G.koState(m).roundNo + 1}`; }
    else if (m.game === 'beat') { const b = G.beatState(m).bar; tl = 'Latte'; tgt = b === null ? 'frei' : String(b); }
    else if (m.game === 'dragon') tgt = G.dragonLabel(G.dragonPos(m, cur));
    else if (m.game === 'century') { tl = 'Bis 100'; tgt = String(G.CENTURY - G.centuryState(m, cur).cur); }
    else if (m.game === 'horse') { tl = 'Pferd'; tgt = String(G.horseNum(m, cur)); }
    else if (m.game === 'halveit') tgt = G.halfLabel(G.HALF[round]);
    else if (m.game === 'atc') tgt = G.atcLabel(G.atcPos(m, cur));
    else if (m.game === 'bobs27') { const t = G.BOB_TARGETS[round]; tgt = t === 25 ? 'Bull' : `D${t}`; }
    else if (m.game === 'baseball') tgt = `${round + 1}`;
    else if (m.game === 'golf') tgt = `Loch ${round + 1}`;
    else if (m.game === 'gotcha') tgt = `${G.GOTCHA - G.gotchaScores(m)[cur]}`;
    else if (m.game === 'c121') tgt = `${G.c121State(m, cur).target}`;
    else if (m.game === 'ninelives') tgt = String(G.nlState(m, cur).pos + 1);
    const who = showWho(m) ? `<span class="tk-w">${esc(whoText(m, cur, thrower))}</span>` : '';
    hint = tgt || who ? `<div class="ticker">${tgt ? `<span class="tk-l">${tl}</span><span class="tk-target"><b>${tgt}</b></span>${who ? '<span class="tk-w">·</span>' : ''}` : ''}${who}</div>` : '';
    const bt = isBot(thrower), hs = bt ? nextHumanSide(m, cur) : cur, hp = hs === null ? thrower : throwerOf(m, hs, m.turns.filter((t) => t.s === hs).length);
    const ps = hs ?? cur;
    pad = m.game === 'atc' ? hitsPad(m, hp, ps, bt)
      : m.game === 'bobs27' ? choicePad(hp, bt, 'Treffer aufs Doppel?', [0, 1, 2, 3].map((v) => [v, String(v)]))
      : m.game === 'ninelives' ? choicePad(hp, bt, 'Treffer der Reihe nach? (0 = ein Leben weg)', [0, 1, 2, 3].map((v) => [v, String(v), v > Math.min(3, 20 - G.nlState(m, ps).pos)]))
      : m.game === 'golf' ? choicePad(hp, bt, 'Schläge (letzter Dart zählt)', [[1, '1 · Doppel'], [2, '2 · Triple'], [3, '3 · Innen'], [4, '4 · Außen'], [5, '5 · Daneben']])
      : m.game === 'c121' ? choicePad(hp, bt, 'Geschafft? Darts gebraucht', [[0, 'Nein'], ...[2, 3, 4, 5, 6, 7, 8, 9].map((v) => [v, String(v)])])
      : m.game === 'hare' ? ((st) => choicePad(hp, bt, 'Treffer der Reihe nach?', [0, 1, 2, 3].map((v) => [v, String(v), v > Math.min(3, ps === st.h ? 20 - st.pos[ps] : st.gap)])))(G.hareState(m))
      : m.game === 'dragon' ? choicePad(hp, bt, 'Ziele geschafft?', [0, 1, 2, 3].map((v) => [v, String(v), v > Math.min(3, G.DRAGON.length - G.dragonPos(m, ps))]))
      : m.game === 'horse' ? choicePad(hp, bt, `Schritte auf die ${G.horseNum(m, ps)} (Single 1 · Double 2 · Triple 3)`, Array.from({ length: 10 }, (_, v) => [v, String(v)]))
      : m.game === 'ecricket' && (G.ecState(m).next === 'bowl') !== bt ? choicePad(hp, bt, 'Wickets? (25 = 1 · Bull = 2)', Array.from({ length: 7 }, (_, v) => [v, String(v)]))
      : sumPad(m, hp, bt);
  }
  // Kamera (X01): statt Tastatur die Kamera-Scheibe mit den Treffern; Tastatur nur auf Wunsch (Notfall)
  ui.camPadOn = false;
  if (m.game === 'x01' && ui.camLive && !ui.camManual && !isBot(thrower) && !(m.online && thrower !== S.mainId)) { pad = camPad(m, thrower); isBoard = true; ui.camPadOn = true; }
  // Online: ist der Freund dran, wartet dieses Gerät – statt Eingabe ein Hinweis
  if (m.online && thrower !== S.mainId) {
    // Solange der Freund noch nichts eingegeben hat, kann ich meine letzte Aufnahme zurücknehmen
    const mineLast = !m.pending?.length && lastTurnPid(m) === S.mainId;
    pad = `<div class="onl-turn"><span class="ot-dot"></span><b>${esc(nameOf(thrower))} wirft</b><small>auf seinem Gerät – du siehst jeden Dart hier</small>
      ${mineLast ? `<button class="btn line ot-undo" data-act="undo">${icon('undo', 2.4, 18)} Meine letzte Aufnahme zurücknehmen</button>` : ''}</div>`;
  }
  const botTurn = isBot(thrower);
  const ckTable = C.isCk(m) ? ckPcTable(m, C.state(m), cur) : '';
  return `<div class="game ${isBoard ? 'boardmode' : ''} ${C.isCk(m) ? 'cricket' : ''} ${botTurn ? 'botturn' : ''}" style="${pcVars(cur)}">
    <div class="turnbar ${swap ? 'swap' : ''}"></div>
    ${m.game === 'x01' && voiceOn() ? `<div class="mic-heard ${voiceState() === 'paused' ? 'paused' : ''}">${voiceState() === 'paused' ? 'Pausiert – Mikrofon antippen' : esc(ui.micHeard || 'Ich höre zu …')}</div>` : ''}
    <header class="gbar">
      <button class="sq" data-act="home" aria-label="Übersicht">${icon('chevL', 2.6)}</button>
      <div class="gtitle one gtap">${m.game === 'x01' ? '' : `<b>${title}</b>`}</div>
      <div class="gbar-r">${m.game === 'x01' ? micBtn() : ''}<button class="sq gear-sq" data-act="gear" aria-label="Einstellungen">${icon('gear', 1.8)}</button></div>
    </header>
    <div class="gmain"><div class="gleft">${board}${ui.camPadOn ? `<div class="cam-under">${camThumb()}</div>` : ''}${hint}</div><div class="pad ${isBoard ? 'board' : ''}">${ui.camPadOn ? '' : camBar(m, thrower)}${pad}</div>${ckTable}</div>
  </div>`;
}

/** Mikrofon oben im Spielkopf: aus = schlichtes Symbol (am Handy immer da), an = leuchtet rot mit Schallwellen,
    spricht man gerade = Wellen schneller, pausiert (Safari will einen Tipp) = blinkt langsam. */
function micBtn() {
  if (!voiceSupported()) return '';
  const on = voiceOn(), st = voiceState();
  const cls = !on ? '' : st === 'paused' ? 'on paused' : st === 'speech' ? 'on live speech' : 'on live';
  const lbl = !on ? 'Mikrofon an – Punkte ansagen' : st === 'paused' ? 'Weiter zuhören' : 'Mikrofon aus';
  return `<button class="sq mic-sq ${cls}" data-act="mic" aria-label="${lbl}" title="${lbl}"><i class="mic-wave" aria-hidden="true"></i><i class="mic-wave w2" aria-hidden="true"></i>${icon('mic', 2, 22)}</button>`;
}

function sumPad(m, thrower, locked = false) {
  let quick = [];
  if (locked || ((m.game === 'x01' || m.game === 'highscore') && !quickOn(S.prefs))) quick = [];
  else if (m.game === 'x01' || m.game === 'highscore') quick = quickScores(S.matches, thrower, m).slice(0, 6);
  else if (m.game === 'shanghai') { const t = G.round(m) + 1; quick = [1, 2, 3, 4, 5, 6].map((k) => k * t); }
  else if (m.game === 'halveit' || m.game === 'bermuda') {
    const t = G.halfTargets(m)[G.round(m)];
    quick = typeof t === 'number' ? [1, 2, 3, 4, 5, 6].map((k) => k * t) : t === 'B' ? [25, 50, 75, 100] : t === 'SB' ? [25, 50, 75] : t === 'DB' ? [50, 100, 150] : [];
  }
  const dis = locked ? ' disabled' : '';
  const k = (v) => `<button class="key" data-act="key" data-v="${v}"${dis}>${v}</button>`;
  const okLabel = (m.game === 'halveit' || m.game === 'bermuda') && !ui.entry ? 'Verfehlt' : 'OK';
  const entry = locked ? '' : ui.entry;
  const micIn = m.game === 'x01' && voiceOn() ? `<span class="mic-in ${voiceState() === 'paused' ? 'paused' : ''}">${voiceState() === 'paused' ? 'Pausiert – Mikrofon antippen' : esc(ui.micHeard || 'Ich höre zu …')}</span>` : '';
  return `<div class="entry cloth ${locked ? 'locked' : ''}">${micIn}<span class="who">${esc(nameOf(thrower))}</span><span class="val rn ${entry ? '' : 'is-empty'} ${ui.quickFlash ? 'flash' : ''}" data-n="${entry || '0'}">${entry || '0'}</span></div>
    ${quick.length ? `<div class="quick" style="grid-template-columns:repeat(${quick.length},1fr)">${quick.map((v) => `<button data-act="quick" data-v="${v}">${v}</button>`).join('')}</div>` : ''}
    <div class="keys ${locked ? 'locked' : ''}">${k(1)}${k(2)}${k(3)}${k(4)}${k(5)}${k(6)}${k(7)}${k(8)}${k(9)}
      <button class="key back" data-act="back" aria-label="${entry ? 'Löschen' : 'Rückgängig'}">${entry ? '⌫' : icon('undo', 2.4, 26)}</button>
      ${k(0)}<button class="key ok" data-act="ok"${dis}>${okLabel}</button></div>`;
}

function slots(m) {
  const p = m.pending;
  return `<div class="slots">${[0, 1, 2].map((i) => `<div class="slot ${p[i] ? 'filled' : ''}">${p[i] ? label(p[i]) : '–'}</div>`).join('')}<div class="slot sum">${m.game === 'cricket' ? `+${C.state(m).pendingPts}` : m.game === 'scram' ? '' : X.pendingSum(m)}</div></div>`;
}
const restEntry = (m, thrower) => (m.game === 'scram'
  ? `<div class="entry"><span class="who">${esc(nameOf(thrower))}</span><span class="val">${SC.curSide(m) === SC.state(m).stopper ? 'Stopper' : 'Scorer'}</span></div>`
  : m.game === 'cricket'
  ? `<div class="entry"><span class="who">${esc(nameOf(thrower))}</span><span class="val">${m.pending.length}<small>/ 3 Darts</small></span></div>`
  : `<div class="entry"><span class="who">${esc(nameOf(thrower))}</span><span class="val">${X.curRem(m) - X.pendingSum(m)}<small>Rest</small></span></div>`);

function dartPad(m, thrower, locked = false) {
  let nums = '';
  const dis = locked ? ' disabled' : '';
  for (let i = 1; i <= 20; i++) nums += `<button class="dk" data-act="dart" data-v="${i}"${dis}>${i}</button>`;
  return `${locked ? '' : restEntry(m, thrower)}${slots(m)}
    ${seg('mult', 'v', [[1, 'Single', 'm1'], [2, 'Double', 'm2'], [3, 'Triple', 'm3']], ui.mult, 'mults')}
    <div class="dgrid ${locked ? 'locked' : ''}">${nums}
      <button class="dk bull" data-act="bull" data-v="1"${dis}>25</button>
      <button class="dk b50" data-act="bull" data-v="2"${dis}>Bull</button>
      <button class="dk miss" data-act="dart" data-v="0"${dis}>Miss</button>
      <button class="dk back" data-act="back" aria-label="Rückgängig">${icon('undo', 2.4, 24)}</button>
    </div>`;
}

/** Eingabe per Scheibe: clean ohne doppelte Restzeile/gestrichelte Kästen – Scheibe so groß wie möglich, Miss & Zurück kompakt daneben */
function boardPad(m) {
  const hits = m.pending.map((d, i) => {
    const p = ui.aimPos?.[i];
    return p ? { ...d, x: p.x, y: p.y, z: fieldAt(p.x, p.y).z } : { ...d, z: 'o' };
  });
  return `<div class="board-stage">
      <div class="aimbox" id="dartBoard">${aimBoard(hits)}</div>
      <button class="dk miss board-act board-miss" data-act="dart" data-v="0">Miss</button>
      <button class="dk board-act board-undo" data-act="back" aria-label="Rückgängig">${icon('undo', 2.4, 20)}</button>
    </div>
    ${m.game === 'x01' ? '<p class="kbd-hint">Tastatur: T20 · D16 · S5 · B = Bull · 0 = daneben</p>' : ''}`;
}

/** Auswahl-Eingabe für Partyspiele: ein Knopf je möglichem Wert (opts: [Wert, Beschriftung, gesperrt?]) */
function choicePad(thrower, locked, title, opts) {
  return `<div class="entry"><span class="who">${esc(nameOf(thrower))}</span><span class="who" style="color:var(--gold)">${title}</span></div>
    <div class="keys choice ${locked ? 'locked' : ''}" style="grid-template-columns:repeat(${Math.min(opts.length, 5)},1fr)">
      ${opts.map(([v, l, off]) => `<button class="key" data-act="hits" data-v="${v}" ${off || locked ? 'disabled' : ''}>${l}</button>`).join('')}
      <button class="key back" data-act="back" style="grid-column:1 / -1">${icon('undo', 2.4, 26)}</button>
    </div>`;
}
/** Karte je Seite in den Partyspielen: große Zahl + drei kleine Werte */
function partyCard(m, s, turns, last, done) {
  const place = (val) => 1 + m.sides.filter((_, o) => val(o) > val(s)).length;
  if (m.game === 'atc') return { big: `${G.atcPos(m, s)}<small style="font-size:.4em;color:var(--muted)">/${G.atcTotal(m)}</small>`,
    stats: [['Ziel', done ? '✓' : G.atcLabel(G.atcPos(m, s))], ['Letzte', last ? last.v : '–'], ['Runden', turns.length]] };
  if (m.game === 'gotcha') { const sc = G.gotchaScores(m); return { big: sc[s], stats: [['Rest', G.GOTCHA - sc[s]], ['Letzte', last ? last.v : '–'], ['Platz', place((o) => sc[o])]] }; }
  if (m.game === 'c121') { const st = G.c121State(m, s); return { big: st.target, stats: [['Bestes', st.best || '–'], ['Versuche', turns.length], ['Letzte', last ? (last.v ? `${last.v} D` : '✕') : '–']] }; }
  const sm = (x) => `<small style="font-size:.4em;color:var(--muted)">/${x}</small>`;
  if (m.game === 'hare') { const st = G.hareState(m), hare = s === st.h;
    return { big: String(G.courseAt(st.pos[s])), stats: [['Rolle', hare ? 'Hase' : 'Jäger'], ['Nächstes', String(G.courseAt(st.pos[s] + 1))], [hare ? 'Bis heim' : 'Abstand', hare ? 20 - st.pos[s] : st.gap]] }; }
  if (m.game === 'ecricket') { const st = G.ecState(m);
    return { big: st.runs[s], stats: [['Rolle', s === st.batter ? 'Schläger' : 'Werfer'], ['Wickets', `${st.wk}/${st.W}`], ['Innings', st.inn + 1]] }; }
  if (m.game === 'fives') { const p = G.fivesScore(m, s); return { big: `${p}${sm(G.fivesTarget(m))}`, stats: [['Noch', G.fivesTarget(m) - p], ['Letzte', last ? (G.fivesPts(last.v) ? `+${G.fivesPts(last.v)}` : '0') : '–'], ['Aufnahmen', turns.length]] }; }
  if (m.game === 'ko') { const st = G.koState(m), out = !st.alive.has(s), mine = st.cur.find((t) => t.s === s);
    return { big: out ? '✕' : mine ? mine.v : '–', stats: [['Status', out ? 'raus' : 'dabei'], ['Runde', out ? st.outAt[s] + 1 : st.roundNo + 1], ['Letzte', last ? last.v : '–']] }; }
  if (m.game === 'beat') { const l = G.beatState(m).lives[s];
    return { big: l > 0 ? '♥'.repeat(l) : '✕', stats: [['Leben', l], ['Letzte', last ? last.v : '–'], ['Aufnahmen', turns.length]] }; }
  if (m.game === 'dragon') { const p = G.dragonPos(m, s);
    return { big: `${p}${sm(G.DRAGON.length)}`, stats: [['Ziel', p >= G.DRAGON.length ? '✓' : G.dragonLabel(p)], ['Letzte', last ? last.v : '–'], ['Runden', turns.length]] }; }
  if (m.game === 'century') { const st = G.centuryState(m, s), D = m.opts.rounds || 3;
    return { big: st.cur, stats: [['Gesamt', st.total], ['Durchgang', `${Math.min(st.leg + 1, D)}/${D}`], ['Letzte', last ? last.v : '–']] }; }
  if (m.game === 'horse') { const p = G.horsePos(m, s);
    return { big: `${p}${sm(G.horseGoal(m))}`, stats: [['Pferd', G.horseNum(m, s)], ['Letzte', last ? last.v : '–'], ['Platz', place((o) => G.horsePos(m, o))]] }; }
  if (m.game === 'ninelives') { const st = G.nlState(m, s); return { big: `${st.pos}<small style="font-size:.4em;color:var(--muted)">/20</small>`,
    stats: [['Leben', st.lives > 0 ? '♥'.repeat(st.lives) : '✕'], ['Ziel', st.pos >= 20 ? '✓' : st.pos + 1], ['Letzte', last ? last.v : '–']] }; }
  const val = (o) => (G.lowWins(m) ? -G.score(m, o) : G.score(m, o));
  return { big: G.score(m, s), stats: [['Letzte', last ? last.v : '–'], [m.game === 'golf' ? 'Löcher' : 'Runden', turns.length], ['Platz', place(val)]] };
}

function hitsPad(m, thrower, cur, locked = false) {
  const left = Math.min(3, G.atcTotal(m) - G.atcPos(m, cur));
  return `<div class="entry"><span class="who">${esc(nameOf(thrower))}</span><span class="who" style="color:var(--gold)">Treffer?</span></div>
    <div class="keys four ${locked ? 'locked' : ''}">
      ${[0, 1, 2, 3].map((h) => `<button class="key" data-act="hits" data-v="${h}" ${h > left || locked ? 'disabled' : ''}>${h}</button>`).join('')}
      <button class="key wide back" data-act="back">${icon('undo', 2.4, 26)}</button>
    </div>`;
}

/** Nächste Seite mit einem Menschen am Wurf (für die gesperrte Eingabe, während ein Bot wirft) */
function nextHumanSide(m, cur) {
  const n = m.sides.length, cnt = (s) => (m.game === 'x01' ? X.sideTurnCount(m, s) : m.turns.filter((t) => t.s === s).length);
  for (let k = 1; k <= n; k++) { const s = (cur + k) % n; if (!isBot(throwerOf(m, s, cnt(s)))) return s; }
  return null;
}

/** Bot wirft, während man selbst im Checkout-Bereich ist: genau die eigene Scheibe, darauf seine Darts –
    Feld blendet weich ein, heller Punkt an der Wurfstelle, daneben = kleine Welle außerhalb des Spielfelds. */
/** Bot wirft im Dartboard-Modus: exakt dieselbe große Scheibe (kein Springen, kein Rest-Balken, keine 3 Kästen) – nur die Trefferpunkte */
function botBoardPad(m, thrower, s) {
  const marks = ui.botMarks?.[s] || [];
  const hits = marks.map((d) => { const [x, y] = mmToAim(d.x, d.y); return { ...fieldAt(x, y), x, y }; });
  return `<div class="board-stage">
      <div class="aimbox botaim">${aimBoard([], { bot: hits })}</div>
      <button class="dk miss board-act board-miss" disabled>Miss</button>
      <button class="dk board-act board-undo" data-act="back" aria-label="Rückgängig">${icon('undo', 2.4, 20)}</button>
    </div>`;
}

/* ---------- Cricket: Tafel = Eingabe ----------
   Mitte: die Zahlen als Knöpfe (Single · Double · Triple, Punkte darunter), links/rechts die Treffer der Spieler:
   1 = Schrägstrich, 2 = X, 3 = X im Kreis. Haben alle ein Feld zu, wird die ganze Zeile durchgestrichen. */
/* Treffer-Zeichen von Hand: Pinselstriche mit spitzen Enden (nicht ganz gerade), beim dritten Treffer ein goldener,
   doppelter Ring wie mit der Feder gezogen (Anfang und Ende überlappen leicht), das Kreuz sitzt kleiner darin. */
const CK_S1 = 'M5.4 19.1 C8.6 15.6 12.9 10.3 18.3 5.1 C18.9 4.7 19.4 5.2 19 5.8 C14.4 11.1 10.3 16.1 6.7 19.8 C6.1 20.3 5.1 19.7 5.4 19.1Z';
const CK_S2 = 'M5.9 5.3 C6.3 4.8 7 4.9 7.4 5.4 C10.9 9.4 14.8 13.9 18.9 18.4 C19.3 19 18.6 19.6 18 19.2 C13.7 15.3 9.6 10.6 5.9 5.3Z';
const CK_RING = 'M12.6 2.5 C18 2.6 21.7 6.9 21.4 12.3 C21.1 17.7 16.9 21.6 11.6 21.4 C6.2 21.2 2.5 17 2.7 11.6 C2.9 6.8 6.4 3.1 11 2.7 C12.4 2.6 13.9 2.9 15.2 3.5';
const ckMark = (k) => {
  if (k <= 0) return '<i class="ckm"></i>';
  const cross = `<path d="${CK_S1}"/>${k >= 2 ? `<path d="${CK_S2}"/>` : ''}`;
  return `<svg class="ckm k${Math.min(k, 3)}" viewBox="0 0 24 24" aria-hidden="true">${k >= 3
    ? `<path class="ring" d="${CK_RING}"/><path class="ring2" d="M12 4.3 C16.6 4.2 19.8 7.7 19.6 12.2 C19.4 16.7 15.9 19.8 11.7 19.6 C7.3 19.4 4.4 16 4.5 11.7 C4.6 7.6 7.6 4.5 11.4 4.3"/><g class="x" transform="translate(12 12) scale(.6) translate(-12 -12)">${cross}</g>`
    : `<g class="x">${cross}</g>`}</svg>`;
};
/** Zahl mit 1–3 Punkten darunter: 1 Punkt = Single, 2 = Double, 3 = Triple (Bull: 1 = 25, 2 = Bull) */
const dotted = (txt, k) => `<span class="ckring"><b>${txt}</b><span class="ckdots" aria-hidden="true">${'<i></i>'.repeat(k)}</span></span>`;
/** Fußball-Eingabe: nur was zählt – Single Bull, Bullseye, das gegnerische Doppel (Tor) und daneben/anderes. */
function fbPad(m, st, cur, locked = false) {
  const has = st.ball === cur, goal = F.targetOf(m, cur), p = m.pending;
  const slotsHtml = [0, 1, 2].map((i) => `<span class="ckd ${p[i] ? 'on' : ''}">${p[i] ? (p[i].n === 0 ? '–' : label(p[i])) : ''}</span>`).join('');
  const b = (n, mult, txt, sm, hot) => `<button class="fb-btn ${hot && !locked ? 'hot' : ''}" data-act="fbHit" data-n="${n}" data-m="${mult}" ${locked ? 'disabled' : ''}><b>${txt}</b><small>${sm}</small></button>`;
  return `<div class="fbp ${locked ? 'locked' : ''}">
    <div class="ckb-bar">${slotsHtml}<button class="ckb-btn" data-act="back" aria-label="Rückgängig">${icon('undo', 2.4, 20)}</button></div>
    <div class="fbp-grid">
      ${b(25, 1, '25', 'Single Bull · Ball', !has)}${b(25, 2, 'Bull', 'Bullseye · Ball', !has)}
      ${b(goal, 2, `D${goal}`, has ? 'Tor!' : 'zählt nur mit Ball', has)}${b(0, 1, 'Daneben', 'oder anderes Feld', false)}
    </div>
  </div>`;
}

const pendSlots = (m) => [0, 1, 2].map((i) => `<span class="ckd ${m.pending[i] ? 'on' : ''}">${m.pending[i] ? (m.pending[i].n === 0 ? '–' : label(m.pending[i])) : ''}</span>`).join('');
/** Killer: ein Knopf je Doppel (eigenes oben), dazu Daneben */
function killPad(m, st, cur, locked) {
  const order = [cur, ...m.sides.map((_, s) => s).filter((s) => s !== cur)];
  const b = (s) => { const own = s === cur, dead = st.lives[s] <= 0;
    return `<button class="fb-btn ${own && !st.killer[cur] ? 'hot' : ''}" data-act="dHit" data-n="${st.kn[s]}" data-m="2" ${locked || (dead && !own) ? 'disabled' : ''}>
      <b>D${st.kn[s]}</b><small>${own ? (st.killer[cur] ? 'deins' : 'deins · wird Killer') : `${esc(sideName(m, s))} · ${'♥'.repeat(Math.max(0, st.lives[s]))}`}</small></button>`; };
  return `<div class="fbp ${locked ? 'locked' : ''}"><div class="ckb-bar">${pendSlots(m)}<button class="ckb-btn" data-act="back" aria-label="Rückgängig">${icon('undo', 2.4, 20)}</button></div>
    <div class="fbp-grid">${order.map(b).join('')}<button class="fb-btn" data-act="ckMiss" ${locked ? 'disabled' : ''}><b>Daneben</b><small>oder anderes Feld</small></button></div></div>`;
}
/** Tic Tac Toe: das Raster selbst ist die Eingabe (Feld antippen = getroffen) */
function tttPad(m, st, cur, locked) {
  const win = new Set(st.line || []);
  const cell = (n, i) => { const o = st.own[i];
    return `<button class="ttt-c ${o === null ? '' : `own o${o}`} ${win.has(i) ? 'win' : ''}" data-act="dHit" data-n="${n}" data-m="1" ${locked || o !== null ? 'disabled' : ''}>
      <small>${n === 25 ? 'Bull' : n}</small><b>${o === 0 ? '✕' : o === 1 ? '◯' : ''}</b></button>`; };
  return `<div class="fbp ${locked ? 'locked' : ''}"><div class="ckb-bar">${pendSlots(m)}<button class="ckb-btn" data-act="back" aria-label="Rückgängig">${icon('undo', 2.4, 20)}</button>
    <button class="ckb-btn miss" data-act="ckMiss" ${locked ? 'disabled' : ''}>Daneben</button></div>
    <div class="ttt-grid">${TT.GRID.map(cell).join('')}</div></div>`;
}
const sideName = (m, s) => nameOf(m.sides[s][0]);
/** Klappe zu: die Zahlen 1–9 als Klappen – offene antippen = getroffen (klappt zu), zugeklappte sind gesperrt */
function shutPad(m, st, cur, locked) {
  const open = st.open[cur];
  const cell = (n) => `<button class="ttt-c sb-c ${open.has(n) ? '' : 'shut'}" data-act="dHit" data-n="${n}" data-m="1" ${locked || !open.has(n) ? 'disabled' : ''}><b>${n}</b></button>`;
  return `<div class="fbp ${locked ? 'locked' : ''}"><div class="ckb-bar">${pendSlots(m)}<button class="ckb-btn" data-act="back" aria-label="Rückgängig">${icon('undo', 2.4, 20)}</button>
    <button class="ckb-btn miss" data-act="ckMiss" ${locked ? 'disabled' : ''}>Daneben</button></div>
    <div class="ttt-grid sb-grid">${SB.BOX.map(cell).join('')}</div></div>`;
}

/** Marks Per Round (MPR) für Seite s in Cricket-Varianten */
function ckMpr(m, s) {
  const turns = m.turns.filter((t) => t.s === s);
  if (!turns.length) return 0;
  const T = C.targetsOf(m);
  let total = 0;
  for (const t of turns) {
    for (const d of t.throws || []) {
      if (T.includes(d.n)) total += d.n === 25 ? Math.min(d.m, 2) : d.m;
      else if (m.game === 'mickey' && d.n && d.n !== 25 && (d.m === 2 || d.m === 3)) total += 1;
    }
  }
  return total / turns.length;
}

function ckBoard(m, st, cur, locked = false) {
  const left = m.sides.map((_, s) => s).filter((s) => s % 2 === 0), right = m.sides.map((_, s) => s).filter((s) => s % 2 === 1);
  const markCells = (list, t) => list.map((s) => `<span class="ckc ${s === cur ? 'cur' : ''}" style="${pcVars(s)}">${ckMark(st.marks[s][t])}</span>`).join('');
  const head = (list) => list.map((s) => `<span class="ckh ${s === cur ? 'cur' : ''}" style="${pcVars(s)}">${esc(nameOf(m.sides[s][0]))}</span>`).join('');
  const rows = C.targetsOf(m).map((t) => {
    const dead = st.marks.every((mk) => mk[t] >= 3);
    const btn = (mult) => `<button class="ckn m${mult}" data-act="ckHit" data-n="${t}" data-m="${mult}" ${dead || locked ? 'disabled' : ''}>${dotted(t === 25 ? (mult === 2 ? 'Bull' : '25') : t, mult)}</button>`;
    // Mickey Mouse: „Double“/„Triple“ = ein Doppel/Triple außerhalb von 12–20 (als D11/T11 eingetragen)
    const any = (mult, txt) => `<button class="ckn ckany m${mult}" data-act="ckHit" data-n="11" data-m="${mult}" ${dead || locked ? 'disabled' : ''}>${txt}</button>`;
    const mid = t === 'D' ? any(2, 'Double') : t === 'T' ? any(3, 'Triple') : t === 25 ? `${btn(1)}${btn(2)}` : `${btn(1)}${btn(2)}${btn(3)}`;
    return `<div class="ckr ${dead ? 'dead' : ''}"><span class="cks l">${markCells(left, t)}</span><span class="ckmid ${t === 25 ? 'bull' : ''}">${mid}</span><span class="cks r">${markCells(right, t)}</span></div>`;
  }).join('');
  const p = m.pending;
  const slotsHtml = [0, 1, 2].map((i) => `<span class="ckd ${p[i] ? 'on' : ''}">${p[i] ? (p[i].n === 0 ? '–' : label(p[i])) : ''}</span>`).join('');
  return `<div class="ckb ${locked ? 'locked' : ''}">
    <div class="ckb-bar">${slotsHtml}
      <button class="ckb-btn" data-act="back" aria-label="Rückgängig">${icon('undo', 2.4, 20)}</button>
      <button class="ckb-btn miss" data-act="ckMiss" ${locked ? 'disabled' : ''}>Daneben</button></div>
    <div class="ckb-grid"><div class="ckr ckhead"><span class="cks l">${head(left)}</span><span class="ckmid"></span><span class="cks r">${head(right)}</span></div>${rows}</div>
  </div>`;
}

/** PC-Cricket (Mitte) & iPad-Cricket (Links unten): Wer-ist-dran-Zeile, 3-Dart-Pille und 3-Spalten-Tastenfeld */
function ckPcPad(m, st, cur, thrower, locked = false) {
  const p = m.pending;
  const slotsHtml = [0, 1, 2].map((i) => {
    const d = p[i];
    const txt = d ? (d.n === 0 ? 'MISS' : d.n === 25 ? (d.m === 2 ? 'BULL' : 'SBULL') : label(d)) : '';
    return `<span class="ckpc-slot ${d ? 'on' : ''} ${d && d.n === 0 ? 'miss' : ''}">${txt}</span>`;
  }).join('');
  const rows = C.targetsOf(m).map((t) => {
    const dead = st.marks.every((mk) => mk[t] >= 3);
    const dis = dead || locked ? 'disabled' : '';
    if (t === 25) {
      return `<div class="ckpc-row bull ${dead ? 'dead' : ''}">
        <button class="ckpc-k m1" data-act="ckHit" data-n="25" data-m="1" ${dis}>SBULL</button>
        <button class="ckpc-k m2" data-act="ckHit" data-n="25" data-m="2" ${dis}>BULL</button>
      </div>`;
    }
    if (t === 'D' || t === 'T') {
      const mult = t === 'D' ? 2 : 3;
      return `<div class="ckpc-row one ${dead ? 'dead' : ''}">
        <button class="ckpc-k m${mult}" data-act="ckHit" data-n="11" data-m="${mult}" ${dis}>${t === 'D' ? 'DOUBLE' : 'TRIPLE'}</button>
      </div>`;
    }
    return `<div class="ckpc-row ${dead ? 'dead' : ''}">
      <button class="ckpc-k m1" data-act="ckHit" data-n="${t}" data-m="1" ${dis}>${t}</button>
      <button class="ckpc-k m2" data-act="ckHit" data-n="${t}" data-m="2" ${dis}>D${t}</button>
      <button class="ckpc-k m3" data-act="ckHit" data-n="${t}" data-m="3" ${dis}>T${t}</button>
    </div>`;
  }).join('');
  const nextIcon = '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 12h8M13 8l4 4-4 4"/></svg>';
  return `<div class="ckpc-pad ${locked ? 'locked' : ''}">
    <div class="ckpc-head">
      <span class="ckpc-turn">${esc(whoText(m, cur, thrower))}</span>
      <span class="ckpc-round">Runde ${C.round(m) + 1} / ${C.rounds(m)}</span>
    </div>
    <div class="ckpc-bar">
      <div class="ckpc-slots">${slotsHtml}</div>
      <div class="ckpc-acts">
        <button class="ckpc-ab miss" data-act="ckMiss" title="Daneben (1 Dart)" ${locked ? 'disabled' : ''}>MISS</button>
        <button class="ckpc-ab undo" data-act="back" aria-label="Rückgängig" title="Rückgängig">${icon('undo', 2.2, 20)}</button>
        <button class="ckpc-ab next" data-act="ckNext" aria-label="Aufnahme beenden" title="Aufnahme beenden (restliche Darts daneben)" ${locked ? 'disabled' : ''}>${nextIcon}<span class="ckpc-next-lbl">Weiter</span></button>
      </div>
    </div>
    <div class="ckpc-keys">${rows}</div>
  </div>`;
}

/** PC-Cricket (Rechts): Treffer-Tabelle mit Spielerspalten und Ziel-Badges rechts */
function ckPcTable(m, st, cur) {
  const nSides = m.sides.length;
  const cols = `repeat(${nSides}, minmax(0, 1fr)) 64px`;
  const head = m.sides.map((side, s) => `<span class="cktb-h ${s === cur ? 'cur' : ''}" style="${pcVars(s)}">${esc(nameOf(side[0]))}</span>`).join('');
  const rows = C.targetsOf(m).map((t) => {
    const dead = st.marks.every((mk) => mk[t] >= 3);
    const cells = m.sides.map((_, s) => `<span class="cktb-c ${s === cur ? 'cur' : ''}" style="${pcVars(s)}">${ckMark(st.marks[s][t])}</span>`).join('');
    return `<div class="cktb-row ${dead ? 'dead' : ''}" style="grid-template-columns:${cols}">${cells}<span class="cktb-tgt"><i class="cktb-badge">${C.tLabel(t)}</i></span></div>`;
  }).join('');
  return `<aside class="ckpc-board" aria-label="Cricket-Tafel">
    <div class="cktb-head" style="grid-template-columns:${cols}">${head}<span class="cktb-tgt-h"></span></div>
    <div class="cktb-body">${rows}</div>
  </aside>`;
}
