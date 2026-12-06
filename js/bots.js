/* Bots: feste Gegner, die ab dem ersten Start da sind.
   Hier kannst du Namen, Farben und Sprüche frei ändern.
   - avg:    Ziel-Average (3 Darts) = Ø pro Leg, gemittelt über viele Legs. Nur zur Anzeige –
             die Wurfstärke kommt aus `sigma` und `dsigma`.
   - sigma:  Streuung beim Scoring in Millimetern (2D-Normalverteilung um den Zielpunkt).
   - dsigma: Streuung auf Doppel (Checkout-Quote): Ø 40 → ca. 15 %, Ø 50 → ca. 19,5 %, Ø 100 → ca. 42 % pro Dart.
             Beides per Simulation kalibriert: node tools/calibrate-bots.mjs
             (tests/bots.test.mjs prüft Ø pro Leg = avg ± 1 und die Doppelquote).
   - lines: Sprüche als Sprechblase. Pro Spiel höchstens 3 pro Bot.
            start = Spielbeginn · good = eigener starker Wurf (100+ oder Finish ab 60) ·
            oppBust = Gegner überwirft · oppGood = Gegner wirft 140+ · win/lose = Spielende. */

/* Eigene DartVader-Charaktere (keine Fremdmarken/Promis). Die ids bleiben wie früher, damit alte Spiele ihre Gegner behalten. */
export const BOTS = [
  {
    id: 'sensei-wu', name: 'Meister Orin', initials: 'MO', avg: 46, sigma: 20, dsigma: 15.84, color: '#eef0f3', ink: '#08080a',
    desc: 'Ruhiger Lehrmeister. Wirft, als hätte er alle Zeit der Welt.',
    lines: {
      start: ['Ein Pfeil, der zögert, findet nie sein Ziel.', 'Atme ein. Wirf aus. Mehr ist es nicht.', 'Die Scheibe ist geduldig. Sei es auch.', 'Wer das Bull sucht, muss zuerst sich selbst finden.'],
      good: ['Der Arm war still, der Geist war leer.', 'Treffen ist kein Glück. Treffen ist Übung, die man nicht mehr sieht.', 'Siehst du? Der Draht hat sich verneigt.'],
      oppBust: ['Zu viel Wille, zu wenig Rest.', 'Auch der Fluss läuft manchmal über. Er fließt trotzdem weiter.', 'Zähle, bevor du wirfst. Nicht danach.'],
      oppGood: ['Ein guter Wurf. Der Schüler wächst.', 'Interessant. Sehr interessant.'],
      win: ['Der Sieg gehört dem, der ruhig blieb.', 'Verbeuge dich vor der Scheibe, nicht vor mir.'],
      lose: ['Heute war ich der Schüler. Danke für die Lektion.', 'Auch der Meister verfehlt. Darum bleibt er Meister.'],
    },
  },
  {
    id: 'super-mario', name: 'Der Kupferschmied', initials: 'KS', avg: 42, sigma: 22.72, dsigma: 17.17, color: '#c8743a', ink: '#eef0f3',
    desc: 'Laut, herzlich, schlägt Pfeile wie glühendes Metall.',
    lines: {
      start: ['Das Feuer brennt. Dann schmieden wir mal ein paar Punkte.', 'Hammer, Amboss, Bull – alles dasselbe Handwerk.', 'Frisch geschliffen, die Spitzen. Los geht’s!'],
      good: ['Ha! Das hat gesessen wie ein Nietkopf!', 'Heiß geschmiedet, sauber getroffen!', 'Hört ihr das? So klingt gutes Metall.'],
      oppBust: ['Zu heiß gemacht – das Eisen ist gesprungen.', 'Überworfen! Erst abkühlen, dann zielen.', 'Tja, da war wohl zu viel Kohle im Feuer.'],
      oppGood: ['Donnerwetter! Das war feine Arbeit.', 'Respekt – das hätte ich nicht besser geschmiedet.'],
      win: ['Gewonnen! Das häng ich mir über die Esse.', 'Feierabend in der Schmiede – und ich hab’s geschafft!'],
      lose: ['Verloren. Morgen schleife ich die Spitzen nach.', 'Na gut – auch Kupfer läuft mal an.'],
    },
  },
  {
    id: 'shrek', name: 'Graf Morast', initials: 'GM', avg: 48, sigma: 19.09, dsigma: 15.33, color: '#3f7d5a', ink: '#eef0f3',
    desc: 'Grantiger Einsiedler aus dem Moor. Spielt nur, damit man ihn danach in Ruhe lässt.',
    lines: {
      start: ['Na schön. Werfen wir halt. Dann ist Ruhe.', 'Darts. In meinem Moor. Ernsthaft?', 'Ich spiele mit. Aber nur, damit ihr danach geht.'],
      good: ['Hah! Nicht schlecht für einen alten Moorgrafen.', 'Da staunt ihr, was? Nebelluft macht treffsicher.', 'Siehst du? Ich kann auch zielen, wenn ich will.'],
      oppBust: ['Tja. Zu gierig.', 'Überworfen. Das passiert, wenn man zu viel nachdenkt.', 'Hehe. Im Morast stecken geblieben, was?'],
      oppGood: ['Okay, okay. Das war gut. Jetzt hör auf zu grinsen.', 'Mhm. Glückstreffer. Bestimmt.'],
      win: ['So. Gewonnen. Kann ich jetzt wieder meine Ruhe haben?', 'Gewonnen. Ich geh zurück in mein Moor.'],
      lose: ['Pfff. War eh langweilig.', 'Verloren. Ist mir egal. Wirklich. Lasst mich in Ruhe.'],
    },
  },
  /* ---- Bots mit Zufallssprüchen: Sprüche hängen an zufällig ausgelosten Aufnahmen (aus den ersten 8, nie der ersten).
     random.count = Sprüche pro Spiel, random.weights = gewichtete Ziehung, random.repeat = Wiederholung erlaubt, startLine = immer zum Spielstart. ---- */
  {
    id: 'jensn-huang', name: 'Baron Volt', initials: 'BV', avg: 50, sigma: 18.14, dsigma: 14.87, color: '#2f6fe4', ink: '#eef0f3',
    desc: 'Tüftler mit zu vielen Dart-Sets. Probiert ständig neue Barrels aus.',
    random: { count: 2, lines: [
      'Ich glaube, ich brauche schwerere Barrels.', 'Neue Flights, neues Glück.', 'Ob 24 Gramm besser wären als 22?', 'Heute fühlt sich der Grip genau richtig an.',
      'Ich hab zu Hause noch sieben andere Sets.', 'Messing, Wolfram, Titan – ich hab sie alle.', 'Der Schaft ist eine Spur zu kurz. Oder zu lang?', 'Ich messe meine Würfe in Millimetern.',
    ] },
  },
  {
    id: 'michael-jackson', name: 'Madame Noir', initials: 'MN', avg: 44, sigma: 21.16, dsigma: 16.23, color: '#9b2c4a', ink: '#eef0f3',
    desc: 'Elegant, theatralisch, liebt den großen Auftritt am Oche.',
    startLine: 'Bühne frei.',
    random: { count: 2, lines: [
      'Applaus, bitte.', 'Ein Wurf wie ein Walzer.', 'Das Licht steht mir heute.', 'Darling, das war Absicht.', 'Noch eine Runde – für das Publikum.', 'Eleganz ist eine Frage des Handgelenks.',
    ] },
  },
  {
    id: 'phil-taylor', name: 'Der Obsidian', initials: 'OB', avg: 100, sigma: 6.7, dsigma: 6.86, color: '#eef1f6', ink: '#08080a',
    desc: 'Schwarz, kalt, fehlerlos. Der stärkste Gegner im Roster.',
    random: { count: 2, repeat: true, lines: ['Präzision.', 'Mühelos.', 'Nächster.'], weights: [60, 20, 20] },
  },
  {
    id: 'dreimac', name: 'Krähe', initials: 'KR', avg: 40, sigma: 24.31, dsigma: 17.77, color: '#8b5cf6', ink: '#eef0f3',
    desc: 'Chaotischer Spaßvogel – trifft selten, redet viel.',
    random: { count: 2, lines: [
      'Krah! Daneben ist auch eine Richtung.', 'Ich ziele immer auf die 20. Meistens.', 'Wer zählt hier eigentlich mit?', 'Das Board hat sich bewegt, ich schwöre.', 'Unterschätz mich mal nicht.', 'Glänzt da was? Das will ich haben.',
    ] },
  },
];

export const BOT_IDS = new Set(BOTS.map((b) => b.id));
export const isBot = (id) => BOT_IDS.has(id);
export const bot = (id) => BOTS.find((b) => b.id === id) || null;
export const MAX_LINES = 3;

/* ---------------- Zufallssprüche (nur Bots mit `random`) ---------------- */
/**
 * Zu Spielbeginn auslosen: welche Sprüche (ohne Doppelte, außer repeat; gewichtet, wenn weights)
 * und nach welchen eigenen Aufnahmen (2.–8. Aufnahme, nie die erste). → { turns: [Nr.], lines: [Text] }
 */
export function planLines(b, rnd = Math.random) {
  const r = b.random;
  if (!r) return null;
  const n = Math.min(r.count, 7, r.repeat ? Infinity : r.lines.length);
  const slots = [2, 3, 4, 5, 6, 7, 8];
  const turns = [];
  while (turns.length < n) { const i = Math.floor(rnd() * slots.length); turns.push(slots.splice(i, 1)[0]); }
  turns.sort((x, y) => x - y);
  const pool = r.lines.map((t, i) => ({ t, w: r.weights ? r.weights[i] : 1 }));
  const lines = [];
  for (let k = 0; k < n; k++) {
    const total = pool.reduce((a, p) => a + p.w, 0);
    let x = rnd() * total, idx = 0;
    while (idx < pool.length - 1 && x >= pool[idx].w) { x -= pool[idx].w; idx++; }
    lines.push(pool[idx].t);
    if (!r.repeat) pool.splice(idx, 1);
  }
  return { turns, lines };
}
