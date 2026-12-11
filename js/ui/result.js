/* Ergebnis-/Sieger-Screen */
import { S, ui, nameOf, sideName, isTeam } from '../store.js';
import * as X from '../x01.js';
import * as G from '../party.js';
import { dartEngine } from '../engines.js';
import * as C from '../cricket.js';
import * as F from '../football.js';
import { GAMES } from '../games.js';
import { unitOf } from '../history.js';
import { esc, fmt, pcVars } from './common.js';
import { ribbon, trophy, cornerOrnament, laurelWreath, fuse, COLORS } from './svg.js';

/** Spielstand ganz oben in den Match-Details: je Seite Name und gewonnene Legs (bzw. Sets, darunter klein die Legs) */
export function matchScore(m) {
  if (m.game !== 'x01' || !m.sides?.length) return '';
  const sets = X.isSets(m);
  return `<div class="mscore ${m.sides.length > 2 ? 'many' : ''}">${m.sides.map((side, s) => {
    const won = !!m.winners?.includes(s);
    return `<div class="ms-side ${won ? 'won' : ''}"><b>${sets ? X.setsWon(m, s) : X.legsWon(m, s)}</b><span>${esc(sideName(side))}</span>${sets ? `<small>${X.legsWon(m, s)} Legs</small>` : ''}</div>`;
  }).join('<i class="ms-sep">:</i>')}<em>${sets ? 'Sets' : 'Legs'}</em></div>`;
}

export function x01Table(m) {
  const w = m.winners, n = m.sides.length;
  const st = m.sides.map((_, s) => X.matchStats(m, { s }));
  const rows = [
    ['Ø 3 Darts', (s) => st[s].avg, (v) => fmt(v, 2), 'max'], ['First 9 Ø', (s) => st[s].f9, (v) => fmt(v, 2), 'max'],
    ...(X.isSets(m) ? [['Sets', (s) => X.setsWon(m, s), String, 'max']] : []), ['Legs', (s) => X.legsWon(m, s), String, 'max'],
    ['Höchste Aufnahme', (s) => st[s].high, String, 'max'],
    ['60+ / 100+ / 140+', (s) => st[s].t60 + st[s].t100 * 100 + st[s].t140 * 10000, (v, s) => `${st[s].t60} / ${st[s].t100} / ${st[s].t140}`, null],
    ['180er', (s) => st[s].t180, String, 'max'], ['Höchstes Finish', (s) => st[s].hco, (v) => v || '–', 'max'],
    ...(m.opts.out === 'double' ? [['Doppelquote', (s) => st[s].dRate, (v, s) => (v === null ? '–' : `${String(Math.round(v * 1000) / 10).replace('.', ',')} %<small>${st[s].dHit}/${st[s].dAtt}</small>`), 'max']] : []),
    ['Bestes Leg', (s) => st[s].best, (v) => (v ? `${v} Darts` : '–'), 'min'],
  ];
  const body = rows.map(([l, get, show, dir]) => {
    const vals = m.sides.map((_, s) => get(s));
    let best = null;
    if (dir && n > 1) {
      const valid = vals.filter((v) => v !== null && v !== 0);
      if (valid.length) best = dir === 'max' ? Math.max(...valid) : Math.min(...valid);
    }
    return `<tr><td>${l}</td>${vals.map((v, s) => `<td class="${best !== null && v === best ? 'best' : ''}">${show(v, s)}</td>`).join('')}</tr>`;
  }).join('');
  const head = `<tr><th><div></div></th>${m.sides.map((side, s) => `<th class="${w.includes(s) ? 'win' : ''}" style="${pcVars(s)}"><div>${esc(isTeam(side) ? `Team ${side.map(nameOf).join(' · ')}` : nameOf(side[0]))}</div></th>`).join('')}</tr>`;
  let per = '';
  if (m.sides.some(isTeam)) {
    per = `<h2 class="label">Pro Spieler</h2><div class="sbtable-wrap"><table class="sbtable"><tr><th><div></div></th><th><div>Ø</div></th><th><div>Höchste</div></th><th><div>Darts</div></th></tr>
      ${m.playerIds.map((pid) => { const p = X.matchStats(m, { pid }); return `<tr><td>${esc(nameOf(pid))}</td><td>${fmt(p.avg)}</td><td>${p.high}</td><td>${p.darts}</td></tr>`; }).join('')}</table></div>`;
  }
  return `<h2 class="label">Statistik</h2><div class="sbtable-wrap"><table class="sbtable">${head}${body}</table></div>${per}`;
}

export function partyRanks(m) {
  const ck = C.isCk(m) ? C.state(m, false) : null;
  const val = (s) => (ck ? (m.opts.mode === 'close' ? C.targetsOf(m).filter((t) => ck.marks[s][t] >= 3).length : ck.pts[s]) : dartEngine(m) ? dartEngine(m).score(m, s) : G.score(m, s));
  // Sieger zuerst (bei Hase & Jäger, K.-o. usw. entscheidet nicht die Zahl allein), dann nach Wert
  const order = m.sides.map((side, s) => ({ side, s, v: val(s), w: !!m.winners?.includes(s) })).sort((a, b) => (b.w - a.w) || (G.lowWins(m) ? a.v - b.v : b.v - a.v));
  const unit = unitOf(m);
  return `<div class="ranks">${order.map((o, i) => `<div class="rk ${m.winners.includes(o.s) ? 'first' : ''}" style="${pcVars(o.s)}">
    <span class="rk-pos">${i + 1}</span><span class="rk-name">${esc(sideName(o.side))}</span><span class="rk-val">${o.v}${unit}</span></div>`).join('')}</div>`;
}

/** Kristall-Diamant-Strahlenstern hinter „GEWONNEN“ (feine Lichtstrahlen + prismatischer Kern) */
const WIN_BURST = `<svg class="vh-burst" viewBox="0 0 320 220" aria-hidden="true">
  <defs>
    <radialGradient id="vhCore" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity=".95"/>
      <stop offset="22%" stop-color="#f2f6ff" stop-opacity=".55"/>
      <stop offset="48%" stop-color="#d8e4ff" stop-opacity=".18"/>
      <stop offset="72%" stop-color="#f6d8ff" stop-opacity=".06"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="vhRay" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#fff" stop-opacity="0"/>
      <stop offset="50%" stop-color="#fff" stop-opacity=".85"/>
      <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="vhRayV" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fff" stop-opacity="0"/>
      <stop offset="50%" stop-color="#fff" stop-opacity=".85"/>
      <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <ellipse cx="160" cy="110" rx="145" ry="92" fill="url(#vhCore)"/>
  <polygon points="160,12 232,110 160,208 88,110" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1"/>
  <polygon points="160,34 214,110 160,186 106,110" fill="none" stroke="rgba(220,238,255,.18)" stroke-width=".8"/>
  <line x1="18" y1="110" x2="302" y2="110" stroke="url(#vhRay)" stroke-width="1.3"/>
  <line x1="160" y1="8" x2="160" y2="212" stroke="url(#vhRayV)" stroke-width="1.3"/>
  <line x1="62" y1="36" x2="258" y2="184" stroke="url(#vhRay)" stroke-width=".9" opacity=".65"/>
  <line x1="258" y1="36" x2="62" y2="184" stroke="url(#vhRay)" stroke-width=".9" opacity=".65"/>
</svg>`;
const STAR_SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1C12.5 9.2 14.8 11.5 23 12C14.8 12.5 12.5 14.8 12 23C11.5 14.8 9.2 12.5 1 12C9.2 11.5 11.5 9.2 12 1Z" fill="currentColor"/></svg>';

export function resultView() {
  const m = S.current, w = m.winners || [];
  const name = w.length > 1 ? 'Unentschieden' : sideName(m.sides[w[0]]);
  const mySide = m.sides.findIndex((side) => side.includes(S.mainId));
  let state = 'win', headline = 'Gewonnen';
  if (m.sides.length === 1) { state = 'solo'; headline = 'Geschafft'; }
  else if (w.length > 1) { state = 'draw'; headline = 'Unentschieden'; }
  else if (mySide >= 0) {
    const iWon = w.includes(mySide);
    state = iWon ? 'win' : 'loss';
    headline = iWon ? 'Gewonnen' : 'Verloren';
  } else {
    state = 'win'; headline = 'Sieger';
  }
  let sub;
  if (m.game === 'x01') {
    sub = m.sides.length > 1
      ? (X.isSets(m) ? m.sides.map((_, s) => X.setsWon(m, s)).join(' : ') + ' Sets' : m.sides.map((_, s) => X.legsWon(m, s)).join(' : ') + ' Legs')
      : `${X.matchStats(m, { s: 0 }).darts} Darts · Ø ${fmt(X.matchStats(m, { s: 0 }).avg)}`;
  } else sub = GAMES[m.game].title;
  const whoLine = state === 'loss' ? `<span>Sieger:</span> <b>${esc(name)}</b>` : state === 'win' && mySide < 0 ? `<b>${esc(name)}</b>` : '';
  return `<main class="page">
    <section class="vic-hero is-${state}">
      ${state === 'win' ? `<i class="vh-ring" aria-hidden="true"></i><i class="vh-prism" aria-hidden="true"></i>${WIN_BURST}<span class="vh-sp s1">${STAR_SPARK}</span><span class="vh-sp s2">${STAR_SPARK}</span><span class="vh-sp s3">${STAR_SPARK}</span>` : ''}
      <h1 class="vh-word" data-t="${esc(headline)}">${headline}</h1>
      ${whoLine ? `<p class="vh-who">${whoLine}</p>` : ''}
      <div class="vh-score num">${sub}</div>
    </section>
    ${ui.endLines?.length ? `<div class="endlines">${ui.endLines.map((l) => `<div class="endline"><div class="speech in"><b>${esc(nameOf(l.id))}</b>${esc(l.text)}</div></div>`).join('')}</div>` : ''}
    ${m.game === 'x01' ? x01Table(m) : partyRanks(m)}
    <div class="result-btns">
      ${m.tourney ? '<button class="btn red big" data-act="tourneyRun">Zurück zum Turnier</button>' : '<button class="btn red big" data-act="rematch">Revanche</button>'}
      <button class="btn line big" data-act="home">Zur Übersicht</button>
      <button class="btn textonly" data-act="undo">Letzte Eingabe zurücknehmen</button>
    </div>
  </main>`;
}
