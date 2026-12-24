// What is cut into the faces of the dice: a symbol in place of each dot, and a picture of its own for the six.
// All drawn for this app, in a 100 x 100 box.

export const PIPS = [
  { id: 'dots', name: 'Dots' },
  { id: 'skulls', name: 'Skulls', half: 12 }, // `half` its size on the face
  { id: 'pentagrams', name: 'Pentagrams', half: 13 },
  { id: 'bones', name: 'Bones', half: 13 },
  { id: 'crosses', name: 'Crosses', half: 12.5 },
  { id: 'holes', name: 'Holes', half: 13 },
  { id: 'coffins', name: 'Coffins', half: 12.5 },
];
export const SIXES = [
  { id: 'normal', name: 'Normal' },
  { id: 'skull', name: 'Skull' },
  { id: 'goat', name: 'Goat' },
  { id: 'nails', name: 'Nails' },
  { id: 'pentagram', name: 'Pentagram' },
  { id: 'sigil', name: 'Sigil' },
];

const PLACES = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};

// Only for paths written as pairs of absolute coordinates.
const both = (d) => d + d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${100 - x} ${y}`);
const cut = (d) => `<path fill-rule="evenodd" d="${d}"/>`;
const line = (d, width) => `<path fill="none" stroke="currentColor" stroke-width="${width}" d="${d}"/>`;
const ring = (r, width) => line(`M50 ${50 - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 ${-2 * r}Z`, width);
const star = (r, width) => line(`M${[0, 2, 4, 1, 3].map((k) => {
  const a = ((90 + 72 * k) * Math.PI) / 180; // point down
  return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join('L')}Z`, width);
const around = (count, from, step, d) => Array.from({ length: count }, (_, i) => `<path transform="rotate(${from + i * step} 50 50)" d="${d}"/>`).join('');

const SKULL = cut('M50 5C27 5 13 19 13 40C13 49 15 54 19 58L17 66 30 72 32 84 36 95 43 97 50 94 57 97 64 95 68 84 70 72 83 66 81 58C85 54 87 49 87 40C87 19 73 5 50 5Z'
  + both('M21 46 28 40 45 49C46 57 41 63 33 62C26 61 21 55 21 46Z')
  + 'M50 55 42 71 48 69 50 71 52 69 58 71Z' + both('M39 80 41.4 80 41.4 94 39 94ZM46 80 48.4 80 48.4 93 46 93Z')
  + 'M35 77.6 65 77.6 65 79.2 35 79.2ZM63 6 58 16 64 24 59 33 60 23 54 16 60 5.6Z');
const GOAT = `<path d="${both('M41 31C28 34 14 28 9 14C7 8 9 3 13 1C12 14 24 20 40 17Z')}"/><path d="${both('M36 34 14 41 33 43Z')}"/>`
  + cut(`M40 15 60 15 66 34 63 50 57 70 58 86 50 98 42 86 43 70 37 50 34 34Z${both('M37 37 46 44C46 50 42 52 39 49Z')}M49 54 51 54 52 72 48 72Z${both('M44 80 49 76 48 88Z')}M50 16 48 24 51 30 49 24 53 16Z`);
const INNER = 'translate(11 12) scale(.78)';

const DRAWN = {
  skulls: cut(`M50 4C22 4 7 20 7 43C7 55 12 63 22 68L25 88 37 97 63 97 75 88 78 68C88 63 93 55 93 43C93 20 78 4 50 4Z${both('M17 42 46 50C46 62 37 67 28 64C20 61 16 53 17 42Z')}M50 58 41 75 59 75Z${both('M38 83 43 83 43 97 38 97Z')}`),
  pentagrams: ring(45, 8) + star(41, 8),
  bones: '<path transform="translate(50 50) rotate(-45) scale(1.12) translate(-50 -50)" d="M14 42C3 40 3 24 15 24C24 24 26 34 32 40H68C74 34 76 24 85 24C97 24 97 40 86 42V58C97 60 97 76 85 76C76 76 74 66 68 60H32C26 66 24 76 15 76C3 76 3 60 14 58Z"/>',
  crosses: '<path d="M40 30 36 4H64L60 30 90 26V50L60 46 66 97H34L40 46 10 50V26Z"/>',
  holes: '<path d="M50 20C68 19 80 31 80 49C81 68 69 80 51 80C32 81 20 69 20 51C19 32 32 20 50 20Z"/><path d="M47 26 41 1 53 24ZM72 34 95 17 77 42ZM76 60 99 72 71 69ZM54 75 58 99 45 77ZM28 67 6 86 23 59ZM24 38 3 32 28 32Z"/>',
  coffins: cut('M34 2H66L88 30 70 98H30L12 30ZM45 18V32H32V42H45V76H55V42H68V32H55V18Z'),
  skull: SKULL,
  goat: GOAT,
  nails: `${line('M25 80A37.5 37.5 0 1 1 75 80', 3.5)}<g transform="translate(1 3) scale(.98)">${around(13, -120, 20, 'M48.6 14 47 1.5 50 -3 53 1.5 51.4 14Z')}</g><g transform="translate(18 20) scale(.64)">${SKULL}</g>`,
  pentagram: ring(46, 3) + ring(39, 2.2) + star(38, 5) + around(5, 36, 72, 'M50 -4 54 6 50 13 46 6Z'),
  // The star stops short of the goat, or the two would run together.
  sigil: `<mask id="around-goat" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="120"><path fill="#fff" d="M-10-10H110V110H-10Z"/><g fill="#000" stroke="#000" stroke-width="7" transform="${INNER}">${GOAT}</g></mask><g mask="url(#around-goat)">${ring(47, 3.4)}${star(45, 3.6)}</g><g transform="${INNER}">${GOAT}</g>`,
};

// Goes once into the page; the faces only point at it.
export const symbolSheet = () => `<svg class="sheet" aria-hidden="true">${
  Object.entries(DRAWN).map(([id, art]) => `<symbol id="mark-${id}" viewBox="0 0 100 100" overflow="visible">${art}</symbol>`).join('')}</svg>`;

const mark = (id, x, y, half) => `<use href="#mark-${id}" x="${x - half}" y="${y - half}" width="${2 * half}" height="${2 * half}"/>`;

export function faceArt(value, { pips = 'dots', six = 'normal' } = {}) {
  const symbol = PIPS.find((p) => p.id === pips) ?? PIPS[0];
  let art;
  if (value === 6 && six !== 'normal' && SIXES.some((s) => s.id === six)) art = mark(six, 50, 50, 44);
  else if (symbol.half) art = PLACES[value].map(([x, y]) => mark(symbol.id, x, y, value === 6 ? Math.min(symbol.half, 11.4) : symbol.half)).join('');
  else return `<svg viewBox="0 0 100 100">${PLACES[value].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.5"/>`).join('')}</svg>`;
  return `<svg viewBox="0 0 100 100"><g class="groove" transform="translate(0 1.3)">${art}</g>${art}</svg>`; // the edge of the cut catches the light
}
