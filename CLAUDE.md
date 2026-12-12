# Darts Scorer – Architektur & Regeln

PWA für iPhone/iPad. Vanilla JS als ES-Module, kein Build-Step, keine Frameworks, keine CDNs.
Betrieb mit **nginx + systemd** (kein Docker): Node-Server in `server/` (nur 127.0.0.1:8080) liefert die App aus und speichert
Konten, Spieldaten und Freundschaften in SQLite (`node:sqlite`, `/var/lib/darts`). nginx (Port 80, ohne TLS) davor; HTTPS macht
ein weiterer Reverse Proxy, dessen X-Forwarded-Proto/-For/-Host durchgereicht werden. Keine npm-Abhängigkeiten.
Konfiguration: nur `PORT` und `DATA_DIR` per Umgebung (setzt `darts.service`), alles andere fest in `config.js`.
Das Gerät hält alles weiter in `localStorage` (offline spielbar), `js/sync.js` gleicht mit dem Konto ab.
GitHub Pages reicht nicht mehr (kein Server → keine Anmeldung). Betrieb/Backup: `README.md`.

## Regeln für die Arbeit
- **Aussehen: `DESIGN.md` ist verbindlich** (Farben, Schrift-Rollen, Zahlen, Rahmen, Licht, Bausteine). Neue Elemente danach bauen,
  neue Regeln dort eintragen.
- Kein Build-Tool, keine externen Libraries. Diagramme, Ornamente, Wappen, Dartscheiben, Animationen: eigene SVG/CSS/Canvas im Code. Keine Sounds.
- Schriften lokal als `.woff2` (nur OFL): **League Gothic** (Zahlen, Beschriftungen, Knöpfe – schmale Holzlettern),
  **Cinzel** (Überschriften, Namen – römische Versalien, Queen-Plakat-Anmutung, nur der fette Schnitt), **IM Fell English** (Fließtext). IM Fell hat Mediävalziffern –
  deshalb kommen Ziffern in `--f-display`/`--f-text` per `unicode-range` aus League Gothic („Fell Digits“ in `tokens.css`).
  Nur ein Schnitt je Schrift, `font-synthesis: none` (kein künstliches Fett).
- Design: **Queen-Look** – heraldisch, Gold/Creme auf Schwarz, Ornamente (Eck-Ornamente, Lorbeer, Sterne, Strahlenkranz),
  Pop-Art-Farbblöcke mit Raster, Comic-Momente, Kupferstich-Plakate (Rekorde, Regeln, Heatmap). Nur Stilmittel:
  **keine** Cover-Motive, kein Queen-Wappen, keine Band-Logos/-Namen. **Hintergründe schlicht** (keine Körnung, kein Rauschen,
  keine Muster) – Details gehören auf die Elemente. Die alten Stein-Texturvariablen (`--tex-grain/stone/cracks`) sind `none`.
- **Handgemacht statt perfekt** (Block „HANDGEMACHT“ am Ende von `screens.css`): SVG-Filter in `index.html` – `#rough` (Linien
  wackeln wie mit der Feder), `#rough-s` (Plakatkarten, leicht gedruckt), `#ink` (Bleisatz-Kanten an großen Zahlen/Titeln).
  Ornamente in `svg.js` von Hand: Lorbeerblätter ungleich mit Ader, Sterne leicht schief (`starPath(…, wob)`), Schnörkel in
  Ecken und Trennern, Schraffur im Wappen. Gealtertes Papier (`--paper-age`) nur auf Cremekarten, handgezogene Linien
  (`--hand-line`) bei Labels, kleine Schieflagen, leicht versetzter Pop-Art-Druck. Ecken etwas runder (`--r-btn` 6, `--r-panel` 10).
  Im Spiel nur zurückhaltend (Innenrahmen der aktiven Karte), damit Zahlen klar lesbar bleiben.
- **Lichtlinie** (`fuse()` in `svg.js`, `.fuse` in `base.css`): ein heller Schein gleitet sehr langsam die Goldrahmen-Linie
  entlang und läuft nach hinten weich aus (6 übereinanderliegende Striche, SVG-`<animate>`) –
  Hero-Karte, Start-Button im Setup, Rekord-Karten, Overall-Average, Sieger-Screen. **Im laufenden Spiel kein Leuchten.**
- **Licht & Bewegung** (außerhalb des Spiels): `.glint` = ein Lichtpunkt wandert sehr langsam am Rand entlang
  (CSS conic-gradient + `@property --ga`, Verzögerung `--gd` je Karte versetzt) – Statistik-Karten, Spielerkarte, Anmeldekarte,
  Statistik-Kopf. Karten erscheinen nacheinander (`--i`), roter Reiterstrich glimmt, große rote Knöpfe mit gelegentlichem Lichtstreif.
- **Zahlen:** League Gothic ist sehr schmal → große Zahlen außerhalb des Spiels werden mit `scaleX(var(--num-w))` (1,16)
  leicht verbreitert. Plakat-Stil `.pop` (rot versetzter Schatten + `#ink`) nur für ausgewählte Zahlen: Ø auf der
  Spielerkarte, Overall-Average, Rekord-Karten, Ø in der Freundesliste. Kleine Karten (`.kv-c`) mit Goldrand ringsum.
- **`data-live`**: Elemente, deren Attribute JS laufend selbst setzt (Licht `#mtlLight`/`#mtlSpec`/`#slL`, die 501-Kachel mit `silk-live`/`pressing`), behalten beim `morph` ihre Attribute (nur Kinder werden abgeglichen) – sonst springt Licht/Drift bei jedem Neuzeichnen.
- **Rendering ohne Flackern:** `render()` setzt nicht mehr `innerHTML`, sondern gleicht den Bildschirm per `morph()` an
  (nur geänderte Texte/Attribute/Kinder). Elemente bleiben stehen, Einblend-Animationen starten nicht bei jedem Neuzeichnen neu.
- Bei jeder Dateiänderung: `CACHE` in `sw.js` hochzählen, neue Dateien in `ASSETS` aufnehmen.
- **Aussehen prüfen mit Screenshots** (nur Entwickler, nutzt ein vorhandenes Playwright; die App bleibt ohne Abhängigkeiten):
  `node tools/screens.mjs --out shots/vorher` startet den Server mit leerem Datenordner, meldet sich per Demo-Spieler an und
  fotografiert ~22 Bildschirme in iPhone (390×844) und MacBook (1440×900), Bordeaux komplett, Blaubeere/Weiß einen Teil – reproduzierbar
  (Playwright-Uhr, Math.random mit Seed, alle Animationen auf 2,6 s angehalten). Optionen: `--only play,x01-keys`, `--sizes iphone`,
  `--designs bordeaux`, `--scale 2`, `--perf` (CDP-Metriken, laufende Animationen, 4-s-Trace → `perf.json`), `--css-ref alte.css`
  (vergleicht in jedem Zustand die berechneten Stile ALLER Elemente mit einer alten `screens.css` im selben DOM → `styles.json`; der
  genaue Test für „Aussehen unverändert“), `--hook modul.mjs`. Vergleich: `node tools/screens-diff.mjs shots/vorher shots/nachher`
  (Prozent geänderter Pixel streng/grob + Diff-Bilder). Rauschen ohne Änderung: Titan-501-Licht/Glanzpunkte und Drehrad im Setup.
  Ordner `shots/` ist nicht eingecheckt. Vor größeren CSS-Änderungen: VORHER aufnehmen, danach `--css-ref` + Diff.
- **CSS-Aufbau** (`css/`): `tokens.css` (Farben inkl. Akzentfamilie + Farb-Designs, Schriften, Muster) → `base.css` → `screens.css` → `fx.css`.
  `screens.css` ist historisch gewachsen: Grundregeln je Bildschirm oben, darunter Stil-Blöcke (Queen-Look, Kristall/Bordeaux, Seide & Titan,
  UPDATE 26.11. …, Farb-Designs), die ältere Regeln gezielt überschreiben – **die Reihenfolge ist Teil der Kaskade, Blöcke nicht verschieben**.
  Am 10.12.2026 automatisch bereinigt (tote Selektoren, überschriebene Deklarationen, gleiche Regeln zusammengeführt, unnötige `!important`;
  6560 → 6068 Zeilen, `!important` 1566 → 1006, in allen erfassten Zuständen stilgleich). Neue Regeln beim Bildschirm-Block ergänzen statt
  einen neuen Override-Block anzuhängen; `!important` nur gegen Inline-Stile/Animationen oder ältere `!important`.
- **Leistung:** `js/ui/animpause.js` hält Daueranimationen (CSS unendlich, SVG-`<animate>`) an, solange ihr Element nicht im Bild oder die Seite
  im Hintergrund ist (IntersectionObserver, pause/play an der Animation selbst, nach jedem `render()`). Licht der Titan-501: Grundbahn höchstens
  `TUNE.light.fps` (30) mal pro Sekunde neu (jedes Setzen rastert den SVG-Filter neu, auf dem iPhone in Software); Finger/Sweep voll flüssig.
  Teuer bleiben: SVG-Filter `#mtlF` der Titan-501, Rahmen mit drehendem conic-gradient über `@property` (Hauptthread), `pcDrift`.
- Logik-Tests: `node tests/run.mjs` (ohne Abhängigkeiten). Vor jedem Commit grün. Neue Logik bekommt eigene Tests. `syntax.test.mjs` parst jede App-Datei (`node --check`) – ein Syntaxfehler in einem Modul macht sonst die ganze App schwarz (25.11.2026 passiert). Das Intro hat ein Sicherheitsnetz: nach spätestens 8 s oder bei Fehler wird die App freigegeben.
- App-Icon (Tab, Home-Bildschirm, Favicon) = **Titan-Stern der Startseite** (gebürstetes Titan wie die 501, Kanten, Glanzlicht, leichte Tiefe nach unten, auf Schwarz mit leisem Schein). Erzeugt mit `node tools/mkhero-icon.mjs` (Server muss laufen; rendert mit vorhandenem Chrome, nur Entwickler) → `dartvader-180.png`, `dartvader-512.png`, `dartvader.svg`, `favicon.ico`; danach `?v=` in site/index.html, play/index.html, play/manifest.webmanifest und `CACHE` in play/sw.js hochzählen. `tools/mkstar-icon.mjs` (alter Chrom-Stern) und `tools/mkicon.mjs` werden nicht mehr benutzt.
- Service Worker nur unter HTTPS (nicht auf localhost), damit lokale Tests frische Dateien sehen. `/api/` wird nie gecacht.
  Neue Version (`controllerchange`) → App lädt sich einmal selbst neu, aber nie mitten im laufenden Spiel und nie in der Demo (die lebt nur bis zum Neuladen); beim Zurückholen
  der App (`visibilitychange`) wird nach Updates gesucht.
- **Server-Regeln:** keine npm-Pakete. Neue Endpunkte in `server/src/routes/`, Eingaben in `validate.js` prüfen, Fehler als
  `HttpError` mit deutscher Meldung. Schema-Änderungen nur als neuer Eintrag am Ende von `MIGRATIONS` in `db.js`.
  Statische Dateien nur über die Allowlist in `static.js` (neue Ordner dort eintragen). Content-Security-Policy erlaubt
  kein Inline-Skript (`script-src 'self'`) – Skripte immer als Datei. Server-Tests: `tests/server.test.mjs` (startet die App auf freiem Port).
- **Logging** (`server/src/log.js`): eine JSON-Zeile pro Ereignis → systemd-Journal. Felder `t, level, msg` (snake_case),
  `rid` (Request-ID, von nginx/Proxy übernommen oder neu, steht auch im Header `X-Request-Id` und bei 500ern in der Fehlermeldung),
  `u` (Nutzer-id). In Routen immer `c.log` benutzen (hat rid + u). Stufen: `error` = Programmfehler/5xx, `warn` = 4xx,
  fehlgeschlagene Anmeldung, Rate-Limit, App-Fehler, langsame Anfragen (> 1,5 s); `info` = Ereignisse (login, user_registered,
  friend_*, call_*, sync mit Änderungen, Start/Stopp, Migrationen); `debug` (nicht ausgegeben) = Leer-Syncs. Statische Dateien
  nur bei Fehlern. **Nie** E-Mail, Passwort, Token/Cookie loggen; IPs nur gekürzt (`anonIp`). App-Fehler aus dem Browser
  meldet `js/errlog.js` an `POST /api/client-log` (max. 5 je Seitenaufruf, Server drosselt 20/min je IP).
  **Dart-Scan-Protokoll:** jeder Versuch „Dart fotografieren“ schickt das Bild, das die Erkennung gesehen hat (JPEG ≤ 1200 px; nicht lesbares Foto → Original),
  mit Meta im Header `X-Scan-Meta` (Schritt decode/segment/straighten/features/ok, Fehler, Zeit, Maske, Zonen, Steckbrief) an `POST /api/dartscan`
  (nur angemeldet, nicht im Demo-Modus, 30/h je Konto). Ablage `DATA_DIR/dartscans/<Zeit>_<Nutzer-8>_<ok|fail>.jpg` + `.json`, die neuesten 300 bleiben;
  Log-Zeile `dart_scan` (info bzw. warn bei Fehlschlag). Zum Analysieren: neueste `*_fail.json` + Bild in `/var/lib/darts/dartscans` ansehen.
- Lokal mit Server: `Darts starten.command` (Node, Daten in `.data/`) oder Vorschau „darts-server“ (Port 8787, `.data/dev`).
- **Nicht als Datei öffnen:** Firefox/Chrome laden ES-Module nicht über `file://` (sonst schwarzer Bildschirm). `js/filehint.js`
  zeigt dann nach 1,5 s einen Hinweis. Lokal starten: `Darts starten.command` (Doppelklick, Node-Server auf 127.0.0.1,
  Port ab 8000, öffnet den Browser).
- Statistik wird **immer aus gespeicherten Matches berechnet**, nie als Zähler mitgeführt. Keine Statistik/Funktion entfernen.
- Animationen in der Konsole prüfen: `(await import('/js/ui/fx.js')).fxPlay('trophy', {score:180, name:'Test'})`,
  `__fxFreeze()` hält das Bild an (Seite im Hintergrund: Animationen per `document.getAnimations()` auf eine Zeit setzen).

## Dateistruktur
```
index.html              Gerüst, lädt css/, js/errlog.js (Fehler melden), js/main.js (type="module") und js/filehint.js
deploy/  nginx.conf · darts.service · install.sh (einmalig) · update.sh · start.sh · stop.sh · logs.sh · backup.sh; README.md (Betrieb)
server/src/             server.js · app.js · config.js · db.js · sessions.js · passwords.js · ratelimit.js · static.js ·
                        validate.js · friend-stats.js · backup.js · log.js · routes/ (auth, account, sync, friends, games, caller, client-log, dartscan)
css/
  tokens.css            Farben, Schriften, Muster (Raster, Gold-Schraffur, Kupferstich, Papier, Handlinie)
  base.css              Reset, Typo, Buttons, Tabs, Dialoge
  screens.css           Screens (Play, Setup, Spiel, Ausbullen, Leg-Info, Ergebnis, Statistik, Vergleich, Bots)
  fx.css                Vollbild-Animationen
fonts/                  league-gothic.woff2, cinzel.woff2, fell.woff2, fell-i.woff2, OFL-*.txt
bots/                   Optionale Bot-Bilder + bilder.json (Liste) + README.md
js/
  main.js               Boot, Rendering, Aktionen, Match-Ablauf, Ausbullen-Steuerung, Bot-Steuerung, Sprüche, Undo
  store.js              Laden/Speichern (Key `darts.v3`), Profile, Prefs, UI-Zustand, SYNC_KEYS, Save-Hook
  api.js                fetch-Wrapper zum Server (ApiError, deutsche Meldungen)
  caller.js             Eigener Caller: Aufnahme als Rohdaten über Web Audio (ScriptProcessor, eigener AudioContext mit Mikrofon-Abtastrate;
                        kein MediaRecorder – Safari „Decoding failed“) → WAV (mono 22 kHz, getrimmt, normalisiert), Server + IndexedDB
  sync.js               Konto (auth), Login/Logout, Delta-Sync mit dem Server (Meta in `darts.sync`)
  match.js              Match-Objekt, Werfer-Reihenfolge
  checkout.js           Feste Checkout-Tabelle (170–41 = Standard-Tabelle wie William Hill, D25 heißt in der App „Bull“, S25 „25“; mit 2 Darts 110/107/104/101 übers Bull) (1/2/3 Darts), Setup-Würfe, Doppelversuch, Summen-Eingabe fertig?
  x01.js                X01-Engine (Legs/Sets, Summe/Einzeldart, Undo, Matchstatistik)
  party.js              Highscore, Shanghai, Halbieren, Around the Clock
  cricket.js            Cricket: 20–15 + Bull, Treffer/Punkte, Sieg, Rundenlimit, Undo pro Dart, Bot-Ziel
  football.js           Fußball: Tore (Doppel ↔ gegenüberliegendes Doppel), Ballbesitz per Bull, Sieg bei N Toren, Bot-Ziel
  bulloff.js            Echte Scheibengeometrie (mm), Feld an Position, Ausbullen-Logik
  fx.js                 Welche Animation zu welchem Wurf (Töpfe, Zufall ohne Wiederholung)
  bots.js               Bots: Name, Farbe, Ziel-Average, Streuung (sigma, dsigma), Sprüche  ← zum Selbst-Ändern
  botsim.js             Bot-Wurfmodell: zielen + 2D-Normalstreuung, X01 und Partyspiele
  stats.js              Kennzahlen, Heatmap-Daten, relative Doppel-Bewertung (Stufen + Top 3), Schnellwahl (quickScores)
  history.js            Spielhistorie: Zeilen aller Spiele (historyRows, resultText), Spiel löschen (deleteMatch)
  demo.js               Testdaten-Generator (fester Seed, demo: true), einmalig einfügen / gezielt entfernen
  games.js              Spielmodi (Titel, Regeln)
  ui/ svg.js · board.js (Eingabe-, Heatmap- und Echt-Scheibe) · charts.js · play.js · setup.js · game.js ·
      bulloff-view.js · moments.js (Leg-Info) · result.js · stats-view.js (Unter-Reiter) · stats-extra.js ·
      compare.js · sheets.js · auth.js (Anmeldung) · friends.js (Reiter Freunde, Freundesprofil) · history.js (Spielhistorie) · aimboard.js (Eingabe-Scheibe mit Lupe) · caller.js (Screen Eigener Caller) · avatar.js (Bot-Bilder/Platzhalter) · common.js ·
      animpause.js (Daueranimationen nur im Bild) · fx.js · fx-core.js (Ebene, Partikel, Wackeln) · fx-anims.js (17 Animationen) · fx-art.js (Comic-SVGs)
sw.js, manifest.webmanifest, dartvader-180.png, dartvader-512.png, dartvader.svg, favicon.ico, Darts starten.command (lokaler Start per Doppelklick)
tools/  mkicon.mjs (Icon), mkstar-icon.mjs, calibrate-bots.mjs (sigma + dsigma per Simulation), screens.mjs + screens-diff.mjs (Screenshots, Stil-Vergleich, Leistung – nur Entwickler)
tests/  run.mjs + situations · football · insights · dartscan · dblspot · board-geometry · detect · bruch · checkout · x01 · party · stats · bulloff · fx · bots · demo · cricket · server · history · aimboard · caller
```

## Datenmodell (`localStorage['darts.v3']`)
```js
{
  version: 3, mainId, profiles: [{ id, name, createdAt, demo? }], // nur Menschen; Bots stehen in js/bots.js
  matches: [Match], current: Match | null,
  lineup: [{ id, team }],                                     // id = Profil- oder Bot-id ('sensei-wu' …)
  teamMode, anwurf: 'list' | 'bull', demoSeeded,              // demoSeeded: Testdaten wurden schon einmal eingefügt
  opts: { x01: { start, out, mode, target }, highscore: { rounds }, shanghai: { rounds }, halveit: {}, atc: { bull } },
  prefs: { voice: false, hints: true, dartInput: 'board' | 'keys', anim: true, ownCalls: true, showAvg: true },   // aimV: einmal auf 'board' umgestellt
  screen, tab, statsPid, statsPeriod, statsSub, cmpA, cmpB, game,
}
Match = { id, game, opts, demo?, first, startedAt, endedAt?, done, winners?, sides: [[id…]], playerIds, legs | turns, pending,
          bull?: { contenders, throws: [{ s, x, y }], rounds: [{ throws, group, winner }], winner, done } }  // x,y in mm
Leg  = { set, starter, winner?, turns: [Turn] }
Turn = { s, pid, startRem, input: 'sum' | 'darts', score, darts, bust?, out?, throws?: [{ n, m, before, target }] }
Cricket-Turn = { s, pid, v (Punkte), marks (Treffer), throws: [{ n, m }] }   // Match.pending = laufende Darts
Party-Turn = { s, pid, v, throws? }   // throws nur bei Bots: [{ n, m, before: null, target: null }]
```
- **Double In** (`opts.in = 'double'`, nur X01 über die Galerie-Kachel „X01 / Double In“ mit 101 · 301 · 701 · 1001, Setup › Mehr Optionen › Check-In; **nie** bei der 501-Karte – dort erzwungen `single`): eine Seite punktet im Leg erst ab ihrem ersten Doppel (Bull zählt als Doppel, das Doppel selbst zählt mit). Bis dahin Dart für Dart, Darts davor `x: true` (zählen 0), die öffnende Aufnahme `din: true`; Bots zielen solange auf D20; in der Karte steht „Erst ein Doppel · Double In“.
- Einzeldart-Eingabe für Menschen ab Rest ≤ 170. **Bots werfen immer Dart für Dart** (`throwDart(m, n, mult, { any: true })`).
- Doppelversuch (Double Out): Dart mit `before` gerade 2–40 oder 50.
- Teams: Werfer = `side[(Aufnahmen der Seite im Match) % Teamgröße]`. Ausbullen wirft der Erste der Teamliste.

## Server-Datenmodell (SQLite `/var/lib/darts/darts.db`)
`users` (id, email klein, username, username_key klein + UNIQUE, pw_hash scrypt) · `sessions` (token_hash SHA-256, Ablauf) ·
`user_state` (rev, state = JSON der SYNC_KEYS, state_rev) · `matches` (user_id, id, rev, deleted = Grabstein, data JSON) ·
`friendships` (requester_id, addressee_id, status pending|accepted) · `caller_clips` (user_id, score 0–180, WAV-Daten) ·
`games` (Online-Spiel: host_id, guest_id, status invited|active|done|declined|aborted, rev, data) · `match_confirms` (from_id, to_id, match_id, data).
Sync: Gerät schickt `{ since, upsert, remove, state? }`, bekommt Änderungen anderer Geräte seit `since`. Zustand nur bei
bekanntem Stand übernommen, sonst `stateConflict` → Gerät führt zusammen (Server-Basis + eigene Spieler). Laufendes Match
(`current`) und UI-Zustand bleiben lokal.

## Regeln der neuen Funktionen
- **Anmeldung** beim Start (`ui/auth.js`): E-Mail **oder Name** (ohne „@“ = Name, Groß/Klein egal; mit Namen nur anmelden, neues Konto nur per E-Mail) → Konto vorhanden? Passwort : Passwort festlegen (2×, mind. 8) + eindeutiger
  Name (3–20, Buchstaben/Ziffern/_.-, Groß/Klein egal eindeutig, Bot-Namen reserviert, Live-Prüfung). Hauptspieler = Kontoname
  (`ensureMainProfile`), Umbenennen nur über den Server. **Passwort vergessen** (Knopf im Passwort-Schritt): `POST /api/auth/forgot` (E-Mail oder Name, Antwort immer `{ok}`, max. 3 Mails je Konto/Stunde) → Mail über lokales `sendmail` (Postfix, `server/src/mail.js`, Absender/Link fest in `config.js`: `publicUrl`, nie aus dem Host-Header) mit Link `/?reset=TOKEN` (Tabelle `password_resets`, nur Hash, 60 min, einmalig) → App zeigt Schritt „Neues Passwort“ → `POST /api/auth/reset` setzt es, beendet alle Sitzungen und meldet dieses Gerät an. Zustellung (Relay/SPF) regelt Postfix. Erste Anmeldung übernimmt vorhandene lokale Spiele ins Konto
  (hat das Konto schon einen Hauptspieler, werden die lokalen Matches auf dessen id umgeschrieben). Abmelden sichert erst
  und leert dann das Gerät. Einstellungen: Konto (Name, E-Mail, Sync-Stand), Passwort ändern, Abmelden, Konto löschen.
- **Eigener Caller** (Backstage › Eigener Caller, Screen `caller`; nicht mehr in den Einstellungen): Zahl wählen (Beliebt + alle möglichen 0–180), aufnehmen
  (max. 5 s, Pegel + Zeit live), anhören, speichern/löschen. Wirft der **Hauptspieler** in X01 oder Highscore genau eine
  eingesprochene Zahl (kein Bust), spielt seine Aufnahme statt der Computerstimme (`prefs.ownCalls`, unabhängig von „Ansage“);
  weitere Computer-Ansagen warten, bis sie fertig ist. Ablage im Konto (`/api/calls`, PUT nur `audio/wav`, max. 400 KB, 200 Stück),
  Offline-Kopie in IndexedDB; Abmelden löscht die Kopie. Mikrofon braucht HTTPS (Permissions-Policy `microphone=(self)`).
- **Eingabe-Scheibe** (`ui/aimboard.js`, Standard für Einzeldarts in X01 und Cricket; Tastatur in den Einstellungen wählbar):
  eigene Scheibe im App-Stil (warm-dunkle Felder, leicht getönte Grün-/Rot-Ringe, Golddrähte, breitere Ringe für Finger).
  Finger drauf → Feld unter dem Finger leuchtet gold; nach 140 ms halten (oder beim Ziehen) erscheint die Lupe über dem Finger
  mit Fadenkreuz und Feldname; loslassen setzt den Dart (außerhalb des Double-Rings = daneben, dazu Knopf „Daneben“).
  Getroffene Felder leuchten (inneres und äußeres Single getrennt, auch bei Kamera-Darts aus der Position); ein Feld 2×/3× getroffen bekommt 2/3 helle Linien. Über der Scheibe drei Treffer-Kacheln (1 · T20 60 …, nächster Dart „Jetzt“), getroffene Felder der laufenden Aufnahme
  leuchten, an der Wurfstelle steckt ein kleiner Dartpfeil, die Nummer (römisch I · II · III) steht auf der Flight (`ui.aimPos`, nur flüchtig). Mauszeiger = Dartpfeil
  (Spitze = Treffpunkt). Lupe: runder „Glas“-Ausschnitt mit feinem Goldring, Dartpfeil statt Fadenkreuz, Feldname als Pille darunter. Ausnahme vom „kein Leuchten im Spiel“: nur diese Treffer.
- **Spielhistorie** (Screen `history`, Knopf im Reiter Spielen neben Einstellungen und unter Statistik › Verlauf):
  alle fertigen Spiele aller Modi, neueste zuerst, nach Monat gruppiert, Filter Alle · X01 · Cricket · Party. Zeile: S/N/=
  aus Sicht des Hauptspielers, Modus, Gegner, Datum, Ergebnis, Ø bei X01. Antippen → Fenster in der Mitte mit Details (X01-Tabelle bzw. Platzierung, `histSheet`)
  und „Spiel löschen“ (mit Bestätigung). Gelöscht wird aus `S.matches` → fehlt in jeder Statistik, Sync löscht es auf dem
  Server (Grabstein) → auch andere Geräte und Freundes-Statistik.
- **Backstage** (dritter Reiter, Ticket-Symbol; interner Schlüssel `friends`): ganz oben nur der eigene Name (`.bs-name`, kein Banner), in der Mitte die Freunde, ganz unten unter „Mehr“ vier Kacheln (nur Symbol + Titel) Spielhistorie ·
  Eigener Caller · Einstellungen · Kamera, darunter die Freunde. Der Reiter „Spielen“ hat keine Knöpfe für Historie/Einstellungen mehr.
- **Spieler-Banner** (`ui/banner.js`, `playerBanner`): im Backstage und oben im Freundesprofil. Kein Hintergrund, nur das Band
  von links bis rechts (Schwalbenschwanz-Enden): schwarz mit Flammen-Rand, Name groß in Karminrot, Ø 501 in Gold direkt daneben (keine Abzeichen mehr; im Backstage nur der Name, ohne Ø; ohne dunkle Kante rechts). Stil eines heraldischen Plakats – **kein** Queen-Wappen/-Logo nachbauen.
- **Trophäen/Pokale gibt es nicht mehr** (auf Wunsch komplett entfernt: kein `trophies.js`, keine Abzeichen im Banner, keine `prefs.badges`, Server ohne `badges`).
- **Freunde** (im Backstage): Suche nach Namensanfang, Anfrage → Annehmen/Ablehnen/Zurückziehen, gegenseitige Anfrage =
  sofort Freunde. Profil (Screen `friend`): 501-Kennzahlen des Hauptspielers, Formkurve der letzten 10, Spiele je Modus –
  vom Server aus den Matches berechnet (`friend-stats.js` → `js/stats.js`), keine Einzelmatches/Mitspielernamen.
- **Gegen Freunde spielen** (`js/online.js`, `ui/versus.js`, Server `routes/games.js`): Setup › Plus › Freunde › Freund wählen ›
  „Spielt auf meinem Gerät mit“ oder „Spielt auf seinem Gerät mit“. Aufstellungs-Eintrag `{ id: pid des Freundes (sein mainId),
  name, friend: { uid, mode: 'local' | 'remote' }, banner }`; Match bekommt `names`, `friends`, `banners` (Namen ohne eigenes Profil
  über `nameOf` → `m.names`). Jedes Spiel mit Gegner (Freund, Gast, Bot) startet mit dem VS-Intro: eigenes Banner rot,
  Gegner-Banner weiß (`variant: 'white'`); Bots mit Bild auf dem Band und ihrem Ø, Gäste ohne Ø (`addBanners` in `main.js`).
  · **Online** (`remote`): nur du gegen einen Freund, Anwurf ausgelost, kein Ausbullen. Einladung (`POST /api/games`, gilt 10 min)
  → beim Freund Fenster + Liste im Backstage → Annehmen. Laufendes Match steht in `games` (rev): wer dran ist, gibt ein und schickt
  den Stand (`PUT`, falscher rev → 409 mit aktuellem Stand), das andere Gerät fragt alle 1,2 s (`GET …?rev=`, nicht protokolliert).
  Eingabe/Undo nur für den, der dran ist bzw. die eigene letzte Eingabe (Knopf „Meine letzte Aufnahme zurücknehmen“ im Warte-Feld,
  solange der Freund noch keinen Dart eingegeben hat); Abbrechen beendet es für beide; keine Revanche-Taste.
  Am Ende speichert jedes Gerät das Match im eigenen Konto. `S.current.online = { gid, role, rev, status, other }`.
  · **Auf meinem Gerät** (`local`): am Ende geht das Match an den Freund (`POST /api/confirms`, offline über `S.outbox`).
  Er sieht es im Backstage ganz unten „Hast du diese Spiele gespielt?“ → ✓ übernimmt es in sein Konto (zählt dann in seiner
  Statistik), ✕ verwirft es. So kann niemand fremde Averages verderben.
- **Aktiver Spieler**: Karte komplett in Spielerfarbe + großer Name, Rest abgedunkelt, Leuchtbalken oben (`.turnbar`), Wechsel ≤ 300 ms.
  **Bot am Zug** (`.game.botturn`): keine Vollfarbe – Karte bleibt dunkel und glimmt nur leicht in seiner Farbe (Rand + Schein),
  Leuchtbalken neutral. Statt der Tastatur steht dann groß die Scheibe mit seinen Darts
  (Feldname neben jedem Dart) und darunter nur „Letzte eigene Eingabe zurück“; der Bereich behält die Höhe der eigenen Tastatur
  (`ui.padH`), damit oben nichts springt. Auf dem Handy keine kleine Scheibe in der Bot-Karte.
- **Average im Spiel ausblendbar** (`prefs.showAvg`, Zahnrad im Spiel bzw. Einstellungen): blendet die Ø-Angaben in den Karten und beim Bot aus.
  Ebenso „Darts im Leg anzeigen“ (`prefs.showDarts`, X01): blendet die Darts-Zahl des laufenden Legs in den Karten aus.
- **Setup**: ein Screen – Spieler & Bots · Spiel (Drehrad First to …) · Start; Anwurf standardmäßig „wer oben steht“, Ausbullen unter „Mehr Optionen“ (nur ab zwei Seiten,
  bei Solo ausgeblendet) · Start. „Mehr Optionen“ (aufklappbar, ohne Zusammenfassung):
  Jeder für sich/Teams, Startpunkte 301/501/701, Check-Out, Legs/Sets, Reihenfolge mischen, Spielregeln.
  Hinzufügen nur über **ein Plus** → Auswahlfenster: Freunde · Gast · Bot (Freunde zuerst). **Gast** = Name für genau dieses Spiel (kein Profil,
  keine Statistik, `{ id: 'g_…', name, guest: true }`, Name eindeutig gegenüber Profilen, Bots und Aufstellung, Live-Hinweis);
  beim Start landet der Name in `m.names` und der Gast fliegt aus der Aufstellung – nächstes Spiel neu eingeben.
- **Summen-Eingabe ohne OK**: kann keine weitere Ziffer mehr eine mögliche Aufnahme ergeben (43 → 430+ gibt es nicht,
  19, 100, 0 …), wird nach 220 ms automatisch übernommen (`entryDone` in `checkout.js`). Unmögliche Eingaben (179) → Hinweis.
  Die Eingabe steht im Querformat groß und mittig im freien Bereich über der Tastatur.
- **Checkout-Weg** steht direkt unter dem Rest in der Karte des werfenden Spielers (`.sbp-co`), nicht mehr im Ticker.
- **Solo**: ein Mensch allein spielt ohne Gegner (Setup zeigt „Solo starten“), alle Modi. Solo = **Training**: zählt weder als
  Sieg noch als Niederlage (Siege, Siegquote, Serie nur aus Spielen mit Gegner); Historie/Matchliste/Form zeigen „T“ bzw. „Training“.
- **Schnellwahl** über der Tastatur (X01-Summe, Highscore): gezählt werden nur die **letzten 50** eigenen Summen-Aufnahmen
  (ohne Busts, X01 nur außerhalb des Checkout-Bereichs = Rest vor der Aufnahme > 170); ab 30 davon die 8 häufigsten nach Wert,
  sonst ausgeblendet. Antippen zeigt die Zahl erst ~0,4 s groß im Eingabefeld (Kontrolle), dann wird sie übernommen.
  Shanghai/Halbieren behalten ihre Vielfachen.
  Auf dem Handy (hochkant, ≤ 600 px) gibt es im Spiel keine Schnellwahl und keine „… ist dran“-Leiste; die eingegebene Zahl steht groß (76 px), „Letzte“ in der Karte in einer Zeile, Zahl groß (30 px).
- **Kamera-Erkennung** (Anleitung für Nutzer: `KAMERA-ANLEITUNG.md`). Rollen: **Kamera-Gerät** (filmt, erkennt, schickt Würfe) und
  **Steuer-Gerät** (Scoreboard, Spiellogik, Korrektur); dazu **Ein-Geräte-Modus**. Dateien: `camera.js` (Start, Kamerawahl, Wake Lock),
  `calibration.js` (Assistent: Platzierung · 4 Punkte mit Lupe/verschiebbar · Overlay + Draufsicht · Testdart; `localStorage['darts.calib']`
  mit 32×18-Referenzbild), `homography.js` (eigene 4-Punkt-DLT), `board-geometry.js` (`scoreFromBoardMM`, Drahtabstand),
  `detect-core.js` (reine Bildverarbeitung: Blur, Differenz, Morphologie, Konturen, PCA-Achse, Spitze = schmales Ende, Takeout,
  Verrutscht, Konfidenz) im Worker `detector-worker.js`, `detector.js` (Ausschnitt ≤ 800 px, 12 fps, Snapshot-JPEG 320 px),
  `camera-link.js` + Server `routes/camlink.js` (**statt PeerJS**: 6-stelliger Code, Nachrichten über den eigenen Server, Abfrage
  ~0,5 s, Neuverbinden alle 3 s; `?join=CODE` verbindet direkt), `ui/camstation.js` (Kamera-Station/Ein-Geräte-Fenster).
  **Ablauf:** Handy (angemeldet) › Backstage › Kachel „Kamera“ startet das Kamera-Gerät (Raum gehört dem Konto). Eingerichtet wird am
  ANDEREN Gerät mit demselben Konto: Backstage (Abschnitt „Mehr“, nicht mehr im Reiter Play) zeigt „Kamera am Handy läuft“ (`GET /api/camlink/mine`, alle 5 s) → verbinden +
  Assistent `ui/camsetup.js` mit Livebild (`previewOn` → `frame` ~1/s, 640 px), Standbild (`still` → 1280 px), 4 Punkte mit Lupe,
  Overlay-Kontrolle, `calibrate { pts }` ans Handy, Testdart. Gleiches Bild wie zuletzt → Handy nimmt die alte Kalibrierung selbst.
  Kamera-Handy im **Stromsparmodus**: schwarzer Bildschirm, roter Punkt „Kamera läuft“, Antippen zeigt 15 s die Knöpfe; Erkennung
  640 px, 10 Bilder/s, nach 20 s Ruhe 4 Bilder/s. Erkennung prüft auch ohne Bewegung alle 0,9 s, gleicht Helligkeit aus, nimmt
  bei dauerhaft anderem Licht eine neue Referenz; ein Dart-Ende AUF dem Board schlägt eines daneben (sonst Bull = 0).
  Spitze: Bruchstücke eines Darts werden zusammengefasst (`mergeDart`), Breitenprofil entlang der Achse – Spitze am Ende GEGENÜBER
  der breitesten Stelle (Flight). Wertung erst 3 s nach dem 3. Dart und nur, wenn alle sicher (≥ 0,7) sind – sonst wartet sie auf OK.
  Regie zeigt im Spiel oben rechts über der Scheibe das Livebild (`ui/camview.js`, antippen → groß, rote Kreise = erkannte Darts);
  jede Kamera meldet ihren Gerätenamen („Kamera 1 · iPhone“). Einrichten Schritt 2: „Tippe auf die genaue Mitte der D20/D6/D3/D11“,
  Schritt 3: Punkte ziehen oder rechts „D20 neu setzen“ usw.
  **Präzision:** Kamera-Pose aus der Homographie (`poseFromH`, Brennweite aus den Bedingungen r1⟂r2 / |r1|=|r2|, nur wenn nicht entartet);
  Spitzenwahl über die Board-Normale (`tipByNormal`, bei schräger Kamera), sonst Flight-Profil. Feinstufe (`refineTip`, Hauptthread in
  `detector.js`): 160×160 Videopixel um die grobe Spitze, 4 Bilder gemittelt, gegen Vollauflösungs-Referenz, RANSAC-Achse nur aus
  Spitze+Barrel, Profil in 0,25 px → Subpixel-Spitze (synthetisch < 1 px); > 6 mm Abweichung → grob behalten. Bekannte Darts als Maske:
  stößt die Spitze daran, gilt sie als verdeckt (Sicherheit ≤ 0,75). Kalibrierung: Zusatzpunkte durch Tippen auf eine goldene Linie
  (Ring/Draht, dann ziehen), automatische Verfeinerung `calib-refine.js` (Ring- und Drahtkanten im Standbild, 14 Runden robuste
  Homographie, synthetisch 3,5 mm → 0,25 mm), Anzeige „Kalibrierung: ±x mm“. Markierungen: feines Fadenkreuz, „I · T12“, Farbe nach
  Sicherheit. Livebild im Spiel unter den Spielerkarten links.
  **Am Handy nur starten + aufstellen**, alles andere an der Regie: Zahnrad je Kamera (`camCtl`) → Objektiv (`listCams`/`cams`/`useCam`),
  Pause/Weiter (`pause`/`resume`), Debug (`debug`), Beenden (`stop`); Handy meldet `camStatus { text, paused }`.
  **Mehrere Kameras + Regie:** Läuft im Konto schon eine Kamera, fragt jedes weitere angemeldete Gerät auf dem Startbildschirm
  „Regie“ (Hauptgerät, hier wird gespielt) oder „Kamera“ (filmt mit). Die Regie verbindet sich mit ALLEN Kameras des Kontos
  (`/api/camlink/mine` → `codes`, neue Kameras werden automatisch dazugenommen), jede wird einzeln eingerichtet (`camRemote` mit Code).
  Sehen 2+ Kameras denselben Dart, wartet die Regie bis 1,2 s und führt zusammen (`camfuse.js`: gleich → sicherer, uneinig → gelb).
  Keine CDN-Bibliotheken (CSP `script-src 'self'`): kein OpenCV.js, kein PeerJS, kein QR-Code – stattdessen Code + „Link teilen“.
  Im Spiel X01 (`camPad` in `ui/game.js`): statt Tastatur große Eingabe-Scheibe mit den Treffern (mm → `mmToAim`), darunter 3 Kästen;
  Kasten antippen → aufs richtige Feld tippen (oder „War daneben“); ohne Auswahl trägt ein Tipp aufs Board selbst einen Dart ein;
  „Tastatur“ nur als Notfall. Cricket: `camBar` (3 Slots, Mini-Board) über der Tafel. Logik `camAdd/commitCam` in `main.js`; nach 3 Darts 2 s Countdown (`prefs.camAuto`), dann Dart für
  Dart in die Engine. Setup-Schalter „Mit Kamera-Erkennung spielen“ (`prefs.camPlay`, nur X01/Cricket). Bots/fremder Zug: ignoriert.
- **Mikrofon** (`js/voice.js`, Knopf unten links im X01-Spiel): Browser-Spracherkennung (Deutsch). Gezählt werden nur mögliche Aufnahmen 0–180 (nicht 163, 166, 169, 172, 173, 175, 176, 178, 179)
  (Ziffern oder Wörter wie „siebenunddreißig“, „hundertvierzig“) und „Bust/nichts/null/überworfen“ = 0, alles andere ignoriert.
  Mehrere Zahlen nacheinander = mehrere Aufnahmen. Angesagt geht auch unter 170 Rest (`submitSum(m, v, { voice: true })`, Turn-input
  'voice', Finish mit Dartzahl aus der Checkout-Tabelle, keine Einzeldarts → zählt nicht in die Doppelquote). Eigene Ansagen der App
  werden ignoriert. **Checkout-Modus** (Rest ≤ 170, Einzeldarts): Dart für Dart in der Wurf-Reihenfolge ansagen – „Single/Einfach“,
  „Double/Doppel“, „Triple/Tripel“ + Zahl, „Bull“ (50), „25“/„Single Bull“, „daneben/null/miss“ (0); auch „D16“, „T20“; ohne Vorsatz =
  Single (`parseDarts`). Jeder Dart wird wie ein Tipp auf die Scheibe rechts eingetragen (`aimCenter` → `aimDart`). Weiter:
  solange das Mikrofon an ist, sagt die App nichts (keine Computerstimme, kein eigener Caller). Eine Zahl wird
  eingetragen, sobald sie 0,7 s stabil erkannt ist (Zwischenergebnisse), „1“ zählt sofort als 1. Mikrofon aus, sobald man das Spiel verlässt.
- **Bruchchallenge** (`js/bruch.js`, `ui/bruch.js`, Screen `bruch`): Level wählen (Leicht · Mittel · Schwer · Extrem) → 3 zufällige
  von 100 Herausforderungen (25 je Level, selbst geschrieben, selbst prüfbar), Countdown 1 Stunde. Abhaken mit ✓; alle drei = Sieg.
  „Abbrechen“ verwirft sie ohne Spur. Ende (alle geschafft, Zeit um, Aufgeben) → als Match `game: 'bruch'` in `S.matches` (Historie „Party“, Sync, nicht in 501-Statistik).
  Laufende Challenge in `S.bruch` (nur lokal).
- **Partyspiele (Galerie, `js/partygames.js`, `ui/partybrowse.js`, Screen `partyBrowse`):** Auf Play stehen die Kacheln aus `prefs.partyTiles`
  (Standard Cricket · Fußball; X01 und Challenge nur über die Galerie, X01 dort ganz oben; immer 3 Kacheln pro Reihe), dahinter eine Plus-Kachel → Galerie: oben „Entdecken“ (alle Modi, die noch nicht
  auf Play sind, mit Name + Kurzregel, Plus = hinzufügen), ganz unten „Auf deinem Play-Reiter“ (nur Kachel + Name, keine Erklärung) mit Stift → Minus auf jeder Kachel. Spielbar: Cricket, Fußball,
  Challenge, X01, Shanghai, Halbieren, Around the Clock, Highscore (die `retired`-Modi sind spielbar, sobald sie auf Play stehen). 10 kommende Modi (`SOON`:
  Killer, Bob's 27, Baseball, Golf, Gotcha, Tic Tac Toe, Mickey Mouse, Scram, 121, Nine Lives) sind nur Kacheln: auf Play ausgegraut mit „Bald“, nicht antippbar.
- **Ausbullen** (nur Matchbeginn, alle Modi, ab 2 Seiten): Finger halten → Lupe, loslassen setzt, dann Rückgängig/Bestätigen.
  Nächster am Mittelpunkt gewinnt; mehrere im Bull bzw. (ohne Bull) mehrere im 25er oder exakt gleich weit → nur diese nochmal.
- **Animationen** (`js/fx.js`):  26, 60 (4 s) · 100–120 Topf (4 s) · 121–179 Topf (5 s) · 180 Pokal (7 s) ·
  Finish 2–60 (2 s), 61–99 (4 s), 100–167 Atomrakete (5 s), 170 Big Fish (8 s, nur Checkout). Mehrere Phasen (Aufbau, Höhepunkt,
  Ausklang; letzter Ausklang über `--dur` in `fx.css`). Nur X01 + Highscore, keine Busts, keine für Bots (nur Andeutung in der Karte).
  Zufällig, nie zweimal dieselbe hintereinander. Antippen überspringt; nach Finish-Animation die Leg-/Set-Info. Abschaltbar (`prefs.anim`).
- **Bots** (klassisch, Ereignis-Sprüche): Sensei Wu Ø 46, Super Mario Ø 42, Shrek Ø 48.
  Stärke = zwei Streuungen: `sigma` (Scoring) und `dsigma` (nur auf Doppel → Checkout-Quote, Ø 40 ≈ 15 %, Ø 50 ≈ 19,5 %,
  Ø 100 ≈ 42 % pro Dart). Kalibriert mit `node tools/calibrate-bots.mjs`: **Ø pro Leg, gemittelt über viele Legs** = avg
  (so wie man ihn im Spiel sieht; der Schnitt über alle Darts liegt ~2,5 darunter). Averages 40/42/…/50 zufällig verteilt.
  Zielen T20, im Finish nach Checkout-Tabelle, im Partyspiel aufs jeweilige Ziel. 3 Darts ≈ 2 s. Mindestens ein Mensch pro Spiel.
  Bots nicht in Statistik/Profilwahl. Sprüche: max. 3 pro Spiel und Bot (Start · ein Moment · Ende).
  Undo nimmt die letzte menschliche Eingabe zurück, Bot-Würfe danach mit.
- **Bots mit Zufallssprüchen** (Feld `random` in `js/bots.js`): Jensn Huang Ø 50, Michael Jackson Ø 44 (`startLine` „Hee-hee!“),
  Phil Taylor Ø 100 (immer 100; Sprüche gewichtet 60/20/20, Wiederholung erlaubt), Dreimac Ø 40. `planLines()` lost zu Spielbeginn
  2 Sprüche und 2 eigene Aufnahmen (2.–8., nie die erste) aus; gesagt wird nach genau diesen Aufnahmen, unabhängig von Ereignissen.
  Keine Ereignis- oder End-Sprüche für diese Bots. Avatare sind gezeichnete SVGs (`art` → `ART` in `ui/avatar.js`).
  Bilder optional: Datei in `bots/` + Eintrag in `bots/bilder.json` (hat Vorrang vor dem gezeichneten Avatar).
- **Sync löscht nur ausdrücklich** (`S.pendingRemove`, gesetzt von deleteMatch, Testdaten entfernen, Alle Daten löschen, Undo nach
  Spielende): Fehlt ein bekanntes Match nur lokal (z. B. alter Stand aus einem zweiten Tab), wird es NICHT gelöscht, sondern per
  `since = 0` neu geholt. (Vorher hat das am 23.11. zwei Matches im Konto gelöscht.)
- Überblick ohne die Zeile Matches · Siege · Längste Serie.
- **Diagramme schlicht** (`chartBox` in `charts.js`, `.has-tg`): nur Titel, Linien/Balken; Achsen-Zahlen, Werte, Legende und Erklärung
  erscheinen erst nach Antippen (5 s, nochmal tippen = aus, `reveal.js`). Ohne Zahlen ist das SVG auf die Linien/Balken gezoomt (`data-crop`),
  Antippen zoomt die viewBox weich auf `data-full` heraus, dann blenden Achsen/Legende ein (kein Leerraum im Ruhezustand). Verteilung zeigt immer gerundete Prozente über und den Bereich (0+ · 20+ · … · 180) unter den Balken, die Anzahl erst nach Antippen; „Aufnahmen im Leg“ zeigt die Ø-Werte über der Linie immer (`.bv.pc`).
- **Versuche erst auf Tippen** (`js/ui/reveal.js`, `rv()` + `.has-rv`): Statistik-Karten mit Quote zeigen nur die Prozente;
  Antippen blendet „Treffer / Versuche“ weich ein, nach 6 s (oder nochmal tippen) wieder aus, rechts neben der Zahl (Doppelquote, Lieblingsdoppel, Quote nach Bereich, Gesamt-Doppelquote, Doppel-Fenster, Freundesprofil).
- **Match-Statistik** (`x01Table`): Ø, First 9, Legs, Höchste, „60+ / 100+ / 140+“ in einer Zeile, „180er“, Höchstes Finish,
  Doppelquote (Treffer/Versuche, nur Double Out), Bestes Leg – keine Gesamt-Darts. Statistik › Scoring: „60+ / 100+ / 140+“ und „180er“ nebeneinander
  je eine Karte; die Verteilung der Aufnahmen zählt nur das Scoring (Rest vor der Aufnahme über 170).
- **Statistik**: Überblick-Karte „Lieblingsdoppel“ = Doppel mit der besten Quote (statt Bester Average). Drei Unter-Reiter Überblick · Doppel · Scoring (nur 501). Aktiver Reiter groß im Vordergrund, die anderen
  treten zurück (kleiner, blasser), roter Strich gleitet mit. „Scoring“: Average pro Match (lange auf den Titel drücken → kleines Menü oben links: Average · First 9 Average, `ui.avgKind`, Standard Average) · Verteilung der Aufnahmen · Doppelquote gesamt · Aufnahmen im Leg (`legCurve` in `situations.js`, `legCurveChart`: Ø der 1., 2., 3. … Aufnahme von 501 bis 170,
  beste gold) · Doppelquote gesamt (kumuliert: Gesamtquote nach jedem Match, Kurve erst ab 100 Doppelversuchen, `cumulativeDoubles`/`DBL_MIN` in `stats-extra.js`) · Verteilung der Aufnahmen – sonst nichts („Wann du gut wirfst“ entfernt). Checkout steht im Überblick. Die Abschnitte „Legs“ und „Matches“ sind auf Wunsch entfallen (Spiele: Backstage › Spielhistorie)
  (Bestes Leg steht im Überblick). **Modi in der Statistik** (im selben Fenster wie der Zeitraum, lange auf „Stats“): Standard nur 501; weitere X01-Modi aus der eigenen Historie (Startwert, mit Double In getrennt, `modeKey`) zuschaltbar (`S.statsModes`, lokal, bleibt gespeichert; Chip mit ✕ = zurück auf 501). `setStatsModes` in `render()`, `matchesOf` filtert über `inStats`; Freundes-Statistik auf dem Server bleibt immer 501. Partyspiele haben keine 501-Werte und stehen nicht in der Liste. Zeitraum: Standard immer „Gesamt“
  (beim Öffnen des Reiters und beim Start zurückgesetzt), ändern durch langes Drücken auf den Reiter „Stats“ → Auswahlfenster; ein anderer
  Zeitraum erscheint als Chip mit ✕ (zurück auf Gesamt). Alte Werte `scoring/checkout/history` von `statsSub` → „Scoring“. Doppelfarben relativ zur eigenen
  Gesamtquote: ≥1,5× grün · ≥1,15× hellgrün · ≥0,85× gold · ≥0,5× orange · darunter rot; unter 10 Versuchen neutral.
  Heatmap-Scheibe im Stil der Eingabe-Scheibe; keine Hervorhebung der 3 besten mehr (kein Silber-Rand, keine Ringe in der Liste). Liste immer „beste zuerst“ (ganz unten gescrollt bleibt ein leichter Verlauf) (bewertet erst ab 10 Versuchen), ohne Sortier-Umschalter; Box zeigt die ersten 4, die 5. läuft aus; rechts oben darüber groß die Gesamt-Doppelquote (füllt den Platz neben der Scheibe), Tabelle unten, Rest per Scrollen in der Box. Keine Farblegende.
  Verlaufsdiagramme: y-Achse passt sich den Werten an (`axisRange` in `ui/charts.js`), Quoten nie über 100 %.
  Gleiche Logik im Vergleich (jede Scheibe relativ zum eigenen Spieler).
  Doppel antippen (Scheibe oder Liste) → Fenster mit Trefferquote und – bei Fehlwürfen – inside (ins Board, nicht das Doppel) gegen outside (daneben, 0) als geteilte Linie
  in % aller Versuche, „0“ = daneben, Busts zählen mit (`doubleAttempts().outcomes`, `doubleMisses` in `stats.js`).
  Punkte im Verlaufsdiagramm antippen → Match-Detail (wie Rekord-Karten). Unter-Reiter ohne Unschärfe/Skalierung (nur Schriftgröße).

- **Testdaten** (`js/demo.js`): ~60 × 501 über 90 Tage (Hauptspieler, „Test-Tim“, „Test-Ben“) + 5 Partyspiele, Würfe aus dem
  Wurfmodell (über 170 als Summe, darunter Einzeldarts), verschiedene Lieblingsdoppel. Einmalig beim Start (`S.demoSeeded`,
  bleibt auch nach „Alle Daten löschen“ gesetzt). „Testdaten entfernen“ in den Einstellungen löscht nur `demo: true`.

- **Nur noch der Hauptspieler als Profil** (`dropExtraProfiles` in `sync.js`, bei jedem `ensureMainProfile`): alte Zweitspieler/Gäste
  früherer Versionen werden entfernt (auch wenn ein altes Gerät sie per Sync zurückbringt), ihr Name bleibt in `m.names` der Matches.
  Statistik/Vergleich gibt es damit nur für den Hauptspieler.
- **Einmaliger Daten-Neustart** (`S.cleanV`): beim ersten Start nach Update 4 wurden alle Matches und alle Spieler außer dem
  Hauptspieler gelöscht; keine Testdaten mehr. `demo.js` bleibt für spätere Tests erhalten.

- **Cricket** (`js/cricket.js`): 20, 19, 18, 17, 16, 15, Bull; 3 Treffer schließen (Double 2, Triple 3, 25 = 1, Bull = 2).
  „Mit Punkten“: Treffer auf eigene, beim Gegner offene Felder zählen Feldwert; Sieg = alles zu und nicht hinten.
  „Nur Schließen“: wer zuerst alles zu hat. Rundenlimit (15/20/25) → meiste Punkte, dann meiste Treffer.
  **Die Tafel ist die Eingabe** (`ckBoard` in `ui/game.js`): Mitte die Zahlen 20–15 als Knöpfe Single · Double · Triple
  (kleine Ringe um die Zahl: 1 = Single, 2 = Double, 3 = Triple), Bull als 25 (1 Ring) · Bull (2 Ringe); links/rechts die Treffer der Spieler (gerade Seiten links, ungerade rechts):
  1 = Schrägstrich, 2 = X, 3 = X im Kreis. Haben alle ein Feld zu, wird die Zeile durchgestrichen und gesperrt.
  Leiste darüber: 3 Dart-Felder, Rückgängig, Daneben. Keine Dartscheiben-Eingabe. Bot am Zug: Tafel bleibt (gesperrt), nur eine winzige
  Scheibe neben seinem Namen in der Karte. Keine Animationen, nicht in der Statistik.
  Bots zielen auf die höchste offene Zahl bzw. punkten, wenn sie hinten liegen.

## Stand
Update 1 (Meilensteine 1–4), Update 2 (Setup, Ausbullen, Animationen, Bots, Statistik) und Update 3 (Queen-Look zurück,
Spieler-Plus, Schnellwahl, längere Animationen mit Pokal, Testdaten) und Update 4 (Daten-Neustart, langsame Lichtlinie,
vier neue Bots mit Zufallssprüchen) erledigt. Danach: Cricket, Eingabe ohne OK, Checkout unter dem Rest, Solo,
Bots neu kalibriert (Ø pro Leg + Doppelquote), Queen-Look mit neuen Schriften (League Gothic, IM Fell) und handgemachten Details,
Server mit Konto per E-Mail, Sync und Freunden mit Statistik (Betrieb über nginx + systemd), Stand 17.11.2026.
Danach: Trophäen, Spieler-Banner, gegen Freunde spielen (online und auf einem Gerät mit Bestätigung).
Offen: E-Mail-Bestätigung.

- **Haupt-Reiter** (Spielen · Statistik · Backstage, `tabsBar`) schweben als Pille (max. 420 px breit, Reiter eng beieinander) unten in der Mitte und tauchen beim Öffnen von unten auf.
  In der Statistik taucht darüber eine kleine Symbol-Pille auf (`.subpop`): Überblick (Krone) · Doppel (Doppelring-Bögen über die Breite, Bögen faden links/rechts aus, zwei Segmentlinien faden nach unten aus, Feld dazwischen orange) · Scoring (Kurve); Zeitraum: lange (0,5 s) auf den Reiter „Statistik“ drücken
  (`SUB_ICONS` in `stats-view.js`). Die App startet immer im Reiter Spielen; in der Statistik ist beim Start und beim Öffnen des Reiters immer Doppel (Mitte) gewählt. Wechsel auch per Wischen links/rechts
  (`touchstart/touchend` in `main.js`, nicht auf Scheibe/Diagramm/Liste). Statistik-Kopf ohne Namen; anderer Zeitraum erscheint als Chip.
- **Kein knallweißer Hintergrund:** Rekord-Karten, Top-5-Listen, Leer-Karten, Regeln sind dunkel (schwarz, Goldrahmen + Innenlinie, Creme-Schrift) – Block am Ende von `screens.css`. Keine neuen Cremeflächen. Rahmen-Rangfolge: Rekord-Karten kräftig (2 px Gold + Innenlinie), Diagramme und Top-5-Listen leichter (1 px gedämpft). Gleitender Schnitt im Diagramm durchgezogen, aber handgemacht: Rot leicht ungleich (Verlauf `AVG_INK` in `charts.js`), dunkler versetzter Druck darunter, `#rough`.
- Reihenfolge im Statistik-Reiter Scoring: Average pro Match (umschaltbar auf First 9 per langem Drücken auf den Titel) · Verteilung der Aufnahmen (lange auf den Titel drücken → Aufnahmen im Leg; Standard Verteilung, `ui.distKind`) · Doppelquote gesamt. Umschalt-Titel: `pickTitle(id, …)` in `stats-extra.js`, offenes Menü `ui.chMenu`, Aktion `chKind`.
- Reiter Spielen ohne Namen/Ø-Kopf oben (Kennzahlen nur im Reiter Statistik, Name in den Einstellungen).
- Die Bruchchallenge heißt in der App nur noch **„Challenge“** (`GAMES.bruch.title`, Screen-Titel, Ergebnis); intern bleibt der Schlüssel `bruch`.
- Freundesliste im Backstage: ab 4 Freunden eigene Scroll-Box (3 sichtbar, der 4. läuft aus, `.fl-scroll`).
- Versteckte Statistik-Zahlen erscheinen auf allen Geräten nur per Klick/Tippen (kein Einblenden beim Darüberfahren mit der Maus).
- Haupt-Reiter heißen **Play · Stats · VIP** (früher Backstage; VIP mit Kronen-Symbol `vip`; intern weiter `play`/`stats`/`friends`).
- Wappen auf Start-Splash und Anmeldung: `crestLine()` (svg.js, schlicht: ohne Strahlen, Lorbeer, Schraffur) – Stil der Reiter-Leiste: dunkle Flächen, Konturen mit Verlauf Gold → Orange → Rot, warmes Leuchten.
- X01-Karte im Reiter Play ebenfalls im Kontur-Stil: 501 bleibt weiß, warmer Verlauf im Hintergrund, Abzeichen dunkel; kein Spielen-Knopf – die ganze Karte ist der Startknopf (atmende Glut, darüber wörtlich „First to X Legs“ (Anzahl wählt man erst im Setup) `.hero-line`, kein Play-Knopf, beim Darüberfahren keine Veränderung, `.hero-go`).
- **Fußball** (`js/football.js`, Partyspiel, immer 1 gegen 1): Seite 1 hat das Tor `opts.goal` (D16/D20/D6/D19), Seite 2 das
  gegenüberliegende Doppel (16 ↔ 4, 20 ↔ 3, 6 ↔ 11, 19 ↔ 1). Ball frei zu Beginn und nach jedem Tor; 25 oder Bull = Ball (auch Ballgewinn),
  Ball bleibt über die Aufnahme hinaus; mit Ball auf das gegnerische Doppel = Tor. Sieg bei `opts.target` Toren (3/5/7). Eingabe `fbPad`:
  25 · Bull · D(Gegner-Tor) · Daneben, was gerade zählt leuchtet; Bot zielt ohne Ball aufs Bull, mit Ball aufs Tor. Nicht in der Statistik.
- Statistik-Unter-Reiter in der Pille: Überblick = „1 2 3“ steigend (Zahlen), Doppel = Doppelfeld-Symbol, Scoring = Kurve. Überblick: Average, 6 Karten, darunter große Doppelquote-Karte
  und der Checkout-Bereich (Höchstes Checkout, Quote nach Bereich, Top 5). Doppel-Reiter: nur Scheibe + Liste (breit: Liste genau so hoch wie die Scheibe, `fitDblList` in main.js); nur das beste Doppel leuchtet weiß umrandet.
- Reiter Play: große 501-Karte ohne X01-Abzeichen/Titel – spielt **immer 501** (Startpunkte nicht umstellbar, `ui.x01Var = '501'`).
  X01 steht zusätzlich als letzte Kachel unter „Partyspiel“ – dort nur die anderen Startwerte 101 · 301 · 701 · 1001 (`ui.x01Var = 'other'`, `X01_OTHER`).
- **Flüssig beim Antippen:** `save()` speichert erst nach dem Zeichnen (zusammengefasst, `flushSave()` beim Verlassen/Verstecken der Seite und vor Reload);
  die Statistik wird zwischengespeichert (`cachedStats`) und nur bei geänderten Matches/Zeitraum neu berechnet. Seiten-Scrollbalken-Platz ist reserviert (`scrollbar-gutter: stable`).
- **Auffällig** (Statistik › Zahlen ganz unten, `js/insights.js`, 501-Matches im Zeitraum): Matchdart-Nerven (Doppelquote bei Matchdarts vs. sonst),
  Entscheidungsleg (Ø im letzten möglichen Leg vs. Schnitt), Bust-Schock (Ø der Aufnahme direkt nach einem Bust), Erster Versuch oder Nachwerfen
  (Doppelquote erster Doppel-Dart der Aufnahme vs. nach Fehlwurf), High Finish (Doppelquote, wenn die Aufnahme bei Rest ≥ 100 begann, vs. sonst), Wochentag (bester/schwächster). Tageszeit wird nicht mehr angezeigt.
  Je Karte Zahl + ein Satz; Mindestmengen (10 Aufnahmen / 6 Doppelversuche), sonst „Noch zu wenig Daten“.
- „Spiel fortsetzen“ (Reiter Play) hat rechts einen Mülleimer (`discardCurrent`): löscht das laufende Spiel nach einer Nachfrage (online: beendet es für beide).
- Kacheln unter „Partyspiel“ nur mit Symbol (kein Name); der Name steht nach dem Antippen im Setup unter der Leiste, mittig, mit Logo links daneben (`.su-title`, bei der großen Karte „501“).
- Backstage ohne Bewegung: keine Lichtpunkte (`.glint`), kein Funkeln, keine Animationen (Block am Ende von `screens.css`).
- „First to … Legs/Sets“ im Setup ist ein **Drehrad** (`js/ui/wheel.js`, `wheelHTML`/`initWheels`): einrastende Walze, Mitte gilt, Legs 1–20, Sets 1–10; antippen dreht hin, mit der Maus ziehen (mit Schwung); am Handy ein Haptik-Tick je Zahl (Android `vibrate`, iPhone über verstecktes `<input switch>`).
- Setup-Spielerliste: kein „Du“-Schild; Hoch/Entfernen erscheinen erst nach Antippen des Spielers (`ui.prowSel`).
- Setup-Startknopf (`.start-pill`): dunkle Pille im Stil der Reiter-Leiste (Goldrand, Innenlinie, warmer Schein, Leuchtstrich unter dem Wort), Dock ohne Goldlinie.
- **App-Name: Dartvader** – immer mit kleinem v, nie „DartVader“ (Wunsch 10.12.2026; Versalien „DARTVADER“ nur im Logo-Schriftzug) (Titel, Manifest, Home-Bildschirm, Wappen-Band „DARTVADER“). Wappen (`crestLine`) in Stahl → Glut-Rot mit tiefrotem Leuchten.
  Rechtlich: **keine** Star-Wars-Motive verwenden (kein Helm/Maske, kein Laserschwert, kein Imperiums-/Sith-Zeichen, kein Todesstern, keine
  Film-Schrift, keine Atem-Geräusche, keine Zitate). Nur eigene Darts-Heraldik + dunkle Farben. Der Name ist ein Wortspiel nah an einer
  geschützten Marke – vor kommerzieller Veröffentlichung juristisch prüfen lassen.
- Setup-Kopf (`.su-title`) wie die große 501-Karte: Name/Zahl groß (League Gothic) in Creme mit rotem versetzten Schatten, `#ink`, warmes Glühen dahinter.
- **Bot-Bilder nur in der Bot-Auswahl** (Spieler hinzufügen › Bot). Sonst überall nur der Name: Setup-Liste (Zusatz wie „Bot · Ø 42“ erst nach Antippen der Zeile),
  Spielerkarte im Spiel, VS-Intro, Ausbullen, Ergebnis-Sprüche – keine Avatare.
- Höchstes Checkout (Rekord-Karte): Antippen zeigt, wie es geworfen wurde („Single 3 · Doppel 16“, `checkoutHow`); ohne Einzeldarts ein Hinweis.
- **Lieblingsdoppel** (Einstellungen, `prefs.favDbl` 16 · 18 · 20, Standard 20): `setFavDouble` in `checkout.js` (bei jedem `render()` gesetzt). Bei D16/D18 bevorzugt `route()` Wege mit gleich vielen Darts, die auf dem Lieblingsdoppel enden (Vorbereitung Single > 25 > Triple > Bull; Bull-Finishes bleiben); Setup-Würfe lassen bevorzugt das Lieblingsdoppel stehen. D20 = feste Tabelle.
- Fußball-Abzeichen/Kachel silbern (nicht grün).
- **Trefferstelle im Doppel** (`ui/dblspot.js`): Checkt ein Mensch in X01 (Double Out) mit einem einzeln erfassten D1–D20 ein Leg/Match, kommt danach
  sofort (vor Animation, Ansage, Leg-Info/Ergebnis) Vollbild „Wo hast du genau getroffen?“ im Queen-Plakat-Stil (Strahlenkranz, Eck-Ornamente, Sterne, Titel mit versetztem Druck, Feld mit Raster + Goldrahmen; „Überspringen“ nur blass) mit nur dem Doppelfeld groß,
  **immer so schräg wie auf der Scheibe** (`rotOf`). In der Statistik erscheint das Doppel (nur das Feld, Goldrand, jeder Treffer ein schwarzer Punkt) groß an Stelle der Heatmap-Scheibe, die Scheibe blendet fast ganz aus (`.heat-board.has-spot`, `.hb-spot`, Feld antippen schließt; Feld leuchtet + glitzert: Glanz, wandernder Lichtstreif, pulsierender Schein, Funkeln); das Info-Fenster (Quote + inside/outside) liegt mit im Quadrat der Scheibe – darunter wird nichts länger. Antippen speichert `throw.spot = { a: −1…1 quer, r: 0 innen … 1 außen }` am Checkout-Dart, „Überspringen“ geht weiter.
  Bots pausieren solange (`ui.dblSpot`). Statistik › Doppel: Doppel antippen → im Fenster das Doppel groß mit einem Punkt je Treffer (`fullStats().spots`).
- **Sprache** (Einstellungen › Sprache, `prefs.lang` 'de' | 'en', nur dort umstellbar): Die Oberfläche wird weiter auf Deutsch erzeugt; bei Englisch übersetzt `js/i18n.js` (`translate`) das fertige HTML in `render()` vor dem `morph` – Texte zwischen Tags und placeholder/aria-label/title/data-t, exakt über `DICT`, mit Zahlen/Namen über `PATTERNS`. Fehlt ein Text, bleibt er Deutsch → **neue Texte immer in `DICT` eintragen.** Nicht übersetzt: Challenge-Aufgaben, Bot-Sprüche, lange Spielregeln, Kamera-Assistent-Details, Server-Fehlermeldungen. Tests: `i18n.test.mjs`.
- **Bewegung in den Kästen** (Einstellungen, `prefs.motion`, Standard an): aus → `html.no-motion`, alle Daueranimationen an Karten/Kacheln/Leisten/Hintergründen stehen still, Funkeln/Lichtstriche/Schimmer weg; Wurf-Animationen (.fx) regelt weiter „Animationen“.
- Einstellungen ohne Knopf „Alle Daten löschen“ (auf Wunsch entfernt; einzelne Spiele löscht man in der Spielhistorie).
- **Profil** (VIP › oben der Name in Gold (ohne Kasten/Orange) mit goldenem Stift `.bs-namebox`, antippen → Fenster `profile` im Look der Reiter-Leiste `.vipsheet`): Name ändern, E-Mail, Daten-Stand, Passwort ändern, Abmelden, Konto löschen.
  Die Einstellungen enthalten nur noch App-Optionen (Ansage, Checkout-Hilfe, Anzeige, Kamera, Eingabe).
- **Farbwelt Gold · Silber · Orange (seit 25.11.2026, gilt vor älteren Farbangaben; Gitarre/Blau und Gold-Silber ohne Orange wurden verworfen):**
  warmes Schwarz (`--ink #0b0a08`), Creme-Text, Gold für Rahmen/Akzente, Silber (`--silver #c8ccd0`) für Linien/Kanten, Akzent Orange statt Rot
  (`--red` ist jetzt #f7751f wie iPhone-Pro-Orange, `--red-d` #b5480b; Gold #e3ae2b, Gold hell #f7d46a), orangefarbenes Glühen; leuchtendes Orange gern mit weichem, natürlichem Verlauf dahinter (heller Kern → Orange → Bernstein, unscharfer Schein). Kein Blau. Dartscheiben behalten ihre echten Rot/Grün-Felder.
- **Eigener Dart** (VIP oben unter dem Namen, über die ganze Breite, groß, Flight links/Spitze rechts): Profil › „Dart fotografieren“ (Kamera/Datei).
  `js/dartscan.js` (auch für gemaserte Holztische): Bandpass = leicht geglättet minus stark geglättet (Maserung und Lichtverlauf fallen weg) →
  Schwelle aus der Bildverteilung → Teile über einen Saum verbinden, Dart-Fläche wählen (groß × länglich) + Teile auf der Achsen-Verlängerung (Flight) →
  Hysterese für Spitze/Ränder → Kanten gegen die Tischfarbe ohne Dart nachschärfen → Löcher füllen. `straighten`: je Spalte entlang der Achse die
  halbe Breite, **spiegelsymmetrisch zur Mittellinie** (Flight wird voll, auch wenn eine Kante kaum Kontrast hat), geglättet, Krümel an den Enden weg;
  Flight nach links. **Danach kein Foto-Ausschnitt mehr, sondern ein Dart-Steckbrief** (`js/dartspec.js`, `features`): Längenverhältnisse
  Flight/Schaft/Barrel/Spitze, Barrel-Profil (12 Punkte), Dicke, Grip-Rillen (Helligkeitstäler entlang der Barrel-Mitte), Metall (Silber/Titan/Schwarz/Gold/Farbe),
  Schaft- und Flight-Farben (k-means, 1–2), Flight-Form (Standard · Slim · Kite · Pear). Gespeichert als kleines Objekt in `prefs.myDart` (synchronisiert);
  gezeichnet IMMER im selben Stil von `renderDart` (`js/ui/dartart.js`: waagerecht, gleiche Umrisslinie, Chrom-Glanz, Lichtstreif) – auch der Standard-Dart
  (`DEFAULT_SPEC`). Profil › darunter Nachjustieren: Flight-Form, Rillen ±, Barrel-Metall, Flight-Farbe (`dartSet`). `cleanSpec` prüft jeden Steckbrief
  (auch auf dem Server, `routes/friends.js` liefert `dartSpec` in Liste/Profil). Alte PNG-Darts (data-URL) werden weiter angezeigt bis zum nächsten Scan.
  **Clean-Icon statt Foto-Ausschnitt:** Flight-Form = **Vorlage** (`FLIGHT_TPL` Standard · Pear (runde Rückseite) · Kite; Slim = Standard schmal), gewählt per `matchFlight` (gemessener Umriss, hintere Hälfte, L1) – gemessener Umriss bleibt nur in `flight.outline`; alte Steckbriefe mit `photo` werden weiter gezeichnet. Dazu das Muster aus dem Foto
  (`flightTexture`: abgerollt in Kastenform, Median 3×3, k-means ≤ 5 Farben, Mehrheitsfilter → kleines PNG in `flight.tex`, ≤ 24 000 Zeichen),
  im SVG auf den Umriss beschnitten, darüber derselbe Glanz + Umrisslinie wie bei allen. **Nur Schatten** (`shadingOnly`: alle Farben ≥ 5 % gleicher Farbton bzw. grau, Helligkeitsabstand < 110) → kein Muster, Flight einfarbig in der Hauptfarbe. Profil: „Flight-Muster“ Aus dem Foto · Einfarbig (`texOff`).
  `tighten` (dartscan.js) schärft Schaft/Barrel/Spitze nach (Pixel näher an der Dart-Mitte als am Untergrund daneben – gemusterte Tische).
  Unplausible Längen → kein Fehler, sondern typische Proportionen hinter der Flight (`guess` im Scan-Protokoll), Farben/Flight bleiben echt.
  Untergrundfarbe = Median des Bildrands (`st.bg`); was ihr ähnelt (Lücken zwischen Flügeln, Schatten-Saum), zählt nicht bei Farben und ist im
  Flight-Muster durchsichtig; der Flight-Umriss kommt aus dem bereinigten Muster (`flightOutline`: bis zur breitesten Stelle steigend, danach fallend).
  Regeln gegen Ausreißer: Flight = EIN Stück um ihre breiteste Stelle (abgetrennte Reste hinten fallen weg); Renderer zeichnet den Umriss immer
  bis zur breitesten Stelle steigend und hinten ≥ 35 %, danach fallend – **nie ein dünner Strich nach links, nie eine Einschnürung**.
  Kein Dart (L/Breite < 2,2 oder vorne keine Spitze) → „Kein Dart erkannt“. Toleranz „sieht aus wie Untergrund“ wächst mit der Unruhe des Rands (`bgTol`, 42–90).
  Im Fallback (`guess`) liegen Schaft→Barrel und Barrel→Spitze am stärksten Farbwechsel entlang der Mittellinie.
  Prüfen mit echten Uploads: Kontaktbogen (Original | gezeichneter Dart) aus `/var/lib/darts/dartscans` rendern (Werkzeuge nur im Scratchpad, nicht im Repo).
  Tests: `dartscan.test.mjs`, `dartspec.test.mjs`.
- Overall-Average (Statistik › Überblick) ohne goldenen Rauch dahinter (auf Wunsch entfernt; `goldSmoke` nicht mehr verwendet).

- **Liquid Glass + flüssiges Gold** (seit 25.11.2026, Block „LIQUID GLASS“ am Ende von `screens.css`): Reiter-Leiste und Statistik-Pille aus klarem Glas (stark verwischt, Glanz oben, Lichtkante, warmes Licht von unten, unter dem aktiven Reiter farbiges Licht im Glas), Rand als Ring aus flüssigem Gold (`--gold-metal`, langsam fließend). Überschriften (`.label`), Doppel-Name, Average-Titel, Rekord-Titel in Metall-Gold (`--gold-metal-h`, Text-Clip). Karten mit Glasglanz oben + Lichtkante. VIP: Freundesliste, Suchfeld, Kacheln, Leer-Karten und Knöpfe als dickes Kristallglas (doppelte Kante, helle weiße Lichtkanten, prismatischer Rand `--prism` mit feinen Farbsäumen, Glanzlicht oben links, Lichtsaum unten), eigener Dart mit Lichtreflex wie hinter Glas. Gold soll wie geschmolzenes, spiegelndes Metall wirken (harte Hell/Dunkel-Wechsel), nicht flach.

- **Kristall · Silber · Bordeaux (seit 25.11.2026, ersetzt Gold · Silber · Orange und die gezeichnete Queen-Anmutung):** Alles Glasige in Chrom-Silber
  (`--gold-metal`/`--gold-metal-h`/`--prism` sind jetzt Chrom-Verläufe, `--gold` = Silber #cfd3d9, hell #f2f4f7), Akzent **Bordeaux** (`--red` #b3243f,
  dunkel #6b1226; Knöpfe als getöntes Bordeaux-Glas). Neutrale, kühle Grundtöne (Schwarz #08080a, Text #eef0f3), kein Orange, kein Gold.
  **Weniger gezeichnet, mehr glänzendes Kristall:** Filter `#rough`/`#rough-s`/`#ink` in `index.html` sind wirkungslos, keine Eck-Ornamente/Trenner,
  kein Papier/Kupferstich, Label-Linie als feine Lichtlinie. 501-Karte: Glas-Stern (`chromeStar`, `heroArt` in `svg.js`) auf tiefem Schwarz mit
  Chrom-Schlieren, Rand als Chrom-Ring. Start-Logo/Anmeldung (`crestLine`): Stern aus Titan wie ein iPhone-Rahmen (feine gestrahlte Körnung, grauer Metallverlauf, polierte Fase hell/dunkel, Glanz per feSpecularLighting; symmetrisch: oben = unten 48, links = rechts 34), Name im selben Titan-Verlauf, gesamt etwas aufgehellt (brightness 1.4) + „DARTVADER“ clean (Systemschrift, dünn, weit gesperrt).
  Dartscheiben behalten Rot/Grün.
  501-Karte (neu, ersetzt den Glas-Stern): Bordeaux-Flüssigkeit aus großen glasigen Blasen – Körper in einer Goo-Ebene (Blasen verschmelzen beim Treiben über flüssige Brücken), darüber Glas (helle Lichtkante, dunkles Brechungsband, Glanzfleck, Spiegelbogen, feines Raster); treiben und atmen (`.bb`, `bbFloat`). Der seltene Schimmer über der 501 ist Silber (nicht Gold).
  (Alt:) Mehr Glitzer + Bordeaux: 501-Karte mit Bordeaux-Nebel, Bordeaux-/Chrom-Schlieren, Bokeh-Lichtpunkten, aufblitzenden Funkel-Sternen (`.tw`),
  Glas-Stern rechts + kleiner Stern oben links, dunkle Mitte (die 501 bleibt lesbar, weiß mit Bordeaux-Glühen). Partyspiel-Kacheln als Bordeaux-Glas mit Chrom-Ring
  und Funkel-✦ (keine Pop-Art-Farben, kein Raster), Lichtstreif zieht ab und zu über Karte und Kacheln. Reiter-Leiste bordeaux getöntes Glas. Modus-Farben (`MODE_STYLE`) nur Bordeaux/Silber/Schwarz.
  Reiter-Schrift hell und leuchtend (inaktiv fast weiß mit Schein, aktiv weiß mit kräftigem Leuchten).
  Reiter-Leiste: neutrales Rauchglas mit dünnem Ring (1 px), an dem Licht entlangläuft, Helligkeit schwankt (`vipSpin`/`vipGlow`); Bordeaux nur im Strich unter dem aktiven Reiter und im Verlauf dahinter. Keine Gold-/Gelbtöne mehr
  (Lichtlinien, Glanz, Funkeln, Animationen: Silber/Weiß). Doppel-Heatmap und Liste: durchgehender Verlauf statt Stufen – schlecht dunkles Bordeaux → Rot → Rosé →
  glänzend Weiß = am besten (`ratioColor`/`ratingColor` in `board.js`, `ratio` = Quote / eigene Gesamtquote aus `doubleRating`, 0,4 → dunkel, 1,7 → weiß; ab 1,25 zusätzlicher Glanz).
  Statistik mit mehr Bordeaux: roter Nebel in großen Karten (Average, Rekorde) + Bordeaux-Innenlinie, Kartentitel rosé, Ränge rot, Lichtlinie rot → weiß, Label-Linie startet rot.
  App-Hintergrund: fast schwarz (#0a0a0c), einfarbig, ohne Verläufe. Partyspiel-Kacheln: neutrales Rauchglas, kein roter Verlauf, kein Strich; Bordeaux taucht kurz als Glühen im Logo auf (je Kachel versetzt, `badgeRed`). Plus-Kachel bewusst anders: kein Glas, nur gestrichelter Rahmen, Plus als feiner Ring.
  Ganz selten flüssiges Gold (`--liquid-gold`, wie geschmolzenes Metall): auf der 501 fließt etwa alle 23 s kurz Gold über die Zahl (`goldPour`); die Lichtlinien der Karten laufen jede ~4. Runde golden statt rot (`glintGold`). Gold nie dauerhaft. Grundsatz: Bordeaux sparsam als Strich/Text/Schatten, nicht als Flächenverlauf. 501-Karte: alle ~5,5 s zieht ein rotes Licht schnell einmal um die 501 (`.hero-num::before`, `redOrbit`).
  Große Zahlen (Average, Doppelquote, Rekorde, `.pop`): gestaffelter Bordeaux-Schatten (mehrere Stufen hell → dunkel + weicher roter Schein).
  VIP lebendig (ersetzt „Backstage ohne Bewegung“ für die Glasfelder): Rand dunkel/ruhig, nur einzelne Lichtstriche (Verlauf 0 → 100 %) gleiten um Freundesliste und Kacheln,
  hin und her, mit eigenem Tempo je Feld (`--va`), Helligkeit schwankt (`--vg`) – nie alle gleich hell; dazu ein wandernder, auf- und abblendender silberner Lichtfleck im Hintergrund. Im VIP kein Rot in Lichtverläufen – Bordeaux nur in Texten (Überschriften rot, Ø-Zahlen mit rotem Schatten).
  **Play-Seite entschlackt** (nur Play): keine Eck-Ornamente, keine Lichtlinie, kein Funkeln in der 501, kein Schimmer auf „First to X Legs“; 501-Karte mit feiner Haarlinie und ruhiger Fläche. Partyspiel-Kacheln bleiben wie zuvor (Glas, Chrom-Ring, Funkel-Stern, Lichtschweif). Bleibt: Blasen-Hintergrund, rotes Licht um die 501, seltener Silberschimmer, kurzes Rot im Kachel-Logo, gestrichelte Plus-Kachel.

- **Intro + 501-Kachel „Seide & Titan“** (seit 25.11.2026; ersetzt Blasen, Stern, rotes Licht und Schimmer der 501-Karte):
  Dateien: `js/intro-config.js` (**alle Timings, Verzerrung, Licht an einer Stelle**, `TUNE`), `js/silkgl.js` (WebGL-Shader, nur das echte Bild
  `assets/intro/silk.webp` – verzerrt per Simplex-Flow-Noise, verschoben, gespiegelt, gedreht, Bewegungsunschärfe, abgerundete SDF-Maske,
  Abbildung = CSS `cover`, dieselbe Vignette wie `.silk-vig`), `js/ui/metal501.js` (Titan-501 als SVG-Text: Verlauf mit vielen Stops,
  gebürstet per feTurbulence „0.002 0.9“, helle Innenkante oben, dunkle Kante unten, feSpecularLighting + fePointLight `#mtlLight`;
  Licht: ~10-s-Bahn, folgt dem Finger, Taschenlampen-Sweep alle 6–8 s, Glints an zwei Kanten, pausiert unsichtbar/Tab versteckt),
  `js/intro.js` (Ablauf). Schrift Bodoni Moda (`fonts/bodoni-moda.woff2`, OFL), Untertitel fest „Double Out“.
  Volles Intro (~3,6 s) nur beim allerersten Öffnen (`localStorage['darts.introSeen']`), danach Kurzversion (~1,5 s); nur wenn die App auf Play öffnet
  und angemeldet ist. Nicht überspringbar (`.intro-block`). Layout steht von Anfang an (`html.intro-pre` = unsichtbar), Elemente per Web-Animation
  mit `fill: backwards`. Tippen auf die Kachel: nachgeben (scale .97, Licht unter den Finger), dann Lichtblitz + Stoff dehnt sich per Shader auf
  Vollbild (`heroLeave`, 0,6 s) → Setup wie bisher. Ohne WebGL: CSS-Ersatz (Bild-Layer + clip-path). prefers-reduced-motion oder
  „Bewegung in den Kästen“ aus: kein Dauerlicht, keine Drift (das Intro läuft trotzdem; nur prefers-reduced-motion macht es ruhig).
  Intro bei JEDEM Öffnen: beim Laden immer Play (außer ein Spiel läuft), voll beim allerersten Mal, sonst kurz; zusätzlich Kurzversion beim Zurückkehren nach ≥ 30 s im Hintergrund. Debug: `?intro=full|slow|off|reset`.
  Server: Ordner `assets/` in der Allowlist (`static.js`). Tests: `intro.test.mjs`.
  Weiße Verläufe stark gedämpft (Reiter-Leiste, VIP-Kästen): Glas dunkel ohne weißen Glanz, Lichtstriche nur als leiser Hauch (max. ~28 %), kein Lichtfleck im VIP.
  Linien aus der Linienzeichnung: nur ZWEI metallische Striche in der 501-Kachel zwischen Seide und Zahl, nur durch zwei zufällige Ecken (nie durch die Zahl), bei jedem Neuladen etwas anders (`silkLines`/`cornerCurve` in play.js; reagieren stark aufs selbe Licht wie die 501 – breiter heller Glanz unter Finger/Maus bzw. der Lichtbahn über die ganze Kachel, `#slL` aus metal501.js; kein wandernder Lichtpunkt: Titan-Verlauf, Glanzkante, weicher Schatten, ein Lichtpunkt gleitet entlang) – nicht mehr im App-Hintergrund. Farbe des Hintergrunds trägt `html`, `body` ist transparent. Lade-Bildschirm ohne roten Schein.
  Rot-Menge (Stand 25.11.2026 abends): Statistik nur halb so viel Rot wie zuvor (Nebel, Innenlinie, Zahlenschatten 2 Stufen, Titel fast weiß-rosé); VIP fast ohne Rot (Überschriften silbern, nur winziger roter Linienanfang, Ø mit dünnem rotem Schatten).

- **Update 26.11.2026** (Block „UPDATE 26.11.2026“ am Ende von `screens.css`):
  · Play: „The Game“ über der 501-Kachel, „Partyspiele“ mittig, Kachel-Symbole mittig; 501-Kachel mit etwas kräftigerem Chrom-Rand.
  · **Bis zu 3 offene Spiele** (`S.current` + `S.parked`, nur lokal): Start eines neuen parkt das laufende (`parkCurrent`), beim 4. Hinweis „Du hast noch 3 Spiele offen“ (`tooMany`). Online-Spiele werden nie geparkt. Play listet alle offenen: Zeile ohne Box, Mülleimer links neben dem Pfeil, Löschen immer mit Nachfrage.
  · Setup (501): oben die Titan-501 (`metal501(sub, 'small')`) mit Check-Out darunter, glänzender Schein dahinter; Startknopf `.start-go` (Bordeaux-Taste, nicht wie die Reiter); „Gespielt wird in“ (Legs/Sets) steht in „Mehr Optionen“ an zweiter Stelle.
  · **Kein VS-Banner mehr** zu Spielbeginn (`showVs` macht nichts). **Keine Wurf-Animationen** (fx) und keine Bot-Andeutung mehr – dort kommt später etwas anderes hin; Schalter „Animationen“ entfernt.
  · Spiel: Kopf in einer Zeile (Handy kürzer), Mikrofon oben in der Leiste (`.mic-sq`), kein Karo am Namen, beide Namen gleich (Cinzel), Bot-Scheibe klein rechts neben seinem Namen. Aktive Karte edles Bordeaux mit stehendem, weichem Licht, Silberrand um beide Karten, ganz selten ein leiser Schimmer. Rest breiter (scaleX 1,16) mit Metallglanz + Bordeaux-Druck. Legs-Kästchen groß (ab 5 Legs klein). Stats: Ø · Letzte · Doppel (Doppelquote dieses Spiels, `prefs.showDbl`; „Darts im Leg“ entfällt). „… ist dran“ nur bei mehr als 2 Seiten und mehreren Menschen (`showWho`). Tasten mit Silberkante, OK nur Bordeaux, Eingabefeld wie dunkles Tuch. Schnellwahl max. 6, leise, abschaltbar (`prefs.quick`, Zahnrad und Einstellungen). Handy: Karten nur so hoch wie nötig, eingegebene Zahl groß in der Mitte.
  · **Bot wirft**: die eigene Eingabe bleibt stehen (gesperrt, nur Rückgängig). Ist man selbst im Checkout-Bereich (Scheibe), wirft der Bot sichtbar auf dieselbe Scheibe (`botBoardPad`, `aimBoard([], { bot })`): Feld blendet weich ein, heller Punkt, daneben = kleine Welle außerhalb des Spielfelds (Maske `#aOut`).
  · Doppel groß (`dblspot.js`): echte Proportionen (162–170 mm, 18°); im Spiel rot/grün, in der Statistik in der Farbe der eigenen Quote (`ratingColor`). **Bull** wird nach dem Checkout ebenfalls abgefragt (`spot = { x, y }` −1…1) und in der Statistik als Kreis mit Punkten gezeigt.
  · Statistik › Überblick: **High Finish** (`finishOdds`/`finishWindow` in `stats.js`, `hfCard`): Treffer je Dart (1./2./3.) bei Aufnahmen ab Rest 101–170 mit 3-Dart-Finish; Treffer = Feld des Checkout-Wegs (`throw.target`). Regler zeigt nur 101 und 170, Bereich ±9 um die Reglerstelle, bewusst ohne Angabe.
  · Benutzername **3–16 Zeichen** (`js/limits.js`, auch Server); „Benutzername zu lang – höchstens 16 Zeichen.“ erscheint erst bei zu langer Eingabe.
  · VIP: Freunde ohne Profilbild – Name links, rechts sein eingescannter Dart (`GET /api/friends/:id/dart`, Liste/Profil liefern `dart` = rev) oder ein Standard-Dart (`defaultDart`); Freundesprofil ohne Banner: Name groß, darunter der Dart.
- **Update 26.11.2026 (2)** (Block „UPDATE 26.11.2026 (2)“ in `screens.css`): „The Game“ ohne Striche, „Partyspiele“ mit rotem, nach rechts auslaufendem Strich darunter.
  Setup ohne roten Schein hinter der 501; am Drehrad blitzt ab und zu Rot an den senkrechten/waagerechten Linien (Zahlen silbern). Startknopf `.start-go` im Stil der Statistik-Kästen
  (wanderndes Silberlicht am Rand, bewegte Verläufe dahinter, ab und zu Rot in Wort und Rand). Spiel: Namen groß (30 px, Handy 20 px, dort eigene Zeile), keine Lichtblitze über den Karten,
  Bot-Scheibe durchsichtig, wenn er nicht dran ist, aktive Karte einfarbig Bordeaux, Rest silbern-edel, Zahl-Vorschläge wieder groß (schnelles Tippen), Legs-Kästchen groß.
  **Sets-Modus**: oben mittig 3 kleine Kästchen (Legs im Set), darunter die großen (Sets); höchstens First to 7 Sets. VIP-Profilfenster normal lesbar (hell, kein Rot).
  **High Finish neu gezählt** (`finishOdds`): Dart getroffen, wenn das Finish danach noch möglich ist (3. Dart = ausgecheckt); Dart 2/3 zählen nur nach getroffenem Vordart. Kein Regler mehr;
  Karte steht unter „Top 10 Checkouts“ (Liste scrollt, 5 sichtbar).
- **Update 26.11.2026 (3)**: Startknopf blitzt nur rot (`--sgC`), Drehrad rot nur an den zwei senkrechten Strichen. Setup: Hoch/Entfernen blenden links neben „Team“ ein, Zurück ohne Kästchen
  in Silber innerhalb der Inhaltsbreite (`.su-bar`), Licht der Setup-501 folgt Maus/Finger wie auf der Kachel (`metalLight` bindet `.silk-hero, .su-501`). Linien in der 501-Kachel immer deutlich gebogen, vom oberen Rand zum Seitenrand.
  „Partyspiele“ mittig mit rotem Strich links/rechts. Inside/Outside schwarz-weiß. Statistik › Überblick: weniger Rot, kein Gold, Zahlen in den Kästen mit rotem Schatten;
  „180er“ antippbar (letzte 180, `t180Ref`); Quote nach Bereich zeigt „x von y gecheckt“; Top 10 kleiner (scrollt); **High Finish** zum Wischen: 3 Darts (ab 101) · 2 Darts (ab 61, `finishOdds(…, 2)`),
  zwei Punkte zeigen die Seite, Antippen zeigt 3 s die Erklärung. Doppel-Reiter: Doppel fallen beim Öffnen im Uhrzeigersinn ab der 20 ein, die Liste daneben. VIP: Name silbern, Einstellungen ganz rechts.
  Partyspiele entdecken: 2 pro Reihe, Erklärung erst nach Antippen.
- **Update 26.11.2026 (4)**: „Partyspiele“ lesbar (silbern). Drehrad: nur die Striche selbst werden rot/hell (kein Quadrat), oben/unten öfter. Spiel-Kopf nur mit Spielname (ohne Leg/Set),
  Zurück ohne Kästchen; Kamera/Mikro erscheinen erst nach Tipp auf den leeren Bereich (`gbarTap`, 6 s, ohne Kästchen). Doppel groß: Glitzern nur am Rand. High Finish ohne Erklärung,
  Seite per Wischen oder Tipp auf den anderen Punkt (`hfPage`). Doppel-Tabelle: ganze Zeilen fallen einzeln rein. Quote nach Bereich: Antippen zeigt „gecheckt/versucht“ in eigener Zeile.
- **Update 26.11.2026 (5)**: Unter „Quote nach Bereich“ drei Karten (`finishExtras` in `stats.js`): **Break** (Legs gegen den Anwurf gewonnen), **Zuerst im Finish ⇄ Comeback**
  (wer zuerst Rest ≤ 170 hat → Leg geholt; wischen oder Punkt antippen, `ui.fcPage`), **Triple im Finish** (meistgetroffenes Triple bei Rest ≤ 170). Top 10 Checkouts ganz sichtbar.
  „Auffällig“ ohne Bust-Schock und Wochentag. Doppel groß: nur ab und zu kurzer Glanz. Doppel-Fenster: Prozent antippen → Kurve „Treffer beim wievielten Versuch im Leg“
  (`doubleTriesToHit`, x-Achse = Ø × 1,4, Rest in der letzten Säule). Setup-501 höher.
- **Update 26.11.2026 (6)**: Doppel-Kurve mit Platz für die Prozente oben. Statistik breit: rechte Spalte (Top 10 scrollt im Kasten, High Finish unten) genau so hoch wie die linke (`.co-right-in`). „Auffällig“ 2 × 2.
- **Update 26.11.2026 (7)** (Block „UPDATE 26.11.2026 (7)“ in `screens.css`): Logo-Stern mit vier gleich langen Armen, hell silbern + Schein (`crestLine`, `tools/mkstar-icon.mjs` → auch `favicon.ico`, Icons `?v=star4`).
  Reiter enger, Strich + Symbole weiß leuchtend. Play: Abstand „The Game“/„Partyspiele“ zur Kachel gleich. Zurück-Pfeile ohne Rahmen, breit in der Inhaltsspalte (720 px).
  Drehrad-Rot repariert (`!important` blockierte die Animation) + roter Verlauf durch die waagerechten Linien. Spielerkarten im Stil des Startknopfs (Karte 1 rötlich, 2 weißlich).
  Checkout per Tastatur (`kbDartKey` in main.js): S/D/T + Zahl, B = Bull, 0/M = daneben, Anzeige im „Jetzt“-Kästchen. Cricket-Runden per Drehrad (5–40).
  Doppel: bestes Doppel/Glanz gehören zur Einfall-Animation; dünne Farbskala rot → weiß unter der Scheibe (`DBL_SCALE`). Überblick: Karten/Zahlen ploppen beim Öffnen,
  Average + Doppelquote als `hs-epic` (Chrom-Ring, Schein, Strahlen). Top 10: Überschrift bleibt stehen, unten verschwommen, rechte Spalte endet bündig (`fitCoRight`).
  Partyspiel-Logos aus Chrom (`metalBadge` in svg.js). Setup 501 › Mehr Optionen: Hinweis „Double In? Oder X01?“ → Partyspiele-Plus.
- **Update 26.11.2026 (8)**: Überblick ohne Einblend-Animationen und ohne Lichtstrahlen. Doppel-Farbskala ohne Striche darin. Statistik-Pille ganz ohne Rot, Doppelfeld im Symbol hell weiß.
  Partyspiel-Logos ohne runde Scheibe (nur Chrom-Symbol in der Kachel), kein Funkel-Stern. VIP-Name kräftiges Silber-Metall. Freundesliste: nur Name · Dart · Ø-Zahl.
- **Update 26.11.2026 (9)**: Dritter Reiter heißt **More** (Symbol `more`: drei Kästchen + Kreis), Reiter-Symbole mit Chrom-Verlauf (`#tabChrome` in `tabsBar`).
  Eigener Caller nur noch in den Einstellungen (Zeile „Eigener Caller“, Zurück führt in die Einstellungen). Statistik-Pille: nur kurzer weißer Strich.
  Doppel-Farbskala steht ÜBER Scheibe + Tabelle, Licht bleibt in der Linie (`clip-path`). Doppel ohne Versuch: Info mitten in der Scheibe (`.hb-none`).
  **Nutzer simulieren** (Anmeldung): `startDemo`/`endDemo` in `sync.js`, `generateSimUser` in `demo.js` (≈ 180 × 501 über ein Jahr gegen Bots, Ø ≈ 70, steigend).
  Nur lokal: `auth.user.demo`, `apiGate.demo` (api.js blockt alle Server-Aufrufe), kein Sync; Abmelden oder Neuladen (`S.simUser`) löscht alles.
  Nicht angeboten, wenn auf dem Gerät noch ein abgelaufenes Konto liegt (`storedAccount`).
- **Update 26.11.2026 (10)**: More: 3 Kacheln in einer Reihe. Doppel-Fenster: Doppel + Quote mittig, kein × (Tipp daneben schließt, Listener in main.js), über dem Balken nur „Daneben“,
  Erklärung erst nach Tipp auf den Balken. Top 10 ohne mask-image (Safari schnitt ab), stehende Blende unten. Überblick: Average/Doppelquote auf Schwarz, blinkende Silbersterne
  oben links/rechts; kleine Karten nur zufällig (`hot`, `ui.ovSeed` je Öffnen) mit Rot. Spiel: Zahnrad ohne Kasten, Mikrofon + Kamera im Einstellungsfenster,
  Legs-Kästchen als Chrom-Rauten, **keine Leg-Info mit „Weiter“ mehr** (Kästchen füllt sich), Restzahl aktiv heller/inaktiv dunkler.
  Eingabe-Scheibe: Dartvader-Stern als Markierung/Mauszeiger, Bordeaux + Flaschengrün. Doppel-Abfrage ohne Strahlen/Kasten, Feld wie auf der Scheibe (Punkte + Körnung).
  Alle kommenden Partyspiele haben eigene Chrom-Symbole (`SYMBOLS` in svg.js, `hasSymbol`).
- **Update 26.11.2026 (11)**: Nirgends Rot unten an Karten. Doppel-Farbskala läuft an den Enden weich aus (mask). Umschalt-Titel (Average/First 9, Verteilung/Aufnahmen im Leg):
  einmal antippen öffnet das Menü. Lange auf „Stats“: nur noch der Schalter **Partyspiele mitzählen** (`statsParty`: X01-Varianten an/aus, Zeitraum-Auswahl entfällt).
  „Partyspiele“ ohne rote Striche. Kommende Partyspiele auf Play genau wie Cricket/Fußball (ohne Namensstreifen). Partyspiel-Kacheln: ab und zu huscht ein rotes Licht um den Rand (`modeRed`).
- **Update 28.11.2026**: App-Icons heißen jetzt `dartvader-180.png`, `dartvader-512.png`, `dartvader.svg` (+ `favicon.ico`) – neue Namen, damit Safari das alte Tab-Symbol nicht weiter aus dem Cache nimmt.
  Doppel-Abfrage: Feld 40 % kleiner, gedrückt halten → Dartvader-Stern folgt dem Finger (`dsStar`), loslassen wählt. Eingabe-Scheibe am Handy: `touch-action: none`,
  Checkout-Zeile in der Karte immer reserviert (kein Springen); Lupe erscheint groß oben über den Karten (`.loupe.aim.top`). Reiter Play/Stats ohne Symbol.
- **Play neu (28.11.2026)**: kein Label „The Game“ mehr – die 501-Kachel trägt „The Game“ als Untertitel (statt Double Out, `metal501('The Game')`), keine Zufallslinien, Titan heller.
  Darunter EIN breiter Kasten `.party-big` mit dem Wort „Partyspiele“ (füllt den Kasten, SVG `textLength`) → öffnet `partyBrowse`. Dort oben die eigenen Spiele (antippen = spielen,
  Stift oben rechts = entfernen), silberner Strich `.pb-sep`, darunter alle zum Hinzufügen. Reiter-Leiste ganz ohne Symbole.
- Statistik › Scoring: „Average gesamt“ (bzw. First 9) ist kumuliert wie die Doppelquote – Gesamt-Average nach jedem Match (`cumulativeAvg`, Series hat dafür `pts/darts/p9/d9`). Partyspiele-Kasten fast schwarz.
- **Single Out nur im X01-Modus** (28.11.2026): Die 501-Karte spielt immer Double Out (Setup zeigt keinen Check-Out-Schalter, beim Start erzwungen). Single Out gibt es nur im X01-Modus der Partyspiele;
  Hinweis in „Mehr Optionen“: „Double In? Single Out? Oder X01?“. `modeKey` hängt `-so` an → Single-Out-Spiele zählen nie als 501, nur mit „Partyspiele mitzählen“ (auch alte 501-Single-Out-Spiele).
- Setup-Spielerliste: Nummernfeld mit treibendem, kräftigem Verlauf wie der Start-Knopf (1/A rot, 2/B weiß, 3/C gold; `.pc.pglow.c0-2`).
- Partyspiele-Seite: kein Stift/Plus mehr – alle Spiele zu sehen: oben alle spielbaren (antippen = spielen), silberner Strich, darunter die kommenden (antippen = Erklärung).
- 501-Kachel und Partyspiele-Kasten: Rahmen aus Bordeaux-Metall (`--bordeaux-metal`).
- **Statistik › Überblick neu (28.11.2026)**: Average · darunter `.ov-duo` (links Doppelquote, rechts Höchstes Checkout) · alle kleinen Karten in EINER wischbaren Box `.kv-carousel`
  (je 6, Punkte, `ui.kvPage`): Kennzahlen, Quote je Rest-Bereich, Break, Zuerst im Finish, Comeback, Triple im Finish · Top 10 Checkouts · Auffällig · High Finish ganz unten.
  „Quote nach Bereich“-Block und Checkout-Zweispalter entfallen. 501-Kachel: Untertitel wieder „Double Out“.
- Checkout-Quote nach Rest in 20er-Schritten (`RANGES` in stats.js: 2–40, 41–60 … 141–160, 161–170; auch im Vergleich).
- Start-Rahmen (501-Kachel, Partyspiele): halb Bordeaux, halb Silber, dreht sich ständig (`bmSpin`, conic über `--bmA`).
- **Gestellt** (Überblick, Karten „Quote Rest …“): Antippen zeigt unter „x/y gecheckt“ ab 41 Rest auch „x/y gestellt“ = Aufnahmen, in denen nach Dart 1 oder 2 ein Doppel stand (`isSetUp`, `ranges[].setHits/setTries`); eigene Karte entfällt. Seiten-Punkte mit großer Tippfläche.
- Logo-Schriftzug „DARTVADER“ (`crestLine`): Silber-Metall wie der Stern – kräftigerer Schnitt, Chrom-Verlauf mit harten Wechseln (wandert langsam), Fase/Glanz über den Stern-Filter.
- Überblick: Top 10 Checkouts, Auffällig und High Finish erst nach Knopf **Mehr** (`ui.ovMore`, Aktion `ovMore`, „Weniger“ klappt zu).
- Logo-Stern: linke/rechte Spitze leicht nach unten gekippt (`chromeStarPath(…, w, tilt)`, tilt 9 von 46) – wirkt wie ein gebogenes Triple-Feld; Icons neu erzeugt (`?v=t1`).
- Logo wieder der symmetrische Chrom-Stern mit vier gleich langen Armen (`chromeStarPath(100, 58, 46, 46, 46, 46)`; Icons mit `starPoly`). `logoPoints`/`logoStarPath` (Triple-Feld-Versuche) sind ungenutzt.
- Lange auf „Stats“: Fenster mit **Zeitraum** (Gesamt · Letztes Jahr · 30 Tage · 7 Tage) und Schalter **Partyspiele mitzählen**.
- Match-Details (Historie, Statistik › Match): ganz oben Spielstand `matchScore` (result.js, Legs bzw. Sets je Seite). Überblick: Doppelquote als Rekord-Karte wie Höchstes Checkout. Hover (Maus): Kästen hellen auf, 501/Partyspiele stark (brightness 1.55).
- Doppel-Tabelle: Kopf antippen sortiert nach Feld/Versuche/Treffer/Quote (`ui.dblSort`, nochmal = umgekehrt), kleiner ▾/▴ an der sortierten Spalte; Standard „beste zuerst“.
- **Anmeldung minimal** (`.auth-min`): nur Logo, Titel, kurzer Satz, Feld mit Unterstrich, dunkler Knopf mit Silberrand, „Nutzer simulieren“ als Textlink – keine Ornamente, Schritte, Rahmen, Fußzeile.
- **Browser-Verlauf** (`syncHistory`/`popstate` in main.js): Zurück/Vor bleibt in der App. Unterster Eintrag = Startseite (nicht angemeldet: Anmeldung; angemeldet: `landingView` Logo + „Hallo Name“ + Weiter, `ui.landing`). Je Wechsel von Bildschirm/Reiter ein Eintrag (Unter-Reiter/Fenster nicht).
- Setup 501 › Mehr Optionen: X01-Hinweis nur als schlichte Zeile `.x01-link` („Double In, Single Out, 301 …? · Modus X01 ›“) → `partyBrowse` mit `data-hi="x01"`, dort leuchtet X01 auf (`ui.pbHi`, `.pb-hi`).
- Setup › Mehr Optionen: Reihenfolge Legs/Sets zuerst, dann Anwurf (ohne Erklärung), Spielweise; „Reihenfolge mischen“ entfernt.
- Setup: Spielweise bei ≤ 2 Spielern ausgegraut („Jeder für sich“); beim 3. Spieler automatisch Teams (abwechselnd A/B, `ui.lastLineupN`).
- Setup: „Spieler hinzufügen“ ist die letzte Zeile in der Spielerliste (`.prow.padd`, „Freund · Gast · Bot“), darunter kleiner Hinweis „Spieler antippen zum Verschieben oder Entfernen“.
- Setup: Legs · Sets steht als Titel direkt über dem Drehrad (`.ls-pick`, Gewähltes hell); der Schalter „Gespielt wird in“ unter Mehr Optionen ist entfallen.
- Setup: Umschalten Legs → Drehrad springt auf 3, Sets → auf 1 (`opt` in main.js); keine Einheit unter der Zahl.
- Setup-Kopf (außer 501): `.su-metal` – Chrom-Symbol, Titel in Bodoni/Silber wie die 501, bei X01 darunter „Double In · Single Out“, viel Luft.
- **Farb-Designs** (Einstellungen › Design, Farbfelder; `DESIGNS`/`designOf` in ui/common.js, `prefs.design`): Bordeaux (Standard) · Blaubeere · Smaragd · Amethyst · Kupfer · Türkis · Weiß. **Seit 10.12.2026 ohne Filter:** `render()` setzt `html[data-design=…]`, `tokens.css` dreht dort nur `--acc-dh` (Farbton-Versatz ab Bordeaux). Alle Akzentfarben sind HSL mit `calc(<Bordeaux-Farbton>deg + var(--acc-dh))` (Familie `--accent`, `--accent-d`, `--accent-b`, `--accent-l`; `--red`/`--red-d`/`--p0` zeigen darauf) – Bordeaux ergibt exakt die alten Hex-Werte. Grau/Silber/Weiß, Dartscheiben (Rot/Grün) und Sieg/Niederlage-Farben bleiben; Heatmap-Verlauf (`ratioColor`) bleibt bewusst Bordeaux (Datenskala). WebGL-Stoff im Intro mit Shader-Uniform `uHue`. **Weiß** = heller Modus, weiterhin per `invert + hue-rotate(180deg)` (`html.theme-light`). Alte Werte '1'/'2'/'3' werden umgedeutet. **Neue Akzentfarben nie als Hex** – `var(--accent…)` oder `hsl(calc(Hdeg + var(--acc-dh)) S% L% / a)`; in JS-SVG als `style="stop-color:…"`/`style="fill:…"` (Präsentations-Attribute können kein `var()`).
- Dunkle Grautöne sind exakt neutral (R=G=B). Neue dunkle Flächen immer neutral anlegen.
- Setup › Teams: zwei Spalten Team A (links) / Team B (rechts) `.tcols`; beim 3. Spieler automatisch Teams (1–2 links, 3 rechts), Pfeil je Spieler wechselt das Team (`teamSwap`), „Hinzufügen“ unter jeder Spalte setzt den Neuen dort hinein (`ui.addTeam`); nur noch zwei Teams. Spielerzeilen ohne Unterzeile (kein „Bot · Ø“, „Freund …“, „Gast …“).
- Weiß (heller Modus): schwebende Leisten (.tabs, .subpop, .sheet, .dock, .bar) ohne backdrop-filter – sonst wird der schon umgekehrte Inhalt dahinter ein zweites Mal umgefärbt. Die bunten Designs behalten ihr Glas (kein Filter mehr).
- Bot-Sprüche standardmäßig aus (`prefs.botTalk`, Einstellungen › Bot-Sprüche; `speak`/`say1` in main.js prüfen das).
- Überblick › Karten-Box: alle Karten fest gleich hoch (122 px, Handy 108 px).
- Haupt-Reiter: kein Strich mehr – der gewählte leuchtet hell, die anderen gedämpft; Leiste mit 16 px Ecken statt Pille.
- Haupt-Reiter: tiefschwarz, feine ruhige Silberlinie (kein drehender Rand), League Gothic weit gesperrt (.22em), gewählter Reiter Silber-Verlauf mit Leuchten.
- Spiel: Leg-/Set-Rauten im Metall-Look – Break: dunkler Querstreifen (Minus), eigener Anwurf (Leg.starter = Seite): zusätzlich senkrechte Kerbe (Plus); Sets nach dem Anwurf im ersten Leg des Sets (`legKinds`/`setKinds` in ui/game.js).
- **Neue Partyspiele spielbar** (party.js, eine Aufnahme = ein Wert v; Bots in botsim.js; Tests in party.test.mjs):
  **Bob's 27** (D1–D20, Bull; v = Treffer 0–3; Treffer × Doppelwert, 0 Treffer = − Doppelwert; Start 27) · **Baseball** (9 Innings, v = Runs 0–9) ·
  **Golf** (9/18 Löcher, v = Schläge 1–5, letzter Dart zählt; wenigste gewinnen, `lowWins`) · **Gotcha** (genau 301, über 301 = Bust, gleicher Stand → Gegner auf 0, `gotchaScores`) ·
  **121** (v = Darts bis zum Checkout 2–9 oder 0; geschafft → Ziel +1, sonst zurück auf 121; Wertung = bestes geschafftes Ziel; Versuche 5/10/15) ·
  **Nine Lives** (1–20 der Reihe nach, v = Treffer; 0 = ein Leben weg, 3 Leben; Tote werden übersprungen). Eingabe: `choicePad` (Knöpfe je Wert) bzw. Summen-Tastatur.
  **Dart für Dart** (`js/engines.js`: `DART_ENGINES`/`dartEngine` – gemeinsame Schnittstelle curSide · curThrower · throwDart · undo · aim · score; main.js nutzt sie für Bot, Undo, Eingabe):
  **Killer** (`killer.js`, Zahl je Seite `m.kn`, eigenes Doppel = Killer, Killer nimmt mit Gegner-Doppel Leben, 3 Leben; `killPad`) ·
  **Tic Tac Toe** (`tictactoe.js`, `GRID` 12 20 18 / 11 Bull 6 / 8 3 2, Treffer besetzt Feld; Raster ist die Eingabe `tttPad`; genau 2 Seiten) ·
  **Scram** (`scram.js`, 1–20 + Bull, Hälfte 1: Seite 0 Stopper, Hälfte 2 getauscht; Stopper schließt mit einem Treffer, Scorer punktet; Runden je Hälfte 5/10/15; genau 2 Seiten; Eingabe `dartPad`) ·
  **Mickey Mouse** (`cricket.js` mit `targetsOf(m)` = 20–12, D, T, Bull; D/T = Doppel/Triple außerhalb 12–20; `C.isCk`). Keine „Bald“-Modi mehr (`SOON` leer).
- iPhone: body/#app mindestens 100lvh hoch – sonst sitzt die feste Reiter-Leiste auf kurzen Seiten (Play) höher.
- **12 weitere Partyspiele (05.12.2026)**, alle spielbar, mit Bots, Chrom-Symbol (`SYMBOLS` in svg.js), Optionen (setup.js) und Tests (`party2.test.mjs`):
  Eine Aufnahme = ein Wert (party.js): **Bermuda-Dreieck** (`bermuda`, 12 13 14 D 15 16 17 T 18 19 20 25 Bull, Start 0, verfehlt halbiert) ·
  **Hase & Jäger** (`hare`, genau 2 Seiten, Runde im Uhrzeigersinn `COURSE` ab der 20, Anwerfer = Hase, Jäger `opts.lead` Felder dahinter, v = Treffer der Reihe nach) ·
  **Englisches Cricket** (`ecricket`, 2 Seiten, Schläger: Punkte über 40 = Runs, Werfer: 25 = 1 / Bull = 2 Wickets, `opts.wickets`, 2 Innings, `ecState`) ·
  **Fünfer** (`fives`, Summe durch 5 teilbar → Summe/5 Punkte, genau `opts.target`, darüber Bust) · **K.-o.-Runde** (`ko`, ab 2, niedrigste Aufnahme der Runde fliegt, `koState`) ·
  **Überbieten** (`beat`, ab 2, weniger als der Vorgänger = Leben weg, `opts.lives`) · **Drachenjagd** (`dragon`, T10–T20, 25, Bull der Reihe nach, `opts.rounds` 0 = ohne Limit) ·
  **Century** (`century`, je Durchgang 3 Aufnahmen so nah an 100, darüber zählt die Aufnahme nicht, `opts.rounds` Durchgänge) · **Pferderennen** (`horse`, Zahl je Seite wie Killer `m.kn`, S/D/T = 1/2/3 Schritte bis `opts.target`).
  Dart für Dart (engines.js): **Klappe zu** (`shutbox.js`, 1–9 zuklappen, alle zu = Sieg, sonst nach `opts.rounds` kleinste offene Summe; Eingabe `shutPad`) ·
  **Tactics** (`tactics`, Cricket 20–10 + Bull) · **Cut-Throat** (`cutthroat`, Cricket-Punkte gehen an Gegner mit offenem Feld, wenigste gewinnen; `C.cut`).
  `TWO_SIDES`/`MIN_TWO` in engines.js prüfen die Seitenzahl beim Start. Einheiten für Ergebnis/Historie: `unitOf` in history.js. Partyspiel-Ranglisten zeigen Sieger zuerst.
- **Partyspiele-Seite = Walze** (`partybrowse.js`, `.pcar`): alle Modi waagerecht zum Wischen wie das Drehrad, der mittlere groß, Nachbarn kleiner/blasser (`shade`), rechts lugt der nächste hervor;
  Mitte antippen = spielen, Nachbar antippen = hindrehen (`pcarTap`), Maus ziehen mit Schwung, Pfeiltasten; nichts darunter (kein Zähler, kein Hinweis, kein Regeltext, Kacheln groß, Walze mittig) (`ui.pcarId`). Kein Kasten um die Kacheln.
- **Spielhistorie schlank**: Zeile nur S/N/=/T · „gegen …“ · rechts der Tag (TT.MM.) – kein Symbol, keine Uhrzeit, kein Ergebnis, kein Ø, kein Hinweistext.
- **Match-Details neu** (`ui/matchview.js`, Historie und Statistik › Match): nach UX-Forschung (umgekehrte Pyramide, Progressive Disclosure, NN/g Mobile-Tabellen ≤ 2 Wertspalten,
  Position/Länge vor Fläche – Cleveland & McGill): oben eine Ergebnis-Karte im Kasten-Stil (`.md-card`: Ausgang klein mit farbigem Punkt grün/rot/gelb, `.truecol`; Modus rechts; Stand groß), kein Datum, keine Hinweissätze, Zeilen ohne Werte fallen weg, keine Text-Schatten/Glows (wurden im Farb-Design blau), Modus + Datum klein, Spielstand groß (eigene Seite links);
  „Vergleich“: Wert · Begriff · Wert mit Balken von der Mitte nach außen, Besserer hell (Average, First 9, Doppelquote, Höchstes Finish, Höchste Aufnahme, 100+, 180er nur wenn vorhanden, Bestes Leg);
  „Verlauf“: Leg für Leg (Sieger, Finish, Darts, Zwischenstand), Leg antippen → jede Aufnahme als Chips (`ui.mdLeg`). Partyspiele: Platzierung (Sieger zuerst), Cricket-Familie im Vergleich
  (Punkte, Treffer, Treffer pro Runde, Felder zu), „Verlauf Runde für Runde“ erst auf Knopfdruck (`ui.mdRounds`). „Spiel löschen“ nur noch als leiser Textknopf unter „Schließen“.
- Haupt-Reiter in Bodoni Moda (500, 15 px, .14em, Versalien) – passt zu Spielnamen/501; League Gothic war zu gedrückt, Systemschrift passte nicht.
- Setup › Zurück: kam man von der Partyspiele-Walze, geht es dorthin zurück (`ui.setupFrom`, Aktion `setupBack`), sonst zur Startseite.
- Setup: unter dem Spielnamen „So geht’s“ (zu), antippen klappt die Erklärung auf (`ui.rulesOpen`, beim Spielwechsel wieder zu); Regeln stehen nicht mehr unter „Mehr Optionen“.
- Statistik › Überblick › Mehr: ohne Top 10 Checkouts (auf Wunsch entfernt).
- Spielhistorie: Filter Alle · 501 · Partyspiele (`s501`/`partyAll`; Partyspiele = alles außer der 501-Karte); W/L/D/T nur als farbiger Buchstabe ohne Rahmen (grün/rot/gelb/grau).
- **Navigation (06.12.2026)**: Statistik-Unteransichten wieder als Symbol-Pille über der Reiter-Leiste (Segmented Control oben wurde zurückgenommen).
  Seiten mit Leiste unten Platz `env(safe-area-inset-bottom) + 110px`, Statistik + 190px (Pille + Leiste), damit nichts verdeckt wird.
- **Doppel erst ab 30 Versuchen bewertet** (`MIN_ATTEMPTS` 30 in stats.js): Farbe in Scheibe/Liste, Top 3, Lieblingsdoppel, „beste zuerst“; darunter in der Liste ausgegraut (`tr.few`).
- **Average-Diagramm** (Scoring): wieder der Gesamt-Average nach jedem Match (kumuliert, `cumulativeAvg`, `lineChart`) – die Version „letzte 20 Spiele“ wurde auf Wunsch zurückgenommen.
- **Überblick in Abschnitten** (statt Wisch-Box `.kv-carousel`): Average · Doppelquote/Höchstes Checkout · „Scoring“ (First 9, 180er, Bestes Leg, Darts geworfen) ·
  „Finishing“ (Lieblingsdoppel, Ø Darts aufs Doppel, Triple im Finish) · „Mental“ (Break, Zuerst im Finish, Comeback) · Mehr. **Seit 10.12.2026 als Tafeln** (`tally` in stats-view.js, `.tally`/`.tl-*` in screens.css): je Abschnitt EIN Rahmen, Felder durch Haarlinien getrennt, Beschriftung links, Zahl rechts (alle Zahlen einer Tafel in einer Spalte, rechts immer Platz für ›), Einheit „%“/„Darts“ klein; Handy eine Zeile je Wert. Ruhig: kein Randlicht, kein Zufallsrot (`hot` entfernt), keine Einblendung – laut ist nur der Average.
  Die 8 Karten „Quote Rest …“ sind jetzt EIN Balkendiagramm „Checkout-Quote je Rest“ im Reiter Scoring, mittlerer Kasten (Titel antippen → Verteilung · Aufnahmen im Leg · Checkout-Quote je Rest, `ui.distKind = 'co'`, `coRangeChart`).
- **More/Login (06.12.2026)**: Spielhistorie nicht mehr als Kachel in More, sondern als Zeile oben im Reiter Stats (`.st-hist`, Zurück führt nach Stats).
  Demo-Modus: in More statt Fehlermeldung „Erneut versuchen“ ein gesperrter Bereich „Freunde gibt es mit Konto“ + Knopf „Konto erstellen“ (`logout` beendet die Demo → Anmeldung).
  Anmeldung: „Erst mal reinschauen“ (`.auth-try`, Untertitel „ohne Konto · ein Jahr Beispielspiele“) zweitrangig: deutlich unter „Weiter“, ohne Rahmen, gedämpft, unterstrichen.
- Zahlen in Karten (`.kv-c`, Rekorde, Average, Match-Stand) werden mit scaleX verbreitert – Ursprung immer die Mitte (`transform-origin: 50%`), sonst sitzen sie rechts von der Mitte.
- Spielerkarte im Spiel: Werte unten (Letzte · Ø · Doppel) ohne Balken/Trennlinie, mittig, groß (32 px, Handy 24 px).
- Statistik: Match-/Leg-Fenster (Rekord-Karten, Diagramm-Punkte) haben unten „Spiel löschen“ (gleiche Nachfrage wie in der Spielhistorie, `histDel`).
- Setup der 501-Karte ohne „Mehr Optionen“ (Teams entstehen automatisch ab dem 3. Spieler; X01-Varianten über Partyspiele).
- Lichtlinie (`fuse`): 18 dünne Schichten + leichte Unschärfe → weicher Auslauf ohne Stufen; jede Linie startet an einer eigenen Stelle mit leicht eigenem Tempo (`fuseReset()` in render, k-te Linie stabil).
- Reiter-Leiste und Statistik-Pille haben einen dunklen, weichen Schatten-Hof (box-shadow 20px/14px), damit Inhalt direkt daneben/dahinter zurücktritt – kein breiter Verwisch-Streifen.
- **Landingpage (06.12.2026)** (`promoView` in ui/auth.js): neue Besucher ohne gespeichertes Konto sehen vor der Anmeldung Hero (Headline, Pitch, „Live-Demo starten“ = Demo-Spieler, „Anmelden / Starten“ → `ui.showLogin`),
  drei Funktionen, „Kostenlos starten“, Fußzeile Impressum · Datenschutz · Sprache. Angemeldete kommen direkt in die App; Abmelden zeigt direkt die Anmeldung. SEO/Open-Graph in index.html.
- **Impressum & Datenschutz** (`js/ui/legal.js`, Fenster `legal`, DE/EN direkt im Modul): Platzhalter [VORNAME NACHNAME] [STRASSE NR.] [PLZ ORT] [E-MAIL] vor dem Livegang ausfüllen.
  Links: Landingpage, Anmeldung, More (unten).
- **Bots = eigene Charaktere** (keine Fremdmarken/Promis): Meister Orin 46 · Der Kupferschmied 42 · Graf Morast 48 · Baron Volt 50 · Madame Noir 44 · Der Obsidian 100 · Krähe 40;
  Monogramme statt gezeichneter Porträts (`ART` leer), `desc` je Bot (Bot-Auswahl). Interne ids bleiben (alte Spiele behalten ihre Gegner).
- **Schnelles Tippen (X01-Summe)**: Steht eine fertige Zahl noch in der automatischen Übernahme (oder Schnellwahl), bucht die nächste Ziffer sie sofort und beginnt die neue Aufnahme;
  leeres OK < 0,7 s nach einer Buchung bucht keine 0 (`ui.lastSubmitAt`).
- **Hochformat-Spiel**: Block „501 im Hochformat“ am Ende von screens.css – alles `min-width: 0`, Raster `minmax(0,1fr)`, Schnellwahl auch am Handy (6 Spalten).
- **Partyspiele**: Pfeile links/rechts (nur mit Maus), Pfeiltasten + Enter, Knopf oben rechts „Alle Spiele“ = Raster mit Suche (`ui.pbGrid`, `#pbSearch`).
- **Server**: `static.js` prüft Lesbarkeit (sonst 404 statt abgebrochener Antwort/502); `deploy/update.sh` macht alle App-Dateien lesbar (silk.webp hatte 600).
  `metal501.js`: Null-Checks, Listener per AbortController, Lichtschleife endet, wenn die Kachel weg ist.
- 501-Kachel ohne Seide-Hintergrund (Obsidian-Verlauf) und ohne Stoff-Animation: Intro blendet nur weich ein (`NO_SILK` in intro.js), Antippen geht direkt ins Setup (kein `heroLeave`).
- Startseite (promo.js): Metall-Schrift (`.ap-metal`) nur noch bei der Hero-Headline; Überschriften sonst schlicht im Apple-Stil (Hervorhebung weiß, Rest grau), Kennzahlen in League Gothic weiß.
- Startseite in **Playfair Display** (`fonts/playfair.woff2`, OFL, wie die Sticker-Seite): Überschriften und Texte normal gewichtet, ohne Sperrung, Knöpfe ohne Versalien.
- Startseite: deutlich weniger Text (je Abschnitt ein kurzer Satz, Statistik-Zitat und Zusatzzeilen raus); Schrift-Mischung: Überschriften Playfair Display, Texte/Knöpfe Apple-Systemschrift.
- Startseite wie apple.com: gestapelte Kacheln (`.ap-tile`: Titel · eine Zeile · zwei Knöpfe · Bild) – Hero mit iPad, Kamera, Statistiken (Heatmap + Checkout-Balken), Raster 2×2 (Partyspiele, Freunde, Bots, Mikrofon/Caller), Schluss-Kachel. Keine Tabs/Erklärtexte mehr.
- Startseite-Raster: 4 Kacheln (Mikrofon & Caller · 30+ Partyspiele · Bots · Online; Checkout-Hilfe und Jedes Leg auf Wunsch raus), große Zahl jeweils in einem Handy-Rahmen (`.ap-phone`, fette Systemschrift, unscharfe Spiegelung darunter, kleine Pille), Handy unten angeschnitten.
- Startseite: ein Hauptknopf „Kostenlos anmelden“/„Anmelden“, die Demo nur als leiser Link darunter („Oder erst die Demo ansehen ›“); Funktions-Kacheln ohne Knöpfe; Instagram @dartvader.pro NUR ganz unten in der Fußzeile (nicht oben in der Leiste).
- Startseite strategisch: Hero-Versprechen = Unterschied zuerst („Kamera-Wurferkennung mit deinem Handy. Kostenlos.“), Vertrauenszeile am Knopf, Kachel „Kurz gefragt.“ (Kosten · Kamera nötig? · Daten) vor dem Schluss, am Handy klebt „Kostenlos anmelden“ unten.
- Spiel: Restzahl (`.sbp-rem > span`) in fetter Systemschrift (SF, 800) weiß mit unscharfer Spiegelung (`::after` mit `data-n`), eingegebene Zahl ebenfalls in SF 800 – wie die Zahlen auf der Startseite.
- Startseite-Hero: nur iPad · „Darts auf Profi-Niveau.“ (schlicht weiß, keine Metall-Schrift mehr) · „Kostenlos. Mit Kamera-Erkennung.“ · Knopf „Kostenlos anmelden“ · Link „Demo ansehen ›“ – keine Vertrauenszeile.
- Statistik › Überblick ganz unten „Statistiken teilen“ (`js/ui/sharecard.js`): Bild 1080×1350 (Average groß, ohne Spiegelung, Raster Doppelquote · Höchstes Checkout · First 9 · 180 · Bestes Leg · Spiele, dartvader.pro), Teilen-Menü mit Datei, sonst Download.
- Statistik › Scoring: Checkout-Quote je Rest wischt jetzt im dritten Block zusammen mit „Doppelquote gesamt“ (`ui.dblPage`); mittlerer Block nur Verteilung · Aufnahmen im Leg.
- Spielhistorie › Papierkorb (Symbol oben rechts, Zahl = Anzahl): gelöschte Spiele landen in `S.trash` (nur auf diesem Gerät, 30 Tage, max. 100); „Zurückholen“ legt sie wieder in `S.matches` (Sync lädt sie erneut hoch, Server setzt deleted = 0), ✕ = endgültig (`restoreMatch`/`purgeMatch`/`pruneTrash` in history.js).
- Partyspiele-Kacheln (Walze + Raster) im Stil der Play-Kästen: schwarzer Grund, drehender Silber/Bordeaux-Metallrand (bmSpin, versetzt), Namen in Silber-Metall.
- Startseite: nie IM Fell – Grundschrift überall Apple-System (`body .stage.promo *`), Überschriften Playfair, große Zahlen League Gothic bzw. SF.
- Haupt-Reiter: Leiste wie vorher; gewählter Reiter sehr hell (weißer Schein) mit weißem Rauch dahinter (radial, unscharf) – keine Pille, kein roter Ring.
- Startseite › Kamera: zwei Geräte-Skizzen (Handy filmt Board · Tablet zählt automatisch, Rest 81 / T20 · 60) mit nummerierten Schritten und Code-Pille dazwischen, am Handy untereinander.
- Demo-Spieler: eigene Streuung aufs Doppel (`dsigma` = 0,75 × sigma → Doppelquote ≈ 33 % statt 27 %) und an jedem Checkout-Doppel eine Trefferstelle (`addSpots` in demo.js; Bull als x/y). Treffer-Sterne im Doppel/Bull kleiner (6 bzw. RB × 0,085).
- Startseite-Hero (`.ap-dc2`): Auftakt nach dem Vorbild 100yearsmonet.com, aber kurz (~2 s): große Zahl zählt 501 → 0 (`heroCount` in promo.js, startet erst, wenn League Gothic geladen ist → `html.dv-go`, max. 0,8 s warten), dann steigt „THROW LIKE A PRO.“ Buchstabe für Buchstabe aus einer Maske (`dcChar`, Zeilen versetzt), dann kommen rechts die drei Play-Kästen in App-Reihenfolge 501 · Partyspiele · Turniere (`.dc2-float .fl`, ruhige Treppe mit gleicher Neigung) aus Unschärfe/Dunkel (`flIn`) und schweben langsam (`flBob`). Die Startseiten-Regel `.stage.promo *` (Systemschrift) muss für Buchstaben/Zähler mit `!important` überstimmt werden. Still bei „Bewegung aus“/reduced motion (kein Zähler).
- **Startseite (10.12.2026): auf Wunsch zurück auf „Throw like a pro.“** (Stand d7fe0ed); die ruhige `.stage.promo.dv`-Version (d08cb69) ist verworfen. Davon geblieben: kein Vollbild-Splash, solange niemand angemeldet ist; `html.is-demo` gibt `header.gbar` rechts Platz für „‹ Startseite“.
- Startseite › Statistiken: unter Heatmap/Balken „Und das ist erst der Anfang.“ + zwei gegenläufige Laufbänder mit 24 Kennzahlen-Chips (`STAT_ROWS` in promo.js), stehen still bei „Bewegung aus“.
- Startseite: Kamera direkt nach dem Hero, danach Statistiken (nur Titel, keine Unterzeile, Schritte ohne Nummern); linkes Handy zeigt das echte Board-Foto `assets/promo/board-cam.jpg` mit grünem Erkennungsrahmen, Treffer-Kreis und REC.
- **Turniere (10.12.2026, erste Ausbaustufe als Dummy)**: dritter Kasten auf Play unter „Partyspiele“ (`.party-big.tour-big`, Aktion `tourney`). Logik `js/tourney.js`
  (Tests `tourney.test.mjs`), Oberfläche `js/ui/tourney.js`, Screens `tourney` (Übersicht) und `tourneyRun` (Turnier), Zustand `S.tourney` (nur lokal, kein Sync, nicht in der Statistik).
  K.-o. gegen Bots, immer 32 Teilnehmer (seit Antigravity-Update 11.12.2026; Logik kann weiter 8/16/32), Kästen mit Pokal-Symbol, Löschknopf mit Nachfrage (`tDel`), Klassen frei wählbar: Kneipen-Cup (Ø unter 40) · Vereins-Pokal (50) · Bezirks-Open (60) · Landes-Masters (70) · Dartvader Open (alle).
  Feld = bekannte Bots der Klasse + erfundene Turnier-Bots mit passendem Average; Setzliste nach Average (`seedOrder`). Legs steigend: First to 2, Viertelfinale 3, Halbfinale 4, Finale 5.
  **Noch Dummy:** „Match spielen“ würfelt die ganze Runde aus (`simMatch`: Leg für Leg logistisch nach Average-Abstand), kein echtes 501. Ausgeschieden → „Nächste Runde ansehen“/„Bis zum Sieger“.
  Ende: schlichter Sieger-Screen (kein Pokal) mit eigenem Weg, „Nochmal“/„Fertig“. Laufendes Turnier → „Turnier fortsetzen“ in der Übersicht; neue Klasse antippen fragt erst nach.
- **Handy ruhig (10.12.2026)**: Diagramm-Kästen zeigen immer nur EIN Diagramm (`chartCarousel` → `.ch-one`), Wechsel nur über die Punkte darunter (kein Wischen,
  keine Höhenanpassung); Statistik-Unter-Reiter wechseln nur per Antippen (Wisch-Geste entfernt). Ein Rahmen je Diagramm (keine Innenlinie), Liniendiagramme
  ab 30 Punkten ohne Kästchen/Antipp-Ringe, keine kräftige Grundlinie. Keine Scrollbox in der Seite am Handy (Doppel-Tabelle, Freundesliste laufen voll mit).
  `resize` nur bei geänderter Breite auswerten (`onWidth` in main.js) – Safari löst beim Scrollen durch die Adressleiste ständig resize aus.
- Spiel: Restzahl höchstens 40 % der Kartenbreite (`.game .sbp` ist Container, `min(1em, 40cqw)`) – auf dem iPad quer ragte sie heraus. Screenshot-Werkzeug kennt `--sizes ipad,ipadq`.
- **Demo-Spieler hat Freunde** (`js/demofriends.js`): vier erfundene Freunde mit berechneter Statistik (simulierte 501-Spiele, `generateSimUser` mit `sigma0`), ersetzen im Demo-Modus api/friends und api/friends/:id; keine Suche/Anfragen, kein „Freund entfernen“.
- **Checkout-Tabelle 170–41** jetzt nach der Standard-Tabelle von William Hill (news.williamhill.com/darts/checkout-table; eine offizielle PDC-Tabelle gibt es nicht): z. B. 135 Bull T15 D20, 132 Bull Bull D16, 124/123/121/119 über Single + Bull, 65 = 25 D20, 61 = 25 D18, 41–60 über D20. 40–2 unverändert.
- **Startseite (11.12.2026)**: `.dvh` füllt den ersten Bildschirm – „THROW LIKE A PRO.“ in Chrom (Verlauf mit dunklem Horizont wie die Titan-501, Lichtstreif `dvhSweep`),
  dazwischen ein **3D-Chromstern** (`star3d()` in promo.js: 18 SVG-Lagen hintereinander per `translateZ` = Tiefe, vorne poliertes Chrom; pendelt `st3Spin` ±32°, schwebt),
  dahinter feine silberne Dartboard-Ringe (`heroRings()`, dreht sehr langsam) und ein leiser Bordeaux-Schein. Kein App-Icon mehr im Hero.
  `.dvm` „Wähl dein Spiel.“: drei quadratische Karten ohne Reiter/Untertitel – links Partyspiele (gekreuzte Chrom-Darts `partyArt()`), Mitte 501 Klassisch, rechts Turniere
  (Chrom-Turnierbaum `bracketArt()`), Name unten in Bodoni-Chrom; drehender Bordeaux/Silber-Rand (`bmSpin`) wie in der App, schweben + neigen sich (`dvmSway`), Glanz wandert,
  am Mac folgen sie der Maus (`--mx/--my`). Kein Dartboard-Sockel mehr. SVG-Verläufe auf geraden Linien brauchen `gradientUnits="userSpaceOnUse"` (sonst unsichtbar).
- **Demo-Start** (11.12.2026): `.demo-splash` zeigt das Start-Logo `crestLine()` (Titan-Stern + Name in Metallschrift), kein App-Icon-Kasten, kein Rot.
- **Demo-Tour** (nur beim allerersten Demo-Start, `localStorage['darts.demoTour']`; `ui.tour` 1–3, `ui.tourZoom`, `ui.tourHint`, `ui.tourBusy`; `TOUR`/`tourView`/`tourApply`/`tourZoomIn`/`tourNext` in main.js):
  Ablauf je Reiter (Play → Stats im rechten Unter-Reiter Scoring → More): Seite steht erst normal, zieht sich dann zurück (`html.tour-zoom`: Zoom `--tz`, lange Seiten oben angeschnitten `--th`,
  weiß leuchtender Rahmen), Ring um den Reiter (`.tour-ring`), andere Reiter dunkel, unten nur der Satz; nach 5 s „Tippe zum Weiterfahren“ (`html.tour-hint`).
  Wechsel zwischen den Schritten: Zoom und Rahmen bleiben stehen, die nächste Seite gleitet im Rahmen von rechts herein (`.tour-slide`), Ring und Pfeil gleiten zum nächsten Reiter.
  Rahmen/Ring als **Lichtkreide** (`.tour-frame`, `.tour-ring`): Schein · Kreidestrich mit SVG-Störkante (`#tourChalk`) · Lichtkomet ringsum (conic + `@property --tra`). Nach More: Rahmen weg, Seite fährt ran, Play.
- Deutsch heißt die 501-Variante **„Klassisch“** (`metal501('Klassisch')`, „501 Klassisch“), Englisch „Classic“.
- Statistik (11.12.2026): Diagramm-Umschalter legt alle Diagramme eines Kastens übereinander (`.ch-one > .ch-sl`, nur `.on` sichtbar) – Höhe ändert sich beim Umschalten nie; Titel am Handy mittig.
  Überblick beim Öffnen (`ui.ovAnim` → `ovCountUp`): große Zahlen ploppen versetzt auf (`.ov-pop`), Tafel-Zahlen zählen von 0 hoch. Doppel-Reiter am Handy: Farbskala direkt unter der Spielhistorie.
- **Vorsicht beim Auflösen von Merge-Konflikten per Skript:** CSS-Kommentare enthalten Zeilen mit `=====` – nur Zeilen erkennen, die GENAU `=======` sind (`^=======$`). Am 11.12.2026 ging dadurch ein ganzer CSS-Block verloren.
- Statistik › Scoring (Antigravity-Update 11.12.2026): Reihenfolge Average/First 9 · Doppelquote/Checkout-Quote je Rest · Verteilung/Aufnahmen im Leg; Titel mittig dicht am Kasten,
  Erklärzeile klappt beim Antippen nach unten auf (`max-height`), statt seitlich hereinzurutschen; Balken-Diagramm ohne Grundstrich; Handy: Statistik-Pille etwas größer, unten mehr Platz.
- Reiterwechsel Play (11.12.2026): beim Verlassen verschwinden die Play-Kästen schnell einzeln (150 ms je Kasten, 40 ms versetzt), beim Zurückkommen erscheinen sie einzeln (340 ms, 50 ms versetzt) –
  per Web-Animation in `actions.tab` (CSS-Animationen verlieren gegen die Intro-Web-Animation der 501-Kachel). Nur Play, ruhig bei „Bewegung aus“.
  Demo-Tour-Ende: im Rahmen zügig zurückwischen More → Stats → Play (`.tour-back`), dann Rahmen weg. Ring um den Reiter rund (`border-radius: 999px`).
- Startseite (11.12.2026, später): Schrift im Hero und in „Wähl dein Spiel“ als **gebürstetes Metall wie die 501** (heller Verlauf oben, feine waagerechte Bürstenstriche, dunkler unten, helle Unterkante),
  keine Kontur, kein Rot hinter dem Hero; Dartboard-Ringe groß (bis an den Rand), fein und blass (`opacity .09`). „Wähl dein Spiel.“ in Systemschrift (wie die 501 auf der Startseite), weit gesperrt.
  Karten mit Tiefe wie ein iPhone (`.dvm-slab`: 9 Metall-Lagen hinter der Front), Partyspiele/Turniere nach außen gedreht; Front + Lagen schweben gemeinsam (`.dvm-float`).
  Beide Abschnitte füllen den Bildschirm; unten ein leuchtender Strich mit wanderndem Lichtpunkt (`.dvh-scroll`/`.dvm-scroll`) statt angeschnittenem nächsten Abschnitt.
- **Startseite Statistik** (11.12.2026, ersetzt Kamera-Abschnitt und alte Statistik-Kacheln mit Laufbändern): `.dvs` – links die Doppel-Heatmap der App (`heatBoard` mit `DEMO_RATIO` eines erfahrenen Spielers: D16 bestes, D20/D8 stark),
  als dicke Scheibe im Raum (`.dvs-slab` 10 Metall-Lagen, schräg wie ein schwebendes iPhone, etwas zum Betrachter gedreht), rechts „Deine Quote für jedes Doppel.“ groß in Metallschrift,
  darunter nur „Und viele mehr.“, dann das Viererpack. Metallschrift mit `background-clip: text` braucht oben Luft (`padding-top`), sonst fehlen Umlaut-Punkte.
- **More aufgeräumt (11.12.2026, ersetzt ältere VIP/More-Beschreibungen mit Dart, Ø und Kacheln)**: oben nur der Name (`myBanner`, antippen = Profil), kein Dart darunter;
  „Deine Freunde“ als Tafel (`.mc-list`/`.mc-row`, nur Namen in Cinzel, ›), dann Anfragen und „Freund hinzufügen“ (Suche), unten ein großer Knopf „Einstellungen“ (`.mc-settings`).
  Keine Kacheln „Mehr“/„Kamera“ – das Kamera-Gerät startet man über Einstellungen › „Als Kamera-Gerät nutzen“; `camBlock` (Kamera läuft am Handy) erscheint weiter nur bei Bedarf.
  Screenshot-Werkzeug setzt `darts.demoTour`, damit die Demo-Tour die Bilder nicht verdeckt.
- **Startseite, Feinschliff (11.12.2026 abends, gilt vor älteren Startseiten-Notizen)**: Kartennamen, „Wähl dein Spiel.“ und die 501 in **Bodoni Moda Metall** wie die Play-Kästen der App;
  Karten wie Titan (feine Maserung, weicher Glanz). Partyspiele-Karte zeigt die App-Symbole Cricket · Killer · Shanghai (`metalBadge`), Turniere einen symmetrischen Baum mit Stern als Sieger.
  Statistik-Abschnitt nur noch die Heatmap-Scheibe (mittig, stärker nach hinten gekippt, Chromring `.dvs-bezel`, Glanz) – ohne „Deine Quote …“/„Und viele mehr“.
  Statt Viererpack mit Handys: `.dvf` im Apple-Stil – „30+ Partyspiele.“, Metall-Mikrofon (`micArt`) „Sei dein eigener Caller. / Nimm deine eigene 180 auf.“, „Spiele gegen Freunde.“.
  Danach Kurz gefragt · Kostenlos. Werbefrei. · Fußzeile gedämpft (wenig Kontrast). Keine Leuchtstriche zwischen den Abschnitten.
- **Antigravity-Stand übernommen (11.12.2026, 8 Commits, gilt für Startseite/More/Turniere vor älteren Notizen)**: Startseite in Antigravitys Fassung (Rauchglas-Karten Cricket/501/Turnierbaum + Satz,
  Heatmap mit „Deine Quote für jedes Doppel“, Feature-Bereich 30+ Partyspiele · Eigener Caller · Spiel gegen Freunde, kein FAQ), Fußzeile gedämpft; More mit „Freund hinzufügen“ unter den Freunden
  und zwei Bordeaux-Kästen Eigener Caller · Einstellungen; Turniere mit 3D-Zahlenrad (Average-Klassen) und Rauchglas-Modus-Walze; Spielende GEWONNEN/VERLOREN; Handy-Feinschliff.
- Startseite (11.12.2026, spät): Schrift wieder **League Gothic** für „THROW LIKE A PRO.“ bzw. Hero, „Deine Quote …“ und Funktions-Überschriften (Antigravitys Bodoni-Wechsel aus `1e8bb6e` zurückgenommen;
  Bodoni hat kein „+“), „Wähle dein Spiel.“/„Und viele mehr“ wieder Systemschrift. „Sei dein eigener Caller“: links großes Chrom-Mikrofon (`micArt`, Specular wie `metalBadge`).
  „Spiel gegen Freunde“: Restzahlen wie im Spiel (SF 800, weiß, Spiegelung `.dvf-pr.rn::after`). More: „Eigener Caller“ und „Einstellungen“ nebeneinander mit Chrom-Symbol (`metalIcon` in friends.js).
  Beim Zurückdrehen einzelner Regeln aus einem Commit nie ganze Diff-Blöcke ersetzen – darin stecken oft neue Regeln (hier ging kurz das Layout des Freunde-Kastens verloren).
- **Startseite (11.12.2026, Nachtrag)**: Knöpfe heißen „Jetzt spielen“ (Leiste: „Spielen“) und führen alle nach `/play/` – kein „Anmelden“, keine Demo-Links mehr auf der Startseite.
  Die Demo gibt es erst danach: Anmeldeseite › „Erst mal reinschauen“ (`.auth-try`, Aktion `simUser`). `?demo=1` funktioniert weiter.
  „Alle Modi. Sofort spielbar.“ statt „Wähle dein Spiel.“ (Handy zweizeilig). Cricket-Zeichen, Turnierbaum und Caller-Mikrofon im **selben Titan wie die 501**
  (`titanDefs` in site/site.js: METAL_STOPS + gebürsteter Filter, eigene ids, festes Licht – nie `#mtlF`/`#mtlLight` doppelt). Mikro ohne Kasten/Hintergrund.
  „Deine Quote für jedes Doppel“ ohne Punkt, „Jedes Doppel“ als klares Bordeaux-Metall (kein Schein, keine Scanlines), darunter Untertitel „Dazu Average, First 9 …“.
  „Spiel gegen Freunde“ ohne Rot im Kasten (Spielerkarten wie die Partyspiel-Kacheln, nur der Live-Punkt bleibt rot). Handy: Hero-Schrift 22vw (vorher 27vw, „PROFI-NIVEAU.“ lief raus).
- **Titan-Logos überall gleich (11.12.2026)**: `js/ui/titanart.js` (`titanDefs`, `cricketArt`, `bracketArt`, `micArt`, je eigene id) – Startseite, Play-Kästen und Turnier-Kachel Cricket nutzen dieselben Grafiken.
  Play: „Partyspiele“ und „Turniere“ wieder flache Kästen (92 px) mit Titan-Logo links und dem Wort im Titan der 501 (`titanWord`, Filter `#mtlF`).
  Startseite: Heatmap innen tieferes Schwarz (Farben nur in site.js ersetzt, App unverändert), „Spiel gegen Freunde“ ohne Live-Zeile, kürzerer Text.
- **Turniere (11.12.2026)**: Average-Rad in Systemschrift (SF 600, weiß) mit neutralem Band – kein Rot, Bodoni-Haarlinien waren unlesbar.
  Modus-Kacheln wie die Partyspiele-Walze (schwarz, nur drehender Metallrand, kein roter Schein). Laufendes Turnier: KEIN Scrollen (`html:has(.t-run)`),
  Baum (`.t-tree`, Container, `--slot` aus cqh) füllt alles über der Leiste `.t-dock` (Runde · Paarung · Start · Aufgeben); Handy laufende + nächste Runde, breit alle Runden bis zum Finale.
  Start = Titan-Pille im Apple-Stil (Silber, dunkle Systemschrift, leiser Lichtstreif).
- **Startseite-Schrift (11.12.2026, gilt vor älteren Notizen zu League Gothic/Bodoni auf der Startseite)**: alle Metall-Überschriften (Hero, „Alle Modi“, „Deine Quote …“, Funktionen) in der
  Apple-Systemschrift fett (`--ap-hd`, SF Pro Display 700, Satzschreibung, enge Sperrung −.03em) mit glattem Titan-Verlauf `--ap-ti` – keine Streifen, keine League Gothic.
  „jedes Doppel“ als glattes Bordeaux-Metall. Hero füllt die Fläche: `fitHero` (site.js) setzt `--hfs` aus Breite und Höhe; Handy vier Zeilen „Darts / auf / Profi- / Niveau.“.
  Knöpfe immer tiefes Bordeaux (`--ap-bx`). Nie zwei „Spielen“ gleichzeitig: kein fester Knopf unten mehr, der Knopf in der Leiste blendet aus, solange „Jetzt spielen“ sichtbar ist (`initCtaGuard`, `.cta-vis`).
- Statistik › „Aufnahmen im Leg“ ohne Grundlinie unten (nur gestrichelte Rasterlinien).
- **Startseite mehrsprachig + SEO (11.12.2026)**: `site/index.html` ist eine **Vorlage** mit `{{schlüssel}}` – der Node-Server füllt sie je Sprache (`shared/site-i18n.js`: `T` mit de/en/nl,
  `renderSite`, `pickLang`, `cookieLang`) und liefert fertiges HTML (Crawler sehen alle Texte, kein Umschalten im Browser). `/` und `/index.html`: Cookie `dv_lang`, sonst
  Accept-Language, sonst Englisch (`Vary: Accept-Language, Cookie`, `Content-Language`); `/de/` `/en/` `/nl/` fest, `/de` → 301 `/de/`; `/site/index.html` (Vorlage) gibt 404.
  Kopf je Sprache: title/description/og/twitter übersetzt (Suchbegriffe „kostenloser Darts-Scorer“, „free darts scorer app“, „camera dart detection“), canonical = Sprach-URL,
  hreflang de/en/nl + x-default `/`, og:locale, JSON-LD (WebApplication mit Preis 0 + FAQPage). nginx gibt diese Pfade an Node weiter (`location ~ ^/(index\.html|de/?|en/?|nl/?)?$`).
  Fußzeile: echte Links Deutsch · English · Nederlands (setzen Cookie + `localStorage darts.lang`). Die App startet beim ersten Mal in dieser Sprache (`startLang` in store.js; nl → en).
  **Neue Texte auf der Startseite: Platzhalter in der Vorlage + Eintrag in `T` in allen drei Sprachen** (Test `site-i18n.test.mjs` prüft, dass nichts fehlt und EN/NL kein Deutsch enthalten).
  Zielgruppen nur als kleine Bordeaux-Zeile über Überschriften (`.ap-kick`): „Vereine & Turniere“ über „Alle Modi. Sofort spielbar.“, „Zuhause & Party“ über „30+ Partyspiele.“
  (eigener Abschnitt „Für alle, die werfen.“ mit drei Kästen wurde auf Wunsch wieder entfernt, „Ambitioniertes Training“ entfällt; `targetArt` in titanart.js ist ungenutzt).
  „Kurz gefragt.“ (`.dvq`, 4 Fragen, gleiche Texte wie im FAQ-JSON-LD) vor „Kostenlos. Werbefrei.“.
- **Startseite Handy: „Jetzt spielen“ auf Daumenhöhe** – der Knopf aus dem Hero ist am Handy `position: fixed` (startet genau an seiner Stelle im Hero und bleibt beim
  Scrollen unten stehen, größer, dunkler Hof), `.dvh` hat dafür `z-index: 40`. Dafür am Handy kein „Spielen“ in der Leiste und keiner im Schluss-Kasten; Fußzeile unten mit Platz.
- More: „Eigener Caller“/„Einstellungen“ mit rein weiß-silbernem Rand (kein Bordeaux), Beschriftung League Gothic 22 px weiß (ohne Metallverlauf).
  (Ein Versuch, die App-Zahlenschrift auf die Systemschrift umzustellen, wurde auf Wunsch zurückgenommen – League Gothic bleibt.)
- Statistik-Pille (`.subpop`) mit demselben Hintergrund #050505 wie die Reiter-Leiste.
- **Startseite Handy: immer nur ein Abschnitt sichtbar** (site.js `initRevealAndTilt`): der Abschnitt, der die Bildschirmmitte kreuzt, bekommt `in`, alle anderen blenden aus;
  der Hero-Schriftzug (`.dvh-mid.ap-out` → `.gone`) zählt mit. Die drei Funktions-Kästen (`.dvf-row`) sind einzelne Abschnitte.
- **Turniere: nur noch 501 Double Out · Cricket · 501 Double In** (301 entfernt). Die 501-Kacheln zeigen die Titan-501 der Play-Kachel (`metal501(m.sub, 'tm-501')`) mit „Double Out“/„Double In“,
  unter jeder Kachel der Modus („501 Double Out“, „Cricket“, „501 Double In“); das Licht folgt dem gewählten Modus (`.tmode-i.on` in `metalLight`).
- Startseite-Hero: Stern vorne im Titan der 501 (`titanDefs('st3T')` in site.js: gebürstet, Kanten, Glanzlicht), kein Schatten mehr darunter (`.dvh-shadow` entfernt).
- **Startseite Funktionen (`.dvf`) offen im Apple-Stil:** keine Kästen mehr um die drei Zeilen, große Überschrift, eine Zeile Text, großes Bild (Handy mittig, je ~¾ Bildschirm).
  Partyspiele als **Walze wie in der App** (`.dvf-car`, `initPartyCar` in site.js): mittlere Kachel groß (schwarz, Silberrand, Chrom-Symbol `metalBadge`), Nachbarn klein/blass,
  dreht alle 2,6 s weiter, Name (SF 600) nur unter der mittleren; still bei reduzierter Bewegung. Mikrofon größer; Freunde-Karten mit Namen/Zeile in SF statt Cinzel/League Gothic.
- Startseite „Spiel gegen Freunde“: neben jeder Restzahl ein Standard-Avatar (Kopf + Schultern im Kreis) in Titan (`personArt` in titanart.js), beim Gegner gedämpft.
- Startseite-Heatmap als Instrument (`glassBoard` in site.js, nur Startseite): Titan-Rahmen außen + Titan-Linie um die Doppel (`titanDefs('hbT')`), Silberdrähte mit Verlauf,
  Glas darüber (leichte Tiefe zum Rand, Glanz oben links, Spiegelbogen) unter Bestwert-Leuchten und Zahlen; Zahlen in SF 600 statt League Gothic.
- **Startseite (11.12.2026, Nachmittag)**: Hero-Schrift mit Tiefe (gestaffelte `drop-shadow` an `.dvh-t` als dunkle Seitenwand), ruhiger Titan-Verlauf ohne Rillen/Kontur (zu viel Metall war unerwünscht).
  Modus-Karten: Rand als Metallkante mit wechselndem Licht (`.dvm-card::before`, conic, je Karte anderer Winkel `--ea`), Seitenwand dunkles gebürstetes Metall – kein gleichmäßig weißer Strich.
  Mikrofon in 3D wie der Stern (`micLive` in site.js: 13 Silhouetten-Lagen + Titan vorne), schwebt und dreht sich leicht (`micSway`), Licht gleitet über den Korb; keine Schallbögen.
  „Spiel gegen Freunde“: beide starten bei 501, abwechselnd zählt die Zahl runter, DU checkt 116 aus, dann von vorn (`initDuel`, nur sichtbar, still bei reduzierter Bewegung).
  Heatmap (`glassBoard`): Doppel/Bull als Metall (Licht-Bänder + Drehrillen per overlay/soft-light), Zahlenring dunkles gebürstetes Metall, Innenfelder fast schwarz, kein Glanz/Spiegelbogen mehr,
  Zahlen entlang des Rings gedreht und geprägt (dunkle Kante + Titan-Verlauf). „Kurz gefragt“ zentriert (760 px, Texte mittig).
- Startseite: Rot sparsam im Text – nur das letzte Wort von „Sei dein eigener Caller.“ und „Spiel gegen Freunde.“ in Bordeaux-Metall (`data-red="last"` in der Vorlage, `.ap-red`, site.js umschließt das Wort; Punkt bleibt Titan).
- Startseite Funktionen: drei verschiedene Aufbauten (Desktop) – Partyspiele als Bühne (Überschrift groß mittig, Walze breit mit 5 Kacheln, `.dvf-row.stage`), Caller geteilt (Mikro | Text), Freunde: Anzeigetafel groß oben, Text mittig darunter (`.dvf-row.duel`). Handy wie gehabt untereinander.
- Turniere: 501-Kacheln zeigen nur die Titan-501 (kein „Double Out/In“ in der Kachel), der Modus steht nur einmal als Name darunter. Average-Rad: Auswahlband schmal (240 px) statt über die ganze Breite.
- **Designs neu (11.12.2026, ersetzt die Farb-Designs Blaubeere/Smaragd/…):** Bordeaux bleibt in jedem Design – Einstellungen › Design hat nur noch drei Vorschau-Kacheln
  **Schwarz** (Standard, id `bordeaux`) · **Graphit** (`html.theme-graphit`: Filter `contrast(.86) brightness(1.17) saturate(1.22)` auf denselben Bereichen wie der helle Modus) · **Weiß** (`theme-light` wie gehabt).
  Alte Werte (blaubeere, smaragd …) fallen in `designOf` auf Schwarz zurück; die `--acc-dh`-Technik in tokens.css bleibt, wird aber nicht mehr angeboten.
- Einstellungen im App-Stil: Schalter (`.tog`, überall) als Pille – aus dunkel mit Silberkante, an Bordeaux wie die OK-Taste; Liste `.slist.sets` mit Rahmen + Haarlinien, Unterzeilen in Systemschrift.
- Spiel: Leiste ganz oben (`.turnbar`) glattes Bordeaux wie die OK-Taste (kein Punktraster). Turnier: Leiste unten (`.t-dock`) als abgerundeter Kasten; Average-Rad nur mit zwei feinen Linien, Zahlen in League Gothic.
- Statistik › Doppel: dieselbe Metall-Scheibe wie auf der Startseite (`metalBoard` in titanart.js um `heatBoard`; Zahlen-Drehung an einer `<g>`, weil die Einfall-Animation `transform` am `<text>` setzt).
- More: „Freund hinzufügen“ ist ein `<label for="friendSearch">` – Tipp aufs Plus setzt den Cursor ins Feld.
- Metall-Scheibe (`metalBoard`): Zahlenring im selben Schwarz wie die Scheibe (nur feine Rillen), äußerer Doppel-Draht dünn wie die anderen – nur EIN Titan-Rahmen außen, damit alles wie eine Scheibe wirkt.
- **Nur noch EIN Design (11.12.2026):** Schwarz mit Bordeaux. Graphit und Weiß auf Wunsch entfernt, Einstellungen ohne Design-Zeile; `designOf()` liefert immer `bordeaux` (alte gespeicherte Werte fallen darauf zurück). CSS für `theme-light`/`theme-graphit` ist ungenutzt.
- Am Aussehen lässt sich in der App nichts einstellen: keine Design-Wahl, kein Schalter „Bewegung in den Kästen“ mehr (`html.no-motion` wird nie gesetzt; `prefers-reduced-motion` des Systems gilt weiter).
- Profil (`profile`-Fenster) im Stil der Einstellungen: ein ruhiger Rahmen, Liste `.slist.sets`, Werte in Systemschrift, „Fertig“/„Sichern“ in allen Fenstern Bordeaux wie die OK-Taste. **„Dart fotografieren“ vorerst entfernt** (Block im Profil raus; `dartTune`, dartscan.js, Server-Route bleiben im Code).
- Schalter (`.tog`) im App-Stil statt iOS: kantige Schiene (7 px Ecken), Schieber aus gebürstetem Titan (Verlauf mit dunklem Band wie die 501), an = Bordeaux-Metall. Startseite: Knopf oben rechts heißt immer „Spielen“ (kein „App öffnen“ mehr für Angemeldete).
- **Sprache per Flagge (11.12.2026):** Startseite oben rechts zwei Flaggen Deutsch · English (`{{flags}}` → `langFlags` in shared/site-i18n.js, eigene SVGs; Niederländisch nur in der Fußzeile).
  Wahl setzt Cookie `dv_lang` + `localStorage darts.lang` + Zeitstempel `darts.langPick`; die App übernimmt eine neue Wahl beim Start (`siteLang` in store.js, gesehen = `darts.langPickSeen`, nur lokal).
  Umgekehrt setzt Einstellungen › Sprache in der App dieselben Werte – Startseite und App sprechen immer dieselbe Sprache. Server-Neustart nötig, wenn sich shared/site-i18n.js ändert.
- Play: „Partyspiele“/„Turniere“ im Titan-Wort je Sprache mit eigener Breite (`PB_WORDS` in play.js) – textLength stauchte „Tournaments“.
- Turnier: Kasten unten kompakt (max. 520 px, mittig: Runde · Du vs Gegner · Start · aufgeben), Start-Knopf = `.start-go` wie im Setup von 501 Klassisch.
- **Startseite Englisch: Hero „Throw like a pro.“** (Deutsch bleibt „Darts auf Profi-Niveau.“): `hero.big` = '1' nur bei en → `data-big` am h1; `fitHero` gibt der letzten Zeile „pro.“ eine eigene, viel größere Schrift (`--hfs2`, füllt die Breite, Höhe gemeinsam begrenzt) und setzt den Stern genau in die Lücke davor (`--stary`). Handy „Throw / like a / pro.“, breit „Throw like a / pro.“.
- **Startseite ohne Kamera (11.12.2026):** Kamera-Erkennung wird auf der Startseite vorerst nirgends erwähnt (Titel, Beschreibung, og, FAQ, Fußzeile; FAQ-Frage 2 jetzt „Wie trage ich meine Würfe ein?“). Englisch in Darts-Sprache (PDC/Fachbegriffe): „Your hit rate on every double“, „3-dart average“, „first 9“, „checkout percentage“, „checkout suggestions“, „visit“, „Take on your friends.“, „Good to know.“, „Free. No ads.“.
- Englischer Hero als Schriftblock: „Throw like a“ (SF 600) und „pro.“ (SF 800, eng) exakt gleich breit (`fitHero`), Stern in der sichtbaren Lücke zwischen Grundlinie und x-Höhe.
- Startseite Handy, Abschnittswechsel: sichtbar ist der Abschnitt mit dem größten sichtbaren Anteil am Bildschirm (kleine Hysterese) – nicht mehr erst, wenn er die Mitte kreuzt (sonst stand beim Weiterscrollen kurz ein leerer Bildschirm da).
- Startseite-Schluss „Kostenlos. Werbefrei.“ bewusst schlicht: kein Einblenden (`ap-rev` entfernt, immer sichtbar), kein Stern/Schein, Überschrift klein in SF 600, feine Linie darüber.
- **Demo nie ins Konto (11.12.2026):** `exitDemo` entsperrt das Speichern nicht mehr (Demo endet immer mit Neuladen/Seitenwechsel) – vorher schrieb das nächste Speichern die Demo-Spiele aufs Gerät, die Anmeldung trug sie ins Konto (passiert am 10.12., 184 Spiele). `dropDemoMatches` (sync.js) entfernt Spiele mit id `m_sim_…` bei jedem Abgleich lokal und löscht sie im Konto (Grabstein); der Server übergeht Uploads mit `m_sim_…` (`sync_demo_skipped`).
- **Turnier läuft (11.12.2026, ersetzt „Baum füllt den Bildschirm“):** kein ganzer Baum mehr – oben Fortschritt je Runde (`.t-steps`: Punkt geschafft · jetzt bordeaux · später), darunter nur der eigene Ausschnitt (`myBracket` in ui/tourney.js: eigenes Match + Nachbar-Match → Paarung der nächsten Runde „Du / X“ · „Y / Z“), darunter der Start-Kasten `.t-card` im Stil der Play-Kästen (fast schwarz, drehender Bordeaux/Silber-Rand `bmSpin`, „Dein Match“, Namen in Bodoni-Titan, `.start-go`). Seite scrollt normal. Nach dem Turnier (Sieger-Screen) bleibt der ganze Baum.
- Turnier-Average auf Englisch: „40 average“ (Rad: `er Average` → `average`, Titel „… · 40 avg“ über PATTERNS in i18n.js).
- Play: „Partyspiele“/„Turniere“ lesbarer – Bodoni 700, opsz 11 (kräftige Haarstriche), etwas größer, kein weißer Schein ums Wort.
- **Spielende + Match-Details im Play-Stil (11.12.2026):** „Gewonnen/Verloren“-Kasten (`.vic-hero`) wie die Play-Kästen (schwarz, drehender Bordeaux/Silber-Rand, Wort im Titan-Verlauf, kein Diamant/Strahlen/Funken); Statistik-Tabelle (`.sbtable:not(.dbl)`) wie die Tafeln (ein Rahmen, Haarlinien, keine Streifen/Farbbalken, Namen in Cinzel). Match-Karte (`.md-card`) ebenso mit drehendem Rand; Ausgang nur als Wort mit farbigem Punkt (kein grüner/roter Rahmen, kein Kasten), Namen in Bodoni.
- **`morph` + `data-live`:** Attribute bleiben nur stehen, wenn ALTES und NEUES Element `data-live` tragen. Vorher übernahm der Spielende-Kasten Klassen und `data-act="pick"` der 501-Kachel (460 px hoch, Antippen startete ein neues 501).
- Screenshot-Werkzeug kennt `tourney`, `tourney-run`, `tourney-run-r2`.
- **Mikrofon robust + oben im Kopf (11.12.2026)**: `voice.js` startet nach Safaris Selbst-Stopp still über DASSELBE Erkennungs-Objekt neu. `not-allowed` gilt nur direkt nach dem Tipp (4 s) als blockiert →
  Fenster `micDenied` (Wege zum Freigeben + „Nochmal fragen“, startet direkt aus dem Tipp); `service-not-allowed` → „Diktieren ist aus“. `not-allowed` beim automatischen Neustart → 2 stille Wiederholungen,
  dann Zustand `paused` (Mikrofon blinkt, „Pausiert – Mikrofon antippen“, Tipp hört weiter zu). Hintergrund → Erkennung aus, beim Zurückkommen neu. `voiceState()`: off · on · speech · paused · denied · nosiri.
  Knopf `micBtn()` in ui/game.js: am Handy im X01-Kopf immer sichtbar, an = rot leuchtend mit zwei Schallwellen (`.live`, bei Sprache schneller `.speech`). Am Handy steht „Ich höre zu … / Gehört: …“ oben im Eingabefeld (`.mic-in`) statt als Pille.
- **Zahl-Vorschläge am Handy standardmäßig aus** (`prefs.quickPhone`, Standard false; sonst `prefs.quick`): `isPhone()`/`quickKey()`/`quickOn()` in ui/common.js; der Schalter in Spiel-Zahnrad und Einstellungen stellt am Handy `quickPhone` um. Ohne Vorschläge füllt die Eingabezahl den Platz.
- **Haupt-Reiter als Metall-Glasleiste (11.12.2026, gilt vor älteren Notizen „Reiter-Leiste ohne Symbole“/„nur Wort“)**: wie die iOS-Leiste – je Reiter Symbol über dem Wort
  (Play = Dartpfeil, Stats = drei Balken, More = drei Kacheln + Kreis; `TAB_IC` in ui/play.js, gefüllt, nicht gewählt Chrom `#tabChrome`, gewählt Bordeaux-Metall `#tabBdx`).
  Unter dem gewählten Reiter liegt eine Glaslinse aus gebürstetem Metall mit Bordeaux-Licht von unten (`.lg-lens`, ist die `.tabline`, gleitet über `--i`).
  **Bedienung:** Finger auf der Leiste ziehen → Linse folgt dem Finger und wird etwas größer (Lupe), der Reiter darunter leuchtet vor (`.hot`); loslassen öffnet ihn (`tDrag` in play.js);
  normaler Tipp bleibt ein Klick. Langes Drücken auf Stats bricht beim Ziehen ab. Stil-Block am Ende von `screens.css` (`body nav.tabs.lg …`); Statistik-Pille sitzt darüber (bottom 92 px).
- **Reiter-Leiste + Statistik-Pille dunkel (11.12.2026, ersetzt Farbangaben der Notiz davor)**: beide Leisten fast schwarzes Glas mit feiner Silberkante (kein Bordeaux im Rand),
  Linse dunkles gebürstetes Metall (#0f0f11, leise Lichtkante, nur ein Hauch Bordeaux von unten). Bordeaux nur noch für Symbol + Wort des Gewählten (tiefes Bordeaux-Metall `#tabBdx`, Text hsl 347 58 % 52 %).
  Die Statistik-Pille (`.subpop.lg`, `nav.subtabs.lgbar`, Linse = `.sub-line.lg-lens` mit `--i`) hat dieselbe Linse und lässt sich genauso ziehen – Ziehen gilt für jede `.lgbar` (Einträge `.lgt`, deren data-act/data-v werden ausgelöst).
- **Mikrofon: „service-not-allowed“ ist nicht gleich „Diktieren aus“ (12.12.2026)**: Beim automatischen Neustart zählt es wie `not-allowed` (wiederholen, dann `paused`); direkt nach dem Tipp versucht `voice.js` es erst noch in der Gerätesprache (`voiceLangs`: de-DE, dann de/en aus `navigator.languages`). Erst wenn alle scheitern, kommt das Fenster `micDenied` mit zwei Fällen nach `e.message`: `nosiri` (Dienst nicht verfügbar) und `noperm` („permission check“ = Safari ohne Erlaubnis). Wortlaut klein im Fenster und als `client_error` (kind `voice`) im Server-Log.
