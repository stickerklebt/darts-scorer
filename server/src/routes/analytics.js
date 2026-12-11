/* Zweistufige First-Party-Webanalyse für die Marketing-Website (dartvader.pro, nicht /play/):
   Stufe 1 (cookiefrei, Art. 6 Abs. 1 lit. f DSGVO): Server zählt Seitenaufrufe, tägliche Besucher, Sprache, Gerät,
     Referrer-Domain und UTM-Kampagnen über einen flüchtigen, nur im RAM liegenden Tages-Salt (Einweg-Hash).
     IP-Adressen werden NICHT in der Statistik-Datenbank gespeichert; der Tages-Salt verfällt um Mitternacht UTC.
   Stufe 2 (mit Cookie-Einwilligung dv_consent=stats, Art. 6 Abs. 1 lit. a DSGVO / § 25 Abs. 1 TDDDG):
     Erkennt mehrtägige Wiederkehrer (dv_aid) und misst CTA-Klicks, Instagram-Klicks, Sprachwechsel & Scroll-Abschnitte.
   Automatische Löschung nach 180 Tagen (sweep()). Auswertung: GET /api/analytics/summary oder bash deploy/stats.sh. */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { HttpError, parseCookies } from '../http.js';

export const ANALYTICS_RETENTION_DAYS = 180;
const DAY_MS = 86_400_000;
const ALLOWED_EV = new Set(['pageview', 'cta', 'section', 'outbound', 'lang']);
const ALLOWED_PATH = new Set(['/', '/de/', '/en/', '/nl/']);
const ALLOWED_LANG = new Set(['de', 'en', 'nl']);
const ALLOWED_DEVICE = new Set(['mobile', 'tablet', 'desktop']);
const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|discordbot|preview|headless|curl|wget|lighthouse|pingdom|uptime|python-requests|go-http-client/i;

const cleanToken = (v, max = 64) => {
  if (typeof v !== 'string') return null;
  const s = v.trim().toLowerCase().replace(/[^a-z0-9._:/-]/g, '').slice(0, max);
  return s || null;
};

const cleanVid = (v) => {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return /^[a-zA-Z0-9_-]{12,64}$/.test(s) && !s.startsWith('d_') ? s : null;
};

const cleanHost = (v) => {
  if (typeof v !== 'string') return null;
  const raw = v.trim();
  if (!raw) return null;
  let host = raw;
  if (raw.includes('://')) {
    try { host = new URL(raw).hostname; } catch { return null; }
  }
  host = host.toLowerCase().replace(/^www\./, '').slice(0, 120);
  if (!host || host === 'dartvader.pro' || host === 'localhost' || host === '127.0.0.1') return null;
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : null;
};

const deviceFromUa = (ua = '') => {
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) return 'tablet';
  if (/mobi|iphone|ipod|android/i.test(ua)) return 'mobile';
  return 'desktop';
};

function safeEq(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  return ba.length > 0 && ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Aggregierte Auswertung für den Zeitraum der letzten `days` Tage (rein lesend, auch von deploy/stats.sh genutzt). */
export function queryAnalyticsSummary(db, days = 30, now = Date.now()) {
  const d = Math.max(1, Math.min(ANALYTICS_RETENTION_DAYS, Math.floor(Number(days) || 30)));
  const since = now - d * DAY_MS;

  const totals = db.prepare(`
    SELECT
      SUM(CASE WHEN ev = 'pageview' THEN 1 ELSE 0 END) AS pageviews,
      COUNT(DISTINCT CASE WHEN ev = 'pageview' THEN vid END) AS visitors,
      COUNT(DISTINCT CASE WHEN vid NOT LIKE 'd_%' THEN vid END) AS consented_visitors,
      SUM(CASE WHEN ev = 'cta' THEN 1 ELSE 0 END) AS cta_clicks,
      COUNT(DISTINCT CASE WHEN ev = 'cta' THEN vid END) AS cta_visitors,
      SUM(CASE WHEN ev = 'outbound' THEN 1 ELSE 0 END) AS outbound_clicks
    FROM site_events WHERE ts >= ?
  `).get(since);

  const returning = db.prepare(`
    SELECT COUNT(*) AS n FROM (
      SELECT vid FROM site_events WHERE ev = 'pageview' AND vid NOT LIKE 'd_%' AND ts >= ?
      GROUP BY vid
      HAVING COUNT(DISTINCT strftime('%Y-%m-%d', ts / 1000, 'unixepoch')) > 1
    )
  `).get(since)?.n || 0;

  const daily = db.prepare(`
    SELECT
      strftime('%Y-%m-%d', ts / 1000, 'unixepoch') AS day,
      SUM(CASE WHEN ev = 'pageview' THEN 1 ELSE 0 END) AS pageviews,
      COUNT(DISTINCT CASE WHEN ev = 'pageview' THEN vid END) AS visitors,
      SUM(CASE WHEN ev = 'cta' THEN 1 ELSE 0 END) AS cta_clicks
    FROM site_events WHERE ts >= ?
    GROUP BY day ORDER BY day ASC
  `).all(since);

  const byLang = db.prepare(`
    SELECT
      lang,
      SUM(CASE WHEN ev = 'pageview' THEN 1 ELSE 0 END) AS pageviews,
      COUNT(DISTINCT CASE WHEN ev = 'pageview' THEN vid END) AS visitors,
      SUM(CASE WHEN ev = 'cta' THEN 1 ELSE 0 END) AS cta_clicks
    FROM site_events WHERE ts >= ?
    GROUP BY lang ORDER BY pageviews DESC
  `).all(since);

  const byDevice = db.prepare(`
    SELECT
      device,
      SUM(CASE WHEN ev = 'pageview' THEN 1 ELSE 0 END) AS pageviews,
      COUNT(DISTINCT CASE WHEN ev = 'pageview' THEN vid END) AS visitors
    FROM site_events WHERE ts >= ?
    GROUP BY device ORDER BY visitors DESC
  `).all(since);

  const byCta = db.prepare(`
    SELECT COALESCE(target, 'unknown') AS target, COUNT(*) AS clicks, COUNT(DISTINCT vid) AS visitors
    FROM site_events WHERE ev = 'cta' AND ts >= ?
    GROUP BY target ORDER BY clicks DESC
  `).all(since);

  const bySection = db.prepare(`
    SELECT COALESCE(target, 'unknown') AS section, COUNT(DISTINCT vid) AS visitors, COUNT(*) AS views
    FROM site_events WHERE ev = 'section' AND ts >= ?
    GROUP BY target ORDER BY visitors DESC
  `).all(since);

  const topReferrers = db.prepare(`
    SELECT ref_host AS host, COUNT(DISTINCT vid) AS visitors, COUNT(*) AS pageviews
    FROM site_events WHERE ev = 'pageview' AND ref_host IS NOT NULL AND ts >= ?
    GROUP BY ref_host ORDER BY visitors DESC LIMIT 15
  `).all(since);

  const topCampaigns = db.prepare(`
    SELECT
      COALESCE(utm_source, '') AS source,
      COALESCE(utm_medium, '') AS medium,
      COALESCE(utm_camp, '') AS campaign,
      COUNT(DISTINCT CASE WHEN ev = 'pageview' THEN vid END) AS visitors,
      SUM(CASE WHEN ev = 'cta' THEN 1 ELSE 0 END) AS cta_clicks
    FROM site_events
    WHERE ts >= ? AND (utm_source IS NOT NULL OR utm_medium IS NOT NULL OR utm_camp IS NOT NULL)
    GROUP BY source, medium, campaign
    ORDER BY visitors DESC LIMIT 15
  `).all(since);

  const pv = Number(totals?.pageviews || 0);
  const vis = Number(totals?.visitors || 0);
  const consVis = Number(totals?.consented_visitors || 0);
  const ctaVis = Number(totals?.cta_visitors || 0);

  return {
    periodDays: d,
    from: new Date(since).toISOString(),
    to: new Date(now).toISOString(),
    totals: {
      pageviews: pv,
      visitors: vis,
      consentedVisitors: consVis,
      consentRate: vis > 0 ? Math.min(100, Math.round((consVis / vis) * 1000) / 10) : 0,
      returningVisitors: Number(returning),
      ctaClicks: Number(totals?.cta_clicks || 0),
      ctaVisitors: ctaVis,
      ctaRate: consVis > 0 ? Math.round((ctaVis / consVis) * 1000) / 10 : 0,
      outboundClicks: Number(totals?.outbound_clicks || 0),
    },
    daily,
    byLang,
    byDevice,
    byCta,
    bySection,
    topReferrers,
    topCampaigns,
  };
}

export function analyticsRoutes(r, { db, config, limits }) {
  const ins = db.prepare(`
    INSERT INTO site_events (ts, vid, ev, path, lang, target, ref_host, utm_source, utm_medium, utm_camp, device)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const delOld = db.prepare('DELETE FROM site_events WHERE ts < ?');

  // Flüchtiger Tages-Salt ausschließlich im RAM – wird bei Tageswechsel (UTC) verworfen, nie auf Platte gespeichert
  let saltDay = '';
  let saltBuf = null;
  const dailyHash = (ip, ua, now) => {
    const day = new Date(now).toISOString().slice(0, 10);
    if (day !== saltDay || !saltBuf) {
      saltDay = day;
      saltBuf = randomBytes(32);
    }
    const h = createHash('sha256').update(saltBuf).update('|').update(String(ip || '')).update('|').update(String(ua || '').slice(0, 200)).digest('hex');
    return `d_${h.slice(0, 16)}`;
  };

  /** Stufe 1: Cookiefreier Seitenaufruf direkt beim Ausliefern der Marketing-Website (Bots & Prefetch werden ignoriert). */
  function recordSiteView({ req, url, lang, ip }) {
    try {
      if (req.method !== 'GET') return;
      const purpose = `${req.headers['sec-purpose'] || ''} ${req.headers.purpose || ''}`.toLowerCase();
      if (purpose.includes('prefetch') || purpose.includes('preview')) return;
      const ua = String(req.headers['user-agent'] || '');
      if (BOT_RE.test(ua)) return;

      const now = Date.now();
      const ck = parseCookies(req.headers.cookie);
      const consentedVid = ck.dv_consent === 'stats' ? cleanVid(ck.dv_aid) : null;
      const vid = consentedVid || dailyHash(ip, ua, now);
      const rawPath = url.pathname === '/index.html' ? '/' : url.pathname;
      const path = ALLOWED_PATH.has(rawPath) ? rawPath : `/${ALLOWED_LANG.has(lang) ? lang : 'en'}/`;
      const normLang = ALLOWED_LANG.has(lang) ? lang : 'en';

      ins.run(
        now,
        vid,
        'pageview',
        path,
        normLang,
        null,
        cleanHost(req.headers.referer),
        cleanToken(url.searchParams.get('utm_source'), 48),
        cleanToken(url.searchParams.get('utm_medium'), 48),
        cleanToken(url.searchParams.get('utm_campaign'), 64),
        deviceFromUa(ua),
      );
    } catch { /* Webanalyse darf niemals eine Seite blockieren */ }
  }

  r.post('/api/analytics', async (c) => {
    c.res.locals.quiet = true;
    limits.analytics.hit(c.ip);

    // Stufe 2: Interaktions-Events nur mit aktiver Einwilligung (dv_consent=stats + gültiges dv_aid)
    const ck = parseCookies(c.req.headers.cookie);
    if (ck.dv_consent !== 'stats') return { ok: true, skipped: true };
    const vid = cleanVid(ck.dv_aid);
    if (!vid) return { ok: true, skipped: true };

    const b = await c.json();
    const ev = ALLOWED_EV.has(b.ev) ? b.ev : null;
    const path = ALLOWED_PATH.has(b.path) ? b.path : null;
    const lang = ALLOWED_LANG.has(b.lang) ? b.lang : null;
    const device = ALLOWED_DEVICE.has(b.device) ? b.device : 'desktop';
    if (!ev || !path || !lang) throw new HttpError(400, 'invalid_event', 'Ungültiges Statistik-Ereignis.');

    ins.run(
      Date.now(),
      vid,
      ev,
      path,
      lang,
      cleanToken(b.target, 40),
      cleanHost(b.ref),
      cleanToken(b.utm_source, 48),
      cleanToken(b.utm_medium, 48),
      cleanToken(b.utm_campaign, 64),
      device,
    );
    return { ok: true };
  }, { public: true });

  r.get('/api/analytics/summary', (c) => {
    const token = config.analyticsToken;
    if (!token) throw new HttpError(404, 'not_found', 'Unbekannte Adresse.');
    const auth = String(c.req.headers.authorization || '');
    const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const qTok = c.query.get('token') || '';
    if (!safeEq(bearer || qTok, token)) throw new HttpError(401, 'unauthorized', 'Zugriff verweigert.');
    return queryAnalyticsSummary(db, c.query.get('days'));
  }, { public: true });

  return {
    recordSiteView,
    sweep(now = Date.now()) {
      return delOld.run(now - ANALYTICS_RETENTION_DAYS * DAY_MS).changes;
    },
  };
}
