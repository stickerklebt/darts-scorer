/* Klappe zu (Shut the Box, Partyspiel, ab 1 Seite). Reine Logik ohne DOM.
   Jede Seite hat die Zahlen 1–9 offen. Jeder Dart auf eine offene Zahl (egal ob Single, Double, Triple) klappt sie zu.
   Wer alle neun zu hat, gewinnt sofort. Sonst nach `opts.rounds` Runden (Standard 6): die kleinste Summe der offenen Zahlen gewinnt.
   Dart für Dart, 3 Darts je Aufnahme. Turn = { s, pid, throws: [{ n, m }] } */
import { throwerOf } from './match.js';

export const BOX = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const roundsOf = (m) => m.opts.rounds || 6;
export const curSide = (m) => (m.first + m.turns.length) % m.sides.length;
export const round = (m) => Math.floor(m.turns.length / m.sides.length);
export const curThrower = (m) => { const s = curSide(m); return throwerOf(m, s, m.turns.filter((t) => t.s === s).length); };

/** Offene Zahlen je Seite (optional mit den Darts der laufenden Aufnahme) */
export function state(m, withPending = true) {
  const open = m.sides.map(() => new Set(BOX));
  for (const t of m.turns) for (const d of t.throws || []) open[t.s].delete(d.n);
  if (withPending) for (const d of m.pending) open[curSide(m)].delete(d.n);
  return { open, sum: open.map((o) => [...o].reduce((a, x) => a + x, 0)) };
}
export const score = (m, s) => state(m, false).sum[s];

function record(m, s) { const t = { s, pid: curThrower(m), throws: m.pending.slice() }; m.turns.push(t); m.pending = []; return t; }
function lowest(m) { const sum = state(m, false).sum, best = Math.min(...sum); return sum.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0); }
export function throwDart(m, n, mult = 1) {
  if (m.done) return { type: 'error', msg: 'Spiel ist beendet' };
  const s = curSide(m);
  m.pending.push({ n: n || 0, m: n ? mult : 1 });
  if (state(m).open[s].size === 0) { const t = record(m, s); m.done = true; m.winners = [s]; return { type: 'match', turn: t }; }
  if (m.pending.length < 3) return { type: 'dart', dart: { n, m: mult } };
  const t = record(m, s);
  if (m.turns.length >= roundsOf(m) * m.sides.length) { m.done = true; m.winners = lowest(m); return { type: 'match', turn: t }; }
  return { type: 'turn', turn: t };
}
export function undo(m) {
  if (m.pending.length) { m.pending.pop(); return true; }
  const t = m.turns.pop(); if (!t) return false;
  m.done = false; m.winners = null; m.pending = (t.throws || []).slice(0, -1); return true;
}
/** Bot: die höchste offene Zahl (bringt am meisten), Single reicht */
export function aim(m) {
  const o = [...state(m).open[curSide(m)]].sort((a, b) => b - a);
  return { n: o[0] || 9, m: 1 };
}
