/* Partyspiel-Galerie: welche Kacheln auf dem Reiter Play stehen (`prefs.partyTiles`, synchronisiert) und was man hinzufügen kann.
   Spielbar sind die Modi aus games.js (auch die früher ausgeblendeten Highscore, Shanghai, Halbieren, Around the Clock).
   Die Modi in SOON sind nur Kacheln mit Namen und Kurzregel – noch nicht programmiert, auf Play ausgegraut („Bald“). */
import { GAMES } from './games.js';

export const DEFAULT_TILES = ['cricket', 'football'];

/** Bekannte Dart-Partyspiele, die es noch nicht gibt (Kurzregeln in eigenen Worten) */
export const SOON = {
  killer: { title: 'Killer', tile: 'KILL', desc: 'Jeder bekommt eine Zahl. Wer sein eigenes Doppel trifft, wird Killer und nimmt danach mit dem Doppel der anderen deren Leben. Wer übrig bleibt, gewinnt.' },
  tictactoe: { title: 'Tic Tac Toe', tile: '3×3', desc: 'Neun Felder der Scheibe bilden ein 3×3-Raster. Wer ein Feld zuerst trifft, besetzt es – drei in einer Reihe gewinnen.' },
  mickey: { title: 'Mickey Mouse', tile: '20–12', desc: 'Cricket-Verwandter mit 20 bis 12 plus Doppel, Triple und Bull. Drei Treffer schließen ein Feld.' },
  scram: { title: 'Scram', tile: 'S', desc: 'Zwei Rollen: Der Stopper schließt Felder, der Scorer punktet auf allen, die noch offen sind. Danach wird getauscht.' },
};

/** Alle Modi, die man in der Galerie findet: spielbare zuerst, dann die kommenden */
export const PLAYABLE = ['x01', 'cricket', 'football', 'bruch', 'shanghai', 'halveit', 'atc', 'highscore', 'bobs27', 'baseball', 'golf', 'gotcha', 'c121', 'ninelives']; // X01 (101 … 1001) steht in der Galerie ganz oben
export const ALL_PARTY = [...PLAYABLE, ...Object.keys(SOON)];

export const isPlayable = (id) => PLAYABLE.includes(id) && !!GAMES[id];
export const partyInfo = (id) => (GAMES[id] && PLAYABLE.includes(id) ? { ...GAMES[id], playable: true } : SOON[id] ? { ...SOON[id], playable: false } : null);

/** Kacheln auf Play (nur bekannte, ohne Doppelte) */
export function partyTiles(prefs) {
  const list = Array.isArray(prefs?.partyTiles) ? prefs.partyTiles : DEFAULT_TILES;
  return [...new Set(list)].filter((id) => ALL_PARTY.includes(id));
}
export function addTile(prefs, id) {
  if (!ALL_PARTY.includes(id)) return;
  const cur = partyTiles(prefs);
  if (!cur.includes(id)) prefs.partyTiles = [...cur, id];
}
export function removeTile(prefs, id) { prefs.partyTiles = partyTiles(prefs).filter((x) => x !== id); }
