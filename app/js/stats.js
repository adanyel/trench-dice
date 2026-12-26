// How one player's rolls went against their odds, within a single game. Nothing here looks at other games.

import { OUT, chance, isInjury } from './luck.js';
import { isSingle } from './words.js';

const GOAL = 7;
export const isMade = ({ total }) => total >= GOAL;

export function record(all) {
  const rolls = all.filter((r) => !isSingle(r)), chances = rolls.map((r) => chance(r));
  const injuries = rolls.filter(isInjury);

  let drift = 0, from = 0, p = 1;
  const drifts = []; // successes above or below the expected ones, after each roll
  let streak = { from: 0, count: 0, p: 1 }; // the longest run of misses; between equal ones, the least likely
  rolls.forEach((r, i) => {
    drifts.push(drift += (isMade(r) ? 1 : 0) - chances[i]);
    if (isMade(r)) { from = i + 1; p = 1; return; }
    p *= 1 - chances[i];
    const count = i + 1 - from;
    if (count > streak.count || (count === streak.count && p < streak.p)) streak = { from, count, p };
  });

  return {
    rolls, drifts, streak, drift,
    made: rolls.filter(isMade).length,
    expected: chances.reduce((a, b) => a + b, 0),
    injuries: injuries.length,
    out: injuries.filter(({ total }) => total >= OUT).length,
    outExpected: injuries.reduce((sum, r) => sum + chance(r, OUT), 0),
  };
}
