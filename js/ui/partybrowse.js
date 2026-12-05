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

const ITEM = 190; // Breite eines Modus auf der Walze in px (muss zu .pcar-i in screens.css passen)
const list = () => ALL_PARTY.filter((id) => partyInfo(id)?.playable);
const nameOf = (id) => (id === 'x01' ? 'X01' : partyInfo(id).title);

export function partyBrowseView() {
  const L = list();
  if (ui.pbHi && L.includes(ui.pbHi)) { ui.pcarId = ui.pbHi; ui.pbHi = null; } // z. B. X01 aus dem Setup: gleich in die Mitte
  if (!L.includes(ui.pcarId)) ui.pcarId = L[0];
  const i = L.indexOf(ui.pcarId), p = partyInfo(ui.pcarId);
  const item = (id, k) => `<button class="pcar-i ${k === i ? 'on' : ''}" data-act="pcarTap" data-v="${id}" data-i="${k}" ${id === 'x01' ? 'data-var="other"' : ''} aria-label="${esc(nameOf(id))}">
      <span class="pcar-tile">${tileArt(id, 96)}</span><b class="pcar-name">${esc(nameOf(id))}</b></button>`;
  return `<header class="bar"><button class="sq" data-act="home" aria-label="Zurück">${icon('chevL', 2.6)}</button><span class="bar-title">Partyspiele</span><span class="sq ghost"></span></header>
  <main class="page pbrowse pcar-page">
    <div class="pcar" data-i="${i}" tabindex="0" role="listbox" aria-label="Partyspiele – wischen zum Wechseln">
      <div class="pcar-track">${L.map(item).join('')}</div>
    </div>
    <p class="pcar-tap">Antippen zum Spielen</p>
    <section class="pcar-info"><h2>${esc(ui.pcarId === 'x01' ? 'X01 · Double In · Single Out' : p.title)}</h2><p>${esc(p.desc)}</p></section>
    <p class="pcar-count"><b>${i + 1}</b> / ${L.length}</p>
  </main>`;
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
  const w = e.target.closest?.('.pcar');
  if (!w || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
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
