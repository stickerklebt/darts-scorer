import assert from 'node:assert/strict';
import { CLASSES, SIZES, seedOrder, roundCount, legsFor, roundName, newTourney, simMatch, playRound, playToEnd, myMatch, myPath, myStatus, outRound, meIndex, rng } from '../js/tourney.js';

const ME = { id: 'p1', name: 'Tester', avg: 55 };

test('Turnier: Setzliste – die Besten treffen sich erst spät', () => {
  assert.deepEqual(seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  assert.equal(seedOrder(32).length, 32);
  assert.equal(new Set(seedOrder(32)).size, 32);
});

test('Turnier: Runden, Namen und Legs steigend', () => {
  assert.equal(roundCount(8), 3); assert.equal(roundCount(16), 4); assert.equal(roundCount(32), 5);
  assert.deepEqual([0, 1, 2, 3].map((r) => roundName(r, 4)), ['Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale']);
  assert.equal(roundName(0, 5), '1. Runde');
  assert.deepEqual([0, 1, 2, 3, 4].map((r) => legsFor(r, 5)), [2, 2, 3, 4, 5]);
  assert.deepEqual([0, 1, 2].map((r) => legsFor(r, 3)), [3, 4, 5]);
});

test('Turnier: Feld je Klasse und Größe – voll, Namen eindeutig, Bots unter der Grenze, man selbst dabei', () => {
  for (const c of CLASSES) for (const size of SIZES) {
    const t = newTourney({ cls: c.id, size, me: ME, seed: 7 });
    assert.equal(t.players.length, size);
    assert.equal(new Set(t.players.map((p) => p.name)).size, size, `${c.id}/${size}: Namen doppelt`);
    assert.equal(t.players.filter((p) => p.me).length, 1);
    for (const p of t.players) if (!p.me && c.cap) assert.ok(p.avg >= c.cap - 2.5 && p.avg <= c.cap + 2.5, `${c.id}: ${p.name} Ø ${p.avg}`);
    // jeder genau einmal in Runde 1, Setzplätze 1..size
    const first = t.rounds[0].flatMap((m) => [m.a, m.b]);
    assert.equal(new Set(first).size, size);
    assert.deepEqual(t.players.map((p) => p.seed).sort((a, b) => a - b), Array.from({ length: size }, (_, i) => i + 1));
    assert.equal(t.rounds.length, roundCount(size));
  }
});

test('Turnier: gleiche Auslosung bei gleichem Startwert', () => {
  const a = newTourney({ cls: 'u50', size: 16, me: ME, seed: 42 }), b = newTourney({ cls: 'u50', size: 16, me: ME, seed: 42 });
  assert.deepEqual(a.players, b.players); assert.deepEqual(a.rounds, b.rounds);
});

test('Turnier: Match auswürfeln – Sieger hat genau ft Legs, Stärkere gewinnen öfter', () => {
  const rnd = rng(3);
  let strong = 0;
  for (let i = 0; i < 400; i++) {
    const r = simMatch({ avg: 70 }, { avg: 50 }, 3, rnd);
    assert.equal(Math.max(r.sa, r.sb), 3); assert.ok(Math.min(r.sa, r.sb) < 3);
    if (r.w === 0) strong++;
  }
  assert.ok(strong > 300, `Ø 70 gegen Ø 50 nur ${strong}/400`);
});

test('Turnier: Runde für Runde bis zum Sieger, eigener Weg und Stand stimmen', () => {
  for (const size of SIZES) {
    const t = newTourney({ cls: 'all', size, me: ME, seed: size }), rnd = rng(size);
    assert.equal(myStatus(t), 'alive'); assert.ok(myMatch(t));
    let guard = 0;
    while (!t.done && guard++ < 10) {
      const before = t.cur;
      playRound(t, rnd);
      if (!t.done) { assert.equal(t.cur, before + 1); assert.ok(t.rounds[t.cur].every((m) => m.a !== null && m.b !== null)); }
    }
    assert.ok(t.done); assert.ok(t.champion !== null);
    const path = myPath(t);
    assert.ok(path.length >= 1);
    assert.ok(path.slice(0, -1).every((x) => x.won), 'vor der letzten Partie nur Siege');
    if (t.champion === meIndex(t)) { assert.equal(myStatus(t), 'champion'); assert.equal(path.length, roundCount(size)); assert.equal(outRound(t), null); }
    else { assert.equal(myStatus(t), 'finished'); assert.equal(outRound(t), path[path.length - 1].round); }
  }
});

test('Turnier: ausgeschieden → Rest durchsimulieren', () => {
  const weak = { ...ME, avg: 20 };
  const t = newTourney({ cls: 'all', size: 16, me: weak, seed: 5 });
  playRound(t, rng(1));
  if (myStatus(t) === 'out') { assert.equal(myMatch(t), null); playToEnd(t, rng(2)); assert.equal(myStatus(t), 'finished'); }
  else assert.equal(myStatus(t), 'alive');
});
