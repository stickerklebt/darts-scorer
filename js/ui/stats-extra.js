/* Statistik-Erweiterungen: Verlaufsdiagramme und aufklappbare Matchliste */
import { S, ui, nameOf } from '../store.js';
import { movingAvg, BUCKETS } from '../stats.js';
import { label } from '../checkout.js';
import { lineChart, barChart, chartBox } from './charts.js';
import { x01Table } from './result.js';
import { esc, fmt, pcVars } from './common.js';
import { dateStr } from './stats-view.js';
import { recAttrs } from './legdetail.js';


function legsDetail(m) {
  return m.legs.filter((l) => l.turns.length).map((l, li) => {
    const rounds = Math.max(...m.sides.map((_, s) => l.turns.filter((t) => t.s === s).length));
    const rem = m.sides.map(() => m.opts.start);
    let rows = '';
    for (let r = 0; r < rounds; r++) {
      rows += `<tr><td>${r + 1}</td>${m.sides.map((_, s) => {
        const t = l.turns.filter((x) => x.s === s)[r];
        if (!t) return '<td></td>';
        rem[s] -= t.score;
        const who = m.sides[s].length > 1 ? `<i>${esc(nameOf(t.pid))}</i>` : '';
        if (t.bust) return `<td class="bust">Bust<small>${rem[s]}</small>${who}</td>`;
        if (t.out) return `<td class="out">${t.score}<small>${(t.throws || []).map(label).join(' ')}</small>${who}</td>`;
        return `<td>${t.score}<small>${rem[s]}</small>${who}</td>`;
      }).join('')}</tr>`;
    }
    const setTxt = m.opts.mode === 'sets' ? ` · Set ${l.set}` : '';
    return `<div class="legd"><h4>Leg ${li + 1}${setTxt}${l.winner !== undefined ? ` · an ${esc(m.sides[l.winner].map(nameOf).join(' · '))}` : ''}</h4>
      <table class="turns"><tr><th>#</th>${m.sides.map((side, s) => `<th style="${pcVars(s)}">${esc(side.map(nameOf).join(' · '))}</th>`).join('')}</tr>${rows}</table></div>`;
  }).join('');
}

const ends = (st) => (st.series.length ? { labelL: dateStr(st.series[0].date), labelR: dateStr(st.series[st.series.length - 1].date) } : {});

/** Titel mit Umschalt-Menü (lange drücken → kleines Menü oben links, `ui.chMenu` = welches Menü offen ist) */
export function pickTitle(id, kinds, kind, label) {
  const menu = ui.chMenu === id ? `<span class="ch-menu" role="menu">${kinds.map(([k, l]) => `<button role="menuitemradio" aria-checked="${k === kind}" class="${k === kind ? 'on' : ''}" data-act="chKind" data-m="${id}" data-v="${k}">${l}</button>`).join('')}</span>` : '';
  return `<span class="ch-pick" data-m="${id}" title="Antippen zum Umschalten">${label}<i aria-hidden="true">▾</i></span>${menu}`;
}

/** Verlauf wie bei der Doppelquote: nach jedem Match der Gesamt-Average bis dahin (kumuliert: alle Punkte / alle Darts × 3).
    Titel antippen → Menü: Average · First 9 Average (Standard: Average) */
export const AVG_KINDS = [['avg', 'Average gesamt'], ['f9', 'First 9 Average gesamt']];
export function cumulativeAvg(series, kind = 'avg') {
  let p = 0, d = 0;
  return series.map((s) => { p += (kind === 'f9' ? s.p9 : s.pts) || 0; d += (kind === 'f9' ? s.d9 : s.darts) || 0; return d ? (p / d) * 3 : null; });
}
/** Average pro Match – die letzten 20 Spiele, jeder Wert beschriftet, gestrichelt der Gesamt-Average, Zahlen an der y-Achse
    und Datum unten (immer sichtbar, kein Zoom/Antippen nötig). Titel antippen → Menü Average · First 9. */
export const AVG_LAST = 20;
export function historyCharts(st, pid = '') {
  const kind = ui.avgKind === 'f9' ? 'f9' : 'avg';
  const all = st.series.filter((s) => (kind === 'f9' ? s.d9 : s.darts));
  const ser = all.slice(-AVG_LAST);
  const label = AVG_KINDS.find(([k]) => k === kind)[1].replace(' gesamt', '');
  const title = pickTitle('avg', AVG_KINDS.map(([k, l]) => [k, l.replace(' gesamt', '')]), kind, label);
  if (!ser.length) return `<div class="chartbox avg20"><h3 class="ch-h">${title}</h3><p class="chart-empty">Noch keine Daten in diesem Zeitraum.</p></div>`;
  const vals = ser.map((s) => (kind === 'f9' ? s.f9 : s.avg));
  const tot = cumulativeAvg(all, kind).pop();
  const W = 340, H = 190, L = 30, R = 12, T = 20, B = 28, iw = W - L - R, ih = H - T - B;
  let lo = Math.floor(Math.min(...vals, tot) / 5) * 5, hi = Math.ceil(Math.max(...vals, tot) / 5) * 5;
  if (hi - lo < 10) { lo -= 5; hi += 5; }
  const n = vals.length, x = (i) => +(L + (n === 1 ? iw / 2 : (i / (n - 1)) * iw)).toFixed(1), y = (v) => +(T + ih - ((v - lo) / (hi - lo)) * ih).toFixed(1);
  const f1 = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  let g = '';
  for (let k = 0; k <= 2; k++) { const v = lo + ((hi - lo) * k) / 2, yy = y(v); g += `<path d="M${L} ${yy}H${W - R}" stroke="#eef0f3" stroke-opacity=".1"/><text x="${L - 6}" y="${yy}" text-anchor="end" dominant-baseline="central" class="a2 ax">${Math.round(v)}</text>`; }
  const ty = y(tot);
  g += `<path d="M${L} ${ty}H${W - R}" stroke="#eef0f3" stroke-opacity=".55" stroke-dasharray="4 4"/><text x="${W - R}" y="${ty - 5}" class="a2 tot ax" text-anchor="end">Ø gesamt ${f1(tot)}</text>`;
  const path = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
  // Nur die wichtigen Werte stehen immer da: bester, schwächster und letzter; Achsen und Daten erst nach Antippen
  const imax = vals.indexOf(Math.max(...vals)), imin = vals.indexOf(Math.min(...vals)), key = new Set([imax, imin, n - 1]);
  const dots = vals.map((v, i) => { const tap = pid ? recAttrs({ mid: ser[i].id }, pid) : '';
    return `<g class="dt-tap" ${tap}><circle cx="${x(i)}" cy="${y(v)}" r="9" fill="transparent"/><circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="${v >= tot ? '#ffffff' : '#9da3ab'}"/>
      ${key.has(i) ? `<text x="${x(i)}" y="${i === imin ? y(v) + 14 : y(v) - 7}" class="a2 pv" text-anchor="${i === n - 1 && n > 1 ? 'end' : 'middle'}">${Math.round(v)}</text>` : ''}</g>`; }).join('');
  const dl = (i) => `<text x="${x(i)}" y="${H - 8}" class="a2 ax" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${dateStr(ser[i].date)}</text>`;
  const xs = n === 1 ? dl(0) : n < 5 ? dl(0) + dl(n - 1) : dl(0) + dl(Math.floor((n - 1) / 2)) + dl(n - 1);
  return `<div class="chartbox avg20 has-tg"><h3 class="ch-h">${title} <small>letzte ${n} ${n === 1 ? 'Spiel' : 'Spiele'}</small></h3>
    <svg class="chart avg20-svg" viewBox="${L - 8} ${T - 16} ${iw + 16} ${ih + 34}" data-crop="${L - 8} ${T - 16} ${iw + 16} ${ih + 34}" data-full="0 0 ${W} ${H}" role="img" aria-label="${label} der letzten ${n} Spiele">${g}
      <path d="${path}" fill="none" stroke="#d6455f" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${dots}${xs}</svg>
    <div class="chart-key"><span><i style="background:#d6455f"></i>${label} pro Spiel</span><span><i class="dash"></i>Ø gesamt</span>${pid ? '<span class="ck-tap">Punkt antippen = Spiel</span>' : ''}</div></div>`;
}
/** Doppelquote insgesamt im Verlauf: nach jedem Match die Gesamtquote bis dahin (kumuliert, nicht pro Match).
    Die Kurve beginnt erst ab DBL_MIN Doppelversuchen – vorher springt sie zu stark (100 % … 0 %). */
export const DBL_MIN = 100;
export function cumulativeDoubles(series, min = DBL_MIN) {
  let h = 0, a = 0;
  const vals = series.map((s) => { h += s.dh || 0; a += s.da || 0; return a >= min ? (h / a) * 100 : null; });
  return { vals, attempts: a, first: vals.findIndex((v) => v !== null) };
}
export function doubleChart(st, pid = '') {
  const { vals, attempts, first } = cumulativeDoubles(st.series);
  const title = 'Doppelquote gesamt';
  if (first < 0) return chartBox(title, '', `<p class="chart-empty">Die Kurve startet ab ${DBL_MIN} Doppelversuchen – bisher ${attempts}.</p>`);
  const ser = st.series.slice(first), v = vals.slice(first);
  const taps = pid ? ser.map((s) => recAttrs({ mid: s.id }, pid)) : null;
  return chartBox(title, `Gesamtquote nach jedem Match · ab ${DBL_MIN} Versuchen`, lineChart(v, v, { ...ends({ series: ser }), taps, maxHint: 100, fmt: (x) => `${Math.round(x)}%`,
    key: `<span><i style="background:var(--red)"></i>Doppelquote insgesamt bis zu diesem Match</span>${taps ? '<span class="ck-tap">Punkt antippen = Match</span>' : ''}` }));
}
/** Scoring: Verteilung der Aufnahmen */
export const distChart = (st, title = 'Verteilung der Aufnahmen') => chartBox(title, 'nur Scoring – Rest über 170', barChart(BUCKETS.map(([, lo, hi], i) => [lo === hi ? String(lo) : `${lo}+`, st.buckets[i]])));

/** Aufklappbare Matchliste */
export function matchList(st) {
  return `<div class="mlist">${st.list.map((r) => {
    const open = ui.openMatch === r.id;
    const m = open ? S.matches.find((x) => x.id === r.id) : null;
    return `<div class="ml ${open ? 'open' : ''}">
      <button class="ml-row" data-act="openMatch" data-v="${r.id}">
        <span class="ml-res ${r.solo ? 't' : r.won ? 'w' : 'l'}">${r.solo ? 'T' : r.won ? 'S' : 'N'}</span>
        <span class="ml-mid"><b>${r.solo ? 'Training' : `gegen ${esc(r.opp.map(nameOf).join(' · '))}`}</b><small>${dateStr(r.date)} · ${r.result}</small></span>
        <span class="ml-avg"><small>Ø</small><b>${fmt(r.avg)}</b></span>
      </button>
      ${m ? `<div class="ml-detail">${x01Table(m)}<h2 class="label">Aufnahmen</h2>${legsDetail(m)}</div>` : ''}
    </div>`;
  }).join('')}</div>`;
}
