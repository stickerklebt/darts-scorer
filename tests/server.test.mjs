import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import net from 'node:net';
import { openDb } from '../server/src/db.js';
import { createApp } from '../server/src/app.js';
import { loadConfig } from '../server/src/config.js';
import { createLogger, anonIp } from '../server/src/log.js';
import { hashPassword, verifyPassword } from '../server/src/passwords.js';
import { checkUsername } from '../server/src/validate.js';
import { buildMimeMessage, encodeQuotedPrintable, sendSmtp } from '../server/src/mail.js';
import { passwordResetMail } from '../server/src/mail-templates.js';
import { createMatch } from '../js/match.js';
import * as X from '../js/x01.js';

/* Server mit In-Memory-DB auf freiem Port; schnelles scrypt nur für Tests */
async function boot(over = {}) {
  const config = loadConfig({}, { scryptLogN: 10, logRequests: false, authRatePerMin: 1000, ...over });
  const db = openDb(':memory:');
  const logs = [];
  const app = createApp({ config, db, log: createLogger({ level: 'debug', sink: (e) => logs.push(e) }) });
  const srv = createServer(app.handler);
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${srv.address().port}`;
  return { base, db, logs, stop: () => new Promise((ok) => { app.close(); srv.close(() => { db.close(); ok(); }); }) };
}

/** Kleiner Client mit Cookie-Speicher (wie ein Browser) */
function client(base) {
  let jar = '';
  return async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, {
      method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(jar ? { Cookie: jar } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const sc = res.headers.get('set-cookie');
    if (sc) { const v = sc.split(';')[0]; jar = v.endsWith('=') ? '' : v; }
    const text = await res.text();
    return { status: res.status, body: text && res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text, headers: res.headers };
  };
}

const register = (api, email, username, password = 'geheim123') => api('POST', '/api/auth/register', { email, username, password });

function match501(pid, opp, now) {
  const m = createMatch('x01', [[pid], [opp]], { start: 501, out: 'double', mode: 'legs', target: 1 }, 0, now);
  X.submitSum(m, 180); X.submitSum(m, 60); X.submitSum(m, 180); X.submitSum(m, 60);
  X.throwDart(m, 20, 3); X.throwDart(m, 19, 3); X.throwDart(m, 12, 2);
  m.endedAt = now;
  return m;
}

test('Passwort vergessen: Mail mit Link, neues Passwort, Link nur einmal, alte Sitzungen enden', async () => {
  const mails = [];
  const s = await boot({ sendMail: async (m) => { mails.push(m); } });
  try {
    const a = client(s.base), b = client(s.base);
    await register(a, 'p@test.de', 'Paula');
    // unbekanntes Konto: gleiche Antwort, keine Mail
    assert.deepEqual((await b('POST', '/api/auth/forgot', { email: 'x@test.de' })).body, { ok: true });
    assert.equal(mails.length, 0);
    assert.equal((await b('POST', '/api/auth/forgot', { email: 'paula' })).status, 200); // auch mit Namen
    assert.equal(mails.length, 1);
    assert.equal(mails[0].to, 'p@test.de');
    const token = /\?reset=([\w-]+)/.exec(mails[0].text)[1];
    assert.match(mails[0].text, /^Hallo Paula/);
    assert.match(mails[0].text, /https:\/\/dartvader\.pro\/play\/\?reset=/);
    assert.match(mails[0].html, /#b3243f/);
    assert.match(mails[0].html, /Neues Passwort festlegen/);
    assert.equal((await b('POST', '/api/auth/reset', { token, password: 'kurz' })).status, 400);
    assert.equal((await b('POST', '/api/auth/reset', { token: 'falsch', password: 'neues-pw-1' })).status, 400);
    const r = await b('POST', '/api/auth/reset', { token, password: 'neues-pw-1' });
    assert.equal(r.status, 200);
    assert.equal(r.body.user.username, 'Paula');
    assert.equal((await b('GET', '/api/me')).status, 200);  // dieses Gerät angemeldet
    assert.equal((await a('GET', '/api/me')).status, 401);  // alte Sitzung beendet
    assert.equal((await b('POST', '/api/auth/reset', { token, password: 'noch-eins-1' })).status, 400); // nur einmal
    assert.equal((await a('POST', '/api/auth/login', { email: 'p@test.de', password: 'geheim123' })).status, 401);
    assert.equal((await a('POST', '/api/auth/login', { email: 'p@test.de', password: 'neues-pw-1' })).status, 200);
    // höchstens 3 Mails je Konto und Stunde – ohne 429-Orakel (Antwort bleibt { ok: true }, aber keine 4. Mail)
    const sentBefore = mails.length;
    for (let i = 0; i < 3; i++) assert.equal((await b('POST', '/api/auth/forgot', { email: 'p@test.de' })).status, 200);
    assert.equal(mails.length, sentBefore + 2); // insgesamt 3 inkl. der ersten Mail
    assert.ok(s.logs.some((e) => e.msg === 'forgot_rate_limited'));
  } finally { await s.stop(); }
});

test('Passwort: scrypt-Hash prüft richtig/falsch', async () => {
  const h = await hashPassword('richtig-123', 10);
  assert.match(h, /^scrypt\$10\$8\$1\$/);
  assert.equal(await verifyPassword('richtig-123', h), true);
  assert.equal(await verifyPassword('falsch-123', h), false);
});

test('Name: Regeln, reservierte Namen (Bots), Groß/Klein', () => {
  assert.equal(checkUsername('  Lasse_99 ').key, 'lasse_99');
  assert.throws(() => checkUsername('ab'), /mindestens/);
  assert.throws(() => checkUsername('mit leer'), /Erlaubt/);
  assert.throws(() => checkUsername('Krähe'), /reserviert/);
  assert.equal(checkUsername('Jörg.Ü').name, 'Jörg.Ü');
});

test('Anmeldung: Registrieren, Name eindeutig, Login, Logout – kein E-Mail-Existenz-Orakel', async () => {
  const s = await boot();
  try {
    const a = client(s.base), b = client(s.base);
    assert.equal((await a('POST', '/api/auth/email', { email: 'A@Test.de' })).status, 404); // Enumeration-Endpunkt entfernt
    assert.equal((await a('GET', '/api/me')).status, 401);
    const r = await register(a, 'A@Test.de', 'Anna');
    assert.equal(r.status, 201);
    assert.equal(r.body.user.email, 'a@test.de');
    assert.match(r.headers.get('set-cookie'), /HttpOnly/);
    assert.equal((await a('GET', '/api/me')).body.user.username, 'Anna');
    // Name schon vergeben (Groß/Klein egal), E-Mail schon vergeben
    assert.equal((await register(b, 'b@test.de', 'ANNA')).status, 409);
    assert.equal((await register(b, 'a@test.de', 'Berta')).status, 409);
    assert.equal((await b('GET', '/api/auth/username?name=anna')).body.available, false);
    assert.equal((await b('GET', '/api/auth/username?name=Berta')).body.available, true);
    // Zu kurzes / schwaches Passwort (NIST: keine Trivial-Passwörter, nicht gleich Name/E-Mail, nicht nur Leerzeichen)
    assert.equal((await b('POST', '/api/auth/register', { email: 'b@test.de', username: 'Berta', password: 'kurz' })).status, 400);
    assert.equal((await b('POST', '/api/auth/register', { email: 'b@test.de', username: 'Berta', password: '        ' })).status, 400);
    assert.equal((await b('POST', '/api/auth/register', { email: 'b@test.de', username: 'Berta123', password: 'berta123' })).status, 400);
    assert.equal((await b('POST', '/api/auth/register', { email: 'b@test.de', username: 'Berta', password: '12345678' })).status, 400);
    assert.equal((await b('POST', '/api/auth/register', { email: 'b@test.de', username: 'Berta', password: 'aaaaaaaa' })).status, 400);
    // Login mit E-Mail oder Name
    assert.equal((await b('POST', '/api/auth/login', { email: 'a@test.de', password: 'falsch!!' })).status, 401);
    assert.equal((await b('POST', '/api/auth/login', { email: 'a@test.de', password: 'geheim123' })).status, 200);
    assert.equal((await b('POST', '/api/auth/login', { email: 'anna', password: 'falsch!!' })).status, 401);
    assert.equal((await b('POST', '/api/auth/login', { email: 'Anna', password: 'geheim123' })).status, 200);
    assert.equal((await b('GET', '/api/me')).body.user.username, 'Anna');
    await b('POST', '/api/auth/logout', {});
    assert.equal((await b('GET', '/api/me')).status, 401);
    assert.equal((await a('GET', '/api/me')).status, 200); // andere Sitzung bleibt
  } finally { await s.stop(); }
});

test('Sicherheit: JSON-Pflicht, fremde Herkunft, Rate-Limit, XFF-Spoofing-Schutz, keine Serverdateien', async () => {
  const s = await boot({ authRatePerMin: 3 });
  try {
    const a = client(s.base);
    const form = await fetch(`${s.base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'email=x' });
    assert.equal(form.status, 415);
    assert.equal((await a('POST', '/api/auth/login', { email: 'x@y.de', password: 'x' }, { Origin: 'https://boese.example' })).status, 403);
    // X-Forwarded-For-Spoofing (gefälschte linke IP) darf das Rate-Limit nicht umgehen!
    for (let i = 0; i < 3; i++) {
      await a('POST', '/api/auth/login', { email: 'x@y.de', password: 'x' }, { 'X-Forwarded-For': `1.2.3.${i}, 198.51.100.7, 10.0.0.1` });
    }
    const limited = await a('POST', '/api/auth/login', { email: 'x@y.de', password: 'x' }, { 'X-Forwarded-For': '9.9.9.9, 198.51.100.7, 10.0.0.1' });
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get('retry-after'));
    for (const p of ['/.env', '/server/src/app.js', '/tests/run.mjs', '/.git/config', '/js/../server/src/db.js', '/CLAUDE.md', '/package.json']) {
      assert.equal((await fetch(s.base + p)).status, 404, p);
    }
    const idx = await fetch(`${s.base}/`);
    assert.equal(idx.status, 200);
    assert.match(idx.headers.get('content-security-policy'), /default-src 'self'/);
    assert.equal((await fetch(`${s.base}/shared/stats.js`)).status, 200);
    assert.equal((await fetch(`${s.base}/healthz`)).status, 200);
  } finally { await s.stop(); }
});

test('Trennung Website (/) vs App (/play/): Redirects, Permissions-Policy, PWA-Dateien, Allowlist', async () => {
  const s = await boot();
  try {
    // Website unter /
    const home = await fetch(`${s.base}/`);
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type'), /text\/html/);
    assert.match(home.headers.get('permissions-policy'), /camera=\(\), microphone=\(\)/);
    const homeHtml = await home.text();
    assert.ok(homeHtml.includes('dartvader.pro'), 'Website enthält dartvader.pro');
    assert.ok(homeHtml.includes('/play/'), 'Website verlinkt auf /play/');

    // Kanonische Redirects /play → /play/
    const rPlay = await fetch(`${s.base}/play`, { redirect: 'manual' });
    assert.equal(rPlay.status, 301);
    assert.equal(rPlay.headers.get('location'), '/play/');
    const rPlayQ = await fetch(`${s.base}/play?demo=1`, { redirect: 'manual' });
    assert.equal(rPlayQ.status, 301);
    assert.equal(rPlayQ.headers.get('location'), '/play/?demo=1');

    // App-Shell unter /play/
    const appRes = await fetch(`${s.base}/play/`);
    assert.equal(appRes.status, 200);
    assert.match(appRes.headers.get('content-type'), /text\/html/);
    assert.match(appRes.headers.get('permissions-policy'), /camera=\(self\), microphone=\(self\)/);
    const appHtml = await appRes.text();
    assert.ok(appHtml.includes('/js/main.js'), 'App lädt /js/main.js');
    assert.ok(appHtml.includes('/play/manifest.webmanifest'), 'App verlinkt /play/manifest.webmanifest');

    // Legacy-Redirects für alte Reset-Mails und Kamera-QR-Codes
    const rReset = await fetch(`${s.base}/?reset=abc123`, { redirect: 'manual' });
    assert.equal(rReset.status, 302);
    assert.equal(rReset.headers.get('location'), '/play/?reset=abc123');
    const rJoin = await fetch(`${s.base}/?join=ABCD`, { redirect: 'manual' });
    assert.equal(rJoin.status, 302);
    assert.equal(rJoin.headers.get('location'), '/play/?join=ABCD');

    // PWA-Manifest & Service Worker
    const manRes = await fetch(`${s.base}/play/manifest.webmanifest`);
    assert.equal(manRes.status, 200);
    assert.match(manRes.headers.get('content-type'), /application\/manifest\+json/);
    const manifest = await manRes.json();
    assert.equal(manifest.start_url, '/play/');
    assert.equal(manifest.scope, '/play/');

    const playSw = await fetch(`${s.base}/play/sw.js`);
    assert.equal(playSw.status, 200);
    assert.equal(playSw.headers.get('service-worker-allowed'), '/play/');
    assert.equal(playSw.headers.get('cache-control'), 'no-cache');

    const rootSw = await fetch(`${s.base}/sw.js`);
    assert.equal(rootSw.status, 200);
    assert.equal(rootSw.headers.get('service-worker-allowed'), '/');
    assert.equal(rootSw.headers.get('cache-control'), 'no-cache');

    // SEO-Dateien (explizit erlaubt)
    const robots = await fetch(`${s.base}/robots.txt`);
    assert.equal(robots.status, 200);
    assert.match(robots.headers.get('content-type'), /text\/plain/);
    const sitemap = await fetch(`${s.base}/sitemap.xml`);
    assert.equal(sitemap.status, 200);
    assert.match(sitemap.headers.get('content-type'), /application\/xml/);

    // Gesperrte Pfade bleiben 404 (inkl. beliebiger .txt/.md)
    for (const p of ['/server/src/app.js', '/tests/run.mjs', '/.git/config', '/CLAUDE.md', '/package.json', '/fonts/OFL-Cinzel.txt']) {
      assert.equal((await fetch(s.base + p)).status, 404, p);
    }
  } finally { await s.stop(); }
});

test('Hinter dem Proxy: Secure-Cookie und HSTS nur bei X-Forwarded-Proto https, Client-IP aus X-Forwarded-For', async () => {
  const s = await boot({ authRatePerMin: 2 });
  try {
    const plain = await client(s.base)('POST', '/api/auth/register', { email: 'p@x.de', username: 'Paula', password: 'geheim123' });
    assert.doesNotMatch(plain.headers.get('set-cookie'), /Secure/);
    const https = await client(s.base)('POST', '/api/auth/register', { email: 'q@x.de', username: 'Quentin', password: 'geheim123' }, { 'X-Forwarded-Proto': 'https' });
    assert.match(https.headers.get('set-cookie'), /Secure/);
    assert.match(https.headers.get('strict-transport-security'), /max-age/);
    // Rate-Limit je echter Client-IP (rechtestmögliche nicht-private IP), nicht je Proxy-Adresse
    const other = await client(s.base)('GET', '/api/auth/username?name=Zoe', undefined, { 'X-Forwarded-For': '203.0.113.9, 10.0.0.1' });
    assert.equal(other.status, 200);
  } finally { await s.stop(); }
});

test('Sync: hochladen, zweites Gerät bekommt Delta, Löschen, Zustandskonflikt', async () => {
  const s = await boot();
  try {
    const d1 = client(s.base);
    await register(d1, 'c@test.de', 'Carl');
    const d2 = client(s.base);
    await d2('POST', '/api/auth/login', { email: 'c@test.de', password: 'geheim123' });
    const m1 = match501('p1', 'p2', Date.now());
    let r = await d1('POST', '/api/sync', { since: 0, upsert: [m1], state: { mainId: 'p1', profiles: [{ id: 'p1', name: 'Carl' }] } });
    assert.equal(r.status, 200);
    assert.equal(r.body.rev, 1);
    assert.equal(r.body.matches.length, 0); // eigene Änderung kommt nicht zurück
    // Gerät 2 holt alles
    r = await d2('POST', '/api/sync', { since: 0 });
    assert.equal(r.body.matches.length, 1);
    assert.equal(r.body.state.mainId, 'p1');
    // Gerät 2 löscht, Gerät 1 bekommt den Grabstein
    r = await d2('POST', '/api/sync', { since: 1, remove: [m1.id] });
    assert.equal(r.body.rev, 2);
    r = await d1('POST', '/api/sync', { since: 1 });
    assert.deepEqual(r.body.removed, [m1.id]);
    // Zustandskonflikt: Gerät 1 kennt rev 2, Gerät 2 ändert Zustand, Gerät 1 schickt veralteten Zustand
    await d2('POST', '/api/sync', { since: 2, state: { mainId: 'p1', profiles: [{ id: 'p1', name: 'Carl' }, { id: 'p9', name: 'Gast' }] } });
    r = await d1('POST', '/api/sync', { since: 2, state: { mainId: 'p1', profiles: [{ id: 'p1', name: 'Carl' }] } });
    assert.equal(r.body.stateConflict, true);
    assert.equal(r.body.state.profiles.length, 2);
    // Ungültige Daten
    assert.equal((await d1('POST', '/api/sync', { upsert: [{ id: '../x' }] })).status, 400);
    // Spiele des Demo-Spielers (m_sim_…) landen nie im Konto
    const sim = { ...match501('p1', 'p2', Date.now()), id: 'm_sim_000', demo: true };
    r = await d1('POST', '/api/sync', { since: 0, upsert: [sim] });
    assert.equal(r.status, 200);
    r = await d2('POST', '/api/sync', { since: 0 });
    assert.ok(!r.body.matches.some((m) => m.id === 'm_sim_000'));
  } finally { await s.stop(); }
});

test('Freunde: suchen, anfragen, annehmen, Statistik nur für Freunde, entfernen', async () => {
  const s = await boot();
  try {
    const a = client(s.base), b = client(s.base), c = client(s.base);
    const ua = (await register(a, 'a@f.de', 'Anton')).body.user;
    const ub = (await register(b, 'b@f.de', 'Bruno')).body.user;
    await register(c, 'c@f.de', 'Brunhilde');
    // Bruno hat ein 501-Match gespielt
    await b('POST', '/api/sync', { since: 0, upsert: [match501('pb', 'gast', Date.now())], state: { mainId: 'pb', profiles: [{ id: 'pb', name: 'Bruno' }] } });

    const found = (await a('GET', '/api/users/search?q=bru')).body.users;
    assert.deepEqual(found.map((u) => u.username), ['Bruno', 'Brunhilde']);
    assert.equal(found[0].relation, 'none');
    assert.equal((await a('GET', '/api/users/search?q=anton')).body.users.length, 0); // sich selbst nicht

    assert.equal((await a('GET', `/api/friends/${ub.id}`)).status, 403);
    assert.equal((await a('POST', '/api/friends', { username: 'bruno' })).body.status, 'outgoing');
    assert.equal((await a('POST', '/api/friends', { username: 'niemand' })).status, 404);
    let fb = (await b('GET', '/api/friends')).body;
    assert.equal(fb.incoming[0].username, 'Anton');
    assert.equal((await b('POST', `/api/friends/${ua.id}/accept`, {})).body.status, 'friend');

    const fa = (await a('GET', '/api/friends')).body;
    assert.equal(fa.friends[0].username, 'Bruno');
    assert.equal(fa.friends[0].avg, 167);
    const prof = (await a('GET', `/api/friends/${ub.id}`)).body;
    assert.equal(prof.stats.x501.avg, 167);
    assert.equal(prof.stats.x501.highestCo, 141);
    assert.equal(prof.stats.x501.counts.t180, 2);
    assert.equal(prof.stats.total, 1);
    assert.ok(!JSON.stringify(prof).includes('gast')); // keine Mitspieler-Daten

    // Gegenseitige Anfrage wird direkt Freundschaft
    const uc = (await c('GET', '/api/me')).body.user;
    await c('POST', '/api/friends', { username: 'Anton' });
    assert.equal((await a('POST', '/api/friends', { username: 'Brunhilde' })).body.status, 'friend');
    assert.equal((await a('GET', `/api/friends/${uc.id}`)).status, 200);

    // Entfernen
    await b('DELETE', `/api/friends/${ua.id}`);
    assert.equal((await a('GET', `/api/friends/${ub.id}`)).status, 403);
  } finally { await s.stop(); }
});

test('Konto: Name ändern, Passwort ändern (Session-Rotation), andere Geräte abmelden, löschen, Session-Cap', async () => {
  const s = await boot({ maxSessionsPerUser: 3 });
  try {
    const a = client(s.base), a2 = client(s.base), a3 = client(s.base);
    await register(a, 'd@k.de', 'Dora');
    await register(client(s.base), 'e@k.de', 'Emil');
    await a2('POST', '/api/auth/login', { email: 'd@k.de', password: 'geheim123' });
    await a3('POST', '/api/auth/login', { email: 'd@k.de', password: 'geheim123' });
    assert.equal((await a('PATCH', '/api/me', { username: 'emil' })).status, 409);
    assert.equal((await a('PATCH', '/api/me', { username: 'DORA' })).body.user.username, 'DORA');
    // Andere Geräte abmelden
    const rev = await a('POST', '/api/me/logout-all', {});
    assert.equal(rev.status, 200);
    assert.equal(rev.body.revoked, 2);
    assert.equal((await a2('GET', '/api/me')).status, 401);
    assert.equal((await a('GET', '/api/me')).status, 200);
    // Session-Rotation bei Passwortänderung (altes Cookie wird ungültig, neues Cookie funktioniert)
    const uid = (await a('GET', '/api/me')).body.user.id;
    const beforeHash = s.db.prepare('SELECT token_hash FROM sessions WHERE user_id = ?').all(uid).map((x) => x.token_hash);
    assert.equal((await a('POST', '/api/me/password', { current: 'falsch', next: 'neues-pw-1' })).status, 403);
    assert.ok(s.logs.some((e) => e.msg === 'password_verify_failed'));
    const pwRes = await a('POST', '/api/me/password', { current: 'geheim123', next: 'neues-pw-1' });
    assert.equal(pwRes.status, 200);
    assert.match(pwRes.headers.get('set-cookie'), /darts_sid=/);
    const afterHash = s.db.prepare('SELECT token_hash FROM sessions WHERE user_id = ?').all(uid).map((x) => x.token_hash);
    assert.ok(!beforeHash.some((h) => afterHash.includes(h)), 'altes Session-Token muss rotiert worden sein');
    assert.equal((await a('GET', '/api/me')).status, 200);
    // Session-Cap (max 3 pro Konto)
    for (let i = 0; i < 4; i++) await client(s.base)('POST', '/api/auth/login', { email: 'd@k.de', password: 'neues-pw-1' });
    assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?').get(uid).n, 3);
    // Konto löschen
    const del = client(s.base);
    await del('POST', '/api/auth/login', { email: 'd@k.de', password: 'neues-pw-1' });
    assert.equal((await del('DELETE', '/api/me', { password: 'neues-pw-1' })).status, 200);
    assert.equal((await client(s.base)('POST', '/api/auth/login', { email: 'd@k.de', password: 'neues-pw-1' })).status, 401);
    assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM user_state').get().n, 1);
  } finally { await s.stop(); }
});

/** Minimales gültiges WAV (Mono, 8 kHz, n Samples Stille) */
function wav(n = 800) {
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  return b;
}

test('Eigener Caller: Ansage hochladen, auflisten, abrufen, löschen; nur WAV, nur eigene', async () => {
  const s = await boot();
  try {
    const a = client(s.base), b = client(s.base);
    await register(a, 'call@x.de', 'Caller');
    await register(b, 'other@x.de', 'Andere');
    // Rohes PUT mit Cookie: Cookie über einen Login-Request holen
    const login = await fetch(`${s.base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'call@x.de', password: 'geheim123' }) });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const put = (score, body, type = 'audio/wav') => fetch(`${s.base}/api/calls/${score}`, { method: 'PUT', headers: { 'Content-Type': type, Cookie: cookie }, body });
    assert.equal((await put(180, wav())).status, 200);
    assert.equal((await put(181, wav())).status, 400);
    assert.equal((await put(60, Buffer.from('kein wav hier, nur text....................................'))).status, 400);
    assert.equal((await put(60, wav(), 'audio/webm')).status, 415);
    assert.equal((await put(60, Buffer.alloc(500 * 1024))).status, 413);
    const list = await (await fetch(`${s.base}/api/calls`, { headers: { Cookie: cookie } })).json();
    assert.deepEqual(list.calls.map((c) => c.score), [180]);
    const got = await fetch(`${s.base}/api/calls/180`, { headers: { Cookie: cookie } });
    assert.equal(got.headers.get('content-type'), 'audio/wav');
    assert.equal(Buffer.from(await got.arrayBuffer()).toString('ascii', 0, 4), 'RIFF');
    assert.equal((await b('GET', '/api/calls')).body.calls.length, 0); // andere sehen sie nicht
    assert.equal((await b('GET', '/api/calls/180')).status, 404);
    assert.equal((await fetch(`${s.base}/api/calls/180`, { method: 'DELETE', headers: { Cookie: cookie } })).status, 200);
    assert.equal((await fetch(`${s.base}/api/calls/180`, { headers: { Cookie: cookie } })).status, 404);
  } finally { await s.stop(); }
});

test('Logger: Stufen, feste Felder, Fehler mit Stack, gekürzte IP', () => {
  const out = [];
  const log = createLogger({ level: 'info', sink: (e) => out.push(e) });
  log.debug('leise'); log.info('laut', { a: 1, b: undefined });
  log.child({ rid: 'abc' }).error('kaputt', { e: new Error('Boom') });
  assert.deepEqual(out.map((e) => e.msg), ['laut', 'kaputt']);
  assert.equal('b' in out[0], false);
  assert.equal(out[1].rid, 'abc');
  assert.equal(out[1].err, 'Boom');
  assert.match(out[1].stack, /Error: Boom/);
  assert.equal(anonIp('203.0.113.77'), '203.0.113.0');
  assert.equal(anonIp('::ffff:10.1.2.3'), '10.1.2.0');
  assert.equal(anonIp('2001:db8:abcd:12::1'), '2001:db8:abcd::');
});

test('Logging im Server: Request-ID, Anmelde-Ereignisse ohne E-Mail/Passwort, App-Fehler', async () => {
  const s = await boot({ logRequests: true });
  try {
    const a = client(s.base);
    const r = await register(a, 'log@x.de', 'Logger');
    assert.match(r.headers.get('x-request-id'), /^[0-9a-f]{16}$/);
    // eigene Request-ID vom Proxy wird übernommen
    const own = await fetch(`${s.base}/api/auth/username?name=TestUser`, { headers: { 'X-Request-Id': 'proxy-id-12345' } });
    assert.equal(own.headers.get('x-request-id'), 'proxy-id-12345');
    await a('POST', '/api/auth/login', { email: 'log@x.de', password: 'falsch!!!' });
    await a('POST', '/api/auth/login', { email: 'log@x.de', password: 'geheim123' });
    await a('POST', '/api/sync', { since: 0 });                       // Leer-Abgleich → nur debug
    assert.equal((await a('POST', '/api/client-log', { kind: 'error', msg: 'x is undefined', src: '/js/main.js', line: 12 })).status, 200);
    await new Promise((ok) => setTimeout(ok, 30)); // Anfrage-Zeilen entstehen beim „finish“ der Antwort
    const msgs = s.logs.map((e) => `${e.level}:${e.msg}`);
    for (const m of ['info:user_registered', 'warn:login_failed', 'info:login', 'debug:sync', 'warn:client_error']) assert.ok(msgs.includes(m), m);
    const failed = s.logs.find((e) => e.msg === 'login_failed');
    assert.equal(failed.reason, 'bad_password');
    const req401 = s.logs.find((e) => e.msg === 'req' && e.s === 401);
    assert.equal(req401.level, 'warn');
    assert.equal(req401.err, 'bad_credentials');
    assert.ok(s.logs.every((e) => e.rid || e.msg === 'db_migrated'), 'jede Anfrage-Zeile hat eine rid');
    const all = JSON.stringify(s.logs);
    assert.ok(!all.includes('log@x.de') && !all.includes('geheim123') && !all.includes('darts_sid'), 'keine E-Mail, kein Passwort, kein Cookie');
    // statische Dateien erzeugen keine Logzeilen (außer bei Fehlern)
    const n = s.logs.length;
    await fetch(`${s.base}/shared/stats.js`);
    await new Promise((ok) => setTimeout(ok, 20));
    assert.equal(s.logs.length, n);
  } finally { await s.stop(); }
});

test('Gegen Freunde: Online-Spiel einladen, annehmen, abwechselnd schreiben, Konflikt; Spiel auf fremdem Gerät bestätigen', async () => {
  const s = await boot();
  try {
    const a = client(s.base), b = client(s.base), c = client(s.base);
    const ua = (await register(a, 'a@g.de', 'Anna')).body.user;
    const ub = (await register(b, 'b@g.de', 'Ben')).body.user;
    await register(c, 'c@g.de', 'Carl');
    await a('POST', '/api/sync', { since: 0, state: { mainId: 'pa', profiles: [{ id: 'pa', name: 'Anna' }] } });
    await b('POST', '/api/sync', { since: 0, state: { mainId: 'pb', profiles: [{ id: 'pb', name: 'Ben' }] } });
    const m = createMatch('x01', [['pa'], ['pb']], { start: 501, out: 'double', mode: 'legs', target: 1 }, 0);
    assert.equal((await a('POST', '/api/games', { to: ub.id, match: m })).status, 403);       // noch keine Freunde
    await a('POST', '/api/friends', { username: 'Ben' }); await b('POST', `/api/friends/${ua.id}/accept`, {});
    const fl = (await a('GET', '/api/friends')).body.friends[0];
    assert.equal(fl.pid, 'pb');

    assert.equal((await a('POST', '/api/games', { to: ub.id, match: m })).status, 201);
    const inbox = (await b('GET', '/api/games/inbox')).body.invites;
    assert.equal(inbox[0].host, 'Anna');
    assert.equal((await c('GET', `/api/games/${m.id}`)).status, 404);                          // Fremde sehen nichts
    const g = (await b('POST', `/api/games/${m.id}/accept`, {})).body;
    assert.equal(g.status, 'active');
    assert.equal((await a('GET', `/api/games/${m.id}?rev=${g.rev}`)).body.same, true);
    X.submitSum(m, 100);
    const w = (await a('PUT', `/api/games/${m.id}`, { rev: g.rev, match: m })).body;
    assert.equal(w.rev, g.rev + 1);
    const stale = await b('PUT', `/api/games/${m.id}`, { rev: g.rev, match: m });           // alter Stand → 409 mit aktuellem
    assert.equal(stale.status, 409);
    assert.equal(stale.body.game.rev, w.rev);
    const seen = (await b('GET', `/api/games/${m.id}?rev=${g.rev}`)).body;
    assert.equal(seen.match.legs[0].turns[0].score, 100);
    await b('POST', `/api/games/${m.id}/abort`, {});
    assert.equal((await a('GET', `/api/games/${m.id}`)).body.status, 'aborted');

    // Auf Annas Gerät gespielt → Ben muss bestätigen, erst dann ist es in seinem Konto
    const done = match501('pa', 'pb', Date.now()); done.done = true;
    assert.equal((await a('POST', '/api/confirms', { to: ub.id, match: done })).status, 201);
    const list = (await b('GET', '/api/confirms')).body.confirms;
    assert.equal(list.length, 1); assert.equal(list[0].sender, 'Anna');
    assert.equal((await b('GET', `/api/friends/${ua.id}`)).status, 200);
    let st = (await a('GET', `/api/friends/${ub.id}`)).body.stats;
    assert.equal(st.total, 0);
    assert.equal((await b('POST', `/api/confirms/${list[0].id}`, { accept: true })).body.ok, true);
    st = (await a('GET', `/api/friends/${ub.id}`)).body.stats;
    assert.equal(st.total, 1);
    const sync = (await b('POST', '/api/sync', { since: 0 })).body;
    assert.ok(sync.matches.some((x) => x.id === done.id));                                   // Bens Geräte bekommen es per Sync
    assert.equal((await b('GET', '/api/confirms')).body.confirms.length, 0);
  } finally { await s.stop(); }
});

test('Kamera-Kopplung: nur gleiches Konto erlaubt (IDOR-Schutz), Nachrichten in beide Richtungen', async () => {
  const s = await boot();
  try {
    const cam = client(s.base), ctl = client(s.base), stranger = client(s.base);
    await register(cam, 'cam@k.de', 'KameraA');
    await ctl('POST', '/api/auth/login', { email: 'cam@k.de', password: 'geheim123' }); // zweites Gerät im SELBEN Konto
    await register(stranger, 'fremd@k.de', 'Fremder');
    const { code } = (await cam('POST', '/api/camlink', {})).body;
    assert.match(code, /^\d{6}$/);
    assert.equal((await ctl('POST', '/api/camlink/000000/join', {})).status, 404);
    // Fremdes Konto darf Raum weder betreten, auslesen, steuern, übernehmen noch löschen
    assert.equal((await stranger('POST', `/api/camlink/${code}/join`, {})).status, 404);
    assert.equal((await stranger('GET', `/api/camlink/${code}/recv?side=ctl&after=0`)).status, 404);
    assert.equal((await stranger('POST', `/api/camlink/${code}/send`, { from: 'ctl', msgs: [{ type: 'stop' }] })).status, 404);
    assert.equal((await stranger('DELETE', `/api/camlink/${code}`)).status, 404);
    const hijacked = await stranger('POST', '/api/camlink', { code });
    assert.notEqual(hijacked.body.code, code, 'fremder Code darf nie übernommen werden');
    assert.ok(s.logs.some((e) => e.msg === 'camlink_forbidden'));

    // Eigenes zweites Gerät darf beitreten und kommunizieren
    assert.equal((await ctl('POST', `/api/camlink/${code}/join`, {})).body.ok, true);
    await cam('POST', `/api/camlink/${code}/send`, { from: 'cam', msgs: [{ type: 'throw', label: 'T20' }, { type: 'calibrationStatus', ok: true }] });
    const r1 = (await ctl('GET', `/api/camlink/${code}/recv?side=ctl&after=0`)).body;
    assert.deepEqual(r1.msgs.map((m) => m.type), ['throw', 'calibrationStatus']);
    const r2 = (await ctl('GET', `/api/camlink/${code}/recv?side=ctl&after=${r1.msgs[1].seq}`)).body;
    assert.equal(r2.msgs.length, 0);
    await ctl('POST', `/api/camlink/${code}/send`, { from: 'ctl', msgs: [{ type: 'turnChanged', name: 'Lasse' }] });
    assert.equal((await cam('GET', `/api/camlink/${code}/recv?side=cam&after=0`)).body.msgs[0].name, 'Lasse');
    assert.equal((await cam('POST', '/api/camlink', { code })).body.code, code); // derselbe eigene Code nach Neustart
    assert.equal((await cam('GET', '/api/camlink/mine')).body.code, code);        // gleiches Konto findet die Kamera
    const cam2 = (await cam('POST', '/api/camlink', {})).body.code;               // zweite Kamera im selben Konto
    assert.deepEqual((await cam('GET', '/api/camlink/mine')).body.codes, [code, cam2]);
    assert.equal((await stranger('GET', '/api/camlink/mine')).body.code, hijacked.body.code); // nur eigene Kameras
  } finally { await s.stop(); }
});

test('SQLite friend_summary: wird beim Sync vorberechnet, bei reinen UI-Prefs beibehalten', async () => {
  const s = await boot();
  try {
    const b = client(s.base);
    const ub = (await register(b, 'sum@f.de', 'SumUser')).body.user;
    await b('POST', '/api/sync', { since: 0, upsert: [match501('pb', 'gast', Date.now())], state: { mainId: 'pb', profiles: [{ id: 'pb', name: 'SumUser' }], prefs: { showAvg: true } } });
    const row1 = s.db.prepare('SELECT rev, friend_summary, friend_summary_rev FROM user_state WHERE user_id = ?').get(ub.id);
    assert.equal(row1.friend_summary_rev, row1.rev);
    assert.equal(JSON.parse(row1.friend_summary).stats.x501.avg, 167);
    // Reine Pref-Änderung (showAvg false) → friend_summary_rev wird ohne Neuberechnung mitgezogen
    await b('POST', '/api/sync', { since: row1.rev, state: { mainId: 'pb', profiles: [{ id: 'pb', name: 'SumUser' }], prefs: { showAvg: false } } });
    const row2 = s.db.prepare('SELECT rev, friend_summary, friend_summary_rev FROM user_state WHERE user_id = ?').get(ub.id);
    assert.equal(row2.rev, row1.rev + 1);
    assert.equal(row2.friend_summary_rev, row2.rev);
    assert.equal(row2.friend_summary, row1.friend_summary);
  } finally { await s.stop(); }
});

test('Passwort-Hashing: parallele scrypt-Aufrufe werden sauber begrenzt und alle korrekt geprüft', async () => {
  const hashes = await Promise.all(Array.from({ length: 6 }, (_, i) => hashPassword(`pw-test-${i}`, 10)));
  const checks = await Promise.all(hashes.map((h, i) => verifyPassword(`pw-test-${i}`, h)));
  assert.deepEqual(checks, [true, true, true, true, true, true]);
});

test('Mailversand: Gmail-Config, HTML-Vorlage (escaped), MIME multipart und kompletter SMTP-Ablauf', async () => {
  const cfg = loadConfig({ GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop' });
  assert.equal(cfg.mail.host, 'smtp.gmail.com');
  assert.equal(cfg.mail.port, 465);
  assert.equal(cfg.mail.user, 'mail.jmahler@gmail.com');
  assert.equal(cfg.mail.pass, 'abcdefghijklmnop'); // Leerzeichen entfernt

  const tpl = passwordResetMail({ username: 'Paul<script>', link: 'https://dartvader.pro/play/?reset=tok123', minutes: 60 });
  assert.ok(!tpl.html.includes('<script>'), 'Username in HTML-Mail muss escaped sein');
  assert.match(tpl.html, /Paul&lt;script&gt;/);
  assert.match(tpl.html, /https:\/\/dartvader\.pro\/play\/\?reset=tok123/);

  const mime = buildMimeMessage({ from: cfg.mail.from, to: 'u@test.de', ...tpl, host: cfg.mail.host });
  assert.match(mime, /Content-Type: multipart\/alternative/);
  assert.match(mime, /Content-Type: multipart\/related/);
  assert.match(mime, /Content-ID: <dartvader-logo>/);
  assert.match(mime, /Content-Type: text\/plain; charset=utf-8/);
  assert.match(mime, /Content-Type: text\/html; charset=utf-8/);
  assert.match(mime, /Content-Transfer-Encoding: quoted-printable/);
  assert.match(mime, /Date: .+\+0000/);
  assert.match(mime, /Reply-To: mail\.jmahler@gmail\.com/);
  assert.ok(!mime.includes('Message-ID:'), 'bei Gmail keine gefälschte Message-ID setzen');
  assert.ok(!mime.includes('Auto-Submitted:'), 'kein Auto-Submitted-Header');
  // Bei eigener Domain (dartvader.pro) wird eine passende Message-ID erzeugt
  const ownMime = buildMimeMessage({ from: 'Dartvader <noreply@dartvader.pro>', to: 'u@test.de', ...tpl, host: 'smtp.resend.com' });
  assert.match(ownMime, /Message-ID: <[^>\s]+@dartvader\.pro>/);
  assert.match(encodeQuotedPrintable('Grüße = 100% '), /Gr=C3=BC=C3=9Fe =3D 100%=20/);

  // Echter SMTP-Dialog gegen lokalen Mock-Server (inkl. mehrzeiligem EHLO und AUTH LOGIN)
  const received = { cmds: [], data: '' };
  const mock = net.createServer((sock) => {
    let step = 0, inData = false, buf = '';
    sock.write('220 mock.smtp ESMTP ready\r\n');
    sock.setEncoding('utf8');
    sock.on('data', (chunk) => {
      buf += chunk;
      if (inData) {
        const end = buf.indexOf('\r\n.\r\n');
        if (end >= 0) { received.data = buf.slice(0, end); buf = buf.slice(end + 5); inData = false; sock.write('250 2.0.0 OK\r\n'); }
        return;
      }
      let idx;
      while ((idx = buf.indexOf('\r\n')) >= 0) {
        const line = buf.slice(0, idx); buf = buf.slice(idx + 2);
        received.cmds.push(line);
        if (line.startsWith('EHLO')) sock.write('250-mock.smtp\r\n250 AUTH LOGIN\r\n');
        else if (line === 'AUTH LOGIN') { step = 1; sock.write('334 VXNlcm5hbWU6\r\n'); }
        else if (step === 1) { step = 2; sock.write('334 UGFzc3dvcmQ6\r\n'); }
        else if (step === 2) { step = 0; sock.write('235 2.7.0 Accepted\r\n'); }
        else if (line.startsWith('MAIL FROM:') || line.startsWith('RCPT TO:')) sock.write('250 OK\r\n');
        else if (line === 'DATA') { inData = true; sock.write('354 End data with <CR><LF>.<CR><LF>\r\n'); break; }
        else if (line === 'QUIT') { sock.write('221 Bye\r\n'); sock.end(); }
      }
    });
  });
  await new Promise((ok) => mock.listen(0, '127.0.0.1', ok));
  try {
    await sendSmtp({ host: '127.0.0.1', port: mock.address().port, secure: false, user: cfg.mail.user, pass: cfg.mail.pass, from: cfg.mail.from }, { to: 'u@test.de', ...tpl });
    assert.equal(received.cmds[0], 'EHLO localhost');
    assert.equal(received.cmds[1], 'AUTH LOGIN');
    assert.equal(Buffer.from(received.cmds[2], 'base64').toString('utf8'), 'mail.jmahler@gmail.com');
    assert.equal(Buffer.from(received.cmds[3], 'base64').toString('utf8'), 'abcdefghijklmnop');
    assert.equal(received.cmds[4], 'MAIL FROM:<mail.jmahler@gmail.com>');
    assert.equal(received.cmds[5], 'RCPT TO:<u@test.de>');
    assert.match(received.data, /Content-Type: multipart\/alternative/);
  } finally {
    await new Promise((ok) => mock.close(ok));
  }
});

test('Dart-Scan-Protokoll: Foto + Meta landen in DATA_DIR/dartscans, Log-Zeile dart_scan, nur angemeldet', async () => {
  const { mkdtempSync, readdirSync, readFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const dir = mkdtempSync(`${tmpdir()}/dscan-`);
  const s = await boot({ dataDir: dir });
  try {
    const a = client(s.base);
    await register(a, 'scan@x.de', 'Scanner');
    const login = await fetch(`${s.base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'scan@x.de', password: 'geheim123' }) });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const meta = encodeURIComponent(JSON.stringify({ ok: false, step: 'features', err: 'Barrel nicht gefunden', zones: { L: 300 } }));
    const post = (h) => fetch(`${s.base}/api/dartscan`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'X-Scan-Meta': meta, ...h }, body: Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]) });
    assert.equal((await post({})).status, 401);
    assert.equal((await post({ Cookie: cookie })).status, 200);
    const files = readdirSync(`${dir}/dartscans`).sort();
    assert.equal(files.length, 2);
    assert.ok(files[0].endsWith('_fail.jpg') && files[1].endsWith('_fail.json'));
    const m = JSON.parse(readFileSync(`${dir}/dartscans/${files[1]}`, 'utf8'));
    assert.equal(m.step, 'features'); assert.equal(m.zones.L, 300); assert.equal(m.bytes, 6);
    assert.ok(s.logs.some((e) => e.msg === 'dart_scan' && e.level === 'warn' && e.err === 'Barrel nicht gefunden'));
  } finally { await s.stop(); rmSync(dir, { recursive: true, force: true }); }
});
