import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { pickLang, cookieLang, renderSite, T, SITE_LANGS } from '../shared/site-i18n.js';
import { openDb } from '../server/src/db.js';
import { createApp } from '../server/src/app.js';
import { loadConfig } from '../server/src/config.js';
import { createLogger } from '../server/src/log.js';

const tpl = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');

test('Startseite: Sprache aus Accept-Language (q-Werte, Hauptsprache, sonst Englisch) und Cookie', () => {
  assert.equal(pickLang('de-DE,de;q=0.9,en;q=0.8'), 'de');
  assert.equal(pickLang('nl-BE'), 'nl');
  assert.equal(pickLang('fr-FR,fr;q=0.9,de;q=0.5'), 'de');
  assert.equal(pickLang('en;q=0.4,de;q=0.9'), 'de');
  assert.equal(pickLang('fr, es'), 'en');
  assert.equal(pickLang(''), 'en');
  assert.equal(pickLang(undefined), 'en');
  assert.equal(pickLang('de;q=0'), 'en');
  assert.equal(cookieLang('a=1; dv_lang=nl'), 'nl');
  assert.equal(cookieLang('dv_lang=fr'), null);
  assert.equal(cookieLang(undefined), null);
});

test('Startseite: alle Platzhalter haben Texte in allen Sprachen, nichts bleibt deutsch', () => {
  for (const [k, v] of Object.entries(T)) for (const l of SITE_LANGS) assert.ok(typeof v[l] === 'string', `${k} fehlt in ${l}`);
  for (const l of SITE_LANGS) {
    const html = renderSite(tpl, l);
    assert.ok(!html.includes('{{'), `Platzhalter übrig (${l})`);
    assert.ok(html.includes(`<html lang="${l}">`));
    assert.ok(html.includes(`<link rel="canonical" href="https://dartvader.pro/${l}/">`));
    for (const x of SITE_LANGS) assert.ok(html.includes(`hreflang="${x}" href="https://dartvader.pro/${x}/"`));
    assert.ok(html.includes('hreflang="x-default" href="https://dartvader.pro/en/"'));
    assert.ok(html.includes('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">'));
    assert.ok(html.includes('property="og:image" content="https://dartvader.pro/dartvader-og.png"'));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    const ld = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)[1]);
    assert.equal(ld[0]['@type'], 'WebApplication');
    assert.equal(ld[0].offers.price, '0');
    assert.equal(ld[0].isAccessibleForFree, true);
    assert.ok(Array.isArray(ld[0].featureList) && ld[0].featureList.length >= 6);
    assert.equal(ld[1]['@type'], 'FAQPage');
    assert.equal(ld[1].mainEntity.length, 4);
    assert.equal(ld[2]['@type'], 'Organization');
    assert.ok(ld[2].sameAs.includes('https://www.instagram.com/dartvader.pro'));
    assert.equal(ld[3]['@type'], 'WebSite');
    if (l !== 'de') assert.ok(!/[äöüß]|Jetzt spielen|Partyspiele/.test(html.replace(/>Deutsch</, '')), `Deutsch in ${l}`);
  }
  assert.match(renderSite(tpl, 'en'), /<title>[^<]*Free Darts Scorer/);
});

test('Startseite: Server liefert je Sprache fertiges HTML, / verhandelt, /de → /de/, Vorlage nie roh', async () => {
  const config = loadConfig({}, { scryptLogN: 10, logRequests: false });
  const db = openDb(':memory:');
  const app = createApp({ config, db, log: createLogger({ level: 'error', sink: () => {} }) });
  const srv = createServer(app.handler);
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const nl = await fetch(`${base}/`, { headers: { 'Accept-Language': 'nl-NL,nl;q=0.9' } });
    assert.equal(nl.headers.get('content-language'), 'nl');
    assert.match(nl.headers.get('vary'), /Accept-Language/);
    assert.match(await nl.text(), /<html lang="nl">/);
    const ck = await fetch(`${base}/`, { headers: { 'Accept-Language': 'en', Cookie: 'dv_lang=de' } });
    assert.match(await ck.text(), /<html lang="de">/);
    const de = await fetch(`${base}/de/`, { headers: { 'Accept-Language': 'en' } });
    assert.equal(de.headers.get('content-language'), 'de');
    assert.match(await de.text(), /Vereine &amp; Turniere/);
    const r = await fetch(`${base}/en`, { redirect: 'manual' });
    assert.equal(r.status, 301);
    assert.equal(r.headers.get('location'), '/en/');
    assert.equal((await fetch(`${base}/site/index.html`)).status, 404);
    assert.equal((await fetch(`${base}/fr/`)).status, 404);

    // Footer hat keine Doppelungen mehr (Instagram 1×, Datenschutz/Nutzungsbedingungen je 1×) & echte Rechtstext-Links
    const deHtml = await (await fetch(`${base}/de/`)).text();
    const deFoot = /<footer[\s\S]*?<\/footer>/.exec(deHtml)?.[0] || '';
    assert.equal((deFoot.match(/instagram\.com\/dartvader\.pro/g) || []).length, 1);
    assert.equal((deFoot.match(/href="\/datenschutz"/g) || []).length, 1);
    assert.equal((deFoot.match(/href="\/nutzungsbedingungen"/g) || []).length, 1);
    assert.match(deFoot, /href="mailto:kontakt@dartvader\.pro"/);
    assert.ok(!deHtml.includes('id="legal-modal"') && !deHtml.includes('data-act="legal"'), 'keine Rechtstext-Modals mehr auf der Website');
    assert.ok(!/\[[A-ZÄÖÜß .-]{3,}\]/.test(deFoot));

    // Niederländisch verlinkt bewusst auf die englischen Rechtstext-Seiten
    const nlHtml = await (await fetch(`${base}/nl/`)).text();
    assert.match(nlHtml, /href="\/imprint"/);
    assert.match(nlHtml, /href="\/privacy"/);
    assert.match(nlHtml, /href="\/terms"/);

    // Eigenständige Rechtstext-Seiten (DE & EN): noindex, nofollow, kein Platzhalter, Trailing-Slash → 301
    for (const [path, lang, titleRe] of [
      ['/impressum', 'de', /<h1>|<h1 class="dv-legal-h">Impressum<\/h1>/],
      ['/datenschutz', 'de', /<h1 class="dv-legal-h">Datenschutz<\/h1>/],
      ['/nutzungsbedingungen', 'de', /<h1 class="dv-legal-h">Nutzungsbedingungen<\/h1>/],
      ['/imprint', 'en', /<h1 class="dv-legal-h">Legal notice<\/h1>/],
      ['/privacy', 'en', /<h1 class="dv-legal-h">Privacy policy<\/h1>/],
      ['/terms', 'en', /<h1 class="dv-legal-h">Terms of use<\/h1>/],
    ]) {
      const res = await fetch(`${base}${path}`);
      assert.equal(res.status, 200, path);
      assert.equal(res.headers.get('content-language'), lang, path);
      assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow', path);
      const body = await res.text();
      assert.match(body, /<meta name="robots" content="noindex, nofollow">/);
      assert.match(body, titleRe);
      assert.ok(!/\[VORNAME|\[STRASSE|\[PLZ|\[E-MAIL/.test(body), `Platzhalter in ${path}`);

      const redir = await fetch(`${base}${path}/`, { redirect: 'manual' });
      assert.equal(redir.status, 301, `${path}/`);
      assert.equal(redir.headers.get('location'), path, `${path}/`);
      assert.ok(!body.includes('id="dv-cookie"'), `kein Cookie-Banner auf ${path}`);
    }

    // Cookie-Banner unten rechts & Widerrufs-Knopf im Footer vorhanden (DE/EN/NL)
    assert.match(deHtml, /id="dv-cookie"[^>]*hidden/);
    assert.match(deHtml, /data-act="consent" data-v="essential"/);
    assert.match(deHtml, /data-act="consent" data-v="stats"/);
    assert.match(deFoot, /data-act="cookieSettings"/);

    // SEO & GEO: llms.txt, OG-Bild, Sitemap, robots.txt, /play/ noindex
    const llms = await fetch(`${base}/llms.txt`);
    assert.equal(llms.status, 200);
    assert.match(llms.headers.get('content-type'), /text\/plain/);
    const llmsTxt = await llms.text();
    assert.match(llmsTxt, /^# Dartvader/m);
    assert.match(llmsTxt, /https:\/\/dartvader\.pro\/play\/\?demo=1/);

    const og = await fetch(`${base}/dartvader-og.png`);
    assert.equal(og.status, 200);
    assert.match(og.headers.get('content-type'), /image\/png/);

    const sm = await (await fetch(`${base}/sitemap.xml`)).text();
    assert.match(sm, /hreflang="x-default" href="https:\/\/dartvader\.pro\/en\/"/);
    assert.match(sm, /<lastmod>/);
    assert.ok(!sm.includes('/play/'), '/play/ gehört nicht in sitemap.xml');

    const rob = await (await fetch(`${base}/robots.txt`)).text();
    assert.match(rob, /OAI-SearchBot/);
    assert.match(rob, /PerplexityBot/);
    assert.match(rob, /Claude-SearchBot/);
    assert.match(rob, /Sitemap: https:\/\/dartvader\.pro\/sitemap\.xml/);

    const play = await fetch(`${base}/play/`);
    assert.equal(play.status, 200);
    assert.equal(play.headers.get('x-robots-tag'), 'noindex, follow');
    assert.match(await play.text(), /<meta name="robots" content="noindex, follow">/);

    // Live-Demo-Buttons neben „Jetzt spielen“ (Hero, Schluss, Footer) – bewusst nicht in der Kopfzeile
    assert.match(deHtml, /href="\/play\/\?demo=1"[^>]*data-track="cta:demo-hero"/);
    assert.match(deHtml, /href="\/play\/\?demo=1"[^>]*data-track="cta:demo-close"/);
    assert.match(deFoot, /href="\/play\/\?demo=1"[^>]*data-track="cta:demo-footer"/);
    const deNav = /<header[\s\S]*?<\/header>/.exec(deHtml)?.[0] || '';
    assert.ok(!deNav.includes('?demo=1'), 'kein Demo-Button in der Kopfzeile');
  } finally {
    await new Promise((ok) => { app.close(); srv.close(() => { db.close(); ok(); }); });
  }
});

test('Webanalyse (zweistufig): cookiefreier Tages-Hash ohne IP + Interaktionen nur mit Einwilligung + Summary-Schutz', async () => {
  const config = loadConfig({}, { scryptLogN: 10, logRequests: false, analyticsToken: 'test-secret-token' });
  const db = openDb(':memory:');
  const app = createApp({ config, db, log: createLogger({ level: 'error', sink: () => {} }) });
  const srv = createServer(app.handler);
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    // 1. Cookiefreier Besuch mit UTM & externem Referrer → gezählt, aber keine rohe IP in SQLite
    const ip = '203.0.113.42';
    const r1 = await fetch(`${base}/de/?utm_source=instagram&utm_medium=bio&utm_campaign=launch`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile', Referer: 'https://l.instagram.com/?u=https%3A%2F%2Fdartvader.pro', 'X-Forwarded-For': ip },
    });
    assert.equal(r1.status, 200);

    // 2. Bot wird ignoriert
    await fetch(`${base}/de/`, { headers: { 'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)', 'X-Forwarded-For': '198.51.100.7' } });

    // 3. Interaktions-Event OHNE Einwilligung wird serverseitig ignoriert
    const noConsent = await fetch(`${base}/api/analytics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ev: 'cta', path: '/de/', lang: 'de', target: 'hero', device: 'mobile' }),
    });
    assert.equal(noConsent.status, 200);
    assert.equal((await noConsent.json()).skipped, true);

    // 4. Besuch & Interaktion MIT Cookie-Einwilligung (dv_consent=stats + dv_aid)
    const cookie = 'dv_consent=stats; dv_aid=visitor_abc123456789';
    await fetch(`${base}/en/`, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X)', Cookie: cookie } });
    const withConsent = await fetch(`${base}/api/analytics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ ev: 'cta', path: '/en/', lang: 'en', target: 'hero', device: 'desktop' }),
    });
    assert.equal(withConsent.status, 200);
    assert.equal((await withConsent.json()).skipped, undefined);

    // Keine rohe IP in der Tabelle gespeichert
    const allRows = db.prepare('SELECT * FROM site_events').all();
    assert.equal(allRows.length, 3); // 1 cookiefrei + 1 consented pageview + 1 CTA (Bot & no-consent fehlen)
    assert.ok(!JSON.stringify(allRows).includes(ip), 'rohe IP darf nie in site_events landen');
    assert.ok(allRows[0].vid.startsWith('d_'), 'cookiefreier Besuch nutzt Tages-Hash');
    assert.equal(allRows[0].ref_host, 'l.instagram.com');
    assert.equal(allRows[0].utm_source, 'instagram');
    assert.equal(allRows[0].device, 'mobile');

    // 5. Summary-Endpunkt geschützt (401 ohne/falsches Token, 200 mit gültigem Bearer-Token)
    assert.equal((await fetch(`${base}/api/analytics/summary`)).status, 401);
    assert.equal((await fetch(`${base}/api/analytics/summary`, { headers: { Authorization: 'Bearer wrong' } })).status, 401);
    const sumRes = await fetch(`${base}/api/analytics/summary?days=7`, { headers: { Authorization: 'Bearer test-secret-token' } });
    assert.equal(sumRes.status, 200);
    const sum = await sumRes.json();
    assert.equal(sum.totals.pageviews, 2);
    assert.equal(sum.totals.visitors, 2);
    assert.equal(sum.totals.consentedVisitors, 1);
    assert.equal(sum.totals.ctaClicks, 1);
    assert.equal(sum.topReferrers[0].host, 'l.instagram.com');
    assert.equal(sum.topCampaigns[0].source, 'instagram');

    // 6. Sweep löscht Einträge älter als 180 Tage
    const oldTs = Date.now() - 181 * 86_400_000;
    db.prepare(`INSERT INTO site_events (ts, vid, ev, path, lang, device) VALUES (?, 'd_old', 'pageview', '/de/', 'de', 'desktop')`).run(oldTs);
    assert.equal(app.analytics.sweep(), 1);
  } finally {
    await new Promise((ok) => { app.close(); srv.close(() => { db.close(); ok(); }); });
  }
});
