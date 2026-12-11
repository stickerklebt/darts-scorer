/* Turniere gegen Bots: K.-o.-Feld mit 8, 16 oder 32 Teilnehmern in fünf Klassen (Ø unter 40 … alle Averages).
   Erste Ausbaustufe als Dummy: Matches werden ausgewürfelt (Leg für Leg nach Average-Abstand), noch kein echtes 501.
   Reine Logik ohne DOM (Tests: tests/tourney.test.mjs). Der Zustand liegt in S.tourney (nur auf diesem Gerät, kein Sync,
   zählt nicht in der Statistik). Teilnehmer werden über ihren Index in t.players angesprochen. */
import { BOTS } from '../shared/bots.js';

/** Average-Stufen: oben hoch (All, 80er …), unten tief (35er, 30er) */
export const CLASSES = [
  { id: 'all', name: 'All Average', short: 'All', cap: null, lo: 32 },
  { id: 'u80', name: '80er Average', short: '80er', cap: 80, lo: 77.5 },
  { id: 'u75', name: '75er Average', short: '75er', cap: 75, lo: 72.5 },
  { id: 'u70', name: '70er Average', short: '70er', cap: 70, lo: 67.5 },
  { id: 'u65', name: '65er Average', short: '65er', cap: 65, lo: 62.5 },
  { id: 'u60', name: '60er Average', short: '60er', cap: 60, lo: 57.5 },
  { id: 'u55', name: '55er Average', short: '55er', cap: 55, lo: 52.5 },
  { id: 'u50', name: '50er Average', short: '50er', cap: 50, lo: 47.5 },
  { id: 'u45', name: '45er Average', short: '45er', cap: 45, lo: 42.5 },
  { id: 'u40', name: '40er Average', short: '40er', cap: 40, lo: 37.5 },
  { id: 'u35', name: '35er Average', short: '35er', cap: 35, lo: 32.5 },
  { id: 'u30', name: '30er Average', short: '30er', cap: 30, lo: 27.5 },
];
/** Turnier-Modi für die quadratische Modus-Walze (ohne Master Out) */
export const MODES = [
  { id: '501', name: '501 Double Out', sub: 'Double Out', label: 'Double Out' },
  { id: 'cricket', name: 'Cricket', sub: 'Taktik' },
  { id: 'doublein', name: '501 Double In', sub: 'Double In', label: 'Double In' },
]; // 301 auf Wunsch entfernt (alte Turniere mit mode '301' spielen über modeOf als 501 weiter)
export const SIZES = [8, 16, 32];
export const classOf = (id) => CLASSES.find((c) => c.id === id) || CLASSES.find((c) => c.id === 'u40') || CLASSES[0];
export const modeOf = (id) => MODES.find((m) => m.id === id) || MODES[0];
export const capLabel = (c) => (c.cap ? `${c.cap}er Average` : 'All Average');
/** Durchschnitt der Klasse */
export const classMid = (c) => (c.cap ?? 62);

/** Kleiner Zufallsgenerator mit Startwert (gleiche Auslosung bei gleichem seed) */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = (arr, rnd) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const round1 = (x) => Math.round(x * 10) / 10;

/* Turnier-Bots zum Auffüllen: erfundene Namen (keine Promis/Marken), Average passend zur Klasse */
const FIRST = ['Henrik', 'Greta', 'Jupp', 'Mats', 'Ida', 'Bodo', 'Lene', 'Fiete', 'Wanda', 'Rune', 'Tilda', 'Hannes', 'Elke', 'Piet', 'Svea',
  'Konrad', 'Malte', 'Frauke', 'Ole', 'Hedda', 'Kuno', 'Marit', 'Enno', 'Britt', 'Tjark', 'Alma', 'Gesche', 'Sönke', 'Wiebke', 'Arne', 'Ronja', 'Theo'];
const LAST = ['Eisenhand', 'vom Hafen', 'Kreidefinger', 'Flinkhand', 'vom Deich', 'Dreifach', 'Steinwurf', 'Nordlicht', 'Grauwolf', 'Kupferkopf',
  'Sturmauge', 'Ruhepuls', 'Langarm', 'Funkenflug', 'Bullauge', 'Krähenfeld', 'Mühlstein', 'Weitblick', 'Hammerschlag', 'Silberstreif'];

/** Reihenfolge der Setzplätze im Baum (1 gegen n, die Besten treffen sich erst spät): 8 → 1 8 4 5 2 7 3 6 */
export function seedOrder(n) {
  let order = [1, 2];
  while (order.length < n) order = order.flatMap((s) => [s, order.length * 2 + 1 - s]);
  return order;
}
export const roundCount = (size) => Math.round(Math.log2(size));
/** Legs je Runde steigend wie im Profi-Turnier: frühe Runden First to 2, Viertelfinale 3, Halbfinale 4, Finale 5 */
export const legsFor = (r, rounds) => [5, 4, 3][rounds - 1 - r] ?? 2;
export function roundName(r, rounds) {
  const k = rounds - 1 - r;
  return ['Finale', 'Halbfinale', 'Viertelfinale', 'Achtelfinale'][k] ?? `${r + 1}. Runde`;
}

/**
 * Neues Turnier auslosen.
 * me = { id, name, avg } (avg = eigener 501-Average oder null), seed = Startwert der Auslosung.
 * Feld: bekannte Bots der Klasse (zufällig gezogen, falls mehr als Plätze) + Turnier-Bots bis zur Feldgröße.
 * Gesetzt wird nach Average (ohne eigenen Average zählt die Klassenmitte).
 */
export function newTourney({ cls, mode = '501', size = 32, me, seed = Date.now() }) {
  const c = classOf(cls), md = modeOf(mode), rnd = rng(seed);
  if (!SIZES.includes(size)) size = 32;
  // Bots spielen im Bereich [cap - 2.5, cap + 2.5] (z. B. 35er → 32,5 bis 37,5); bei All Average 32..98
  const lo = c.cap === null ? 32 : c.cap - 2.5;
  const hi = c.cap === null ? 98 : c.cap + 2.5;
  const randAvg = () => round1(lo + rnd() * (hi - lo));
  const known = shuffle(BOTS, rnd).slice(0, Math.min(BOTS.length, size - 1))
    .map((b) => ({ id: b.id, name: b.name, avg: randAvg(), bot: true }));
  const used = new Set(known.map((p) => p.name));
  const fill = [];
  while (known.length + fill.length < size - 1) {
    const name = `${FIRST[Math.floor(rnd() * FIRST.length)]} ${LAST[Math.floor(rnd() * LAST.length)]}`;
    if (used.has(name)) continue;
    used.add(name);
    fill.push({ id: `tb-${fill.length}`, name, avg: randAvg(), bot: true, extra: true });
  }
  const players = [{ id: me.id, name: me.name, avg: me.avg ?? null, me: true }, ...known, ...fill];
  const rankAvg = (p) => p.avg ?? classMid(c);
  const ranked = players.map((p, i) => i).sort((a, b) => rankAvg(players[b]) - rankAvg(players[a]) || a - b);
  ranked.forEach((pi, k) => { players[pi].seed = k + 1; });
  const bySeed = (s) => ranked[s - 1];
  const order = seedOrder(size);
  const R = roundCount(size);
  const rounds = Array.from({ length: R }, (_, r) => Array.from({ length: size >> (r + 1) }, () => ({ a: null, b: null, w: null })));
  rounds[0].forEach((m, i) => { m.a = bySeed(order[2 * i]); m.b = bySeed(order[2 * i + 1]); });
  return { id: `t${seed}`, cls: c.id, mode: md.id, size, seed, startedAt: Date.now(), players, rounds, cur: 0, done: false, champion: null };
}

/** Normalverteilter Zufall (Box-Muller) */
const gauss = (rnd) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());

/** Ein Match auswürfeln: jedes Leg gewinnt A mit p = logistisch(Average-Abstand / 8), bis einer ft Legs hat.
    Match-Average = eigener Average ± Schwankung. */
export function simMatch(pa, pb, ft, rnd = Math.random) {
  const A = pa.avg ?? 50, B = pb.avg ?? 50;
  const p = 1 / (1 + Math.exp(-(A - B) / 8));
  let sa = 0, sb = 0;
  while (sa < ft && sb < ft) { if (rnd() < p) sa++; else sb++; }
  const ma = round1(Math.min(120, Math.max(15, A + gauss(rnd) * 4)));
  const mb = round1(Math.min(120, Math.max(15, B + gauss(rnd) * 4)));
  return { sa, sb, w: sa > sb ? 0 : 1, ma, mb };
}

/** Die laufende Runde komplett ausspielen (auch das eigene Match) und die Sieger in die nächste Runde setzen. */
export function playRound(t, rnd = Math.random) {
  if (t.done) return t;
  const R = t.rounds.length, ft = legsFor(t.cur, R);
  t.rounds[t.cur].forEach((m, i) => {
    if (m.w === null) Object.assign(m, simMatch(t.players[m.a], t.players[m.b], ft, rnd));
    const win = m.w === 0 ? m.a : m.b;
    if (t.cur < R - 1) { const n = t.rounds[t.cur + 1][i >> 1]; if (i % 2 === 0) n.a = win; else n.b = win; }
    else { t.champion = win; t.done = true; }
  });
  if (!t.done) t.cur++;
  return t;
}
/** Echtes gespieltes Match-Ergebnis in das laufende Turnier eintragen und die restliche Runde ausspielen. */
export function recordMyMatch(t, { my, their, myAvg = null, oppAvg = null, won }, rnd = Math.random) {
  if (!t || t.done) return t;
  const me = meIndex(t), m = myMatch(t);
  if (!m) return t;
  const mine = m.a === me;
  m.sa = mine ? my : their;
  m.sb = mine ? their : my;
  m.w = won ? (mine ? 0 : 1) : (mine ? 1 : 0);
  m.ma = mine ? (myAvg ?? t.players[me].avg ?? 50) : (oppAvg ?? t.players[m.a].avg ?? 50);
  m.mb = mine ? (oppAvg ?? t.players[m.b].avg ?? 50) : (myAvg ?? t.players[me].avg ?? 50);
  return playRound(t, rnd);
}
/** Bis zum Sieger durchspielen (wenn man selbst raus ist) */
export function playToEnd(t, rnd = Math.random) { while (!t.done) playRound(t, rnd); return t; }

export const meIndex = (t) => t.players.findIndex((p) => p.me);
const winnerOf = (m) => (m.w === null ? null : m.w === 0 ? m.a : m.b);
/** Eigenes Match der laufenden Runde (oder null, wenn ausgeschieden/fertig) */
export function myMatch(t) {
  const me = meIndex(t);
  if (t.done) return null;
  return t.rounds[t.cur].find((m) => (m.a === me || m.b === me) && m.w === null) || null;
}
/** Eigener Weg: alle gespielten Matches mit Gegner, Stand aus eigener Sicht und Ergebnis */
export function myPath(t) {
  const me = meIndex(t), R = t.rounds.length, out = [];
  t.rounds.forEach((ms, r) => ms.forEach((m) => {
    if (m.w === null || (m.a !== me && m.b !== me)) return;
    const mine = m.a === me;
    out.push({ r, round: roundName(r, R), opp: t.players[mine ? m.b : m.a], my: mine ? m.sa : m.sb, their: mine ? m.sb : m.sa, won: winnerOf(m) === me, avg: mine ? m.ma : m.mb });
  }));
  return out;
}
/** Stand aus eigener Sicht: 'alive' (noch dabei) · 'out' (ausgeschieden, Turnier läuft) · 'champion' · 'finished' (raus, Turnier vorbei) */
export function myStatus(t) {
  const me = meIndex(t);
  if (t.done) return t.champion === me ? 'champion' : 'finished';
  return myMatch(t) ? 'alive' : 'out';
}
/** Runde, in der man ausgeschieden ist (Name), sonst null */
export function outRound(t) {
  const lost = myPath(t).find((x) => !x.won);
  return lost ? lost.round : null;
}
