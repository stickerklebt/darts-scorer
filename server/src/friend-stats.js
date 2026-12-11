/* Statistik eines Freundes – wie in der App immer aus den gespeicherten Matches berechnet (gleicher Code: shared/stats.js).
   Freunde sehen nur Kennzahlen des Hauptspielers, nie die einzelnen Matches oder Namen von Mitspielern.
   Das fertige Ergebnis wird pro Nutzer in SQLite (user_state.friend_summary) zwischengespeichert – kein RAM-Cache,
   kein blockierendes Massen-JSON.parse bei GET /api/friends, und Berechnung immer AUSSERHALB des SQLite-Write-Locks. */
import { fullStats } from '../../shared/stats.js';
import { cleanSpec } from '../../shared/dartspec.js';

const FORM = 10; // letzte Matches für die Formkurve
const stmtCache = new WeakMap();

function stmts(db) {
  let q = stmtCache.get(db);
  if (!q) {
    q = {
      state: db.prepare('SELECT rev, state FROM user_state WHERE user_id = ?'),
      summary: db.prepare('SELECT rev, friend_summary, friend_summary_rev FROM user_state WHERE user_id = ?'),
      matches: db.prepare('SELECT data FROM matches WHERE user_id = ? AND deleted = 0'),
      save: db.prepare('UPDATE user_state SET friend_summary = ?, friend_summary_rev = ? WHERE user_id = ? AND rev = ?'),
      touchRev: db.prepare('UPDATE user_state SET friend_summary_rev = ? WHERE user_id = ? AND friend_summary IS NOT NULL AND friend_summary_rev = ?'),
    };
    stmtCache.set(db, q);
  }
  return q;
}

export function friendStats(state, matches) {
  const pid = state?.mainId ?? null;
  const mine = pid ? matches.filter((m) => m?.done && Array.isArray(m.playerIds) && m.playerIds.includes(pid)) : [];
  const games = {};
  let lastPlayed = null;
  for (const m of mine) {
    games[m.game] = (games[m.game] || 0) + 1;
    const t = m.endedAt ?? m.startedAt ?? null;
    if (t && (!lastPlayed || t > lastPlayed)) lastPlayed = t;
  }
  let x501 = null;
  try {
    const st = pid ? fullStats(mine, pid) : null;
    if (st && st.matches) {
      x501 = {
        matches: st.matches, wins: st.wins, winRate: st.winRate, bestStreak: st.bestStreak,
        avg: st.avg, bestMatchAvg: st.bestMatchAvg, f9: st.f9,
        highestTurn: st.top5[0]?.score ?? null, highestCo: st.highestCo,
        doubles: { rate: st.doubles.rate, hits: st.doubles.hits, attempts: st.doubles.attempts },
        favourite: st.favourite, counts: st.counts,
        legsWon: st.legsWon, legsTotal: st.legsTotal, bestLeg: st.bestLeg, avgLegDarts: st.avgLegDarts, nine: st.nine,
        form: st.series.slice(-FORM).map((s) => ({ date: s.date, avg: s.avg, won: s.won, solo: s.solo || undefined })),
      };
    }
  } catch { x501 = null; } // fehlerhafte Altdaten eines Nutzers sollen die Ansicht nicht sprengen
  return { pid, total: mine.length, games, lastPlayed, x501 };
}

/** Legacy-PNG-Dart aus state.prefs.myDart extrahieren (alte Geräte vor Dart-Steckbrief) */
function extractLegacyDart(state) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(typeof state?.prefs?.myDart === 'string' ? state.prefs.myDart : '');
  if (!m) return null;
  const buf = Buffer.from(m[1], 'base64');
  return buf.length > 8 && buf.length < 3e6 ? buf : null;
}

/** Prüft, ob eine State-Änderung überhaupt freundesrelevante Felder (mainId oder myDart) verändert hat. */
export function friendStateChanged(prevJson, nextJson) {
  if (prevJson === nextJson) return false;
  try {
    const a = prevJson ? JSON.parse(prevJson) : null;
    const b = nextJson ? JSON.parse(nextJson) : null;
    if ((a?.mainId ?? null) !== (b?.mainId ?? null)) return true;
    return JSON.stringify(a?.prefs?.myDart ?? null) !== JSON.stringify(b?.prefs?.myDart ?? null);
  } catch { return true; }
}

/** Wenn nur irrelevante Einstellungen (z. B. Theme/Sprache) geändert wurden: bestehende Summary weiterverwenden. */
export function keepFriendSummary(db, userId, prevRev, nextRev) {
  stmts(db).touchRev.run(nextRev, userId, prevRev);
}

/** Zusammenfassung für einen Nutzer neu berechnen und in SQLite (user_state.friend_summary) ablegen.
    Wird bewusst AUSSERHALB von BEGIN IMMEDIATE aufgerufen, um den globalen SQLite-Write-Lock nie zu blockieren. */
export function refreshFriendSummary(db, userId) {
  const q = stmts(db);
  const row = q.state.get(userId);
  if (!row) return null;
  const matches = q.matches.all(userId)
    .map((x) => { try { return JSON.parse(x.data); } catch { return null; } }).filter(Boolean);
  let state = null;
  try { state = row.state ? JSON.parse(row.state) : null; } catch { /* */ }
  const stats = friendStats(state, matches);
  const spec = cleanSpec(state?.prefs?.myDart);
  const hasDart = !spec && !!extractLegacyDart(state);
  const summary = { rev: row.rev, stats, spec, hasDart };
  q.save.run(JSON.stringify(summary), row.rev, userId, row.rev);
  return summary;
}

/** Vorberechnete Zusammenfassung aus SQLite lesen (oder einmalig nachberechnen, falls rev neuer). */
export function getFriendSummary(db, userId) {
  const row = stmts(db).summary.get(userId);
  if (!row) return null;
  if (row.friend_summary && row.friend_summary_rev === row.rev) {
    try { return JSON.parse(row.friend_summary); } catch { /* neu rechnen */ }
  }
  return refreshFriendSummary(db, userId);
}

/** Legacy-Dart-PNG nur auf Anfrage lesen (nie dauerhaft im RAM halten). */
export function getFriendDartPng(db, userId) {
  const row = stmts(db).state.get(userId);
  if (!row || !row.state) return null;
  let state = null;
  try { state = JSON.parse(row.state); } catch { return null; }
  if (cleanSpec(state?.prefs?.myDart)) return null;
  const buf = extractLegacyDart(state);
  return buf ? { rev: row.rev, data: buf } : null;
}
