/* Dartvader Marketing-Website (dartvader.pro) – leichtgewichtige Hydrierung & Interaktion.
   Lädt keine App-Engine (kein store.js, sync.js oder main.js). */
import { metalBadge } from '../js/ui/svg.js';
import { metal501, metalLight } from '../js/ui/metal501.js';
import { cricketArt, bracketArt, micArt, personArt, titanDefs, metalBoard } from '../js/ui/titanart.js';
import { heatBoard } from '../js/ui/board.js';
import { animPauseScan } from '../js/ui/animpause.js';

const STAR_D = 'M100 8 C103 70 130 97 192 100 C130 103 103 130 100 192 C97 130 70 103 8 100 C70 97 97 70 100 8Z';

const DEMO_RATIO = {
  D16: 1.75, D20: 1.45, D8: 1.35, D10: 1.15, D4: 1.05, D12: 0.95, D18: 0.9,
  D2: 0.85, D6: 0.75, D14: 0.7, D1: 0.6, D9: 0.55, D5: 0.6, D19: 0.65,
  D3: 0.5, D17: 0.55, D11: 0.5, D13: 0.45, D7: 0.5, D15: 0.48, Bull: 0.8,
};
const DEMO_FIELDS = Object.fromEntries(Object.keys(DEMO_RATIO).map((k) => [k, { attempts: 60, hits: 20 }]));
const DEMO_RATING = Object.fromEntries(Object.entries(DEMO_RATIO).map(([k, ratio]) => [k, { ratio, top: k === 'D16' ? 1 : 0 }]));

/** Reihenfolge der Partyspiel-Abzeichen (Namen stehen schon übersetzt im HTML) */
const PARTY_IDS = ['cricket', 'shanghai', 'killer', 'football', 'bobs27', 'atc'];

/** 3D-Chromstern mit 18 Tiefen-Lagen */
function star3d() {
  const layers = Array.from({ length: 18 }, (_, i) => {
    const z = (i - 17) * 1.1;
    const front = i === 17;
    const shade = Math.round(34 + i * 6);
    return `<svg class="st3-l ${front ? 'front' : ''}" viewBox="0 0 200 200" style="transform:translateZ(${z.toFixed(1)}px)">${
      front ? '<use href="#st3Front"/>' : `<path d="${STAR_D}" fill="rgb(${shade},${shade},${shade + 4})"/>`
    }</svg>`;
  }).join('');
  return `<div class="st3" role="img" aria-label="Dartvader-Stern"><svg width="0" height="0" class="st3-defs" aria-hidden="true"><defs>
    <linearGradient id="st3G" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#e6e9ee"/><stop offset=".4" stop-color="#9aa0a8"/><stop offset=".5" stop-color="#fbfcfd"/><stop offset=".62" stop-color="#7d838d"/><stop offset=".8" stop-color="#dfe3e8"/><stop offset="1" stop-color="#5e636c"/></linearGradient>
    <radialGradient id="st3H" cx=".38" cy=".32" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    ${titanDefs('st3T', { k: 1.4, y0: 8, y1: 192, lx: 100, ly: -40, lz: 110 })}
    <g id="st3Front"><path d="${STAR_D}" fill="url(#st3TG)" filter="url(#st3TF)"/><path d="${STAR_D}" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width=".8"/></g></defs></svg>
    <div class="st3-spin">${layers}</div></div>`;
}


/** Mikrofon leicht lebendig: Licht gleitet über den Korb, schwebt leicht (still bei reduzierter Bewegung) */
function micLive() {
  const shine = `<defs><linearGradient id="micSh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <g clip-path="url(#tiMicC)"><rect class="mic-sh" x="40" y="-30" width="80" height="34" fill="url(#micSh)" style="mix-blend-mode:overlay"/></g></svg>`;
  // 3D wie der Stern: Schichten der Silhouette hintereinander (translateZ), vorne das Titan-Mikro
  const shape = (c) => `<path d="M24 98 V112 a56 56 0 0 0 112 0 V98" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"/>
    <path d="M80 170 V208 M48 214 H112" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/>
    <rect x="44" y="10" width="72" height="126" rx="36" fill="${c}"/><rect x="40" y="70" width="80" height="14" rx="4" fill="${c}"/>`;
  const N = 14, layers = Array.from({ length: N - 1 }, (_, i) => {
    const g = Math.round(22 + i * 7);
    return `<svg class="mic-l${i === 0 ? ' back' : ''}" viewBox="0 0 160 240" style="transform:translateZ(${((i - (N - 1)) * 1.3).toFixed(1)}px)">${shape(`rgb(${g},${g},${g + 4})`)}</svg>`;
  }).join('');
  return `<span class="mic-3d"><span class="mic-body">${layers}<span class="mic-l front">${micArt().replace(/<\/svg>$/, shine)}</span></span></span>`;
}

/* ---------- Spiel gegen Freunde: beide starten bei 501, abwechselnd geht die Zahl runter, DU checkt 116 aus, dann von vorn ---------- */
let duelTimer = 0;
function initDuel(root, reduced) {
  clearTimeout(duelTimer);
  const cards = [...root.querySelectorAll('.dvf-board2 .dvf-pl')];
  const nums = cards.map((c) => c.querySelector('.dvf-pr'));
  if (cards.length !== 2 || nums.some((n) => !n) || reduced) return;
  const TURNS = [100, 81, 140, 100, 60, 45, 85, 140, 116]; // DU 100·140·60·85·116 = 501, MAX bleibt auf 135
  const rest = [501, 501];
  let t = 0, seen = false;
  const show = (i, v) => { nums[i].textContent = String(v); nums[i].dataset.n = String(v); };
  const active = (i) => cards.forEach((c, k) => c.classList.toggle('on', k === i));
  const count = (i, from, to, ms = 650) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms), e = 1 - (1 - k) ** 3;
      show(i, Math.round(from + (to - from) * e));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const reset = () => { rest[0] = rest[1] = 501; t = 0; show(0, 501); show(1, 501); active(0); };
  const next = () => {
    if (!seen || document.hidden) { duelTimer = setTimeout(next, 600); return; }
    if (t >= TURNS.length) { reset(); duelTimer = setTimeout(next, 1400); return; }
    const i = t % 2, from = rest[i];
    rest[i] -= TURNS[t++];
    count(i, from, rest[i]);
    duelTimer = setTimeout(() => {
      if (rest[i] === 0) { duelTimer = setTimeout(next, 2600); return; } // ausgecheckt: kurz stehen lassen
      active(1 - i); duelTimer = setTimeout(next, 1100);
    }, 750);
  };
  reset();
  new IntersectionObserver((es) => { seen = es.some((e) => e.isIntersecting); }, { threshold: 0.4 }).observe(cards[0].parentElement);
  duelTimer = setTimeout(next, 900);
}

/** SVG-Slots im statischen HTML mit den dynamischen Grafiken befüllen */
function hydrateSlots(root) {
  const put = (slot, html) => {
    const el = root.querySelector(`[data-slot="${slot}"]`);
    if (el) el.innerHTML = html;
  };
  put('star3d', star3d());
  put('mode-cricket', cricketArt());
  put('mode-501', metal501(''));
  put('mode-bracket', bracketArt());
  put('heatmap', metalBoard(heatBoard(DEMO_FIELDS, null, DEMO_RATING)));
  root.querySelectorAll('[data-slot="party-badges"] .dvf-pt-ic').forEach((el, i) => { if (PARTY_IDS[i]) el.outerHTML = metalBadge(PARTY_IDS[i], 96); });
  put('mic', micLive());
  put('av1', personArt('avA'));
  put('av2', personArt('avB'));
}

/* Sprache: der Server liefert die Seite schon fertig übersetzt (shared/site-i18n.js) – erst bei bewusstem Klick
   auf eine Sprachwahl merken (Zero-Storage beim passiven Erstbesuch nach § 25 TDDDG). */
const PAGE_LANG = ['de', 'en', 'nl'].includes(document.documentElement.lang) ? document.documentElement.lang : 'en';
const COOKIE_SEC = location.protocol === 'https:' ? '; Secure' : '';

function getCookie(name) {
  const m = new RegExp(`(?:^|;\\s*)${name}=([^;]*)`).exec(document.cookie || '');
  return m ? decodeURIComponent(m[1]) : null;
}

function setCookie(name, val, maxAgeSec) {
  document.cookie = `${name}=${encodeURIComponent(val)}; Max-Age=${maxAgeSec}; Path=/; SameSite=Lax${COOKIE_SEC}`;
}

function clearCookie(name) {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${COOKIE_SEC}`;
}

function rememberLang(lang) {
  try {
    localStorage.setItem('darts.lang', lang);
    localStorage.setItem('darts.langPick', String(Date.now())); // bewusste Wahl (Flagge/Fußzeile) → die App übernimmt sie beim nächsten Start
  } catch { /* ignore */ }
  setCookie('dv_lang', lang, 31536000);
}

/* ---------- First-Party-Webanalyse (nur nach ausdrücklicher Cookie-Einwilligung dv_consent=stats) ---------- */
const CONSENT_TTL = 180 * 86400;
let trackingStarted = false;
let sectionObs = null;

function makeVisitorId() {
  if (typeof crypto?.randomUUID === 'function') return crypto.randomUUID().replace(/-/g, '');
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function getDeviceClass() {
  const w = window.innerWidth || 1280;
  return w <= 600 ? 'mobile' : w <= 1024 ? 'tablet' : 'desktop';
}

function sendEvent(ev, extra = {}, beacon = false) {
  if (getCookie('dv_consent') !== 'stats' || !getCookie('dv_aid')) return;
  const path = ['/de/', '/en/', '/nl/', '/'].includes(location.pathname) ? location.pathname : `/${PAGE_LANG}/`;
  const payload = JSON.stringify({ ev, path, lang: PAGE_LANG, device: getDeviceClass(), ...extra });
  try {
    if (beacon && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon('/api/analytics', new Blob([payload], { type: 'application/json' }));
      return;
    }
    fetch('/api/analytics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
  } catch { /* ignore */ }
}

function startTracking(root) {
  if (trackingStarted || getCookie('dv_consent') !== 'stats') return;
  if (!getCookie('dv_aid')) setCookie('dv_aid', makeVisitorId(), CONSENT_TTL);
  trackingStarted = true;

  // Seitenaufrufe zählt der Server bereits cookiefrei beim Laden – hier nur Interaktionen & Scroll-Abschnitte
  if (typeof IntersectionObserver !== 'undefined') {
    const seen = new Set();
    sectionObs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const name = e.target.id.replace(/^pr-/, '');
        if (!name || seen.has(name)) continue;
        seen.add(name);
        sendEvent('section', { target: name });
        sectionObs?.unobserve(e.target);
      }
    }, { threshold: 0.4 });
    root.querySelectorAll('#pr-modes, #pr-stats, #pr-features, #pr-faq').forEach((el) => sectionObs.observe(el));
  }
}

function stopTracking() {
  sectionObs?.disconnect();
  sectionObs = null;
  trackingStarted = false;
  clearCookie('dv_aid');
}

function initConsent(root, reduced) {
  const box = document.getElementById('dv-cookie');
  if (!box) return { open: () => {}, close: () => {}, apply: () => {} };
  const btns = [...box.querySelectorAll('[data-act="consent"]')];
  let closeTimer = 0;

  const syncPressed = () => {
    const cur = getCookie('dv_consent');
    box.dataset.decided = cur ? '1' : '0';
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === cur)));
  };

  const syncHeight = () => {
    if (box.hidden) return;
    const h = Math.ceil(box.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty('--ck-h', `${h}px`);
  };

  const open = (focus) => {
    clearTimeout(closeTimer);
    box.classList.remove('is-closing');
    syncPressed();
    box.hidden = false;
    syncHeight();
    document.documentElement.classList.add('ck-open');
    requestAnimationFrame(syncHeight);
    if (focus) btns[0]?.focus();
  };

  const close = () => {
    if (box.hidden || box.classList.contains('is-closing')) return;
    document.documentElement.classList.remove('ck-open');
    document.documentElement.style.removeProperty('--ck-h');
    if (reduced) {
      box.hidden = true;
      return;
    }
    box.classList.add('is-closing');
    closeTimer = setTimeout(() => {
      box.hidden = true;
      box.classList.remove('is-closing');
    }, 220);
  };

  const apply = (val) => {
    setCookie('dv_consent', val, CONSENT_TTL);
    syncPressed();
    close();
    if (val === 'stats') {
      if (!getCookie('dv_aid')) setCookie('dv_aid', makeVisitorId(), CONSENT_TTL);
      startTracking(root);
    } else {
      stopTracking();
    }
  };

  const cur = getCookie('dv_consent');
  if (cur === 'stats') startTracking(root);
  else if (cur !== 'essential') setTimeout(() => { if (!getCookie('dv_consent')) open(false); }, 450);

  return { open, close, apply, syncHeight, box };
}


/* ---------- Scroll-Reveal & 3D-Mausneigung ---------- */
let revObs = null;
const tilted = new WeakSet();

function initRevealAndTilt(root, reduced) {
  const stage = root.querySelector('.dvm-stage');
  if (stage && !reduced && !tilted.has(stage) && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
    tilted.add(stage);
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      stage.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      stage.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    stage.addEventListener('pointerleave', () => {
      stage.style.setProperty('--mx', '0');
      stage.style.setProperty('--my', '0');
    });
  }

  revObs?.disconnect();
  revObs = null;
  const els = root.querySelectorAll('.ap-rev');
  if (!els.length) return;
  if (reduced || typeof IntersectionObserver === 'undefined') {
    els.forEach((el) => el.classList.add('in'));
    return;
  }
  // Handy: saubere Übergänge – immer nur EIN Abschnitt ist sichtbar: der, der gerade die Bildschirmmitte kreuzt (sonst der nächstgelegene).
  // Der vorige blendet aus, bevor der nächste erscheint; der Hero-Schriftzug zählt als erster Abschnitt.
  if (window.matchMedia('(max-width: 600px)').matches) {
    const items = [...root.querySelectorAll('.ap-out'), ...els];
    let raf = 0;
    let cur = null;
    const pick = () => {
      raf = 0;
      // Gewählt wird der Abschnitt mit dem größten sichtbaren Teil im Bildschirm – sobald der nächste mehr Platz einnimmt als der
      // vorige, wechselt es. So steht nie ein leerer Bildschirm da (vorher: erst, wenn der nächste die Mitte erreichte).
      const vh = window.innerHeight;
      let best = null, bestV = 0;
      for (const el of items) {
        const r = el.getBoundingClientRect();
        let v = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        if (el === cur) v += vh * 0.06; // kleine Hysterese gegen Flackern an der Grenze
        if (v > bestV) { bestV = v; best = el; }
      }
      if (!best) return;
      cur = best;
      for (const el of items) {
        const on = el === best;
        if (el.classList.contains('ap-out')) el.classList.toggle('gone', !on); else el.classList.toggle('in', on);
      }
    };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(pick); }, { passive: true });
    pick();
    return;
  }
  revObs = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        revObs?.unobserve(e.target);
      }
    }
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  const vh = window.innerHeight || 900;
  els.forEach((el) => {
    if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add('in');
    else revObs.observe(el);
  });
}

/* ---------- Partyspiele als Walze wie in der App: mittlere Kachel groß, Nachbarn klein und blass, dreht alle 2,6 s weiter ---------- */
let carTimer = 0;
function initPartyCar(root, reduced) {
  clearInterval(carTimer);
  const items = [...root.querySelectorAll('.dvf-car .dvf-pt')];
  if (items.length < 3 || reduced) return;
  const n = items.length;
  let c = 0;
  const place = () => items.forEach((el, i) => {
    let o = (i - c + n) % n;
    if (o > n / 2) o -= n;
    el.dataset.o = String(o);
  });
  place();
  carTimer = setInterval(() => { if (!document.hidden) { c = (c + 1) % n; place(); } }, 2600);
}

/* ---------- Hero füllt die Fläche: Schriftgröße aus Breite UND Höhe (Handy 4 Zeilen, breit 2) ---------- */
const textW = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
function fitHero(root) {
  const h = root.querySelector('.dvh-word'), sec = root.querySelector('.dvh');
  if (!h || !sec) return;
  const phone = window.matchMedia('(max-width: 600px)').matches;
  const big = h.dataset.big === '1'; // Englisch „Throw like a / pro.“: Schriftblock, beide Zeilen exakt gleich breit, „pro.“ riesig
  const lines = [...h.querySelectorAll('.dvh-t')];
  h.style.setProperty('--hfs', '100px'); h.style.setProperty('--hfs2', '100px');
  const cs = getComputedStyle(sec), gap = parseFloat(getComputedStyle(h).rowGap) || 0;
  const avail = sec.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - gap - 24;
  const W = h.clientWidth * (phone ? 0.92 : 0.9);
  if (big && lines.length > 1) {
    const top = textW(lines[0]), bot = textW(lines[lines.length - 1]);
    if (!top || !bot) return;
    let f2 = (100 * W) / bot, f = (100 * W) / top; // gleiche Breite
    const need = f * 1.06 + f2 * 1.16; // Unterlänge des p mit einrechnen
    if (need > avail) { const k = avail / need; f *= k; f2 *= k; }
    h.style.setProperty('--hfs', `${Math.max(20, f).toFixed(1)}px`);
    h.style.setProperty('--hfs2', `${Math.max(40, Math.min(f2, 640)).toFixed(1)}px`);
  } else {
    h.style.removeProperty('--hfs2');
    const parts = lines.flatMap((l) => (phone ? [...l.querySelectorAll('.dvh-w')].filter((w) => w.textContent.trim()) : [l]));
    const widest = Math.max(...parts.map(textW));
    if (!widest) return;
    let f = (100 * W) / widest;
    const need = f * parts.length * 1.04;
    if (need > avail) f *= avail / need;
    h.style.setProperty('--hfs', `${Math.max(40, Math.min(f, 380)).toFixed(1)}px`);
  }
  // Stern genau in die Lücke vor der großen Zeile (sonst sitzt er bei ungleichen Zeilen im „pro.“)
  const mid = h.closest('.dvh-mid'), lns = h.querySelectorAll('.dvh-ln');
  if (big && mid && lns.length > 1) {
    const m = mid.getBoundingClientRect(), a = lns[lns.length - 2].getBoundingClientRect(), b = lns[lns.length - 1].getBoundingClientRect();
    // sichtbar: Grundlinie oben (Zeile hat keine Unterlängen) bis Oberkante der Kleinbuchstaben von „pro.“ (keine Oberlängen)
    const f1 = parseFloat(getComputedStyle(lines[0]).fontSize), f2 = parseFloat(getComputedStyle(lines[lines.length - 1]).fontSize);
    const y1 = a.bottom - 0.22 * f1, y2 = b.top + 0.3 * f2;
    mid.style.setProperty('--stary', `${((y1 + y2) / 2 - m.top).toFixed(1)}px`);
  } else mid?.style.removeProperty('--stary');
}

/* ---------- Nie zwei „Spielen“ gleichzeitig: Knopf in der Leiste weg, solange einer auf der Seite zu sehen ist ---------- */
let ctaObs = null;
function initCtaGuard(root) {
  ctaObs?.disconnect();
  if (typeof IntersectionObserver === 'undefined') return;
  const vis = new Set();
  ctaObs = new IntersectionObserver((es) => {
    for (const e of es) { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target); }
    root.classList.toggle('cta-vis', vis.size > 0);
  });
  root.querySelectorAll('.dvh-cta, .ap-t-close .ap-pill').forEach((el) => ctaObs.observe(el));
}

/* ---------- Boot ---------- */
function boot() {
  const root = document.getElementById('site-root');
  if (!root) return;

  const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  hydrateSlots(root);
  const consent = initConsent(root, reduced);
  fitHero(root);
  initCtaGuard(root);
  // Ab und zu Bordeaux im Text: letztes Wort der markierten Überschriften („Caller“, „Freunde“), Satzzeichen bleibt Titan
  root.querySelectorAll('[data-red="last"]').forEach((h) => {
    const m = h.textContent.match(/^(.*\s)(\S+?)([.!?]?)$/s);
    if (!m) return;
    h.textContent = m[1];
    const em = document.createElement('em'); em.className = 'ap-red'; em.textContent = m[2];
    h.append(em, m[3]);
  });
  initPartyCar(root, reduced);
  initDuel(root, reduced);
  initRevealAndTilt(root, reduced);
  metalLight(reduced);
  animPauseScan();

  // Hero bei Breitenwechsel neu einpassen (Safari meldet beim Scrollen durch die Adressleiste ständig resize – nur Breite zählt)
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth !== lastW) {
      lastW = window.innerWidth;
      fitHero(root);
      consent.syncHeight?.();
    }
  });
  document.fonts?.ready?.then(() => { fitHero(root); consent.syncHeight?.(); });

  // Zentrale Klick-Delegation
  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const track = target.closest('[data-track]');
    if (track) {
      const [ev, name] = (track.getAttribute('data-track') || '').split(':');
      if (ev && name) sendEvent(ev, { target: name }, true);
    }

    const btn = target.closest('[data-act]');
    if (!btn) {
      if (consent.box && !consent.box.hidden && getCookie('dv_consent') && !target.closest('#dv-cookie')) {
        consent.close();
      }
      return;
    }
    const act = btn.getAttribute('data-act');

    if (act === 'lang') {
      // echter Link auf /de/ /en/ /nl/ – bewusste Wahl merken (Cookie für / + App), der Browser lädt die Seite
      const next = btn.getAttribute('data-v');
      if (['de', 'en', 'nl'].includes(next)) {
        sendEvent('lang', { target: next }, true);
        rememberLang(next);
      }
    } else if (act === 'promoJump') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    } else if (act === 'consent') {
      const choice = btn.getAttribute('data-v') === 'stats' ? 'stats' : 'essential';
      consent.apply(choice);
    } else if (act === 'cookieSettings') {
      consent.open(true);
    } else if (act === 'cookieClose') {
      consent.close();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && consent.box && !consent.box.hidden && getCookie('dv_consent')) {
      consent.close();
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
