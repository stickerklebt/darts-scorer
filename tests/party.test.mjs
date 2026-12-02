import assert from 'node:assert/strict';
import { createMatch } from '../js/match.js';
import * as G from '../js/party.js';

test('Halbieren: verfehlt halbiert, falsche Werte abgelehnt', () => {
  const m = createMatch('halveit', [['a'], ['b']], {});
  assert.equal(G.submit(m, 45).type, 'turn');     // a: 40+45 = 85
  assert.equal(G.submit(m, 0).type, 'halved');    // b: 40 → 20
  assert.equal(G.submit(m, 17).type, 'error');    // Runde 2 = 16
  assert.deepEqual([G.score(m, 0), G.score(m, 1)], [85, 20]);
});

test('Shanghai: nur Vielfache des Ziels, Ende nach allen Runden', () => {
  const m = createMatch('shanghai', [['a']], { rounds: 2 });
  assert.equal(G.submit(m, 4).type, 'turn');
  assert.equal(G.submit(m, 3).type, 'error');
  assert.equal(G.submit(m, 6).type, 'match');
  assert.equal(G.score(m, 0), 10);
});

test('Around the Clock mit Team: Treffer zählen fürs Team', () => {
  const m = createMatch('atc', [['a', 'b'], ['c']], { bull: 0 });
  const throwers = [];
  for (let i = 0; i < 13; i++) { throwers.push(G.curThrower(m)); const hits = G.curSide(m) === 0 ? Math.min(3, G.atcTotal(m) - G.atcPos(m, 0)) : 0; if (G.submit(m, hits).type === 'match') break; }
  assert.equal(G.submit(m, 0).type, 'error'); // nach dem Ende keine Eingabe mehr
  assert.deepEqual(m.winners, [0]);
  assert.deepEqual(throwers.slice(0, 4), ['a', 'c', 'b', 'c']);
  assert.equal(G.atcPos(m, 0), 20);
});

test("Bob's 27: Treffer × Doppelwert, Runde ohne Treffer kostet den Doppelwert, 21 Runden", () => {
  const m = createMatch('bobs27', [['a']], {});
  G.submit(m, 1);              // D1 getroffen: 27 + 2
  G.submit(m, 0);              // D2 verfehlt: − 4
  assert.equal(G.score(m, 0), 25);
  assert.equal(G.submit(m, 4).type, 'error');
  for (let i = 0; i < 18; i++) G.submit(m, 0);
  assert.equal(G.submit(m, 1).type, 'match'); // 21. Runde (Bull)
});

test('Baseball und Golf: 9 Innings/Löcher, Golf gewinnt die wenigsten Schläge', () => {
  const b = createMatch('baseball', [['a'], ['b']], {});
  for (let i = 0; i < 9; i++) { G.submit(b, 3); G.submit(b, 1); }
  assert.equal(b.done, true); assert.deepEqual(b.winners, [0]);
  const g = createMatch('golf', [['a'], ['b']], { rounds: 9 });
  assert.equal(G.submit(g, 6).type, 'error');
  for (let i = 0; i < 9; i++) { G.submit(g, 2); G.submit(g, 4); }
  assert.deepEqual(g.winners, [0]);
});

test('Gotcha: genau 301, über 301 bleibt stehen, gleicher Stand wirft den Gegner auf 0', () => {
  const m = createMatch('gotcha', [['a'], ['b']], {});
  G.submit(m, 100); G.submit(m, 100);           // a 100, b 100 → a fällt auf 0
  assert.deepEqual(G.gotchaScores(m), [0, 100]);
  G.submit(m, 180); G.submit(m, 180);           // a 180, b 280
  G.submit(m, 140); assert.deepEqual(G.gotchaScores(m), [180, 280]); // 320 > 301: Bust
  G.submit(m, 21); assert.equal(m.done, true); assert.deepEqual(m.winners, [1]);
});

test('121 und Nine Lives', () => {
  const c = createMatch('c121', [['a']], { rounds: 3 });
  G.submit(c, 6); G.submit(c, 0); G.submit(c, 9);
  assert.equal(G.c121State(c, 0).best, 121); assert.equal(G.c121State(c, 0).target, 122); assert.equal(c.done, true);
  const n = createMatch('ninelives', [['a'], ['b']], {});
  G.submit(n, 3); G.submit(n, 0); G.submit(n, 0); G.submit(n, 0); G.submit(n, 0); G.submit(n, 0); // b verliert 3 Leben (a 1)
  assert.equal(n.done, true); assert.deepEqual(n.winners, [0]);
});
