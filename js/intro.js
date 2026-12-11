/* Intro beim Öffnen: weiches Einblenden auf dem Play-Reiter.
   Nicht überspringbar: ein unsichtbarer Blocker schluckt alle Taps. Das fertige Layout ist von Anfang an gezeichnet und nur
   unsichtbar (`html.intro-pre` → visibility hidden), dann blendet `#app` weich ein.
   Debug: ?intro=full · ?intro=slow · ?intro=off · ?intro=reset. */

const FLAG = 'darts.introSeen';
const raf = () => new Promise((ok) => requestAnimationFrame(ok));
let busy = false;
export const introBusy = () => busy;

/** Welche Variante? (Debug-Parameter haben Vorrang) */
export function introMode() {
  const q = new URLSearchParams(location.search).get('intro');
  if (q === 'off') return { kind: 'off', slow: 1 };
  if (q === 'full' || q === 'slow' || q === 'reset') { try { localStorage.removeItem(FLAG); } catch (e) { /* privat */ } return { kind: 'full', slow: q === 'slow' ? 4 : 1 }; }
  let seen = false;
  try { seen = localStorage.getItem(FLAG) === '1'; } catch (e) { /* privat */ }
  return { kind: seen ? 'short' : 'full', slow: 1 };
}

/** Vor dem ersten Zeichnen: alles unsichtbar, Taps blockieren */
export function introPrepare() {
  busy = true;
  document.documentElement.classList.add('intro-pre');
  const b = document.createElement('div'); b.className = 'intro-block'; b.setAttribute('aria-hidden', 'true');
  for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend']) b.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  document.body.appendChild(b);
}
export function introFinish() {
  busy = false;
  document.documentElement.classList.remove('intro-pre');
  document.querySelector('.intro-block')?.remove();
  document.querySelector('.silk-hero')?.classList.add('silk-live');
}

/** Das Intro abspielen (nach dem ersten Zeichnen des Play-Reiters). kind: Variante erzwingen */
export async function runIntro(opts = {}) {
  // Sicherheitsnetz: ein Fehler im Intro darf die App nie schwarz lassen
  const guard = setTimeout(() => { introFinish(); }, 8000);
  try { await runIntroInner(opts); } catch (e) { console.error('Intro', e); introFinish(); }
  clearTimeout(guard);
}

async function runIntroInner({ kind = null } = {}) {
  const mode = introMode();
  if (kind && mode.kind !== 'off') mode.kind = kind;
  const hero = document.querySelector('.silk-hero');
  if (mode.kind === 'off' || !hero) { introFinish(); return; }
  await raf();
  document.documentElement.classList.remove('intro-pre');
  document.getElementById('app')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out', fill: 'backwards' });
  setTimeout(introFinish, 460);
  try { localStorage.setItem(FLAG, '1'); } catch (e) { /* privat */ }
}
