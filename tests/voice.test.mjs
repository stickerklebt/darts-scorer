import assert from 'node:assert/strict';
import { parseScores, wordNumber, parseDarts } from '../js/voice.js';

test('Mikrofon: Zahlen als Ziffern und Wörter, Bust/nichts/null = 0, alles andere ignoriert', () => {
  assert.deepEqual(parseScores('37'), [37]);
  assert.deepEqual(parseScores('1'), [1]);
  assert.deepEqual(parseScores('Eins'), [1]);
  assert.deepEqual(parseScores('eins, eins, eins'), [1, 1, 1]);
  assert.deepEqual(parseScores('Ich hab 52 geworfen, dann 100'), [52, 100]);
  assert.deepEqual(parseScores('Bust'), [0]);
  assert.deepEqual(parseScores('nichts'), [0]);
  assert.deepEqual(parseScores('Null'), [0]);
  assert.deepEqual(parseScores('siebenunddreißig'), [37]);
  assert.deepEqual(parseScores('hundertvierzig'), [140]);
  assert.deepEqual(parseScores('einhundertachtzig'), [180]);
  assert.deepEqual(parseScores('kein Score'), [0]);
  assert.deepEqual(parseScores('was geht ab heute'), []);
  assert.deepEqual(parseScores('250'), []);
  assert.equal(wordNumber('neunundneunzig'), 99);
  assert.equal(wordNumber('hundertundeins'), 101);
});

test('Mikrofon im Checkout: Dart für Dart mit Single/Double/Doppel/Triple, Bull, daneben', () => {
  assert.deepEqual(parseDarts('Triple 20, Single 5, Double 16'), [{ n: 20, m: 3 }, { n: 5, m: 1 }, { n: 16, m: 2 }]);
  assert.deepEqual(parseDarts('Doppel sechzehn'), [{ n: 16, m: 2 }]);
  assert.deepEqual(parseDarts('T20 D10'), [{ n: 20, m: 3 }, { n: 10, m: 2 }]);
  assert.deepEqual(parseDarts('Bull'), [{ n: 25, m: 2 }]);
  assert.deepEqual(parseDarts('Single Bull'), [{ n: 25, m: 1 }]);
  assert.deepEqual(parseDarts('25'), [{ n: 25, m: 1 }]);
  assert.deepEqual(parseDarts('daneben, 19, Doppel 1'), [{ n: 0, m: 1 }, { n: 19, m: 1 }, { n: 1, m: 2 }]);
  assert.deepEqual(parseDarts('ähm was'), []);
});

test('Mikrofon: unmögliche Aufnahmen (169, 179 …) werden ignoriert, 159/162 gehen', async () => {
  const { parseScores } = await import('../js/voice.js');
  assert.deepEqual(parseScores('169 159 162 163 179 hundertneunundsechzig 180'), [159, 162, 180]);
});

/* ---------- Start/Neustart wie in Safari (nachgebaute SpeechRecognition) ---------- */
const tick = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeSR {
  static all = []; static failNext = []; // Fehler, die die nächsten Starts auslösen ('not-allowed' …)
  constructor() { FakeSR.all.push(this); this.starts = 0; }
  start() {
    this.starts++;
    const err = FakeSR.failNext.shift();
    queueMicrotask(() => {
      if (err) { this.onerror?.(typeof err === 'string' ? { error: err } : err); this.onend?.(); return; }
      this.onstart?.();
    });
  }
  stop() { queueMicrotask(() => this.onend?.()); }
  abort() { queueMicrotask(() => this.onend?.()); }
  end() { this.onend?.(); } // Safari hört von selbst auf
}
async function freshVoice() {
  globalThis.window = { webkitSpeechRecognition: FakeSR };
  globalThis.document ??= { hidden: false, addEventListener() {} };
  FakeSR.all = []; FakeSR.failNext = [];
  return import(`../js/voice.js?t=${Math.random()}`);
}

test('Mikrofon: Safari hört von selbst auf → startet still neu (dasselbe Objekt), kein „blockiert“', async () => {
  const V = await freshVoice(); const states = [];
  V.startVoice({ text() {}, state: (s) => states.push(s) });
  await tick(5);
  assert.equal(V.voiceState(), 'on');
  FakeSR.all[0].end();
  await tick(400);
  assert.equal(FakeSR.all.length, 1);
  assert.equal(FakeSR.all[0].starts, 2);
  assert.equal(V.voiceState(), 'on');
  assert.ok(!states.includes('denied'));
  V.stopVoice();
});

test('Mikrofon: „not-allowed“ beim automatischen Neustart → nicht blockiert, sondern erst Wiederholen, dann „pausiert“; Tipp hört weiter zu', async () => {
  const V = await freshVoice(); const states = [];
  V.startVoice({ text() {}, state: (s) => states.push(s) });
  await tick(5);
  await tick(4100); // „direkt nach dem Tipp“ ist vorbei
  FakeSR.failNext = ['not-allowed', 'not-allowed', 'not-allowed'];
  FakeSR.all[0].end();
  await tick(4500);
  assert.equal(V.voiceState(), 'paused');
  assert.ok(V.voiceOn());
  assert.ok(!states.includes('denied'));
  V.startVoice({ text() {}, state: (s) => states.push(s) }); // Tipp aufs Mikrofon
  await tick(5);
  assert.equal(V.voiceState(), 'on');
  V.stopVoice();
});

test('Mikrofon: direkt nach dem Tipp abgelehnt → „denied“ (App fragt nach); Diktieren aus → „nosiri“', async () => {
  let V = await freshVoice();
  FakeSR.failNext = ['not-allowed'];
  V.startVoice({ text() {}, state() {} });
  await tick(5);
  assert.equal(V.voiceState(), 'denied');
  assert.ok(!V.voiceOn());
  V = await freshVoice();
  FakeSR.failNext = V.voiceLangs().map(() => 'service-not-allowed'); // in jeder Sprache abgelehnt
  V.startVoice({ text() {}, state() {} });
  await tick(5);
  assert.equal(V.voiceState(), 'nosiri');
});

test('Mikrofon: „service-not-allowed“ beim automatischen Neustart → kein „Diktieren ist aus“, sondern Wiederholen', async () => {
  const V = await freshVoice(); const states = [];
  V.startVoice({ text() {}, state: (s) => states.push(s) });
  await tick(5);
  FakeSR.failNext = ['service-not-allowed'];
  FakeSR.all[0].end();
  await tick(1200);
  assert.equal(V.voiceState(), 'on');
  FakeSR.failNext = ['service-not-allowed', 'service-not-allowed', 'service-not-allowed'];
  FakeSR.all[0].end();
  await tick(2500);
  assert.equal(V.voiceState(), 'paused');
  assert.ok(!states.includes('nosiri'));
  V.stopVoice();
});

test('Mikrofon: Deutsch nicht verfügbar → Sprache des Geräts, ohne Fenster', async () => {
  const V = await freshVoice(); const states = [];
  assert.deepEqual(V.voiceLangs({ languages: ['en-GB', 'fr-FR', 'de-DE'] }), ['de-DE', 'en-GB']);
  assert.deepEqual(V.voiceLangs({ language: 'fr-FR' }), ['de-DE']);
  const old = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { languages: ['en-GB'] }, configurable: true });
  try {
    FakeSR.failNext = ['service-not-allowed'];
    V.startVoice({ text() {}, state: (s) => states.push(s) });
    await tick(20);
    assert.equal(V.voiceState(), 'on');
    assert.equal(FakeSR.all[0].lang, 'en-GB');
    assert.ok(!states.includes('nosiri'));
  } finally { V.stopVoice(); if (old) Object.defineProperty(globalThis, 'navigator', old); else delete globalThis.navigator; }
});

test('Mikrofon: Safari ohne Erlaubnis zur Spracherkennung → „noperm“ sofort, mit Wortlaut', async () => {
  const V = await freshVoice();
  FakeSR.failNext = [{ error: 'service-not-allowed', message: 'Speech recognition service permission check has failed' }];
  V.startVoice({ text() {}, state() {} });
  await tick(20);
  assert.equal(V.voiceState(), 'noperm');
  assert.equal(FakeSR.all[0].starts, 1);
  assert.match(V.voiceError(), /permission check has failed · de-DE/);
  V.startVoice({ text() {}, state() {} }); // Erlaubnis erteilt, „Nochmal fragen“
  await tick(5);
  assert.equal(V.voiceState(), 'on');
  V.stopVoice();
});
