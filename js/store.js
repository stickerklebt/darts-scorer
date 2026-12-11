/* Persistenter Zustand (localStorage + IndexedDB für Matches), Profile, UI-Zustand. */
import { bot, BOTS } from '../shared/bots.js';
import { hasMatchDb, loadAllMatches, syncMatchesToDb, clearMatchDb } from './matchdb.js';

const KEY = 'darts.v3';
const OLD_KEYS = ['dartscorer.v1', 'dartscorer.v2'];

/** Sprache beim ersten Start: wie auf der Startseite gewählt (localStorage darts.lang), sonst Browser-Sprache. App kennt de/en, alles außer Deutsch → Englisch. */
function startLang() {
  try {
    if (typeof localStorage === 'undefined') return 'de'; // Tests/Node
    const l = localStorage.getItem('darts.lang') || navigator.language || 'de';
    return /^de\b/i.test(l) ? 'de' : 'en';
  } catch { return 'de'; }
}

const DEF = () => ({
  version: 3,
  mainId: null,
  profiles: [],                 // { id, name, createdAt }
  matches: [],                  // abgeschlossene Matches
  current: null,                // laufendes Match
  parked: [],
  tourney: null,                // aktives/letztes Turnier gegen Bots (js/tourney.js), nur lokal, zählt nicht in der Statistik
  parkedTourneys: [],           // weitere offene Turniere (bis zu 2 – zusammen mit tourney höchstens 3), nur lokal
  trash: [],                    // Papierkorb der Spielhistorie (gelöschte Spiele, 30 Tage, nur lokal)                   // weitere offene Matches (bis zu 2 – zusammen mit current höchstens 3), nur lokal
  lineup: [],                   // [{ id, team }]
  teamMode: false,
  demoSeeded: false,            // Testdaten wurden schon einmal eingefügt
  anwurf: 'list',               // 'list' = wer oben steht, fängt an · 'bull' = Ausbullen
  opts: {
    x01: { start: 501, out: 'double', mode: 'legs', target: 2 },
    highscore: { rounds: 10 },
    shanghai: { rounds: 7 },
    halveit: {},
    atc: { bull: 1 },
    bobs27: {}, baseball: {}, golf: { rounds: 9 }, gotcha: {}, c121: { rounds: 10 }, ninelives: {},
    killer: {}, tictactoe: {}, mickey: { mode: 'points', rounds: 20 }, scram: { rounds: 10 },
    bermuda: {}, hare: { lead: 2 }, ecricket: { wickets: 5 }, fives: { target: 51 }, ko: {}, beat: { lives: 3 }, dragon: { rounds: 20 },
    century: { rounds: 3 }, horse: { target: 15 }, shutbox: { rounds: 6 }, tactics: { mode: 'points', rounds: 25 }, cutthroat: { mode: 'points', rounds: 20 },
    cricket: { mode: 'points', rounds: 20 },
    football: { goal: 16, target: 3 },
  },
  prefs: { voice: false, hints: true, dartInput: 'board', anim: true, ownCalls: true, showAvg: true, showDbl: true, showLast: true, showLastPhone: false, quick: true, quickPhone: false, camAuto: true, camPlay: true, camDebug: false, motion: true, lang: startLang() },
  screen: 'home',
  tab: 'play',
  statsPid: null,
  statsPeriod: 'all',
  statsSub: 'overview',
  cmpA: null,
  cmpB: null,
  game: 'x01',
});

function load() {
  try { for (const k of OLD_KEYS) localStorage.removeItem(k); } catch (e) { /* */ }
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.version === 3) {
      const def = DEF();
      return { ...def, ...d, opts: Object.fromEntries(Object.keys(def.opts).map((k) => [k, { ...def.opts[k], ...(d.opts?.[k] || {}) }])), prefs: { ...def.prefs, ...d.prefs } };
    }
  } catch (e) { /* */ }
  return DEF();
}

/** Sprache von der Startseite übernehmen: dort gewählte Flagge (localStorage darts.lang + Zeitstempel darts.langPick) gilt auch in der App,
    einmal je neuer Wahl (darts.langPickSeen, nur auf diesem Gerät – nicht über den Sync). */
function siteLang(st) {
  try {
    const pick = localStorage.getItem('darts.langPick');
    if (pick && pick !== localStorage.getItem('darts.langPickSeen')) {
      st.prefs.lang = /^de\b/i.test(localStorage.getItem('darts.lang') || '') ? 'de' : 'en';
      localStorage.setItem('darts.langPickSeen', pick);
    }
  } catch (e) { /* */ }
  return st;
}
/** Der gesamte gespeicherte Zustand. Wird nur verändert, nie ersetzt. */
export const S = siteLang(load());
/** Flüchtiger UI-Zustand (nicht gespeichert). */
export const ui = { entry: '', mult: 1, modal: null, toast: null, moment: null, tabFrom: null, moreOpen: false };

let saveHook = null, storageErrHook = null, persistBlocked = false;
/** Wird nach jedem Speichern aufgerufen (Sync zum Server, siehe sync.js). */
export const setSaveHook = (fn) => { saveHook = fn; };
/** Fehler beim lokalen Speichern (z. B. QuotaExceededError) sichtbar melden statt still schlucken. */
export const setStorageErrorHook = (fn) => { storageErrHook = fn; };
/** Demo-Modus: rein im Arbeitsspeicher arbeiten – echte Kontodaten in localStorage/IndexedDB nie anfassen. */
export const setPersistBlocked = (v) => { persistBlocked = !!v; if (persistBlocked) savePending = false; };

let hydrated = !hasMatchDb();
let hydratePromise = null;
/** Beim App-Start: Matches aus IndexedDB laden (und ggf. Altbestand aus localStorage einmalig migrieren). */
export function hydrateMatches() {
  if (persistBlocked || hydrated) return Promise.resolve(false);
  if (hydratePromise) return hydratePromise;
  hydratePromise = (async () => {
    try {
      const legacy = Array.isArray(S.matches) && S.matches.length ? S.matches.slice() : [];
      const fromDb = await loadAllMatches();
      if (persistBlocked) return false; // inzwischen in die Demo gewechselt → Demo-Matches nie überschreiben
      if (fromDb) {
        const byId = new Map(fromDb.map((m) => [m.id, m]));
        for (const m of legacy) if (m?.id && !byId.has(m.id)) byId.set(m.id, m);
        const merged = [...byId.values()].sort((a, b) => (a.endedAt ?? a.startedAt ?? 0) - (b.endedAt ?? b.startedAt ?? 0));
        S.matches.splice(0, S.matches.length, ...merged);
        if (legacy.length) await syncMatchesToDb(S.matches);
      }
      hydrated = true;
      if (legacy.length) { savePending = true; flushSave(); }
      return S.matches.length > 0;
    } catch (e) {
      hydrated = true;
      console.warn('[store] IndexedDB-Laden fehlgeschlagen, nutze localStorage-Fallback:', e);
      return false;
    }
  })();
  return hydratePromise;
}

/* Speichern erst NACH dem Zeichnen (Einstellungen/laufendes Spiel kompakt in localStorage, Matches inkrementell in IndexedDB).
   Mehrere Aufrufe hintereinander werden zu einem zusammengefasst; beim Verlassen/Verstecken der Seite sofort. */
let savePending = false;
const afterPaint = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => setTimeout(fn, 0)) : setTimeout(fn, 0));
export function save() {
  if (persistBlocked || savePending) return;
  savePending = true;
  afterPaint(flushSave);
}
export function flushSave() {
  if (persistBlocked || !savePending) return;
  savePending = false;
  const useIdb = hasMatchDb() && hydrated;
  try {
    const payload = useIdb ? { ...S, matches: [], matchesInIdb: true } : S;
    localStorage.setItem(KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('[store] localStorage.setItem fehlgeschlagen:', e);
    if (e?.name === 'QuotaExceededError') storageErrHook?.('Speicherplatz voll – lokale Daten konnten nicht gesichert werden.');
  }
  if (useIdb) {
    syncMatchesToDb(S.matches).catch((e) => {
      console.warn('[store] IndexedDB-Speichern fehlgeschlagen:', e);
      storageErrHook?.('Lokale Spieldaten konnten nicht gespeichert werden.');
    });
  }
  if (saveHook) saveHook();
}
if (typeof addEventListener === 'function') {
  addEventListener('pagehide', flushSave);
  addEventListener('beforeunload', flushSave);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });
}
/** Zustand nur im Arbeitsspeicher zurücksetzen (für Demo-Modus – localStorage & IndexedDB bleiben 100 % unberührt). */
export function resetInMemory() {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, DEF());
  S.demoSeeded = true;
  S.cleanV = 1;
}
/** Lokale Daten dieses Geräts komplett leeren (Abmelden, anderes Konto). Keine Testdaten nachladen. */
export function clearLocal() {
  try { localStorage.removeItem(KEY); } catch (e) { /* */ }
  clearMatchDb().catch(() => {});
  resetInMemory();
}
/** Spielstand-Teile, die mit dem Konto synchronisiert werden (Matches laufen getrennt, UI-Zustand bleibt lokal). */
export const SYNC_KEYS = ['version', 'mainId', 'profiles', 'lineup', 'teamMode', 'anwurf', 'opts', 'prefs', 'demoSeeded', 'cleanV'];
/** Zustand vom Server übernehmen (Einstellungen mit Standardwerten auffüllen). */
export function applyState(st) {
  const def = DEF();
  for (const k of SYNC_KEYS) {
    if (!(k in st)) continue;
    if (k === 'opts') S.opts = Object.fromEntries(Object.keys(def.opts).map((g) => [g, { ...def.opts[g], ...(st.opts?.[g] || {}) }]));
    else if (k === 'prefs') S.prefs = { ...def.prefs, ...st.prefs };
    else S[k] = st[k];
  }
}
/* Löschen geht nur ausdrücklich: gelöschte Match-ids merken, der nächste Sync meldet sie dem Server.
   (Fehlt ein Match bloß lokal – z. B. weil ein anderer Tab alten Stand gespeichert hat –, wird es NICHT gelöscht, sondern neu geholt.) */
export function markRemoved(ids) { S.pendingRemove = [...new Set([...(S.pendingRemove || []), ...ids])]; }
export function unmarkRemoved(id) { if (S.pendingRemove?.length) S.pendingRemove = S.pendingRemove.filter((x) => x !== id); }

export function resetAll() {
  const gone = S.matches.map((m) => m.id).concat(S.pendingRemove || []);
  const seeded = S.demoSeeded; // Testdaten nach „Alle Daten löschen“ nicht erneut einfügen
  try { localStorage.removeItem(KEY); } catch (e) { /* */ }
  clearMatchDb().catch(() => {});
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, DEF());
  S.demoSeeded = !!seeded;
  S.cleanV = 1;
  S.pendingRemove = gone; // „Alle Daten löschen“ löscht auch im Konto
}

export const uid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/* ---------- Profile ---------- */
export const profile = (id) => S.profiles.find((p) => p.id === id);
/** Namen von Freunden (keine eigenen Profile): aus der Aufstellung bzw. aus m.names der Matches */
let namesIdx = { n: -1, map: new Map() };
function friendName(id) {
  const e = S.lineup.find((x) => x.id === id && x.name); if (e) return e.name;
  if (S.current?.names?.[id]) return S.current.names[id];
  for (const m of S.parked || []) if (m?.names?.[id]) return m.names[id];
  if (namesIdx.n !== S.matches.length) {
    const map = new Map();
    for (const m of S.matches) if (m.names) for (const [k, v] of Object.entries(m.names)) map.set(k, v);
    namesIdx = { n: S.matches.length, map };
  }
  return namesIdx.map.get(id);
}
export const nameOf = (id) => profile(id)?.name ?? bot(id)?.name ?? friendName(id) ?? '?';
/** Ist dieser Spieler ein Freund aus einem anderen Konto (kein eigenes Profil, kein Bot)? */
export const isFriendId = (id) => !profile(id) && !bot(id) && id !== S.mainId;
export const findProfile = (name) => { const k = name.trim().toLowerCase(); return S.profiles.find((p) => p.name.toLowerCase() === k); };
/** Ist der Name schon vergeben (Profil oder Bot)? Groß/Klein und Leerzeichen am Rand egal. */
export const nameTaken = (name) => { const k = name.trim().toLowerCase(); return !!k && (!!findProfile(k) || BOTS.some((b) => b.name.toLowerCase() === k)); };
/** Profil zum Namen holen oder neu anlegen (Groß/Klein egal). Gibt die id zurück. */
export function ensureProfile(name) {
  const n = name.trim();
  if (!n) return null;
  let p = findProfile(n);
  if (!p) { p = { id: uid('p'), name: n, createdAt: Date.now() }; S.profiles.push(p); }
  return p.id;
}

/* ---------- Anzeige von Seiten (Einzelspieler oder Team) ---------- */
export const isTeam = (side) => side.length > 1;
export const sideName = (side) => (isTeam(side) ? `TEAM ${side.map(nameOf).join(' · ')}` : nameOf(side[0]));
export const possessive = (n) => (/[sßxz]$/i.test(n) ? `${n}’` : `${n}s`);
