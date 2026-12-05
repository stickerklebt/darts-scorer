import assert from 'node:assert/strict';
import { createMatch } from '../js/match.js';
import * as G from '../js/party.js';
import * as SB from '../js/shutbox.js';
import * as C from '../js/cricket.js';
import { DART_ENGINES, TWO_SIDES, MIN_TWO } from '../js/engines.js';
import { partyBotDart, partyValue, partyTurnDone, throwAt, sigmaFor } from '../js/botsim.js';
import { PLAYABLE, partyInfo } from '../js/partygames.js';
import { unitOf } from '../js/history.js';

const NEW = ['bermuda', 'hare', 'ecricket', 'fives', 'ko', 'beat', 'dragon', 'century', 'horse', 'shutbox', 'tactics', 'cutthroat'];

test('Neue Partyspiele: alle spielbar und beschrieben', () => {
  for (const id of NEW) { assert.ok(PLAYABLE.includes(id), id); assert.equal(partyInfo(id).playable, true, id); assert.ok(partyInfo(id).desc.length > 40, id); }
  assert.ok(TWO_SIDES.has('hare') && TWO_SIDES.has('ecricket') && MIN_TWO.has('ko') && MIN_TWO.has('beat'));
});

test('Bermuda-Dreieck: Start 0, verfehlt halbiert, 25/Bull-Runden prüfen', () => {
  const m = createMatch('bermuda', [['a']], {});
  assert.equal(G.submit(m, 24).type, 'turn');           // 12 ×2
  assert.equal(G.submit(m, 0).type, 'halved');          // 24 → 12
  assert.equal(G.score(m, 0), 12);
  for (const v of [14, 0, 15, 16, 17, 0, 18, 19, 20]) G.submit(m, v);
  assert.equal(G.submit(m, 40).type, 'error');         // Runde 25: nur 0 · 25 · 50 · 75
  assert.equal(G.submit(m, 50).type, 'turn');
  assert.equal(G.submit(m, 75).type, 'error');         // Runde Bull: nur 0 · 50 · 100 · 150
  assert.equal(G.submit(m, 100).type, 'match');
});

test('Hase & Jäger: Hase heim oder Jäger holt ihn ein', () => {
  const m = createMatch('hare', [['a'], ['b']], { lead: 1 });
  G.submit(m, 0); assert.equal(G.validate(m, 2), 'Zu viele Treffer'); G.submit(m, 1); // Jäger holt ihn ein (Abstand 1)
  assert.equal(m.done, true); assert.deepEqual(m.winners, [1]);
  const h = createMatch('hare', [['a'], ['b']], { lead: 2 });
  assert.equal(G.validate(h, 3), null); G.submit(h, 3);
  assert.equal(G.validate(h, 3), null);                 // Abstand jetzt 5
  for (let i = 0; i < 20 && !h.done; i++) { if (G.curSide(h) === 0) G.submit(h, Math.min(3, 20 - G.hareState(h).pos[0])); else G.submit(h, 0); }
  assert.equal(h.done, true); assert.deepEqual(h.winners, [0]);
  assert.equal(G.courseAt(-2), 12);
});

test('Englisches Cricket: Runs über 40, Wickets am Bull, Tausch, Jagd endet beim Überholen', () => {
  const m = createMatch('ecricket', [['a'], ['b']], { wickets: 3 });
  G.submit(m, 100);                                     // a schlägt: 60 Runs
  assert.equal(G.validate(m, 7), 'Höchstens 6 Wickets (3 × Bull)');
  assert.equal(G.submit(m, 3).type, 'innings');         // b wirft 3 Wickets → Tausch
  assert.equal(G.curSide(m), 1);                        // b schlägt
  G.submit(m, 80);                                      // b 40 Runs
  G.submit(m, 0);                                       // a wirft 0 Wickets
  G.submit(m, 61);                                      // b 21 → 61 > 60
  assert.equal(m.done, true); assert.deepEqual(m.winners, [1]);
});

test('Fünfer, K.-o., Überbieten, Century, Pferderennen, Drachenjagd', () => {
  const f = createMatch('fives', [['a']], { target: 31 });
  G.submit(f, 100); G.submit(f, 47); assert.equal(G.fivesScore(f, 0), 20);
  assert.equal(G.submit(f, 60).type, 'bust'); G.submit(f, 55); assert.equal(f.done, true);
  const k = createMatch('ko', [['a'], ['b'], ['c']], {});
  G.submit(k, 60); G.submit(k, 26); assert.equal(G.submit(k, 26).type, 'match'); // b und c gleich unten → beide raus
  assert.deepEqual(k.winners, [0]);
  const k2 = createMatch('ko', [['a'], ['b'], ['c']], {});
  G.submit(k2, 60); G.submit(k2, 26); assert.equal(G.submit(k2, 41).type, 'out'); // b raus
  assert.equal(G.curSide(k2), 0); G.submit(k2, 50); G.submit(k2, 50);             // Gleichstand zu zweit → keiner raus
  assert.equal(k2.done, false); G.submit(k2, 10); G.submit(k2, 11); assert.deepEqual(k2.winners, [2]);
  const b = createMatch('beat', [['a'], ['b']], { lives: 1 });
  G.submit(b, 60); assert.equal(G.submit(b, 45).type, 'match'); assert.deepEqual(b.winners, [0]);
  const c = createMatch('century', [['a'], ['b']], { rounds: 1 });
  for (const v of [60, 45, 40, 60, 100, 41]) G.submit(c, v); // a: 60+40 = 100 (Century), b: 45, 105 → Bust, 86
  assert.equal(c.done, true); assert.deepEqual([G.score(c, 0), G.score(c, 1)], [100, 86]);
  const h = createMatch('horse', [['a'], ['b']], { target: 10 }); h.kn = [7, 3];
  G.submit(h, 9); G.submit(h, 2); G.submit(h, 1); assert.equal(h.done, true); assert.deepEqual(h.winners, [0]);
  const d = createMatch('dragon', [['a']], { rounds: 0 });
  for (let i = 0; i < 4; i++) G.submit(d, 3);
  assert.equal(G.dragonLabel(G.dragonPos(d, 0)), 'Bull'); G.submit(d, 1); assert.equal(d.done, true);
});

test('Klappe zu, Tactics, Cut-Throat', () => {
  const m = createMatch('shutbox', [['a'], ['b']], { rounds: 4 });
  for (const n of [9, 8, 7]) SB.throwDart(m, n, 1);
  assert.equal(SB.score(m, 0), 21);
  const t = createMatch('tactics', [['a'], ['b']], { mode: 'close', rounds: 20 });
  assert.equal(C.targetsOf(t).length, 12);
  const c = createMatch('cutthroat', [['a'], ['b']], { mode: 'points', rounds: 20 });
  C.throwDart(c, 20, 3); C.throwDart(c, 20, 3); C.throwDart(c, 20, 1); // a schließt 20, 4 Treffer mehr → b bekommt 80
  assert.deepEqual(C.state(c, false).pts, [0, 80]);
  assert.equal(c.turns[0].v, 80);
});

test('Neue Partyspiele: Bots spielen sie zu Ende', () => {
  for (const [game, opts, n] of [['bermuda', {}, 2], ['hare', { lead: 2 }, 2], ['ecricket', { wickets: 3 }, 2], ['fives', { target: 31 }, 2], ['ko', {}, 3],
    ['beat', { lives: 2 }, 3], ['dragon', { rounds: 10 }, 2], ['century', { rounds: 1 }, 2], ['horse', { target: 10 }, 2]]) {
    const m = createMatch(game, Array.from({ length: n }, (_, i) => [`p${i}`]), opts);
    for (let i = 0; i < 3000 && !m.done; i++) {
      const s = G.curSide(m), darts = [];
      do darts.push(partyBotDart(m, s, darts, 16, Math.random, 12)); while (!partyTurnDone(m, s, darts));
      const r = G.submit(m, partyValue(m, s, darts));
      assert.notEqual(r.type, 'error', `${game}: ${r.msg}`);
    }
    assert.equal(m.done, true, game);
    assert.ok(unitOf(m).length > 0);
  }
  for (const [game, opts] of [['shutbox', { rounds: 6 }], ['tactics', { mode: 'points', rounds: 15 }], ['cutthroat', { mode: 'points', rounds: 15 }]]) {
    const m = createMatch(game, [['a'], ['b']], opts), E = DART_ENGINES[game];
    for (let i = 0; i < 3000 && !m.done; i++) { const a = E.aim(m), d = throwAt(a, sigmaFor(a, 14, 10)); E.throwDart(m, d.n, d.m); }
    assert.equal(m.done, true, game);
  }
});
