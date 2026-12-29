// What is cut into the faces of the dice: a symbol in place of each dot, and a picture of its own for the six.
// Most dice are photographs of models (assets/dice), with the dots and the six already cut in. Ivory, Demon and Plain
// are drawn in CSS and take the symbols as pictures, each in three inks, in a 100 x 100 box.

export const PIPS = [
  { id: 'dots', name: 'Dots' },
  { id: 'pentagrams', name: 'Pentagrams', half: 14 }, // `half` its size on the face
  { id: 'skulls', name: 'Skulls', half: 15 },
  { id: 'goats', name: 'Goats', half: 15.5 },
  { id: 'crosses', name: 'Crosses', half: 15.5 },
  { id: 'inverts', name: 'Inverted crosses', half: 14 },
  { id: 'grails', name: 'Grails', half: 14.5 },
  { id: 'shields', name: 'Shields', half: 15 },
  { id: 'hearts', name: 'Burning hearts', half: 15 },
  { id: 'crescents', name: 'Crescents', half: 14.5 },
  { id: 'horns', name: 'Horned swords', half: 15 },
  { id: 'flies', name: 'Flies', half: 15 },
  { id: 'serpents', name: 'Serpents', half: 15 },
];
export const SIXES = [
  { id: 'normal', name: 'Normal' },
  { id: 'skull', name: 'Skull' },
  { id: 'goat', name: 'Goat' },
  { id: 'nails', name: 'Nails' },
  { id: 'pentagram', name: 'Pentagram' },
  { id: 'sigil', name: 'Sigil' },
  { id: 'cross', name: 'Cross' },
  { id: 'invert', name: 'Inverted cross' },
  { id: 'keys', name: 'Papal keys' },
  { id: 'grail', name: 'Holy Grail' },
  { id: 'antioch', name: 'Shield' }, // plain names from here on: those of the factions are trademarks
  { id: 'pilgrims', name: 'Burning heart' },
  { id: 'sultan', name: 'Crescent' },
  { id: 'legion', name: 'Horned sword' },
  { id: 'fly', name: 'Fly' },
  { id: 'serpent', name: 'Serpents' },
];

// Which ink stands out on which dice; on the others, dark.
const ON = { flesh: 'pale', iron: 'pale', deadly: 'pale', obsidian: 'pale', ember: 'pale', spikes: 'pale', fangs: 'pale', blood: 'gold', gore: 'gold', hide: 'gold', altar: 'gold', brimstone: 'gold', poison: 'pale', fire: 'pale', lapis: 'gold', trench: 'gold', sultan: 'gold', serpent: 'gold' };
export const inkOn = (skin, light) => (skin === 'plain' ? (light ? 'dark' : 'pale') : ON[skin] ?? 'dark');

const PLACES = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};

// Six small dots beside the picture on a six, or it could be taken for a one. They keep clear of the picture: `[middle row, step]`.
const ROWS = { goat: [68, 18], cross: [54, 18], sultan: [40, 24], pentagram: [58, 24], sigil: [58, 24], fly: [52, 25], serpent: [42, 24] };
export const smallDots = (six) => {
  const [middle, step] = ROWS[six] ?? [50, 25];
  return [9, 91].flatMap((x) => [-1, 0, 1].map((k) => [x, middle + k * step]));
};
// `real`: cut out of the dice themselves, from the face with a one.
const beside = (six, ink, real) => (real
  ? `<div class="besides">${smallDots(six).map(([x, y]) => `<i style="--x:${x - 50};--y:${y - 50}"></i>`).join('')}</div>`
  : `<svg class="besides" viewBox="0 0 100 100">${smallDots(six).map(([x, y]) => (isDye(ink) ? mark('dots', ink, x, y, 5) : `<circle cx="${x}" cy="${y}" r="4.2"/>`)).join('')}</svg>`);

export const picture = (id, ink) => `pieces/carved/${ink}-${id}.webp`;

// In a colour of the player's own, `#rrggbb` or one of these metals in place of an ink, the pale pictures are dyed here, once each.
// A metal goes from its hollows to its glint, through colours of its own.
export const METALS = [
  { id: 'metal-gold', name: 'Gold', tones: ['#2e1602', '#8a5510', '#d99c2c', '#fff0b4'] },
  { id: 'metal-silver', name: 'Silver', tones: ['#14171b', '#5d656e', '#b4bcc4', '#ffffff'] },
  { id: 'metal-bronze', name: 'Bronze', tones: ['#1a0e06', '#573519', '#9a6a36', '#ecc58c'] },
  { id: 'metal-copper', name: 'Copper', tones: ['#260a04', '#7e3116', '#c9663a', '#ffd0b0'] },
  { id: 'metal-iron', name: 'Iron', tones: ['#08090a', '#26292c', '#53585c', '#b9bfc2'] },
];
export const isDye = (ink) => ink[0] === '#' || ink.startsWith('metal-');
const rgb = (colour) => [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
const dyed = new Map(); // from `#rrggbb-id` to the address of the picture
const source = (id, ink) => (isDye(ink) ? dyed.get(`${ink}-${id}`) ?? picture(id, 'pale') : picture(id, ink));

export async function dye(id, ink) {
  const key = `${ink}-${id}`;
  if (dyed.has(key)) return;
  dyed.set(key, undefined);
  const image = new Image();
  image.src = picture(id, 'pale');
  try { await image.decode(); } catch { dyed.delete(key); return; }
  const canvas = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight });
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height), p = data.data;
  const tones = METALS.find((m) => m.id === ink)?.tones.map(rgb), tone = tones ? null : rgb(ink);
  for (let i = 0; i < p.length; i += 4) {
    const light = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255, shine = Math.max(0, light - 0.86) * 300;
    if (tones) {
      const x = Math.max(0, Math.min(2.999, ((light - 0.3) / 0.68) * 3)), k = x | 0;
      for (let c = 0; c < 3; c++) p[i + c] = tones[k][c] + (tones[k + 1][c] - tones[k][c]) * (x - k);
    } else for (let c = 0; c < 3; c++) p[i + c] = tone[c] * light * 1.16 + shine;
  }
  ctx.putImageData(data, 0, 0);
  const blob = await new Promise((done) => canvas.toBlob(done));
  if (!blob || !dyed.has(key)) return; // another colour was picked in the meantime
  const url = URL.createObjectURL(blob);
  dyed.set(key, url);
  for (const drawn of document.querySelectorAll(`image[data-dye="${key}"]`)) drawn.setAttribute('href', url);
}

// Lets go of the colours nobody uses any more.
export function keepDyes(inks) {
  for (const [key, url] of dyed) {
    if (inks.has(key.slice(0, key.lastIndexOf('-')))) continue;
    dyed.delete(key);
    if (url) setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

const mark = (id, ink, x, y, half) => `<image ${isDye(ink) ? `data-dye="${ink}-${id}" ` : ''}href="${source(id, ink)}" x="${x - half}" y="${y - half}" width="${2 * half}" height="${2 * half}"/>`;

// Where a face is in the picture of its dice, 5 x 5: 1 to 6 with dots, the pictures for the six, a blank one.
const BLANK = 6 + SIXES.length - 1;
const model = (cell) => `<div class="model" style="--column:${cell % 5};--row:${Math.floor(cell / 5)}"></div>`;

// The light that leaks out of the picture on a six: two that take turns, and the eyes.
const embers = (picked) => `<div class="embers" style="--six:${picked}"><i></i><i></i><i></i></div>`;

// What runs down a face: `liquid` is the row in its picture, the column the face it goes around.
const coated = (liquid, column) => (liquid === null ? '' : `<div class="coat" style="--liquid:${liquid};--on:${column}"></div>`);

// `modelled`: these dice are photographs. `fill`: how much of the face their pictures for the six take.
export function faceArt(value, { pips = 'dots', six = 'normal', ink = 'dark', modelled = false, coat = null, fill = 0.86 } = {}) {
  const symbol = PIPS.find((p) => p.id === pips) ?? PIPS[0];
  const picked = value === 6 ? SIXES.findIndex((s) => s.id === six) - 1 : -1;
  const wet = coated(coat, picked >= 0 ? 6 : value - 1), painted = isDye(ink);
  if (modelled && !painted && picked >= 0) return model(6 + picked) + wet + embers(picked) + beside(six, ink, true);
  if (modelled && !painted && !symbol.half) return model(value - 1) + wet;
  const under = `${modelled ? model(BLANK) : ''}${wet}`;
  let art;
  if (picked >= 0) return `${under}${embers(picked)}<svg viewBox="0 0 100 100">${mark(six, ink, 50, 50, (52.5 * (modelled ? fill : 0.86)) / 0.86)}</svg>${beside(six, ink, false)}`;
  if (symbol.half) art = PLACES[value].map(([x, y]) => mark(symbol.id, ink, x, y, value === 6 ? symbol.half * 0.8 : symbol.half)).join('');
  else if (painted) art = PLACES[value].map(([x, y]) => mark('dots', ink, x, y, 11)).join('');
  else art = PLACES[value].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.5"/>`).join('');
  return `${under}<svg viewBox="0 0 100 100">${art}</svg>`;
}
