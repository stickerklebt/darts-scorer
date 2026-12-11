import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';

/* Jede App- und Server-Datei muss syntaktisch gültig sein – ein Fehler in einem einzigen Modul macht die ganze App schwarz. */
test('Syntax: alle JS-Dateien der App, shared/ und server/ lassen sich parsen', () => {
  const files = [
    ...readdirSync('shared').filter((f) => f.endsWith('.js')).map((f) => `shared/${f}`),
    ...readdirSync('js').filter((f) => f.endsWith('.js')).map((f) => `js/${f}`),
    ...readdirSync('js/ui').filter((f) => f.endsWith('.js')).map((f) => `js/ui/${f}`),
    ...readdirSync('server/src').filter((f) => f.endsWith('.js')).map((f) => `server/src/${f}`),
    ...readdirSync('server/src/routes').filter((f) => f.endsWith('.js')).map((f) => `server/src/routes/${f}`),
    'site/site.js',
    'play/sw.js',
    'sw.js',
  ];
  const bad = [];
  for (const f of files) { try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { bad.push(`${f}: ${String(e.stderr).split('\n').slice(0, 4).join(' ')}`); } }
  assert.deepEqual(bad, []);
});

test('Architektur-Grenze: shared/ ist DOM-frei und server/ importiert nie aus js/', () => {
  const domRe = /\b(window|document|localStorage|sessionStorage|navigator|indexedDB)\b/;
  const badDom = [];
  for (const f of readdirSync('shared').filter((x) => x.endsWith('.js'))) {
    const code = readFileSync(`shared/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    if (domRe.test(code)) badDom.push(`shared/${f}`);
  }
  assert.deepEqual(badDom, [], 'shared/-Dateien dürfen keine Browser-Globals nutzen');

  const badServer = [];
  for (const dir of ['server/src', 'server/src/routes']) {
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
      const code = readFileSync(`${dir}/${f}`, 'utf8');
      if (/from\s+['"][^'"]*\/js\//.test(code)) badServer.push(`${dir}/${f}`);
    }
  }
  assert.deepEqual(badServer, [], 'server/ darf nur aus shared/ importieren, nie aus js/');
});
