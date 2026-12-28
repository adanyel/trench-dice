// How numbers and rolls are written on screen.

export const NORMAL = 2, BLOODBATH = 3, DEADLY = 4; // dice added together

export const minus = (n) => String(n).replace('-', '−');
export const flat = (n) => (n > 0 ? `+${n}` : minus(n));
export const signed = (n) => (n === 0 ? '0' : `${flat(n)}D`);
// For the counters: the sign drawn like those on the buttons, over the typed one.
export const withSign = (text) => text.replace(/[+−]/, (sign) => `<i class="cut typed${sign === '+' ? ' more' : ''}">${sign}</i>`);
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Three dice are a Bloodbath, unless they come from a DEADLY weapon alone.
export const isBloodbath = ({ base, deadly }) => base === DEADLY || (base === BLOODBATH && !deadly);

// The dice a roll asks for whatever the player has chosen, or null when it leaves them alone.
export const ownDice = (roll) => (isBloodbath(roll) ? 'blood' : roll.deadly ? 'deadly' : null);

// The rulebook reads a D3 on a D6: half of it, rounded up.
export const half = (value) => Math.ceil(value / 2);

// The rolls of the D6 button. One D6 or several, all added together, as for Exploration; a D66 is two dice, tens and units.
export const MANY = 8; // the six of a long campaign and two from Exploration Skills
export const SINGLES = {
  D6: { base: 1, read: (dice) => dice.reduce((a, b) => a + b, 0) },
  D66: { base: 2, read: ([tens, units]) => tens * 10 + units },
};
export const singleName = ({ die, base }) => (base > 1 && die === 'D6' ? `${base}D6` : die ?? 'D6'); // the oldest rolls have no name; for a while there was a D3 too, still in the logs

// A single D6 is neither a success roll nor an injury: it has no luck and is not the last roll on screen.
export const isSingle = ({ kind }) => kind === 'die';

export function describe(roll) {
  const { base, mod, injury = 0, deadly, dice } = roll;
  const parts = [isBloodbath(roll) ? (base === DEADLY ? 'Deadly Bloodbath' : 'Bloodbath') : deadly ? 'Deadly' : `${dice.length} dice`];
  if (mod) parts.push(signed(mod));
  if (injury) parts.push(`injury\u00a0${flat(injury)}`);
  return parts.join(', ');
}

// The small line under a roll in the log: only what the dice don't show already.
export function remark(roll) {
  if (isSingle(roll) && roll.die === 'D6' && roll.base > 1) return 'again' in roll ? `Die ${roll.again + 1} rolled again` : '';
  if (isSingle(roll)) return { D6: `D3: ${half(roll.total)}`, D3: roll.dice[0] === roll.total ? '' : 'Half, rounded up', D66: 'Tens, then units' }[singleName(roll)];
  if (roll.kind === 'hit') return 'Action';
  if (roll.base !== NORMAL) return describe({ ...roll, mod: 0 });
  return roll.kind === 'injury' ? `Injury${roll.injury ? ` ${flat(roll.injury)}` : ''}` : '';
}
