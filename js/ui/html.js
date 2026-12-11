/* Sicheres HTML-Template (Auto-Escaping gegen XSS, null Abhängigkeiten).
   Jeder interpolierte Wert wird automatisch HTML-escaped; vertrauenswürdige Teil-Templates explizit mit raw() markieren.
   noTr(s) schützt Nutzernamen/Gastnamen zusätzlich vor versehentlicher Übersetzung in i18n.js. */
import { esc } from './common.js';

class RawHtml {
  constructor(v) { this.v = String(v ?? ''); }
  toString() { return this.v; }
}

export const raw = (s) => (s instanceof RawHtml ? s : new RawHtml(s));

function renderVal(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof RawHtml) return v.v;
  if (Array.isArray(v)) return v.map(renderVal).join('');
  return esc(v);
}

/** Tagged Template: html`<p>Hallo ${userName}</p>` → automatisch sicher escaped. */
export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += renderVal(values[i]) + strings[i + 1];
  return raw(out);
}

/** Nutzer-/Spielername: sicher escaped + vor automatischer Übersetzung geschützt. */
export const noTr = (s) => raw(`<span translate="no">${esc(s)}</span>`);
