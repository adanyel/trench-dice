// Which rolls went against the odds. A roll does well with 7 or more: a hit, or at least Down.

import { odds } from './dice.js';
import { isSingle } from './words.js';

const GOAL = 7;

// How likely this roll was to reach 7, with its own dice and injury modifier.
export const chance = ({ base, mod, injury }) =>
  odds(base, mod).reduce((sum, [total, p]) => (total + (injury ?? 0) >= GOAL ? sum + p : sum), 0);

// 'unlucky': missed with at least 2 chances in 3. 'lucky': made it with at most 1 in 3. Otherwise nothing.
export function judge(roll) {
  if (isSingle(roll)) return '';
  const p = chance(roll);
  if (roll.total < GOAL) return p >= 2 / 3 ? 'unlucky' : '';
  return p <= 1 / 3 ? 'lucky' : '';
}

// How rare a lucky or unlucky roll was: the chance of a total this good, or this bad, as `1 in 259`.
export function rarity(roll) {
  const good = roll.total >= GOAL;
  const p = odds(roll.base, roll.mod).reduce((sum, [t, q]) => {
    const total = t + (roll.injury ?? 0);
    return (good ? total >= roll.total : total <= roll.total) ? sum + q : sum;
  }, 0);
  return `1 in ${Math.round(1 / p).toLocaleString('en')}`;
}

// What that rarity counts, as `8 or more`: the chart gives the odds of one total alone, so the words tell them apart.
export const reach = ({ total }) => `${String(total).replace('-', '−')} or ${total >= GOAL ? 'more' : 'less'}`;

// Both lists start from the least likely roll.
export function luck(rolls) {
  const pick = (kind) => rolls.filter((r) => judge(r) === kind);
  return {
    unlucky: pick('unlucky').sort((a, b) => chance(b) - chance(a)),
    lucky: pick('lucky').sort((a, b) => chance(a) - chance(b)),
  };
}

export const count = ({ unlucky, lucky }) => `${unlucky.length} unlucky, ${lucky.length} lucky`;
