/* Impressum und Datenschutzerklärung (Fenster im Dartvader-Stil). Platzhalter in [ECKIGEN KLAMMERN] vor dem Livegang ausfüllen.
   Deutsch und Englisch stehen hier direkt (lange Rechtstexte laufen nicht über das Wörterbuch in i18n.js). */
import { S } from '../store.js';

const OP = { name: '[VORNAME NACHNAME]', street: '[STRASSE NR.]', city: '[PLZ ORT]', mail: '[E-MAIL]' };

const DE = {
  imprint: { title: 'Impressum', body: `
    <h4>Angaben gemäß § 5 DDG</h4>
    <p>${OP.name}<br>${OP.street}<br>${OP.city}<br>Deutschland</p>
    <h4>Kontakt</h4><p>E-Mail: ${OP.mail}</p>
    <h4>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h4><p>${OP.name}, Anschrift wie oben</p>
    <h4>Haftung für Inhalte und Links</h4>
    <p>Die Inhalte dieser Anwendung wurden mit Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität kann jedoch keine Gewähr übernommen werden. Für Inhalte verlinkter externer Seiten sind ausschließlich deren Betreiber verantwortlich.</p>
    <h4>Verbraucherstreitbeilegung</h4>
    <p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>` },
  privacy: { title: 'Datenschutz', body: `
    <h4>1. Verantwortlicher</h4>
    <p>${OP.name}, ${OP.street}, ${OP.city}, E-Mail: ${OP.mail}</p>
    <h4>2. Konto und Anmeldung</h4>
    <p>Für ein Konto speichern wir deine E-Mail-Adresse, deinen Benutzernamen und dein Passwort ausschließlich als sicheren Hash (scrypt). Nach der Anmeldung setzen wir ein technisch notwendiges Sitzungs-Cookie. Rechtsgrundlage ist die Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO). Für „Passwort vergessen“ senden wir dir eine E-Mail mit einem einmaligen Link (gültig 60 Minuten).</p>
    <h4>3. Spieldaten und Freunde</h4>
    <p>Deine Spiele, Statistiken und Einstellungen werden mit deinem Konto auf unserem Server gespeichert, damit sie auf all deinen Geräten verfügbar sind. Freunde sehen nur deine zusammengefassten 501-Kennzahlen – keine einzelnen Spiele und keine Namen deiner Mitspieler. Du kannst einzelne Spiele oder dein ganzes Konto jederzeit in der App löschen.</p>
    <h4>4. Lokale Speicherung (PWA)</h4>
    <p>Die App speichert Spielstand und Einstellungen im Speicher deines Browsers (localStorage, IndexedDB) und nutzt einen Service Worker, damit sie auch offline funktioniert. Diese Daten bleiben auf deinem Gerät, bis du dich abmeldest oder die Website-Daten löschst. Der Demo-Modus speichert nichts auf dem Server.</p>
    <h4>5. Kamera und Mikrofon (optional)</h4>
    <p>Kamera und Mikrofon werden nur nach deiner ausdrücklichen Freigabe im Browser genutzt. Die Wurferkennung verarbeitet das Kamerabild lokal in deinem Browser. Verbindest du zwei Geräte (Kamera-Handy und Scoreboard), werden die erkannten Würfe und – während der Einrichtung – Standbilder über unseren Server zwischen deinen eigenen Geräten übertragen. Nutzt du „Dart fotografieren“, wird das Foto zur Verbesserung der Erkennung auf unserem Server gespeichert (die neuesten 300). Eigene Caller-Aufnahmen werden in deinem Konto gespeichert. Die Spracheingabe nutzt die Spracherkennung deines Browsers; je nach Browser kann diese vom Browser-Anbieter verarbeitet werden.</p>
    <h4>6. Server-Protokolle</h4>
    <p>Beim Aufruf verarbeitet unser Server technisch notwendige Daten (Zeitpunkt, angefragte Adresse, gekürzte IP-Adresse) zur Sicherheit und Fehlersuche. Es gibt kein Tracking, keine Werbung und keine Weitergabe an Dritte.</p>
    <h4>7. Deine Rechte</h4>
    <p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch sowie das Recht auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde. Schreib uns dafür an ${OP.mail}.</p>` },
  terms: { title: 'Nutzungsbedingungen', body: `
    <h4>1. Geltungsbereich</h4>
    <p>Dartvader ist eine kostenlose Web-App zum Zählen und Auswerten von Dartspielen. Mit der Nutzung der Website bzw. dem Anlegen eines Kontos gelten diese Nutzungsbedingungen.</p>
    <h4>2. Kostenlose Nutzung &amp; Konto</h4>
    <p>Die Nutzung ist kostenlos und werbefrei. Du bist dafür verantwortlich, deine Zugangsdaten sicher aufzubewahren. Du kannst dein Konto und alle zugehörigen Spieldaten jederzeit selbst in den Profileinstellungen löschen.</p>
    <h4>3. Verfügbarkeit &amp; Haftung</h4>
    <p>Wir bemühen uns um einen störungsfreien Betrieb, können jedoch keine ununterbrochene Verfügbarkeit garantieren. Für Datenverluste oder Schäden durch vorübergehende Ausfälle haften wir nur bei Vorsatz und grober Fahrlässigkeit.</p>
    <h4>4. Urheberrecht</h4>
    <p>Design, Code, Grafiken und Inhalte von Dartvader sind urheberrechtlich geschützt. Eine kommerzielle Weiterverwendung ohne ausdrückliche Zustimmung ist nicht gestattet.</p>` },
};
const EN = {
  imprint: { title: 'Legal notice', body: `
    <h4>Information according to § 5 DDG</h4>
    <p>${OP.name}<br>${OP.street}<br>${OP.city}<br>Germany</p>
    <h4>Contact</h4><p>Email: ${OP.mail}</p>
    <h4>Responsible for content (§ 18 (2) MStV)</h4><p>${OP.name}, address as above</p>
    <h4>Liability</h4>
    <p>The content of this application was created with care, but no guarantee can be given for its accuracy, completeness or timeliness. Operators of linked external sites are solely responsible for their content.</p>
    <h4>Consumer dispute resolution</h4>
    <p>We are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.</p>` },
  privacy: { title: 'Privacy', body: `
    <h4>1. Controller</h4>
    <p>${OP.name}, ${OP.street}, ${OP.city}, email: ${OP.mail}</p>
    <h4>2. Account and sign-in</h4>
    <p>For an account we store your email address, your username and your password only as a secure hash (scrypt). After signing in we set a technically necessary session cookie. Legal basis: performance of a contract (Art. 6 (1) (b) GDPR). For “forgot password” we email you a one-time link (valid for 60 minutes).</p>
    <h4>3. Game data and friends</h4>
    <p>Your games, statistics and settings are stored with your account on our server so they are available on all your devices. Friends only see your summarised 501 numbers – no single games and no names of your opponents. You can delete single games or your whole account in the app at any time.</p>
    <h4>4. Local storage (PWA)</h4>
    <p>The app stores game state and settings in your browser (localStorage, IndexedDB) and uses a service worker so it also works offline. This data stays on your device until you sign out or clear the site data. Demo mode stores nothing on the server.</p>
    <h4>5. Camera and microphone (optional)</h4>
    <p>Camera and microphone are only used after you explicitly allow them in your browser. Dart detection processes the camera image locally in your browser. If you connect two devices (camera phone and scoreboard), detected darts and – during setup – still images are relayed between your own devices via our server. If you use “photograph dart”, the photo is stored on our server to improve detection (the latest 300). Your own caller recordings are stored in your account. Voice input uses your browser’s speech recognition, which depending on the browser may be processed by the browser vendor.</p>
    <h4>6. Server logs</h4>
    <p>When you use the app, our server processes technically necessary data (time, requested address, shortened IP address) for security and troubleshooting. There is no tracking, no advertising and no sharing with third parties.</p>
    <h4>7. Your rights</h4>
    <p>You have the right to access, rectification, erasure, restriction of processing, data portability and objection, and the right to lodge a complaint with a data protection supervisory authority. Write to ${OP.mail}.</p>` },
  terms: { title: 'Terms of use', body: `
    <h4>1. Scope</h4>
    <p>Dartvader is a free web app for scoring and analysing darts matches. By using the website or creating an account, you agree to these terms.</p>
    <h4>2. Free use &amp; account</h4>
    <p>Use is free and ad-free. You are responsible for keeping your credentials safe. You can delete your account and all associated match data at any time in your profile settings.</p>
    <h4>3. Availability &amp; liability</h4>
    <p>We strive for reliable operation but cannot guarantee uninterrupted availability. Liability for data loss or temporary outages is limited to intent and gross negligence.</p>
    <h4>4. Copyright</h4>
    <p>Design, code, graphics and content of Dartvader are protected by copyright. Commercial reuse without explicit permission is prohibited.</p>` },
};

/** Inhalt des Fensters (k = 'imprint' | 'privacy' | 'terms') */
export function legalSheet(k) {
  const dict = S.prefs.lang === 'en' ? EN : DE;
  const L = dict[k === 'privacy' ? 'privacy' : k === 'terms' ? 'terms' : 'imprint'];
  return `<div class="legal" data-notr><h3>${L.title}</h3><div class="legal-body">${L.body}</div></div>
    <div class="sbtns"><button class="btn red" data-act="closeModal">${S.prefs.lang === 'en' ? 'Close' : 'Schließen'}</button></div>`;
}
/** Dezente Fußzeile: Impressum · Datenschutz (Landingpage, Anmeldung, More) */
export const legalFoot = (extra = '') => `<footer class="legal-foot"><button data-act="legal" data-v="imprint">Impressum</button><i>·</i><button data-act="legal" data-v="privacy">Datenschutz</button>${extra}</footer>`;
