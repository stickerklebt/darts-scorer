/* Gemeinsame UI-Helfer */
import { nameOf, isTeam, sideName } from '../store.js';
import { GAMES } from '../games.js';
import { PLAYER_COLORS, PLAYER_INK } from './svg.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Handy (hochkant oder schmal) – dort gelten eigene Standards (z. B. Zahl-Vorschläge aus) */
export const isPhone = () => typeof matchMedia === 'function' && matchMedia('(max-width: 600px), (orientation: portrait) and (max-width: 767px)').matches;
/** Pref-Schlüssel der Zahl-Vorschläge: am Handy eigener Schalter `quickPhone` (Standard aus), sonst `quick` (Standard an) */
export const quickKey = () => (isPhone() ? 'quickPhone' : 'quick');
export const quickOn = (prefs) => (isPhone() ? prefs.quickPhone === true : prefs.quick !== false);
/** Pref-Schlüssel für „Letzte“ auf den Spielerkarten: am Handy standardmäßig aus, sonst an */
export const lastKey = () => (isPhone() ? 'showLastPhone' : 'showLast');
export const lastOn = (prefs) => (isPhone() ? prefs.showLastPhone === true : prefs.showLast !== false);
export const fmt = (x, d = 1) => (x === null || x === undefined ? '–' : x.toFixed(d).replace('.', ','));
/** Spielerfarbe als CSS-Variablen; Spieler 1 = Akzentfarbe (folgt dem Farb-Design, Bordeaux = #b3243f) */
export const pcVars = (i) => `--pc:${i % 6 === 0 ? 'var(--accent)' : PLAYER_COLORS[i % 6]};--pi:${PLAYER_INK[i % 6]}`;

export function seg(act, key, opts, cur, cls = 'seg') {
  return `<div class="${cls}">${opts.map(([v, l, c = '']) => `<button data-act="${act}" data-k="${key}" data-v="${v}" class="${c} ${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
export const optRow = (title, control) => `<div class="optrow"><span>${title}</span>${control}</div>`;

/** Name einer Seite als HTML (Teams mit TEAM-Marke; Namen vor Übersetzung geschützt). */
export const sideLabel = (side) => (isTeam(side) ? `<span class="tt">TEAM</span>${side.map((id) => `<span translate="no">${esc(nameOf(id))}</span>`).join(' · ')}` : `<span translate="no">${esc(nameOf(side[0]))}</span>`);
export function matchSummary(m) {
  const name = m.game === 'x01' ? String(m.opts.start) : GAMES[m.game].title;
  return `${name} · ${m.sides.map((s) => `<span translate="no">${esc(sideName(s))}</span>`).join(' vs. ')}`;
}

/** Farb-Designs (Einstellungen › Design): id, Name, Farbe fürs Farbfeld. Die Akzentfarbe selbst setzt CSS (html[data-design=…] dreht
    --acc-dh in tokens.css); 'weiss' = heller Modus (html.theme-light). */
export const DESIGNS = [['bordeaux', 'Schwarz', '#050505', '#b3243f']]; // nur noch ein Design (Schwarz + Bordeaux); Graphit/Weiß/Farben entfernt
/** gespeicherte Wahl → id: alle alten Werte (Weiß, Graphit, Blaubeere …) landen auf Schwarz mit Bordeaux */
export function designOf() { return 'bordeaux'; }
