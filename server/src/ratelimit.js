/* Einfaches Rate-Limit (festes Zeitfenster, im Speicher, mit Obergrenze gegen OOM-DoS).
   Für eine Instanz ausreichend; bei mehreren Instanzen müsste das in einen gemeinsamen Speicher (z. B. Redis). */
import { HttpError } from './http.js';

export function createLimiter({ limit, windowMs, maxEntries = 20000 }) {
  const hits = new Map();
  const cleanup = (now = Date.now()) => { for (const [k, v] of hits) if (v.reset <= now) hits.delete(k); };
  const sweep = setInterval(() => cleanup(), windowMs);
  sweep.unref?.();
  function touch(key) {
    const now = Date.now();
    let e = hits.get(key);
    if (!e || e.reset <= now) {
      if (!e && hits.size >= maxEntries) {
        cleanup(now);
        if (hits.size >= maxEntries) hits.delete(hits.keys().next().value);
      }
      e = { n: 0, reset: now + windowMs };
      hits.set(key, e);
    }
    e.n++;
    return { e, now };
  }
  return {
    /** Zählt einen Treffer; wirft 429, wenn das Limit überschritten ist. */
    hit(key) {
      const { e, now } = touch(key);
      if (e.n > limit) {
        const retry = Math.ceil((e.reset - now) / 1000);
        throw new HttpError(429, 'rate_limited', `Zu viele Versuche. Bitte in ${retry} s erneut probieren.`, { retryAfter: retry });
      }
    },
    /** Wie hit(), gibt aber true (erlaubt) / false (überschritten) zurück – für Endpunkte ohne 429-Orakel. */
    tryHit(key) { return touch(key).e.n <= limit; },
    reset(key) { hits.delete(key); },
    stop() { clearInterval(sweep); },
  };
}
