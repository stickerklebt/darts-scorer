import assert from 'node:assert/strict';
import { createMatch } from '../js/match.js';
import * as K from '../js/killer.js';
import * as T from '../js/tictactoe.js';
import * as SC from '../js/scram.js';
import * as C from '../js/cricket.js';
import { DART_ENGINES } from '../js/engines.js';
import { throwAt, sigmaFor } from '../js/botsim.js';

test('Killer: erst eigenes Doppel, dann nimmt der Killer Leben, der Letzte gewinnt', () => {
  const m = createMatch('killer', [['a'], ['b']], {}); m.kn = [5, 9];
  K.throwDart(m, 9, 2);                          // a trifft D9: nicht Killer → nichts
  assert.equal(K.state(m).lives[1], 3);
  K.throwDart(m, 5, 2); K.throwDart(m, 9, 2);     // a wird Killer, nimmt b ein Leben
  assert.deepEqual(K.state(m, false).lives, [3, 2]); assert.equal(K.state(m, false).killer[0], true);
  for (let i = 0; i < 3; i++) K.throwDart(m, 0, 1);                      // b daneben
  K.throwDart(m, 9, 2); const r = K.throwDart(m, 9, 2);
  assert.equal(r.type, 'match'); assert.deepEqual(m.winners, [0]);
});

test('Tic Tac Toe: Feld treffen besetzt es, drei in einer Reihe gewinnt', () => {
  const m = createMatch('tictactoe', [['a'], ['b']], {});
  T.throwDart(m, 12, 1); T.throwDart(m, 20, 3); T.throwDart(m, 0, 1);    // a: 12, 20
  T.throwDart(m, 25, 1); T.throwDart(m, 0, 1); T.throwDart(m, 0, 1);     // b: Mitte
  const r = T.throwDart(m, 18, 2);                                       // a: 12 – 20 – 18
  assert.equal(r.type, 'match'); assert.deepEqual(m.winners, [0]);
});

test('Scram: Stopper schließt, Scorer punktet auf offenen Zahlen, nach der Hälfte Rollentausch', () => {
  const m = createMatch('scram', [['a'], ['b']], { rounds: 1 });
  SC.throwDart(m, 20, 1); SC.throwDart(m, 0, 1); SC.throwDart(m, 0, 1);  // a stoppt die 20
  SC.throwDart(m, 20, 3); SC.throwDart(m, 19, 3); const r = SC.throwDart(m, 0, 1); // b: 20 zu (0), T19 = 57
  assert.equal(r.type, 'half'); assert.equal(SC.state(m, false).pts[1], 57); assert.equal(SC.curSide(m), 1); // jetzt stoppt b
  for (let i = 0; i < 3; i++) SC.throwDart(m, 0, 1);
  SC.throwDart(m, 20, 1); SC.throwDart(m, 0, 1); const e = SC.throwDart(m, 0, 1); // a punktet 20
  assert.equal(e.type, 'match'); assert.deepEqual(m.winners, [1]);
});

test('Mickey Mouse: 12–20, Double/Triple außerhalb zählen fürs Feld Double/Triple', () => {
  const m = createMatch('mickey', [['a'], ['b']], { mode: 'points', rounds: 20 });
  C.throwDart(m, 12, 3); C.throwDart(m, 5, 2); C.throwDart(m, 11, 3);
  const st = C.state(m, false);
  assert.equal(st.marks[0][12], 3); assert.equal(st.marks[0].D, 1); assert.equal(st.marks[0].T, 1);
});

test('Neue Dart-Spiele: Bots spielen sie zu Ende', () => {
  for (const [game, opts] of [['killer', {}], ['tictactoe', {}], ['scram', { rounds: 5 }], ['mickey', { mode: 'points', rounds: 15 }]]) {
    const m = createMatch(game, [['a'], ['b']], opts), E = DART_ENGINES[game];
    for (let i = 0; i < 3000 && !m.done; i++) { const a = E.aim(m), d = throwAt(a, sigmaFor(a, 14, 10)); E.throwDart(m, d.n, d.m); }
    assert.equal(m.done, true, game);
  }
});
