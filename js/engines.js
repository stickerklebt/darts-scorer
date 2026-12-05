/* Spiele, die Dart für Dart laufen (3 Darts je Aufnahme, m.pending): gemeinsame Schnittstelle
   curSide · curThrower · throwDart(m, n, mult) · undo · aim (Bot-Ziel) · score(m, s). */
import * as C from './cricket.js';
import * as F from './football.js';
import * as K from './killer.js';
import * as T from './tictactoe.js';
import * as SC from './scram.js';
import * as SB from './shutbox.js';

export const DART_ENGINES = { cricket: C, mickey: C, tactics: C, cutthroat: C, football: F, killer: K, tictactoe: T, scram: SC, shutbox: SB };
export const dartEngine = (m) => (m ? DART_ENGINES[m.game] || null : null);
/** Spiele nur für genau zwei Seiten */
export const TWO_SIDES = new Set(['football', 'tictactoe', 'scram', 'hare', 'ecricket']);
/** Spiele ab zwei Seiten (kein Solo) */
export const MIN_TWO = new Set(['killer', 'ko', 'beat', 'cutthroat']);
