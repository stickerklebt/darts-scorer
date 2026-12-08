/* Produkt-Startseite (Apple-Produktseiten-Ästhetik für DartVader):
   6 Akte auf tiefem Schwarz – schwebende Glas-Leiste, Kino-Hero mit studio-beleuchteter iPad-Scoreboard-Bühne,
   Big Statement + Kennzahlen, Kamera & Stimme Bento, interaktive Coaching-/Heatmap-Bühne, 25 Bots & 30 Partyspiele,
   ruhiges Finale & sauberer Footer. */
import { S, ui } from '../store.js';

const STAR_PATH = 'M12 1C12.48 9.28 14.72 11.52 23 12C14.72 12.48 12.48 14.72 12 23C11.52 14.72 9.28 12.48 1 12C9.28 11.52 11.52 9.28 12 1Z';
const starSvg = (size, cls = '') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}" fill="currentColor"/></svg>`;

/* Mini-Doppel-Heatmap-SVG für die interaktive Bühne (20 Segmente im Doppelring + Zoom-Badge mit DartVader-Stern-Treffern) */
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
  // Zoomed D16-Trefferpunkte als DartVader-Sterne (links oben)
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
      ${co > 0 ? `<text x="${cx.toFixed(1)}" y="${(hIn >= 18 ? yIn + 14 : yIn - 4).toFixed(1)}" class="ap-cb-in" text-anchor="middle">${co}%</text>` : ''}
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
        <p>Für jeden Rest-Bereich von 2 bis 170 siehst du auf einen Blick, wie oft du das Leg direkt zumachst und wie oft du dir sauber das Doppel stellst.</p>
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
        <p>DartVader vergleicht deine Würfe unter Druck mit deinem normalen Spiel – von Matchdart-Nerven und Entscheidungslegs bis zu First 9 und Break-Quote.</p>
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
      <p>Die Heatmap färbt jedes Doppelfeld relativ zu deiner eigenen Gesamtquote ein. Jeder Treffer erscheint als Stern genau an der Stelle im Feld – inklusive Inside/Outside-Auswertung.</p>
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
  const botsSample = [
    ['KB', 'Knappe Bjarne', 30, '#6b7280', '#eef0f3'],
    ['KS', 'Der Kupferschmied', 42, '#c8743a', '#eef0f3'],
    ['SF', 'Silberfuchs', 60, '#94a3b8', '#08080a'],
    ['AR', 'Der Architekt', 90, '#d97706', '#08080a'],
    ['OB', 'Der Obsidian', 100, '#eef1f6', '#08080a'],
  ];
  const modes = ['501 Double Out', 'Cricket', 'Shanghai', 'Bob’s 27', 'Fußball', 'Killer', 'Around the Clock', 'Bermuda', 'Tic Tac Toe', 'Highscore', 'Halbieren', '+ 19 weitere'];

  return `<div class="stage promo ap">
    <header class="ap-nav">
      <div class="ap-wrap ap-nav-in">
        <button class="ap-brand" data-act="promoJump" data-v="pr-top">${starSvg(18, 'ap-brand-ic')}<span>DartVader</span></button>
        <nav class="ap-links" aria-label="Bereiche">
          <button data-act="promoJump" data-v="pr-cam">Kamera</button>
          <button data-act="promoJump" data-v="pr-stats">Statistiken</button>
          <button data-act="promoJump" data-v="pr-modes">Spielmodi</button>
        </nav>
        <div class="ap-nav-act">
          <button class="ap-nav-in-btn" data-act="promoLogin">Anmelden</button>
          <button class="ap-nav-cta" data-act="simUser">Demo starten</button>
        </div>
      </div>
    </header>

    <section id="pr-top" class="ap-hero">
      <div class="ap-spotlight" aria-hidden="true"></div>
      <div class="ap-wrap ap-hero-in">
        <div class="ap-eyebrow">${starSvg(14, 'ap-ey-ic')}<span>Für Handy, Tablet &amp; PC · Im Browser</span></div>
        <h1 class="ap-h1">Darts.<br>Auf Profi-Niveau.</h1>
        <p class="ap-sub">Kamera-Wurferkennung, Coaching-Statistiken, 25 Bots und 30 Partyspiele. Keine teure Hardware. Kein Download.</p>
        <div class="ap-actions">
          <button class="ap-btn-primary" data-act="simUser">Live-Demo starten</button>
          <button class="ap-link-cta" data-act="promoLogin">Kostenlos anmelden <span aria-hidden="true">›</span></button>
        </div>
        <p class="ap-micro">Sofort testen · 184 Beispielspiele · Ohne Konto</p>

        <div class="ap-device ap-rev" data-rev-now="1">
          <div class="ap-bezel">
            <div class="ap-screen">
              <div class="ap-sc-bar">
                <span class="ap-sc-mode">501 DOUBLE OUT · FIRST TO 5 LEGS</span>
                <span class="ap-sc-cam"><i></i>KAMERA AKTIV · HANDY → TABLET</span>
              </div>
              <div class="ap-sc-grid">
                <div class="ap-sc-card on">
                  <div class="ap-sc-head">
                    <span class="ap-sc-name">LASSE</span>
                    <span class="ap-sc-pips" aria-hidden="true"><i class="w"></i><i class="w"></i><i></i><i></i><i></i></span>
                  </div>
                  <div class="ap-sc-rem">170</div>
                  <div class="ap-sc-route"><i>T20</i><i>T20</i><i>BULL</i></div>
                  <div class="ap-sc-stats">
                    <span><small>Average</small><b>74,82</b></span>
                    <span><small>Letzte</small><b>140</b></span>
                    <span><small>Doppel</small><b>33,3 %</b></span>
                  </div>
                </div>
                <div class="ap-sc-right">
                  <div class="ap-sc-card off">
                    <div class="ap-sc-head">
                      <span class="ap-sc-name">DER OBSIDIAN</span>
                      <span class="ap-sc-pips" aria-hidden="true"><i class="w"></i><i></i><i></i><i></i><i></i></span>
                    </div>
                    <div class="ap-sc-rem sm">142</div>
                    <div class="ap-sc-stats">
                      <span><small>Average</small><b>98,40</b></span>
                      <span><small>Letzte</small><b>121</b></span>
                    </div>
                  </div>
                  <div class="ap-sc-detect">
                    <div class="ap-sc-dt-top"><span>ERKANNT · AUFNAHME</span><b>170</b></div>
                    <div class="ap-sc-darts"><span><b>T20</b><small>60</small></span><span><b>T20</b><small>60</small></span><span class="hi"><b>BULL</b><small>50</small></span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="ap-device-glow" aria-hidden="true"></div>
        </div>
      </div>
    </section>

    <section class="ap-statement ap-rev">
      <div class="ap-wrap">
        <p class="ap-big-quote">Kein 800-€-Kameraring. Keine App-Store-Hürde. <strong>Einfach dein Handy ans Board, dein Tablet ans Oche – und jeder Dart zählt automatisch.</strong></p>
        <div class="ap-specs">
          <div class="ap-spec"><b>25</b><span>Bots · Ø 30 bis 100</span></div>
          <div class="ap-spec"><b>30</b><span>Partyspiele</span></div>
          <div class="ap-spec"><b>184</b><span>Demo-Spiele sofort</span></div>
          <div class="ap-spec"><b>0 €</b><span>Kostenlos &amp; werbefrei</span></div>
        </div>
      </div>
    </section>

    <section id="pr-cam" class="ap-sec ap-rev">
      <div class="ap-wrap">
        <div class="ap-sec-head">
          <span class="ap-kicker">COMPUTER VISION &amp; AUDIO</span>
          <h2 class="ap-h2">Kamera-Erkennung. <span>Dein Handy filmt. Dein Tablet zählt.</span></h2>
        </div>

        <div class="ap-bento wide">
          <div class="ap-cam-flow" aria-hidden="true">
            <div class="ap-node phone">
              <div class="ap-phone-frame">
                <svg viewBox="0 0 120 120" class="ap-mini-board">
                  <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.2"/>
                  <circle cx="60" cy="60" r="39" fill="none" stroke="#b3243f" stroke-width="4" stroke-dasharray="12 6"/>
                  <circle cx="60" cy="60" r="24" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="2.5"/>
                  <circle cx="60" cy="60" r="5" fill="#b3243f"/>
                  <path d="M22 28V20H30M90 20H98V28M98 92V100H90M30 100H22V92" fill="none" stroke="#f5f5f7" stroke-width="1.5" stroke-linecap="round"/>
                  <g transform="translate(60 36) scale(0.45) translate(-12 -12)"><path d="${STAR_PATH}" fill="#ffffff"/></g>
                </svg>
                <span class="ap-node-tag">KAMERA-GERÄT</span>
              </div>
            </div>
            <div class="ap-beam">
              <span class="ap-beam-line"></span>
              <span class="ap-beam-pill">CODE · 482 910</span>
              <span class="ap-beam-line"></span>
            </div>
            <div class="ap-node tab">
              <div class="ap-tab-frame">
                <div class="ap-tab-row"><span>AUTO-ERKANNT</span><i>● LIVE</i></div>
                <div class="ap-tab-hit"><b>T20</b><em>60 Punkte</em></div>
                <div class="ap-tab-foot">1-Tap Korrektur · Ein- oder Zwei-Geräte-Modus</div>
              </div>
            </div>
          </div>
          <div class="ap-bento-foot">
            <div><strong>Ohne Spezial-Hardware</strong><span>Jedes moderne Smartphone reicht als Kamera.</span></div>
            <div><strong>In Sekunden gekoppelt</strong><span>6-stelliger Code verbindet Handy und Scoreboard.</span></div>
            <div><strong>Direkt im Browser</strong><span>Funktioniert als PWA auf iPhone, iPad, Android &amp; Desktop.</span></div>
          </div>
        </div>

        <div class="ap-bento-2">
          <article class="ap-bento">
            <span class="ap-kicker">MIKROFON-EINGABE</span>
            <h3>Sag einfach „60“.</h3>
            <p>Hände frei am Oche: Punkte laut ansagen – im Finish auch Dart für Dart mit Single, Double, Triple und Bull.</p>
            <div class="ap-audio-vis" aria-hidden="true">
              <div class="ap-waves"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
              <span class="ap-audio-chip">„Einhundertvierzig“ → <b>140</b></span>
            </div>
          </article>
          <article class="ap-bento">
            <span class="ap-kicker">EIGENER CALLER</span>
            <h3>Deine Stimme am Board.</h3>
            <p>Sprich deine Lieblingszahlen selbst ein. Wirfst du 180 oder 140, hörst du deine eigene Ansage statt Computer-Stimme.</p>
            <div class="ap-caller-vis" aria-hidden="true">
              <span class="ap-c-pill on"><b>180</b><small>Eingesprochen</small></span>
              <span class="ap-c-pill on"><b>140</b><small>Eingesprochen</small></span>
              <span class="ap-c-pill"><b>100</b><small>Bereit</small></span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section id="pr-stats" class="ap-sec ap-rev">
      <div class="ap-wrap">
        <div class="ap-sec-head">
          <span class="ap-kicker">COACHING &amp; ANALYTIK</span>
          <h2 class="ap-h2">Statistiken, die dich coachen. <span>Jeder Dart wird zu Fortschritt.</span></h2>
        </div>

        <div class="ap-tabs" role="tablist" aria-label="Statistik-Vorschau">
          <button role="tab" aria-selected="${tab === 'heatmap'}" class="${tab === 'heatmap' ? 'on' : ''}" data-act="promoTab" data-v="heatmap">Doppel-Heatmap</button>
          <button role="tab" aria-selected="${tab === 'co'}" class="${tab === 'co' ? 'on' : ''}" data-act="promoTab" data-v="co">Checkout &amp; Stellen</button>
          <button role="tab" aria-selected="${tab === 'coach'}" class="${tab === 'coach' ? 'on' : ''}" data-act="promoTab" data-v="coach">Matchdart-Nerven</button>
        </div>

        <div class="ap-bento ap-stage-card">
          ${statsStageBody(tab)}
        </div>
      </div>
    </section>

    <section id="pr-modes" class="ap-sec ap-rev">
      <div class="ap-wrap">
        <div class="ap-sec-head">
          <span class="ap-kicker">TRAINING &amp; ABEND</span>
          <h2 class="ap-h2">Allein trainieren. Zusammen feiern. <span>Vom Ligamatch bis zum Partyspiel.</span></h2>
        </div>

        <div class="ap-bento-2">
          <article class="ap-bento">
            <span class="ap-kicker">25 KALIBRIERTE BOTS</span>
            <h3>Ein Gegner für jedes Level.</h3>
            <p>Ab Ø 30 in exakten 3er-Schritten bis Ø 100 – realistisch auf der echten Board-Geometrie simuliert, inklusive eigener Sprüche.</p>
            <div class="ap-bot-ladder">
              ${botsSample.map(([ini, name, avg, col, ink]) => `<div class="ap-bot-row">
                <i class="ap-bot-av" style="background:${col};color:${ink}">${ini}</i>
                <span class="ap-bot-nm">${name}</span>
                <b class="ap-bot-avg">Ø ${avg}</b>
              </div>`).join('')}
            </div>
          </article>
          <article class="ap-bento">
            <span class="ap-kicker">30 PARTYSPIELE &amp; FREUNDE</span>
            <h3>Alle Klassiker. Ein Ort.</h3>
            <p>Spiele lokal mit Gästen ohne Statistik-Chaos oder fordere Freunde online heraus – jeder an seinem eigenen Gerät.</p>
            <div class="ap-mode-grid">
              ${modes.map((m, i) => `<span class="${i === modes.length - 1 ? 'more' : ''}">${m}</span>`).join('')}
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="ap-close ap-rev">
      <div class="ap-wrap ap-close-in">
        <div class="ap-close-star" aria-hidden="true">${starSvg(54)}</div>
        <h2 class="ap-h2 center">Bereit fürs Oche?</h2>
        <p class="ap-close-p">Teste alle Funktionen sofort im Demo-Modus mit einem ganzen Jahr Beispielspielen – oder starte kostenlos mit deiner E-Mail und synchronisiere alle Geräte. Ohne Werbung, ohne Weitergabe deiner Daten.</p>
        <div class="ap-actions">
          <button class="ap-btn-primary" data-act="simUser">Live-Demo starten</button>
          <button class="ap-link-cta" data-act="promoLogin">Kostenloses Konto anlegen <span aria-hidden="true">›</span></button>
        </div>
      </div>
    </section>

    <footer class="ap-foot">
      <div class="ap-wrap ap-foot-in">
        <span class="ap-foot-copy">${starSvg(12)} DartVader</span>
        <div class="ap-foot-links">
          <button data-act="legal" data-v="impressum">Impressum</button>
          <button data-act="legal" data-v="datenschutz">Datenschutz</button>
          <button data-act="lang" data-v="${lang === 'en' ? 'de' : 'en'}">${lang === 'en' ? 'Deutsch' : 'English'}</button>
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
