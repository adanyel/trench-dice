// What the player picks beyond the theme: the dice, and the colours of the plain theme.

const KEY = 'trench-dice-look';

// `tint` colours the whole scene, by `strength`, so it matches the dice.
export const DICE = [
  { id: 'bone', name: 'Bone' },
  { id: 'blood', name: 'Demon', tint: '#d0301a', strength: 0.4 },
  { id: 'iron', name: 'Gunmetal', tint: '#7f95a8', strength: 0.5 },
  { id: 'brass', name: 'Brass', tint: '#c98a2e', strength: 0.5 },
  { id: 'obsidian', name: 'Obsidian', tint: '#6f7488', strength: 0.72 },
  { id: 'marble', name: 'Marble', tint: '#cfc4b4', strength: 0.6 },
  { id: 'plague', name: 'Plague', tint: '#8fae3a', strength: 0.5 },
  { id: 'lapis', name: 'Lapis', tint: '#2f5fd0', strength: 0.72 },
  { id: 'ember', name: 'Embers', tint: '#ff6a1a', strength: 0.4 },
  { id: 'plain', name: 'Plain', strength: 0.5 }, // tinted with the colour picked for it
];

export const COLOURS = {
  screen: { name: 'Background', swatches: ['#17161a', '#4a0d0d', '#33401f', '#14294d', '#3a1a4a', '#8a5a1e', '#d9cdb4'] },
  button: { name: 'Roll button', swatches: ['#8e1b14', '#b8862e', '#4e6b2f', '#28548f', '#6d3a8c', '#3a3a40', '#e8dcc2'] },
  dice: { name: 'Dice colour', swatches: ['#e8dcc2', '#a3191a', '#c98f2b', '#4e7a35', '#2b5fae', '#7a3f9c', '#1c1b20'] },
};

const look = { skin: 'bone', screen: '#17161a', button: '#8e1b14', dice: '#a3191a' };

const isColour = (value) => /^#[0-9a-f]{6}$/i.test(value);

// Dark letters on light colours and light letters on dark ones.
export function ink(colour) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(colour.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.175 ? '#15100e' : '#f5ecda';
}

// The light the chosen dice cast on the scene, or null when it keeps its own.
export function currentTint() {
  const { tint = look.dice, strength } = DICE.find((d) => d.id === look.skin);
  return strength ? { colour: tint, strength } : null;
}

// Hue in degrees and saturation from 0 to 1.
export function hue(colour) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16) / 255);
  const high = Math.max(r, g, b), spread = high - Math.min(r, g, b);
  if (!spread) return [0, 0];
  const turn = high === r ? ((g - b) / spread + 6) % 6 : high === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return [Math.round(turn * 60), spread / high];
}

function apply() {
  const { style } = document.documentElement;
  const tint = currentTint();
  style.setProperty('--tint', tint?.colour ?? 'transparent');
  style.setProperty('--glow', tint?.colour ?? '#e8551a');
  style.setProperty('--tint-strength', tint?.strength ?? 0);
  // The enamel of the button is red, so turning it by the hue gives the wanted colour.
  const [degrees, saturation] = tint ? hue(tint.colour) : [0, 1];
  style.setProperty('--turn', `${degrees}deg`);
  style.setProperty('--vivid', Math.round((0.1 + saturation * 1.2) * 100) / 100);
  for (const part of Object.keys(COLOURS)) {
    style.setProperty(`--${part}-colour`, look[part]);
    style.setProperty(`--${part}-ink`, ink(look[part]));
  }
}

export function startLook() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
    if (DICE.some((d) => d.id === saved.skin)) look.skin = saved.skin;
    for (const part of Object.keys(COLOURS)) if (isColour(saved[part])) look[part] = saved[part];
  } catch { /* keep the first choices */ }
  apply();
}

export const currentLook = () => ({ ...look });

export function setLook(changes) {
  Object.assign(look, changes);
  apply();
  try { localStorage.setItem(KEY, JSON.stringify(look)); } catch { /* lasts until closing */ }
}

// Dresses a box of dice, or a sample in the list, in the given skin.
export function dress(box, skin) {
  box.classList.toggle('bloody', skin === 'blood');
  if (skin === 'bone' || skin === 'blood') delete box.dataset.skin; // both are drawn in style.css
  else box.dataset.skin = skin;
}
