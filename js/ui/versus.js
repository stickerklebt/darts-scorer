/* Spiele mit Freunden: Warte-Bildschirm, bis der Freund die Einladung annimmt. */
import { matchSummary } from './common.js';
import { html, raw, noTr } from './html.js';
import { icon } from './svg.js';

/** Gastgeber wartet, bis der Freund annimmt */
export function onlineWaitView(m) {
  const o = m.online;
  const who = o.other ? noTr(o.other) : 'deinen Freund';
  const whoDat = o.other ? noTr(o.other) : 'deinem Freund';
  return String(html`<main class="page onl-wait">
    <div class="ow-card">
      <div class="ow-pulse">${raw(icon('signal', 2, 46))}</div>
      <h2 class="display">Warte auf ${who}</h2>
      <p>${raw(matchSummary(m))} · jeder an seinem Gerät</p>
      <p class="foot">Die Einladung ist bei ${whoDat} angekommen, sobald er die App öffnet. Sie gilt 10 Minuten.</p>
    </div>
    <button class="btn line" data-act="abortForce">Einladung zurückziehen</button>
  </main>`);
}
