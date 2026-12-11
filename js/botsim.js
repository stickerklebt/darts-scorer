/* Bot-Wurfmodell: zielt wie ein echter Spieler, jeder Dart streut 2D-normalverteilt um den Zielpunkt
   (echte Scheibengeometrie in mm). Reine Logik ohne DOM. */
import { segmentAt, aimPoint } from './bulloff.js';
import { targetFor, val } from '../shared/checkout.js';
import * as X from './x01.js';
import * as G from './party.js';

/** Kleiner, schneller Zufallsgenerator mit Startwert (für reproduzierbare Tests). */
export function rng(seed = Date.now()) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Standardnormalverteilt (Box-Muller) */
export function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

/** Einen Dart auf das Ziel { n, m } werfen → { n, m, x, y } (getroffenes Feld + Position in mm) */
export function throwAt(aim, sigma, r = Math.random) {
  const p = aimPoint(aim);
  const x = p.x + gauss(r) * sigma, y = p.y + gauss(r) * sigma;
  return { ...segmentAt(x, y), x, y };
}
/** Ausbullen: Wurf aufs Bull → Position */
export function throwBull(sigma, r = Math.random) { return { x: gauss(r) * sigma, y: gauss(r) * sigma }; }

const T20 = { n: 20, m: 3 };

/** X01: Ziel bei Rest `before` mit `left` übrigen Darts (Scoring T20, im Finish nach Checkout-Tabelle). */
export function x01Aim(before, left, out = 'double') {
  if (before > 170) return T20;
  if (out === 'single') {
    if (before <= 20) return { n: before, m: 1 };
    if (before === 25) return { n: 25, m: 1 };
    if (before === 50) return { n: 25, m: 2 };
    if (before <= 60 && before % 3 === 0) return { n: before / 3, m: 3 };
    if (before <= 40 && before % 2 === 0) return { n: before / 2, m: 2 };
  }
  return targetFor(before, left) || (before > 60 ? T20 : { n: Math.min(20, before - 2 > 0 ? before - 2 : 1), m: 1 });
}

/** Streuung für ein Ziel: Doppel (inkl. Bull 50) mit `dsigma` – so lassen sich Scoring und Checkout-Quote getrennt einstellen. */
export const sigmaFor = (aim, sigma, dsigma = sigma) => (aim.m === 2 ? dsigma : sigma);

/** Nächster Bot-Dart im laufenden X01-Match. `dsigma` = Streuung auf Doppel (Standard: wie sigma). */
export function x01BotDart(m, sigma, r = Math.random, dsigma = sigma) {
  const before = X.curRem(m) - X.pendingSum(m), left = 3 - m.pending.length;
  const aim = X.curIn(m) ? x01Aim(before, left, m.opts.out) : { n: 20, m: 2 }; // Double In: erst aufs Doppel
  return throwAt(aim, sigmaFor(aim, sigma, dsigma), r);
}

/* ---------------- Partyspiele ---------------- */
/** Ziel eines Bots im Partyspiel. `pos` = Fortschritt bei Around the Clock (inkl. Treffer dieser Aufnahme). */
export function partyAim(m, pos = 0) {
  const round = G.round(m);
  if (m.game === 'highscore') return T20;
  if (m.game === 'shanghai') return { n: round + 1, m: 3 };
  if (m.game === 'halveit') {
    const t = G.HALF[round];
    if (typeof t === 'number') return { n: t, m: 3 };
    return t === 'D' ? { n: 20, m: 2 } : t === 'T' ? T20 : { n: 25, m: 2 };
  }
  if (m.game === 'atc') return pos >= 20 ? { n: 25, m: 1 } : { n: pos + 1, m: 1 };
  if (m.game === 'bobs27') return { n: G.BOB_TARGETS[round], m: 2 };
  if (m.game === 'baseball') return { n: round + 1, m: 3 };
  if (m.game === 'golf') return { n: round + 1, m: 2 };
  if (m.game === 'ninelives') return { n: Math.min(20, pos + 1), m: 1 };
  if (m.game === 'bermuda') { const t = G.BERMUDA[round]; return typeof t === 'number' ? { n: t, m: 3 } : t === 'D' ? { n: 20, m: 2 } : t === 'T' ? T20 : { n: 25, m: t === 'DB' ? 2 : 1 }; }
  if (m.game === 'hare') return { n: G.courseAt(pos + 1), m: 1 };
  if (m.game === 'ecricket') return G.ecState(m).next === 'bowl' ? { n: 25, m: 2 } : T20;
  if (m.game === 'dragon') return G.DRAGON[Math.min(pos, G.DRAGON.length - 1)];
  if (m.game === 'horse') return { n: G.horseNum(m, G.curSide(m)), m: 3 };
  return T20;
}
/** Gotcha/121: Ziel wie beim X01 auf den Rest (Gotcha ohne Doppelpflicht, 121 mit Double Out) */
function restAim(rest, left, out) { return rest > 60 || rest <= 0 ? T20 : x01Aim(rest, left, out); }

/** Wert einer Bot-Aufnahme im Partyspiel (wie ein Mensch ihn eintippen würde). */
export function partyValue(m, s, darts) {
  const round = G.round(m);
  if (m.game === 'highscore') return darts.reduce((a, d) => a + val(d), 0);
  if (m.game === 'shanghai') return darts.filter((d) => d.n === round + 1).reduce((a, d) => a + val(d), 0);
  if (m.game === 'halveit') {
    const t = G.HALF[round];
    const ok = (d) => (typeof t === 'number' ? d.n === t : t === 'D' ? d.m === 2 : t === 'T' ? d.m === 3 : d.n === 25);
    return darts.filter(ok).reduce((a, d) => a + val(d), 0);
  }
  if (m.game === 'bobs27') { const t = G.BOB_TARGETS[round]; return darts.filter((d) => d.n === t && d.m === 2).length; }
  if (m.game === 'baseball') return darts.filter((d) => d.n === round + 1).reduce((a, d) => a + d.m, 0);
  if (m.game === 'golf') { const d = darts[darts.length - 1], t = round + 1; return !d || d.n !== t ? 5 : d.m === 2 ? 1 : d.m === 3 ? 2 : 4; }
  if (m.game === 'gotcha') return darts.reduce((a, d) => a + val(d), 0);
  if (m.game === 'c121') { const r = c121Run(m, s, darts); return r.done ? darts.length : 0; }
  if (m.game === 'bermuda') {
    const t = G.BERMUDA[round];
    const ok = (d) => (typeof t === 'number' ? d.n === t : t === 'D' ? d.m === 2 : t === 'T' ? d.m === 3 : d.n === 25 && d.m === (t === 'DB' ? 2 : 1));
    return darts.filter(ok).reduce((a, d) => a + val(d), 0);
  }
  if (m.game === 'hare') { const st = G.hareState(m); let pos = st.pos[s], hits = 0; const max = s === st.h ? 20 - pos : st.gap;
    for (const d of darts) { if (hits >= max) break; if (d.n === G.courseAt(pos + 1)) { pos++; hits++; } } return hits; }
  if (m.game === 'ecricket') return G.ecState(m).next === 'bowl' ? darts.reduce((a, d) => a + (d.n === 25 ? d.m : 0), 0) : darts.reduce((a, d) => a + val(d), 0);
  if (m.game === 'fives' || m.game === 'ko' || m.game === 'beat' || m.game === 'century') return darts.reduce((a, d) => a + val(d), 0);
  if (m.game === 'dragon') { let pos = G.dragonPos(m, s), hits = 0;
    for (const d of darts) { if (pos >= G.DRAGON.length) break; const w = G.DRAGON[pos]; if (d.n === w.n && d.m === w.m) { pos++; hits++; } } return hits; }
  if (m.game === 'horse') { const k = G.horseNum(m, s); return darts.reduce((a, d) => a + (d.n === k ? d.m : 0), 0); }
  if (m.game === 'ninelives') {
    let pos = G.nlState(m, s).pos, hits = 0;
    for (const d of darts) { if (pos >= 20) break; if (d.n === pos + 1) { pos++; hits++; } }
    return hits;
  }
  if (m.game === 'atc') {
    let pos = G.atcPos(m, s), hits = 0;
    const total = G.atcTotal(m);
    for (const d of darts) {
      if (pos >= total) break;
      const want = pos >= 20 ? 25 : pos + 1;
      if (d.n === want) { pos++; hits++; }
    }
    return hits;
  }
  return 0;
}

/** Nächster Bot-Dart im Partyspiel; `darts` = bisherige Darts dieser Aufnahme. */
/** 121: Verlauf des Versuchs (9 Darts, Double Out) – Rest, geschafft, überworfen */
function c121Run(m, s, darts) {
  let rest = G.c121State(m, s).target;
  for (const d of darts) {
    const v = val(d), nr = rest - v;
    if (nr === 0 && d.m === 2) return { rest: 0, done: true, bust: false };
    if (nr < 2) return { rest, done: false, bust: true };
    rest = nr;
  }
  return { rest, done: false, bust: false };
}
export function partyBotDart(m, s, darts, sigma, r = Math.random, dsigma = sigma) {
  let pos = 0;
  if (m.game === 'atc') pos = G.atcPos(m, s) + partyValue(m, s, darts);
  if (m.game === 'ninelives') pos = G.nlState(m, s).pos + partyValue(m, s, darts);
  if (m.game === 'gotcha') { const rest = G.GOTCHA - G.gotchaScores(m)[s] - darts.reduce((a, d) => a + val(d), 0); const aim = restAim(rest, 3 - darts.length, 'single'); return throwAt(aim, sigmaFor(aim, sigma, dsigma), r); }
  if (m.game === 'c121') { const run = c121Run(m, s, darts); const aim = x01Aim(run.rest, 3 - (darts.length % 3), 'double'); return throwAt(aim, sigmaFor(aim, sigma, dsigma), r); }
  if (m.game === 'hare') pos = G.hareState(m).pos[s] + partyValue(m, s, darts);
  if (m.game === 'dragon') pos = G.dragonPos(m, s) + partyValue(m, s, darts);
  // Century / Fünfer: auf eine passende Restzahl zielen (wie ein Single-Out-Finish)
  const sum = darts.reduce((a, d) => a + val(d), 0), left = 3 - darts.length;
  const away = () => ({ ...segmentAt(0, 240), x: 0, y: 240 }); // Ziel erreicht: Rest-Darts bewusst daneben
  if (m.game === 'century') { const need = G.CENTURY - G.centuryState(m, s).cur - sum; if (need <= 0) return away(); const aim = need > 60 ? T20 : x01Aim(need, left, 'single'); return throwAt(aim, sigmaFor(aim, sigma, dsigma), r); }
  if (m.game === 'fives') { const need = 5 * (G.fivesTarget(m) - G.fivesScore(m, s)) - sum; if (need <= 0) return away(); const aim = need > 60 ? T20 : x01Aim(need, left, 'single'); return throwAt(aim, sigmaFor(aim, sigma, dsigma), r); }
  const aim = partyAim(m, pos);
  return throwAt(aim, sigmaFor(aim, sigma, dsigma), r);
}
/** Ist die Bot-Aufnahme fertig? (3 Darts oder Around the Clock geschafft) */
export function partyTurnDone(m, s, darts) {
  if (m.game === 'c121') { const run = c121Run(m, s, darts); return run.done || run.bust || darts.length >= 9; } // ein Versuch = bis zu 9 Darts
  if (darts.length >= 3) return true;
  if (m.game === 'atc') return G.atcPos(m, s) + partyValue(m, s, darts) >= G.atcTotal(m);
  if (m.game === 'ninelives') return G.nlState(m, s).pos + partyValue(m, s, darts) >= 20;
  if (m.game === 'gotcha') return G.gotchaScores(m)[s] + darts.reduce((a, d) => a + val(d), 0) >= G.GOTCHA;
  if (m.game === 'hare') { const st = G.hareState(m); return partyValue(m, s, darts) >= (s === st.h ? 20 - st.pos[s] : st.gap); }
  if (m.game === 'dragon') return G.dragonPos(m, s) + partyValue(m, s, darts) >= G.DRAGON.length;
  return false;
}
