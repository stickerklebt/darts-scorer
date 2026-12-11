/* Rechtstexte (Impressum, Datenschutz, Nutzungsbedingungen) – reine Daten ohne Browser-Abhängigkeiten.
   Gemeinsame Quelle für Startseite (Modal & eigene Seiten unter /impressum, /datenschutz, /nutzungsbedingungen
   sowie /imprint, /privacy, /terms) und App (/play/).

   BETREIBERANGABEN: Vor dem Livegang ausschließlich hier in OP eintragen – greift automatisch überall.
   Tipp für private Projekte: ladungsfähige c/o-Adresse über einen Impressumsservice verwenden.
   Die eigenständigen Rechtstext-Seiten senden noindex, nofollow, damit Name & Adresse nicht bei Google landen. */

export const OP = {
  name: 'Lasse Zippan & Jannick Mahler',
  street: '',
  city: '',
  mail: 'kontakt@dartvader.pro',
};

export const LEGAL_UPDATED = { de: 'Dezember 2026', en: 'December 2026' };

export const INSTAGRAM_URL = 'https://www.instagram.com/dartvader.pro';

/** Kanonische Pfade der eigenständigen Rechtstext-Seiten (DE & EN; NL nutzt EN). */
export const LEGAL_PATHS = {
  de: { imprint: '/impressum', privacy: '/datenschutz', terms: '/nutzungsbedingungen' },
  en: { imprint: '/imprint', privacy: '/privacy', terms: '/terms' },
};

/** Routing-Tabelle (Pfad ohne führenden Schrägstrich → { kind, lang }) */
export const LEGAL_ROUTES = {
  impressum: { kind: 'imprint', lang: 'de' },
  datenschutz: { kind: 'privacy', lang: 'de' },
  nutzungsbedingungen: { kind: 'terms', lang: 'de' },
  imprint: { kind: 'imprint', lang: 'en' },
  privacy: { kind: 'privacy', lang: 'en' },
  terms: { kind: 'terms', lang: 'en' },
};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clean = (s) => {
  const v = String(s || '').trim();
  return v && !/^\[.*\]$/.test(v) ? v : '';
};

export const hasOperatorMail = () => {
  const m = clean(OP.mail);
  return Boolean(m && m.includes('@') && !/\s/.test(m));
};

export const legalHref = (kind, lang = 'de') => {
  const dict = lang === 'de' ? LEGAL_PATHS.de : LEGAL_PATHS.en;
  return dict[kind === 'privacy' ? 'privacy' : kind === 'terms' ? 'terms' : 'imprint'];
};

export const contactHref = (lang = 'de') => (hasOperatorMail() ? `mailto:${clean(OP.mail)}` : legalHref('imprint', lang));

function mailHtml(lang) {
  const m = clean(OP.mail);
  if (hasOperatorMail()) return `<a href="mailto:${esc(m)}">${esc(m)}</a>`;
  return lang === 'de'
    ? `über <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer">Instagram (@dartvader.pro)</a>`
    : `via <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer">Instagram (@dartvader.pro)</a>`;
}

function operatorAddressDe() {
  const name = clean(OP.name), street = clean(OP.street), city = clean(OP.city);
  if (name || street || city) {
    const lines = [name, street, city, 'Deutschland'].filter(Boolean).map(esc).join('<br>');
    return `<p>${lines}</p>`;
  }
  return '<p>Dartvader – privates, nicht-kommerzielles Webprojekt (dartvader.pro).<br>Ladungsfähige Betreiberangaben werden vor dem öffentlichen Livegang an dieser Stelle ergänzt.</p>';
}

function operatorAddressEn() {
  const name = clean(OP.name), street = clean(OP.street), city = clean(OP.city);
  if (name || street || city) {
    const lines = [name, street, city, 'Germany'].filter(Boolean).map(esc).join('<br>');
    return `<p>${lines}</p>`;
  }
  return '<p>Dartvader – private, non-commercial web project (dartvader.pro).<br>Full operator details will be added here before public launch.</p>';
}

function operatorLineDe() {
  const parts = [clean(OP.name), clean(OP.street), clean(OP.city)].filter(Boolean).map(esc);
  const mail = hasOperatorMail() ? `E-Mail: ${mailHtml('de')}` : `Kontakt: ${mailHtml('de')}`;
  return parts.length
    ? `<p>${parts.join(', ')}, Deutschland · ${mail}</p>`
    : `<p>Betreiber von Dartvader (dartvader.pro, privates Projekt mit Serverstandort Deutschland) · ${mail}</p>`;
}

function operatorLineEn() {
  const parts = [clean(OP.name), clean(OP.street), clean(OP.city)].filter(Boolean).map(esc);
  const mail = hasOperatorMail() ? `Email: ${mailHtml('en')}` : `Contact: ${mailHtml('en')}`;
  return parts.length
    ? `<p>${parts.join(', ')}, Germany · ${mail}</p>`
    : `<p>Operator of Dartvader (dartvader.pro, private project hosted in Germany) · ${mail}</p>`;
}

function buildDe() {
  const name = clean(OP.name);
  const hasAddr = Boolean(clean(OP.street) || clean(OP.city));
  const contactLines = hasOperatorMail()
    ? `<p>E-Mail: ${mailHtml('de')}<br>Instagram: <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer">@dartvader.pro</a></p>`
    : `<p>Direktnachricht über Instagram: <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer">@dartvader.pro</a></p>`;
  const rightsContact = hasOperatorMail()
    ? `Schreib uns dazu jederzeit an ${mailHtml('de')}.`
    : `Kontaktiere uns dazu jederzeit ${mailHtml('de')}.`;

  return {
    imprint: {
      title: 'Impressum',
      desc: 'Impressum und rechtliche Angaben zu Dartvader (dartvader.pro).',
      body: `
        <h4>Angaben gemäß § 5 DDG</h4>
        ${operatorAddressDe()}
        <h4>Kontakt</h4>
        ${contactLines}
        ${name ? `<h4>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h4><p>${esc(name)}${hasAddr ? ', Anschrift wie oben' : ''}</p>` : ''}
        <h4>Haftung für Inhalte und externe Links</h4>
        <p>Die Inhalte dieser Web-App werden mit Sorgfalt erstellt und gepflegt. Für Richtigkeit, Vollständigkeit und Aktualität übernehmen wir dennoch keine Gewähr. Für Inhalte verlinkter externer Seiten (z. B. Instagram) sind ausschließlich deren jeweilige Betreiber verantwortlich.</p>
        <h4>Urheberrecht</h4>
        <p>Gestaltung, Quellcode, Grafiken und Texte von Dartvader unterliegen dem deutschen Urheberrecht. Eine Vervielfältigung oder kommerzielle Weiterverwendung außerhalb der gesetzlichen Schranken bedarf unserer vorherigen Zustimmung.</p>
        <h4>Verbraucherstreitbeilegung (§ 36 VSBG)</h4>
        <p>Dartvader ist ein kostenloses, nicht-kommerzielles Privatprojekt. Wir sind weder bereit noch verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
        <p class="legal-meta">Stand: ${LEGAL_UPDATED.de}</p>`,
    },
    privacy: {
      title: 'Datenschutz',
      desc: 'Datenschutzerklärung von Dartvader (dartvader.pro) gemäß DSGVO und TDDDG.',
      body: `
        <h4>1. Verantwortlicher</h4>
        ${operatorLineDe()}
        <h4>2. Hosting &amp; E-Mail-Versand in Deutschland</h4>
        <p>Website, App-Server und E-Mail-Versand von Dartvader werden auf eigener Infrastruktur in Deutschland betrieben. Alle Verbindungen sind über HTTPS/TLS verschlüsselt. Es werden keine externen Cloud-, Analyse- oder Werbedienste eingebunden und keine personenbezogenen Daten in Drittländer außerhalb der EU übermittelt.</p>
        <h4>3. Konto, Anmeldung &amp; Passwort-Reset</h4>
        <p>Beim Anlegen eines Kontos speichern wir deine E-Mail-Adresse, deinen Benutzernamen und dein Passwort ausschließlich als sicheren kryptografischen Hash (scrypt). Rechtsgrundlage ist die Vertragserfüllung bzw. Bereitstellung des Kontos (Art. 6 Abs. 1 lit. b DSGVO). Nutzt du „Passwort vergessen“, versendet unser eigener Mailserver eine E-Mail mit einem einmaligen Link (60 Minuten gültig). Deine Kontodaten bleiben gespeichert, bis du dein Konto in den Einstellungen selbst löschst.</p>
        <h4>4. Spieldaten, Statistiken &amp; Freunde</h4>
        <p>Deine Spiele, Statistiken und Einstellungen werden mit deinem Konto auf unserem Server gespeichert, damit sie auf allen deinen Geräten synchron bleiben (Art. 6 Abs. 1 lit. b DSGVO). Freunde sehen ausschließlich deine zusammengefassten 501-Kennzahlen – keine einzelnen Spiele und keine Namen deiner Mitspieler. Du kannst einzelne Spiele oder dein gesamtes Konto jederzeit direkt in der App löschen. Tägliche Sicherheitskopien der Datenbank werden nach 14 Tagen automatisch überschrieben.</p>
        <h4>5. Cookies, lokaler Browserspeicher &amp; First-Party-Webanalyse</h4>
        <p><strong>Technisch notwendige Speicher (§ 25 Abs. 2 Nr. 2 TDDDG):</strong> Diese Cookies und Speicher sind für Anmeldung, Sprachwahl, Cookie-Auswahl und Offline-Betrieb erforderlich:</p>
        <ul>
          <li><strong>darts_sid:</strong> Sitzungs-Cookie nach der Anmeldung in der App (HttpOnly, SameSite, Secure), gültig bis zu 90 Tage bei Inaktivität (maximal 365 Tage).</li>
          <li><strong>dv_lang:</strong> Speichert deine gewählte Sprache auf der Website für 1 Jahr, sobald du sie aktiv umschaltest.</li>
          <li><strong>dv_consent:</strong> Speichert deine Cookie-Auswahl auf der Website für 180 Tage, damit wir dich nicht bei jedem Besuch erneut fragen.</li>
          <li><strong>Lokaler Browserspeicher (PWA):</strong> In der App werden Spielstand, Einstellungen und Offline-Dateien per Web Storage, IndexedDB und Service Worker lokal auf deinem Gerät gespeichert, bis du dich abmeldest oder die Website-Daten löschst. Der Demo-Modus speichert nichts auf dem Server.</li>
        </ul>
        <p><strong>Cookiefreie Basis-Reichweitenmessung auf der Website (Art. 6 Abs. 1 lit. f DSGVO):</strong> Beim Aufruf der Marketing-Website (dartvader.pro, nicht in der App unter /play/) zählen wir serverseitig ohne Cookies Seitenaufrufe, tägliche Besucherzahlen, Sprache, Geräteklasse, Referrer-Domain und UTM-Kampagnenparameter direkt auf unserem eigenen Server in Deutschland. Zur Zählung eindeutiger Tagesbesucher wird ausschließlich ein täglich wechselnder, nicht umkehrbarer Einweg-Hash im Arbeitsspeicher gebildet; IP-Adressen werden in der Statistik-Datenbank nicht gespeichert und der Tagesschlüssel wird nach Ablauf des Tages verworfen.</p>
        <p><strong>Optionale erweiterte Webanalyse mit Cookie-Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG):</strong> Nur wenn du im Cookie-Hinweis aktiv auf „Erlauben“ klickst, setzen wir auf der Startseite (nicht in /play/) das anonyme First-Party-Cookie <strong>dv_aid</strong> (zufällige Kennung, 180 Tage gültig), um mehrtägige Wiederkehrer sowie Klicks auf Buttons/Links und betrachtete Abschnitte auszuwerten. Es werden keine IP-Adressen, keine Kontodaten und keine Werbung verarbeitet und keinerlei Daten an Dritte weitergegeben. Statistik-Ereignisse werden nach 180 Tagen automatisch gelöscht. Du kannst deine Einwilligung jederzeit mit Wirkung für die Zukunft über „Cookie-Einstellungen“ in der Fußzeile der Website widerrufen – dabei wird <strong>dv_aid</strong> sofort gelöscht.</p>
        <h4>6. Kamera, Mikrofon &amp; Dart-Foto (optional)</h4>
        <p>Kamera und Mikrofon werden nur nach deiner ausdrücklichen Freigabe im Browser verwendet (Art. 6 Abs. 1 lit. a DSGVO; jederzeit in den Browser-Einstellungen widerrufbar). Die Wurferkennung verarbeitet das Kamerabild lokal in deinem Browser. Koppelst du zwei eigene Geräte (Kamera-Handy und Scoreboard), werden erkannte Würfe sowie während der Einrichtung Standbilder über unseren Server ausschließlich zwischen deinen Geräten übertragen.</p>
        <p>Nutzt du optional „Dart fotografieren“, wird das Foto zur Verbesserung der Erkennung rollierend auf unserem Server gespeichert (höchstens die neuesten 300 Aufnahmen, ältere werden automatisch gelöscht). Eigene Caller-Sprachaufnahmen werden in deinem Konto gespeichert und mit diesem gelöscht. Die optionale Spracheingabe nutzt die Spracherkennung deines Browsers; je nach Browser kann diese vom jeweiligen Browser-Hersteller verarbeitet werden.</p>
        <h4>7. Server- &amp; Fehlerprotokolle, Schriftarten, externe Links</h4>
        <p>Zur Sicherheit, Stabilität und Missbrauchsabwehr protokolliert unser Webserver (nginx) Zugriffe in technischen Zugriffsprotokollen (Zeitpunkt, aufgerufene Adresse, Statuscode, IP-Adresse, User-Agent; Art. 6 Abs. 1 lit. f DSGVO), die regelmäßig nach 14 Tagen rotiert und gelöscht werden. Anwendungsprotokolle und technische Absturzberichte (Fehlermeldung, Stacktrace, Browser-Kennung) speichern IP-Adressen ausschließlich gekürzt. Alle Schriftarten werden lokal von unserem eigenen Server ausgeliefert (kein Google Fonts). Der Link zu Instagram (@dartvader.pro) ist ein reiner externer Link ohne Social-Plugins oder Tracking-Pixel; erst beim Anklicken gelten die Datenschutzbestimmungen von Meta/Instagram.</p>
        <h4>8. Deine Rechte</h4>
        <p>Du hast nach der DSGVO das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21) sowie das Recht, erteilte Einwilligungen jederzeit mit Wirkung für die Zukunft zu widerrufen (Art. 7 Abs. 3) und dich bei einer Datenschutz-Aufsichtsbehörde zu beschweren (Art. 77). ${rightsContact}</p>
        <p class="legal-meta">Stand: ${LEGAL_UPDATED.de}</p>`,
    },
    terms: {
      title: 'Nutzungsbedingungen',
      desc: 'Nutzungsbedingungen für die kostenlose Dartvader Web-App (dartvader.pro).',
      body: `
        <h4>1. Geltungsbereich &amp; kostenloses Angebot</h4>
        <p>Dartvader (dartvader.pro) ist ein privates, kostenloses und werbefreies Web-Angebot zum Zählen und Auswerten von Dartspielen. Mit der Nutzung der Website oder dem Anlegen eines Kontos gelten diese Nutzungsbedingungen.</p>
        <h4>2. Konto &amp; Kontolöschung</h4>
        <p>Du bist dafür verantwortlich, deine Zugangsdaten vertraulich zu behandeln und vor unbefugtem Zugriff zu schützen. Du kannst dein Konto samt aller zugehörigen Spieldaten jederzeit selbst in den Profileinstellungen dauerhaft löschen.</p>
        <h4>3. Faire Nutzung &amp; eigene Inhalte</h4>
        <p>Bitte nutze Dartvader fair und unterlasse missbräuchliche Zugriffe, automatisiertes Auslesen oder übermäßige Serverbelastungen. Für deinen Benutzernamen und eigene Caller-Aufnahmen bist du selbst verantwortlich; rechtswidrige oder beleidigende Inhalte sind nicht gestattet.</p>
        <h4>4. Verfügbarkeit &amp; Haftung</h4>
        <p>Wir bemühen uns um einen zuverlässigen Betrieb, können jedoch keine ununterbrochene Verfügbarkeit garantieren. Für Datenverluste oder Schäden haften wir ausschließlich bei Vorsatz und grober Fahrlässigkeit; die gesetzliche Haftung bei Verletzung von Leben, Körper oder Gesundheit bleibt unberührt.</p>
        <h4>5. Urheberrecht &amp; Schlussbestimmungen</h4>
        <p>Design, Code, Grafiken und Inhalte von Dartvader sind urheberrechtlich geschützt. Eine kommerzielle Weiterverwendung ohne ausdrückliche Zustimmung ist nicht gestattet. Es gilt deutsches Recht. Bei Weiterentwicklung der App können wir diese Bedingungen mit Wirkung für die Zukunft anpassen.</p>
        <p class="legal-meta">Stand: ${LEGAL_UPDATED.de}</p>`,
    },
  };
}

function buildEn() {
  const name = clean(OP.name);
  const hasAddr = Boolean(clean(OP.street) || clean(OP.city));
  const contactLines = hasOperatorMail()
    ? `<p>Email: ${mailHtml('en')}<br>Instagram: <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer">@dartvader.pro</a></p>`
    : `<p>Direct message via Instagram: <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer">@dartvader.pro</a></p>`;
  const rightsContact = hasOperatorMail()
    ? `Contact us at ${mailHtml('en')} at any time.`
    : `Reach out to us ${mailHtml('en')} at any time.`;

  return {
    imprint: {
      title: 'Legal notice',
      desc: 'Legal notice and operator information for Dartvader (dartvader.pro).',
      body: `
        <h4>Information pursuant to § 5 DDG</h4>
        ${operatorAddressEn()}
        <h4>Contact</h4>
        ${contactLines}
        ${name ? `<h4>Responsible for content (§ 18 (2) MStV)</h4><p>${esc(name)}${hasAddr ? ', address as above' : ''}</p>` : ''}
        <h4>Liability for content and external links</h4>
        <p>The content of this web app is created and maintained with care, but we cannot guarantee its accuracy, completeness or timeliness. Operators of linked external websites (such as Instagram) are solely responsible for their content.</p>
        <h4>Copyright</h4>
        <p>Design, source code, graphics and content of Dartvader are protected by German copyright law. Any reproduction or commercial reuse beyond statutory exceptions requires our prior consent.</p>
        <h4>Consumer dispute resolution (§ 36 VSBG)</h4>
        <p>Dartvader is a free, non-commercial private project. We are neither willing nor obliged to participate in dispute resolution proceedings before a consumer arbitration board.</p>
        <p class="legal-meta">Last updated: ${LEGAL_UPDATED.en}</p>`,
    },
    privacy: {
      title: 'Privacy policy',
      desc: 'Privacy policy for Dartvader (dartvader.pro) under GDPR and TDDDG.',
      body: `
        <h4>1. Controller</h4>
        ${operatorLineEn()}
        <h4>2. Self-hosted infrastructure &amp; email in Germany</h4>
        <p>The Dartvader website, application server and transactional email delivery are self-hosted in Germany. All connections are encrypted via HTTPS/TLS. We do not embed external cloud, analytics or advertising services and do not transfer personal data to third countries outside the EU.</p>
        <h4>3. Account, sign-in &amp; password reset</h4>
        <p>When you create an account, we store your email address, username and password solely as a secure cryptographic hash (scrypt). Legal basis: performance of a contract / account provision (Art. 6 (1) (b) GDPR). If you request a password reset, our own mail server sends a one-time link valid for 60 minutes. Account data is kept until you delete your account in the app settings.</p>
        <h4>4. Match data, stats &amp; friends</h4>
        <p>Your matches, statistics and preferences are stored with your account on our server so they stay synced across all your devices (Art. 6 (1) (b) GDPR). Friends only see your summarised 501 numbers – never individual matches or opponent names. You can delete individual matches or your entire account directly in the app at any time. Daily database backups are overwritten automatically after 14 days.</p>
        <h4>5. Cookies, browser storage &amp; first-party site analytics</h4>
        <p><strong>Strictly necessary storage (§ 25 (2) no. 2 TDDDG):</strong> These cookies and browser caches are required for sign-in, language preference, consent choice and offline PWA support:</p>
        <ul>
          <li><strong>darts_sid:</strong> Session cookie after signing in to the app (HttpOnly, SameSite, Secure), valid for up to 90 days of inactivity (365 days maximum).</li>
          <li><strong>dv_lang:</strong> Remembers your selected website language for 1 year when you actively switch languages.</li>
          <li><strong>dv_consent:</strong> Stores your cookie preference on the website for 180 days so we do not ask again on every visit.</li>
          <li><strong>Browser storage (PWA):</strong> Inside the app, game state, preferences and offline assets are stored locally on your device via Web Storage, IndexedDB and a Service Worker until you sign out or clear site data. Demo mode sends no match data to our server.</li>
        </ul>
        <p><strong>Cookieless basic reach measurement on the website (Art. 6 (1) (f) GDPR):</strong> When you visit the marketing website (dartvader.pro, never inside the /play/ app), our server counts page views, daily visitor totals, language, device class, referrer domain and UTM campaign parameters without cookies on our own server in Germany. To count unique daily visits, we compute only an irreversible daily one-way hash in memory; IP addresses are never stored in the analytics database and the daily salt is discarded at the end of each day.</p>
        <p><strong>Optional extended website analytics with cookie consent (Art. 6 (1) (a) GDPR, § 25 (1) TDDDG):</strong> Only if you explicitly click “Allow” in the cookie notice on our marketing website (never inside /play/), we set the anonymous first-party cookie <strong>dv_aid</strong> (random identifier, valid for 180 days) to measure multi-day returning visits as well as button/link clicks and viewed sections. No IP addresses, no account details and no advertising data are collected, and nothing is shared with third parties. Analytics events are deleted automatically after 180 days. You may withdraw your consent at any time with future effect via “Cookie settings” in the website footer, which immediately deletes <strong>dv_aid</strong>.</p>
        <h4>6. Camera, microphone &amp; dart photos (optional)</h4>
        <p>Camera and microphone are only accessed after you explicitly grant permission in your browser (Art. 6 (1) (a) GDPR; revocable at any time in browser settings). Dart detection processes the camera feed locally in your browser. When pairing two of your own devices (camera phone and scoreboard), detected throws and setup still frames are relayed strictly between your devices via our server.</p>
        <p>If you optionally use “photograph dart”, the photo is stored on our server on a rolling basis (at most the latest 300 images; older ones are deleted automatically) to improve detection accuracy. Custom caller voice recordings are stored in your account and removed when you delete it. Optional voice input uses your browser’s speech recognition API, which depending on your browser may be processed by the browser vendor.</p>
        <h4>7. Server &amp; error logs, local fonts &amp; external links</h4>
        <p>For security, stability and abuse prevention, our web server (nginx) records technical access logs (timestamp, requested path, status code, IP address, user agent; Art. 6 (1) (f) GDPR), which are rotated and deleted after 14 days. Application logs and client crash reports (error message, stack trace, user agent) store IP addresses in anonymised form only. All fonts are served locally from our own server (no Google Fonts). The link to Instagram (@dartvader.pro) is a plain external link with no social plugins or tracking pixels; Meta/Instagram’s privacy policy only applies if you click it.</p>
        <h4>8. Your rights</h4>
        <p>Under the GDPR you have the right of access (Art. 15), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20), objection (Art. 21), withdrawal of consent with future effect (Art. 7 (3)) and the right to lodge a complaint with a supervisory authority (Art. 77). ${rightsContact}</p>
        <p class="legal-meta">Last updated: ${LEGAL_UPDATED.en}</p>`,
    },
    terms: {
      title: 'Terms of use',
      desc: 'Terms of use for the free Dartvader web app (dartvader.pro).',
      body: `
        <h4>1. Scope &amp; free service</h4>
        <p>Dartvader (dartvader.pro) is a private, free and ad-free web app for scoring and analysing darts matches. By using the website or creating an account, you agree to these terms.</p>
        <h4>2. Account &amp; deletion</h4>
        <p>You are responsible for keeping your credentials confidential and protecting them from unauthorised access. You can permanently delete your account and all associated match data at any time in your profile settings.</p>
        <h4>3. Fair use &amp; user content</h4>
        <p>Please use Dartvader fairly and refrain from abuse, automated scraping or excessive server load. You are responsible for your chosen username and custom caller recordings; unlawful or offensive content is prohibited.</p>
        <h4>4. Availability &amp; liability</h4>
        <p>We aim for reliable operation but cannot guarantee uninterrupted availability. Liability for damages or data loss is limited to intent and gross negligence; statutory liability for injury to life, body or health remains unaffected.</p>
        <h4>5. Copyright &amp; final provisions</h4>
        <p>Design, code, graphics and content of Dartvader are protected by copyright. Commercial reuse without explicit permission is prohibited. German law applies. We may update these terms for the future as the app evolves.</p>
        <p class="legal-meta">Last updated: ${LEGAL_UPDATED.en}</p>`,
    },
  };
}

export const LEGAL_DE = buildDe();
export const LEGAL_EN = buildEn();

/** Rechtstext-Objekt { title, desc, body } für k = 'imprint' | 'privacy' | 'terms' und lang = 'de' | 'en'. */
export function legalContent(k, lang = 'de') {
  const dict = lang === 'en' ? buildEn() : buildDe();
  return dict[k === 'privacy' ? 'privacy' : k === 'terms' ? 'terms' : 'imprint'];
}
