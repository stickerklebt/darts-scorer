/* Partyspiele: Highscore, Shanghai, Halbieren, Around the Clock, Bob's 27, Baseball, Golf, Gotcha, 121, Nine Lives,
   Bermuda-Dreieck, Hase & Jäger, Englisches Cricket, Fünfer, K.-o.-Runde, Überbieten, Drachenjagd, Century, Pferderennen. Reine Logik ohne DOM.
   Eine Aufnahme ist immer EIN Wert v (Punkte, Treffer, Schläge …), siehe validate(). */
import { POSS, upTo3, ALL_DARTS, val } from '../shared/checkout.js';
import { throwerOf } from './match.js';
import { nums as horseNums } from './killer.js';

export const HALF = [15, 16, 'D', 17, 18, 'T', 19, 20, 'B'];
export const HALF_START = 40;
const HALF_OK = {
  D: upTo3(ALL_DARTS.filter((d) => d.m === 2).map(val)),
  T: upTo3(ALL_DARTS.filter((d) => d.m === 3).map(val)),
  B: upTo3([25, 50]),
  SB: upTo3([25]), // Bermuda: nur Single Bull
  DB: upTo3([50]), // Bermuda: nur Bullseye
};
export const halfLabel = (t) => (t === 'D' ? 'Double' : t === 'T' ? 'Triple' : t === 'B' || t === 'DB' ? 'Bull' : t === 'SB' ? '25' : String(t));
/** Bermuda-Dreieck: 13 Ziele, Start bei 0, kein Treffer halbiert */
export const BERMUDA = [12, 13, 14, 'D', 15, 16, 17, 'T', 18, 19, 20, 'SB', 'DB'];
export const halfTargets = (m) => (m.game === 'bermuda' ? BERMUDA : HALF);
const halfStart = (m) => (m.game === 'bermuda' ? 0 : HALF_START);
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
/* ---------- Hase & Jäger: Runde im Uhrzeigersinn ab der 20 ---------- */
export const COURSE = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const courseAt = (pos) => COURSE[((pos % 20) + 20) % 20];
export const hareSide = (m) => m.first || 0;
/** Stand: Hase steht auf Feld 0 (20), der Jäger `lead` Felder dahinter; ein Treffer auf das nächste Feld = ein Feld weiter */
export function hareState(m) {
  const h = hareSide(m), lead = m.opts.lead || 2, pos = [0, 0];
  pos[1 - h] = -lead;
  for (const t of m.turns) pos[t.s] += t.v;
  const caught = pos[1 - h] >= pos[h], home = pos[h] >= 20;
  return { pos, h, lead, caught, home, gap: pos[h] - pos[1 - h] };
}
/* ---------- Englisches Cricket: einer schlägt (Punkte über 40 = Runs), einer wirft aufs Bull (25 = 1 Wicket, Bull = 2) ---------- */
export const ecWickets = (m) => m.opts.wickets || 5;
export function ecState(m) {
  const W = ecWickets(m), runs = [0, 0], f = m.first || 0;
  let inn = 0, wk = 0, next = 'bat', done = false;
  const bat = () => (inn === 0 ? f : 1 - f);
  for (const t of m.turns) {
    if (next === 'bat') {
      runs[bat()] += Math.max(0, t.v - 40); next = 'bowl';
      if (inn === 1 && runs[bat()] > runs[1 - bat()]) { done = true; break; }
    } else {
      wk += t.v; next = 'bat';
      if (wk >= W) { if (inn === 0) { inn = 1; wk = 0; } else { done = true; break; } }
    }
  }
  const batter = bat();
  return { runs, inn, wk, W, next, done, batter, bowler: 1 - batter, cur: next === 'bat' ? batter : 1 - batter };
}
/* ---------- Fünfer: nur Aufnahmen, die durch 5 teilbar sind, zählen (Summe / 5); genau das Ziel treffen ---------- */
export const fivesTarget = (m) => m.opts.target || 51;
export const fivesPts = (v) => (v % 5 === 0 ? v / 5 : 0);
export function fivesScore(m, s) {
  let p = 0;
  for (const t of m.turns) if (t.s === s) { const n = p + fivesPts(t.v); if (n <= fivesTarget(m)) p = n; }
  return p;
}
/* ---------- K.-o.-Runde: jede Runde fliegt die niedrigste Aufnahme raus ---------- */
export function koState(m) {
  const n = m.sides.length, f = m.first || 0, alive = new Set(m.sides.map((_, s) => s)), outAt = Array(n).fill(null);
  let roundNo = 0, cur = [];
  const order = () => [...alive].sort((a, b) => ((a - f + n) % n) - ((b - f + n) % n));
  for (const t of m.turns) {
    cur.push(t);
    if (cur.length >= alive.size) {
      const min = Math.min(...cur.map((x) => x.v)), lo = cur.filter((x) => x.v === min).map((x) => x.s);
      if (lo.length < alive.size) lo.forEach((s) => { alive.delete(s); outAt[s] = roundNo; });
      roundNo++; cur = [];
    }
  }
  const ord = order();
  return { alive, outAt, roundNo, cur, next: ord[cur.length] ?? ord[0] };
}
/* ---------- Überbieten: mindestens so viel wie der Vorgänger, sonst ein Leben weg ---------- */
export const beatLives = (m) => m.opts.lives || 3;
export function beatState(m) {
  const lives = m.sides.map(() => beatLives(m));
  let bar = null;
  for (const t of m.turns) { if (bar !== null && t.v < bar) lives[t.s]--; bar = t.v; }
  return { lives, bar };
}
/* ---------- Drachenjagd: T10 … T20, dann 25 und Bull ---------- */
export const DRAGON = [...Array.from({ length: 11 }, (_, i) => ({ n: 10 + i, m: 3 })), { n: 25, m: 1 }, { n: 25, m: 2 }];
export const dragonLabel = (pos) => { const d = DRAGON[Math.min(pos, DRAGON.length - 1)]; return d.n === 25 ? (d.m === 2 ? 'Bull' : '25') : `T${d.n}`; };
export const dragonPos = (m, s) => Math.min(DRAGON.length, m.turns.reduce((a, t) => (t.s === s ? a + t.v : a), 0));
/* ---------- Century: je Durchgang 9 Darts (3 Aufnahmen) so nah wie möglich an 100, darüber zählt die Aufnahme nicht ---------- */
export const CENTURY = 100;
export function centuryState(m, s) {
  const sums = [];
  m.turns.filter((t) => t.s === s).forEach((t, k) => { const d = Math.floor(k / 3); sums[d] ??= 0; if (sums[d] + t.v <= CENTURY) sums[d] += t.v; });
  const k = m.turns.filter((t) => t.s === s).length, d = Math.floor(k / 3);
  return { sums, cur: k % 3 === 0 ? 0 : sums[d] || 0, total: sums.reduce((a, x) => a + x, 0), leg: d, dart: k % 3 };
}
/* ---------- Pferderennen: jede Seite hat eine Zahl, Single 1 · Double 2 · Triple 3 Schritte ---------- */
export const horseGoal = (m) => m.opts.target || 15;
export const horseNum = (m, s) => horseNums(m)[s];
export const horsePos = (m, s) => m.turns.reduce((a, t) => (t.s === s ? a + t.v : a), 0);

/** Runde der i-ten Aufnahme (für Spiele mit fester Reihenfolge) */
function turnRound(m, i) { const s = m.turns[i].s; return m.turns.slice(0, i).filter((t) => t.s === s).length; }

export const curSide = (m) => {
  if (m.game === 'ecricket') return ecState(m).cur;
  if (m.game === 'ko') return koState(m).next;
  if (m.game !== 'ninelives' && m.game !== 'beat') return (m.first + m.turns.length) % m.sides.length;
  // Nine Lives / Überbieten: wer keine Leben mehr hat, wird übersprungen
  const n = m.sides.length, alive = m.game === 'beat' ? ((st) => (x) => st.lives[x] > 0)(beatState(m)) : (x) => nlAlive(m, x);
  let s = m.first;
  for (const t of m.turns) { s = (t.s + 1) % n; for (let k = 0; k < n && !alive(s); k++) s = (s + 1) % n; }
  return s;
};
const PER_SIDE = new Set(['ninelives', 'bobs27', 'baseball', 'golf', 'halveit', 'bermuda', 'beat', 'century', 'dragon', 'shanghai', 'highscore']);
export const round = (m) => (m.game === 'ko' ? koState(m).roundNo : PER_SIDE.has(m.game)
  ? m.turns.filter((t) => t.s === curSide(m)).length : Math.floor(m.turns.length / m.sides.length));
export const curThrower = (m) => { const s = curSide(m); return throwerOf(m, s, m.turns.filter((t) => t.s === s).length); };
const ENDLESS = new Set(['atc', 'gotcha', 'ninelives', 'hare', 'ecricket', 'fives', 'ko', 'beat', 'horse']);
export const rounds = (m) => (m.game === 'halveit' || m.game === 'bermuda' ? halfTargets(m).length : ENDLESS.has(m.game) ? Infinity
  : m.game === 'dragon' ? (m.opts.rounds || Infinity) : m.game === 'century' ? 3 * (m.opts.rounds || 3)
  : m.game === 'bobs27' ? BOB_TARGETS.length : m.game === 'baseball' ? 9 : m.game === 'golf' ? (m.opts.rounds || 9) : m.game === 'c121' ? (m.opts.rounds || 10) : m.opts.rounds);
/** Golf, Klappe zu, Cut-Throat: wenigste gewinnen */
export const lowWins = (m) => m.game === 'golf' || m.game === 'shutbox' || m.game === 'cutthroat';
export const atcTotal = (m) => (m.opts.bull ? 21 : 20);
export const atcPos = (m, s) => Math.min(atcTotal(m), m.turns.reduce((a, t) => (t.s === s ? a + t.v : a), 0));
export const atcLabel = (pos) => (pos >= 20 ? 'Bull' : String(pos + 1));

export function score(m, s) {
  if (m.game === 'atc') return atcPos(m, s);
  if (m.game === 'bobs27') return bobScore(m, s);
  if (m.game === 'gotcha') return gotchaScores(m)[s];
  if (m.game === 'c121') return c121State(m, s).best;
  if (m.game === 'ninelives') return nlState(m, s).pos;
  if (m.game === 'halveit' || m.game === 'bermuda') return m.turns.reduce((acc, t) => (t.s !== s ? acc : t.v ? acc + t.v : Math.ceil(acc / 2)), halfStart(m));
  if (m.game === 'hare') { const st = hareState(m); return st.pos[s] - (s === st.h ? 0 : -st.lead); }
  if (m.game === 'ecricket') return ecState(m).runs[s];
  if (m.game === 'fives') return fivesScore(m, s);
  if (m.game === 'ko') { const st = koState(m); return st.outAt[s] ?? st.roundNo; }
  if (m.game === 'beat') return beatState(m).lives[s];
  if (m.game === 'dragon') return dragonPos(m, s);
  if (m.game === 'century') return centuryState(m, s).total;
  return m.turns.reduce((a, t) => (t.s === s ? a + t.v : a), 0);
}

export function validate(m, v) {
  const r = round(m);
  if (!Number.isInteger(v) || v < 0) return 'Ungültige Eingabe';
  if (m.game === 'highscore') return POSS.has(v) ? null : `${v} ist nicht möglich`;
  if (m.game === 'shanghai') { const t = r + 1; return v % t === 0 && v <= 9 * t ? null : `Auf die ${t} geht nur 0, ${t}, ${2 * t} … ${9 * t}`; }
  if (m.game === 'halveit' || m.game === 'bermuda') { const t = halfTargets(m)[r]; return halfValid(t, v) ? null : `${v} ist auf ${halfLabel(t)} nicht möglich`; }
  if (m.game === 'hare') { const st = hareState(m), s = curSide(m), max = s === st.h ? 20 - st.pos[s] : st.gap; return v <= Math.min(3, max) ? null : 'Zu viele Treffer'; }
  if (m.game === 'ecricket') { const st = ecState(m); return st.next === 'bowl' ? (v <= 6 ? null : 'Höchstens 6 Wickets (3 × Bull)') : POSS.has(v) ? null : `${v} ist nicht möglich`; }
  if (m.game === 'fives' || m.game === 'ko' || m.game === 'beat' || m.game === 'century') return POSS.has(v) ? null : `${v} ist nicht möglich`;
  if (m.game === 'dragon') return v <= Math.min(3, DRAGON.length - dragonPos(m, curSide(m))) ? null : 'Zu viele Treffer';
  if (m.game === 'horse') return v <= 9 ? null : 'Höchstens 9 Schritte (3 × Triple)';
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
  if (m.game === 'hare') { const st = hareState(m); return st.caught || st.home; }
  if (m.game === 'ecricket') return ecState(m).done;
  if (m.game === 'fives') return m.sides.some((_, s) => fivesScore(m, s) >= fivesTarget(m));
  if (m.game === 'ko') return m.sides.length > 1 && koState(m).alive.size <= 1;
  if (m.game === 'beat') return m.sides.length > 1 && beatState(m).lives.filter((x) => x > 0).length <= 1;
  if (m.game === 'horse') return m.sides.some((_, s) => horsePos(m, s) >= horseGoal(m));
  if (m.game === 'dragon' && m.sides.some((_, s) => dragonPos(m, s) >= DRAGON.length)) return true;
  if (m.game === 'gotcha') return gotchaScores(m).some((x) => x === GOTCHA);
  if (m.game === 'ninelives') {
    const alive = m.sides.filter((_, s) => nlAlive(m, s)).length;
    return m.sides.some((_, s) => nlState(m, s).pos >= 20) || alive === 0 || (m.sides.length > 1 && alive <= 1);
  }
  return m.turns.length >= rounds(m) * m.sides.length;
}
export function winners(m) {
  if (m.game === 'hare') { const st = hareState(m); return [st.caught ? 1 - st.h : st.h]; }
  if (m.game === 'ko') return [...koState(m).alive];
  if (m.game === 'beat') { const l = beatState(m).lives; return m.sides.map((_, s) => s).filter((s) => l[s] > 0); }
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
  if ((m.game === 'halveit' || m.game === 'bermuda') && v === 0) return { type: 'halved', turn: t, before, after: score(m, s) };
  if (m.game === 'ko') { const a = koState({ ...m, turns: m.turns.slice(0, -1) }).alive, b = koState(m).alive; const out = [...a].filter((x) => !b.has(x)); if (out.length) return { type: 'out', turn: t, out }; }
  if (m.game === 'beat' && score(m, s) < before) return { type: 'life', turn: t, lives: score(m, s) };
  if (m.game === 'ecricket') { const a = ecState({ ...m, turns: m.turns.slice(0, -1) }), b = ecState(m); if (b.inn !== a.inn) return { type: 'innings', turn: t }; }
  if (m.game === 'fives' && fivesPts(v) && fivesScore(m, s) === before) return { type: 'bust', turn: t };
  if (m.game === 'century' && centuryState(m, s).sums[Math.floor((m.turns.filter((x) => x.s === s).length - 1) / 3)] === CENTURY && v) return { type: 'century', turn: t };
  return { type: 'turn', turn: t };
}

export function undo(m) {
  if (!m.turns.length) return false;
  m.turns.pop();
  m.done = false; m.winners = null;
  return true;
}
