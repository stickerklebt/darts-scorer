/* Demo-Tour (erster Demo-Start): je Reiter wird sein Bereich herausgezoomt und hell umrandet,
   der Reiter unten leuchtet, die anderen werden dunkler; Antippen = weiter. */
import { S, ui } from './store.js';

export const reducedTour = () => S.prefs.motion === false || matchMedia('(prefers-reduced-motion: reduce)').matches;

const TOUR = [
  { tab: 'play', text: 'Hier wählst du deinen Spielmodus.' },
  { tab: 'stats', text: 'Hier siehst du deine Statistiken.' },
  { tab: 'friends', text: 'Hier findest du Freunde und Einstellungen.' },
];

const CHALK = '<svg class="tour-defs" width="0" height="0" aria-hidden="true"><filter id="tourChalk" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".88" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.2" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';

let tourT1 = 0, tourT2 = 0, tourHintT = 0;

export const tourView = () => {
  const st = TOUR[ui.tour - 1];
  return `<div class="tour-layer" data-act="tourNext" role="dialog" aria-label="Kurze Einführung"><div class="tour-cap"><b>${st.text}</b><small>Tippe zum Weiterfahren</small></div><i class="tour-arrow" aria-hidden="true"></i><i class="tour-frame" aria-hidden="true"></i><i class="tour-ring" aria-hidden="true"></i>${CHALK}</div>`;
};

export function tourMeasure() {
  if (!ui.tour) return;
  const root = document.documentElement;
  const page = document.querySelector('#app main.page'), tab = document.querySelector(`.tabs .tab[data-v="${TOUR[ui.tour - 1].tab}"]`);
  if (page) {
    const avail = innerHeight - 340;
    const kids = [...page.children].filter((c) => c.offsetHeight > 0);
    const contentH = kids.length ? Math.max(...kids.map((c) => c.offsetTop + c.offsetHeight)) + 12 : page.scrollHeight;
    const tz = Math.max(0.46, Math.min(0.84, avail / Math.max(1, contentH)));
    root.style.setProperty('--tz', String(tz));
    root.style.setProperty('--th', `${Math.round(avail / tz)}px`);
    const app = document.getElementById('app')?.getBoundingClientRect() || { left: 0, top: 0 };
    const w = page.offsetWidth, h = Math.min(contentH, avail / tz);
    for (const [k, v] of [['--fx', app.left + page.offsetLeft + (w - w * tz) / 2], ['--fy', app.top + page.offsetTop + 18], ['--fw', w * tz], ['--fh', h * tz]]) root.style.setProperty(k, `${Math.round(v)}px`);
  }
  if (tab) {
    const r = tab.getBoundingClientRect();
    root.style.setProperty('--ax', `${Math.round(r.left + r.width / 2)}px`);
    for (const [k, v] of [['--rx', r.left], ['--ry', r.top], ['--rw', r.width], ['--rh', r.height]]) root.style.setProperty(k, `${Math.round(v)}px`);
  }
}

export function tourApply() {
  const root = document.documentElement;
  if (!ui.tour || S.screen !== 'home') { root.classList.remove('tour', 'tour-zoom', 'tour-hint', 'tour-exit'); return; }
  root.classList.add('tour');
  root.classList.toggle('tour-zoom', !!ui.tourZoom);
  root.classList.toggle('tour-hint', !!ui.tourHint);
  root.classList.toggle('tour-exit', !!ui.tourExit);
  requestAnimationFrame(tourMeasure);
  clearTimeout(tourT1); clearTimeout(tourT2);
  tourT1 = setTimeout(tourMeasure, 350); tourT2 = setTimeout(tourMeasure, 900);
}

export function tourZoomIn(delay = 0) {
  setTimeout(() => {
    if (!ui.tour) return;
    ui.tourZoom = true; ui.tourBusy = false; tourApply();
    clearTimeout(tourHintT);
    tourHintT = setTimeout(() => { if (ui.tour && ui.tourZoom) { ui.tourHint = true; tourApply(); } }, 5000);
  }, delay);
}

export function tourNext(render) {
  if (!ui.tour || ui.tourBusy) return;
  ui.tourBusy = true; ui.tourHint = false; clearTimeout(tourHintT);
  const next = ui.tour + 1;
  if (next > 3) {
    ui.tourExit = true; tourApply();
    setTimeout(() => {
      ui.tour = 1; S.tab = 'play'; S.screen = 'home';
      render(); window.scrollTo(0, 0);
      requestAnimationFrame(() => {
        ui.tourZoom = false; tourApply();
        setTimeout(() => { ui.tour = null; ui.tourExit = false; ui.tourBusy = false; tourApply(); render(); }, 650);
      });
    }, 260);
    return;
  }
  ui.tour = next; S.tab = TOUR[next - 1].tab; S.screen = 'home';
  if (S.tab === 'stats') { S.statsPeriod = 'all'; S.statsSub = 'more'; }
  render(); window.scrollTo(0, 0);
  const page = document.querySelector('#app main.page');
  if (page) { page.classList.remove('tour-slide'); void page.offsetWidth; page.classList.add('tour-slide'); }
  tourZoomIn(700);
}
