/* Match-Details (Spielhistorie und Statistik › Match): nach UX-Forschung aufgebaut –
   1. Zusammenfassung zuerst (umgekehrte Pyramide): Ausgang, Gegner, Spielstand groß.
   2. Wenige Schlüsselwerte im direkten Vergleich: Wert links · Begriff in der Mitte · Wert rechts, darunter ein Balken
      (Position/Länge auf gemeinsamer Skala liest man am genauesten – Cleveland & McGill), der Bessere hell hervorgehoben.
   3. Verlauf als Zeitleiste Leg für Leg; Einzelheiten (jede Aufnahme) erst nach Antippen (Progressive Disclosure).
   Auf dem Handy höchstens zwei Wertspalten, keine breiten Tabellen. Reine Darstellung, Daten aus x01.js / party.js / stats.js. */
import { S, ui, nameOf, sideName } from '../store.js';
import * as X from '../x01.js';
import * as G from '../party.js';
import * as C from '../cricket.js';
import { dartEngine } from '../engines.js';
import { legDetail } from '../../shared/stats.js';
import { GAMES } from '../games.js';
import { unitOf } from '../history.js';
import { esc, fmt } from './common.js';

const when = (m) => m.endedAt ?? m.startedAt ?? 0;
const dateLong = (t) => new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
const clock = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const pct = (r) => (r === null || r === undefined ? '–' : `${String(Math.round(r * 1000) / 10).replace('.', ',')} %`);

/** Ausgang aus Sicht von pid */
function outcome(m, pid) {
  const s = m.sides.findIndex((side) => side.includes(pid)), w = m.winners || [];
  if (m.sides.length === 1) return { k: 't', txt: 'Training', s };
  if (s < 0) return { k: 'n', txt: `${w.map((i) => sideName(m.sides[i])).join(' · ')} gewinnt`, s };
  if (!w.includes(s)) return { k: 'l', txt: 'Niederlage', s };
  return w.length > 1 ? { k: 'd', txt: 'Unentschieden', s } : { k: 'w', txt: 'Sieg', s };
}
const modeLine = (m) => {
  const tPrefix = m.tourney ? `${typeof m.tourney === 'object' && m.tourney.name ? m.tourney.name : 'Turnier'} · ` : '';
  if (m.game !== 'x01') return tPrefix + (GAMES[m.game]?.title || m.game);
  const o = m.opts;
  return `${tPrefix}${o.start} · ${X.dblIn(m) ? 'Double In · ' : ''}${o.out === 'double' ? 'Double Out' : 'Single Out'} · First to ${o.target} ${o.mode === 'sets' ? (o.target === 1 ? 'Set' : 'Sets') : (o.target === 1 ? 'Leg' : 'Legs')}`;
};

/** Kopf: Ausgang als Pille, Spielart und Zeit klein, darunter der Spielstand groß */
function head(m, pid, big, unitTxt) {
  const o = outcome(m, pid), me = o.s;
  const order = me > 0 ? [me, ...m.sides.map((_, i) => i).filter((i) => i !== me)] : m.sides.map((_, i) => i);
  // Ergebnis-Karte wie die übrigen Kästen der App: oben klein der Ausgang (farbiger Punkt) und der Modus, darunter der Stand groß
  const score = m.sides.length === 2
    ? `<div class="md-score">${order.map((s, k) => `${k ? '<i class="md-colon">:</i>' : ''}<div class="md-side ${m.winners?.includes(s) ? 'won' : 'lost'} ${k ? 'r' : 'l'}"><b>${big(s)}</b><span>${esc(sideName(m.sides[s]))}</span></div>`).join('')}</div>`
    : '';
  return `<section class="md-card o-${o.k}"><div class="md-top"><span class="md-res ${o.k}"><i class="truecol"></i>${esc(o.txt)}</span><span class="md-mode">${esc(modeLine(m))}${unitTxt && unitTxt !== 'Legs' ? ` · ${esc(unitTxt)}` : ''}</span></div>${score}</section>`;
}

/** Direkter Vergleich zweier Seiten: [Begriff, Wert(s), Anzeige(v, s), 'max' | 'min' | null, Zusatz(s)?] */
function duel(m, order, rows) {
  return `<div class="md-duel">${rows.filter(([, get]) => [get(order[0]), get(order[1])].some((v) => v !== null && v !== undefined)).map(([label, get, show, dir, sub]) => {
    const a = get(order[0]), b = get(order[1]);
    const ok = (v) => v !== null && v !== undefined && Number.isFinite(v);
    let best = -1;
    if (dir === 'max' && (ok(a) || ok(b)) && (a ?? 0) !== (b ?? 0)) best = (a ?? 0) > (b ?? 0) ? 0 : 1; // fehlt ein Wert, gewinnt der vorhandene
    else if (dir === 'min' && (ok(a) || ok(b)) && a !== b) best = !ok(b) || (ok(a) && a < b) ? 0 : 1;
    // Balken: Anteil am Paar (bei „weniger ist besser“ umgekehrt), damit man den Abstand auf einen Blick sieht
    const share = (v, w) => { if (!ok(v) || !ok(w) || v + w <= 0) return 0; return dir === 'min' ? w / (v + w) : v / (v + w); };
    const fa = share(a, b), fb = share(b, a);
    const cell = (v, s, k, f) => `<div class="md-v ${best === k ? 'best' : ''} ${k ? 'r' : 'l'}"><b>${show(v, s)}</b>${sub ? `<small>${sub(s)}</small>` : ''}<i class="md-bar"><i style="width:${Math.round(f * 100)}%"></i></i></div>`;
    return `<div class="md-row">${cell(a, order[0], 0, fa)}<span class="md-l">${label}</span>${cell(b, order[1], 1, fb)}</div>`;
  }).join('')}</div>`;
}

/** Einzelner Spieler (Training) oder viele Seiten: Kennzahlen als ruhige Kacheln */
const tiles = (items) => `<div class="md-tiles">${items.map(([k, v, sub]) => `<div class="md-tile"><small>${k}</small><b>${v}</b>${sub ? `<em>${sub}</em>` : ''}</div>`).join('')}</div>`;

/* ---------------- X01 ---------------- */
function legRows(m, pid) {
  const won = m.sides.map(() => 0), sets = X.isSets(m);
  const open = ui.mdLeg;
  return m.legs.map((l, i) => {
    if (l.winner === undefined || l.winner === null) return '';
    won[l.winner]++;
    const wt = l.turns.filter((t) => t.s === l.winner), darts = wt.reduce((a, t) => a + t.darts, 0), out = wt.find((t) => t.out);
    const score = m.sides.length === 2 ? `${won[0]}:${won[1]}` : '';
    const me = m.sides.findIndex((side) => side.includes(pid)), mine = l.winner === me;
    const isOpen = open === i;
    let detail = '';
    if (isOpen) {
      const d = legDetail(m, i, pid);
      detail = `<div class="md-legd">${d.sides.map((sd) => `<div class="md-visits"><span class="md-vn">${esc(sideName(m.sides[sd.s]))}<small>Ø ${fmt(sd.avg, 1)}</small></span>
        <span class="md-chips">${sd.turns.map((t) => `<i class="${t.out ? 'co' : ''} ${t.bust ? 'bust' : ''}" title="Rest ${t.startRem}">${t.bust ? 'Bust' : t.score}</i>`).join('')}</span></div>`).join('')}</div>`;
    }
    return `<button class="md-leg ${mine ? 'mine' : 'theirs'} ${isOpen ? 'open' : ''}" data-act="mdLeg" data-v="${i}">
      <span class="md-ln">${sets ? `S${l.set} · ` : ''}Leg ${m.legs.filter((x, k) => k <= i && x.set === l.set).length}</span>
      <span class="md-lw"><i class="md-dot"></i>${esc(sideName(m.sides[l.winner]))}</span>
      <span class="md-lx">${out ? `Finish ${out.score}` : ''}<small>${darts} Darts</small></span>
      ${score && !sets ? `<span class="md-ls">${score}</span>` : '<span class="md-ls"></span>'}
    </button>${detail}`;
  }).join('');
}

function x01View(m, pid) {
  const n = m.sides.length, st = m.sides.map((_, s) => X.matchStats(m, { s })), sets = X.isSets(m);
  const me = Math.max(0, m.sides.findIndex((side) => side.includes(pid)));
  const big = (s) => (sets ? X.setsWon(m, s) : X.legsWon(m, s));
  const unitTxt = sets ? 'Sets' : 'Legs';
  const dbl = m.opts.out === 'double';
  let body = '';
  if (n === 2) {
    const order = [me, 1 - me];
    body = `<h4 class="md-h">Vergleich</h4>${duel(m, order, [
      ['Average', (s) => st[s].avg, (v) => fmt(v, 1), 'max'],
      ['First 9', (s) => st[s].f9, (v) => fmt(v, 1), 'max'],
      ...(dbl ? [['Doppelquote', (s) => st[s].dRate, (v) => pct(v), 'max', (s) => `${st[s].dHit}/${st[s].dAtt}`]] : []),
      ['Höchstes Finish', (s) => st[s].hco || null, (v) => v || '–', 'max'],
      ['Höchste Aufnahme', (s) => st[s].high, (v) => v || '–', 'max'],
      ['100+', (s) => st[s].t100 + st[s].t140 + st[s].t180, String, 'max'],
      ...(st.some((x) => x.t180) ? [['180er', (s) => st[s].t180, String, 'max']] : []),
      ['Bestes Leg', (s) => st[s].best, (v) => (v ? `${v} Darts` : '–'), 'min'],
    ])}`;
  } else if (n === 1) {
    const s0 = st[0];
    body = `<h4 class="md-h">Deine Werte</h4>${tiles([
      ['Average', fmt(s0.avg, 1)], ['First 9', fmt(s0.f9, 1)],
      ...(dbl ? [['Doppelquote', pct(s0.dRate), `${s0.dHit}/${s0.dAtt}`]] : []),
      ['Höchstes Finish', s0.hco || '–'], ['Bestes Leg', s0.best ? `${s0.best} Darts` : '–'], ['Darts', s0.darts],
    ])}`;
  } else {
    // drei und mehr Seiten: je Seite eine Zeile, nur das Wichtigste
    body = `<h4 class="md-h">Ergebnis</h4><div class="md-list">${m.sides.map((side, s) => ({ s, v: big(s) })).sort((a, b) => b.v - a.v).map(({ s, v }, k) => `<div class="md-li ${m.winners?.includes(s) ? 'won' : ''}">
      <span class="md-pos">${k + 1}</span><span class="md-nm">${esc(sideName(m.sides[s]))}<small>Ø ${fmt(st[s].avg, 1)}${dbl ? ` · Doppel ${pct(st[s].dRate)}` : ''}${st[s].hco ? ` · Finish ${st[s].hco}` : ''}</small></span><b>${v}</b></div>`).join('')}</div>`;
  }
  const legs = legRows(m, pid);
  const verlauf = legs ? `<h4 class="md-h">Legs</h4><div class="md-legs">${legs}</div>` : '';
  // Teams: pro Spieler (aufklappbar, damit die Übersicht ruhig bleibt)
  const team = m.sides.some((x) => x.length > 1) ? `<h4 class="md-h">Pro Spieler</h4><div class="md-list">${m.playerIds.map((p) => { const ps = X.matchStats(m, { pid: p }); return `<div class="md-li"><span class="md-nm">${esc(nameOf(p))}<small>${ps.darts} Darts · höchste ${ps.high}</small></span><b>${fmt(ps.avg, 1)}</b></div>`; }).join('')}</div>` : '';
  return head(m, pid, big, n === 2 ? unitTxt : '') + body + verlauf + team;
}

/* ---------------- Partyspiele ---------------- */
function partyValue(m, s) {
  if (C.isCk(m)) { const ck = C.state(m, false); return m.opts.mode === 'close' ? C.targetsOf(m).filter((t) => ck.marks[s][t] >= 3).length : ck.pts[s]; }
  if (dartEngine(m)) return dartEngine(m).score(m, s);
  return G.score(m, s);
}
function partyView(m, pid) {
  const n = m.sides.length, unit = unitOf(m).trim();
  const val = (s) => partyValue(m, s);
  const me = Math.max(0, m.sides.findIndex((side) => side.includes(pid)));
  let body = '';
  if (n === 2 && C.isCk(m)) {
    // Cricket-Familie: Punkte, Treffer und Treffer pro Runde (MPR) im direkten Vergleich
    const ck = C.state(m, false), rounds = (s) => Math.max(1, m.turns.filter((t) => t.s === s).length);
    body = `<h4 class="md-h">Vergleich</h4>${duel(m, [me, 1 - me], [
      ...(m.opts.mode !== 'close' ? [['Punkte', (s) => ck.pts[s], String, C.cut(m) ? 'min' : 'max']] : []),
      ['Treffer', (s) => ck.hits[s], String, 'max'],
      ['Treffer pro Runde', (s) => ck.hits[s] / rounds(s), (v) => fmt(v, 2), 'max'],
      ['Felder zu', (s) => C.targetsOf(m).filter((t) => ck.marks[s][t] >= 3).length, (v) => `${v}/${C.targetsOf(m).length}`, 'max'],
    ])}`;
  } else if (n > 1) {
    const low = G.lowWins(m);
    const order = m.sides.map((side, s) => ({ s, v: val(s), w: !!m.winners?.includes(s) })).sort((a, b) => (b.w - a.w) || (low ? a.v - b.v : b.v - a.v));
    body = `<h4 class="md-h">Platzierung</h4><div class="md-list">${order.map(({ s, v, w }, k) => `<div class="md-li ${w ? 'won' : ''}"><span class="md-pos">${k + 1}</span><span class="md-nm">${esc(sideName(m.sides[s]))}</span><b>${v}${unit ? `<small>${esc(unit)}</small>` : ''}</b></div>`).join('')}</div>`;
  } else {
    body = `<h4 class="md-h">Ergebnis</h4>${tiles([[unit || 'Punkte', val(0)], ['Aufnahmen', m.turns.length]])}`;
  }
  // Verlauf: Runde für Runde (nur Spiele mit einem Wert je Aufnahme), erst nach Antippen
  let verlauf = '';
  const hasV = m.turns?.length && m.turns.every((t) => Number.isFinite(t.v)) && !C.isCk(m);
  if (hasV && n <= 4) {
    const per = m.sides.map((_, s) => m.turns.filter((t) => t.s === s).map((t) => t.v)), R = Math.max(...per.map((x) => x.length));
    verlauf = ui.mdRounds
      ? `<h4 class="md-h">Runden</h4><div class="md-rtab" style="--cols:${n}"><span class="md-rh">#</span>${m.sides.map((side) => `<span class="md-rh">${esc(sideName(side))}</span>`).join('')}
        ${Array.from({ length: R }, (_, r) => `<span class="md-rn">${r + 1}</span>${per.map((x) => `<span>${x[r] ?? ''}</span>`).join('')}`).join('')}</div>
        <button class="md-more" data-act="mdRounds">Verlauf ausblenden</button>`
      : `<button class="md-more" data-act="mdRounds">Verlauf Runde für Runde</button>`;
  }
  const big = (s) => `${val(s)}`;
  return head(m, pid, big, n === 2 ? unit : '') + body + verlauf;
}

/** Inhalt der Match-Details (ohne Knöpfe) */
export function matchView(m, pid = S.mainId) {
  if (m.game === 'x01') return x01View(m, pid);
  if (m.game === 'bruch') {
    return head(m, pid, () => '', '') + `<h4 class="md-h">Herausforderungen</h4><ul class="br-hist">${(m.bruch?.items || []).map((x) => `<li class="${x.done ? 'ok' : ''}">${x.done ? '✓' : '✕'} ${esc(x.text)}</li>`).join('')}</ul>`;
  }
  return partyView(m, pid);
}
