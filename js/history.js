/* Spielhistorie: alle abgeschlossenen Spiele (jeder Modus) als Liste, Löschen einzelner Spiele.
   Reine Funktionen ohne DOM. Gelöschte Spiele verschwinden aus S.matches – damit aus jeder Statistik (die immer aus
   S.matches berechnet wird) und per Sync auch vom Server (Konto, andere Geräte, Freundes-Statistik). */
import * as X from './x01.js';
import * as G from './party.js';
import { dartEngine } from './engines.js';
import * as C from './cricket.js';
import * as F from './football.js';

const when = (m) => m.endedAt ?? m.startedAt ?? 0;

/** Filter der Historie: Schlüssel → passt das Spiel? */
export const HISTORY_FILTERS = {
  all: () => true,
  x01: (m) => m.game === 'x01',
  cricket: (m) => m.game === 'cricket',
  party: (m) => m.game !== 'x01' && m.game !== 'cricket',
  s501: (m) => m.game === 'x01' && m.opts?.start === 501,                    // die große 501-Karte
  partyAll: (m) => !(m.game === 'x01' && m.opts?.start === 501),           // alle Partyspiele inkl. Cricket und X01 (101 … 1001)
};

/** Punktestand einer Seite in Party/Cricket (wie auf dem Ergebnis-Screen) */
function sideValue(m, s) {
  if (C.isCk(m)) {
    const ck = C.state(m, false);
    return m.opts.mode === 'close' ? C.targetsOf(m).filter((t) => ck.marks[s][t] >= 3).length : ck.pts[s];
  }
  if (dartEngine(m)) return dartEngine(m).score(m, s);
  return G.score(m, s);
}

/** Einheit hinter dem Stand eines Partyspiels (Ergebnis, Historie, Match-Details) */
export function unitOf(m) {
  if (m.game === 'atc') return ` / ${G.atcTotal(m)}`;
  if (m.game === 'golf') return ' Schläge';
  if (m.game === 'baseball' || m.game === 'ecricket') return ' Runs';
  if (m.game === 'ninelives') return ' / 20';
  if (m.game === 'dragon') return ` / ${G.DRAGON.length}`;
  if (m.game === 'horse') return ` / ${G.horseGoal(m)}`;
  if (m.game === 'fives') return ` / ${G.fivesTarget(m)}`;
  if (m.game === 'hare' || m.game === 'tictactoe') return ' Felder';
  if (m.game === 'ko') return ' Runden';
  if (m.game === 'beat' || m.game === 'killer') return ' Leben';
  if (m.game === 'shutbox') return ' offen';
  if (C.isCk(m) && m.opts.mode === 'close') return ` / ${C.targetsOf(m).length}`;
  if (m.game === 'football') return ' Tore';
  return ' Pkt';
}

/** Ergebnis als kurzer Text, z. B. „2 : 1 Legs“, „345 : 280“, „Solo · 21 Darts“ */
export function resultText(m) {
  try {
    if (m.game === 'bruch') return `${(m.bruch?.items || []).filter((x) => x.done).length} / 3 geschafft`;
    if (m.game === 'x01') {
      if (m.sides.length === 1) { const st = X.matchStats(m, { s: 0 }); return `${st.darts} Darts`; }
      return X.isSets(m) ? `${m.sides.map((_, s) => X.setsWon(m, s)).join(' : ')} Sets` : `${m.sides.map((_, s) => X.legsWon(m, s)).join(' : ')} Legs`;
    }
    const v = m.sides.map((_, s) => sideValue(m, s));
    return `${v.join(' : ')}${unitOf(m)}`;
  } catch (e) { return ''; }
}

/**
 * Zeilen der Historie, neueste zuerst.
 * outcome aus Sicht von `pid` (Hauptspieler): 'win' | 'loss' | 'draw' | 'solo' | null (nicht mitgespielt)
 */
export function historyRows(matches, pid, filter = 'all') {
  const ok = HISTORY_FILTERS[filter] || HISTORY_FILTERS.all;
  return matches.filter((m) => m.done && ok(m)).sort((a, b) => when(b) - when(a)).map((m) => {
    const s = m.sides.findIndex((side) => side.includes(pid));
    const w = m.winners || [];
    let outcome = null;
    if (m.sides.length === 1) outcome = s >= 0 ? 'solo' : null;
    else if (s >= 0) outcome = w.includes(s) ? (w.length > 1 ? 'draw' : 'win') : 'loss';
    let avg = null;
    if (m.game === 'x01' && s >= 0) { try { avg = X.matchStats(m, { pid }).avg; } catch (e) { avg = null; } }
    return {
      id: m.id, game: m.game, start: m.opts?.start ?? null, date: when(m), side: s, outcome, avg, demo: !!m.demo,
      tourney: m.tourney || null,
      opp: m.sides.filter((_, i) => i !== s).flat(), winners: w.map((i) => m.sides[i]), result: resultText(m),
    };
  });
}

/** Ein gespeichertes Spiel endgültig löschen. Gibt true zurück, wenn es das Spiel gab. */
export const TRASH_DAYS = 30, TRASH_MAX = 100;
/** Papierkorb (nur auf diesem Gerät): gelöschte Spiele bleiben 30 Tage (höchstens 100) und lassen sich zurückholen */
export function pruneTrash(S, now = Date.now()) {
  S.trash = (S.trash || []).filter((m) => m && now - (m.deletedAt || 0) < TRASH_DAYS * 864e5).slice(0, TRASH_MAX);
  return S.trash;
}
/** Spiel aus dem Papierkorb zurückholen → wieder in S.matches (Sync lädt es wieder hoch) */
export function restoreMatch(S, id) {
  const m = (S.trash || []).find((x) => x.id === id);
  if (!m) return false;
  S.trash = S.trash.filter((x) => x.id !== id);
  const { deletedAt, ...back } = m;
  if (!S.matches.some((x) => x.id === id)) S.matches = [...S.matches, back];
  S.pendingRemove = (S.pendingRemove || []).filter((x) => x !== id);
  return true;
}
/** Endgültig aus dem Papierkorb entfernen */
export function purgeMatch(S, id) { const n = (S.trash || []).length; S.trash = (S.trash || []).filter((x) => x.id !== id); return S.trash.length < n; }

export function deleteMatch(S, id) {
  const before = S.matches.length;
  const gone = S.matches.find((m) => m.id === id);
  if (gone) { S.trash = [{ ...gone, deletedAt: Date.now() }, ...(S.trash || []).filter((x) => x.id !== id)]; pruneTrash(S); }
  S.matches = S.matches.filter((m) => m.id !== id);
  if (S.matches.length < before) S.pendingRemove = [...new Set([...(S.pendingRemove || []), id])]; // ausdrücklich gelöscht → Server
  if (S.current && S.current.id === id && S.current.done) S.current = null; // Ergebnis-Screen dieses Spiels nicht wiederbeleben
  return S.matches.length < before;
}
