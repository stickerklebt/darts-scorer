/* HTTP-Anwendung: Sicherheits-Header, API-Routen, statische Dateien, Fehlerbehandlung, Request-Log.
   createApp() ist ohne Netzwerk testbar (tests/server.test.mjs startet sie auf einem freien Port). */
import { performance } from 'node:perf_hooks';
import { randomBytes } from 'node:crypto';
import { anonIp } from './log.js';
import { HttpError, sendJson, readJson, readBinary, clientIp, isHttps } from './http.js';
import { createRouter } from './router.js';
import { createSessions } from './sessions.js';
import { createLimiter } from './ratelimit.js';
import { createStatic } from './static.js';
import { authRoutes } from './routes/auth.js';
import { accountRoutes } from './routes/account.js';
import { syncRoutes } from './routes/sync.js';
import { friendRoutes } from './routes/friends.js';
import { callerRoutes } from './routes/caller.js';
import { clientLogRoutes } from './routes/client-log.js';
import { gameRoutes } from './routes/games.js';
import { camlinkRoutes } from './routes/camlink.js';
import { dartscanRoutes } from './routes/dartscan.js';
import { analyticsRoutes } from './routes/analytics.js';

const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'",
  "connect-src 'self'", "media-src 'self' blob: data:", "manifest-src 'self'", "worker-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');

export function createApp({ config, db, log }) {
  const sessions = createSessions(db, config);
  const limits = {
    auth: createLimiter({ limit: config.authRatePerMin, windowMs: 60e3 }),
    login: createLimiter({ limit: 10, windowMs: 15 * 60e3 }),      // Fehlversuche je IP + Konto
    loginAccount: createLimiter({ limit: 20, windowMs: 15 * 60e3 }), // Fehlversuche je Konto über alle IPs
    account: createLimiter({ limit: 15, windowMs: 15 * 60e3 }),    // Passwort ändern, Löschen, Umbenennen, Logout-All
    reset: createLimiter({ limit: 10, windowMs: 15 * 60e3 }),      // Passwort-Reset-Versuche je IP
    sync: createLimiter({ limit: 240, windowMs: 60e3 }),
    search: createLimiter({ limit: 90, windowMs: 60e3 }),
    clientLog: createLimiter({ limit: 20, windowMs: 60e3 }),       // Fehlermeldungen aus der App je IP
    camlink: createLimiter({ limit: 900, windowMs: 60e3 }),        // Kamera-Kopplung: beide Geräte fragen oft nach
    forgot: createLimiter({ limit: 3, windowMs: 60 * 60e3 }),      // Passwort-vergessen-Mails je Konto und Stunde
    dartscan: createLimiter({ limit: 30, windowMs: 60 * 60e3 }),   // Dart-Fotos fürs Protokoll je Konto und Stunde
    analytics: createLimiter({ limit: 60, windowMs: 60e3 }),       // Marketing-Webanalyse je IP und Minute
  };
  const router = createRouter();
  const deps = { db, sessions, config, limits, log };
  const camlink = camlinkRoutes(router, deps);
  authRoutes(router, deps);
  accountRoutes(router, { ...deps, camlink });
  syncRoutes(router, deps);
  friendRoutes(router, deps);
  callerRoutes(router, deps);
  clientLogRoutes(router, deps);
  gameRoutes(router, deps);
  dartscanRoutes(router, deps);
  const analytics = analyticsRoutes(router, deps);
  router.get('/healthz', () => { db.prepare('SELECT 1').get(); return { ok: true }; }, { public: true });
  const serveStatic = createStatic(config.appDir, {
    onSiteView: (req, url, lang) => analytics.recordSiteView({ req, url, lang, ip: clientIp(req, config.trustProxy) }),
  });

  function securityHeaders(req, res, pathname) {
    const isApp = pathname === '/play' || pathname.startsWith('/play/') || pathname.startsWith('/api/');
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', isApp
      ? 'camera=(self), microphone=(self), geolocation=(), payment=()'
      : 'camera=(), microphone=(), geolocation=(), payment=()');
    if (isHttps(req, config.trustProxy)) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }

  /** Schreibende Anfragen nur von der eigenen Seite (zusätzlich zu SameSite-Cookie und JSON-Pflicht). */
  function checkOrigin(req) {
    if (req.headers['sec-fetch-site'] === 'cross-site') throw new HttpError(403, 'forbidden', 'Anfrage von fremder Seite.');
    const origin = req.headers.origin;
    if (!origin || origin === 'null') return;
    const host = (config.trustProxy && String(req.headers['x-forwarded-host'] || '').split(',')[0].trim()) || req.headers.host;
    let o;
    try { o = new URL(origin).host; } catch { o = ''; }
    if (o !== host) throw new HttpError(403, 'forbidden', 'Anfrage von fremder Seite.');
  }

  async function api(req, res, url) {
    const hit = router.match(req.method, url.pathname);
    if (hit === 'method') throw new HttpError(405, 'method', 'Methode nicht erlaubt.');
    if (!hit) throw new HttpError(404, 'not_found', 'Unbekannte Adresse.');
    if (req.method !== 'GET' && req.method !== 'HEAD') checkOrigin(req);
    const user = sessions.user(req, res);
    res.locals.user = user?.id;
    const c = {
      req, res, log: res.locals.log.child({ u: user?.id }), params: hit.params, query: url.searchParams, ip: clientIp(req, config.trustProxy),
      user,
      json: () => readJson(req, config.maxBodyBytes),
      binary: (limit, types) => readBinary(req, limit, types),
    };
    if (!hit.route.opts.public && !c.user) throw new HttpError(401, 'unauthenticated', 'Bitte anmelden.');
    const out = await hit.route.handler(c);
    if (res.headersSent) return;
    if (out && typeof out.status === 'number' && 'body' in out) sendJson(res, out.status, out.body);
    else sendJson(res, 200, out ?? { ok: true });
  }

  /** Request-ID: von nginx/Proxy übernehmen (X-Request-Id), sonst neu. Steht in jeder Logzeile der Anfrage und im Antwort-Header. */
  const requestId = (req) => {
    const h = String(req.headers['x-request-id'] || '');
    return /^[\w-]{8,64}$/.test(h) ? h : randomBytes(8).toString('hex');
  };
  const SLOW_MS = 1500;

  /** Eine Zeile pro Anfrage. Statische Dateien nur bei Fehlern (sonst Rauschen), Stufe nach Status. */
  function logRequest(req, res, url, ms) {
    if (!config.logRequests || url.pathname === '/healthz') return;
    const api = url.pathname.startsWith('/api/'), s = res.statusCode, L = res.locals;
    const page = url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/play/' || url.pathname === '/play/index.html';
    if (!api && s < 400 && !page) return;
    if (L.quiet && s < 400 && ms <= SLOW_MS) return; // regelmäßige Abfragen (laufendes Online-Spiel, Einladungen) nicht protokollieren
    const expected = s === 401 && url.pathname === '/api/me'; // App fragt beim Start, ob jemand angemeldet ist
    let level = s >= 500 ? 'error' : s >= 400 && !expected && s !== 404 ? 'warn' : 'info';
    if (ms > SLOW_MS && level === 'info') level = 'warn';
    L.log[level](ms > SLOW_MS ? 'req_slow' : 'req', {
      m: req.method, p: url.pathname, s, ms: Math.round(ms), u: L.user, ip: anonIp(clientIp(req, config.trustProxy)),
      bytes: Number(res.getHeader('content-length')) || undefined, err: L.err,
    });
  }

  const handler = async (req, res) => {
    const t0 = performance.now();
    const rid = requestId(req);
    res.locals = { rid, log: log.child({ rid }) };
    res.setHeader('X-Request-Id', rid);
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch { res.writeHead(400).end(); return; }
    res.on('finish', () => logRequest(req, res, url, performance.now() - t0));
    res.on('close', () => { if (!res.writableFinished) res.locals.log.warn('req_aborted', { m: req.method, p: url.pathname, ms: Math.round(performance.now() - t0) }); });
    securityHeaders(req, res, url.pathname);
    try {
      if (url.pathname.startsWith('/api/') || url.pathname === '/healthz') return await api(req, res, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'method', 'Methode nicht erlaubt.');
      if (/^\/(de|en|nl)$/.test(url.pathname)) { // Sprach-URLs der Startseite immer mit Schrägstrich
        res.writeHead(301, { Location: `${url.pathname}/${url.search}`, 'Cache-Control': 'no-cache' });
        res.end();
        return;
      }
      if (/^\/(impressum|datenschutz|nutzungsbedingungen|imprint|privacy|terms)\/$/.test(url.pathname)) { // Rechtstext-Seiten kanonisch ohne Schrägstrich
        res.writeHead(301, { Location: `${url.pathname.slice(0, -1)}${url.search}`, 'Cache-Control': 'no-cache' });
        res.end();
        return;
      }
      if (url.pathname === '/play') {
        res.writeHead(301, { Location: `/play/${url.search}`, 'Cache-Control': 'no-cache' });
        res.end();
        return;
      }
      if ((url.pathname === '/' || url.pathname === '/index.html') && (url.searchParams.has('reset') || url.searchParams.has('join'))) {
        res.writeHead(302, { Location: `/play/${url.search}`, 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      if (!(await serveStatic(req, res, url.pathname, url))) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Nicht gefunden'); }
    } catch (e) {
      if (res.headersSent) { res.locals.log.error('response_failed', { p: url.pathname, e }); res.destroy(); return; }
      if (e instanceof HttpError) {
        res.locals.err = e.code;
        const headers = e.extra?.retryAfter ? { 'Retry-After': String(e.extra.retryAfter) } : {};
        sendJson(res, e.status, { error: e.code, message: e.message, ...(e.extra || {}) }, headers);
      } else {
        res.locals.err = 'internal';
        res.locals.log.error('unhandled', { m: req.method, p: url.pathname, u: res.locals.user, e });
        // Request-ID mitschicken: wer einen Fehler meldet, kann sie nennen → passende Logzeile finden
        sendJson(res, 500, { error: 'internal', message: `Interner Fehler. Bitte später erneut versuchen (Fehler-Nr. ${rid}).`, rid });
      }
    }
  };

  return {
    handler, sessions, analytics,
    close() { Object.values(limits).forEach((l) => l.stop()); camlink.stop(); },
  };
}
