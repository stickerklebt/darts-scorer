/* Screen „Spielhistorie“: alle gespielten Spiele, neueste zuerst, nach Monat gruppiert, Filter nach Modus.
   Antippen öffnet ein Fenster in der Mitte mit den Details (Statistik-Tabelle bzw. Platzierung) – dort lässt sich das Spiel löschen. */
import { S, ui, nameOf, sideName } from '../store.js';
import { historyRows, pruneTrash, resultText } from '../history.js';
import { GAMES } from '../games.js';
import { esc, fmt, seg } from './common.js';
import { html, raw, noTr } from './html.js';
import { icon, badge } from './svg.js';
import { matchView } from './matchview.js';

export const HISTORY_FILTER_OPTS = [['all', 'Alle'], ['s501', '501'], ['partyAll', 'Partyspiele']];
const OUT = { win: ['w', 'W'], loss: ['l', 'L'], draw: ['d', 'D'], solo: ['t', 'T'] };
const month = (t) => new Date(t).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
const time = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

/** Zeile: nur Sieg/Niederlage, gegen wen und rechts der Tag – alles Weitere steht in den Details */
const day = (t) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
const TOURNEY_IC = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5a1.5 1.5 0 0 0 0 3H7"/><path d="M17 6h2.5a1.5 1.5 0 0 1 0 3H17"/><path d="M12 14v4"/><path d="M8.5 20h7"/></svg>';
function row(r) {
  const [cls, mark] = OUT[r.outcome] || ['n', '·'];
  const tLabel = typeof r.tourney === 'object' && r.tourney?.name ? r.tourney.name : 'Turnier';
  return String(html`<div class="ml hist hist-min">
    <button class="ml-row" data-act="histOpen" data-v="${r.id}">
      <span class="ml-res ${cls}">${mark}</span>
      <span class="ml-mid"><b>${whoText(r)}</b></span>
      ${r.tourney ? html`<span class="hist-tour" title="${tLabel}" aria-label="Turnier">${raw(TOURNEY_IC)}</span>` : ''}
      <span class="hist-day">${day(r.date)}</span>
    </button>
  </div>`);
}
const whoText = (r) => (r.side < 0 ? html`${noTr(r.winners.map(sideName).join(' · '))} gewinnt`
  : r.opp.length ? html`gegen ${noTr(r.opp.map(nameOf).join(' · '))}` : 'Training');

/** Fenster in der Mitte mit den Details eines Spiels (statt Aufklappen in der Liste) */
export function histSheet(id) {
  const m = S.matches.find((x) => x.id === id);
  if (!m) return '<h3>Spiel nicht gefunden</h3><div class="sbtns"><button class="btn red" data-act="closeModal">Schließen</button></div>';
  return String(html`<div class="md">${raw(matchView(m, S.mainId))}</div>
    <div class="sbtns md-btns"><button class="btn red" data-act="closeModal">Schließen</button><button class="md-del" data-act="histDel" data-v="${m.id}">Spiel löschen</button></div>`);
}

const TRASH_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>';
/** Papierkorb (Fenster): gelöschte Spiele der letzten 30 Tage – zurückholen oder endgültig löschen */
export function trashSheet() {
  const list = pruneTrash(S);
  const day = (t) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
  const rows = list.map((m) => {
    const r = historyRows([{ ...m, done: true }], S.mainId)[0];
    return html`<div class="tr-row"><span class="tr-t"><b>${r ? whoText(r) : (GAMES[m.game]?.title || m.game)}</b><small>${GAMES[m.game]?.title || m.game} · ${day(m.endedAt ?? m.startedAt)} · ${resultText(m)}</small></span>
      <button class="btn line sm-btn" data-act="trashRestore" data-v="${m.id}">Zurückholen</button><button class="tr-x" data-act="trashPurge" data-v="${m.id}" aria-label="Endgültig löschen">✕</button></div>`;
  });
  return String(html`<h3>Papierkorb</h3><p>Gelöschte Spiele bleiben 30 Tage hier auf diesem Gerät. Zurückgeholte zählen wieder in der Statistik.</p>
    ${list.length ? html`<div class="tr-list">${rows}</div>` : raw('<p class="foot">Der Papierkorb ist leer.</p>')}
    <div class="sbtns"><button class="btn red" data-act="closeModal">Schließen</button></div>`);
}

export function historyView() {
  const filter = HISTORY_FILTER_OPTS.some(([k]) => k === ui.histFilter) ? ui.histFilter : 'all';
  const rows = historyRows(S.matches, S.mainId, filter);
  const nTrash = pruneTrash(S).length;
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
    <div class="hist-filters">${seg('histFilter', 'v', HISTORY_FILTER_OPTS, filter)}<button class="hist-trash-btn" data-act="trashOpen" aria-label="Papierkorb" title="Papierkorb">${TRASH_IC}${nTrash ? `<i class="ht-n">${nTrash}</i>` : ''}</button></div>
    ${body}
  </main>`;
}
