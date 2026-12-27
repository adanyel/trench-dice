// What the player picks beyond the theme: the dice, and the colours of the plain theme.

import { PIPS, SIXES, inkOn, picture } from './symbols.js';

const KEY = 'trench-dice-look';

// `tint` colours the whole scene, by `strength`, so it matches the dice.
// Those of one kind stand together: drawn, demonic, bone, soft and wooden, precious, metal and stone.
export const DICE = [
  { id: 'bone', name: 'Default' }, // flat, in cream; its id is older than its name
  { id: 'plain', name: 'Plain', strength: 0.5 }, // tinted with the colour picked for it
  { id: 'blood', name: 'Demon', tint: '#d0301a', strength: 0.4 },
  { id: 'gore', name: 'Gore', tint: '#b3241a', strength: 0.4 },
  { id: 'hide', name: 'Hide', tint: '#c2381e', strength: 0.4 },
  { id: 'altar', name: 'Altar', tint: '#a8402c', strength: 0.4 },
  { id: 'brimstone', name: 'Brimstone', tint: '#e8501c', strength: 0.4 },
  { id: 'bones', name: 'Bones' },
  { id: 'thorns', name: 'Thorns', tint: '#b8764a', strength: 0.4 },
  { id: 'relic', name: 'Relic', tint: '#d9a45a', strength: 0.4 },
  { id: 'plague', name: 'Plague', tint: '#8fae3a', strength: 0.5 },
  { id: 'flesh', name: 'Flesh', tint: '#a83226', strength: 0.45 },
  { id: 'trench', name: 'Trench', tint: '#8f7f5e', strength: 0.4 },
  { id: 'brass', name: 'Brass', tint: '#c98a2e', strength: 0.5 },
  { id: 'lapis', name: 'Lapis', tint: '#2f5fd0', strength: 0.72 },
  { id: 'sultan', name: 'Mosaic', tint: '#2f9fb0', strength: 0.6 },
  { id: 'serpent', name: 'Serpent', tint: '#4f9a5a', strength: 0.5 },
  { id: 'marble', name: 'Marble', tint: '#cfc4b4', strength: 0.6 },
  { id: 'iron', name: 'Gunmetal', tint: '#7f95a8', strength: 0.5 },
  { id: 'deadly', name: 'Iron', tint: '#9fb0ae', strength: 0.5 },
  { id: 'spikes', name: 'Spikes', tint: '#a34a34', strength: 0.5 },
  { id: 'fangs', name: 'Fangs', tint: '#8a2a2e', strength: 0.5 },
  { id: 'obsidian', name: 'Obsidian', tint: '#6f7488', strength: 0.72 },
  { id: 'ember', name: 'Embers', tint: '#ff6a1a', strength: 0.4 },
];

export const COLOURS = {
  screen: { name: 'Background', swatches: ['#17161a', '#4a0d0d', '#33401f', '#14294d', '#3a1a4a', '#8a5a1e', '#d9cdb4'] },
  button: { name: 'Roll button', swatches: ['#8e1b14', '#b8862e', '#4e6b2f', '#28548f', '#6d3a8c', '#3a3a40', '#e8dcc2'] },
  dice: { name: 'Dice colour', swatches: ['#e8dcc2', '#a3191a', '#c98f2b', '#4e7a35', '#2b5fae', '#7a3f9c', '#1c1b20'] },
};

// `bath` and `weapon` are the dice of a Bloodbath and of a DEADLY weapon, the same for every player.
const FIRST = { skin: 'bone', bath: 'gore', weapon: 'deadly', pips: 'dots', six: 'normal', screen: '#17161a', button: '#8e1b14', dice: '#a3191a' };
const look = { ...FIRST };
// The dice of the second player, who shares everything else. Until they choose, they get dice unlike the first player's.
const FIRST_OTHER = { skin: null, pips: null, six: null, dice: '#2b5fae' };
const other = { ...FIRST_OTHER };
// The third and the fourth always have a light of their own, the colour they have in the log.
const FIRST_MORE = { 3: { ...FIRST_OTHER, skin: 'fangs' }, 4: { ...FIRST_OTHER, skin: 'serpent' } };
const more = { 3: { ...FIRST_MORE[3] }, 4: { ...FIRST_MORE[4] } };
const LIGHTS = { 3: { colour: '#db4b87', strength: 0.62 }, 4: { colour: '#0f7b3f', strength: 0.72 } };
const NOBODY = '#a67c45'; // the button that asks who is next

let holder = 1, sharing = 1; // who has the phone, among how many

const isColour = (value) => /^#[0-9a-f]{6}$/i.test(value);

// Dark letters on light colours and light letters on dark ones.
export function ink(colour) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(colour.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.175 ? '#15100e' : '#f5ecda';
}

// The light that comes from some dice; null when the scene keeps its own.
function lightFrom({ skin, dice }) {
  const { tint = dice, strength } = DICE.find((d) => d.id === skin);
  return strength ? { colour: tint, strength } : null;
}

const isCold = (light) => {
  const [degrees, saturation] = light ? hue(light.colour) : [0, 0];
  return saturation > 0.1 && degrees > 150 && degrees < 290;
};

// Lights of one family look alike on the scene: Bone and Embers are both a warm fire, Gunmetal and Marble both grey.
const family = (light) => {
  const [degrees, saturation] = light ? hue(light.colour) : [0, 1];
  return { grey: saturation < 0.3, tone: isCold(light) ? 'cold' : saturation > 0.2 && degrees > 60 && degrees <= 150 ? 'green' : 'warm' };
};
const alike = (a, b) => (a.grey && b.grey) || a.tone === b.tone;

// What the second player has, given the first player's dice and their own choice, if any.
export function secondDice(first, own) {
  return { ...own, skin: own.skin ?? (isCold(lightFrom(first)) ? 'brass' : 'lapis') };
}

// The second player's light. With dice of a similar colour to the first's it changes anyway, to tell the two apart.
export function secondLight(first, own) {
  const light = lightFrom(own), before = lightFrom(first);
  if (!alike(family(light), family(before))) return light;
  return { colour: isCold(before) ? '#c98a2e' : '#3f7fc0', strength: 0.72 };
}

const filled = (own) => ({ ...own, pips: own.pips ?? look.pips, six: own.six ?? look.six });
const diceOf = (n) => (n === 1 ? { skin: look.skin, dice: look.dice, pips: look.pips, six: look.six } : filled(n === 2 ? secondDice(look, other) : more[n]));
const dice = () => diceOf(holder);

export const currentTint = () => LIGHTS[holder] ?? (holder === 2 ? secondLight(look, dice()) : lightFrom(look));

// The light of whoever doesn't have the phone, for the button that is theirs. Bone keeps the fire of the scene.
const theirs = () => (sharing > 2 ? { colour: NOBODY } : holder === 2 ? lightFrom(look) : secondLight(look, secondDice(look, other)))?.colour ?? '#d9601f';

export function setHolder(n, among) {
  holder = n;
  sharing = among;
  apply();
}

// Hue in degrees and saturation from 0 to 1.
export function hue(colour) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16) / 255);
  const high = Math.max(r, g, b), spread = high - Math.min(r, g, b);
  if (!spread) return [0, 0];
  const turn = high === r ? ((g - b) / spread + 6) % 6 : high === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return [Math.round(turn * 60), spread / high];
}

// `share` from 0, all `a`, to 1, all `b`.
const blend = (a, b, share) => `#${[1, 3, 5].map((i) => {
  const [x, y] = [a, b].map((c) => parseInt(c.slice(i, i + 2), 16));
  return Math.round(x + (y - x) * share).toString(16).padStart(2, '0');
}).join('')}`;

function apply() {
  const { style } = document.documentElement;
  const tint = currentTint();
  style.setProperty('--tint', tint?.colour ?? 'transparent');
  style.setProperty('--glow', tint?.colour ?? 'var(--ember, #e8551a)');
  style.setProperty('--tint-strength', tint?.strength ?? 0);
  style.setProperty('--theirs', theirs());
  // The enamel of the button is red, so turning it by the hue gives the wanted colour.
  const [degrees, saturation] = tint ? hue(tint.colour) : [0, 1];
  style.setProperty('--turn', `${degrees}deg`);
  style.setProperty('--vivid', Math.round((0.1 + saturation * 1.2) * 100) / 100);
  const now = { ...currentLook() };
  if (holder > 1) for (const part of ['screen', 'button']) now[part] = blend(now[part], tint?.colour ?? '#c98a2e', 0.4); // Plain Colours has no scene to tint
  for (const part of Object.keys(COLOURS)) {
    style.setProperty(`--${part}-colour`, now[part]);
    style.setProperty(`--${part}-ink`, ink(now[part]));
  }
}

export function startLook() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
    if (DICE.some((d) => d.id === saved.skin)) look.skin = saved.skin;
    for (const part of ['bath', 'weapon']) if (DICE.some((d) => d.id === saved[part])) look[part] = saved[part];
    for (const part of Object.keys(COLOURS)) if (isColour(saved[part])) look[part] = saved[part];
    const { second, third, fourth } = saved;
    for (const [mine, from] of [[look, saved], [other, second], [more[3], third], [more[4], fourth]]) {
      if (PIPS.some((p) => p.id === from?.pips)) mine.pips = from.pips;
      if (SIXES.some((s) => s.id === from?.six)) mine.six = from.six;
    }
    for (const [mine, from] of [[other, second], [more[3], third], [more[4], fourth]]) {
      if (DICE.some((d) => d.id === from?.skin)) mine.skin = from.skin;
      if (isColour(from?.dice)) mine.dice = from.dice;
    }
  } catch { /* keep the first choices */ }
  apply();
}

// As seen by whoever has the phone.
export const currentLook = () => ({ ...look, ...dice() });

// The dice of a roll that has its own, given what `ownDice` says of it: 'blood' for a Bloodbath, 'deadly' for a DEADLY weapon.
export const skinOf = (own) => (own === 'blood' ? look.bath : own === 'deadly' ? look.weapon : dice().skin);

// The dice go to whoever has the phone; the background and the button are the same for all.
export function setLook({ skin, dice: colour, pips, six, ...shared }) {
  Object.assign(look, shared);
  const own = holder === 1 ? look : holder === 2 ? other : more[holder];
  if (skin) own.skin = skin;
  if (colour) own.dice = colour;
  if (pips) own.pips = pips;
  if (six) own.six = six;
  save();
}

// Dice, symbols and colours as they were at first, for every player.
export function resetLook() {
  Object.assign(look, FIRST);
  Object.assign(other, FIRST_OTHER);
  for (const n of [3, 4]) Object.assign(more[n], FIRST_MORE[n]);
  save();
}

function save() {
  apply();
  try { localStorage.setItem(KEY, JSON.stringify({ ...look, second: other, third: more[3], fourth: more[4] })); } catch { /* lasts until closing */ }
}

// Fetches the pictures of the dice in use ahead of time. Safari leaves a die clear when its picture arrives after it was drawn,
// so `arrived(skin)` is where to draw it again. Each takes megabytes once open: only those in use are held.
const inUse = () => Array.from({ length: Math.max(2, sharing) }, (_, i) => diceOf(i + 1));
const held = new Map();
export function fetchDice(arrived) {
  const mine = [...new Set([...inUse().map(({ skin }) => skin), look.bath, look.weapon])];
  const lights = [...new Set(mine.map((id) => LIGHT[id] ?? 'wide'))];
  const wanted = new Map([...mine.filter(isModelled).map((id) => [`pieces/dice/${id}.webp`, id]), ...lights.map((size) => [`pieces/embers/${size}.webp`, null])]);
  for (const src of held.keys()) if (!wanted.has(src)) held.delete(src);
  for (const [src, id] of wanted) {
    if (held.has(src)) continue;
    const image = new Image();
    image.src = src;
    held.set(src, image); // or the browser may forget it before it is needed
    image.decode().then(() => arrived(id), () => {});
  }
}

// The list of dice has one small picture for all of them (assets/dice/samples.py), with a row for each.
export const sampleRow = (skin) => DICE.filter(({ id }) => isModelled(id)).findIndex(({ id }) => id === skin);

// The light of a six comes in the size of its picture: see dice.css.
const LIGHT = { flesh: 'flesh', iron: 'plate', deadly: 'plate', brass: 'plate', lapis: 'plate', spikes: 'small', thorns: 'small', fangs: 'small' };

// The same for the symbols: those in use, for every player and with the dice of a Bloodbath and of a DEADLY weapon; or
// all of them, for the lists where they are picked, in the ink of the dice being worn.
const kept = [];
const carved = new Set();
export function fetchSymbols(arrived, all = false) {
  const wanted = inUse().flatMap(({ skin, dice, pips, six }) => [skin, look.bath, look.weapon].map((one) => inkOn(one, isLight(dice)))
    .flatMap((ink) => [pips !== 'dots' && picture(pips, ink), six !== 'normal' && picture(six, ink)]));
  if (all) {
    const { skin, dice: colour } = currentLook(), ink = inkOn(skin, isLight(colour));
    wanted.push(...[...PIPS, ...SIXES].filter(({ id }) => id !== 'dots' && id !== 'normal').map(({ id }) => picture(id, ink)));
  }
  for (const src of new Set(wanted.filter(Boolean))) {
    if (carved.has(src)) continue;
    carved.add(src);
    const image = new Image();
    image.src = src;
    kept.push(image);
    image.decode().then(arrived, () => {});
  }
}

// Dice that are photographs of a model; the others are drawn in the style sheets.
const isModelled = (skin) => !['bone', 'blood', 'plain'].includes(skin);

const isLight = (colour) => ink(colour) === '#15100e';

// The ink for the symbols, and whether the dice are photographs, on a box of dice, or on a sample, already dressed.
export const wornBy = (box) => ({
  ink: inkOn(box.classList.contains('bloody') ? 'blood' : box.dataset.skin, isLight(currentLook().dice)),
  modelled: box.classList.contains('modelled'),
});

// Dresses a box of dice, or a sample in the list, in the given skin.
export function dress(box, skin) {
  box.classList.toggle('bloody', skin === 'blood');
  box.classList.toggle('modelled', isModelled(skin));
  if (skin === 'bone' || skin === 'blood') delete box.dataset.skin; // both are drawn in the style sheets
  else box.dataset.skin = skin;
}
