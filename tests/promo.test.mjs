import assert from 'node:assert/strict';
const { sbApply, sbCheckout, promoView, BOARD_ORDER } = await import('../js/ui/promo.js');
const { translate, tr } = await import('../js/i18n.js');

const base = () => ({ turn: 0, input: '', note: '', bad: false,
  players: [{ name: 'LASSE', score: 141, scored: 360, darts: 15, last: 100 }, { name: 'MARCO', score: 174, scored: 327, darts: 15, last: 60 }] });

test('Startseite: Hero-Scoreboard zeigt echte Checkout-Wege, Bogeys ohne Finish', () => {
  assert.deepEqual(sbCheckout(141), ['T20', 'T19', 'D12']);
  assert.deepEqual(sbCheckout(81), ['T19', 'D12']);
  for (const b of [169, 168, 166, 165, 163, 162, 159, 174, 1]) assert.equal(sbCheckout(b), null, `${b}`);
});

test('Startseite: Hero-Scoreboard rechnet Aufnahme, Bust, unmögliche Zahl und Checkout', () => {
  let s = sbApply(base(), 60);
  assert.equal(s.players[0].score, 81); assert.equal(s.turn, 1); assert.equal(s.players[0].last, 60);
  s = sbApply(s, 180);                                    // MARCO 174 - 180 < 0 → Bust, bleibt
  assert.equal(s.players[1].score, 174); assert.match(s.note, /^BUST · MARCO BLEIBT AUF 174$/); assert.equal(s.turn, 0);
  const imp = sbApply(s, 179);                            // 179 geht mit 3 Darts nicht → nichts passiert
  assert.equal(imp.turn, 0); assert.equal(imp.players[0].score, 81); assert.ok(imp.bad);
  const one = sbApply(s, 80);                             // Rest 1 → Bust
  assert.equal(one.players[0].score, 81); assert.match(one.note, /^BUST/);
  const fin = sbApply(s, 81);
  assert.equal(fin.players[0].score, 0); assert.ok(fin.done); assert.match(fin.note, /GAME SHOT · LASSE CHECKT 81/);
  assert.equal(base().players[0].score, 141);             // Eingangszustand bleibt unverändert
});

test('Startseite: deutsche Headline, alle Hooks, Board-Reihenfolge, Englisch komplett', () => {
  const html = promoView();
  assert.match(html, /<h1 class="dv-h1">Darts auf<br><span class="dv-nowrap">Profi-Niveau<\/span><\/h1>/);
  assert.doesNotMatch(html, /Throw like a pro|9:41|M12 1C12\.48/);   // kein alter Hero, kein Fake-Handy, kein 4-Zacken-Stern
  for (const hook of ['data-act="promoJump" data-v="pr-top"', 'data-act="simUser"', 'data-act="promoLogin"', 'data-act="lang" data-v="en"',
    'data-act="legal" data-v="imprint"', 'data-act="legal" data-v="privacy"', 'data-act="legal" data-v="terms"', 'https://www.instagram.com/dartvader.pro',
    'src="assets/promo/board-cam.jpg"']) assert.ok(html.includes(hook), hook);
  for (const id of ['pr-top', 'pr-cam', 'pr-stats', 'pr-modes', 'pr-faq']) assert.ok(html.includes(`id="${id}"`), id);
  assert.deepEqual(BOARD_ORDER, [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]);
  const en = translate(html, 'en');
  assert.match(en, />Pro-level<br><span class="dv-nowrap">darts</);
  assert.match(en, />Quick answers</);
  assert.equal(tr('LASSE AM OCHE'), 'LASSE TO THROW');
  assert.equal(tr('BUST · MARCO BLEIBT AUF 174'), 'BUST · MARCO STAYS ON 174');
});
