/* Screen „Spielhistorie“: alle gespielten Spiele, neueste zuerst, nach Monat gruppiert, Filter nach Modus.
   Antippen öffnet ein Fenster in der Mitte mit den Details (Statistik-Tabelle bzw. Platzierung) – dort lässt sich das Spiel löschen. */
import { S, ui, nameOf, sideName } from '../store.js';
import { historyRows } from '../history.js';
import { GAMES } from '../games.js';
import { esc, fmt, seg } from './common.js';
import { icon, badge } from './svg.js';
import { matchView } from './matchview.js';

export const HISTORY_FILTER_OPTS = [['all', 'Alle'], ['x01', 'X01'], ['cricket', 'Cricket'], ['party', 'Party']];
const OUT = { win: ['w', 'S'], loss: ['l', 'N'], draw: ['d', '='], solo: ['t', 'T'] };
const month = (t) => new Date(t).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
const time = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

/** Zeile: nur Sieg/Niederlage, gegen wen und rechts der Tag – alles Weitere steht in den Details */
const day = (t) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
function row(r) {
  const [cls, mark] = OUT[r.outcome] || ['n', '·'];
  return `<div class="ml hist hist-min">
    <button class="ml-row" data-act="histOpen" data-v="${esc(r.id)}">
      <span class="ml-res ${cls}">${mark}</span>
      <span class="ml-mid"><b>${whoText(r)}</b></span>
      <span class="hist-day">${day(r.date)}</span>
    </button>
  </div>`;
}
const whoText = (r) => (r.side < 0 ? `${esc(r.winners.map(sideName).join(' · '))} gewinnt`
  : r.opp.length ? `gegen ${esc(r.opp.map(nameOf).join(' · '))}` : 'Training');

/** Fenster in der Mitte mit den Details eines Spiels (statt Aufklappen in der Liste) */
export function histSheet(id) {
  const m = S.matches.find((x) => x.id === id);
  if (!m) return '<h3>Spiel nicht gefunden</h3><div class="sbtns"><button class="btn red" data-act="closeModal">Schließen</button></div>';
  return `<div class="md">${matchView(m, S.mainId)}</div>
    <div class="sbtns md-btns"><button class="btn red" data-act="closeModal">Schließen</button><button class="md-del" data-act="histDel" data-v="${esc(m.id)}">Spiel löschen</button></div>`;
}

export function historyView() {
  const filter = HISTORY_FILTER_OPTS.some(([k]) => k === ui.histFilter) ? ui.histFilter : 'all';
  const rows = historyRows(S.matches, S.mainId, filter);
  const head = `<header class="bar"><button class="sq" data-act="histBack" aria-label="Zurück">${icon('chevL', 2.6)}</button><span class="bar-title">Spielhistorie</span><span class="sq ghost"></span></header>`;
  let body = '', cur = null, group = [];
  const flush = () => { if (group.length) body += `<h2 class="label">${cur}</h2><div class="mlist">${group.join('')}</div>`; group = []; };
  for (const r of rows) {
    const mo = month(r.date);
    if (mo !== cur) { flush(); cur = mo; }
    group.push(row(r));
  }
  flush();
  if (!rows.length) {
    body = `<div class="empty-card"><div><h2 class="display">${filter === 'all' ? 'Noch keine Spiele' : 'Nichts in dieser Auswahl'}</h2>
      <p>Jedes fertig gespielte Spiel landet hier. Gelöschte Spiele zählen nicht mehr in der Statistik.</p></div></div>`;
  }
  return `${head}<main class="page history">
    ${seg('histFilter', 'v', HISTORY_FILTER_OPTS, filter)}
    ${body}
  </main>`;
}
