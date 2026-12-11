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
  } finally {
    await new Promise((ok) => { app.close(); srv.close(() => { db.close(); ok(); }); });
  }
});
