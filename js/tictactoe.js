/* Tic Tac Toe (Partyspiel, genau zwei Seiten). Reine Logik ohne DOM.
   Neun Felder der Scheibe bilden ein 3×3-Raster (GRID, Mitte = Bull). Wer ein freies Feld trifft (egal ob Single, Double, Triple),
   besetzt es. Drei in einer Reihe gewinnt; alle Felder besetzt ohne Reihe = Unentschieden. Dart für Dart, 3 Darts je Aufnahme.
   Turn = { s, pid, throws: [{ n, m }] } */
import { throwerOf } from './match.js';

export const GRID = [12, 20, 18, 11, 25, 6, 8, 3, 2]; // Zeile für Zeile; 25 = Bull (Mitte)
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const curSide = (m) => (m.first + m.turns.length) % 2;
export const curThrower = (m) => { const s = curSide(m); return throwerOf(m, s, m.turns.filter((t) => t.s === s).length); };

/** Besitzer je Feld (null = frei) und Gewinner-Reihe (optional mit laufenden Darts) */
export function state(m, withPending = true) {
  const own = Array(9).fill(null);
  const apply = (s, d) => { const i = GRID.indexOf(d.n); if (i >= 0 && own[i] === null) own[i] = s; };
  for (const t of m.turns) for (const d of t.throws || []) apply(t.s, d);
  if (withPending) for (const d of m.pending) apply(curSide(m), d);
  const line = LINES.find((l) => own[l[0]] !== null && l.every((i) => own[i] === own[l[0]]));
  return { own, line: line || null, winner: line ? own[line[0]] : null, full: own.every((x) => x !== null) };
}
export const score = (m, s) => state(m, false).own.filter((x) => x === s).length;

function record(m, s) { const t = { s, pid: curThrower(m), throws: m.pending.slice() }; m.turns.push(t); m.pending = []; return t; }
export function throwDart(m, n, mult = 1) {
  if (m.done) return { type: 'error', msg: 'Spiel ist beendet' };
  const s = curSide(m);
  m.pending.push({ n: n || 0, m: n ? mult : 1 });
  const st = state(m);
  if (st.winner !== null || st.full) { const t = record(m, s); m.done = true; m.winners = st.winner !== null ? [st.winner] : [0, 1]; return { type: 'match', turn: t }; }
  if (m.pending.length < 3) return { type: 'dart', dart: { n, m: mult } };
  return { type: 'turn', turn: record(m, s) };
}
export function undo(m) {
  if (m.pending.length) { m.pending.pop(); return true; }
  const t = m.turns.pop(); if (!t) return false;
  m.done = false; m.winners = null; m.pending = (t.throws || []).slice(0, -1); return true;
}
/** Bot: Reihe fertig machen > Gegner blocken > Mitte > Ecke > irgendein freies Feld */
export function aim(m) {
  const st = state(m), s = curSide(m), o = 1 - s, free = (i) => st.own[i] === null;
  const finish = (who) => { for (const l of LINES) { const mine = l.filter((i) => st.own[i] === who), open = l.filter(free); if (mine.length === 2 && open.length === 1) return open[0]; } return -1; };
  let i = finish(s); if (i < 0) i = finish(o); if (i < 0 && free(4)) i = 4;
  if (i < 0) i = [0, 2, 6, 8].find(free) ?? -1; if (i < 0) i = st.own.findIndex((x) => x === null);
  const n = GRID[Math.max(0, i)];
  return n === 25 ? { n: 25, m: 1 } : { n, m: 1 };
}
