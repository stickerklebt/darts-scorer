/* Startseite (dartvader.pro) in mehreren Sprachen – der Server füllt die Vorlage site/index.html damit, bevor er sie ausliefert.
   So sehen Besucher, Google und Social-Crawler sofort fertigen Text in ihrer Sprache (kein Umschalten im Browser, kein Flackern).
   Neue Texte auf der Startseite: Platzhalter {{schlüssel}} in site/index.html + Eintrag hier in ALLEN Sprachen (Test prüft das).
   Rein, ohne DOM – wird vom Server (server/src/static.js) und von Tests benutzt. */
import { legalContent, legalHref, contactHref } from './legal-data.js';

export const SITE_LANGS = ['de', 'en', 'nl'];
export const SITE_DEFAULT = 'en';
export const SITE_URL = 'https://dartvader.pro';
const LOCALE = { de: 'de_DE', en: 'en_US', nl: 'nl_NL' };

/** Sprache aus dem Accept-Language-Header (q-Werte beachtet, nur die Hauptsprache zählt). Unbekannt → Englisch. */
export function pickLang(header) {
  if (typeof header !== 'string' || !header) return SITE_DEFAULT;
  const opts = header.split(',').map((part, i) => {
    const [tag, ...params] = part.trim().toLowerCase().split(';');
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const qv = q ? Number(q.slice(2)) : 1;
    return { lang: tag.split('-')[0], q: Number.isFinite(qv) ? qv : 0, i };
  }).filter((o) => o.lang && o.q > 0).sort((a, b) => b.q - a.q || a.i - b.i);
  return opts.find((o) => SITE_LANGS.includes(o.lang))?.lang || SITE_DEFAULT;
}

/** Sprache aus dem Cookie dv_lang (gesetzt beim Sprachwechsel in der Fußzeile), sonst null */
export function cookieLang(cookie) {
  const m = /(?:^|;\s*)dv_lang=([a-z]{2})/.exec(cookie || '');
  return m && SITE_LANGS.includes(m[1]) ? m[1] : null;
}

/* Die Texte. Je Schlüssel alle Sprachen. */
export const T = {
  'meta.title': {
    de: 'Dartvader – kostenloser Darts-Scorer mit Statistiken & Checkout-Wegen',
    en: 'Dartvader – Free Darts Scorer App with Stats & Checkout Suggestions',
    nl: 'Dartvader – gratis darts scorer met statistieken & uitgooiroutes',
  },
  'meta.desc': {
    de: 'Kostenloser Darts-Scorer im Browser: 501 mit Checkout-Wegen, Quote für jedes Doppel, Average und First 9, Bots, Turniere und 30+ Partyspiele. Werbefrei, ohne Installation.',
    en: 'Free darts scorer app in your browser: 501 with checkout suggestions, your hit rate on every double, 3-dart and first-9 averages, bots, tournaments and 30+ party games. No ads, nothing to install.',
    nl: 'Gratis darts scorer in je browser: 501 met uitgooiroutes, je percentage op elke dubbel, gemiddelde en first 9, bots, toernooien en 30+ partyspellen. Zonder reclame, zonder installatie.',
  },
  'og.title': {
    de: 'Dartvader – Darts auf Profi-Niveau. Kostenlos im Browser.',
    en: 'Dartvader – Throw like a pro. Free in your browser.',
    nl: 'Dartvader – Darts op profniveau. Gratis in je browser.',
  },
  'og.desc': {
    de: 'Darts-Scorer mit Profi-Statistiken, 501, Bots, Turnieren und 30+ Partyspielen. Kostenlos und werbefrei.',
    en: 'Darts scorer with pro-level stats, 501, bots, tournaments and 30+ party games. Free, with no ads.',
    nl: 'Darts scorer met profstatistieken, 501, bots, toernooien en 30+ partyspellen. Gratis en zonder reclame.',
  },
  'og.image.alt': {
    de: 'Dartvader – kostenloser Darts-Scorer im Browser mit 501, Doppel-Heatmap, Bots, Turnieren und 30+ Partyspielen',
    en: 'Dartvader – free darts scorer in your browser with 501, double heatmap, bots, tournaments and 30+ party games',
    nl: 'Dartvader – gratis darts scorer in je browser met 501, dubbel-heatmap, bots, toernooien en 30+ partyspellen',
  },
  'app.name': { de: 'Dartvader – Darts-Scorer', en: 'Dartvader – Darts Scorer', nl: 'Dartvader – darts scorer' },

  'nav.aria': { de: 'Hauptnavigation', en: 'Main navigation', nl: 'Hoofdnavigatie' },
  'nav.play': { de: 'Spielen', en: 'Play', nl: 'Spelen' },
  'cta.play': { de: 'Jetzt spielen', en: 'Play now', nl: 'Nu spelen' },
  'cta.demo': { de: 'Ohne Konto testen', en: 'Try without account', nl: 'Test zonder account' },
  'cta.demo.short': { de: 'Demo', en: 'Demo', nl: 'Demo' },
  'foot.demo': { de: 'Live-Demo', en: 'Live demo', nl: 'Live demo' },
  'star.aria': { de: 'Dartvader-Stern', en: 'Dartvader star', nl: 'Dartvader-ster' },

  // Hero: vier Wörter (Handy je Zeile eins, breit zwei Zeilen). sep = Leerzeichen zwischen w3 und w4 (bei „Profi-Niveau“ keins).
  'hero.full': { de: 'Darts auf Profi-Niveau.', en: 'Throw like a pro.', nl: 'Darts op profniveau.' },
  'hero.w1': { de: 'Darts', en: 'Throw', nl: 'Darts' },
  'hero.w2': { de: 'auf', en: 'like a', nl: 'op' },
  'hero.w3': { de: 'Profi-', en: 'pro.', nl: 'prof-' },
  'hero.sep': { de: '', en: '', nl: '' },
  'hero.w4': { de: 'Niveau.', en: '', nl: 'niveau.' },
  // Englisch: „Throw like a pro.“ – „pro.“ allein in der letzten Zeile und so groß, wie die Fläche erlaubt (data-big, fitHero in site.js)
  'hero.big': { de: '', en: '1', nl: '' },

  // Kleine Zeile über Überschriften: für wen der Abschnitt ist
  'kick.party': { de: 'Zuhause & Party', en: 'Home & parties', nl: 'Thuis & feest' },
  'kick.club': { de: 'Vereine & Turniere', en: 'Clubs & tournaments', nl: 'Clubs & toernooien' },

  'modes.h1': { de: 'Alle Modi.', en: 'Every game.', nl: 'Alle spellen.' },
  'modes.h2': { de: 'Sofort spielbar.', en: 'Ready to play.', nl: 'Direct speelbaar.' },
  'modes.cricket': { de: 'Cricket spielen', en: 'Play Cricket', nl: 'Cricket spelen' },
  'modes.501': { de: '501 spielen', en: 'Play 501', nl: '501 spelen' },
  'modes.tour': { de: 'Turniere spielen', en: 'Play tournaments', nl: 'Toernooien spelen' },
  'modes.sub': {
    de: 'Von schnellen Partyspielen über klassisches 501 bis zu kompletten 32er-Turnieren für Vereine – der kostenlose Darts-Scorer für jedes Board.',
    en: 'From quick party games to classic 501 and full 32-player knockout tournaments – the free darts scorer for every board.',
    nl: 'Van snelle partyspellen via klassiek 501 tot complete clubtoernooien met 32 spelers – de gratis darts scorer voor elk bord.',
  },

  // Statistik-Überschrift in drei Zeilen: „Deine Quote / für jedes / Doppel“ – b2 und c sind bordeaux.
  'stats.a': { de: 'Deine Quote', en: 'Your hit rate', nl: 'Jouw score' },
  'stats.b1': { de: 'für', en: 'on', nl: 'op' },
  'stats.b2': { de: 'jedes', en: 'every', nl: 'elke' },
  'stats.c': { de: 'Doppel', en: 'double', nl: 'dubbel' },
  'stats.more': {
    de: 'Dazu Average, First 9, Checkout-Quote und viele weitere Statistiken.',
    en: 'Plus 3-dart average, first 9, checkout percentage and more.',
    nl: 'Plus gemiddelde, first 9, uitgooipercentage en nog veel meer statistieken.',
  },

  'f.party.h': { de: '30+ Partyspiele.', en: '30+ party games.', nl: '30+ partyspellen.' },
  'f.party.p': {
    de: 'Cricket, Shanghai, Killer, Fußball, Bob’s 27 und mehr – alles direkt spielbar.',
    en: 'Cricket, Shanghai, Killer, Football, Bob’s 27 and more – all ready to play.',
    nl: 'Cricket, Shanghai, Killer, Voetbal, Bob’s 27 en meer – allemaal direct speelbaar.',
  },
  'f.party.football': { de: 'Fußball', en: 'Football', nl: 'Voetbal' },
  'f.caller.h': { de: 'Sei dein eigener Caller.', en: 'Be your own caller.', nl: 'Wees je eigen caller.' },
  'f.caller.p': {
    de: 'Nimm deine eigenen Ansagen auf – deine Stimme ruft deine Aufnahmen an, bis hin zur 180.',
    en: 'Record your own calls – hear your voice announce your scores, right up to the 180.',
    nl: 'Neem je eigen calls op – jouw stem roept je scores om, tot en met de 180.',
  },
  'f.friends.h': { de: 'Spiel gegen Freunde.', en: 'Take on your friends.', nl: 'Speel tegen vrienden.' },
  'f.friends.p': {
    de: 'Fordere Freunde online heraus – jeder an seinem Board, die App zählt live mit.',
    en: 'Play your friends online – each at your own board, scored live.',
    nl: 'Daag vrienden online uit – ieder aan zijn eigen bord, de app telt live mee.',
  },
  'f.friends.you': { de: 'DU', en: 'YOU', nl: 'JIJ' },
  'f.friends.l1': { de: '2 Legs · Ø 74,2', en: '2 legs · avg 74.2', nl: '2 legs · gem. 74,2' },
  'f.friends.l2': { de: '1 Leg · Ø 68,5', en: '1 leg · avg 68.5', nl: '1 leg · gem. 68,5' },

  'faq.h': { de: 'Kurz gefragt.', en: 'Good to know.', nl: 'Kort gevraagd.' },
  'faq.1.q': { de: 'Ist Dartvader kostenlos?', en: 'Is Dartvader free?', nl: 'Is Dartvader gratis?' },
  'faq.1.a': {
    de: 'Ja. Alle Spielmodi und Statistiken sind kostenlos und werbefrei.',
    en: 'Yes. Every game mode and every stat is free, with no ads.',
    nl: 'Ja. Alle spellen en statistieken zijn gratis en zonder reclame.',
  },
  'faq.2.q': { de: 'Wie trage ich meine Würfe ein?', en: 'How do I enter my scores?', nl: 'Hoe voer ik mijn worpen in?' },
  'faq.2.a': {
    de: 'Die Summe der Aufnahme über das Zahlenfeld, jeden Dart einzeln auf der Dartscheibe oder einfach per Sprache.',
    en: 'Type in the total for each visit, tap every dart on the board, or simply call your score out loud.',
    nl: 'Tik de score van je beurt in, tik elke pijl aan op het bord of spreek je score gewoon uit.',
  },
  'faq.3.q': { de: 'Auf welchen Geräten läuft es?', en: 'Which devices does it run on?', nl: 'Op welke apparaten werkt het?' },
  'faq.3.a': {
    de: 'Im Browser auf iPhone, iPad, Android, Mac und PC – ohne Installation. Auf dem Home-Bildschirm läuft es wie eine App.',
    en: 'In the browser on iPhone, iPad, Android, Mac and PC – nothing to install. Add it to your home screen and it works like an app.',
    nl: 'In de browser op iPhone, iPad, Android, Mac en pc – zonder installatie. Op je beginscherm werkt het als een app.',
  },
  'faq.4.q': { de: 'Was kann der Darts-Scorer?', en: 'What does the darts scorer do?', nl: 'Wat kan de darts scorer?' },
  'faq.4.a': {
    de: '501 und X01 mit Checkout-Hilfe, Cricket, über 30 Partyspiele, Bots als Gegner, Turniere mit 32 Spielern und Spiele gegen Freunde.',
    en: '501 and other X01 games with checkout suggestions, Cricket, over 30 party games, bots to play against, 32-player tournaments and matches against your friends.',
    nl: '501 en X01 met uitgooi-hulp, Cricket, meer dan 30 partyspellen, bots als tegenstander, toernooien met 32 spelers en potjes tegen vrienden.',
  },

  'close.h': { de: 'Kostenlos. Werbefrei.', en: 'Free. No ads.', nl: 'Gratis. Zonder reclame.' },
  'close.sub': { de: 'Ein Konto, alle Geräte.', en: 'One account, every device.', nl: 'Eén account, al je apparaten.' },

  'foot.desc': {
    de: 'Darts-Scorer im Browser mit Statistiken, Bots, Turnieren und über 30 Partyspielen. Kostenlos & werbefrei.',
    en: 'Browser-based darts scorer with stats, bots, tournaments and over 30 party games. Free, with no ads.',
    nl: 'Darts scorer in de browser met statistieken, bots, toernooien en meer dan 30 partyspellen. Gratis & zonder reclame.',
  },
  'foot.top': { de: 'Nach oben', en: 'Back to top', nl: 'Naar boven' },
  'foot.insta.aria': { de: 'Dartvader auf Instagram', en: 'Dartvader on Instagram', nl: 'Dartvader op Instagram' },
  'foot.product': { de: 'Produkt', en: 'Product', nl: 'Product' },
  'foot.modes': { de: 'Spielmodi', en: 'Game modes', nl: 'Spelmodi' },
  'foot.stats': { de: 'Statistiken', en: 'Statistics', nl: 'Statistieken' },
  'foot.features': { de: 'Funktionen', en: 'Features', nl: 'Functies' },
  'foot.faq': { de: 'Häufige Fragen', en: 'FAQ', nl: 'Veelgestelde vragen' },
  'foot.lang': { de: 'Sprache', en: 'Language', nl: 'Taal' },
  'foot.legal': { de: 'Rechtliches', en: 'Legal', nl: 'Juridisch' },
  'foot.imprint': { de: 'Impressum', en: 'Legal notice', nl: 'Colofon' },
  'foot.privacy': { de: 'Datenschutz', en: 'Privacy policy', nl: 'Privacy' },
  'foot.terms': { de: 'Nutzungsbedingungen', en: 'Terms of use', nl: 'Gebruiksvoorwaarden' },
  'foot.contact': { de: 'Kontakt', en: 'Contact', nl: 'Contact' },
  'foot.cookies': { de: 'Cookie-Einstellungen', en: 'Cookie settings', nl: 'Cookie-instellingen' },
  'foot.rights': { de: '© 2026 Dartvader. Alle Rechte vorbehalten.', en: '© 2026 Dartvader. All rights reserved.', nl: '© 2026 Dartvader. Alle rechten voorbehouden.' },

  'ck.aria': { de: 'Cookie-Einstellungen', en: 'Cookie settings', nl: 'Cookie-instellingen' },
  'ck.title': { de: 'Cookies & Statistik', en: 'Cookies & stats', nl: 'Cookies & statistieken' },
  'ck.text': {
    de: 'Wir messen anonyme Seitenstatistiken auf unserem eigenen Server – ohne Werbung und ohne Weitergabe an Dritte.',
    en: 'We measure anonymous site stats on our own server – no ads, no third-party sharing.',
    nl: 'We meten anonieme websitestatistieken op onze eigen server – zonder reclame en zonder delen met derden.',
  },
  'ck.decline': { de: 'Ablehnen', en: 'Decline', nl: 'Weigeren' },
  'ck.allow': { de: 'Erlauben', en: 'Allow', nl: 'Toestaan' },
  'ck.short': { de: 'Ohne Werbung', en: 'No ads', nl: 'Geen reclame' },
  'ck.close': { de: 'Schließen', en: 'Close', nl: 'Sluiten' },
};

const LANG_NAME = { de: 'Deutsch', en: 'English', nl: 'Nederlands' };
const FAQ_N = [1, 2, 3, 4];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const pageUrl = (lang) => `${SITE_URL}/${lang}/`;

/** Text eines Schlüssels in der Sprache (fehlt er, Englisch) */
export function t(key, lang) {
  const e = T[key];
  if (!e) throw new Error(`site-i18n: unbekannter Schlüssel ${key}`);
  return e[lang] ?? e[SITE_DEFAULT];
}

const FEATURES = {
  de: [
    '501 und X01 mit Checkout-Wegen nach Lieblingsdoppel',
    'Doppel-Heatmap mit Quote für jedes Doppel (D1–D20 und Bull)',
    '3-Dart-Average, First-9-Average, Checkout-Quote und 180er-Statistik',
    'Eingabe per Zahlenfeld, Dartscheibe oder Sprache',
    'Eigener Caller mit selbst aufgenommenen Ansagen',
    'Bots in verschiedenen Spielstärken und 32er-Turniere',
    'Über 30 Partyspiele wie Cricket, Shanghai, Killer und Bob’s 27',
    'Online-Matches gegen Freunde auf getrennten Boards',
    'Kostenlos, werbefrei und ohne Installation als Web-App (PWA)',
  ],
  en: [
    '501 and X01 with checkout suggestions tailored to your favorite double',
    'Double hit-rate heatmap for every double (D1-D20 and Bull)',
    '3-dart average, first-9 average, checkout percentage and 180 stats',
    'Score entry via keypad, interactive dartboard or voice',
    'Custom voice caller with your own recorded score announcements',
    'AI bots across realistic averages and 32-player knockout tournaments',
    'Over 30 party games including Cricket, Shanghai, Killer and Bobs 27',
    'Live online matches against friends on separate boards',
    'Free, ad-free web app (PWA) with no installation required',
  ],
  nl: [
    '501 en X01 met uitgooiroutes op basis van je favoriete dubbel',
    'Dubbel-heatmap met percentage voor elke dubbel (D1-D20 en Bull)',
    '3-dart gemiddelde, first-9 gemiddelde, uitgooipercentage en 180-statistieken',
    'Score-invoer via toetsenbord, dartbord of spraak',
    'Eigen caller met zelf opgenomen omroepen',
    'Bots op realistisch niveau en toernooien met 32 spelers',
    'Meer dan 30 partyspellen zoals Cricket, Shanghai, Killer en Bobs 27',
    'Live online wedstrijden tegen vrienden op eigen borden',
    'Gratis, reclamevrije web-app (PWA) zonder installatie',
  ],
};

/** Strukturierte Daten für Suchmaschinen & KI-Systeme (WebApplication, FAQPage, Organization, WebSite) */
function jsonLd(lang) {
  const ogImg = `${SITE_URL}/dartvader-og.png`;
  const data = [
    {
      '@context': 'https://schema.org', '@type': 'WebApplication', '@id': `${SITE_URL}/#app`,
      name: 'Dartvader', alternateName: t('app.name', lang),
      url: pageUrl(lang), inLanguage: lang, availableLanguage: SITE_LANGS,
      applicationCategory: 'GameApplication', applicationSubCategory: 'Darts Scorer',
      operatingSystem: 'iOS, Android, Windows, macOS, Linux, Web',
      browserRequirements: 'HTML5', isAccessibleForFree: true,
      description: t('meta.desc', lang), image: ogImg, screenshot: ogImg,
      featureList: FEATURES[lang] || FEATURES[SITE_DEFAULT],
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR', availability: 'https://schema.org/InStock' },
      publisher: { '@id': `${SITE_URL}/#org` },
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${pageUrl(lang)}#faq`,
      url: pageUrl(lang), inLanguage: lang,
      mainEntity: FAQ_N.map((n) => ({ '@type': 'Question', name: t(`faq.${n}.q`, lang), acceptedAnswer: { '@type': 'Answer', text: t(`faq.${n}.a`, lang) } })),
    },
    {
      '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE_URL}/#org`,
      name: 'Dartvader', url: `${SITE_URL}/`,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/dartvader-512.png`, width: 512, height: 512 },
      sameAs: ['https://www.instagram.com/dartvader.pro'],
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: 'kontakt@dartvader.pro', availableLanguage: ['de', 'en'] },
    },
    {
      '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}/#website`,
      name: 'Dartvader', url: `${SITE_URL}/`, inLanguage: SITE_LANGS,
      publisher: { '@id': `${SITE_URL}/#org` },
    },
  ];
  // „<“ maskieren, damit kein Text den Block beenden kann
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Sprachabhängiger Kopf: Sprach-Alternativen (hreflang), Locale, JSON-LD */
function headExtras(lang) {
  const alt = SITE_LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${pageUrl(l)}">`).join('\n');
  const loc = SITE_LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${LOCALE[l]}">`).join('\n');
  return `${alt}\n<link rel="alternate" hreflang="x-default" href="${pageUrl(SITE_DEFAULT)}">\n<meta property="og:locale" content="${LOCALE[lang]}">\n${loc}\n<script type="application/ld+json">${jsonLd(lang)}</script>`;
}

/** Sprachwahl in der Fußzeile: echte Links (crawlbar), aktuelle Sprache markiert */
function langLinks(lang) {
  return SITE_LANGS.map((l) => `<a href="/${l}/" hreflang="${l}" lang="${l}" data-act="lang" data-v="${l}"${l === lang ? ' aria-current="true"' : ''}>${LANG_NAME[l]}</a>`).join('');
}

/** Flaggen oben rechts: Deutsch · English (Niederländisch nur in der Fußzeile). Eigene kleine SVGs – Emoji-Flaggen fehlen unter Windows. */
const FLAG = {
  de: '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#dd0000"/><rect y="13.33" width="30" height="6.67" fill="#ffce00"/></svg>',
  en: '<svg viewBox="0 0 60 40" aria-hidden="true"><clipPath id="fgUk"><rect width="60" height="40"/></clipPath><g clip-path="url(#fgUk)"><rect width="60" height="40" fill="#012169"/>'
    + '<path d="M0 0L60 40M60 0L0 40" stroke="#fff" stroke-width="8"/><path d="M0 0L60 40M60 0L0 40" stroke="#c8102e" stroke-width="3"/>'
    + '<path d="M30 0V40M0 20H60" stroke="#fff" stroke-width="12"/><path d="M30 0V40M0 20H60" stroke="#c8102e" stroke-width="7"/></g></svg>',
};
function langFlags(lang) {
  return ['de', 'en'].map((l) => `<a class="ap-flag${l === lang ? ' on' : ''}" href="/${l}/" hreflang="${l}" lang="${l}" data-act="lang" data-v="${l}" aria-label="${LANG_NAME[l]}"${l === lang ? ' aria-current="true"' : ''}>${FLAG[l]}</a>`).join('');
}

function contactLink(lang) {
  const label = esc(t('foot.contact', lang));
  return `<a href="${esc(contactHref(lang))}">${label}</a>`;
}

/** Vorlage füllen: {{schlüssel}} → Text (maskiert), dazu Spezialwerte. Unbekannte Schlüssel werfen. */
export function renderSite(template, lang) {
  if (!SITE_LANGS.includes(lang)) lang = SITE_DEFAULT;
  const special = {
    lang,
    url: pageUrl(lang),
    head: headExtras(lang),
    langs: langLinks(lang),
    flags: langFlags(lang),
    'legal.imprint.href': esc(legalHref('imprint', lang)),
    'legal.privacy.href': esc(legalHref('privacy', lang)),
    'legal.terms.href': esc(legalHref('terms', lang)),
    'foot.contact.link': contactLink(lang),
  };
  return template.replace(/\{\{([a-z0-9.]+)\}\}/gi, (_, key) => (key in special ? special[key] : esc(t(key, lang))));
}

/** Eigenständige, ohne JavaScript nutzbare Rechtstext-Seite (/impressum, /datenschutz, /nutzungsbedingungen bzw. EN).
    Bewusst mit noindex, nofollow versehen, damit private Betreiberangaben nicht in Suchmaschinen auftauchen. */
export function renderLegalPage(kind, lang = 'de') {
  const l = lang === 'de' ? 'de' : 'en';
  const k = kind === 'privacy' ? 'privacy' : kind === 'terms' ? 'terms' : 'imprint';
  const L = legalContent(k, l);
  const path = legalHref(k, l);
  const home = `/${l}/`;
  const backLabel = l === 'de' ? 'Startseite' : 'Home';
  const tabsAria = l === 'de' ? 'Rechtliche Hinweise' : 'Legal information';
  const tabs = ['imprint', 'privacy', 'terms'].map((item) => {
    const label = t(`foot.${item}`, l);
    const active = item === k ? ' aria-current="page"' : '';
    return `<a href="${esc(legalHref(item, l))}"${active}>${esc(label)}</a>`;
  }).join('');
  const switchFlags = ['de', 'en'].map((code) => {
    const href = legalHref(k, code);
    const on = code === l;
    return `<a class="ap-flag${on ? ' on' : ''}" href="${esc(href)}" hreflang="${code}" lang="${code}" aria-label="${LANG_NAME[code]}"${on ? ' aria-current="true"' : ''}>${FLAG[code]}</a>`;
  }).join('');

  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="${SITE_URL}${esc(path)}">
<link rel="apple-touch-icon" href="/dartvader-180.png?v=t7">
<link rel="icon" type="image/png" sizes="180x180" href="/dartvader-180.png?v=t7">
<link rel="icon" href="/dartvader.svg?v=t7" type="image/svg+xml">
<link rel="shortcut icon" href="/favicon.ico?v=t7">
<link rel="stylesheet" href="/css/tokens.css">
<link rel="stylesheet" href="/site/site.css">
<title>${esc(L.title)} – Dartvader</title>
<meta name="description" content="${esc(L.desc)}">
</head>
<body>
<div class="stage promo ap dv-legal-page">
  <header class="ap-nav">
    <div class="ap-wrap ap-nav-in">
      <a class="ap-brand" href="${home}">
        <svg class="ap-brand-ic" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1C12.48 9.28 14.72 11.52 23 12C14.72 12.48 12.48 14.72 12 23C11.52 14.72 9.28 12.48 1 12C9.28 11.52 11.52 9.28 12 1Z" fill="currentColor"/></svg>
        <span>Dartvader</span>
      </a>
      <nav class="ap-nav-act" aria-label="${esc(t('nav.aria', l))}">
        <span class="ap-flags" role="group" aria-label="${esc(t('foot.lang', l))}">${switchFlags}</span>
        <a class="ap-nav-cta" href="/play/">${esc(t('nav.play', l))}</a>
      </nav>
    </div>
  </header>

  <main class="dv-legal-main">
    <div class="dv-legal-wrap">
      <div class="dv-legal-bar">
        <a class="dv-legal-back" href="${home}"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5L5.5 8 10 12.5"/></svg><span>${esc(backLabel)}</span></a>
        <nav class="dv-legal-tabs" aria-label="${esc(tabsAria)}">${tabs}</nav>
      </div>
      <h1 class="dv-legal-h">${esc(L.title)}</h1>
      <article class="dv-legal-body">${L.body}</article>
    </div>
  </main>

  <footer class="ap-foot dv-legal-foot">
    <div class="ap-wrap">
      <div class="ap-foot-bot">
        <span>${esc(t('foot.rights', l))}</span>
        <div class="ap-foot-lang" role="group" aria-label="${esc(t('foot.lang', l))}">
          <a href="${esc(legalHref(k, 'de'))}" hreflang="de" lang="de"${l === 'de' ? ' aria-current="true"' : ''}>Deutsch</a>
          <a href="${esc(legalHref(k, 'en'))}" hreflang="en" lang="en"${l === 'en' ? ' aria-current="true"' : ''}>English</a>
        </div>
      </div>
    </div>
  </footer>
</div>
</body>
</html>`;
}
