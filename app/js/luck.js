// Which rolls went against the odds. A roll does well with 7 or more: a success, or at least Down.
// In an injury Out of Action, 9 or more, is a step above Down and is judged on its own.

import { odds } from './dice.js';
import { isSingle, NORMAL } from './words.js';

const GOAL = 7;
export const OUT = 9;
const LIKELY = 0.8, UNLIKELY = 0.2, EXTRAORDINARY = 0.05;

// How likely this roll was to reach a total, with its own dice and injury modifier.
export const chance = ({ base, mod, injury }, goal = GOAL) =>
  odds(base, mod).reduce((sum, [total, p]) => (total + (injury ?? 0) >= goal ? sum + p : sum), 0);

// The simple mode doesn't say what a roll is for, but more than two dice added together are always an injury.
export const isInjury = ({ kind, base }) => kind === 'injury' || (!kind && base > NORMAL);

// What a roll was up against, or null when it went about as expected.
// Lucky: a result this good, or better, had at most 20 chances in 100; `great` when it had at most 5.
// Unlucky: a better result had at least 80.
export function fate(roll) {
  if (isSingle(roll)) return null;
  const { total } = roll, out = isInjury(roll) && total >= OUT;
  if (total >= GOAL) {
    const goal = out ? OUT : GOAL, p = chance(roll, goal);
    if (p <= UNLIKELY) return { verdict: 'lucky', great: p <= EXTRAORDINARY, goal, p };
  }
  if (out || (total >= GOAL && !isInjury(roll))) return null;
  const goal = total < GOAL ? GOAL : OUT, p = chance(roll, goal);
  return p >= LIKELY ? { verdict: 'unlucky', great: false, goal, p } : null;
}

export const judge = (roll) => fate(roll)?.verdict ?? '';
export const fateName = ({ verdict, great }) => (great ? 'Super lucky' : verdict === 'lucky' ? 'Lucky' : 'Unlucky');

// Both lists start from the least likely roll.
export function luck(rolls) {
  const pick = (verdict) => rolls.filter((r) => judge(r) === verdict);
  return {
    unlucky: pick('unlucky').sort((a, b) => fate(b).p - fate(a).p),
    lucky: pick('lucky').sort((a, b) => fate(a).p - fate(b).p),
  };
}

export const count = ({ unlucky, lucky }) => `${unlucky.length} unlucky, ${lucky.length} lucky`;
