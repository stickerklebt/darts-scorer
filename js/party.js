/* Partyspiele: Highscore, Shanghai, Halbieren, Around the Clock, Bob's 27, Baseball, Golf, Gotcha, 121, Nine Lives. Reine Logik ohne DOM.
   Eine Aufnahme ist immer EIN Wert v (Punkte, Treffer, Schläge …), siehe validate(). */
import { POSS, upTo3, ALL_DARTS, val } from './checkout.js';
import { throwerOf } from './match.js';

export const HALF = [15, 16, 'D', 17, 18, 'T', 19, 20, 'B'];
export const HALF_START = 40;
const HALF_OK = {
  D: upTo3(ALL_DARTS.filter((d) => d.m === 2).map(val)),
  T: upTo3(ALL_DARTS.filter((d) => d.m === 3).map(val)),
  B: upTo3([25, 50]),
};
export const halfLabel = (t) => (t === 'D' ? 'Double' : t === 'T' ? 'Triple' : t === 'B' ? 'Bull' : String(t));
export const halfValid = (t, v) => (typeof t === 'number' ? v % t === 0 && v / t <= 9 : HALF_OK[t].has(v));

/* ---------- neue Modi: Hilfen ---------- */
export const BOB_TARGETS = [...Array.from({ length: 20 }, (_, i) => i + 1), 25]; // Bob's 27: D1 … D20, Bull
export const BOB_START = 27;
export const GOTCHA = 301;
export const C121_START = 121;
export const NL_LIVES = 3;
/** Bob's 27: Punkte nach allen Runden (Treffer × Doppelwert, kein Treffer = minus Doppelwert) */
const bobScore = (m, s) => m.turns.reduce((a, t, i) => { if (t.s !== s) return a; const r = turnRound(m, i), d = 2 * BOB_TARGETS[r]; return a + (t.v ? t.v * d : -d); }, BOB_START);
/** Gotcha: Stände aller Seiten nach allen Aufnahmen (über 301 = Bust, genau den Stand eines Gegners getroffen → der fällt auf 0) */
export function gotchaScores(m, upto = m.turns.length) {
  const sc = m.sides.map(() => 0);
  for (const t of m.turns.slice(0, upto)) {
    const nv = sc[t.s] + t.v;
    if (nv > GOTCHA) continue;
    sc[t.s] = nv;
    sc.forEach((x, o) => { if (o !== t.s && nv > 0 && x === nv) sc[o] = 0; });
  }
  return sc;
}
/** 121: aktuelles Ziel und bestes geschafftes Ziel (v = Darts gebraucht, 0 = nicht geschafft → zurück auf 121) */
export function c121State(m, s) {
  let target = C121_START, best = 0;
  for (const t of m.turns) if (t.s === s) { if (t.v > 0) { best = Math.max(best, target); target++; } else target = C121_START; }
  return { target, best };
}
/** Nine Lives: Position (0 … 20) und Leben je Seite */
export function nlState(m, s) {
  let pos = 0, lives = NL_LIVES;
  for (const t of m.turns) if (t.s === s) { if (t.v > 0) pos = Math.min(20, pos + t.v); else lives--; }
  return { pos, lives };
}
const nlAlive = (m, s) => { const st = nlState(m, s); return st.lives > 0; };
/** Runde der i-ten Aufnahme (für Spiele mit fester Reihenfolge) */
function turnRound(m, i) { const s = m.turns[i].s; return m.turns.slice(0, i).filter((t) => t.s === s).length; }

export const curSide = (m) => {
  if (m.game !== 'ninelives') return (m.first + m.turns.length) % m.sides.length;
  // Nine Lives: wer keine Leben mehr hat, wird übersprungen
  const n = m.sides.length; let s = m.first;
  for (const t of m.turns) { s = (t.s + 1) % n; for (let k = 0; k < n && !nlAlive(m, s); k++) s = (s + 1) % n; }
  return s;
};
export const round = (m) => (m.game === 'ninelives' || m.game === 'bobs27' || m.game === 'baseball' || m.game === 'golf'
  ? m.turns.filter((t) => t.s === curSide(m)).length : Math.floor(m.turns.length / m.sides.length));
export const curThrower = (m) => { const s = curSide(m); return throwerOf(m, s, m.turns.filter((t) => t.s === s).length); };
export const rounds = (m) => (m.game === 'halveit' ? HALF.length : m.game === 'atc' || m.game === 'gotcha' || m.game === 'ninelives' ? Infinity
  : m.game === 'bobs27' ? BOB_TARGETS.length : m.game === 'baseball' ? 9 : m.game === 'golf' ? (m.opts.rounds || 9) : m.game === 'c121' ? (m.opts.rounds || 10) : m.opts.rounds);
/** Golf: wenigste Schläge gewinnen */
export const lowWins = (m) => m.game === 'golf';
export const atcTotal = (m) => (m.opts.bull ? 21 : 20);
export const atcPos = (m, s) => Math.min(atcTotal(m), m.turns.reduce((a, t) => (t.s === s ? a + t.v : a), 0));
export const atcLabel = (pos) => (pos >= 20 ? 'Bull' : String(pos + 1));

export function score(m, s) {
  if (m.game === 'atc') return atcPos(m, s);
  if (m.game === 'bobs27') return bobScore(m, s);
  if (m.game === 'gotcha') return gotchaScores(m)[s];
  if (m.game === 'c121') return c121State(m, s).best;
  if (m.game === 'ninelives') return nlState(m, s).pos;
  if (m.game === 'halveit') return m.turns.reduce((acc, t) => (t.s !== s ? acc : t.v ? acc + t.v : Math.ceil(acc / 2)), HALF_START);
  return m.turns.reduce((a, t) => (t.s === s ? a + t.v : a), 0);
}

export function validate(m, v) {
  const r = round(m);
  if (!Number.isInteger(v) || v < 0) return 'Ungültige Eingabe';
  if (m.game === 'highscore') return POSS.has(v) ? null : `${v} ist nicht möglich`;
  if (m.game === 'shanghai') { const t = r + 1; return v % t === 0 && v <= 9 * t ? null : `Auf die ${t} geht nur 0, ${t}, ${2 * t} … ${9 * t}`; }
  if (m.game === 'halveit') { const t = HALF[r]; return halfValid(t, v) ? null : `${v} ist auf ${halfLabel(t)} nicht möglich`; }
  if (m.game === 'atc') return v <= Math.min(3, atcTotal(m) - atcPos(m, curSide(m))) ? null : 'Zu viele Treffer';
  if (m.game === 'bobs27') return v <= 3 ? null : 'Höchstens 3 Treffer';
  if (m.game === 'baseball') return v <= 9 ? null : 'Höchstens 9 Runs (3 × Triple)';
  if (m.game === 'golf') return v >= 1 && v <= 5 ? null : 'Schläge: 1 bis 5';
  if (m.game === 'gotcha') return POSS.has(v) ? null : `${v} ist nicht möglich`;
  if (m.game === 'c121') return v === 0 || (v >= 2 && v <= 9) ? null : '0 (nicht geschafft) oder 2 bis 9 Darts';
  if (m.game === 'ninelives') return v <= Math.min(3, 20 - nlState(m, curSide(m)).pos) ? null : 'Zu viele Treffer';
  return null;
}

export function isDone(m) {
  if (m.game === 'atc') return m.sides.some((_, s) => atcPos(m, s) >= atcTotal(m));
  if (m.game === 'gotcha') return gotchaScores(m).some((x) => x === GOTCHA);
  if (m.game === 'ninelives') {
    const alive = m.sides.filter((_, s) => nlAlive(m, s)).length;
    return m.sides.some((_, s) => nlState(m, s).pos >= 20) || alive === 0 || (m.sides.length > 1 && alive <= 1);
  }
  return m.turns.length >= rounds(m) * m.sides.length;
}
export function winners(m) {
  if (m.game === 'ninelives') { // durch = gewonnen; sonst wer noch Leben hat; sonst wer am weitesten kam
    const done = m.sides.map((_, s) => s).filter((s) => nlState(m, s).pos >= 20);
    if (done.length) return done;
    const alive = m.sides.map((_, s) => s).filter((s) => nlAlive(m, s));
    if (alive.length) return alive;
  }
  const sc = m.sides.map((_, s) => (lowWins(m) ? -score(m, s) : score(m, s))), best = Math.max(...sc);
  return sc.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
}

/** Aufnahme erfassen. v = Punkte (bzw. Treffer bei Around the Clock). throws: Einzeldarts (Bots). */
export function submit(m, v, throws = null) {
  if (m.done) return { type: 'error', msg: 'Spiel ist beendet' };
  const err = validate(m, v);
  if (err) return { type: 'error', msg: err };
  const s = curSide(m);
  const before = score(m, s);
  const t = { s, pid: curThrower(m), v };
  if (throws) t.throws = throws;
  m.turns.push(t);
  if (isDone(m)) { m.done = true; m.winners = winners(m); return { type: 'match', turn: t }; }
  if (m.game === 'halveit' && v === 0) return { type: 'halved', turn: t, before, after: score(m, s) };
  return { type: 'turn', turn: t };
}

export function undo(m) {
  if (!m.turns.length) return false;
  m.turns.pop();
  m.done = false; m.winners = null;
  return true;
}
