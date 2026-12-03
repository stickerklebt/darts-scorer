/* Killer (Partyspiel, ab 2 Seiten). Reine Logik ohne DOM.
   Jede Seite bekommt zu Beginn eine eigene Zahl (1–20, zufällig, `m.kn`). Wer sein eigenes Doppel trifft, wird Killer.
   Ein Killer, der das Doppel eines Gegners trifft, nimmt ihm ein Leben (Start: 3). Wer keine Leben hat, ist raus und wird übersprungen.
   Gewonnen hat, wer als Letzter noch Leben hat. Dart für Dart, 3 Darts je Aufnahme.
   Turn = { s, pid, throws: [{ n, m }] } */
import { throwerOf } from './match.js';

export const LIVES = 3;
/** Zahlen der Seiten – einmal ausgelost und im Match gespeichert */
export function nums(m) {
  if (!m.kn || m.kn.length !== m.sides.length) {
    const pool = Array.from({ length: 20 }, (_, i) => i + 1);
    m.kn = m.sides.map(() => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return m.kn;
}
/** Stand: Killer ja/nein und Leben je Seite (optional mit den Darts der laufenden Aufnahme) */
export function state(m, withPending = true) {
  const kn = nums(m), n = m.sides.length;
  const killer = Array(n).fill(false), lives = Array(n).fill(LIVES);
  const apply = (s, d) => {
    if (d.m !== 2 || !d.n) return;
    if (d.n === kn[s]) { killer[s] = true; return; }
    const o = kn.indexOf(d.n);
    if (o >= 0 && killer[s] && lives[o] > 0) lives[o]--;
  };
  for (const t of m.turns) for (const d of t.throws || []) apply(t.s, d);
  if (withPending) for (const d of m.pending) apply(curSide(m), d);
  return { killer, lives, kn };
}
const alive = (st, s) => st.lives[s] > 0;
export function curSide(m) {
  const n = m.sides.length; let s = m.first;
  if (!m.turns.length) return s;
  const st = state(m, false);
  s = (m.turns[m.turns.length - 1].s + 1) % n;
  for (let k = 0; k < n && !alive(st, s); k++) s = (s + 1) % n;
  return s;
}
export const curThrower = (m) => { const s = curSide(m); return throwerOf(m, s, m.turns.filter((t) => t.s === s).length); };
export const score = (m, s) => state(m, false).lives[s];

function record(m, s) { const t = { s, pid: curThrower(m), throws: m.pending.slice() }; m.turns.push(t); m.pending = []; return t; }
/** Einen Dart erfassen: n = Zahl (0 = daneben), mult 1–3 (nur Doppel zählen) */
export function throwDart(m, n, mult = 2) {
  if (m.done) return { type: 'error', msg: 'Spiel ist beendet' };
  const s = curSide(m);
  m.pending.push({ n: n || 0, m: n ? mult : 1 });
  const st = state(m);
  const left = m.sides.map((_, o) => o).filter((o) => alive(st, o));
  if (m.sides.length > 1 && left.length <= 1) { const t = record(m, s); m.done = true; m.winners = left.length ? left : [s]; return { type: 'match', turn: t }; }
  if (m.pending.length < 3) return { type: 'dart', dart: { n, m: mult } };
  return { type: 'turn', turn: record(m, s) };
}
export function undo(m) {
  if (m.pending.length) { m.pending.pop(); return true; }
  const t = m.turns.pop(); if (!t) return false;
  m.done = false; m.winners = null; m.pending = (t.throws || []).slice(0, -1); return true;
}
/** Bot: erst das eigene Doppel, dann das Doppel des Gegners mit den wenigsten Leben */
export function aim(m) {
  const st = state(m), s = curSide(m);
  if (!st.killer[s]) return { n: st.kn[s], m: 2 };
  const opp = m.sides.map((_, o) => o).filter((o) => o !== s && st.lives[o] > 0).sort((a, b) => st.lives[a] - st.lives[b])[0];
  return { n: st.kn[opp ?? s], m: 2 };
}
