/* Impressum und Datenschutzerklärung (Fenster im Dartvader-Stil).
   Die Rechtstexte liegen in js/legal-data.js (gemeinsam genutzt von Website und App). */
import { S } from '../store.js';
import { legalContent } from '../legal-data.js';

/** Inhalt des Fensters (k = 'imprint' | 'privacy' | 'terms') */
export function legalSheet(k, lang = S.prefs.lang) {
  const L = legalContent(k, lang);
  return `<div class="legal" data-notr><h3>${L.title}</h3><div class="legal-body">${L.body}</div></div>
    <div class="sbtns"><button class="btn red" data-act="closeModal">${lang === 'en' ? 'Close' : 'Schließen'}</button></div>`;
}
/** Dezente Fußzeile: Impressum · Datenschutz · Nutzungsbedingungen (Anmeldung, More) */
export const legalFoot = (extra = '') => `<footer class="legal-foot"><button type="button" data-act="legal" data-v="imprint">Impressum</button><i>·</i><button type="button" data-act="legal" data-v="privacy">Datenschutz</button><i>·</i><button type="button" data-act="legal" data-v="terms">Nutzungsbedingungen</button>${extra}</footer>`;
