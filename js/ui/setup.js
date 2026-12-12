/* Setup: ein Screen mit allem, was man vor dem Spiel braucht. Sichtbar: Spieler & Bots · Spiel (First to X bzw. Runden)
   · Start. Seltenes unter „Mehr Optionen“: Anwurf (Ausbullen), Teams, Startpunkte, Check-Out, Legs/Sets, Mischen, Regeln. */
import { S, ui, nameOf } from '../store.js';
import * as X from '../x01.js';
import * as G from '../party.js';
import * as F from '../football.js';
import { GAMES, MAX_PLAYERS } from '../games.js';
import { BOTS, isBot, bot as getBot } from '../../shared/bots.js';
import { esc, pcVars, seg, optRow } from './common.js';
import { badge, divider, icon, fuse, metalBadge } from './svg.js';
import { camReady } from '../cam-lazy.js';
import { wheelHTML } from './wheel.js';
import { metal501 } from './metal501.js';

const TEAM_LETTERS = 'ABCDEF';

/** Punkt 3 + 4: Startpunkte bzw. Runden/Ziele und First to X */
function mainOptions(id) {
  const o = S.opts[id];
  if (id === 'x01') {
    // 501 nur über die große Karte; die X01-Kachel wählt einen anderen Startwert
    if (ui.x01Var !== 'other' && o.start !== 501) o.start = 501; // große Karte: immer 501, nicht umstellbar
    if (ui.x01Var !== 'other' && o.in === 'double') o.in = 'single';
    if (ui.x01Var !== 'other' && o.out !== 'double') o.out = 'double'; // 501 immer Double Out – Single Out nur im X01-Modus (Partyspiele)
    if (o.mode === 'sets' && o.target > 7) o.target = 7; // höchstens First to 7 Sets // Double In nur im X01-Modus (101 … 1001), nie bei der 501-Karte
    const start = ui.x01Var === 'other' ? optRow('Startpunkte', seg('opt', 'start', [[101, '101'], [301, '301'], [701, '701'], [1001, '1001']], o.start)) : '';
    // Drehrad: Legs 1–20, Sets 1–10
    return start + optRow(`<span class="ls-pick">${[['legs', 'Legs'], ['sets', 'Sets']].map(([v, l]) => `<button data-act="opt" data-k="mode" data-v="${v}" class="${o.mode === v || (v === 'legs' && o.mode !== 'sets') ? 'on' : ''}">${l}</button>`).join('')}</span>`, wheelHTML('target', 1, o.mode === 'sets' ? 7 : 20, o.target, o.mode === 'sets' ? 'Sets' : 'Legs'));
  }
  if (id === 'highscore') return optRow('Runden', seg('opt', 'rounds', [[5, '5'], [10, '10'], [15, '15'], [20, '20']], o.rounds));
  if (id === 'shanghai') return optRow('Ziele', seg('opt', 'rounds', [[7, '1–7'], [10, '1–10'], [20, '1–20']], o.rounds));
  if (id === 'atc') return optRow('Ende', seg('opt', 'bull', [[1, 'Mit Bull'], [0, 'Bis 20']], o.bull));
  if (id === 'golf') return optRow('Löcher', seg('opt', 'rounds', [[9, '9'], [18, '18']], o.rounds || 9));
  if (id === 'c121') return optRow('Versuche', seg('opt', 'rounds', [[5, '5'], [10, '10'], [15, '15']], o.rounds || 10));
  if (['bobs27', 'baseball', 'gotcha', 'ninelives'].includes(id)) return '';
  if (id === 'scram') return optRow('Runden je Hälfte', seg('opt', 'rounds', [[5, '5'], [10, '10'], [15, '15']], o.rounds || 10)) + '<p class="foot">Scram spielt man mit genau zwei Seiten.</p>';
  if (id === 'tictactoe') return '<p class="foot">Tic Tac Toe spielt man mit genau zwei Seiten.</p>';
  if (id === 'killer') return '';
  const two = (t) => `<p class="foot">${t} spielt man mit genau zwei Seiten.</p>`;
  if (id === 'bermuda') return optRow('Ziele', `<div class="optfix">${G.BERMUDA.map(G.halfLabel).join(' · ')}</div>`);
  if (id === 'hare') return optRow('Vorsprung des Hasen', seg('opt', 'lead', [[1, '1 Feld'], [2, '2 Felder'], [3, '3 Felder']], o.lead || 2)) + '<p class="foot">Genau zwei Seiten – wer anfängt, ist der Hase.</p>';
  if (id === 'ecricket') return optRow('Wickets je Innings', seg('opt', 'wickets', [[3, '3'], [5, '5'], [10, '10']], o.wickets || 5)) + two('Englisches Cricket');
  if (id === 'fives') return optRow('Ziel (Punkte)', seg('opt', 'target', [[31, '31'], [51, '51'], [101, '101']], o.target || 51));
  if (id === 'ko') return '<p class="foot">Ab zwei Seiten – richtig spannend ab drei.</p>';
  if (id === 'beat') return optRow('Leben', seg('opt', 'lives', [[3, '3'], [5, '5']], o.lives || 3)) + '<p class="foot">Ab zwei Seiten.</p>';
  if (id === 'dragon') return optRow('Runden (max.)', seg('opt', 'rounds', [[10, '10'], [20, '20'], [0, 'Ohne']], o.rounds ?? 20));
  if (id === 'century') return optRow('Durchgänge', seg('opt', 'rounds', [[1, '1'], [3, '3'], [5, '5']], o.rounds || 3));
  if (id === 'horse') return optRow('Ziel (Schritte)', seg('opt', 'target', [[10, '10'], [15, '15'], [20, '20']], o.target || 15));
  if (id === 'shutbox') return optRow('Runden', seg('opt', 'rounds', [[4, '4'], [6, '6'], [8, '8']], o.rounds || 6));
  if (id === 'cutthroat') return optRow('Runden (max.)', wheelHTML('rounds', 5, 40, o.rounds || 20)) + '<p class="foot">Ab zwei Seiten.</p>';
  if (id === 'cricket' || id === 'mickey' || id === 'tactics') return optRow('Variante', seg('opt', 'mode', [['points', 'Mit Punkten'], ['close', 'Nur Schließen']], o.mode))
    + optRow('Runden (max.)', wheelHTML('rounds', 5, 40, o.rounds || 20));
  if (id === 'football') return optRow('Tore bis zum Sieg', seg('opt', 'target', [[3, '3'], [5, '5'], [7, '7']], o.target))
    + optRow('Tore (Seite 1 · Seite 2)', seg('opt', 'goal', [16, 20, 6, 19].map((g) => [g, `D${g} · D${F.opposite(g)}`]), o.goal))
    + '<p class="foot">Fußball spielt man immer einer gegen einen – genau zwei Spieler in der Liste.</p>';
  return optRow('Ziele', `<div class="optfix">${G.HALF.map(G.halfLabel).join(' · ')}</div>`);
}

/** Klappfenster „Mehr Optionen“ */
function moreOptions(id) {
  const o = S.opts[id], g = GAMES[id], L = S.lineup;
  const x01 = id === 'x01' ? (ui.x01Var === 'other' ? optRow('Check-In', seg('opt', 'in', [['single', 'Single In'], ['double', 'Double In']], o.in === 'double' ? 'double' : 'single')) : '')
      + (ui.x01Var === 'other' ? optRow('Check-Out', seg('opt', 'out', [['double', 'Double Out'], ['single', 'Single Out']], o.out)) : '') : '';
  // Legs/Sets steht beim Aufklappen immer an zweiter Stelle
  // Teams erst ab 2 Spielern (im Team spielen sie zusammen eine Punktzahl herunter) – vorher ausgegraut
  if (L.length < 2 && S.teamMode) S.teamMode = false;
  // Anwurf: Standard „wer oben steht, fängt an“; Ausbullen nur hier unter „Mehr Optionen“ (ab zwei Seiten, nicht online)
  const sides = S.teamMode ? new Set(L.map((e) => e.team)).size : L.length, online = L.some((e) => e.friend?.mode === 'remote');
  const anwurf = sides >= 2 && !online ? optRow('Anwurf', seg('anwurf', 'v', [['list', 'Wer oben steht'], ['bull', 'Ausbullen']], S.anwurf)) : ''; // ohne Erklärung darunter
  const team = optRow('Spielweise', `<div class="${L.length <= 2 ? 'seg-off' : ''}">${seg('teamMode', 'v', [[0, 'Jeder für sich'], [1, 'Teams']], S.teamMode ? 1 : 0)}</div>`)
    + (L.length < 2 ? '<p class="foot">Teams gibt es ab 2 Spielern – im Team spielt ihr zusammen von 501 herunter.</p>' : '');
  return `<div class="more ${ui.moreOpen ? 'open' : ''}">
    <button class="more-h" data-act="more"><span>Mehr Optionen</span>${icon('chevR', 2.4, 18)}</button>
    ${ui.moreOpen ? `<div class="more-b">
      <div class="opts">${anwurf || ''}${team}${x01}</div>
      ${S.teamMode ? '<p class="foot">Tippe bei den Spielern auf „Team“, um sie zuzuordnen. Im Team wird reihum geworfen, in der Reihenfolge der Liste.</p>' : ''}
      ${id === 'x01' && o.mode === 'sets' ? `<p class="foot">Ein Set gewinnt, wer zuerst ${X.LEGS_PER_SET} Legs holt.</p>` : ''}
      ${id === 'x01' && ui.x01Var !== 'other' ? `<button class="x01-link big" data-act="partyBrowse" data-hi="x01"><span class="xl-t"><b>X01 · Double In · Single Out</b></span>${icon('chevR', 2.4, 22)}</button>` : ''}
    </div>` : ''}
  </div>`;
}

/** „Mit Kamera-Erkennung spielen“: nur wenn ein Kamera-Gerät verbunden ist (bzw. Ein-Geräte-Modus) und der Modus einzelne Darts zählt */
function camRow(id) {
  const c = camReady();
  if (!c.connected || !['x01', 'cricket'].includes(id)) return '';
  if (!c.calibrated) return '<div class="cam-opt off"><span>Kamera verbunden – bitte am Kamera-Gerät kalibrieren</span></div>';
  return `<button class="cam-opt" data-act="pref" data-k="camPlay"><span><b>Mit Kamera-Erkennung spielen</b><small>Würfe kommen von der Kamera, du kannst sie korrigieren</small></span><span class="tog ${S.prefs.camPlay !== false ? 'on' : ''}"></span></button>`;
}

export function setupView() {
  // Spielweise: bei höchstens 2 Spielern immer „Jeder für sich“ (ausgegraut); kommt der 3. Spieler dazu, sind automatisch Teams gewählt (abwechselnd A/B)
  // Teams: zwei Spalten A (links) / B (rechts); beim 3. Spieler automatisch Teams – die ersten zwei links, der dritte rechts.
  // Neue Spieler landen in der Spalte, unter der man „Hinzufügen“ getippt hat (ui.addTeam), sonst im kleineren Team.
  const nL = S.lineup.length, prevN = ui.lastLineupN ?? nL;
  if (nL <= 2 && S.teamMode) S.teamMode = false;
  if (nL >= 3 && prevN < 3) { S.teamMode = true; S.lineup.forEach((e, i) => { e.team = i < 2 ? 'A' : 'B'; }); }
  else if (S.teamMode && nL > prevN) {
    const cnt = (t) => S.lineup.slice(0, -1).filter((e) => e.team === t).length;
    S.lineup[nL - 1].team = ui.addTeam || (cnt('A') <= cnt('B') ? 'A' : 'B');
  }
  if (nL !== prevN) ui.addTeam = null;
  if (S.teamMode) S.lineup.forEach((e) => { if (e.team !== 'A' && e.team !== 'B') e.team = 'B'; }); // nur noch zwei Teams
  ui.lastLineupN = nL;
  const id = S.game, g = GAMES[id], L = S.lineup, full = L.length >= MAX_PLAYERS;
  const rows = L.map((e, i) => {
    const ci = S.teamMode ? TEAM_LETTERS.indexOf(e.team) : i;
    const bot = isBot(e.id), bObj = bot ? getBot(e.id) : null;
    const open = ui.prowSel === i; // Hoch/Entfernen erst nach Antippen des Spielers
    return `<div class="prow ${bot ? 'isbot' : ''} ${open ? 'open' : ''}" style="${pcVars(ci)}" data-act="prowSel" data-v="${i}">
      <span class="pc pglow c${ci % 3}">${i + 1}</span>
      <span class="pname">${esc(bObj?.shortName || nameOf(e.id))}</span>
      ${bObj?.lv ? `<button class="db-row-lv" data-act="editBot" data-v="${i}" title="Schwierigkeitsgrad ändern">Lv. ${bObj.lv}</button>` : ''}
      ${open ? `<button class="sq sm pfade" data-act="pup" data-v="${i}" ${i ? '' : 'disabled'} aria-label="Nach oben">${icon('up', 2.4, 18)}</button>
      <button class="sq sm del pfade" data-act="pdel" data-v="${i}" aria-label="Entfernen">${icon('minus', 2.8, 18)}</button>` : ''}
      ${S.teamMode ? `<button class="teamswap" data-act="teamSwap" data-v="${i}" aria-label="${e.team === 'A' ? 'In Team B' : 'In Team A'}">${icon(e.team === 'A' ? 'chevR' : 'chevL', 2.6, 18)}</button>` : ''}
    </div>`;
  });
  const addRow = (t) => (full ? '' : `<button class="prow padd" data-act="addPlayer" ${t ? `data-team="${t}"` : ''}><span class="pc padd-ic">${icon('plus', 2.4, 18)}</span><span class="pname">Hinzufügen</span></button>`);
  const plist = S.teamMode
    ? `<div class="tcols">${['A', 'B'].map((t) => `<div class="tcol t${t}"><h3 class="tcol-h">Team ${t}</h3><div class="plist plist-merged">${L.map((e, i) => (e.team === t ? rows[i] : '')).join('')}${addRow(t)}</div></div>`).join('')}</div>`
    : `<div class="plist plist-merged">${rows.join('')}${addRow('')}</div>`;
  const remote = L.find((e) => e.friend?.mode === 'remote');
  return `<header class="bar su-bar"><button class="sq su-back" data-act="setupBack" aria-label="Zurück">${icon('chevL', 2.6)}</button><span class="bar-title"></span><span class="sq ghost"></span></header>
  <main class="page with-dock setup">
    ${id === 'x01' && ui.x01Var !== 'other'
    ? `<div class="su-title su-501">${metal501(S.opts.x01.out === 'single' ? 'Single Out' : 'Double Out', 'small')}</div>`
    : `<div class="su-title su-metal">${metalBadge(id, 54)}<h1>${id === 'x01' ? 'X01' : g.title}</h1>${id === 'x01' ? '<small>Double In · Single Out</small>' : ''}</div>`}
    ${id === 'x01' && ui.x01Var !== 'other' ? '' : `<div class="su-how ${ui.rulesOpen ? 'open' : ''}"><button class="su-how-b" data-act="rulesToggle" aria-expanded="${ui.rulesOpen ? 'true' : 'false'}"><span class="sh-bg" aria-hidden="true"></span><span class="sh-t">So geht’s</span>${icon('chevR', 2.4, 15)}</button>${ui.rulesOpen ? `<p class="su-how-t">${g.desc}</p>` : ''}</div>`}
    ${plist}
    ${remote ? `<p class="foot"><b class="solo-hint">Online gegen ${esc(remote.name)}:</b> jeder an seinem Gerät, der Anwurf wird ausgelost.</p>` : ''}
    <div class="opts">${mainOptions(id)}</div>
    ${camRow(id)}
    ${id === 'x01' && ui.x01Var !== 'other' ? '' : moreOptions(id)}
  </main>
  <div class="dock su-dock"><div><button class="start-go" data-act="start"><span class="sg-bg" aria-hidden="true"></span><span class="sg-t">${remote ? `${esc(remote.name)} einladen` : !S.teamMode && L.length === 1 ? 'Solo starten' : 'Start'}</span></button></div></div>`;
}
