/* Auslieferung der Website- (/) und App-Dateien (/play/). Nur eine feste Liste von Pfaden ist erreichbar (Allowlist) –
   server/, tests/, tools/, .git usw. werden nie ausgeliefert, auch wenn sie im Ordner liegen. */
import { stat, access, readFile } from 'node:fs/promises';
import { createReadStream, constants as FS } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, normalize, extname, sep } from 'node:path';
import { renderSite, renderLegalPage, pickLang, cookieLang, SITE_LANGS } from '../../shared/site-i18n.js';
import { LEGAL_ROUTES } from '../../shared/legal-data.js';

/** Explizit gemappte Einzelrouten (Website unter /, PWA-App unter /play/, SEO-Dateien und Service Worker) */
const EXACT = new Map([
  ['robots.txt', { file: 'site/robots.txt', type: 'text/plain; charset=utf-8', cache: 'public, max-age=86400' }],
  ['llms.txt', { file: 'site/llms.txt', type: 'text/plain; charset=utf-8', cache: 'public, max-age=86400' }],
  ['sitemap.xml', { file: 'site/sitemap.xml', type: 'application/xml; charset=utf-8', cache: 'public, max-age=86400' }],
  ['play/', { file: 'play/index.html', type: 'text/html; charset=utf-8', cache: 'no-cache', robots: 'noindex, follow' }],
  ['play/index.html', { file: 'play/index.html', type: 'text/html; charset=utf-8', cache: 'no-cache', robots: 'noindex, follow' }],
  ['play/manifest.webmanifest', { file: 'play/manifest.webmanifest', type: 'application/manifest+json; charset=utf-8', cache: 'no-cache' }],
  ['play/sw.js', { file: 'play/sw.js', type: 'text/javascript; charset=utf-8', cache: 'no-cache', swScope: '/play/' }],
  ['sw.js', { file: 'sw.js', type: 'text/javascript; charset=utf-8', cache: 'no-cache', swScope: '/' }],
]);

const ROOT_FILES = new Set(['dartvader-180.png', 'dartvader-512.png', 'dartvader-og.png', 'dartvader.svg', 'favicon.ico']);
const DIRS = new Set(['site', 'play', 'css', 'js', 'shared', 'fonts', 'bots', 'assets']);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
/** Startseite: Vorlage site/index.html, je Sprache fertig gefüllt (shared/site-i18n.js). / und /index.html wählen die Sprache
    (Cookie dv_lang, sonst Accept-Language, sonst Englisch), /de/ /en/ /nl/ sind feste Sprach-URLs für Suchmaschinen. */
const SITE_PAGES = new Set(['', 'index.html', ...SITE_LANGS.map((l) => `${l}/`)]);
const LONG_CACHE = new Set(['.woff2', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.ico']);

export function createStatic(appDir, { onSiteView } = {}) {
  const root = normalize(appDir + sep);
  const tplFile = join(root, 'site/index.html');
  let tpl = null; // { mtime, size, pages: { de, en, nl } }

  async function serveSite(req, res, rel, url) {
    let st;
    try { st = await stat(tplFile); } catch { return false; }
    if (!tpl || tpl.mtime !== st.mtimeMs || tpl.size !== st.size) {
      const src = await readFile(tplFile, 'utf8');
      tpl = { mtime: st.mtimeMs, size: st.size, pages: Object.fromEntries(SITE_LANGS.map((l) => [l, Buffer.from(renderSite(src, l))])) };
    }
    const fixed = rel.endsWith('/') ? rel.slice(0, -1) : null;
    const lang = fixed || cookieLang(req.headers.cookie) || pickLang(req.headers['accept-language']);
    if (onSiteView && url) onSiteView(req, url, lang);
    const body = tpl.pages[lang];
    const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}-${lang}"`;
    const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Content-Language': lang, ETag: etag, 'Last-Modified': st.mtime.toUTCString() };
    if (!fixed) headers.Vary = 'Accept-Language, Cookie';
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); res.end(); return true; }
    res.writeHead(200, { ...headers, 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
    return true;
  }

  return async function serveStatic(req, res, pathname, url = null) {
    let rel;
    try { rel = decodeURIComponent(pathname).replace(/^\/+/, ''); } catch { return false; }
    if (rel.includes('\0') || rel.split('/').some((p) => p === '..' || p.startsWith('.'))) return false;

    if (SITE_PAGES.has(rel)) return serveSite(req, res, rel, url);
    if (Object.hasOwn(LEGAL_ROUTES, rel)) {
      const { kind, lang } = LEGAL_ROUTES[rel];
      const body = Buffer.from(renderLegalPage(kind, lang));
      const etag = `W/"${createHash('sha1').update(body).digest('hex').slice(0, 16)}"`;
      const headers = {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Content-Language': lang,
        'X-Robots-Tag': 'noindex, nofollow',
        ETag: etag,
      };
      if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); res.end(); return true; }
      res.writeHead(200, { ...headers, 'Content-Length': body.length });
      res.end(req.method === 'HEAD' ? undefined : body);
      return true;
    }
    if (rel === 'site/index.html') return false; // nur die Vorlage mit {{…}} – nie roh ausliefern

    let target, type, cache, swScope, robots;
    const exact = EXACT.get(rel);
    if (exact) {
      ({ file: target, type, cache, swScope, robots } = exact);
    } else {
      const top = rel.split('/')[0];
      if (!(ROOT_FILES.has(rel) || (DIRS.has(top) && rel.includes('/')))) return false;
      const ext = extname(rel).toLowerCase();
      if (!MIME[ext] || /\.(md|txt)$/i.test(rel)) return false;
      target = rel;
      type = MIME[ext];
      // Schriften, Bilder und Icons ändern sich selten → eine Woche cachen. HTML/JS/CSS/JSON/Manifest/SW immer neu prüfen.
      cache = LONG_CACHE.has(ext) ? 'public, max-age=604800' : 'no-cache';
    }

    const file = normalize(join(root, target));
    if (!file.startsWith(root)) return false;
    let st;
    try { st = await stat(file); } catch { return false; }
    if (!st.isFile()) return false;
    try { await access(file, FS.R_OK); } catch { return false; } // nicht lesbar (Rechte) → 404 statt abgebrochener Antwort (502)

    const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
    const headers = { 'Content-Type': type, 'Cache-Control': cache, ETag: etag, 'Last-Modified': st.mtime.toUTCString() };
    if (swScope) headers['Service-Worker-Allowed'] = swScope;
    if (robots) headers['X-Robots-Tag'] = robots;
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); res.end(); return true; }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req.method === 'HEAD') { res.end(); return true; }
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
    return true;
  };
}
