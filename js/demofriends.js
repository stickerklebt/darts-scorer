/* Demo-Spieler: vier erfundene Freunde mit echten, berechneten Statistiken (simulierte 501-Spiele, verschiedene Niveaus).
   Ersetzt im Demo-Modus die Server-Aufrufe für Freundesliste und Freundesprofil (gleiche Datenform wie api/friends). Nur lokal. */
import { generateSimUser } from './demo.js';
import { fullStats } from '../shared/stats.js';

// [id, Name, Streuung zu Beginn (kleiner = besser), Startwert]
const LIST = [['df-lea', 'Lea_T20', 10.4, 11], ['df-jonas', 'Jonas180', 12.2, 12], ['df-mats', 'MatsAmOche', 14.4, 13], ['df-nora', 'Nora', 16.6, 14]];
const DAY = 864e5;
let cache = null;

function build() {
  if (cache) return cache;
  const now = Date.now();
  cache = LIST.map(([id, username, sigma0, seed], k) => {
    const matches = generateSimUser({ mainId: id, seed, count: 45, sigma0, drop: 1.4, now: now - k * 2 * DAY });
    const games = {};
    let lastPlayed = null;
    for (const m of matches) { games[m.game] = (games[m.game] || 0) + 1; const t = m.endedAt ?? m.startedAt; if (t && (!lastPlayed || t > lastPlayed)) lastPlayed = t; }
    const st = fullStats(matches, id);
    const x501 = st.matches ? {
      matches: st.matches, wins: st.wins, winRate: st.winRate, bestStreak: st.bestStreak, avg: st.avg, bestMatchAvg: st.bestMatchAvg, f9: st.f9,
      highestTurn: st.top5[0]?.score ?? null, highestCo: st.highestCo,
      doubles: { rate: st.doubles.rate, hits: st.doubles.hits, attempts: st.doubles.attempts }, favourite: st.favourite, counts: st.counts,
      legsWon: st.legsWon, legsTotal: st.legsTotal, bestLeg: st.bestLeg, avgLegDarts: st.avgLegDarts, nine: st.nine,
      form: st.series.slice(-10).map((s) => ({ date: s.date, avg: s.avg, won: s.won, solo: s.solo || undefined })),
    } : null;
    return { id, username, avg: x501?.avg ?? null, since: now - (120 + k * 40) * DAY, stats: { pid: id, total: matches.length, games, lastPlayed, x501 } };
  });
  return cache;
}
/** Wie GET api/friends */
export const demoFriends = () => ({ friends: build().map(({ id, username, avg }) => ({ id, username, avg })), incoming: [], outgoing: [] });
/** Wie GET api/friends/:id */
export function demoFriend(id) {
  const f = build().find((x) => x.id === id);
  return f ? { user: { id: f.id, username: f.username, friendsSince: f.since }, stats: f.stats } : null;
}
