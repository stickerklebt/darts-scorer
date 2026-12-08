/* Statistik – wird immer aus den gespeicherten Matches berechnet. Reine Funktionen ohne DOM.
   Grundlage: nur abgeschlossene X01-Matches mit Start 501. */
import { isDoubleAttempt, attemptField, hitsField, label, route } from './checkout.js';

export const is501 = (m) => m.game === 'x01' && m.opts.start === 501 && m.done;
/** Welche X01-Modi zählen in der Statistik? Standard nur 501 (Einstellung: lange auf „Stats“ drücken). Schlüssel: Startwert,
    mit Double In „-di“ (z. B. '301', '301-di'). Die Freundes-Statistik auf dem Server nutzt immer den Standard. */
export const DEFAULT_MODES = ['501'];
let MODES = DEFAULT_MODES;
// Single Out zählt nie als 501 – eigener Modus (nur über „Partyspiele mitzählen“ in der Statistik)
export const modeKey = (m) => (m.game === 'x01' ? `${m.opts.start}${m.opts.in === 'double' ? '-di' : ''}${m.opts.out === 'single' ? '-so' : ''}` : m.game);
export const modeLabel = (k) => k.replace(/-so$/, ' · Single Out').replace(/-di/, ' · Double In');
export function setStatsModes(list) { MODES = Array.isArray(list) && list.length ? list : DEFAULT_MODES; }
export const statsModes = () => MODES;
export const inStats = (m) => m.game === 'x01' && m.done && MODES.includes(modeKey(m));
/** Alle X01-Modi, die ein Spieler in seinen fertigen Spielen hat (501 immer), sortiert */
export function availableModes(matches, pid) {
  const set = new Set(DEFAULT_MODES);
  for (const m of matches) if (m.game === 'x01' && m.done && m.playerIds?.includes(pid)) set.add(modeKey(m));
  return [...set].sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));
}
const DAY = 864e5;
export const PERIODS = { '7d': 7 * DAY, '30d': 30 * DAY, '1y': 365 * DAY, all: Infinity };

/** 501-Matches eines Profils, optional im Zeitraum (period-Key aus PERIODS). */
export function matchesOf(matches, pid, period = 'all', now = Date.now()) {
  const span = PERIODS[period] ?? Infinity;
  return matches.filter((m) => inStats(m) && m.playerIds.includes(pid) && now - (m.endedAt ?? m.startedAt) <= span);
}

/** Alle Aufnahmen, die dieses Profil selbst geworfen hat. */
export const turnsOf = (m, pid) => m.legs.flatMap((l) => l.turns.filter((t) => t.pid === pid));
const sideOf = (m, pid) => m.sides.findIndex((s) => s.includes(pid));

/** Doppelversuche (nur Double Out): jeder Dart mit Rest gerade 2–40 oder 50.
    outcomes[Feld][getroffen] = Anzahl: was bei Versuchen auf dieses Doppel wirklich getroffen wurde (auch bei Bust). */
export function doubleAttempts(matches, pid) {
  const fields = {}, outcomes = {};
  let attempts = 0, hits = 0;
  for (const m of matches) {
    if (m.opts.out !== 'double') continue;
    for (const t of turnsOf(m, pid)) {
      for (const th of t.throws || []) {
        if (!isDoubleAttempt(th.before)) continue;
        const f = attemptField(th.before), key = label(f), hit = hitsField(th, f);
        attempts++; if (hit) hits++;
        fields[key] ??= { attempts: 0, hits: 0 };
        fields[key].attempts++; if (hit) fields[key].hits++;
        const got = label(th);
        outcomes[key] ??= {};
        outcomes[key][got] = (outcomes[key][got] ?? 0) + 1;
      }
    }
  }
  return { attempts, hits, rate: attempts ? hits / attempts : null, fields, outcomes };
}

/** Grundkennzahlen eines Profils. */
export function overview(matches, pid, period = 'all', now = Date.now()) {
  const ms = matchesOf(matches, pid, period, now);
  let pts = 0, darts = 0, wins = 0, legsWon = 0, legsTotal = 0, versus = 0;
  for (const m of ms) {
    const s = sideOf(m, pid);
    for (const t of turnsOf(m, pid)) { pts += t.score; darts += t.darts; }
    if (m.sides.length > 1) { versus++; if (m.winners?.includes(s)) wins++; } // Solo = Training, kein Sieg
    for (const l of m.legs) { if (l.winner === undefined) continue; legsTotal++; if (l.winner === s) legsWon++; }
  }
  return {
    matches: ms.length, wins, winRate: versus ? wins / versus : null,
    points: pts, darts, avg: darts ? (pts / darts) * 3 : null, legsWon, legsTotal,
    doubles: doubleAttempts(ms, pid),
  };
}

/* ---------------- Vollständige Statistik eines Profils ---------------- */
export const BUCKETS = [['0–19', 0, 19], ['20–39', 20, 39], ['40–59', 40, 59], ['60–79', 60, 79], ['80–99', 80, 99], ['100–139', 100, 139], ['140–179', 140, 179], ['180', 180, 180]];
// Checkout-Quote nach Rest in 20er-Schritten (bis 40 zusammen, oben 161–170)
/** Steht nach diesem Dart ein Doppel (2–40 gerade oder Bull)? before = Rest vor dem Dart */
const isDblRem = (v) => v === 50 || (v >= 2 && v <= 40 && v % 2 === 0);
export function isSetUp(th) {
  if (!th || th.before == null || th.x) return false;
  return isDblRem(th.before - th.n * th.m);
}
export const RANGES = [['2–40', 2, 40], ['41–60', 41, 60], ['61–80', 61, 80], ['81–100', 81, 100], ['101–120', 101, 120], ['121–140', 121, 140], ['141–160', 141, 160], ['161–170', 161, 170]];
const when = (m) => m.endedAt ?? m.startedAt;
const byScoreThenDate = (a, b) => b.score - a.score || b.date - a.date;

/** Gleitender Durchschnitt über `w` Werte (null-Werte werden übersprungen). */
export function movingAvg(values, w = 5) {
  return values.map((_, i) => {
    const win = values.slice(Math.max(0, i - w + 1), i + 1).filter((v) => v !== null);
    return win.length ? win.reduce((a, b) => a + b, 0) / win.length : null;
  });
}

export function fullStats(matches, pid, period = 'all', now = Date.now()) {
  const ms = matchesOf(matches, pid, period, now).slice().sort((a, b) => when(a) - when(b));
  let pts = 0, darts = 0, f9p = 0, f9d = 0, wins = 0, legsWon = 0, legsTotal = 0, turns = 0, busts = 0, versus = 0;
  let streak = 0, bestStreak = 0, bestMatchAvg = null, nine = 0, le15 = 0;
  const counts = { t180: 0, t140: 0, t100: 0, t60: 0 };
  const buckets = BUCKETS.map(() => 0);
  const ranges = RANGES.map(() => ({ chances: 0, hits: 0, setups: 0, setTries: 0, setHits: 0 })); // setups: gecheckt oder Doppel gestellt (am Ende bzw. nach Dart 1/2)
  const setup = { tries: 0, hits: 0 };
  const top = [], cos = [], legDarts = [], favourite = {}, series = [], list = [], spots = {}; // spots: genaue Trefferstellen im Doppel (throw.spot)
  let bestLegRef = null, bestAvgRef = null, t180Ref = null; // t180Ref: die letzte 180 (Karte „180er“ antippen → Match)

  for (const m of ms) {
    const solo = m.sides.length === 1; // gegen sich selbst = Training: zählt weder als Sieg noch als Niederlage
    const s = sideOf(m, pid), won = !solo && !!m.winners?.includes(s), date = when(m);
    const opp = m.sides.filter((_, i) => i !== s).flat();
    let mp = 0, md = 0, m9p = 0, m9d = 0;
    for (const [li, l] of m.legs.entries()) {
      if (l.winner !== undefined) {
        legsTotal++;
        if (l.winner === s) {
          legsWon++;
          const d = l.turns.filter((t) => t.s === s).reduce((a, t) => a + t.darts, 0);
          if (!legDarts.length || d < Math.min(...legDarts)) bestLegRef = { mid: m.id, li };
          legDarts.push(d); if (d <= 9) nine++; if (d <= 15) le15++;
        }
      }
      let n = 0;
      for (const [ti, t] of l.turns.entries()) {
        if (t.pid !== pid) continue;
        turns++; pts += t.score; darts += t.darts; mp += t.score; md += t.darts;
        if (n < 3) { f9p += t.score; f9d += t.darts; m9p += t.score; m9d += t.darts; }
        n++;
        if (t.bust) busts++;
        const sc = t.score;
        if (sc === 180) { counts.t180++; if (!t180Ref || date >= t180Ref.date) t180Ref = { mid: m.id, li, ti, date }; } else if (sc >= 140) counts.t140++; else if (sc >= 100) counts.t100++; else if (sc >= 60) counts.t60++;
        // Verteilung nur aus dem Scoring (Rest vor der Aufnahme über 170) – im Checkout-Bereich wirft man bewusst kleine Zahlen
        if (t.startRem > 170) buckets[BUCKETS.findIndex(([, lo, hi]) => sc >= lo && sc <= hi)]++;
        top.push({ score: sc, date, opp, mid: m.id, li, ti });
        if (t.out) {
          cos.push({ score: sc, date, opp, darts: t.darts, mid: m.id, li, ti });
          const last = t.throws?.[t.throws.length - 1];
          if (last) { const k = label(last); favourite[k] = (favourite[k] || 0) + 1; if (last.spot) (spots[k] ||= []).push(last.spot); }
        }
        // Doppel stellen: Aufnahme ab 61 Rest (checkbar) – bleibt nach dem 1. oder 2. Dart ein Doppel stehen (2–40 gerade oder 50)?
        if (m.opts.out === 'double' && t.startRem > 40 && route(t.startRem, 3) && t.throws?.length) {
          const ok = t.throws.slice(0, 2).some((th) => isSetUp(th)) ? 1 : 0;
          if (t.startRem >= 61) { setup.tries++; setup.hits += ok; }
          const si = RANGES.findIndex(([, lo, hi]) => t.startRem >= lo && t.startRem <= hi);
          ranges[si].setTries++; ranges[si].setHits += ok;
        }
        if (m.opts.out === 'double' && route(t.startRem, 3)) {
          const ri = RANGES.findIndex(([, lo, hi]) => t.startRem >= lo && t.startRem <= hi);
          ranges[ri].chances++;
          if (t.out) ranges[ri].hits++;
          const after = t.bust ? t.startRem : t.startRem - t.score;
          const reachedDbl = !!t.out || (!t.bust && isDblRem(after)) || (t.throws?.some((th) => isSetUp(th)) ?? false);
          if (reachedDbl) ranges[ri].setups++;
        }
      }
    }
    const mAvg = md ? (mp / md) * 3 : null;
    if (mAvg !== null && (bestMatchAvg === null || mAvg > bestMatchAvg)) { bestMatchAvg = mAvg; bestAvgRef = { mid: m.id }; }
    const dbl = doubleAttempts([m], pid);
    series.push({ id: m.id, date, avg: mAvg, f9: m9d ? (m9p / m9d) * 3 : null, dbl: dbl.attempts ? dbl.hits / dbl.attempts : null, dh: dbl.hits, da: dbl.attempts, pts: mp, darts: md, p9: m9p, d9: m9d, won, solo });
    if (!solo) { versus++; if (won) { wins++; streak++; bestStreak = Math.max(bestStreak, streak); } else streak = 0; }
    const result = m.opts.mode === 'sets'
      ? m.sides.map((_, i) => setsOf(m, i)).join(' : ') + ' Sets'
      : m.sides.map((_, i) => m.legs.filter((l) => l.winner === i).length).join(' : ') + ' Legs';
    list.push({ id: m.id, date, opp, won, solo, avg: mAvg, result, side: s });
  }
  const doubles = doubleAttempts(ms, pid);
  const fav = Object.entries(favourite).sort((a, b) => b[1] - a[1])[0] || null;
  return {
    matches: ms.length, wins, winRate: versus ? wins / versus : null, bestStreak,
    avg: darts ? (pts / darts) * 3 : null, bestMatchAvg, f9: f9d ? (f9p / f9d) * 3 : null,
    legsWon, legsTotal, darts, points: pts, turns,
    top5: top.sort(byScoreThenDate).slice(0, 5), counts, perTurn: turns ? pts / turns : null, bustRate: turns ? busts / turns : null,
    highestCo: cos.length ? Math.max(...cos.map((c) => c.score)) : null, topCo: cos.slice().sort(byScoreThenDate).slice(0, 10),
    setup: { ...setup, rate: setup.tries ? setup.hits / setup.tries : null },
    doubles, ranges: RANGES.map(([name], i) => ({
      name, ...ranges[i],
      rate: ranges[i].chances ? ranges[i].hits / ranges[i].chances : null,
      setupRate: ranges[i].chances ? ranges[i].setups / ranges[i].chances : null,
    })),
    favourite: fav ? { field: fav[0], count: fav[1] } : null,
    dartsPerCheckout: doubles.hits ? doubles.attempts / doubles.hits : null,
    bestLeg: legDarts.length ? Math.min(...legDarts) : null, avgLegDarts: legDarts.length ? legDarts.reduce((a, b) => a + b, 0) / legDarts.length : null,
    nine, le15, buckets, series, spots, list: list.reverse(), bestLegRef, bestAvgRef, t180Ref,
  };
}
function setsOf(m, s) {
  const sets = new Set(m.legs.map((l) => l.set));
  let c = 0;
  for (const k of sets) if (m.legs.filter((l) => l.set === k && l.winner === s).length >= 3) c++;
  return c;
}

/* ---------------- Doppelfelder relativ zur eigenen Gesamtquote ---------------- */
export const MIN_ATTEMPTS = 30; // erst ab 30 Versuchen (kleine Stichproben täuschen, z. B. D7 4/11) bewertet (Farbe, Top 3, Lieblingsdoppel, „Beste zuerst“)
/** Stufen nach Verhältnis Feldquote / eigene Gesamtquote */
export const TIERS = [
  { k: 'great', min: 1.5, label: 'deutlich besser (ab 1,5×)' },
  { k: 'good', min: 1.15, label: 'besser' },
  { k: 'avg', min: 0.85, label: 'etwa deine Quote' },
  { k: 'weak', min: 0.5, label: 'schwächer' },
  { k: 'bad', min: -Infinity, label: 'deutlich schwächer (unter 0,5×)' },
];
/** Stufe eines Doppels – oder null bei zu wenigen Versuchen (unter 5). */
export function doubleTier(hits, attempts, overall) {
  if (attempts < MIN_ATTEMPTS || overall === null || overall === undefined) return null;
  const rate = hits / attempts;
  const ratio = overall > 0 ? rate / overall : rate > 0 ? Infinity : 1;
  return TIERS.find((t) => ratio >= t.min).k;
}
/** Für jedes Feld: { tier, top } – top = Platz 1–3 der besten Doppel (nur mit genug Versuchen und mind. einem Treffer). */
/** Fehlwürfe auf ein Doppel: „inside“ = irgendwo ins Board (nur nicht das Doppel), „outside“ = daneben (0). Anteile an den Fehlwürfen. */
/** Genaue Trefferstellen (throw.spot) der Checkout-Darts eines Spielers in beliebigen Matches – z. B. auch im laufenden Spiel */
export function spotsIn(matches, pid) {
  const out = {};
  for (const m of matches) {
    if (!m || m.game !== 'x01') continue;
    for (const l of m.legs || []) for (const t of l.turns) {
      const last = t.pid === pid && t.out ? t.throws?.[t.throws.length - 1] : null;
      if (last?.spot) (out[label(last)] ||= []).push(last.spot);
    }
  }
  return out;
}

export function doubleSides(doubles, key) {
  const f = doubles.fields[key], o = doubles.outcomes?.[key] || {};
  if (!f) return null;
  const misses = f.attempts - f.hits, outside = o.Miss || 0, inside = Math.max(0, misses - outside);
  return { misses, inside, outside, insideRate: misses ? inside / misses : null, outsideRate: misses ? outside / misses : null };
}

/** Die häufigsten Fehlwürfe auf ein Doppel: [{ field, count, rate }] (rate = Anteil an allen Versuchen), höchstens n. */
export function doubleMisses(doubles, key, n = 3) {
  const f = doubles.fields[key], o = doubles.outcomes?.[key];
  if (!f || !o) return [];
  return Object.entries(o).filter(([k]) => k !== key)
    .map(([field, count]) => ({ field, count, rate: count / f.attempts }))
    .sort((a, b) => b.count - a.count || a.field.localeCompare(b.field)).slice(0, n);
}

export function doubleRating(doubles) {
  const out = {};
  const ok = Object.entries(doubles.fields).filter(([, f]) => f.attempts >= MIN_ATTEMPTS && f.hits > 0)
    .sort((a, b) => b[1].hits / b[1].attempts - a[1].hits / a[1].attempts || b[1].attempts - a[1].attempts);
  const top = new Map(ok.slice(0, 3).map(([k], i) => [k, i + 1]));
  const ov = doubles.rate;
  for (const [k, f] of Object.entries(doubles.fields)) {
    const ok = f.attempts >= MIN_ATTEMPTS && ov !== null && ov !== undefined;
    const ratio = ok ? (ov > 0 ? f.hits / f.attempts / ov : f.hits ? 3 : 1) : null; // Quote relativ zur eigenen Gesamtquote (Farbverlauf)
    out[k] = { tier: doubleTier(f.hits, f.attempts, doubles.rate), top: top.get(k) ?? null, ratio };
  }
  return out;
}

/* ---------------- Schnellwahl: häufigste eigene Scores der letzten Aufnahmen ---------------- */
export const QUICK_MIN_TURNS = 30;
export const QUICK_WINDOW = 50;
/**
 * Häufigste Scores eines Spielers aus Summen-Eingaben (X01 ohne Busts und nur außerhalb des Checkout-Bereichs,
 * also Rest vor der Aufnahme über 170; Highscore), über die gespeicherten Matches plus das laufende.
 * Gezählt werden nur die letzten 50 solcher Aufnahmen; erst ab 30 davon erscheinen die 8 häufigsten, sortiert nach Wert.
 */
export function quickScores(matches, pid, current = null, n = 8) {
  const all = current && !matches.some((m) => m.id === current.id) ? [...matches, current] : matches;
  const ordered = all.slice().sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0));
  const seq = [];
  for (const m of ordered) {
    if (m.game === 'x01') {
      for (const l of m.legs) for (const t of l.turns) {
        if (t.pid !== pid || t.input !== 'sum' || t.bust) continue;
        if (typeof t.startRem === 'number' && t.startRem <= 170) continue; // Checkout-Bereich zählt nicht
        seq.push(t.score);
      }
    } else if (m.game === 'highscore') {
      for (const t of m.turns) if (t.pid === pid && !t.throws) seq.push(t.v);
    }
  }
  const recent = seq.slice(-QUICK_WINDOW);
  if (recent.length < QUICK_MIN_TURNS) return [];
  const count = new Map();
  for (const v of recent) count.set(v, (count.get(v) || 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]).slice(0, n).map(([v]) => v).sort((a, b) => a - b);
}

/* ---------------- Leg im Detail: Kennzahlen je Seite + jede Aufnahme mit den geworfenen Darts ---------------- */
/**
 * Ein Leg eines X01-Matches, aufgeschlüsselt. `pid` bestimmt, welche Seite zuerst kommt.
 * Je Seite: Kennzahlen (Ø, Darts, Aufnahmen, höchste, 100+/140+/180, First 9, Checkout) und alle Aufnahmen
 * { i (Index im Leg), pid, startRem, score, darts, bust, out, rest, throws: ['T20','S5',…] oder null bei Summen-Eingabe }.
 */
export function legDetail(m, li, pid) {
  const l = m.legs[li];
  if (!l) return null;
  const mine = Math.max(0, sideOf(m, pid));
  const order = m.sides.map((_, s) => s).sort((a, b) => (a === mine ? -1 : a) - (b === mine ? -1 : b));
  const sides = order.map((s) => {
    const turns = [];
    l.turns.forEach((t, i) => {
      if (t.s !== s) return;
      turns.push({
        i, pid: t.pid, startRem: t.startRem, score: t.score, darts: t.darts, bust: !!t.bust, out: !!t.out,
        rest: t.bust ? t.startRem : t.startRem - t.score, throws: t.throws ? t.throws.map(label) : null,
      });
    });
    const pts = turns.reduce((a, t) => a + t.score, 0), darts = turns.reduce((a, t) => a + t.darts, 0);
    const f9 = turns.slice(0, 3);
    const f9d = f9.reduce((a, t) => a + t.darts, 0);
    const co = turns.find((t) => t.out);
    return {
      s, won: l.winner === s, turns, darts, pts,
      avg: darts ? (pts / darts) * 3 : null,
      f9: f9d ? (f9.reduce((a, t) => a + t.score, 0) / f9d) * 3 : null,
      high: turns.reduce((a, t) => Math.max(a, t.score), 0),
      t100: turns.filter((t) => t.score >= 100 && t.score < 140).length,
      t140: turns.filter((t) => t.score >= 140 && t.score < 180).length,
      t180: turns.filter((t) => t.score === 180).length,
      checkout: co ? co.score : null, busts: turns.filter((t) => t.bust).length,
    };
  });
  return { li, no: li + 1, set: l.set, winner: l.winner, starter: l.starter, finished: l.winner !== undefined, mine, sides };
}

/* ---------------- High Finish: wie oft sitzt der 1., 2., 3. Dart? ----------------
   Checkout-Versuch = Aufnahme, die bei Rest 101–170 mit einem möglichen 3-Dart-Finish beginnt (Double Out, Dart für Dart erfasst).
   Ein Dart gilt als getroffen, wenn das Finish danach mit den übrigen Darts noch möglich ist (142: T20 oder T19 lassen 82/85 –
   beides noch mit 2 Darts checkbar; 105: eine 5 lässt 100 – auch getroffen). Der 3. Dart ist getroffen, wenn das Leg aus ist.
   Wer einen Dart nicht trifft, kann danach keinen mehr treffen: Dart 2 zählt nur nach getroffenem Dart 1, Dart 3 nur nach Dart 2.
   Quote je Dart = getroffen / Versuche mit diesem Dart. */
export const HF_MIN = 101, HF_MAX = 170;
/** darts = 3: Aufnahmen ab Rest 101–170 mit 3-Dart-Finish. darts = 2: 2-Dart-Finishes – Aufnahmen ab Rest 61–110, die der Checkout-Weg
    mit 2 Darts spielt (1. Dart getroffen = mit einem Dart noch checkbar, 2. Dart = aus). */
export function finishOdds(matches, pid, darts = 3) {
  if (darts === 2) return finishOdds2(matches, pid);
  const tries = [0, 0, 0], hits = [0, 0, 0];
  for (const m of matches) {
    if (!m || m.game !== 'x01' || m.opts?.out !== 'double') continue;
    for (const l of m.legs || []) for (const t of l.turns) {
      if (t.pid !== pid || !t.throws?.length || t.input !== 'darts') continue;
      let rem = t.startRem;
      if (!(rem >= HF_MIN && rem <= HF_MAX) || !route(rem, 3)) continue;
      for (let k = 0; k < 3 && k < t.throws.length; k++) {
        const d = t.throws[k], after = rem - d.n * d.m;
        tries[k]++;
        const ok = k === 2 ? after === 0 && d.m === 2 : after >= 2 && !!route(after, 2 - k);
        if (!ok) break;
        hits[k]++; rem = after;
      }
    }
  }
  return [0, 1, 2].map((k) => ({ tries: tries[k], hits: hits[k], rate: tries[k] ? hits[k] / tries[k] : null }));
}

function finishOdds2(matches, pid) {
  const tries = [0, 0], hits = [0, 0];
  for (const m of matches) {
    if (!m || m.game !== 'x01' || m.opts?.out !== 'double') continue;
    for (const l of m.legs || []) for (const t of l.turns) {
      if (t.pid !== pid || !t.throws?.length || t.input !== 'darts') continue;
      let rem = t.startRem;
      if (!(rem >= 61 && rem <= 110) || route(rem, 3)?.length !== 2) continue;
      for (let k = 0; k < 2 && k < t.throws.length; k++) {
        const d = t.throws[k], after = rem - d.n * d.m;
        tries[k]++;
        const ok = k === 1 ? after === 0 && d.m === 2 : after >= 2 && !!route(after, 1);
        if (!ok) break;
        hits[k]++; rem = after;
      }
    }
  }
  return [0, 1].map((k) => ({ tries: tries[k], hits: hits[k], rate: tries[k] ? hits[k] / tries[k] : null }));
}

/* ---------------- Unter „Quote nach Bereich“: Break, zuerst im Finish / Comeback, meistgetroffenes Triple im Finish ----------------
   Finish-Bereich = Rest ≤ 170 nach einer Aufnahme. Nur Legs mit Gegner und Sieger. */
export function finishExtras(matches, pid) {
  const br = { tries: 0, hits: 0 }, first = { tries: 0, hits: 0 }, back = { tries: 0, hits: 0 }, triples = {};
  for (const m of matches) {
    if (!m || m.game !== 'x01') continue;
    const s = m.sides.findIndex((sd) => sd.includes(pid));
    if (s < 0) continue;
    for (const l of m.legs || []) {
      for (const t of l.turns) if (t.pid === pid) for (const d of t.throws || []) if (d.m === 3 && d.n > 0 && d.before !== null && d.before <= 170) triples[`T${d.n}`] = (triples[`T${d.n}`] || 0) + 1;
      if (m.sides.length < 2 || l.winner === undefined) continue;
      if (l.starter !== s) { br.tries++; if (l.winner === s) br.hits++; }
      const rem = m.sides.map(() => m.opts.start);
      let firstSide = null;
      for (const t of l.turns) { rem[t.s] -= t.score; if (firstSide === null && rem[t.s] <= 170) firstSide = t.s; }
      if (firstSide === null) continue;
      const box = firstSide === s ? first : back;
      box.tries++; if (l.winner === s) box.hits++;
    }
  }
  const rate = (x) => ({ ...x, rate: x.tries ? x.hits / x.tries : null });
  const top = Object.entries(triples).sort((a, b) => b[1] - a[1])[0];
  return { brk: rate(br), first: rate(first), comeback: rate(back), triple: top ? { k: top[0], n: top[1] } : null };
}

/** Beim wievielten Versuch im Leg sitzt dieses Doppel? Je Treffer die Zahl der Darts auf genau dieses Doppel im Leg (inkl. Treffer). */
export function doubleTriesToHit(matches, pid, key) {
  const out = [];
  for (const m of matches) {
    if (!m || m.game !== 'x01' || m.opts?.out !== 'double') continue;
    for (const l of m.legs || []) {
      let n = 0;
      for (const t of l.turns) {
        if (t.pid !== pid) continue;
        for (const d of t.throws || []) {
          if (!isDoubleAttempt(d.before)) continue;
          const f = attemptField(d.before);
          if (label(f) !== key) continue;
          n++;
          if (hitsField(d, f)) { out.push(n); n = 0; }
        }
      }
    }
  }
  return out;
}
