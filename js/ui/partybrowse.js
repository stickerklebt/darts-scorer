/* Screen „Partyspiele“: alle Modi auf einer Walze zum Wischen (wie das Drehrad bei Legs/Sets).
   Der Modus in der Mitte ist groß, die Nachbarn kleiner und blasser – rechts sieht man, dass es weitergeht.
   Mitte antippen = spielen, einen Nachbarn antippen = dorthin drehen. Darunter Name + Kurzregel des Modus in der Mitte. */
import { ui } from '../store.js';
import { ALL_PARTY, partyInfo } from '../partygames.js';
import { icon, metalBadge, hasSymbol } from './svg.js';
import { esc } from './common.js';

/** Kachel-Bild: alle Partyspiele mit eigenem Chrom-Symbol; Kurzzeichen nur, falls es keins gibt */
export function tileArt(id, size = 52) {
  return hasSymbol(id) ? metalBadge(id, size) : metalBadge(id, size, esc(partyInfo(id)?.tile || '?'));
}

const ITEM = 250; // Breite eines Modus auf der Walze in px (muss zu .pcar-i in screens.css passen)
const list = () => ALL_PARTY.filter((id) => partyInfo(id)?.playable);
const nameOf = (id) => (id === 'x01' ? 'X01' : partyInfo(id).title);

const GRID_ON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>';
const GRID_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="7" y="5" width="10" height="14" rx="2"/><path d="M3.5 8v8M20.5 8v8"/></svg>';
/** „Alle Spiele“: Raster mit Suche – in 2 Sekunden zu Cricket, Shanghai, Bob's 27 … */
function gridView(L) {
  const q = (ui.pbQ || '').trim().toLowerCase();
  const item = (id) => { const n = nameOf(id); return `<button class="pbg-i" data-act="pick" data-v="${id}" ${id === 'x01' ? 'data-var="other"' : ''} data-name="${esc(n.toLowerCase())}" ${q && !n.toLowerCase().includes(q) ? 'hidden' : ''}>
      <span class="pbg-tile">${tileArt(id, 52)}</span><b>${esc(n)}</b></button>`; };
  return `<div class="pbg-search"><input id="pbSearch" class="field search" type="search" value="${esc(ui.pbQ || '')}" placeholder="Spiel suchen …" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></div>
    <div class="pb-grid">${L.map(item).join('')}</div><p class="pbg-none foot" ${L.some((id) => !q || nameOf(id).toLowerCase().includes(q)) ? 'hidden' : ''}>Kein Spiel gefunden.</p>`;
}

export function partyBrowseView() {
  const L = list();
  if (ui.pbHi && L.includes(ui.pbHi)) { ui.pcarId = ui.pbHi; ui.pbHi = null; } // z. B. X01 aus dem Setup: gleich in die Mitte
  if (!L.includes(ui.pcarId)) ui.pcarId = L[0];
  const i = L.indexOf(ui.pcarId);
  const item = (id, k) => `<button class="pcar-i ${k === i ? 'on' : ''}" data-act="pcarTap" data-v="${id}" data-i="${k}" ${id === 'x01' ? 'data-var="other"' : ''} aria-label="${esc(nameOf(id))}">
      <span class="pcar-tile">${tileArt(id, 130)}</span><b class="pcar-name">${esc(nameOf(id))}</b></button>`;
  return `<header class="bar pb-bar"><button class="sq" data-act="home" aria-label="Zurück">${icon('chevL', 2.6)}</button><span class="bar-title">Partyspiele</span>
    <button class="sq pb-gridbtn ${ui.pbGrid ? 'on' : ''}" data-act="pbGrid" aria-label="${ui.pbGrid ? 'Walze' : 'Alle Spiele'}" title="${ui.pbGrid ? 'Walze' : 'Alle Spiele'}">${ui.pbGrid ? GRID_OFF : GRID_ON}</button></header>
  ${ui.pbGrid ? `<main class="page pbrowse pb-gridpage">${gridView(L)}</main>` : `<main class="page pbrowse pcar-page">
    <div class="pcar-wrap">
      <button class="pcar-arrow l" data-act="pcarStep" data-v="-1" aria-label="Vorheriges Spiel" ${i === 0 ? 'disabled' : ''}>${icon('chevL', 2.4, 26)}</button>
      <div class="pcar" data-i="${i}" tabindex="0" role="listbox" aria-label="Partyspiele – wischen oder Pfeiltasten, Enter = spielen">
        <div class="pcar-track">${L.map(item).join('')}</div>
      </div>
      <button class="pcar-arrow r" data-act="pcarStep" data-v="1" aria-label="Nächstes Spiel" ${i === L.length - 1 ? 'disabled' : ''}>${icon('chevR', 2.4, 26)}</button>
    </div>
  </main>`}`;
}

/* ---------------- Walze: Optik, Einrasten, Antippen, Ziehen mit der Maus ---------------- */
let onPick = () => {};
let settle = null, busy = false;
const idxAt = (w) => Math.max(0, Math.min(list().length - 1, Math.round(w.scrollLeft / ITEM)));
function shade(w) {
  const mid = w.scrollLeft + w.clientWidth / 2;
  for (const el of w.querySelectorAll('.pcar-i')) {
    const c = el.offsetLeft + el.offsetWidth / 2, d = Math.min(1, Math.abs(c - mid) / (ITEM * 1.6));
    el.style.transform = `scale(${(1 - d * 0.42).toFixed(3)})`;
    el.style.opacity = (1 - d * 0.62).toFixed(3);
  }
}
/** Nach jedem Neuzeichnen: Walze auf den gewählten Modus stellen (sofern nicht gerade gewischt wird) */
export function initPcar(pick) {
  onPick = pick || onPick;
  const w = document.querySelector('.pcar');
  if (!w) return;
  const target = Number(w.dataset.i) * ITEM;
  if (!busy && Math.abs(w.scrollLeft - target) > 2) w.scrollLeft = target;
  shade(w);
}
document.addEventListener('scroll', (e) => {
  const w = e.target;
  if (!w.classList?.contains('pcar')) return;
  busy = true;
  requestAnimationFrame(() => shade(w));
  clearTimeout(settle);
  settle = setTimeout(() => { busy = false; const k = idxAt(w); if (k !== Number(w.dataset.i)) { w.dataset.i = String(k); onPick(list()[k]); } }, 140);
}, true);
/** Antippen: Mitte → spielen (true), sonst dorthin drehen (false) */
export function pcarTap(el) {
  const w = el.closest('.pcar');
  if (!w) return true;
  const k = Number(el.dataset.i);
  if (k === idxAt(w)) return true;
  w.scrollTo({ left: k * ITEM, behavior: 'smooth' });
  return false;
}
document.addEventListener('keydown', (e) => {
  // Pfeiltasten/Enter wirken, wenn die Walze den Fokus hat – oder wenn sonst nichts fokussiert ist (Desktop)
  const free = !e.target.closest?.('input, textarea, select, .sheet');
  const w = e.target.closest?.('.pcar') || (free ? document.querySelector('.pcar') : null);
  if (!w) return;
  if (e.key === 'Enter') { const on = w.querySelector(`.pcar-i[data-i="${idxAt(w)}"]`); if (on) { e.preventDefault(); on.click(); } return; }
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  w.scrollBy({ left: e.key === 'ArrowRight' ? ITEM : -ITEM, behavior: 'smooth' });
});
/* Maus: ziehen wie mit dem Finger, beim Loslassen auf den nächsten Modus einrasten (mit Schwung) */
let drag = null;
document.addEventListener('pointerdown', (e) => {
  const w = e.target.closest?.('.pcar');
  if (!w || e.pointerType === 'touch') return;
  drag = { w, x: e.clientX, left: w.scrollLeft, moved: false, lastX: e.clientX, lastT: performance.now(), v: 0 };
  w.style.scrollSnapType = 'none';
  w.classList.add('dragging');
});
document.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 4) drag.moved = true;
  drag.w.scrollLeft = drag.left - dx;
  const now = performance.now();
  drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT); drag.lastX = e.clientX; drag.lastT = now;
});
function endDrag() {
  if (!drag) return;
  const { w, v, moved } = drag;
  drag = null;
  w.classList.remove('dragging');
  const goal = Math.round((w.scrollLeft - v * 160) / ITEM) * ITEM;
  w.style.scrollSnapType = '';
  w.scrollTo({ left: Math.max(0, goal), behavior: 'smooth' });
  if (moved) { const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, true), 50); }
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
