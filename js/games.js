/* Spielmodi – Titel, Kurzname, Erklärung. retired: nicht mehr wählbar (nur noch für alte Spiele in Historie/Statistik). */
import { HALF_START } from './party.js';

export const MAX_PLAYERS = 6;

export const GAMES = {
  x01: { title: 'X01', tile: '501',
    desc: 'Der Klassiker. Jeder startet mit derselben Punktzahl und spielt sie auf genau null herunter. Über 170 Rest gibst du die Summe ein, darunter jeden Dart einzeln.' },
  highscore: { retired: true, title: 'Highscore', tile: '180',
    desc: 'Jeder wirft eine feste Anzahl Runden. Wer am Ende die meisten Punkte hat, gewinnt.' },
  shanghai: { retired: true, title: 'Shanghai', tile: '1–7',
    desc: 'Runde 1 zählt nur die 1, Runde 2 nur die 2 und so weiter. Eingegeben werden die Punkte auf das Ziel.' },
  halveit: { retired: true, title: 'Halbieren', tile: '½',
    desc: `Start mit ${HALF_START} Punkten. Jede Runde hat ein Ziel (15, 16, Double, 17, 18, Triple, 19, 20, Bull). Wer es nicht trifft, verliert die Hälfte.` },
  cricket: { title: 'Cricket', tile: '15–B',
    desc: 'Gespielt wird auf 20, 19, 18, 17, 16, 15 und Bull. Drei Treffer schließen ein Feld (Double zählt 2, Triple 3, Bull 2). Wer ein Feld zu hat, punktet darauf, solange es beim Gegner noch offen ist. Gewonnen hat, wer alles zu hat und nicht hinten liegt. Jeder Dart wird einzeln eingegeben.' },
  football: { title: 'Fußball', tile: '1:0',
    desc: 'Immer einer gegen einen. Jeder hat ein Tor – ein Doppel –, der Gegner das gegenüberliegende (z. B. D16 gegen D4). Zu Beginn hat keiner den Ball: Wer Single Bull oder Bullseye trifft, erobert ihn – auch dem Gegner ab. Mit Ball schießt du aufs Tor des Gegners: Trifft du sein Doppel, ist es ein Tor und der Ball ist wieder frei. Den Ball behältst du auch nach deiner Aufnahme, bis der Gegner ein Bull trifft. Wer zuerst die eingestellte Zahl an Toren hat, gewinnt.' },
  bruch: { title: 'Challenge', tile: '3×',
    desc: 'Drei zufällige Herausforderungen eines Levels, eine Stunde Zeit. Was du geschafft hast, hakst du selbst ab – nur alle drei zählen als Sieg.' },
  bobs27: { title: "Bob's 27", tile: '27',
    desc: 'Doppel-Training: Start mit 27 Punkten, Runde für Runde D1 bis D20, dann Bull. Jeder Treffer bringt den Doppelwert, eine Runde ohne Treffer kostet ihn. Am Ende gewinnt die höchste Punktzahl.' },
  baseball: { title: 'Baseball', tile: '9',
    desc: 'Neun Innings, im Inning 1 zählt die 1, im Inning 2 die 2 und so weiter. Single = 1 Run, Double = 2, Triple = 3. Eingegeben werden die Runs der Aufnahme. Die meisten Runs gewinnen.' },
  golf: { title: 'Golf', tile: '18',
    desc: 'Neun oder 18 Löcher, Loch n ist die Zahl n. Der letzte Dart zählt: Doppel 1 Schlag, Triple 2, inneres Single 3, äußeres Single 4, daneben 5. Die wenigsten Schläge gewinnen.' },
  gotcha: { title: 'Gotcha', tile: '301',
    desc: 'Alle spielen auf genau 301 hoch. Wer darüber kommt, bleibt stehen. Triffst du mit deinem Stand genau den eines Gegners, fällt er auf null. Wer zuerst genau 301 hat, gewinnt.' },
  c121: { title: '121', tile: '121',
    desc: 'Checkout-Training: Jeder Versuch hat neun Darts, um das Ziel zu checken (Double Out). Geschafft – nächstes Ziel eins höher; nicht geschafft – zurück auf 121. Gewinner: höchstes geschafftes Ziel.' },
  ninelives: { title: 'Nine Lives', tile: '3 ♥',
    desc: 'Die Zahlen 1 bis 20 der Reihe nach, jeder hat drei Leben. Eine Aufnahme ohne Treffer kostet ein Leben. Wer zuerst durch ist oder als Letzter noch lebt, gewinnt.' },
  atc: { retired: true, title: 'Around the Clock', tile: '1→20',
    desc: 'Die Zahlen der Reihe nach treffen. Pro Aufnahme gibst du ein, wie viele Ziele du geschafft hast.' },
};
