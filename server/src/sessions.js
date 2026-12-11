/* Sitzungen: zufälliges Token im HttpOnly-Cookie, in der DB nur als SHA-256-Hash.
   Gleitende Inaktivitäts-Laufzeit (sessionDays) + absolutes Maximum (maxSessionDays) + Geräte-Obergrenze. */
import { randomBytes, createHash } from 'node:crypto';
import { cookie, parseCookies, isHttps } from './http.js';

export const COOKIE = 'darts_sid';
const DAY = 864e5;
const sha = (t) => createHash('sha256').update(t).digest('hex');

export function createSessions(db, config) {
  const ttl = config.sessionDays * DAY;
  const maxTtl = (config.maxSessionDays || 365) * DAY;
  const maxPerUser = config.maxSessionsPerUser || 20;
  const q = {
    insert: db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, last_seen) VALUES (?, ?, ?, ?, ?)'),
    pruneUser: db.prepare(`DELETE FROM sessions WHERE user_id = ? AND token_hash NOT IN (
                             SELECT token_hash FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?)`),
    find: db.prepare(`SELECT s.token_hash, s.created_at, s.expires_at, s.last_seen, u.id, u.email, u.username, u.created_at AS user_created_at
                      FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`),
    touch: db.prepare('UPDATE sessions SET last_seen = ?, expires_at = ? WHERE token_hash = ?'),
    del: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    delUser: db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?'),
    delAllUser: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
    sweep: db.prepare('DELETE FROM sessions WHERE expires_at <= ? OR created_at <= ?'),
  };
  const secure = (req) => (config.cookieSecure === 'auto' ? isHttps(req, config.trustProxy) : config.cookieSecure);
  const setCookie = (req, res, token, maxAgeMs) => res.setHeader('Set-Cookie', cookie(COOKIE, token, { maxAge: Math.max(0, maxAgeMs) / 1000, secure: secure(req) }));

  return {
    /** Neue Sitzung anlegen und Cookie setzen (älteste Sitzungen über dem Limit werden entfernt). */
    start(req, res, userId) {
      const token = randomBytes(32).toString('base64url'), now = Date.now();
      const exp = Math.min(now + ttl, now + maxTtl);
      q.insert.run(sha(token), userId, now, exp, now);
      q.pruneUser.run(userId, userId, maxPerUser);
      setCookie(req, res, token, exp - now);
    },
    /** Angemeldeten Nutzer zur Anfrage holen (oder null). Verlängert die Sitzung höchstens einmal pro Tag bis maxSessionDays. */
    user(req, res) {
      const token = parseCookies(req.headers.cookie)[COOKIE];
      if (!token || token.length > 100) return null;
      const now = Date.now(), h = sha(token);
      const row = q.find.get(h, now);
      if (!row) return null;
      const hardEnd = row.created_at + maxTtl;
      if (now >= hardEnd) { q.del.run(h); return null; }
      if (now - row.last_seen > DAY) {
        const nextExp = Math.min(now + ttl, hardEnd);
        q.touch.run(now, nextExp, h);
        setCookie(req, res, token, nextExp - now);
      }
      return { id: row.id, email: row.email, username: row.username, createdAt: row.user_created_at, sessionHash: h };
    },
    end(req, res) {
      const token = parseCookies(req.headers.cookie)[COOKIE];
      if (token) q.del.run(sha(token));
      res.setHeader('Set-Cookie', cookie(COOKIE, '', { maxAge: 0, secure: secure(req) }));
    },
    /** Alle anderen Sitzungen des Nutzers beenden. Gibt Anzahl beendeter Sitzungen zurück. */
    endOthers(userId, keepHash) { return q.delUser.run(userId, keepHash).changes; },
    /** Alle Sitzungen des Nutzers beenden (z. B. vor Session-Rotation bei Passwortänderung). */
    endAll(userId) { return q.delAllUser.run(userId).changes; },
    sweep() { const now = Date.now(); return q.sweep.run(now, now - maxTtl).changes; },
  };
}
