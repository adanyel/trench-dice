// Which rolls went against the odds. A roll does well with 7 or more: a hit, or at least Down.

import { odds } from './dice.js';
import { isSingle } from './words.js';

const GOAL = 7;

// How likely this roll was to reach 7, with its own dice and injury modifier.
export const chance = ({ base, mod, injury }) =>
  odds(base, mod).reduce((sum, [total, p]) => (total + (injury ?? 0) >= GOAL ? sum + p : sum), 0);

const LIKELY = 0.8;

// 'unlucky': missed with at least 80 chances in 100. 'lucky': made it with at most 20. Otherwise nothing.
export function judge(roll) {
  if (isSingle(roll)) return '';
  const p = chance(roll);
  if (roll.total < GOAL) return p >= LIKELY ? 'unlucky' : '';
  return p <= 1 - LIKELY ? 'lucky' : '';
}

// Both lists start from the least likely roll.
export function luck(rolls) {
  const pick = (kind) => rolls.filter((r) => judge(r) === kind);
  return {
    unlucky: pick('unlucky').sort((a, b) => chance(b) - chance(a)),
    lucky: pick('lucky').sort((a, b) => chance(a) - chance(b)),
  };
}

export const count = ({ unlucky, lucky }) => `${unlucky.length} unlucky, ${lucky.length} lucky`;
