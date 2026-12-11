/* Eigenes Konto: anzeigen, Namen ändern, Passwort ändern (mit Session-Rotation), andere Geräte abmelden, Konto löschen. */
import { HttpError, bad } from '../http.js';
import { tx } from '../db.js';
import { hashPassword, verifyPassword } from '../passwords.js';
import { checkUsername, checkPassword } from '../validate.js';
import { publicUser } from './auth.js';

export function accountRoutes(r, { db, sessions, config, limits, camlink }) {
  const q = {
    hash: db.prepare('SELECT pw_hash FROM users WHERE id = ?'),
    byKey: db.prepare('SELECT id FROM users WHERE username_key = ?'),
    rename: db.prepare('UPDATE users SET username = ?, username_key = ?, updated_at = ? WHERE id = ?'),
    setHash: db.prepare('UPDATE users SET pw_hash = ?, updated_at = ? WHERE id = ?'),
    delResets: db.prepare('DELETE FROM password_resets WHERE user_id = ?'),
    del: db.prepare('DELETE FROM users WHERE id = ?'),
  };
  const needPassword = async (c, pw, action) => {
    if (typeof pw !== 'string' || !(await verifyPassword(pw, q.hash.get(c.user.id).pw_hash))) {
      c.log.warn('password_verify_failed', { action });
      throw new HttpError(403, 'bad_password', 'Das Passwort stimmt nicht.');
    }
  };

  r.get('/api/me', (c) => ({ user: publicUser(c.user) }));

  r.patch('/api/me', async (c) => {
    limits.account.hit(c.user.id);
    const { name, key } = checkUsername((await c.json()).username);
    const row = q.byKey.get(key);
    if (row && row.id !== c.user.id) throw new HttpError(409, 'username_taken', `„${name}“ ist schon vergeben.`);
    try { q.rename.run(name, key, Date.now(), c.user.id); } catch (e) {
      if (/UNIQUE/.test(e.message)) throw new HttpError(409, 'username_taken', `„${name}“ ist schon vergeben.`);
      throw e;
    }
    c.log.info('username_changed');
    return { user: publicUser({ ...c.user, username: name }) };
  });

  r.post('/api/me/password', async (c) => {
    limits.account.hit(c.user.id);
    const b = await c.json();
    await needPassword(c, b.current, 'password_change');
    const next = checkPassword(b.next, c.user.email, c.user.username);
    if (next === b.current) throw bad('password_same', 'Das neue Passwort ist dasselbe wie das alte.');
    const hash = await hashPassword(next, config.scryptLogN);
    tx(db, () => {
      q.setHash.run(hash, Date.now(), c.user.id);
      q.delResets.run(c.user.id);
      sessions.endAll(c.user.id); // alle alten Sitzungen ungültig (inkl. bisheriges Token → Session-Rotation)
    });
    sessions.start(c.req, c.res, c.user.id);
    c.log.info('password_changed');
    return { ok: true };
  });

  /** Alle anderen Geräte sofort abmelden (aktuelle Sitzung bleibt). */
  r.post('/api/me/logout-all', (c) => {
    limits.account.hit(c.user.id);
    const revoked = sessions.endOthers(c.user.id, c.user.sessionHash);
    c.log.info('sessions_revoked', { revoked });
    return { ok: true, revoked };
  });

  /** Konto endgültig löschen (DSGVO): Spieldaten, Sitzungen und Freundschaften gehen per ON DELETE CASCADE mit. */
  r.delete('/api/me', async (c) => {
    limits.account.hit(c.user.id);
    await needPassword(c, (await c.json()).password, 'account_delete');
    q.del.run(c.user.id);
    camlink?.dropUser(c.user.id);
    sessions.end(c.req, c.res);
    c.log.info('user_deleted');
    return { ok: true };
  });
}
