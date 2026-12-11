/* Pointer-Gesten für Dartscheiben:
   1) Doppel-Stelle nach Checkout (Stern folgt Finger/Maus)
   2) Ausbullen-Scheibe (Finger halten → Lupe, loslassen setzt)
   3) Eingabe-Scheibe (Aimboard: nach 140 ms Halten/Ziehen → Lupe, loslassen setzt Dart) */
import { S, ui } from './store.js';
import { isBot } from '../shared/bots.js';
import { bullNext, MM } from './bulloff.js';
import { loupeShow, loupeHide } from './ui/bulloff-view.js';
import { fieldAt, aimLoupe, aimLoupeHide, aimHover, AR } from './ui/aimboard.js';
import { spotFromEvent } from './ui/dblspot.js';

const DS_STAR = 'M0 -1C.1 -.23 .23 -.1 1 0 .23 .1 .1 .23 0 1 -.1 .23 -.23 .1 -1 0 -.23 -.1 -.1 -.23 0 -1Z';

function svgCoord(svg, e, maxR) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse());
  const r = Math.hypot(q.x, q.y), k = r > maxR ? maxR / r : 1;
  return { x: q.x * k, y: q.y * k };
}

function moveSpotStar(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse());
  const vb = svg.viewBox.baseVal, k = Math.max(vb.width, vb.height) * 0.06;
  let g = svg.querySelector('.ds-aim');
  if (!g) {
    g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'ds-aim');
    g.innerHTML = `<circle r=".7" fill="#fff" opacity=".22"/><path d="${DS_STAR}" fill="#f4f6f9" stroke="#111" stroke-width=".06"/><circle r=".12" fill="#fff"/>`;
    svg.appendChild(g);
  }
  g.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${k.toFixed(1)})`);
}

export function initGestures({ inBulloff, render, onAimDart, onSpotDone }) {
  /* ---- 1) Checkout-Doppel-Stelle ---- */
  let dsDrag = null;
  document.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest?.('svg[data-dspot]');
    if (!svg || !ui.dblSpot || ui.dblSpot.picked) return;
    e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch { /* */ }
    dsDrag = svg; moveSpotStar(svg, e);
  });
  document.addEventListener('pointermove', (e) => {
    if (!dsDrag || !ui.dblSpot || ui.dblSpot.picked || !dsDrag.isConnected) return;
    e.preventDefault(); moveSpotStar(dsDrag, e);
  }, { passive: false });
  document.addEventListener('pointercancel', () => { dsDrag = null; });
  document.addEventListener('pointerup', (e) => {
    const svg = dsDrag && dsDrag.isConnected ? dsDrag : e.target.closest?.('svg[data-dspot]');
    dsDrag = null;
    if (!svg || !ui.dblSpot || ui.dblSpot.picked) return;
    const p = spotFromEvent(svg, e);
    ui.dblSpot.picked = p; ui.dblSpot.dart.spot = p;
    navigator.vibrate?.(10); render();
    setTimeout(onSpotDone, 550);
  });

  /* ---- 2) Ausbullen-Scheibe ---- */
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest?.('#boBoard .realboard');
    if (!svg || !inBulloff() || ui.boResult || ui.modal) return;
    const bs = bullNext(S.current.bull);
    if (bs === null || isBot(S.current.sides[bs][0])) return;
    e.preventDefault();
    drag = { svg, id: e.pointerId };
    try { svg.setPointerCapture(e.pointerId); } catch { /* */ }
    const p = svgCoord(svg, e, MM.edge);
    loupeShow(svg, p.x, p.y, e.clientX, e.clientY);
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    const p = svgCoord(drag.svg, e, MM.edge);
    loupeShow(drag.svg, p.x, p.y, e.clientX, e.clientY);
  }, { passive: false });
  function endDrag(e, place) {
    if (!drag || e.pointerId !== drag.id) return;
    const p = svgCoord(drag.svg, e, MM.edge);
    drag = null; loupeHide();
    if (place) { ui.boPending = p; render(); }
  }
  document.addEventListener('pointerup', (e) => endDrag(e, true));
  document.addEventListener('pointercancel', (e) => endDrag(e, false));

  /* ---- 3) Eingabe-Scheibe (Aimboard) ---- */
  let aim = null;
  document.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest?.('#dartBoard .aimboard');
    if (!svg || ui.modal || S.screen !== 'game') return;
    e.preventDefault();
    const p = svgCoord(svg, e, AR.edge);
    aim = { svg, id: e.pointerId, p, cx: e.clientX, cy: e.clientY, shown: false };
    try { svg.setPointerCapture(e.pointerId); } catch { /* */ }
    aimHover(svg, fieldAt(p.x, p.y));
    aim.timer = setTimeout(() => { if (aim) { aim.shown = true; aimLoupe(svg, aim.p.x, aim.p.y, aim.cx, aim.cy); } }, 140);
  });
  document.addEventListener('pointermove', (e) => {
    if (!aim || e.pointerId !== aim.id) return;
    e.preventDefault();
    aim.p = svgCoord(aim.svg, e, AR.edge); aim.cx = e.clientX; aim.cy = e.clientY;
    aimHover(aim.svg, fieldAt(aim.p.x, aim.p.y));
    if (!aim.shown) { aim.shown = true; clearTimeout(aim.timer); }
    aimLoupe(aim.svg, aim.p.x, aim.p.y, aim.cx, aim.cy);
  }, { passive: false });
  function aimEnd(e, place) {
    if (!aim || e.pointerId !== aim.id) return;
    const { p, svg, timer } = aim;
    aim = null; clearTimeout(timer); aimLoupeHide(); aimHover(svg, null);
    if (place) onAimDart(p.x, p.y);
  }
  document.addEventListener('pointerup', (e) => aimEnd(e, true));
  document.addEventListener('pointercancel', (e) => aimEnd(e, false));
}
