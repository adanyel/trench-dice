// The two rolls of the rulebook: what each total means (pages 13 and 22) and the odds of getting there.

import { INJURY, odds, percent } from './dice.js';

// Best result first. `tone` picks the colour of the bar.
const RESULTS = {
  hit: [
    { from: 12, name: 'Critical success', tone: 'best' },
    { from: 7, name: 'Success', tone: 'good' },
    { from: -Infinity, name: 'Failure', tone: 'miss' },
  ],
  injury: [
    { from: 9, name: 'Out of Action', tone: 'best' },
    { from: 7, name: 'Down', tone: 'good' },
    { from: 2, name: 'Minor Hit', tone: 'miss' },
    { from: -Infinity, name: 'No Effect', tone: 'none' },
  ],
};

export const outcome = (kind, total) => RESULTS[kind].find(({ from }) => total >= from);

// Armour lowers the injury modifier, but together they never go below the cap of the rulebook.
export const netInjury = (injury, armour) => Math.max(INJURY.min, injury - armour);

export const atLeast = (chances, total) => chances.reduce((sum, [t, p]) => (t >= total ? sum + p : sum), 0);

// Everything a chart needs to know about a roll. `shift` is the net injury modifier.
export function forecast({ kind, base, mod, shift }) {
  const low = kind === 'hit' ? base : base + INJURY.min, high = 6 * base + Math.max(0, shift);
  const spread = (dice, by) => {
    const known = new Map(odds(base, dice).map(([t, p]) => [t + by, p]));
    return Array.from({ length: high - low + 1 }, (_, i) => [low + i, known.get(low + i) ?? 0]);
  };
  const chances = spread(mod, shift);
  const top = Math.max(...chances.map(([, p]) => p));
  return {
    kind, base, mod, shift, chances,
    ceiling: Math.max(0.2, Math.ceil(top * 10) / 10),
    plain: mod || shift ? spread(0, 0) : null,
  };
}

// How the results share out the whole 100%, worst first, without the impossible ones.
export function shares({ kind, chances }) {
  return RESULTS[kind].map(({ name, tone }) => ({
    name, tone, p: chances.reduce((sum, [t, p]) => (outcome(kind, t).name === name ? sum + p : sum), 0),
  })).filter(({ p }) => p > 1e-12).reverse();
}

// How many points out of 100 the modifiers add to each result or take away, by name; empty without modifiers.
export function gains({ kind, chances, plain }) {
  if (!plain) return {};
  const worth = (list, { from, name }) => (kind === 'hit' ? (name === 'Failure' ? 1 - atLeast(list, 7) : atLeast(list, from))
    : list.reduce((sum, [t, p]) => (outcome(kind, t).name === name ? sum + p : sum), 0));
  return Object.fromEntries(RESULTS[kind].map((result) => [result.name, Math.round((worth(chances, result) - worth(plain, result)) * 100)]));
}

// The names of the likeliest results, as counted under the chart, where a success includes the critical ones.
export function likeliest({ kind, chances }) {
  const parts = shares({ kind, chances });
  if (kind === 'hit') {
    const hits = atLeast(chances, 7);
    return parts.map(({ name }) => name).filter((name) => (name === 'Failure' ? 1 - hits >= hits : hits >= 1 - hits));
  }
  const most = Math.max(...parts.map(({ p }) => p));
  return parts.filter(({ p }) => p > most - 1e-9).map(({ name }) => name);
}

// The lines under the chart: [range, name, probability as text, colour].
export function summary({ kind, chances }) {
  const reach = (total) => atLeast(chances, total);
  const rows = kind === 'hit'
    ? [['7+', 'Success', reach(7), 'good'], ['12+', 'Critical success', reach(12), 'best']]
    : [['9+', 'Out of Action', reach(9), 'best'], ['7–8', 'Down', reach(7) - reach(9), 'good'], ['2–6', 'Minor Hit', reach(2) - reach(7), 'miss']];
  if (kind === 'injury' && 1 - reach(2) > 1e-9) rows.push(['≤1', 'No Effect', 1 - reach(2), 'none']);
  return rows.map(([range, name, p, tone]) => [range, name, percent(p), tone]);
}
