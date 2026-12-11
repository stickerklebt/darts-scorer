/* IndexedDB-Speicher für abgeschlossene Matches: verhindert das 5-MB-Limit von localStorage
   und vermeidet blockierendes JSON.stringify aller Matches bei jedem Render.
   S.matches bleibt synchron im Arbeitsspeicher; hier wird nur inkrementell (Delta) persistiert. */

const DB_NAME = 'darts-matches';
const STORE = 'matches';
const written = new Map(); // id -> FNV-1a-Hash des zuletzt geschriebenen Stands
const objHash = new WeakMap(); // archivierte Matches sind unveränderlich → O(1) statt JSON.stringify bei jedem Save
let dbPromise = null;

export const hasMatchDb = () => typeof indexedDB !== 'undefined';

function hashObj(obj) {
  let cached = objHash.get(obj);
  if (cached) return cached;
  const s = JSON.stringify(obj);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  cached = (h >>> 0).toString(36) + ':' + s.length.toString(36);
  objHash.set(obj, cached);
  return cached;
}

function openMatchDb() {
  if (!hasMatchDb()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbPromise = null; reject(req.error); };
  });
  return dbPromise;
}

/** Alle gespeicherten Matches laden, chronologisch sortiert. */
export async function loadAllMatches() {
  const db = await openMatchDb();
  if (!db) return null;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => {
      const list = (req.result || []).filter((m) => m && m.id);
      list.sort((a, b) => (a.endedAt ?? a.startedAt ?? 0) - (b.endedAt ?? b.startedAt ?? 0));
      written.clear();
      for (const m of list) written.set(m.id, hashObj(m));
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

/** Nur neue, geänderte und gelöschte Matches in einer einzigen Transaktion nach IndexedDB schreiben. */
export async function syncMatchesToDb(matches) {
  const db = await openMatchDb();
  if (!db) return false;
  const nextIds = new Set();
  const toPut = [];
  for (const m of matches) {
    if (!m?.id) continue;
    nextIds.add(m.id);
    const h = hashObj(m);
    if (written.get(m.id) !== h) toPut.push([m.id, h, m]);
  }
  const toDel = [];
  for (const id of written.keys()) if (!nextIds.has(id)) toDel.push(id);
  if (!toPut.length && !toDel.length) return true;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const st = tx.objectStore(STORE);
    for (const [, , m] of toPut) st.put(m);
    for (const id of toDel) st.delete(id);
    tx.oncomplete = () => {
      for (const [id, h] of toPut) written.set(id, h);
      for (const id of toDel) written.delete(id);
      resolve(true);
    };
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB-Transaktion abgebrochen'));
  });
}

/** Alle Matches aus IndexedDB entfernen (Abmelden / Alle Daten löschen). */
export async function clearMatchDb() {
  written.clear();
  const db = await openMatchDb();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}
