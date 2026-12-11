/* Ergebnis-/Sieger-Screen */
import { S, ui, nameOf, sideName, isTeam } from '../store.js';
import { auth } from '../sync.js';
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
      <i class="vh-ring" aria-hidden="true"></i>
      <h1 class="vh-word" data-t="${esc(headline)}">${headline}</h1>
      ${whoLine ? `<p class="vh-who">${whoLine}</p>` : ''}
      <div class="vh-score num">${sub}</div>
    </section>
    ${ui.endLines?.length ? `<div class="endlines">${ui.endLines.map((l) => `<div class="endline"><div class="speech in"><b>${esc(nameOf(l.id))}</b>${esc(l.text)}</div></div>`).join('')}</div>` : ''}
    ${m.game === 'x01' ? x01Table(m) : partyRanks(m)}
    ${auth.user?.demo ? `<section class="demo-cta-card">
      <span class="demo-cta-kicker">Demo-Modus</span>
      <h2>Spiele &amp; Statistiken dauerhaft speichern</h2>
      <p>In der Demo wird nichts gespeichert – erstelle jetzt in Sekunden dein kostenloses Konto.</p>
      <button type="button" class="btn red big" data-act="demoSignup">Kostenloses Konto anlegen</button>
    </section>` : ''}
    <div class="result-btns">
      ${m.tourney ? '<button class="btn red big" data-act="tourneyRun">Zurück zum Turnier</button>' : '<button class="btn red big" data-act="rematch">Revanche</button>'}
      <button class="btn line big" data-act="home">Zur Übersicht</button>
      <button class="btn textonly" data-act="undo">Letzte Eingabe zurücknehmen</button>
    </div>
  </main>`;
}
