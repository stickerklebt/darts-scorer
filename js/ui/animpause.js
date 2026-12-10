/* Leistung: Daueranimationen (CSS, unendlich) und SVG-<animate> laufen nur, solange ihr Element im Bild ist und die Seite
   im Vordergrund. Angehalten wird über das Animation-Objekt selbst (pause/play) bzw. svg.pauseAnimations() – der Stand bleibt
   stehen, nichts springt, und morph() muss keine Klassen erhalten. Nur selbst angehaltene Animationen werden wieder gestartet.
   „Bewegung in den Kästen“ aus (html.no-motion) entfernt die Animationen ohnehin (animation: none). */
const seen = new WeakMap();      // Element → im Bild?
const observed = new Set();
const mine = new WeakSet();      // von hier angehaltene Animationen
let io = null, timer = 0;

const infinite = (a) => { try { return a.effect?.getTiming().iterations === Infinity; } catch { return false; } };
const visible = (el) => !document.hidden && el.isConnected && seen.get(el) !== false;

function applyAll() {
  for (const a of document.getAnimations()) {
    const el = a.effect?.target;
    if (!el || !infinite(a)) continue;
    if (visible(el)) { if (mine.has(a) && a.playState === 'paused') { mine.delete(a); a.play(); } }
    else if (a.playState === 'running') { mine.add(a); a.pause(); }
  }
  for (const svg of observed) {
    if (!(svg instanceof SVGSVGElement)) continue;
    if (visible(svg)) { if (mine.has(svg)) { mine.delete(svg); svg.unpauseAnimations(); } }
    else if (!svg.animationsPaused()) { mine.add(svg); svg.pauseAnimations(); }
  }
}

function scan() {
  if (typeof IntersectionObserver === 'undefined') return;
  io ||= new IntersectionObserver((es) => { for (const e of es) seen.set(e.target, e.isIntersecting); applyAll(); }, { rootMargin: '120px' });
  for (const el of observed) if (!el.isConnected) { io.unobserve(el); observed.delete(el); }
  const add = (el) => { if (el && !observed.has(el)) { observed.add(el); io.observe(el); } };
  for (const a of document.getAnimations()) if (infinite(a)) add(a.effect?.target);
  for (const n of document.querySelectorAll('svg animate, svg animateTransform, svg animateMotion')) add(n.ownerSVGElement);
  applyAll();
}

/** Nach jedem Zeichnen aufrufen (gebündelt): neue Daueranimationen beobachten */
export function animPauseScan() { clearTimeout(timer); timer = setTimeout(scan, 200); }

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', applyAll);
