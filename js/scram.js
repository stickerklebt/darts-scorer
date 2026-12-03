/* Scram (Partyspiel, genau zwei Seiten). Reine Logik ohne DOM.
   Zwei Hälften mit Rollen: In Hälfte 1 ist Seite 0 Stopper und Seite 1 Scorer, in Hälfte 2 umgekehrt. Pro Runde wirft erst der Stopper,
   dann der Scorer. Ein Treffer des Stoppers auf eine Zahl (1–20, Bull) schließt sie. Der Scorer bekommt Punkte für Treffer auf noch
   offene Zahlen (Feldwert, Double ×2, Triple ×3). Eine Hälfte endet, wenn alles zu ist oder nach `opts.rounds` Runden (Standard 10).
   Gewonnen hat der Scorer mit mehr Punkten. Turn = { s, pid, half, throws: [{ n, m }] } */
import { throwerOf } from './match.js';

export const NUMS = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];
export const roundsPerHalf = (m) => m.opts.rounds || 10;
const stopperOf = (m, half) => (half === 0 ? m.first : 1 - m.first);

/** Stand: aktuelle Hälfte, geschlossene Zahlen der Hälfte, Punkte je Seite (als Scorer), Runde in der Hälfte */
export function state(m, withPending = true) {
  const pts = [0, 0];
  let half = 0, closed = new Set(), k = 0; // k = Aufnahmen in der laufenden Hälfte
  const apply = (s, d, h) => {
    if (!NUMS.includes(d.n)) return;
    if (s === stopperOf(m, h)) closed.add(d.n);
    else if (!closed.has(d.n)) pts[s] += d.n * (d.n === 25 ? Math.min(d.m, 2) : d.m);
  };
  for (const t of m.turns) {
    if (t.half !== half) { half = t.half; closed = new Set(); k = 0; }
    for (const d of t.throws || []) apply(t.s, d, t.half);
    k++;
  }
  // Hälfte vorbei? (alles zu nach einem Stopper-Wurf, oder genug Runden) → nächste beginnt
  const over = closed.size >= NUMS.length || k >= 2 * roundsPerHalf(m);
  if (over && m.turns.length && half === 0) { half = 1; closed = new Set(); k = 0; }
  const done = over && m.turns.length && m.turns[m.turns.length - 1].half === 1;
  const cur = k % 2 === 0 ? stopperOf(m, half) : 1 - stopperOf(m, half);
  if (withPending && !done) for (const d of m.pending) apply(cur, d, half);
  return { pts, half, closed, k, cur, round: Math.floor(k / 2), done: !!done, stopper: stopperOf(m, half) };
}
export const curSide = (m) => state(m, false).cur;
export const curThrower = (m) => { const s = curSide(m); return throwerOf(m, s, m.turns.filter((t) => t.s === s).length); };
export const score = (m, s) => state(m, false).pts[s];

export function throwDart(m, n, mult = 1) {
  if (m.done) return { type: 'error', msg: 'Spiel ist beendet' };
  if (n === 25 && mult === 3) return { type: 'error', msg: 'Triple-Bull gibt es nicht' };
  const before = state(m, false);
  m.pending.push({ n: n || 0, m: n ? mult : 1 });
  // Stopper hat alles zu → Aufnahme sofort beenden
  const st = state(m);
  if (m.pending.length < 3 && !(before.cur === before.stopper && st.closed.size >= NUMS.length)) return { type: 'dart', dart: { n, m: mult } };
  const t = { s: before.cur, pid: curThrower(m), half: before.half, throws: m.pending.slice() };
  m.turns.push(t); m.pending = [];
  const after = state(m, false);
  if (after.done) { m.done = true; m.winners = after.pts[0] === after.pts[1] ? [0, 1] : [after.pts[0] > after.pts[1] ? 0 : 1]; return { type: 'match', turn: t }; }
  return { type: after.half !== before.half ? 'half' : 'turn', turn: t };
}
export function undo(m) {
  if (m.pending.length) { m.pending.pop(); return true; }
  const t = m.turns.pop(); if (!t) return false;
  m.done = false; m.winners = null; m.pending = (t.throws || []).slice(0, -1); return true;
}
/** Bot: Stopper trifft die höchste offene Zahl (Single reicht), Scorer zielt aufs Triple der höchsten offenen Zahl */
export function aim(m) {
  const st = state(m), open = NUMS.filter((x) => x !== 25 && !st.closed.has(x)).sort((a, b) => b - a);
  const top = open[0] ?? 25;
  if (st.cur === st.stopper) return top === 25 ? { n: 25, m: 1 } : { n: top, m: 1 };
  return top === 25 ? { n: 25, m: 2 } : { n: top, m: 3 };
}
