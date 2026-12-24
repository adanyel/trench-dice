// What is cut into the faces of the dice: a symbol in place of each dot, and a picture of its own for the six.
// The pictures are made by assets/carve.mjs, each in three inks; the faces are drawn in a 100 x 100 box.

export const PIPS = [
  { id: 'dots', name: 'Dots' },
  { id: 'skulls', name: 'Skulls', half: 14.5 }, // `half` its size on the face
  { id: 'pentagrams', name: 'Pentagrams', half: 14 },
  { id: 'bones', name: 'Bones', half: 13.5 },
  { id: 'crosses', name: 'Crosses', half: 14 },
  { id: 'holes', name: 'Holes', half: 14.5 },
  { id: 'coffins', name: 'Coffins', half: 14.5 },
];
export const SIXES = [
  { id: 'normal', name: 'Normal' },
  { id: 'skull', name: 'Skull' },
  { id: 'goat', name: 'Goat' },
  { id: 'nails', name: 'Nails' },
  { id: 'pentagram', name: 'Pentagram' },
  { id: 'sigil', name: 'Sigil' },
];

// Which ink stands out on which dice; on the others, dark.
const ON = { iron: 'pale', deadly: 'pale', obsidian: 'pale', ember: 'pale', blood: 'gold', lapis: 'gold' };
export const inkOn = (skin, light) => (skin === 'plain' ? (light ? 'dark' : 'pale') : ON[skin] ?? 'dark');

const PLACES = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};

export const picture = (id, ink) => `pieces/carved/${ink}-${id}.webp`;
const mark = (id, ink, x, y, half) => `<image href="${picture(id, ink)}" x="${x - half}" y="${y - half}" width="${2 * half}" height="${2 * half}"/>`;

export function faceArt(value, { pips = 'dots', six = 'normal', ink = 'dark' } = {}) {
  const symbol = PIPS.find((p) => p.id === pips) ?? PIPS[0];
  let art;
  if (value === 6 && six !== 'normal' && SIXES.some((s) => s.id === six)) art = mark(six, ink, 50, 50, 46);
  else if (symbol.half) art = PLACES[value].map(([x, y]) => mark(symbol.id, ink, x, y, value === 6 ? 12.8 : symbol.half)).join('');
  else art = PLACES[value].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.5"/>`).join('');
  return `<svg viewBox="0 0 100 100">${art}</svg>`;
}
