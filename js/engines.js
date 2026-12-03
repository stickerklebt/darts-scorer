/* Spiele, die Dart für Dart laufen (3 Darts je Aufnahme, m.pending): gemeinsame Schnittstelle
   curSide · curThrower · throwDart(m, n, mult) · undo · aim (Bot-Ziel) · score(m, s). */
import * as C from './cricket.js';
import * as F from './football.js';
import * as K from './killer.js';
import * as T from './tictactoe.js';
import * as SC from './scram.js';

export const DART_ENGINES = { cricket: C, mickey: C, football: F, killer: K, tictactoe: T, scram: SC };
export const dartEngine = (m) => (m ? DART_ENGINES[m.game] || null : null);
/** Spiele nur für genau zwei Seiten */
export const TWO_SIDES = new Set(['football', 'tictactoe', 'scram']);
