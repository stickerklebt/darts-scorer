/* Leg-Detail (Fenster): öffnet sich beim Antippen einer Rekord-Karte in der Statistik (z. B. Bestes Leg).
   Ruhig und auf das Wesentliche reduziert: 3 Kernzahlen, 3-Spalten-Verlauf ohne „Summe“-Wiederholung, Gegner eingeklappt. */
import { S, nameOf, sideName } from '../store.js';
import { legDetail } from '../../shared/stats.js';
import { esc, fmt, pcVars } from './common.js';
import { matchView } from './matchview.js';

const date = (t) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });

/** Verweis auf ein Leg/Match als data-Attribute (für Karten und Listenzeilen in der Statistik) */
export const recAttrs = (ref, pid) => (ref ? `data-act="rec" data-m="${esc(ref.mid)}" data-l="${ref.li ?? ''}" data-t="${ref.ti ?? ''}" data-p="${esc(pid)}"` : '');

function turnRows(side, m, hl) {
  const team = m.sides[side.s].length > 1;
  return side.turns.map((t, n) => `<tr class="${t.out ? 'co' : ''} ${t.bust ? 'bust' : ''} ${t.i === hl ? 'hl' : ''}">
    <td class="ld-n">${n + 1}</td>
    <td class="ld-sc">
      <b>${t.bust ? 'Bust' : t.score}</b>${team ? `<small>${esc(nameOf(t.pid))}</small>` : ''}
      ${t.throws ? `<span class="ld-darts">${t.throws.map((d) => `<i class="${d === 'Miss' ? 'miss' : ''}">${d === 'Miss' ? '–' : d}</i>`).join('')}</span>` : ''}
    </td>
    <td class="ld-rem">${t.out ? '✓' : t.rest}</td>
  </tr>`).join('');
}

function turnTable(sd, m, hl) {
  return `<div class="sbtable-wrap ld-wrap"><table class="sbtable ld-tbl ld-min">
    <tr><th class="ld-n"><div>#</div></th><th class="l"><div>Aufnahme</div></th><th class="ld-rem"><div>Rest</div></th></tr>
    ${turnRows(sd, m, hl)}
  </table></div>`;
}

function heroStrip(sd) {
  const chips = [];
  if (sd.f9 !== null && sd.f9 !== undefined) chips.push(`First 9 Ø ${fmt(sd.f9, 1)}`);
  if (sd.t180) chips.push(`${sd.t180}× 180`);
  if (sd.t140) chips.push(`${sd.t140}× 140+`);
  if (sd.t100) chips.push(`${sd.t100}× 100+`);
  return `<div class="ld-hero">
      <div class="ld-h-item main"><small>Darts</small><b>${sd.darts}</b></div>
      <div class="ld-h-item"><small>Ø 3 Darts</small><b>${fmt(sd.avg, 2)}</b></div>
      <div class="ld-h-item"><small>Checkout</small><b>${sd.checkout ?? '–'}</b></div>
    </div>
    ${chips.length ? `<div class="ld-chips">${chips.map((c) => `<span>${c}</span>`).join('')}</div>` : ''}`;
}

function legBlock(m, li, pid, hl) {
  const d = legDetail(m, li, pid);
  if (!d) return '';
  const [me, ...others] = d.sides;
  const oppHtml = others.map((sd) => `<details class="ld-opp" style="${pcVars(sd.s)}">
    <summary>
      <span class="ld-opp-name">${esc(sideName(m.sides[sd.s]))}</span>
      <span class="ld-opp-meta">Ø ${fmt(sd.avg, 2)} · ${sd.darts} Darts</span>
      <i class="ld-opp-ar" aria-hidden="true">›</i>
    </summary>
    ${turnTable(sd, m, hl)}
  </details>`).join('');
  return `<section class="ld-leg" style="${pcVars(me.s)}">
    ${heroStrip(me)}
    ${turnTable(me, m, hl)}
    ${oppHtml}
  </section>`;
}

/** Inhalt des Fensters. md = { mid, li (Zahl oder null = ganzes Match), ti (Aufnahme-Index zum Hervorheben), pid } */
export function legSheet(md) {
  const m = S.matches.find((x) => x.id === md.mid);
  if (!m) return `<h3>Nicht gefunden</h3><p>Dieses Spiel gibt es nicht mehr.</p><div class="sbtns"><button class="btn line" data-act="closeModal">Schließen</button></div>`;
  const opp = m.sides.filter((side) => !side.includes(md.pid)).map(sideName);
  const whole = md.li === null || md.li === undefined;
  if (whole) return `<div class="md">${matchView(m, md.pid)}</div><div class="sbtns md-btns"><button class="btn red" data-act="closeModal">Schließen</button><button class="md-del" data-act="histDel" data-v="${esc(m.id)}">Spiel löschen</button></div>`;
  const d = legDetail(m, md.li, md.pid);
  const sets = m.opts.mode === 'sets';
  const title = d ? `Leg ${d.no}${sets ? ` · Set ${d.set}` : ''}` : 'Leg';
  const verdict = !d || !d.finished ? 'nicht beendet' : d.winner === d.sides[0].s ? 'gewonnen' : `${esc(sideName(m.sides[d.winner]))} gewinnt`;
  const sub = `${verdict} · ${date(m.endedAt ?? m.startedAt)}${opp.length ? ` · gegen ${esc(opp.join(' · '))}` : ' · Training'}`;
  const body = legBlock(m, md.li, md.pid, md.ti);
  return `<h3>${title}</h3><p class="ld-sub">${sub}</p><div class="ld">${body}</div>
    <div class="sbtns md-btns"><button class="btn red" data-act="closeModal">Schließen</button><button class="md-del" data-act="histDel" data-v="${esc(m.id)}">Spiel löschen</button></div>`;
}
