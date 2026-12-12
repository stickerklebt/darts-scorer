/* Mikrofon: Punktzahlen ansagen („37“, „hundertvierzig“, „Bust“, „nichts“, „null“). Spracherkennung des Browsers (Web Speech API,
   Deutsch, keine Bibliothek). Es zählen nur Zahlen 0–180 und die Wörter für „keine Punkte“ – alles andere wird ignoriert. */
import { POSS } from '../shared/checkout.js';

const ZERO = new Set(['bust', 'büst', 'bast', 'nichts', 'null', 'überworfen', 'ueberworfen', 'zero']);
const UNITS = { ein: 1, eins: 1, eine: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9 };
const TEENS = { zehn: 10, elf: 11, zwölf: 12, zwoelf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 };
const TENS = { zwanzig: 20, dreißig: 30, dreissig: 30, vierzig: 40, fünfzig: 50, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };

/** „siebenunddreißig“ → 37, „hundertvierzig“ → 140 (0–199), sonst null */
export function wordNumber(w) {
  w = w.toLowerCase();
  let base = 0;
  const h = w.indexOf('hundert');
  if (h >= 0) { const pre = w.slice(0, h); if (pre && pre !== 'ein' && pre !== 'eins') return null; base = 100; w = w.slice(h + 7).replace(/^und/, ''); if (!w) return base; }
  if (w in UNITS) return base + UNITS[w];
  if (w in TEENS) return base + TEENS[w];
  if (w in TENS) return base + TENS[w];
  const m = w.match(/^([a-zäöüß]+?)und([a-zäöüß]+)$/);
  if (m && m[1] in UNITS && m[2] in TENS) return base + UNITS[m[1]] + TENS[m[2]];
  return null;
}

/** Text der Spracherkennung → Liste von Punktzahlen (0 für Bust/nichts/null) in der gesagten Reihenfolge */
export function parseScores(text) {
  const out = [];
  const t = String(text || '').toLowerCase().replace(/[.,!?;:]/g, ' ');
  for (const tok of t.split(/\s+/).filter(Boolean)) {
    if (ZERO.has(tok)) { out.push(0); continue; }
    // Nur Zahlen, die man mit 3 Darts werfen kann (163, 166, 169, 172, 173, 175, 176, 178, 179 gibt es nicht)
    if (/^\d{1,3}$/.test(tok)) { const n = Number(tok); if (POSS.has(n)) out.push(n); continue; }
    const n = wordNumber(tok); if (n !== null && POSS.has(n)) out.push(n);
  }
  // „kein score“ besteht aus zwei Wörtern
  if (!out.length && /kein(e)? (score|punkte)/.test(t)) out.push(0);
  return out;
}

/* ---------- Spracherkennung (Browser) ----------
   Safari (iPhone) beendet die Erkennung immer wieder von selbst (Stille, ~1 min, Ansage). Neu gestartet wird über DASSELBE Objekt;
   ein Neustart ohne Fingertipp kann dort mit „not-allowed“ scheitern, obwohl das Mikrofon erlaubt ist. Darum:
   - „not-allowed“ direkt nach einem Tipp auf das Mikrofon = wirklich blockiert → Zustand 'denied' (App fragt nach, Knopf „Nochmal fragen“).
   - „not-allowed“ bei einem automatischen Neustart = nicht blockiert → still noch zweimal versuchen, sonst 'paused' (ein Tipp hört weiter zu).
   - „service-not-allowed“ heißt NICHT sicher „Diktieren aus“: Safari meldet es auch, wenn der Dienst kurz oder für diese Sprache nicht
     verfügbar ist. Beim automatischen Neustart → wie „not-allowed“ behandeln; nach einem Tipp → nochmal in der Sprache des Geräts
     (`voiceLangs`) versuchen, erst wenn alle scheitern 'nosiri'. WebKit unterscheidet nur im Text (`e.message`): „… permission check has
     failed“ = Safari darf die Spracherkennung nicht nutzen ('noperm', andere Sprache hilft nicht), „… is not available“ = Dienst fehlt.
   - Seite im Hintergrund → nichts versuchen, beim Zurückkommen neu starten. */
let rec = null, want = false, running = false, byUser = false, fails = 0, retryT = 0, onText = () => {}, onState = () => {};
let state = 'off', langI = 0, nextLang = false, why = '';
/** Sprachen der Erkennung: Deutsch zuerst, dann die Gerätesprachen (nur Deutsch/Englisch – andere versteht die Auswertung nicht) */
export function voiceLangs(nav = globalThis.navigator) {
  const own = nav?.languages?.length ? nav.languages : [nav?.language];
  return [...new Set(['de-DE', ...own.filter((l) => /^(de|en)\b/i.test(l || ''))])];
}
export const voiceSupported = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export const voiceOn = () => want;
/** 'off' · 'on' (hört zu) · 'speech' (hört gerade Sprache) · 'paused' (Tipp nötig) · 'denied' · 'nosiri' (Dienst nicht verfügbar) · 'noperm' (Safari ohne Erlaubnis) */
export const voiceState = () => state;
/** Wortlaut des letzten Fehlers (für Fenster und Server-Log), z. B. „service-not-allowed · … · de-DE“ */
export const voiceError = () => why;
const set = (st) => { if (st === state) return; state = st; onState(st); };

function build(SR) {
  const r = new SR();
  r.lang = voiceLangs()[langI] || 'de-DE'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
  // Sofort eintragen: eine Zahl zählt, sobald sie 0,7 s unverändert erkannt wird (nicht erst nach einer langen Pause).
  // Jedes Ergebnis wird nur einmal verarbeitet – auch wenn das Endergebnis später noch einmal kommt. Pro Sitzung neu (Index fängt bei 0 an).
  let done = new Set(), timers = new Map();
  r.onstart = () => { running = true; fails = 0; done = new Set(); timers.forEach(clearTimeout); timers = new Map(); set('on'); };
  r.onspeechstart = () => { if (want) set('speech'); };
  r.onspeechend = () => { if (want) set('on'); };
  const take = (i, t) => { if (done.has(i)) return; done.add(i); clearTimeout(timers.get(i)); onText(t); };
  r.onresult = (e) => {
    fails = 0;
    if (want && state !== 'speech') set('speech');
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i], t = res[0].transcript;
      if (res.isFinal) { take(i, t); continue; }
      if (!parseScores(t).length && !parseDarts(t).length) continue;
      clearTimeout(timers.get(i));
      timers.set(i, setTimeout(() => take(i, t), 700));
    }
  };
  r.onerror = (e) => {
    const err = e.error;
    if (/not-allowed/.test(err)) why = [err, e.message, r.lang].filter(Boolean).join(' · ');
    if (err === 'service-not-allowed') {
      if (!want) return;
      if (!byUser) { fails++; return; }                      // automatischer Neustart: kein Alarm, onend versucht es nochmal bzw. pausiert
      if (/permission/i.test(e.message || '')) { want = false; set('noperm'); return; }
      const langs = voiceLangs();
      if (langI + 1 < langs.length) { r.lang = langs[++langI]; nextLang = true; return; } // onend startet gleich in dieser Sprache
      langI = 0; r.lang = langs[0];                          // „Nochmal fragen“ probiert wieder alle
      want = false; set('nosiri'); return;
    }
    if (err === 'not-allowed') {
      if (byUser) { want = false; set('denied'); return; }  // direkt nach dem Tipp: wirklich blockiert
      fails++;                                               // automatischer Neustart: Safari will einen Tipp – noch kurz probieren
    }
    // no-speech, aborted, audio-capture, network: kein Grund aufzuhören – onend startet neu
  };
  r.onend = () => {
    running = false;
    timers.forEach(clearTimeout); timers = new Map();
    if (!want) { if (!['denied', 'nosiri', 'noperm'].includes(state)) set('off'); return; } // „blockiert“ bleibt stehen (Fenster fragt nach)
    if (state === 'speech') set('on');
    clearTimeout(retryT);
    if (document.hidden) return;                    // beim Zurückkommen (visibilitychange) neu starten
    if (nextLang) { nextLang = false; kick(true); return; } // gehört noch zum Tipp
    if (fails >= 3) { set('paused'); return; }      // Safari lässt ohne Tipp nicht mehr zu → ein Tipp reicht
    retryT = setTimeout(() => kick(false), fails ? 600 * fails : 250);
  };
  return r;
}

function kick(user) {
  if (!want || running) return;
  byUser = user;
  if (user) fails = 0;
  try { rec.start(); }
  catch (e) {
    // InvalidStateError = läuft noch (Safari meldet onend manchmal spät) → gleich nochmal; sonst wie ein Fehlversuch
    if (e?.name === 'InvalidStateError') { running = true; return; }
    fails++;
    if (fails >= 3) set('paused'); else { clearTimeout(retryT); retryT = setTimeout(() => kick(false), 600 * fails); }
  }
  // „byUser“ gilt nur für diesen einen Start: kommt nach 4 s kein Fehler, sind spätere Fehler wieder Neustart-Fehler
  if (user) setTimeout(() => { byUser = false; }, 4000);
}

/** Mikrofon an. Muss direkt aus einem Tipp (click) kommen – sonst fragt Safari nicht nach. */
export function startVoice({ text, state: st }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return false;
  onText = text; if (st) onState = st;
  want = true; nextLang = false;
  if (!rec) rec = build(SR);
  if (running) { set('on'); return true; }
  set('on');
  kick(true);
  return true;
}
export function stopVoice() {
  want = false; clearTimeout(retryT);
  try { rec?.abort(); } catch { /* */ }
  running = false; set('off');
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!want) return;
    if (document.hidden) { try { rec?.abort(); } catch { /* */ } return; }
    fails = 0; setTimeout(() => kick(false), 300);
  });
}

/* ---------- Checkout-Modus: Dart für Dart ansagen ---------- */
const MULT = { single: 1, einfach: 1, einzel: 1, einzelne: 1, s: 1, double: 2, doppel: 2, doppelt: 2, doppelte: 2, d: 2, dabble: 2, dobble: 2, triple: 3, tripel: 3, trippel: 3, dreifach: 3, treble: 3, t: 3 };
const ZERO_DART = new Set(['null', 'daneben', 'miss', 'nichts', 'vorbei', 'zero', 'bust']);
const num = (tok) => (/^\d{1,2}$/.test(tok) ? Number(tok) : wordNumber(tok));

/**
 * „Triple 20, Single 5, Double 16“ → [{ n: 20, m: 3 }, { n: 5, m: 1 }, { n: 16, m: 2 }]. Auch „D16“, „T 20“, „Doppel sechzehn“,
 * „Bull“/„Bullseye“ (= 50), „25“/„Single Bull“ (= 25), „daneben/null/miss“ (= 0). Zahl ohne Vorsatz = Single. Max. 3 Darts.
 */
export function parseDarts(text) {
  const toks = String(text || '').toLowerCase().replace(/[.,!?;:]/g, ' ').replace(/\b([sdt])(\d{1,2})\b/g, '$1 $2').replace(/bulls\s*eye/g, 'bullseye').split(/\s+/).filter(Boolean);
  const out = [];
  let mult = null;
  for (const tok of toks) {
    if (out.length >= 3) break;
    if (tok in MULT) { mult = MULT[tok]; continue; }
    if (tok === 'bull' || tok === 'bullseye' || tok === 'bulle') { out.push(mult === 1 ? { n: 25, m: 1 } : { n: 25, m: 2 }); mult = null; continue; }
    if (ZERO_DART.has(tok)) { out.push({ n: 0, m: 1 }); mult = null; continue; }
    const n = num(tok);
    if (n === null) continue;
    if (n === 25) out.push({ n: 25, m: mult === 2 ? 2 : 1 });
    else if (n === 50) out.push({ n: 25, m: 2 });
    else if (n >= 1 && n <= 20) out.push({ n, m: mult || 1 });
    else if (n === 0) out.push({ n: 0, m: 1 });
    mult = null;
  }
  return out;
}
