/* Partyspiel-Galerie: welche Kacheln auf dem Reiter Play stehen (`prefs.partyTiles`, synchronisiert) und was man hinzufügen kann.
   Spielbar sind die Modi aus games.js (auch die früher ausgeblendeten Highscore, Shanghai, Halbieren, Around the Clock).
   Die Modi in SOON sind nur Kacheln mit Namen und Kurzregel – noch nicht programmiert, auf Play ausgegraut („Bald“). */
import { GAMES } from './games.js';

export const DEFAULT_TILES = ['cricket', 'football'];

/** Bekannte Dart-Partyspiele, die es noch nicht gibt (Kurzregeln in eigenen Worten) */
export const SOON = {}; // alle bekannten Modi sind spielbar

/** Alle Modi, die man in der Galerie findet: spielbare zuerst, dann die kommenden */
export const PLAYABLE = ['x01', 'cricket', 'football', 'bruch', 'shanghai', 'halveit', 'atc', 'highscore', 'bobs27', 'baseball', 'golf', 'gotcha', 'c121', 'ninelives', 'killer', 'tictactoe', 'mickey', 'scram',
  'bermuda', 'hare', 'ecricket', 'fives', 'ko', 'beat', 'dragon', 'century', 'horse', 'shutbox', 'tactics', 'cutthroat']; // X01 (101 … 1001) steht in der Galerie ganz oben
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
