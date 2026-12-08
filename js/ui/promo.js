/* Produkt-Startseite (Apple-Produktseiten-Ästhetik für DartVader):
   Schwebendes iPad im dunklen Studio-Raum mit dem echten PLAY-Reiter, ruhige Statements,
   schlanke Kamera-Sektion, Statistik-Statement + interaktive Bühne, schlichte Freunde-Sektion,
   offizieller Website-Footer inkl. Instagram @dartvader.pro. */
import { S, ui } from '../store.js';

const STAR_PATH = 'M12 1C12.48 9.28 14.72 11.52 23 12C14.72 12.48 12.48 14.72 12 23C11.52 14.72 9.28 12.48 1 12C9.28 11.52 11.52 9.28 12 1Z';
const starSvg = (size, cls = '') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}" fill="currentColor"/></svg>`;
const instaSvg = () => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none"/></svg>`;

/* Mini-Doppel-Heatmap-SVG für die interaktive Bühne */
function heatmapPreviewSvg() {
  const hot = [0.92, 0.35, 0.28, 0.86, 0.45, 0.72, 0.22, 0.62, 0.3, 0.78, 0.4, 0.55, 0.25, 0.68, 0.32, 0.96, 0.48, 0.74, 0.38, 0.88];
  const colorOf = (t) => (t > 0.9 ? '#f4f6f9' : t > 0.78 ? '#e24c6b' : t > 0.6 ? '#b3243f' : t > 0.4 ? '#6e1429' : '#2a0913');
  let segs = '';
  const r1 = 80, r2 = 94, rIn = 46, rOut = 54;
  for (let i = 0; i < 20; i++) {
    const a0 = ((i * 18 - 9) - 90) * Math.PI / 180;
    const a1 = ((i * 18 + 9) - 90) * Math.PI / 180;
    const x1 = (Math.cos(a0) * r2).toFixed(1), y1 = (Math.sin(a0) * r2).toFixed(1);
    const x2 = (Math.cos(a1) * r2).toFixed(1), y2 = (Math.sin(a1) * r2).toFixed(1);
    const x3 = (Math.cos(a1) * r1).toFixed(1), y3 = (Math.sin(a1) * r1).toFixed(1);
    const x4 = (Math.cos(a0) * r1).toFixed(1), y4 = (Math.sin(a0) * r1).toFixed(1);
    const tx1 = (Math.cos(a0) * rOut).toFixed(1), ty1 = (Math.sin(a0) * rOut).toFixed(1);
    const tx2 = (Math.cos(a1) * rOut).toFixed(1), ty2 = (Math.sin(a1) * rOut).toFixed(1);
    const tx3 = (Math.cos(a1) * rIn).toFixed(1), ty3 = (Math.sin(a1) * rIn).toFixed(1);
    const tx4 = (Math.cos(a0) * rIn).toFixed(1), ty4 = (Math.sin(a0) * rIn).toFixed(1);
    segs += `<path d="M${x1} ${y1}A${r2} ${r2} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 0 0 ${x4} ${y4}Z" fill="${colorOf(hot[i])}" stroke="#08080a" stroke-width="1.2"/>`;
    segs += `<path d="M${tx1} ${ty1}A${rOut} ${rOut} 0 0 1 ${tx2} ${ty2}L${tx3} ${ty3}A${rIn} ${rIn} 0 0 0 ${tx4} ${ty4}Z" fill="rgba(255,255,255,.04)" stroke="#08080a" stroke-width="1"/>`;
  }
  const stars = [[-54, -67], [-47, -71], [-51, -63], [-42, -74], [-58, -62]].map(([x, y]) =>
    `<g transform="translate(${x} ${y}) scale(0.32) translate(-12 -12)"><path d="${STAR_PATH}" fill="#ffffff" stroke="#08080a" stroke-width="4" paint-order="stroke fill"/></g>`
  ).join('');
  return `<svg class="ap-hm-svg" viewBox="-114 -114 228 228" role="img" aria-label="Doppel-Heatmap">
    <circle r="106" fill="#09090b" stroke="rgba(255,255,255,.12)" stroke-width="1.2"/>
    <circle r="79" fill="#0d0d10" stroke="rgba(255,255,255,.06)" stroke-width="1"/>
    ${segs}
    <circle r="13" fill="#18181c" stroke="rgba(255,255,255,.1)" stroke-width="1"/>
    <circle r="6" fill="#b3243f"/>
    ${stars}
  </svg>`;
}

/* Mini-Balkendiagramm für die interaktive Bühne („Checkout & Doppel gestellt“) */
function coPreviewSvg() {
  const data = [
    ['2–40', 57, 91], ['41–60', 42, 84], ['61–80', 26, 72], ['81–100', 14, 58],
    ['101–120', 11, 46], ['121–140', 5, 31], ['141–160', 3, 21], ['161–170', 0, 12],
  ];
  const W = 420, H = 196, base = 164, top = 26, maxH = base - top;
  const bw = (W - 24) / data.length;
  const bars = data.map(([lbl, co, set], i) => {
    const x = 12 + i * bw + 6, w = bw - 12;
    const hOut = (set / 100) * maxH, yOut = base - hOut;
    const hIn = (co / 100) * maxH, yIn = base - hIn;
    const cx = x + w / 2;
    return `<rect x="${x.toFixed(1)}" y="${yOut.toFixed(1)}" width="${w.toFixed(1)}" height="${hOut.toFixed(1)}" rx="3" fill="none" stroke="rgba(238,240,243,.58)" stroke-width="1.4"/>
      ${hIn > 0 ? `<rect x="${x.toFixed(1)}" y="${yIn.toFixed(1)}" width="${w.toFixed(1)}" height="${hIn.toFixed(1)}" rx="2.5" fill="#b3243f"/>` : ''}
      <text x="${cx.toFixed(1)}" y="${(yOut - 6).toFixed(1)}" class="ap-cb-out" text-anchor="middle">${set}%</text>
      ${co > 0 ? `<text x="${cx.toFixed(1)}" y="${(hIn >= 18 ? yIn + 14 : yIn - 5).toFixed(1)}" class="ap-cb-in" text-anchor="middle">${co}%</text>` : ''}
      <text x="${cx.toFixed(1)}" y="${H - 8}" class="ap-cb-x" text-anchor="middle">${lbl}</text>`;
  }).join('');
  return `<svg class="ap-co-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Checkout-Quote je Rest">
    <line x1="12" y1="${base}" x2="${W - 12}" y2="${base}" stroke="rgba(255,255,255,.16)" stroke-width="1"/>
    ${bars}
  </svg>
  <div class="ap-co-leg"><span><i class="f"></i>Gecheckt</span><span><i class="o"></i>Doppel gestellt</span></div>`;
}

function statsStageBody(tab) {
  if (tab === 'co') {
    return `<div class="ap-stage-grid">
      <div class="ap-stage-vis">${coPreviewSvg()}</div>
      <div class="ap-stage-copy">
        <span class="ap-kicker">CHECKOUT-ANALYSE</span>
        <h3>Nicht nur wie oft du checkst – sondern wie oft du dich stellst.</h3>
        <p>Checkout-Quote je Rest – auf einen Blick.</p>
        <div class="ap-mini-metrics">
          <div><b>57 %</b><small>Checkout 2–40</small></div>
          <div><b>84 %</b><small>Gestellt 41–60</small></div>
        </div>
      </div>
    </div>`;
  }
  if (tab === 'coach') {
    return `<div class="ap-stage-grid">
      <div class="ap-stage-vis ap-coach-cards">
        <div class="ap-cc">
          <small>MATCHDART-NERVEN</small>
          <b>28,2 %</b>
          <p>bei Matchdarts · sonst 26,8 %. <span>Nerven wie Drahtseile.</span></p>
        </div>
        <div class="ap-cc">
          <small>ENTSCHEIDUNGSLEG</small>
          <b>+4,8 Ø</b>
          <p>Ø 75,3 im letzten möglichen Leg. <span>Du lebst für den Showdown.</span></p>
        </div>
        <div class="ap-cc">
          <small>ERSTER VERSUCH</small>
          <b>31,4 %</b>
          <p>beim ersten Dart aufs Doppel · Nachwerfen 24,1 %. <span>Der erste sitzt.</span></p>
        </div>
      </div>
      <div class="ap-stage-copy">
        <span class="ap-kicker">AUTOMATISCHES COACHING</span>
        <h3>Erkenne deine Muster, wenn es wirklich zählt.</h3>
        <p>Wie du unter Druck wirfst.</p>
        <div class="ap-mini-metrics">
          <div><b>81,45</b><small>First 9 Average</small></div>
          <div><b>83,5 %</b><small>Break-Quote</small></div>
        </div>
      </div>
    </div>`;
  }
  return `<div class="ap-stage-grid">
    <div class="ap-stage-vis ap-hm-wrap">
      ${heatmapPreviewSvg()}
      <div class="ap-hm-pill"><span>D16</span><b>38,4 %</b><small>Inside 64 % · Outside 36 %</small></div>
    </div>
    <div class="ap-stage-copy">
      <span class="ap-kicker">PRÄZISION AUF DOPPEL</span>
      <h3>Sieh auf den Millimeter, wo du im Doppel triffst.</h3>
      <p>Wo du deine Doppel wirklich triffst.</p>
      <div class="ap-mini-metrics">
        <div><b>26,8 %</b><small>Doppelquote</small></div>
        <div><b>3,7</b><small>Ø Darts pro Check</small></div>
      </div>
    </div>
  </div>`;
}

export function promoView() {
  const lang = S.prefs.lang === 'en' ? 'en' : 'de';
  const tab = ['heatmap', 'co', 'coach'].includes(ui.promoTab) ? ui.promoTab : 'heatmap';

  return `<div class="stage promo ap">
    <header class="ap-nav">
      <div class="ap-wrap ap-nav-in">
        <button class="ap-brand" data-act="promoJump" data-v="pr-top">${starSvg(18, 'ap-brand-ic')}<span>DartVader</span></button>
        <div class="ap-nav-act">
          <a class="ap-nav-insta" href="https://www.instagram.com/dartvader.pro" target="_blank" rel="noopener noreferrer" aria-label="Instagram @dartvader.pro">${instaSvg()}<span>@dartvader.pro</span></a>
          <button class="ap-nav-cta" data-act="promoLogin">Anmelden</button>
        </div>
      </div>
    </header>

    <!-- Wie die Apple-Startseite: übereinander gestapelte Kacheln, je Kachel EINE Aussage (Titel · eine Zeile · zwei Knöpfe · Bild),
         darunter ein Raster kleinerer Kacheln. Wer nur scrollt, kennt nach wenigen Sekunden alles Wichtige. -->
    <section id="pr-top" class="ap-tile ap-t-hero">
        <div class="ap-ipad-stage ap-rev" data-rev-now="1">
          <div class="ap-ipad-float">
            <div class="ap-ipad-bezel">
              <div class="ap-ipad-screen is-img">
                <img class="ap-ipad-img" src="assets/promo/play-screen.jpg" alt="DartVader Play-Ansicht: 501 Double Out und Partyspiele" loading="eager">
              </div>
            </div>
          </div>
          <div class="ap-ipad-shadow" aria-hidden="true"></div>
          <div class="ap-ipad-reflect" aria-hidden="true">
            <img src="assets/promo/play-screen.jpg" alt="">
          </div>
        </div>
        <h1 class="ap-t-h ap-metal">Darts. Auf Profi-Niveau.</h1>
        <p class="ap-t-sub">Kamera-Wurferkennung mit deinem Handy. Kostenlos.</p>
        <div class="ap-t-links"><button class="ap-pill" data-act="promoLogin">Kostenlos anmelden</button></div><button class="ap-demo-link" data-act="simUser">Oder erst die Demo ansehen ›</button>
        <p class="ap-trust">Ohne Spezial-Hardware · iPhone, iPad, Android &amp; Desktop · Keine Werbung</p>
    </section>

    <section id="pr-cam" class="ap-tile ap-rev">
      <h2 class="ap-t-h">Kamera-Erkennung.</h2>
      <p class="ap-t-sub">Handy ans Board. Jeder Dart zählt automatisch.</p>
      <div class="ap-t-vis ap-cam-simple">
            <div class="ap-cam-min" aria-hidden="true">
              <div class="ap-cm-node">
                <svg viewBox="0 0 80 80" class="ap-cm-ic">
                  <circle cx="40" cy="40" r="30" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/>
                  <circle cx="40" cy="40" r="24" fill="none" stroke="#d93256" stroke-width="3" stroke-dasharray="9 5"/>
                  <circle cx="40" cy="40" r="4" fill="#d93256"/>
                </svg>
                <span>Handy filmt Board</span>
              </div>
              <div class="ap-cm-arrow"><span class="ap-beam-line"></span><span class="ap-beam-pill">Code</span><span class="ap-beam-line"></span></div>
              <div class="ap-cm-node">
                <b>T20 · 60</b>
                <span>Scoreboard zählt</span>
              </div>
            </div>
      </div>
    </section>

    <section id="pr-stats" class="ap-tile ap-t-alt ap-rev">
      <h2 class="ap-t-h">Statistiken, die coachen.</h2>
      <p class="ap-t-sub">Doppel-Heatmap, Checkout-Quote, Matchdart-Nerven.</p>
      <div class="ap-t-vis ap-t-duo">
        <div class="ap-hm-wrap">${heatmapPreviewSvg()}</div>
        <div class="ap-t-co">${coPreviewSvg()}</div>
      </div>
    </section>

    <section id="pr-modes" class="ap-grid ap-rev">
      <div class="ap-tile sm"><h3 class="ap-t-h">Mikrofon &amp; Caller.</h3><p class="ap-t-sub">Punkte ansagen. Deine Stimme als Caller.</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>ANGESAGT</small><b class="ap-ph-n">180</b><b class="ap-ph-refl">180</b><span class="ap-ph-foot">Hundertachtzig!</span></div></div></div>
      <div class="ap-tile sm ap-t-alt"><h3 class="ap-t-h">Checkout-Hilfe.</h3><p class="ap-t-sub">Der beste Weg steht direkt unter deinem Rest.</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>REST</small><b class="ap-ph-n">170</b><b class="ap-ph-refl">170</b><span class="ap-ph-foot">T20 · T20 · Bull</span></div></div></div>
      <div class="ap-tile sm ap-t-alt"><h3 class="ap-t-h">30+ Partyspiele.</h3><p class="ap-t-sub">Cricket, Shanghai, Killer, Bob’s 27 …</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>PARTYSPIELE</small><b class="ap-ph-n">30+</b><b class="ap-ph-refl">30+</b><span class="ap-ph-foot">Cricket · Killer · Golf</span></div></div></div>
      <div class="ap-tile sm"><h3 class="ap-t-h">Bots von Ø 30 bis 100.</h3><p class="ap-t-sub">Ein Gegner für jede Stärke.</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>BOT</small><b class="ap-ph-n">Ø 100</b><b class="ap-ph-refl">Ø 100</b><span class="ap-ph-foot">Der Obsidian</span></div></div></div>
      <div class="ap-tile sm"><h3 class="ap-t-h">Online mit Freunden.</h3><p class="ap-t-sub">Statistiken vergleichen, live gegeneinander spielen.</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>ONLINE</small><b class="ap-ph-n">2 : 1</b><b class="ap-ph-refl">2 : 1</b><span class="ap-ph-foot">Legs · live</span></div></div></div>
      <div class="ap-tile sm ap-t-alt"><h3 class="ap-t-h">Jedes Leg gespeichert.</h3><p class="ap-t-sub">Bestes Leg, jede Aufnahme, ganze Historie.</p><div class="ap-phone" aria-hidden="true"><i class="ap-ph-isl"></i><div class="ap-ph-scr"><small>BESTES LEG</small><b class="ap-ph-n">12</b><b class="ap-ph-refl">12</b><span class="ap-ph-foot">Darts</span></div></div></div>
    </section>

    <section class="ap-tile ap-t-alt ap-faq ap-rev">
      <h2 class="ap-t-h">Kurz gefragt.</h2>
      <dl class="ap-faq-l">
        <div><dt>Was kostet DartVader?</dt><dd>Nichts. Keine Werbung, kein Abo.</dd></div>
        <div><dt>Brauche ich eine Kamera?</dt><dd>Nein. Tippen geht immer – die Kamera ist ein Extra mit deinem Handy.</dd></div>
        <div><dt>Was passiert mit meinen Daten?</dt><dd>Sie gehören dir: gesichert in deinem Konto, nie weitergegeben.</dd></div>
      </dl>
    </section>

    <section class="ap-tile ap-t-close ap-rev">
      <div class="ap-close-star" aria-hidden="true">${starSvg(44)}</div>
      <h2 class="ap-t-h">Kostenlos. Werbefrei.</h2>
      <p class="ap-t-sub">Ein Konto, alle Geräte.</p>
      <div class="ap-t-links"><button class="ap-pill" data-act="promoLogin">Kostenlos anmelden</button></div><button class="ap-demo-link" data-act="simUser">Oder erst die Demo ansehen ›</button>
    </section>

    <div class="ap-sticky" aria-hidden="false"><button class="ap-pill" data-act="promoLogin">Kostenlos anmelden</button></div>

    <footer class="ap-foot">
      <div class="ap-wrap">
        <div class="ap-foot-grid">
          <div class="ap-foot-brand">
            <span class="ap-foot-logo">${starSvg(14)} <b>DartVader</b></span>
            <p class="ap-foot-desc">Darts-Scorer im Browser mit Kamera-Erkennung, Statistiken, Bots und über 30 Partyspielen. Kostenlos &amp; werbefrei.</p>
            <a class="ap-insta" href="https://www.instagram.com/dartvader.pro" target="_blank" rel="noopener noreferrer">${instaSvg()}<span>@dartvader.pro</span></a>
          </div>
          <div class="ap-foot-col">
            <h4>Produkt</h4>
            <button data-act="simUser">Live-Demo starten</button>
            <button data-act="promoLogin">Anmelden / Konto anlegen</button>
            <button data-act="lang" data-v="${lang === 'en' ? 'de' : 'en'}">${lang === 'en' ? 'Sprache: Deutsch' : 'Language: English'}</button>
          </div>
          <div class="ap-foot-col">
            <h4>Rechtliches</h4>
            <button data-act="legal" data-v="imprint">Impressum</button>
            <button data-act="legal" data-v="privacy">Datenschutz</button>
            <button data-act="legal" data-v="terms">Nutzungsbedingungen</button>
          </div>
          <div class="ap-foot-col">
            <h4>Community</h4>
            <a href="https://www.instagram.com/dartvader.pro" target="_blank" rel="noopener noreferrer">Instagram (@dartvader.pro)</a>
            <button data-act="legal" data-v="imprint">Kontakt</button>
          </div>
        </div>
        <div class="ap-foot-bot">
          <span>© 2026 DartVader. Alle Rechte vorbehalten.</span>
          <div class="ap-foot-mini">
            <button data-act="legal" data-v="imprint">Impressum</button>
            <button data-act="legal" data-v="privacy">Datenschutz</button>
            <button data-act="legal" data-v="terms">Nutzungsbedingungen</button>
            <a href="https://www.instagram.com/dartvader.pro" target="_blank" rel="noopener noreferrer">Instagram</a>
          </div>
        </div>
      </div>
    </footer>
  </div>`;
}

/* Ruhige Apple-Scroll-Choreografie: Sektionen gleiten beim Erreichen des Viewports weich ins Bild */
let revObs = null;
export function initPromoReveal(reduced = false) {
  const els = document.querySelectorAll('.stage.promo .ap-rev');
  if (!els.length) { revObs?.disconnect(); revObs = null; return; }
  if (reduced || typeof IntersectionObserver === 'undefined') {
    els.forEach((el) => el.classList.add('in'));
    return;
  }
  if (!revObs) {
    revObs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('in'); revObs?.unobserve(e.target); }
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  }
  const vh = window.innerHeight || 900;
  els.forEach((el) => {
    if (el.dataset.revNow || el.getBoundingClientRect().top < vh * 0.92) el.classList.add('in');
    else if (!el.classList.contains('in')) revObs.observe(el);
  });
}
