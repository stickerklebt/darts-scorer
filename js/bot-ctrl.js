/* Bot-Steuerung: Zeitplanung für Bot-Würfe (Dart für Dart) und Bot-Sprüche (max. 3 pro Spiel und Bot). */
import { S, ui } from './store.js';
import * as X from './x01.js';
import * as G from './party.js';
import { isBot, bot, planLines } from '../shared/bots.js';
import { dartEngine } from './engines.js';
import { x01BotDart, partyBotDart, partyValue, partyTurnDone, throwBull, throwAt, sigmaFor } from './botsim.js';
import { bullNext } from './bulloff.js';

export const botsInMatch = (m) => m.playerIds.filter(isBot);
export const sideOfId = (m, id) => m.sides.findIndex((side) => side.includes(id));
export const goodTurn = (m, t) => !t.bust && ((m.game === 'x01' ? t.score : t.v) >= 100 || (t.out && t.score >= 60));

export function createBotController({ inBulloff, bullPlace, handle, render, curThrowerOf }) {
  let botTimer = null;

  function clearBot() {
    clearTimeout(botTimer);
    botTimer = null;
  }

  function line(m, id, kind, slot) {
    const b = bot(id);
    ui.lines ??= {};
    const k = `${m.id}:${id}`, used = (ui.lines[k] ??= { slots: [], said: [] });
    if (used.slots.includes(slot) || used.slots.length >= 3) return null;
    const pool = (b.lines[kind] || []).filter((x) => !used.said.includes(x));
    if (!pool.length) return null;
    const text = pool[Math.floor(Math.random() * pool.length)];
    used.slots.push(slot); used.said.push(text);
    return text;
  }

  function say1(id, text) {
    if (S.prefs.botTalk !== true) return;
    ui.speech ??= {};
    ui.speech[id] = { text, until: Date.now() + 3800 };
    setTimeout(() => { if (S.screen === 'game') render(); }, 3900);
  }

  function speak(m, id, kind, chance = 1, slot = kind === 'start' ? 'start' : 'mid') {
    if (S.prefs.botTalk !== true) return;
    if (Math.random() > chance) return;
    const text = line(m, id, kind, slot);
    if (!text) return;
    ui.speech ??= {};
    ui.speech[id] = { text, until: Date.now() + 3800 };
    setTimeout(() => { if (S.screen === 'game') render(); }, 3900);
  }

  function greet(m) {
    botsInMatch(m).forEach((id, i) => setTimeout(() => {
      if (S.current !== m) return;
      const b = bot(id);
      if (!b.random) speak(m, id, 'start');
      else if (b.startLine) say1(id, b.startLine);
      render();
    }, 400 + i * 700));
  }

  function planBots(m) {
    ui.botPlans ??= {};
    ui.botPlans[m.id] = Object.fromEntries(botsInMatch(m).filter((id) => bot(id).random).map((id) => [id, { ...planLines(bot(id)), said: [] }]));
  }

  function randomLine(m, id) {
    const plan = ui.botPlans?.[m.id]?.[id];
    if (!plan) return;
    const n = m.game === 'x01' ? m.legs.reduce((a, l) => a + l.turns.filter((t) => t.pid === id).length, 0) : m.turns.filter((t) => t.pid === id).length;
    const k = plan.turns.indexOf(n);
    if (k < 0 || plan.said.includes(n)) return;
    plan.said.push(n);
    say1(id, plan.lines[k]);
  }

  function botStep() {
    const m = S.current;
    if (!m || m.done || S.screen !== 'game') return;
    if (inBulloff()) {
      const s = bullNext(m.bull);
      if (s === null || !isBot(m.sides[s][0])) return;
      ui.boPending = { ...throwBull(bot(m.sides[s][0]).sigma), fly: true };
      botTimer = setTimeout(() => { botTimer = null; if (ui.boPending && inBulloff()) bullPlace(ui.boPending.x, ui.boPending.y); }, 1100);
      render();
      return;
    }
    const pid = curThrowerOf(m);
    if (!isBot(pid)) return;
    const b = bot(pid);
    ui.botMarks ??= {};
    const E = dartEngine(m);
    if (E) {
      const s = E.curSide(m);
      if (!m.pending.length) ui.botMarks[s] = [];
      const aim = E.aim(m), d = throwAt(aim, sigmaFor(aim, b.sigma, b.dsigma));
      ui.botMarks[s] = [...(ui.botMarks[s] || []), { x: d.x, y: d.y, at: Date.now() }];
      handle(E.throwDart(m, d.n, d.m));
      return;
    }
    if (m.game === 'x01') {
      const s = X.curSide(m);
      if (!m.pending.length) ui.botMarks[s] = [];
      const d = x01BotDart(m, b.sigma, Math.random, b.dsigma);
      ui.botMarks[s] = [...(ui.botMarks[s] || []), { x: d.x, y: d.y, at: Date.now() }];
      handle(X.throwDart(m, d.n, d.m, { any: true }));
    } else {
      const s = G.curSide(m);
      if (!ui.botTurn || ui.botTurn.s !== s || ui.botTurn.mid !== m.id || ui.botTurn.n !== m.turns.length) {
        ui.botTurn = { s, mid: m.id, n: m.turns.length, darts: [] };
        ui.botMarks[s] = [];
      }
      const d = partyBotDart(m, s, ui.botTurn.darts, b.sigma, Math.random, b.dsigma);
      ui.botTurn.darts.push(d);
      ui.botMarks[s] = [...ui.botMarks[s], { x: d.x, y: d.y, at: Date.now() }];
      if (partyTurnDone(m, s, ui.botTurn.darts)) {
        const darts = ui.botTurn.darts;
        ui.botTurn = null;
        handle(G.submit(m, partyValue(m, s, darts), darts.map((x) => ({ n: x.n, m: x.m, before: null, target: null }))));
      } else render();
    }
  }

  function scheduleBot() {
    const m = S.current;
    let who = null;
    if (S.screen === 'game' && m && !m.done && !ui.modal && !ui.vs && !ui.dblSpot) {
      if (inBulloff()) {
        const s = bullNext(m.bull);
        if (!ui.boResult && s !== null && isBot(m.sides[s][0]) && !ui.boPending) who = 'bull';
      } else if (isBot(curThrowerOf(m))) who = 'turn';
    }
    if (!who) { if (!ui.boPending || !inBulloff()) clearBot(); return; }
    if (botTimer) return;
    const fresh = m.game === 'x01' || dartEngine(m) ? !m.pending.length : !(ui.botTurn?.darts?.length);
    botTimer = setTimeout(() => { botTimer = null; botStep(); }, who === 'bull' ? 900 : fresh ? 850 : 620);
  }

  return { scheduleBot, clearBot, line, speak, greet, planBots, randomLine };
}
