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
    assert.ok(html.includes('hreflang="x-default"'));
    const ld = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)[1]);
    assert.equal(ld[0]['@type'], 'WebApplication');
    assert.equal(ld[0].offers.price, '0');
    assert.equal(ld[1]['@type'], 'FAQPage');
    assert.equal(ld[1].mainEntity.length, 4);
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
    }
  } finally {
    await new Promise((ok) => { app.close(); srv.close(() => { db.close(); ok(); }); });
  }
});
