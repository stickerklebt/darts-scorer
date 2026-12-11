/* Reiter „Freunde“: eigener Name, Suche nach eindeutigen Namen, Anfragen, Freundesliste.
   Freundesprofil: wichtigste 501-Kennzahlen (vom Server aus den Matches des Freundes berechnet). */
import { S, ui, profile } from '../store.js';
import { rv } from './reveal.js';
import { auth } from '../sync.js';
import { movingAvg } from '../../shared/stats.js';
import { camBlock } from './play.js';
import { resultText } from '../history.js';
import { GAMES } from '../games.js';
import { legalFoot } from './legal.js';
import { esc, fmt, pcVars } from './common.js';
import { html, raw, noTr } from './html.js';
import { icon, fuse, stars, sparkles, goldSmoke, numRing, COLORS } from './svg.js';
import { lineChart } from './charts.js';
import { pct, dateStr } from './stats-view.js';
import { renderDart } from './dartart.js';
import { titanDefs } from './titanart.js';
import { DEFAULT_SPEC } from '../../shared/dartspec.js';

/** Keine Profilbilder bei Freunden: statt Initialen-Kreis steht nur der Name (chip bleibt als leerer Platzhalter) */
const chip = () => '';
/** Standard-Dart für alle, die ihren Dart noch nicht fotografiert haben – derselbe Zeichenstil wie jeder eigene Dart */
export const defaultDart = () => renderDart(DEFAULT_SPEC);
/** Dart: Steckbrief (gezeichnet) · altes Foto-PNG (bis zum nächsten Scan) · sonst Standard */
export const dartArt = (spec, png, label = 'Dart') => (spec && typeof spec === 'object' ? renderDart(spec, label) : png ? `<img src="${png}" alt="${label}" loading="lazy">` : null);
const friendDart = (x) => dartArt(x?.dartSpec, x?.dart ? `api/friends/${encodeURIComponent(x.id)}/dart?v=${encodeURIComponent(x.dart)}` : null) || defaultDart();
const ago = (t) => {
  if (!t) return null;
  const d = Math.floor((Date.now() - t) / 864e5);
  return d <= 0 ? 'heute' : d === 1 ? 'gestern' : d < 30 ? `vor ${d} Tagen` : dateStr(t);
};

export const incomingCount = () => ui.friends?.data?.incoming?.length || 0;


function searchRows() {
  const fs = ui.fsearch;
  if (!fs || fs.q.length < 2) return '';
  if (fs.busy && !fs.users) return '<p class="foot">Suche …</p>';
  if (fs.error) {
    return String(html`<p class="foot">${fs.error}</p>${auth.user?.demo ? raw('<button type="button" class="btn red demo-inline-cta" data-act="demoSignup">Kostenloses Konto anlegen</button>') : ''}`);
  }
  if (!fs.users?.length) return String(html`<p class="foot">Niemand gefunden, dessen Name mit „${noTr(fs.q)}“ beginnt.</p>`);
  return String(html`<div class="slist fsearch">${fs.users.map((u) => {
    const btn = u.relation === 'friend' ? html`<button class="btn line sm-btn" data-act="friendOpen" data-v="${u.id}">Profil</button>`
      : u.relation === 'outgoing' ? raw('<span class="val">Angefragt</span>')
      : u.relation === 'incoming' ? html`<button class="btn red sm-btn" data-act="friendAccept" data-v="${u.id}">Annehmen</button>`
      : html`<button class="btn red sm-btn" data-act="friendAdd" data-v="${u.username}">${raw(icon('plus', 2.6, 16))}Anfragen</button>`;
    return html`<div class="srow">${raw(chip(u.username))}<span class="lbl">${noTr(u.username)}</span>${btn}</div>`;
  })}</div>`);
}

/** Backstage ganz unten: Spiele, die auf dem Gerät eines Freundes gespielt wurden – Haken = zählt in meiner Statistik */
function confirmBlock() {
  const list = ui.confirms || [];
  if (!list.length) return '';
  return String(html`<h2 class="label">Hast du diese Spiele gespielt? <span class="badge-n">${list.length}</span></h2>
    <p class="foot">Gespielt auf dem Gerät eines Freundes. Erst mit deinem Haken zählen sie für deine Statistik.</p>
    <div class="slist cf-list">${list.map((x) => {
      const m = x.match, me = S.mainId, s = m.sides.findIndex((sd) => sd.includes(me));
      const res = m.sides.length > 1 ? (m.winners?.includes(s) ? 'Sieg' : 'Niederlage') : 'Training';
      const what = m.game === 'x01' ? `${m.opts.start}` : (GAMES[m.game]?.title || m.game);
      return html`<div class="srow cf-row"><span class="lbl">${what} gegen ${noTr(x.sender)}<small>${dateStr(m.endedAt ?? x.at)} · ${res} · ${resultText(m)}</small></span>
        <button class="cf-btn no" data-act="confirmAns" data-v="${x.id}" data-ok="0" aria-label="Nicht gespielt">✕</button>
        <button class="cf-btn yes" data-act="confirmAns" data-v="${x.id}" data-ok="1" aria-label="Ja, gespielt">✓</button></div>`;
    })}</div>`);
}

/** VIP oben: Name im 3D-Titan-Look wie „Classic“/„Klassisch“ unter der 501, mit Stift direkt daneben */
function myBanner(name) {
  const n = String(name || '');
  const w = Math.max(180, Math.round(n.length * 38 + 44));
  const svg = `<svg class="bs-name-svg" viewBox="0 0 ${w} 64" aria-hidden="true"><defs>${titanDefs('vipTi', { k: 0.55, y0: 12, y1: 54, lx: w / 2, ly: -28, lz: 90 })}</defs><text x="${w / 2}" y="46" text-anchor="middle" fill="url(#vipTiG)" filter="url(#vipTiF)" translate="no">${esc(n)}</text></svg>`;
  return String(html`<div class="vip-head">
    <button class="bs-namebox" data-act="profileOpen" aria-label="Profil bearbeiten: ${n}">${raw(svg)}<span class="bs-pen">${raw(icon('pen', 1.8, 20))}</span></button>
  </div>`);
}
/** Schlichter Dart (Flight links, Spitze rechts) – bewusst etwas leer, bis man seinen eigenen fotografiert */
const plainDart = () => `<svg viewBox="0 0 600 70" aria-label="Dart (Platzhalter)">
  <path d="M6 10 L118 30 L118 40 L6 60 L30 35 Z" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M118 35 H250" stroke="currentColor" stroke-width="4"/>
  <rect x="250" y="27" width="170" height="16" rx="8" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M420 35 H594" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
</svg>`;


export function friendsView() {
  const me = auth.user, f = ui.friends?.data, err = ui.friends?.error;
  const friends = f?.friends || [], inc = f?.incoming || [], out = f?.outgoing || [];
  const list = !f
    ? String(html`<p class="foot">${err || 'Lade Freunde …'}</p>${err ? raw('<button class="btn dark" data-act="friendsReload">Erneut versuchen</button>') : ''}`)
    : friends.length
      ? String(html`<div class="mc-list">${friends.map((x) => html`<button class="mc-row" data-act="friendOpen" data-v="${x.id}"><span class="mc-n">${noTr(x.username)}</span><i class="mc-go" aria-hidden="true">›</i></button>`)}</div>`)
      : `<p class="mc-empty">Noch keine Freunde. Such unten nach ihrem Namen und schick eine Anfrage.</p>`;
  const reqs = String(html`${inc.length ? html`<h2 class="mc-h">Anfragen <span class="badge-n">${inc.length}</span></h2>
      <div class="slist">${inc.map((x) => html`<div class="srow">${raw(chip(x.username))}<span class="lbl">${noTr(x.username)}<small>möchte dein Freund sein</small></span>
        <button class="btn line sm-btn" data-act="friendDecline" data-v="${x.id}">Ablehnen</button><button class="btn red sm-btn" data-act="friendAccept" data-v="${x.id}">Annehmen</button></div>`)}</div>` : ''}
    ${out.length ? html`<h2 class="mc-h">Gesendete Anfragen</h2>
      <div class="slist">${out.map((x) => html`<div class="srow">${raw(chip(x.username))}<span class="lbl">${noTr(x.username)}<small>wartet auf Antwort</small></span>
        <button class="btn line sm-btn" data-act="friendCancel" data-v="${x.id}">Zurückziehen</button></div>`)}</div>` : ''}`);
  const addFriend = String(html`<label class="mc-add" for="friendSearch">
      <span class="mc-add-ic" aria-hidden="true">${raw(icon('plus', 2.4, 18))}</span>
      <input id="friendSearch" class="mc-add-in" value="${ui.fsearch?.q || ''}" placeholder="Freund hinzufügen …" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
    </label>
    ${raw(searchRows())}`);
  const invites = (ui.invites || []).length ? String(html`<h2 class="mc-h">Einladungen zum Spiel</h2><div class="slist">${ui.invites.map((v) => html`<div class="srow">${raw(chip(v.host))}
      <span class="lbl">${noTr(v.host)} möchte gegen dich spielen<small>${v.game === 'x01' ? `${v.opts?.start} · First to ${v.opts?.target}` : (GAMES[v.game]?.title || '')}</small></span>
      <button class="btn line sm-btn" data-act="inviteNo" data-v="${v.id}">Ablehnen</button><button class="btn red sm-btn" data-act="inviteYes" data-v="${v.id}">Spielen</button></div>`)}</div>`) : '';
  const topHeader = me?.demo
    ? `<section class="demo-cta-card demo-cta-hero">
        <h2>Eigenes Konto</h2>
        <p>Speichere Spiele und Statistiken dauerhaft auf allen Geräten.</p>
        <button type="button" class="btn red big" data-act="demoSignup">Kostenloses Konto anlegen</button>
        <button type="button" class="demo-cta-sub" data-act="demoLogin">Schon ein Konto? Anmelden</button>
      </section>`
    : myBanner(me?.username || '');
  return `<main class="page friends backstage more-clean">
    ${topHeader}
    ${invites}
    <h2 class="mc-h">Deine Freunde</h2>
    ${list}
    ${addFriend}
    ${reqs}
    ${confirmBlock()}
    ${camBlock()}
    <div class="mc-actions">
      <button class="mc-playbtn mc-caller" data-act="callerOpen"><span class="mc-ic">${icon('mic', 1.7, 48)}</span><span class="mc-playbtn-t">Eigener Caller</span></button>
      <button class="mc-playbtn mc-set" data-act="settings"><span class="mc-ic">${icon('gear', 1.7, 48)}</span><span class="mc-playbtn-t">Einstellungen</span></button>
    </div>
    ${legalFoot()}
  </main>`;
}

/* ---------------- Profil eines Freundes ---------------- */
const FR_UNIT = { '%': '%', D: 'Darts' };
const frTally = (items, cls = 'two') => `<div class="tally ${cls} fr-tally">${items.map(([k, v, sub]) => {
  const m = String(v).match(/^(.+?)\s(%|D)$/);
  const val = m ? `${m[1]}<i>${FR_UNIT[m[2]]}</i>` : v;
  return `<div class="tl-c"><span class="tl-l"><small class="tl-k">${k}</small>${sub ? `<em class="tl-s">${sub}</em>` : ''}</span><b class="tl-v">${val}</b></div>`;
}).join('')}</div>`;
const frSec = (title, body) => `<section class="ov-sec fr-sec"><h2 class="ov-sec-h">${title}</h2>${body}</section>`;

export function friendView() {
  const fr = ui.friend, d = fr?.data, name = d?.user?.username || fr?.name || '';
  const head = `<header class="bar"><button class="sq" data-act="backFriends" aria-label="Zurück">${icon('chevL', 2.6)}</button><span class="bar-title">Freund</span><span class="sq ghost"></span></header>`;
  const nw = Math.max(180, Math.round(String(name).length * 38 + 44));
  const nameSvg = `<svg class="bs-name-svg fr-name-svg" viewBox="0 0 ${nw} 64" aria-hidden="true"><defs>${titanDefs('frTi', { k: 0.55, y0: 12, y1: 54, lx: nw / 2, ly: -28, lz: 90 })}</defs><text x="${nw / 2}" y="46" text-anchor="middle" fill="url(#frTiG)" filter="url(#frTiF)" translate="no">${esc(name)}</text></svg>`;
  const top = String(html`<div class="fr-head">
    <h1 class="fr-name-wrap" aria-label="${name}">${raw(nameSvg)}</h1>
    ${d?.user?.friendsSince ? html`<p class="fr-since">Freunde seit ${dateStr(d.user.friendsSince)}</p>` : ''}
    ${d ? html`<div class="fr-dart ${d.user?.dart || d.user?.dartSpec ? 'mine' : 'plain'}">${raw(friendDart(d.user))}</div>` : ''}
  </div>`);
  if (!d) return `${head}<main class="page friend">${top}<p class="foot">${fr?.error ? esc(fr.error) : 'Lade Statistik …'}</p></main>`;
  const st = d.stats || { total: 0, games: {} }, x = st.x501;
  const games = Object.entries(st.games || {}).sort((a, b) => b[1] - a[1]);
  let body;
  if (x) {
    const avgs = x.form.map((s) => s.avg);
    body = `<section class="fr-hero">
        <small class="fr-hero-k">Average · 501</small>
        <b class="fr-hero-v">${fmt(x.avg, 2)}</b>
        <em class="fr-hero-s">${x.matches} ${x.matches === 1 ? 'Match' : 'Matches'} · ${x.legsWon}/${x.legsTotal} Legs</em>
      </section>
      <div class="fr-duo">
        <div class="fr-duo-c"><small>Doppelquote</small><b>${pct(x.doubles.rate)}</b><em>${x.doubles.hits} / ${x.doubles.attempts} getroffen</em></div>
        <div class="fr-duo-c"><small>Höchstes Checkout</small><b>${x.highestCo ?? '–'}</b><em>${x.favourite ? `Lieblingsdoppel ${esc(x.favourite.field)}` : 'Noch kein Lieblingsdoppel'}</em></div>
      </div>
      ${frSec('Scoring', frTally([
        ['Bester Average', fmt(x.bestMatchAvg, 2)],
        ['First 9', fmt(x.f9, 2)],
        ['Höchste Aufnahme', x.highestTurn ?? '–'],
        ['180er', x.counts.t180, `140+: ${x.counts.t140} · 100+: ${x.counts.t100}`],
      ], 'two'))}
      ${frSec('Bilanz', frTally([
        ['Siegquote', pct(x.winRate), `${x.wins} ${x.wins === 1 ? 'Sieg' : 'Siege'}`],
        ['Bestes Leg', x.bestLeg ? `${x.bestLeg} D` : '–', x.avgLegDarts ? `Ø ${fmt(x.avgLegDarts)} Darts` : ''],
        ['Längste Serie', x.bestStreak, `${x.matches} ${x.matches === 1 ? 'Match' : 'Matches'}`],
      ], 'three'))}
      ${frSec(`Form · letzte ${x.form.length} Matches`, `<div class="fr-panel">
        <div class="has-tg">${lineChart(avgs, movingAvg(avgs), { labelL: x.form[0] ? dateStr(x.form[0].date) : '', labelR: x.form.length ? dateStr(x.form[x.form.length - 1].date) : '' })}</div>
        <div class="form-row fr-badges">${x.form.map((s) => `<span class="${s.solo ? 't' : s.won ? 'w' : 'l'}" title="${dateStr(s.date)}">${s.solo ? 'T' : s.won ? 'S' : 'N'}</span>`).join('')}</div>
      </div>`)}`;
  } else {
    body = `<div class="fr-panel fr-empty"><h2>Noch kein 501</h2>
      <p>${esc(name)} hat noch kein 501-Match gespielt. Sobald das passiert, stehen hier Average, Doppelquote und Rekorde.</p></div>`;
  }
  const playedItems = games.length ? games.slice(0, 3).map(([g, n]) => [esc(GAMES[g]?.title || g), n]) : [['Spiele', 0]];
  return `${head}<main class="page friend">
    ${top}
    ${body}
    ${frSec('Gespielt', frTally(playedItems, playedItems.length === 1 ? 'one' : playedItems.length === 2 ? 'two' : 'three'))}
    <p class="foot fr-foot">${st.total} ${st.total === 1 ? 'Spiel' : 'Spiele'} insgesamt${st.lastPlayed ? ` · zuletzt ${ago(st.lastPlayed)}` : ''}.</p>
    <p class="foot fr-foot">Gegen ${esc(name)} spielen: Spielen › Modus wählen › Plus › Freunde.</p>
    ${auth.user?.demo ? '' : '<button class="fr-remove" data-act="friendRemove">Freund entfernen</button>'}
  </main>`;
}
