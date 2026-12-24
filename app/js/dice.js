// Dice maths only: nothing here touches the page.

export const MAX_MOD = 8;
export const INJURY = { min: -3, max: 3 }; // the rulebook caps the penalty at -3; its bonuses rarely pass +2

const cryptoBytes = (n) => crypto.getRandomValues(new Uint8Array(n));

// 256 is not a multiple of 6, so bytes from 252 up are thrown away to keep faces even.
export function rollDice(count, bytes = cryptoBytes) {
  const dice = [];
  while (dice.length < count) {
    for (const b of bytes(count)) {
      if (b < 252 && dice.length < count) dice.push((b % 6) + 1);
    }
  }
  return dice;
}

// Positions (not values) of the dice that count, in the order they were rolled.
export function keep(dice, base, mod) {
  const direction = mod < 0 ? 1 : -1;
  return dice
    .map((value, index) => ({ value, index }))
    .sort((a, b) => direction * (a.value - b.value) || a.index - b.index)
    .slice(0, base)
    .map((d) => d.index)
    .sort((a, b) => a - b);
}

// The positions of the dice from the highest to the lowest, those that count first when equal. Only for the eye: the roll stays as it fell.
export const lineUp = ({ dice, kept }) => dice.map((_, i) => i)
  .sort((a, b) => dice[b] - dice[a] || kept.includes(b) - kept.includes(a) || a - b);

// `injury` is the flat injury modifier: it changes the total, never the dice.
export function roll({ base = 2, mod = 0, injury = 0 } = {}, bytes) {
  const dice = rollDice(base + Math.abs(mod), bytes);
  const kept = keep(dice, base, mod);
  return { base, mod, injury, dice, kept, total: kept.reduce((sum, i) => sum + dice[i], injury) };
}

const known = new Map();

// Exact odds of every total as [total, probability], counting each combination of dice once with its weight.
export function odds(base, mod) {
  const key = `${base}/${mod}`;
  if (known.has(key)) return known.get(key);

  const count = base + Math.abs(mod);
  const ways = Array(6 * base + 1).fill(0);
  const visit = (face, left, times, sorted) => {
    if (left === 0) {
      const used = mod < 0 ? sorted.slice(0, base) : sorted.slice(-base);
      ways[used.reduce((a, b) => a + b, 0)] += times;
      return;
    }
    if (face > 6) return;
    let choose = 1;
    for (let n = 0; n <= left; n++) {
      visit(face + 1, left - n, times * choose, [...sorted, ...Array(n).fill(face)]);
      choose = (choose * (left - n)) / (n + 1);
    }
  };
  visit(1, count, 1, []);

  const result = ways.map((n, total) => [total, n / 6 ** count]).slice(base);
  known.set(key, result);
  return result;
}

// Adds whole numbers of combinations, so a plain 2D6 gives exactly 7.
export function average(base, mod) {
  const all = 6 ** (base + Math.abs(mod));
  return odds(base, mod).reduce((sum, [total, p]) => sum + total * Math.round(p * all), 0) / all;
}

// Says 0% and 100% only when they are certain. Sums of fractions drift slightly, so the noise goes first.
export function percent(p) {
  const n = Math.round(p * 1e12) / 1e10;
  if (n > 0 && n < 0.1) return '<0.1%';
  if (n > 99.9 && n < 100) return '>99.9%';
  return `${(n < 10 || n > 99) && n % 1 ? n.toFixed(1) : Math.round(n)}%`;
}
