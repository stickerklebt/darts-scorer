import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

/* Verhindert defekte Service-Worker-Installationen und vergessene Offline-Assets. */
test('Service Worker: alle ASSETS in play/sw.js existieren und sind vollständig', () => {
  const src = readFileSync('play/sw.js', 'utf8');
  const m = /const ASSETS = \[([\s\S]*?)\];/.exec(src);
  assert.ok(m, 'ASSETS-Liste in play/sw.js gefunden');
  const assets = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  assert.ok(assets.length > 50);

  // Keine Duplikate
  assert.equal(new Set(assets).size, assets.length, 'keine doppelten Einträge in ASSETS');

  // Jedes Asset existiert wirklich auf Platte
  const missingOnDisk = [];
  for (const a of assets) {
    const p = a === '/play/' ? 'play/index.html' : a.replace(/^\//, '');
    if (!existsSync(p)) missingOnDisk.push(a);
  }
  assert.deepEqual(missingOnDisk, [], 'alle ASSETS müssen existieren (sonst schlägt cache.addAll fehl)');

  // Jede produktive App-Datei in shared/, js/, js/ui/ und css/ ist gecacht
  const assetSet = new Set(assets);
  const expected = [
    ...readdirSync('shared').filter((f) => f.endsWith('.js')).map((f) => `/shared/${f}`),
    ...readdirSync('js').filter((f) => f.endsWith('.js')).map((f) => `/js/${f}`),
    ...readdirSync('js/ui').filter((f) => f.endsWith('.js')).map((f) => `/js/ui/${f}`),
    ...readdirSync('css').filter((f) => f.endsWith('.css')).map((f) => `/css/${f}`),
  ];
  const uncached = expected.filter((p) => !assetSet.has(p));
  assert.deepEqual(uncached, [], 'alle App-Module und Styles müssen in play/sw.js ASSETS stehen');
});
