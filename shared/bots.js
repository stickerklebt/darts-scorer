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

/* Eigene Dartvader-Charaktere (keine Fremdmarken/Promis), streng sortiert von Ø 30 bis Ø 100 in 3er-Schritten (+ 100).
   Die bisherigen ids bleiben erhalten, damit alte Spiele ihre Gegner behalten. */
export const BOTS = [
  {
    id: 'bot-30', name: 'Knappe Bjarne', initials: 'KB', avg: 30, sigma: 39.42, dsigma: 22.67, color: '#6b7280', ink: '#eef0f3',
    desc: 'Frisch am Oche. Zielt mutig, trifft manchmal sogar das richtige Segment.',
    random: { count: 2, lines: [
      'Hauptsache, er steckt in der Scheibe.', 'War das schon meine beste Aufnahme?', 'Ich übe noch den Stand.', 'Nächster Pfeil wird besser – versprochen.',
    ] },
  },
  {
    id: 'bot-33', name: 'Tante Frieda', initials: 'TF', avg: 33, sigma: 33.48, dsigma: 20.94, color: '#b85d79', ink: '#eef0f3',
    desc: 'Wirft gemütlich beim Kaffee und freut sich über jede 20.',
    random: { count: 2, lines: [
      'Immer mit der Ruhe, wir haben doch Zeit.', 'Ach, knapp daneben ist auch ganz hübsch.', 'Noch einen Schluck, dann geht’s weiter.', 'Siehst du, Übung macht die Meisterin.',
    ] },
  },
  {
    id: 'bot-36', name: 'Kneipen-Kalle', initials: 'KK', avg: 36, sigma: 28.61, dsigma: 19.45, color: '#a16207', ink: '#eef0f3',
    desc: 'Stammgast an Board zwei. Kennt jeden Spruch, selten das Doppel.',
    random: { count: 2, lines: [
      'Auf dem alten Board wär der drin gewesen.', 'Noch eine Runde, dann bin ich warm.', 'Das Licht blendet heute aber auch.', 'Wer die 26 wirft, hat Charakter.',
    ] },
  },
  {
    id: 'dreimac', name: 'Krähe', initials: 'KR', avg: 39, sigma: 25.16, dsigma: 18.25, color: '#8b5cf6', ink: '#eef0f3',
    desc: 'Chaotischer Spaßvogel – trifft selten, redet viel.',
    random: { count: 2, lines: [
      'Krah! Daneben ist auch eine Richtung.', 'Ich ziele immer auf die 20. Meistens.', 'Wer zählt hier eigentlich mit?', 'Das Board hat sich bewegt, ich schwöre.', 'Unterschätz mich mal nicht.', 'Glänzt da was? Das will ich haben.',
    ] },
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
    id: 'michael-jackson', name: 'Madame Noir', initials: 'MN', avg: 45, sigma: 20.64, dsigma: 16.08, color: '#9b2c4a', ink: '#eef0f3',
    desc: 'Elegant, theatralisch, liebt den großen Auftritt am Oche.',
    startLine: 'Bühne frei.',
    random: { count: 2, lines: [
      'Applaus, bitte.', 'Ein Wurf wie ein Walzer.', 'Das Licht steht mir heute.', 'Darling, das war Absicht.', 'Noch eine Runde – für das Publikum.', 'Eleganz ist eine Frage des Handgelenks.',
    ] },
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
  {
    id: 'sensei-wu', name: 'Meister Orin', initials: 'MO', avg: 51, sigma: 17.64, dsigma: 14.47, color: '#eef0f3', ink: '#08080a',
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
    id: 'jensn-huang', name: 'Baron Volt', initials: 'BV', avg: 54, sigma: 16.5, dsigma: 13.97, color: '#2f6fe4', ink: '#eef0f3',
    desc: 'Tüftler mit zu vielen Dart-Sets. Probiert ständig neue Barrels aus.',
    random: { count: 2, lines: [
      'Ich glaube, ich brauche schwerere Barrels.', 'Neue Flights, neues Glück.', 'Ob 24 Gramm besser wären als 22?', 'Heute fühlt sich der Grip genau richtig an.',
      'Ich hab zu Hause noch sieben andere Sets.', 'Messing, Wolfram, Titan – ich hab sie alle.', 'Der Schaft ist eine Spur zu kurz. Oder zu lang?', 'Ich messe meine Würfe in Millimetern.',
    ] },
  },
  {
    id: 'bot-57', name: 'Nachtwächter Voss', initials: 'NV', avg: 57, sigma: 15.48, dsigma: 13.32, color: '#334155', ink: '#eef0f3',
    desc: 'Spielt spät, wirft gleichmäßig und verliert nie die Geduld.',
    random: { count: 2, lines: [
      'Spät am Abend fällt der Arm ruhiger.', 'Solide Arbeit, Stück für Stück.', 'Nichts überstürzen – die Nacht ist lang.', 'Sauber gestellt, jetzt dranbleiben.',
    ] },
  },
  {
    id: 'bot-60', name: 'Silberfuchs', initials: 'SF', avg: 60, sigma: 14.46, dsigma: 12.6, color: '#94a3b8', ink: '#08080a',
    desc: 'Abgezockter Routinier. Wartet still auf deine Fehler am Doppel.',
    random: { count: 2, lines: [
      'Erfahrung schlägt Hektik.', 'Lass mir kein Doppel stehen.', 'Jede 60 bringt mich näher ans Ziel.', 'Ruhige Hand gewinnt das Leg.',
    ] },
  },
  {
    id: 'bot-63', name: 'Lady Karmesin', initials: 'LK', avg: 63, sigma: 13.75, dsigma: 11.95, color: '#b3243f', ink: '#eef0f3',
    desc: 'Scharfer Blick, spitzer Ton – liebt Druck auf dem letzten Dart.',
    random: { count: 2, lines: [
      'Rot steht diesem Board einfach gut.', 'Jetzt wird es langsam interessant.', 'Druck? Dafür spiele ich überhaupt erst.', 'Ein sauberer Zug – deine Antwort?',
    ] },
  },
  {
    id: 'bot-66', name: 'Der Uhrmacher', initials: 'UM', avg: 66, sigma: 12.9, dsigma: 11.29, color: '#b45309', ink: '#eef0f3',
    desc: 'Exakter Rhythmus, kein Dart zu schnell und keiner zu langsam.',
    random: { count: 2, lines: [
      'Takt halten. Der Rest kommt von allein.', 'Ein Zahnrad greift ins nächste.', 'Präzision ist reine Gewohnheit.', 'Auf die Sekunde genau.',
    ] },
  },
  {
    id: 'bot-69', name: 'Kapitän Nord', initials: 'KN', avg: 69, sigma: 12.21, dsigma: 10.91, color: '#0f766e', ink: '#eef0f3',
    desc: 'Hält Kurs auch bei Gegenwind und checkt eiskalt aus der Mitte.',
    random: { count: 2, lines: [
      'Kurs halten, T20 anpeilen.', 'Raues Wasser macht ruhige Hände.', 'Kein Grund zur Panik an Deck.', 'Sauber angelegt.',
    ] },
  },
  {
    id: 'bot-72', name: 'Valkyre', initials: 'VK', avg: 72, sigma: 11.55, dsigma: 10.5, color: '#7c3aed', ink: '#eef0f3',
    desc: 'Offensiv, kompromisslos, greift jedes High Finish direkt an.',
    random: { count: 2, lines: [
      'Kein Sicherheitswurf – voll drauf.', 'Wer zögert, verliert das Leg.', 'Die 20 brennt heute.', 'Zeig, was du gegen Tempo hast.',
    ] },
  },
  {
    id: 'bot-75', name: 'Ritter Stahl', initials: 'RS', avg: 75, sigma: 10.89, dsigma: 10, color: '#475569', ink: '#eef0f3',
    desc: 'Hart im Scoring, diszipliniert beim Stellen – kaum ein Ausrutscher.',
    random: { count: 2, lines: [
      'Keine Gnade im Finish-Bereich.', 'Stahl auf Sisal – so muss das klingen.', 'Erst sauber stellen, dann zumachen.', 'Bleib dran, sonst bin ich weg.',
    ] },
  },
  {
    id: 'bot-78', name: 'Der Alchemist', initials: 'AL', avg: 78, sigma: 10.29, dsigma: 9.52, color: '#15803d', ink: '#eef0f3',
    desc: 'Verwandelt schiefe Restwerte in saubere Lieblingsdoppel.',
    random: { count: 2, lines: [
      'Die richtige Mischung aus Triple und Ruhe.', 'Aus jedem Rest lässt sich Gold machen.', 'Wechsel auf die 19? Gute Idee.', 'Fein abgestimmt.',
    ] },
  },
  {
    id: 'bot-81', name: 'Herzogin Eis', initials: 'HE', avg: 81, sigma: 9.69, dsigma: 9.15, color: '#0284c7', ink: '#eef0f3',
    desc: 'Unterkühlt, gnadenlos konstant und eiskalt auf D16 und D20.',
    random: { count: 2, lines: [
      'Kein Puls über 70.', 'Ein Fehler reicht mir.', 'Sauber, klar, ohne Umwege.', 'Kälte gewinnt Entscheidungslegs.',
    ] },
  },
  {
    id: 'bot-84', name: 'Kardinal Glut', initials: 'KG', avg: 84, sigma: 9.21, dsigma: 8.82, color: '#991b1b', ink: '#eef0f3',
    desc: 'Brennt sich Aufnahme für Aufnahme mit hohen Scores ins Leg.',
    random: { count: 2, lines: [
      'Erst ein Triple, dann das nächste.', 'Jetzt kommt Hitze ins Match.', 'Lass mir keinen Vorsprung.', 'Der Druck steigt.',
    ] },
  },
  {
    id: 'bot-87', name: 'Phantom', initials: 'PH', avg: 87, sigma: 8.68, dsigma: 8.5, color: '#374151', ink: '#eef0f3',
    desc: 'Lautlos im Scoring – plötzlich steht das Finish schon auf Null.',
    random: { count: 2, lines: [
      'Schon im Finish-Bereich.', 'Zu spät bemerkt.', 'Kein Lärm, nur Treffer.', 'Nächstes Leg gehört mir.',
    ] },
  },
  {
    id: 'bot-90', name: 'Der Architekt', initials: 'AR', avg: 90, sigma: 8.17, dsigma: 8.13, color: '#d97706', ink: '#08080a',
    desc: 'Plant jedes Leg zwei Aufnahmen voraus. Kaum ein Dart verschwendet.',
    random: { count: 2, lines: [
      'Alles nach Plan.', 'Perfekter Winkel fürs Doppel.', 'Jeder Dart hat seinen Platz.', 'Saubere Statik bis zur Null.',
    ] },
  },
  {
    id: 'bot-93', name: 'Souverän', initials: 'SV', avg: 93, sigma: 7.72, dsigma: 7.81, color: '#5b21b6', ink: '#eef0f3',
    desc: 'Beherrscht das Board von der ersten Aufnahme bis zum Matchdart.',
    random: { count: 2, lines: [
      'Kontrolle von Anfang bis Ende.', 'Du brauchst jetzt dein bestes Leg.', 'Kein Zittern am Draht.', 'Souverän runtergespielt.',
    ] },
  },
  {
    id: 'bot-96', name: 'Chronos', initials: 'CH', avg: 96, sigma: 7.22, dsigma: 7.44, color: '#cbd5e1', ink: '#08080a',
    desc: 'Unerbittlich wie ein Uhrwerk – lässt dir kaum eine Chance aufs Doppel.',
    random: { count: 2, lines: [
      'Deine Zeit im Leg läuft ab.', 'Wieder drei saubere Pfeile.', 'Keine Sekunde verschenkt.', 'Auf Profi-Niveau gibt es kein Zurück.',
    ] },
  },
  {
    id: 'bot-99', name: 'Der Schatten', initials: 'DS', avg: 99, sigma: 6.78, dsigma: 7.13, color: '#18181b', ink: '#eef0f3',
    desc: 'Nur einen Hauch unter Perfektion. Verzeiht keine schwache Aufnahme.',
    random: { count: 2, lines: [
      'Fast makellos.', 'Bleib fehlerfrei – sonst ist es vorbei.', 'Jede Lücke wird bestraft.', 'Direkt auf die Null.',
    ] },
  },
  {
    id: 'phil-taylor', name: 'Der Obsidian', initials: 'OB', avg: 100, sigma: 6.7, dsigma: 6.86, color: '#eef1f6', ink: '#08080a',
    desc: 'Schwarz, kalt, fehlerlos. Der stärkste Gegner im Roster.',
    random: { count: 2, repeat: true, lines: ['Präzision.', 'Mühelos.', 'Nächster.'], weights: [60, 20, 20] },
  },
];

export const BOT_IDS = new Set(BOTS.map((b) => b.id));
const TBOTS = new Map();
/** Streuung (sigma/dsigma) für beliebigen Turnier-Average aus den kalibrierten BOTS interpolieren */
export function botParamsForAvg(avg) {
  const a = Math.max(25, Math.min(100, Number(avg) || 40));
  if (a <= BOTS[0].avg) {
    const r = BOTS[0].avg / a;
    return { sigma: +(BOTS[0].sigma * r).toFixed(2), dsigma: +(BOTS[0].dsigma * r).toFixed(2) };
  }
  for (let i = 1; i < BOTS.length; i++) {
    if (a <= BOTS[i].avg) {
      const b0 = BOTS[i - 1], b1 = BOTS[i], t = (a - b0.avg) / Math.max(1, b1.avg - b0.avg);
      return { sigma: +(b0.sigma + (b1.sigma - b0.sigma) * t).toFixed(2), dsigma: +(b0.dsigma + (b1.dsigma - b0.dsigma) * t).toFixed(2) };
    }
  }
  const last = BOTS[BOTS.length - 1];
  return { sigma: last.sigma, dsigma: last.dsigma };
}
export function registerTourneyBot(p) {
  const id = `tbot-${p.id}`, { sigma, dsigma } = botParamsForAvg(p.avg);
  const b = { id, name: p.name, initials: p.name.slice(0, 2).toUpperCase(), avg: p.avg, sigma, dsigma, color: '#6b7280', ink: '#eef0f3' };
  TBOTS.set(id, b);
  return b;
}
/* ---------------- Einheitlicher DartBot (20 Level, Werte nach DartCounter) ----------------
   Statt vieler Einzel-Bots gibt es im UI genau einen DartBot mit 20 Stufen (Lv. 1–20):
   - Trefferchance: Lv. 1 = 15–25 % bis Lv. 20 = 72–82 % (+3 % je Level)
   - Geschätzte Marks/Runde: Lv. 1 = 0,0–1,1 bis Lv. 20 = 3,9–5,0
   - 3-Dart-Average: Ø 30 (Lv. 1) bis Ø 100 (Lv. 20), sigma/dsigma aus botParamsForAvg interpoliert. */
export const DARTBOT_LEVELS = Array.from({ length: 20 }, (_, i) => {
  const lv = i + 1;
  const hitMin = 15 + i * 3;
  const hitMax = 25 + i * 3;
  const mprMin = +(i * (3.9 / 19)).toFixed(1);
  const mprMax = +(mprMin + 1.1).toFixed(1);
  const avg = Math.round(30 + i * (70 / 19));
  const { sigma, dsigma } = botParamsForAvg(avg);
  return {
    id: `dartbot-${lv}`,
    lv,
    name: `DartBot Lv. ${lv}`,
    shortName: 'DartBot',
    initials: 'DB',
    avg,
    hitMin,
    hitMax,
    mprMin,
    mprMax,
    sigma,
    dsigma,
    color: '#b3243f',
    ink: '#eef0f3',
    desc: `Level ${lv} · Ø ${avg} · Trefferchance ${hitMin}–${hitMax} %`,
  };
});
export const dartbotLevel = (lv) => DARTBOT_LEVELS[Math.max(1, Math.min(20, Math.round(Number(lv) || 1))) - 1];
export const dartbotId = (lv) => dartbotLevel(lv).id;
const DARTBOT_MAP = new Map(DARTBOT_LEVELS.map((b) => [b.id, b]));
const LEGACY_BOT_MAP = new Map(BOTS.map((b) => [b.id, b]));

export const isBot = (id) => BOT_IDS.has(id) || DARTBOT_MAP.has(id) || TBOTS.has(id) || String(id).startsWith('tbot-');
export const bot = (id) => DARTBOT_MAP.get(id) || LEGACY_BOT_MAP.get(id) || TBOTS.get(id) || null;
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
