// What the dice and the Bloodbath button give off: running blood, smoke, sparks, flames, flies, souls and light.
// Drawn on two transparent canvases, one over the dice and one over the button. Nothing here changes a roll.

import { GRID, cutOut, seams, signOf } from './sign.js';
import { picture, smallDots } from './symbols.js';

const rnd = (low, high) => low + Math.random() * (high - low);
const TAU = Math.PI * 2;

// What each kind of dice does while it lies still (`rest`, how often per second and die) and when it lands (`burst`).
const HABITS = {
  bone: { burst: { smoke: 3, colour: '#b9a684' } },
  bones: { burst: { smoke: 3, colour: '#b9a684' } },
  flesh: { colour: '#5a1210', burst: { blood: 5 }, nature: 'blood' },
  blood: { bleeds: true, rest: { smoke: 0.25 }, colour: '#7d1410', burst: { blood: 9 } },
  gore: { bleeds: true, clotted: true, rest: { smoke: 0.2 }, colour: '#5a1210', burst: { blood: 9 } },
  hide: { bleeds: true, clotted: true, rest: { smoke: 0.5 }, colour: '#6a2014', burst: { blood: 7, smoke: 2 } },
  altar: { bleeds: true, clotted: true, rest: { smoke: 0.3 }, colour: '#6b5650', burst: { blood: 5, smoke: 4 } },
  poison: { bleeds: true, liquid: 'poison', rest: { smoke: 0.5, bubble: 0.6 }, colour: '#4f7a1c', burst: { blood: 9, smoke: 2 } },
  fire: { burns: true, rest: { spark: 1.6, smoke: 0.5 }, colour: '#3a2622', burst: { spark: 16, smoke: 4 } },
  brimstone: { bleeds: true, clotted: true, rest: { smoke: 0.8, spark: 0.5 }, colour: '#7a5a50', burst: { spark: 7, blood: 4, smoke: 2 } },
  deadly: { rest: { smoke: 0.9 }, colour: '#93a5a1', burst: { spark: 5, smoke: 3 } },
  iron: { burst: { spark: 6 } },
  brass: { burst: { spark: 6 } },
  obsidian: { rest: { smoke: 0.9 }, colour: '#6d6a92', burst: { smoke: 4 }, nature: 'souls' },
  marble: { colour: '#d8cfc0', burst: { smoke: 4 } },
  plague: { rest: { smoke: 1.3, bubble: 0.7 }, colour: '#93b32f', burst: { smoke: 5 }, nature: 'flies' },
  lapis: { colour: '#5f8df0', burst: { smoke: 2 } },
  ember: { rest: { smoke: 1, spark: 0.9 }, colour: '#8d7a70', burst: { spark: 9, smoke: 3 }, nature: 'flames' },
  trench: { colour: '#6f5f4a', burst: { smoke: 5 } },
  relic: { rest: { smoke: 0.3 }, colour: '#cbb48a', burst: { smoke: 3 }, nature: 'light' },
  sultan: { colour: '#6fb0b8', burst: { smoke: 2 } },
  spikes: { rest: { smoke: 0.4 }, colour: '#6b4a44', burst: { spark: 6 } },
  serpent: { rest: { smoke: 0.7 }, colour: '#5f8f52', burst: { smoke: 4 }, nature: 'poison' },
  thorns: { colour: '#7a1a14', burst: { blood: 4, smoke: 2 } },
  fangs: { colour: '#7a1a18', burst: { blood: 6 }, nature: 'blood' },
  plain: {},
};

// What any dice can be given in place of what they do by themselves.
export const EFFECTS = [
  { id: 'own', name: 'As made' },
  { id: 'none', name: 'None' },
  { id: 'blood', name: 'Blood', coat: 0 },
  { id: 'poison', name: 'Poison', coat: 1 },
  { id: 'molten', name: 'Molten', coat: 2 },
  { id: 'flames', name: 'Flames' },
  { id: 'flies', name: 'Flies' },
  { id: 'souls', name: 'Souls' },
  { id: 'light', name: 'Holy light' },
];
// `casts`: the light it throws on the face, as a colour and how strong from the top, from the foot and along the rim.
const GIVEN = {
  blood: { bleeds: true, liquid: 'worn', burst: { blood: 8 } },
  poison: { bleeds: true, liquid: 'poison', casts: ['150 220 40', 0.2, 0.16, 0.1], rest: { bubble: 0.5, smoke: 0.3 }, colour: '#4f7a1c', burst: { blood: 8 } },
  molten: { bleeds: true, liquid: 'molten', casts: ['255 104 18', 0.62, 0.5, 0.35], seam: '255 120 20', rest: { spark: 0.7, smoke: 0.3 }, colour: '#7a5a48', burst: { blood: 5, spark: 9 } },
  flames: { burns: true, rest: { spark: 1.2, smoke: 0.5 }, colour: '#3a2622', burst: { spark: 9, smoke: 3 } },
  flies: { flies: true, rest: { smoke: 0.25 }, colour: '#6f7436', burst: { smoke: 3 } },
  souls: { casts: ['140 214 224', 0.42, 0, 0.4], seam: '130 220 236', rest: { soul: 0.42, smoke: 0.7 }, colour: '#5f7f88', burst: { smoke: 4 } },
  light: { beams: true, casts: ['255 226 158', 0.5, 0, 0.55], seam: '255 214 120', rest: { mote: 2.2 }, colour: '#d8bd80', burst: { smoke: 3 } },
};

// The effect some dice have, once `As made` is told apart: null when it is only what their kind does.
export const effectFor = (skin, effect = 'own') => (effect === 'own' ? HABITS[skin]?.nature ?? null : effect);
// The colour of the light behind the picture on a six; null when it keeps its own.
const GLOWS = { blood: '#ff2a12', poison: '#8fd81f', molten: '#ff8a1e', flames: '#ff7416', flies: '#a9b23a', souls: '#8fe2f2', light: '#ffdc86' };
export const glowFor = (skin, effect) => GLOWS[effectFor(skin, effect)] ?? null;
// Which liquid to paint on the dice, by its row in the picture: not on those that are already wet with it.
export const coatFor = (skin, effect) => {
  const given = effectFor(skin, effect), habit = HABITS[skin];
  if (habit?.bleeds && (habit.liquid === 'poison' ? 'poison' : 'blood') === given) return null;
  return EFFECTS.find(({ id }) => id === given)?.coat ?? null;
};
function habitOf(skin, effect) {
  const own = HABITS[skin] ?? {}, given = effectFor(skin, effect);
  if (!given) return own;
  if (given === 'none') return { colour: own.colour, burst: { ...own.burst, blood: 0 } };
  return GIVEN[given];
}

const puffs = new Map();
// A soft, uneven cloud, painted once for each colour.
function puff(colour) {
  if (puffs.has(colour)) return puffs.get(colour);
  const picture = Object.assign(document.createElement('canvas'), { width: 96, height: 96 });
  const ctx = picture.getContext('2d');
  for (let i = 0; i < 9; i++) {
    const a = rnd(0, TAU), far = rnd(0, 20), r = rnd(14, 26);
    const x = 48 + Math.cos(a) * far, y = 48 + Math.sin(a) * far;
    const soft = ctx.createRadialGradient(x, y, 0, x, y, r);
    soft.addColorStop(0, `${colour}80`);
    soft.addColorStop(1, `${colour}00`);
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, 96, 96);
  }
  puffs.set(colour, picture);
  return picture;
}

// Fresh blood, and the darker one that runs down the dice modelled in 3D.
// Each has three shades from top to bottom, the one of the wet rim, of the line it leaves on a face, and its shine.
const FRESH = ['#7d0a06', '#a30f09', '#d21d12', '125 10 6', '70 4 2', '255 205 190'];
const CLOTTED = ['#2e0302', '#560604', '#7d0d08', '46 3 2', '70 4 2', '255 205 190'];
const LIQUIDS = {
  worn: ['#4a0504', '#790a07', '#a51710', '74 5 3', '84 5 3', '255 205 190'],
  poison: ['#1c3305', '#3d690b', '#74a81c', '30 54 6', '38 66 8', '232 255 190'],
  molten: ['#a32a05', '#f0760f', '#ffb43c', '168 44 6', '220 84 10', '255 250 220'],
};
let blood = FRESH;

function wet(ctx, top, bottom) {
  const fill = ctx.createLinearGradient(0, top, 0, bottom + 1);
  fill.addColorStop(0, blood[0]);
  fill.addColorStop(0.55, blood[1]);
  fill.addColorStop(1, blood[2]);
  return fill;
}

function shine(ctx, x, y, r) {
  ctx.fillStyle = `rgb(${blood[5]} / 0.6)`;
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y - r * 0.2, r * 0.2, r * 0.38, 0.3, 0, TAU);
  ctx.fill();
}

// Blood hanging from an edge: wide where it leaves it, thin in the middle, round at the end.
function hang(ctx, { x, y, w, long }) {
  const r = w / 2, neck = Math.max(0.8, r * (1 - Math.min(0.62, long / 60))), end = y + long;
  ctx.fillStyle = wet(ctx, y, end + r);
  ctx.beginPath();
  ctx.moveTo(x - w * 1.5, y - 1.5);
  ctx.quadraticCurveTo(x - neck, y, x - neck, y + long * 0.42);
  ctx.quadraticCurveTo(x - neck, end - r, x - r, end);
  ctx.arc(x, end, r, Math.PI, 0, true);
  ctx.quadraticCurveTo(x + neck, end - r, x + neck, y + long * 0.42);
  ctx.quadraticCurveTo(x + neck, y, x + w * 1.5, y - 1.5);
  ctx.fill();
  if (long > w) shine(ctx, x, end, r);
}

function fall(ctx, { x, y, r, speed }, alpha) {
  const tail = r * (1.6 + Math.min(2.2, speed / 260));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = wet(ctx, y - tail, y + r);
  ctx.beginPath();
  ctx.moveTo(x, y - tail);
  ctx.quadraticCurveTo(x + r, y - r * 0.7, x + r, y);
  ctx.arc(x, y, r, 0, Math.PI);
  ctx.quadraticCurveTo(x - r, y - r * 0.7, x, y - tail);
  ctx.fill();
  shine(ctx, x, y, r);
  ctx.globalAlpha = 1;
}

// A face that screams, no more than hollows in the smoke, painted once.
const ghosts = [];
function ghost(n) {
  if (ghosts[n]) return ghosts[n];
  const picture = Object.assign(document.createElement('canvas'), { width: 80, height: 120 });
  const ctx = picture.getContext('2d');
  const blot = (x, y, rx, ry, colour, strong, hard = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const soft = ctx.createRadialGradient(0, 0, hard, 0, 0, 1);
    soft.addColorStop(0, `rgb(${colour} / ${strong})`);
    soft.addColorStop(1, `rgb(${colour} / 0)`);
    ctx.fillStyle = soft;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  const lean = [-3, 3, 0][n];
  for (let i = 0; i < 5; i++) blot(40 + lean * i * 0.7 + rnd(-3, 3), 58 + i * 12, 17 - i * 2.4, 22, '150 196 198', 0.34);
  blot(40, 38, 21, 28, '198 228 224', 0.78, 0.2);
  blot(40, 58, 14, 20, '178 214 212', 0.5);
  ctx.globalCompositeOperation = 'destination-out';
  blot(31.5, 35, 6.5, 8.5, '0 0 0', 1, 0.35);
  blot(48.5, 35.5, 6.5, 8, '0 0 0', 1, 0.35);
  blot(40, 47, 2.8, 4.5, '0 0 0', 0.7);
  blot(40 + lean * 0.4, 62, 6, [13, 10, 15][n], '0 0 0', 1, 0.3);
  ghosts[n] = picture;
  return picture;
}

// Fire, worked out point by point on a small grid and stretched over the die: heat that climbs from its base, creeps up its
// sides and stands over its top, torn by three layers of noise that rise at different speeds.
const FIRE = { across: 80, down: 116, left: -0.32, top: -1.02, width: 1.64, height: 2.378 }; // the grid, and what it covers in sizes of the die
const GRAIN = 256;
let churn = null, glowing = null, reach = null, depth = null, foot = null;
function kindle() {
  // Clouds that join up with themselves at the edges, so that they can scroll for ever.
  churn = new Float32Array(GRAIN * GRAIN);
  let low = 9, high = -9;
  for (const [cells, much] of [[8, 1], [16, 0.55], [32, 0.3], [64, 0.16]]) {
    const at = Float32Array.from({ length: cells * cells }, () => Math.random()), step = GRAIN / cells;
    for (let y = 0; y < GRAIN; y++) for (let x = 0; x < GRAIN; x++) {
      const cx = Math.floor(x / step), cy = Math.floor(y / step), fx = x / step - cx, fy = y / step - cy;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), nx = (cx + 1) % cells, ny = (cy + 1) % cells;
      const a = at[cy * cells + cx], b = at[cy * cells + nx], c = at[ny * cells + cx], d = at[ny * cells + nx];
      churn[y * GRAIN + x] += much * ((a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy);
    }
  }
  for (const v of churn) { low = Math.min(low, v); high = Math.max(high, v); }
  for (let i = 0; i < churn.length; i++) churn[i] = (churn[i] - low) / (high - low);
  // From heat to colour: black-red at the edges, blood, ember; yellow only in the very heart.
  const stops = [[0, 40, 2, 0, 0], [0.12, 78, 6, 1, 0.3], [0.32, 152, 17, 3, 0.72], [0.55, 214, 52, 6, 0.9], [0.8, 247, 112, 18, 0.96], [1, 255, 190, 84, 1]];
  glowing = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const h = i / 255, k = Math.max(1, stops.findIndex(([at]) => at >= h)), [a, b] = [stops[k - 1], stops[k]], f = (h - a[0]) / (b[0] - a[0]);
    for (let c = 0; c < 4; c++) glowing[i * 4 + c] = (a[c + 1] + (b[c + 1] - a[c + 1]) * f) * (c === 3 ? 255 : 1);
  }
  reaches();
  for (let i = 0; i < 4; i++) scorched.push(scorch((rnd(0, 1) + i) * GRAIN / 4 | 0));
}
// How far each point is from what burns: it takes this much away from the heat. The same for every die.
function reaches() {
  const { across, down, left, top, width, height } = FIRE;
  reach = new Float32Array(across * down);
  depth = new Float32Array(across * down);
  foot = new Float32Array(across * down);
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const u = left + ((i + 0.5) / across) * width, v = top + ((j + 0.5) / down) * height;
    const side = Math.abs(u - 0.5) * 2, out = Math.max(0, side - 0.9); // 1 at the edges of the die
    const above = (v < 0.05 ? (0.05 - v) / Math.max(0.5, 1.04 - 0.42 * side * side) : (v - 0.05) * 7) + out * 2.8 + Math.max(0, -0.72 - v) * 4; // over the top
    const face = Math.max(0, 1 - v) / (0.18 + 0.36 * Math.min(1, side) ** 4) + Math.max(0, side - 0.96) * 4; // in front of it, low, so the dots can be read
    const edge = Math.max(0, 1.06 - v) / 1.25 + Math.abs(side - 1.0) * 3.4; // up along the sides
    const below = v > 0.96 ? (v - 0.96) * 4.2 + Math.max(0, side - 0.7) * 0.9 : 0; // and a little under its base
    reach[j * across + i] = Math.min(above, Math.max(0, Math.min(face, edge)) + below);
    // The die hides the flames that rise behind it: only a few lick over its rim, and those at its foot stand in front.
    depth[j * across + i] = inside(u, v);
    foot[j * across + i] = Math.max(0, Math.min(1, (v - 0.74) / 0.24)) ** 2 * 0.8;
  }
}
// How deep a point lies inside a die with rounded corners, in sizes of the die; 0 at its rim and outside.
function inside(u, v) {
  const round = 0.13, x = Math.abs(u - 0.5) - 0.485 + round, y = Math.abs(v - 0.5) - 0.485 + round;
  return Math.max(0, round - Math.hypot(Math.max(0, x), Math.max(0, y)) - Math.min(0, Math.max(x, y)));
}
// What the fire does to the die itself: the rim it has charred, and the light it throws on the face, with the embers still
// eating their way in. Painted once, in a few kinds for the dice to share.
const BURNT = 112, scorched = [];
let next = 0;
function scorch(from) {
  const [char, light] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: BURNT, height: BURNT }));
  const [a, b] = [char, light].map((canvas) => canvas.getContext('2d').createImageData(BURNT, BURNT));
  const at = (x, y) => churn[((y & 255) << 8) | (x & 255)];
  for (let j = 0, k = 0; j < BURNT; j++) for (let i = 0; i < BURNT; i++, k += 4) {
    const u = (i + 0.5) / BURNT, v = (j + 0.5) / BURNT, deep = inside(u, v);
    if (!deep) continue;
    const soft = Math.min(1, deep / 0.008), rough = at(i * 1.7 + from, j * 1.7) * 0.7 + at(i * 4.3, j * 4.3 + from) * 0.3;
    const patch = Math.max(0, Math.min(1, (at(i * 0.55 + from * 3, j * 0.55 + 31) - 0.4) * 4)); // deep here, hardly there
    const most = 0.35 * Math.max(0, rough - 0.2) * (0.12 + patch) * (1 - 0.35 * Math.min(1, v * 1.4)); // deepest at the top
    const eaten = (most - deep) / 0.03, black = Math.max(0, Math.min(1, eaten * 0.34 + 0.42)), soot = 0.3 * Math.exp(-Math.max(0, deep - most) / 0.05) * patch;
    a.data[k] = 14; a.data[k + 1] = 7; a.data[k + 2] = 5; a.data[k + 3] = 255 * soft * Math.max(soot, black * (0.62 + 0.3 * rough));
    const ember = Math.exp(-((eaten + 0.15) ** 2) * 2.6) * Math.max(0, Math.min(1, (at(i * 2.6 + 70, j * 2.6 + from) - 0.42) * 4));
    const warm = 0.58 * Math.exp(-deep / 0.14) * (0.75 + 0.5 * rough) * (1 - black * 0.6);
    b.data[k] = 255; b.data[k + 1] = 84 + 92 * ember; b.data[k + 2] = 14 + 50 * ember; b.data[k + 3] = 255 * soft * Math.min(1, warm + ember * 0.95);
  }
  char.getContext('2d').putImageData(a, 0, 0);
  light.getContext('2d').putImageData(b, 0, 0);
  return { char, light };
}
// The fire behind the picture on a six: it climbs from every upper edge of it, and out of its eyes.
function createSignFire(sign) {
  const canvas = Object.assign(document.createElement('canvas'), { width: GRID, height: GRID });
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(GRID, GRID), p = image.data, from = rnd(0, GRAIN);
  let age = 0, strong = 0;
  return {
    sign,
    canvas,
    burn(dt) {
      if (!sign.ready) return;
      age += dt;
      strong += (1 - strong) * Math.min(1, dt * 1.8);
      const slow = age * 40, mid = age * 70, fast = age * 118;
      const at = (x, y) => churn[((y & 255) << 8) | (x & 255)];
      for (let j = 0, n = 0; j < GRID; j++) for (let i = 0; i < GRID; i++, n++) {
        const k = n * 4;
        p[k + 3] = 0;
        if (sign.hides[n]) continue;
        const bend = (at(i * 1.5 + from, j * 1.1 + slow) - 0.5) * 9 | 0;
        const far = Math.min(sign.far[n] + 0.12, sign.far[j * GRID + Math.max(0, Math.min(GRID - 1, i + bend))]);
        if (far > 1.5) continue;
        const heat = (at((i + bend) * 2.4 + from, j * 1.3 + mid) * 0.7 + at(i * 5 + 90, j * 2.6 + fast) * 0.42) * 1.42 * strong + 0.12 - far * 0.56 - 0.24;
        const c = heat <= 0 ? 0 : heat >= 0.85 ? 1020 : ((heat * 300) | 0) * 4;
        p[k] = glowing[c]; p[k + 1] = glowing[c + 1]; p[k + 2] = glowing[c + 2]; p[k + 3] = glowing[c + 3];
      }
      ctx.putImageData(image, 0, 0);
    },
  };
}

// Rays that turn slowly behind the picture on a six, over the whole face.
let rays = null;
function halo() {
  if (rays) return rays;
  rays = Object.assign(document.createElement('canvas'), { width: 192, height: 192 });
  const ctx = rays.getContext('2d');
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU + rnd(-0.07, 0.07), wide = rnd(0.03, 0.085), long = i % 2 ? rnd(56, 72) : rnd(76, 95);
    const fill = ctx.createRadialGradient(96, 96, 6, 96, 96, long);
    fill.addColorStop(0, 'rgb(255 244 206 / 1)');
    fill.addColorStop(0.55, 'rgb(255 220 130 / 0.72)');
    fill.addColorStop(1, 'rgb(255 200 90 / 0)');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(96, 96);
    ctx.arc(96, 96, long, a - wide, a + wide);
    ctx.fill();
  }
  return rays;
}
const board = { canvas: null };
function drawHalo(on, sign, turn, wide, tall) {
  board.canvas ??= Object.assign(document.createElement('canvas'), { width: 192, height: 192 });
  const ctx = board.canvas.getContext('2d');
  ctx.globalCompositeOperation = 'copy';
  ctx.save();
  ctx.translate(96, 96);
  ctx.rotate(turn);
  ctx.drawImage(halo(), -96, -96);
  ctx.restore();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.drawImage(cutOut(sign), 0, 0, 192, 192);
  on.drawImage(board.canvas, -wide / 2, -tall / 2, wide, tall);
}

// The light an effect throws on the face of the die that gives it off, painted once for each.
const lights = new Map();
function cast(casts) {
  const key = casts.join();
  if (lights.has(key)) return lights.get(key);
  const [colour, top, bottom, edge] = casts, [red, green, blue] = colour.split(' ').map(Number);
  const picture = Object.assign(document.createElement('canvas'), { width: BURNT, height: BURNT });
  const ctx = picture.getContext('2d'), image = ctx.createImageData(BURNT, BURNT), p = image.data;
  for (let j = 0, k = 0; j < BURNT; j++) for (let i = 0; i < BURNT; i++, k += 4) {
    const u = (i + 0.5) / BURNT, v = (j + 0.5) / BURNT, deep = inside(u, v), across = 1 - 0.5 * Math.abs(u - 0.5);
    const strong = top * across * Math.exp(-v / 0.24) + bottom * across * Math.exp(-(1 - v) / 0.1) + edge * Math.exp(-deep / 0.022) * (1 - 0.7 * v);
    p[k] = red; p[k + 1] = green; p[k + 2] = blue; p[k + 3] = 255 * Math.min(1, deep / 0.01) * Math.min(0.9, strong);
  }
  ctx.putImageData(image, 0, 0);
  lights.set(key, picture);
  return picture;
}
function createFire() {
  if (!churn) kindle();
  const { across, down } = FIRE, canvas = Object.assign(document.createElement('canvas'), { width: across, height: down });
  const ctx = canvas.getContext('2d'), picture = ctx.createImageData(across, down), p = picture.data;
  const from = rnd(0, GRAIN), pace = rnd(0.92, 1.08);
  let age = 0, strong = 0;
  const { char, light } = scorched[next++ % scorched.length];
  return {
    canvas,
    // What lies under the flames: the light trembles with them.
    warm(on, wide, tall) {
      on.globalAlpha = strong;
      on.drawImage(char, -wide / 2, -tall / 2, wide, tall);
      on.globalAlpha = strong * (0.78 + 0.13 * Math.sin(age * 7.3) + 0.09 * Math.sin(age * 12.7 + 1));
      on.drawImage(light, -wide / 2, -tall / 2, wide, tall);
      on.globalAlpha = 1;
    },
    burn(dt, more) {
      age += dt * pace;
      strong += (1 - strong) * Math.min(1, dt * 2.6); // it catches little by little
      const slow = age * 44, mid = age * 84, fast = age * 142, breath = 1.2 + more + 0.07 * Math.sin(age * 2.1) + 0.05 * Math.sin(age * 5.3);
      const at = (x, y) => churn[((y & 255) << 8) | (x & 255)];
      for (let j = 0, n = 0; j < down; j++) for (let i = 0; i < across; i++, n++) {
        const k = n * 4;
        if (reach[n] > 1.9 || (depth[n] > 0.17 && !foot[n])) { p[k + 3] = 0; continue; }
        const row = Math.max(0, Math.min(down - 1, j + (((at(i * 3.3 + 40, j * 1.6 + mid) - 0.5) * 17) | 0))); // no edge is ever straight
        const far = reach[row * across + i];
        const bend = (at(i * 1.1 + from, j * 0.7 + slow) - 0.5) * 30 * Math.min(1, 0.25 + far);
        const body = at((i + bend) * 2.1 + from, j * 0.95 + mid), torn = at((i + bend * 1.4) * 4.6 + 90, j * 2.2 + fast);
        const heat = (body * 0.72 + torn * 0.42) * breath * strong + 0.12 - far * 0.78 - 0.3;
        const c = heat <= 0 ? 0 : heat >= 0.85 ? 1020 : ((heat * 300) | 0) * 4;
        const shown = depth[n] ? Math.max(foot[n], 1 - depth[n] / (0.025 + 0.32 * Math.max(0, torn - 0.42)), 0) : 1;
        p[k] = glowing[c]; p[k + 1] = glowing[c + 1]; p[k + 2] = glowing[c + 2]; p[k + 3] = glowing[c + 3] * shown;
      }
      ctx.putImageData(picture, 0, 0);
    },
  };
}

// Light from above: soft at the sides, in uneven streaks, gone at both ends. Painted once.
let ray = null;
function beamOfLight() {
  if (ray) return ray;
  ray = Object.assign(document.createElement('canvas'), { width: 160, height: 200 });
  const ctx = ray.getContext('2d'), streaks = Array.from({ length: 7 }, () => [rnd(0.05, 0.4), rnd(0, TAU), rnd(0.2, 1)]);
  for (let x = 0; x < 160; x++) {
    const u = (x - 80) / 80, side = Math.exp(-((u / 0.46) ** 2)) * Math.max(0, 1 - u * u);
    const wave = streaks.reduce((sum, [fast, from, much]) => sum + much * Math.sin(x * fast + from), 0) / 4;
    const strong = side * Math.max(0.15, 0.62 + 0.42 * wave);
    const fill = ctx.createLinearGradient(0, 0, 0, 200);
    fill.addColorStop(0, 'rgb(255 216 140 / 0)');
    fill.addColorStop(0.5, `rgb(255 216 140 / ${strong * 0.75})`);
    fill.addColorStop(0.66, `rgb(255 224 160 / ${strong})`); // it lands on the top of the die, and barely washes over its face
    fill.addColorStop(0.76, `rgb(255 220 150 / ${strong * 0.36})`);
    fill.addColorStop(1, 'rgb(255 216 140 / 0)');
    ctx.fillStyle = fill;
    ctx.fillRect(x, 0, 1, 200);
  }
  return ray;
}

// The wet rim the drips hang from: a bead of liquid that swells and thins along the edge, with its shadow and a glint.
function rim(ctx, from, to, thick) {
  const [x0, y0] = from, [x1, y1] = to, long = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(12, Math.round(long / 4));
  const seed = Math.round(x0) * 0.37 + long, line = (much, side) => Array.from({ length: steps + 1 }, (_, i) => {
    const at = i / steps, ends = Math.sqrt(Math.min(1, at * 7, (1 - at) * 7)), x = at * long;
    const swell = 0.62 + 0.24 * Math.sin(x * 0.11 + seed) + 0.2 * Math.sin(x * 0.27 + seed * 2.1 + side);
    return [x, side * thick * ends * Math.max(0.12, swell) * much];
  });
  const body = (much) => {
    ctx.beginPath();
    [...line(much, -1), ...line(much * 0.8, 1).reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.fill();
  };
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
  ctx.fillStyle = 'rgb(0 0 0 / 0.28)';
  body(1.5);
  const depth = ctx.createLinearGradient(0, -thick, 0, thick);
  depth.addColorStop(0, blood[0]);
  depth.addColorStop(0.5, blood[1]);
  depth.addColorStop(1, blood[0]);
  ctx.fillStyle = depth;
  body(1);
  ctx.strokeStyle = `rgb(${blood[5]} / 0.32)`;
  ctx.lineWidth = Math.max(0.5, thick * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  line(0.45, -1).forEach(([x, y], i) => (Math.sin(x * 0.19 + seed) > 0.35 && i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

// One place along an edge where blood gathers, stretches, lets a drop go and starts again.
function createDrip(edge, along, scale) {
  const w = rnd(5.5, 9) * scale;
  return { edge, along, w, long: 0, most: rnd(14, 36) * scale, pace: rnd(0.16, 0.42), age: rnd(0, 0.9), rest: 0, shrink: 0 };
}

// Moves a drip on; returns the drop it lets go, if any.
function flow(drip, dt) {
  if (drip.rest > 0) { drip.rest -= dt; return null; }
  if (drip.shrink) {
    drip.long += (drip.most * 0.22 - drip.long) * Math.min(1, dt * 7);
    if (drip.long < drip.most * 0.26) { drip.shrink = 0; drip.age = 0.35; drip.rest = rnd(0.2, 2.4); }
    return null;
  }
  drip.age += dt * drip.pace;
  drip.long = drip.most * Math.min(1, drip.age ** 2.2); // slow to gather, then it runs
  if (drip.age < 1) return null;
  drip.shrink = 1;
  return { r: drip.w * 0.44, speed: 30 };
}

function createLayer(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, x = 0, y = 0, sharp = 0;
  return {
    ctx,
    // Only as large as what is drawn: every point of it costs battery at every frame. `fine` 1 is enough for what is blurred.
    size(width, height, left = 0, top = 0, fine = 2) {
      const scale = Math.min(fine, devicePixelRatio || 1);
      if (w === width && h === height && x === left && y === top && sharp === scale) return;
      [w, h, x, y, sharp] = [width, height, left, top, scale];
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.style.transform = `translate(${x}px, ${y}px)`;
      ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
    },
    clear() { ctx.clearRect(x, y, w, h); },
    get height() { return h; },
  };
}

// `overButton` can be left out, as in the list where the effect is picked.
export function createEffects(overDice, overButton) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dice = createLayer(overDice), button = overButton ? createLayer(overButton) : null;
  let habit = {}, boxes = [], drips = [], runs = [], bits = [], flies = [], beams = [], fires = [], sixes = []; // over the dice
  let spill = [], drops = []; // under the button
  let edgeOfButton = null;
  let covered = false, off = false, frozen = false, glow = 0, frame = 0, last = 0, busy = 0;

  const corner = (box, fx, fy) => { // a point of a die, which lies slightly turned
    const a = (box.tilt * Math.PI) / 180, x = (fx - 0.5) * box.width, y = (fy - 0.5) * box.height;
    return [box.left + box.width / 2 + x * Math.cos(a) - y * Math.sin(a), box.top + box.height / 2 + x * Math.sin(a) + y * Math.cos(a)];
  };

  const foot = (box) => Math.min(0.985, 0.5 + 0.485 * box.full); // where the body of a die ends, and what is wet hangs from

  // The part of the screen the effects can reach, given the dice.
  function frameDice(found, [width, height]) {
    if (!found.length) return;
    const side = Math.max(...found.map((box) => box.width)), wet = habit.bleeds || habit.burst?.blood;
    const left = Math.max(0, Math.floor(Math.min(...found.map((box) => box.left)) - side * 0.5 - 24));
    const top = Math.max(0, Math.floor(Math.min(...found.map((box) => box.top)) - (habit.beams ? side * 2.2 : side * 1.25 + 24)));
    const right = Math.min(width, Math.ceil(Math.max(...found.map((box) => box.left + box.width)) + side * 0.5 + 24));
    const bottom = Math.min(height, Math.ceil(Math.max(...found.map((box) => box.top + box.height)) + (wet ? 150 : side * 0.4 + 30)));
    dice.size(right - left, bottom - top, left, top, habit.burns || habit.beams ? 1 : 2);
  }

  const make = {
    smoke(box, colour, strong) {
      const [x, y] = strong ? corner(box, rnd(0, 1), 1) : corner(box, rnd(0.1, 0.9), rnd(0, 0.12));
      const side = strong ? Math.sign(x - box.left - box.width / 2) * rnd(20, 60) : rnd(-7, 7);
      bits.push({ kind: 'smoke', x, y, vx: side, vy: strong ? rnd(-26, -8) : rnd(-34, -18), life: strong ? rnd(0.6, 1.1) : rnd(1.6, 2.8), age: 0, size: box.width * rnd(0.3, 0.5), grow: box.width * rnd(0.25, 0.5), spin: rnd(-0.7, 0.7), colour, strength: strong ? 0.8 : 0.9 });
    },
    spark(box, colour, strong) {
      const [x, y] = strong ? corner(box, rnd(0, 1), 1) : corner(box, rnd(0.05, 0.95), rnd(0, 0.2));
      const a = strong ? rnd(-2.8, -0.34) : rnd(-2, -1.1), speed = strong ? rnd(120, 300) : rnd(22, 60);
      bits.push({ kind: 'spark', x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, pull: strong ? 520 : -12, life: strong ? rnd(0.3, 0.7) : rnd(0.8, 1.7), age: 0, size: rnd(0.9, 1.9) });
    },
    bubble(box, u = rnd(0.1, 0.9), v = 0.03) {
      const [x, y] = corner(box, u, v);
      bits.push({ kind: 'bubble', x, y, vx: rnd(-4, 4), vy: rnd(-20, -10), life: rnd(0.8, 1.6), age: 0, size: rnd(1.6, 3.6) });
    },
    breath(box, colour, u, v) { // out of the picture on a six
      const [x, y] = corner(box, u, v);
      bits.push({ kind: 'smoke', x, y, vx: rnd(-5, 5), vy: rnd(-26, -14), life: rnd(1.2, 2), age: 0, size: box.width * 0.1, grow: box.width * rnd(0.14, 0.24), spin: rnd(-0.7, 0.7), colour, strength: 0.95 });
    },
    soul(box, u = rnd(0.15, 0.85), v = rnd(0.02, 0.2)) {
      if (bits.filter((b) => b.kind === 'soul').length > 5) return;
      const [x, y] = corner(box, u, v);
      bits.push({ kind: 'soul', x, y, vx: 0, vy: -box.width * rnd(0.16, 0.26), life: rnd(3, 4.4), age: 0, size: box.width * rnd(0.3, 0.46), sway: rnd(0, TAU), face: Math.floor(rnd(0, 3)) });
    },
    mote(box) {
      const [x, y] = corner(box, rnd(-0.1, 1.1), rnd(-0.4, 0.5));
      bits.push({ kind: 'mote', x, y, vx: rnd(-4, 4), vy: rnd(3, 11), life: rnd(1.6, 3.2), age: 0, size: rnd(0.6, 1.5) });
    },
    blood(box) {
      const [x, y] = corner(box, rnd(0, 1), 0.95);
      const a = rnd(-2.9, -0.24), speed = rnd(70, 260);
      bits.push({ kind: 'blood', x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, pull: 760, life: rnd(0.45, 0.8), age: 0, size: rnd(1.2, 3.8) });
    },
  };

  const draw = {
    smoke(ctx, b, t) {
      ctx.globalAlpha = b.strength * Math.min(1, t * 5) * (1 - t);
      const size = b.size + b.grow * t * 2;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spin * b.age);
      ctx.drawImage(puff(b.colour), -size / 2, -size / 2, size, size);
      ctx.restore();
    },
    spark(ctx, b, t) {
      ctx.globalAlpha = 1 - t * t;
      ctx.strokeStyle = t < 0.35 ? '#ffe9b0' : '#ff8a2c';
      ctx.lineWidth = b.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03 + 0.1);
      ctx.stroke();
    },
    soul(ctx, b, t) {
      ctx.globalAlpha = Math.min(1, t * 4) * Math.min(1, (1 - t) * 1.8) * 0.62;
      const wide = b.size * (0.8 + t * 0.35), high = wide * (1.5 + t * 0.7);
      ctx.save();
      ctx.translate(b.x + Math.sin(b.sway + b.age * 1.5) * b.size * 0.22, b.y);
      ctx.rotate(Math.sin(b.sway + b.age * 1.1) * 0.16);
      ctx.drawImage(ghost(b.face), -wide / 2, -high * 0.6, wide, high);
      ctx.restore();
    },
    mote(ctx, b, t) {
      ctx.globalAlpha = Math.sin(t * Math.PI) * (0.55 + 0.4 * Math.sin(b.age * 5 + b.size * 9));
      ctx.fillStyle = '#ffe9b4';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size, 0, TAU);
      ctx.fill();
    },
    bubble(ctx, b, t) {
      ctx.globalAlpha = t < 0.85 ? 0.75 : 0;
      ctx.strokeStyle = '#c4db5c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * Math.min(1, t * 3), 0, TAU);
      ctx.stroke();
    },
    blood(ctx, b, t) { fall(ctx, { x: b.x, y: b.y, r: b.size, speed: 0 }, t < 0.7 ? 1 : (1 - t) / 0.3); },
  };

  // A bead of blood sliding down the face of a die between the pips, with the wet line it leaves behind.
  // Liquid that runs down a face: the trail it leaves is wet, uneven, thicker towards the drop, and dries once this is gone.
  // What a picture on a six does with the effect, under all the rest.
  function drawSix(ctx, { box, sign, fire }, i, dt) {
    if (!sign.ready) return;
    ctx.save();
    ctx.translate(box.left + box.width / 2, box.top + box.height / 2);
    ctx.rotate((box.tilt * Math.PI) / 180);
    if (habit.beams) {
      ctx.globalAlpha = 0.88 + 0.12 * Math.sin(glow * 1.7 + i);
      drawHalo(ctx, sign, glow * 0.1 + i, box.width * 0.97, box.height * 0.97);
    }
    if (habit.seam) {
      const beat = Math.sin(glow * 1.6 + i * 2);
      seams(sign, habit.seam, (x, y) => churn[((y & 255) << 8) | (x & 255)]).forEach((seam, turn) => {
        ctx.globalAlpha = 0.6 + (turn ? -0.36 : 0.36) * beat;
        ctx.drawImage(seam, -box.width / 2, -box.height / 2, box.width, box.height);
      });
    }
    if (fire) {
      fire.burn(dt);
      ctx.globalAlpha = 1;
      ctx.drawImage(fire.canvas, -box.width / 2, -box.height / 2, box.width, box.height);
    }
    ctx.restore();
    const [u, v] = sign.eyes.length && Math.random() < 0.6 ? sign.eyes[Math.floor(rnd(0, sign.eyes.length))] : sign.mouth;
    if (habit.liquid === 'poison') {
      if (Math.random() < 1.7 * dt) make.bubble(box, u + rnd(-0.03, 0.03), v);
      if (Math.random() < 0.7 * dt) make.breath(box, habit.colour, u, v);
    }
    if (habit.rest?.soul && Math.random() < 0.5 * dt) make.soul(box, ...sign.mouth);
  }

  // What is charred never hides the small dots beside a picture, or a six could be taken for a one.
  function clearDots(ctx, box) {
    const pull = (box.full < 1 ? 0.8 : 1) / box.full / 100, r = box.width * 0.075;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (const [x, y] of smallDots(box.six)) {
      const cx = (x - 50) * pull * box.width, cy = (y - 50) * pull * box.height, soft = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
      soft.addColorStop(0, 'rgb(0 0 0 / 0.9)');
      soft.addColorStop(1, 'rgb(0 0 0 / 0)');
      ctx.fillStyle = soft;
      ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    }
    ctx.restore();
  }

  function drawRun(ctx, run) {
    const at = Math.min(foot(run.box) - 0.015, run.at), steps = 14, [x1, y1] = corner(run.box, run.along + run.lean, at);
    const strong = Math.min(1, (1.35 - run.at) / 0.38), trail = (much, off) => {
      const sides = [-1, 1].map((side) => Array.from({ length: steps + 1 }, (_, i) => {
        const f = i / steps, v = run.from + (at - run.from) * f, [x, y] = corner(run.box, run.along + run.lean * f, v);
        const wide = Math.min(1, 0.15 + f * 5) * run.w * (0.17 + 0.2 * f + 0.07 * Math.sin(v * 31 + run.along * 40) + 0.05 * Math.sin(v * 67 + side));
        return [x + side * wide * much + off, y + off];
      }));
      ctx.beginPath();
      [...sides[0], ...sides[1].reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.fill();
    };
    ctx.globalAlpha = strong;
    ctx.fillStyle = 'rgb(0 0 0 / 0.3)';
    trail(1.25, run.w * 0.12);
    const [, y0] = corner(run.box, run.along, run.from), fill = ctx.createLinearGradient(0, y0, 0, y1);
    fill.addColorStop(0, blood[0]);
    fill.addColorStop(1, blood[1]);
    ctx.fillStyle = fill;
    trail(1, 0);
    ctx.strokeStyle = `rgb(${blood[5]} / 0.3)`;
    ctx.lineWidth = Math.max(0.5, run.w * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [a, b] of [[0.3, 0.42], [0.62, 0.86]]) {
      const from = corner(run.box, run.along + run.lean * a, run.from + (at - run.from) * a), to = corner(run.box, run.along + run.lean * b, run.from + (at - run.from) * b);
      ctx.moveTo(from[0] - run.w * 0.1, from[1]);
      ctx.lineTo(to[0] - run.w * 0.1, to[1]);
    }
    ctx.stroke();
    if (run.at < 0.97) fall(ctx, { x: x1, y: y1, r: run.w * 0.5, speed: 0 }, strong);
    ctx.globalAlpha = 1;
  }
  const newFly = (i) => ({ box: boxes[i % boxes.length], u: rnd(0.12, 0.88), v: rnd(0.12, 0.88), turn: rnd(0, TAU), walks: rnd(0.4, 2), stays: 0, air: 0, size: Math.max(2.6, Math.min(6, boxes[0].width * rnd(0.042, 0.056))) });
  function moveFly(fly, dt) {
    if (fly.air > 0) {
      fly.air -= dt;
      const [tx, ty] = corner(fly.box, fly.u, fly.v), near = Math.min(1, dt * (fly.air < 0.5 ? 7 : 1.6));
      fly.vx += rnd(-900, 900) * dt; fly.vy += rnd(-900, 900) * dt;
      fly.vx *= 1 - dt * 2; fly.vy *= 1 - dt * 2;
      fly.x += (tx - fly.x) * near + fly.vx * dt; fly.y += (ty - fly.y) * near + fly.vy * dt;
      fly.turn = Math.atan2(ty - fly.y + fly.vy, tx - fly.x + fly.vx) + Math.PI / 2;
      return;
    }
    if (fly.stays > 0) fly.stays -= dt;
    else {
      fly.walks -= dt;
      fly.turn += rnd(-5, 5) * dt;
      fly.u += (Math.sin(fly.turn) * 15 * dt) / fly.box.width;
      fly.v -= (Math.cos(fly.turn) * 15 * dt) / fly.box.height;
      if (fly.u < 0.08 || fly.u > 0.92 || fly.v < 0.08 || fly.v > 0.92) fly.turn = Math.atan2(0.5 - fly.u, fly.v - 0.5);
      if (fly.walks <= 0) {
        fly.walks = rnd(0.2, 1.2);
        fly.stays = rnd(0.2, 1.8);
        if (Math.random() < 0.22) Object.assign(fly, { box: sixes.length && Math.random() < 0.7 ? sixes[Math.floor(rnd(0, sixes.length))].box : boxes[Math.floor(rnd(0, boxes.length))], u: rnd(0.12, 0.88), v: rnd(0.12, 0.88), air: rnd(1.1, 2.6), vx: rnd(-160, 160), vy: rnd(-220, -60) });
      }
    }
    if (fly.air <= 0) [fly.x, fly.y] = corner(fly.box, fly.u, fly.v);
  }
  function drawFly(ctx, fly) {
    const s = fly.size, up = fly.air > 0;
    ctx.save();
    ctx.translate(fly.x + s * 0.35, fly.y + (up ? s * 3 : s * 0.5));
    ctx.rotate(fly.turn);
    ctx.fillStyle = `rgb(0 0 0 / ${up ? 0.22 : 0.45})`;
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.6, s * 1.1, 0, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(fly.x, fly.y);
    ctx.rotate(fly.turn);
    if (!up) {
      ctx.strokeStyle = '#0a0b09';
      ctx.lineWidth = Math.max(0.5, s * 0.13);
      ctx.beginPath();
      for (const side of [-1, 1]) for (const [y, out] of [[-0.5, -1.0], [-0.1, 0.1], [0.2, 1.1]]) { ctx.moveTo(side * s * 0.3, y * s); ctx.lineTo(side * s * 1.05, out * s); }
      ctx.stroke();
    }
    ctx.fillStyle = '#23281f'; // abdomen, thorax and head, with a dull green shine
    ctx.beginPath(); ctx.ellipse(0, s * 0.55, s * 0.46, s * 0.75, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#10120e';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.35, s * 0.44, s * 0.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a130c';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.95, s * 0.42, s * 0.28, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgb(120 150 96 / 0.75)';
    ctx.beginPath(); ctx.ellipse(-s * 0.12, -s * 0.45, s * 0.13, s * 0.24, 0.3, 0, TAU); ctx.fill();
    const open = up ? rnd(0.7, 1.5) : 0.34;
    ctx.fillStyle = up ? 'rgb(190 196 180 / 0.34)' : 'rgb(196 200 184 / 0.5)';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * s * 0.2, -s * 0.35);
      ctx.rotate(-side * open);
      ctx.beginPath(); ctx.ellipse(0, s * 0.95, s * 0.36, s * 1.05, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Light that falls on a die from high above, as through a broken roof, and comes and goes.
  function drawBeam(ctx, beam, dt) {
    beam.age += dt;
    const { box } = beam, x = box.left + box.width / 2, y = box.top + box.height;
    const tall = Math.min(y, box.height * 3), wide = box.width * 1.5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.42 + 0.14 * Math.sin(beam.age * 0.9) + 0.07 * Math.sin(beam.age * 2.3 + 1);
    ctx.translate(x, y);
    ctx.transform(1, 0, -0.2, 1, 0, 0); // it comes in from the right
    ctx.drawImage(beamOfLight(), -wide / 2, -tall, wide, tall);
    ctx.restore();
  }

  function paintDice(dt) {
    const { ctx } = dice;
    dice.clear();
    blood = LIQUIDS[habit.liquid] ?? (habit.clotted ? CLOTTED : FRESH);
    if (habit.casts) {
      glow += dt;
      boxes.forEach((box, i) => {
        ctx.save();
        ctx.translate(box.left + box.width / 2, box.top + box.height / 2);
        ctx.rotate((box.tilt * Math.PI) / 180);
        ctx.scale(box.full, box.full);
        ctx.globalAlpha = 0.84 + 0.1 * Math.sin(glow * 1.9 + i * 2) + 0.06 * Math.sin(glow * 4.7 + i);
        ctx.drawImage(cast(habit.casts), -box.width / 2, -box.height / 2, box.width, box.height);
        ctx.restore();
      });
    }
    sixes.forEach((six, i) => drawSix(ctx, six, i, dt));
    for (const beam of beams) drawBeam(ctx, beam, dt);
    for (const { box, fire } of fires) {
      fire.burn(dt, box.six ? 0.1 : 0); // taller on a six with a picture
      ctx.save();
      ctx.translate(box.left + box.width / 2, box.top + box.height / 2);
      ctx.rotate((box.tilt * Math.PI) / 180);
      ctx.scale(box.full, box.full);
      fire.warm(ctx, box.width, box.height);
      if (box.six) clearDots(ctx, box);
      ctx.drawImage(fire.canvas, (FIRE.left - 0.5) * box.width, (FIRE.top - 0.5) * box.height, FIRE.width * box.width, FIRE.height * box.height);
      ctx.restore();
    }
    const { rest = {}, colour } = habit;
    for (const box of boxes) for (const [kind, rate] of Object.entries(rest)) if (Math.random() < rate * dt) make[kind](box, colour);

    for (const run of runs) {
      run.wait -= dt;
      if (run.wait > 0) continue;
      if (run.sign && !run.placed) { // out of an eye, or from the lowest edges of the picture
        const [u, v] = run.sign.sources[run.turn++ % run.sign.sources.length] ?? [run.along, 0.05];
        Object.assign(run, { placed: true, along: u, from: v, at: v + 0.03 });
      }
      run.at += dt * run.pace * (0.35 + Math.abs(Math.sin(run.at * 9))); // it sticks, then slips
      if (run.at < 1.35) drawRun(ctx, run);
      else Object.assign(run, newRun(run.box), { placed: false, wait: run.sign ? rnd(0.3, 1.6) : rnd(0.6, 3.5) });
    }
    if (drips.length) for (const box of boxes) rim(ctx, corner(box, 0.09, foot(box)), corner(box, 0.91, foot(box)), box.width * 0.034);
    for (const drip of drips) {
      const [x, y] = corner(drip.edge, drip.along, foot(drip.edge));
      const drop = flow(drip, dt);
      if (drop) bits.push({ kind: 'drop', x, y: y + drip.long, vx: 0, vy: drop.speed, pull: 620, life: rnd(0.5, 0.75), age: 0, size: drop.r });
      hang(ctx, { x, y, w: drip.w, long: drip.long });
    }
    bits = bits.filter((b) => (b.age += dt) < b.life);
    for (const b of bits) {
      b.vy += (b.pull ?? 0) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.kind === 'smoke') b.vx *= 1 - dt * 1.6;
      const t = b.age / b.life;
      if (b.kind === 'drop') fall(ctx, { x: b.x, y: b.y, r: b.size, speed: b.vy }, Math.min(1, (1 - t) * 3));
      else draw[b.kind](ctx, b, t);
    }
    ctx.globalAlpha = 1;
    for (const fly of flies) { moveFly(fly, dt); drawFly(ctx, fly); }
  }

  function paintButton(dt) {
    if (!button) return;
    const { ctx, height } = button;
    button.clear();
    blood = FRESH;
    if (spill.length) rim(ctx, [edgeOfButton.left + 14, edgeOfButton.bottom], [edgeOfButton.left + edgeOfButton.width - 14, edgeOfButton.bottom], 3.5);
    for (const drip of spill) {
      const drop = flow(drip, dt);
      const x = edgeOfButton.left + drip.along * edgeOfButton.width, y = edgeOfButton.bottom;
      if (drop) drops.push({ x, y: y + drip.long, r: drop.r, speed: drop.speed });
      hang(ctx, { x, y, w: drip.w, long: drip.long });
    }
    drops = drops.filter((d) => d.y < height + 20);
    for (const d of drops) {
      d.speed += 620 * dt;
      d.y += d.speed * dt;
      fall(ctx, d, 1);
    }
  }

  const alive = () => boxes.length > 0 && (habit.rest || habit.bleeds || habit.flies || habit.beams || habit.burns || habit.casts) || bits.length > 0 || spill.length > 0 || drops.length > 0;

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < (now < busy ? 14 : habit.bleeds ? 30 : 38)) return; // half the frames or less are enough while the dice lie still
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    paintDice(dt);
    paintButton(dt);
    if (!alive()) stop();
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function wake() {
    if (covered || off || calm.matches) {
      stop();
      bits = [];
      drops = [];
      dice.clear();
      button?.clear();
    } else if (frozen) {
      stop();
    } else if (!frame && alive()) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  calm.addEventListener('change', wake);
  if (button) setTimeout(() => { if (!churn) kindle(); }, 1500); // ahead of time, or the first dice to burn would stumble

  const newRun = (box) => ({ box, along: [0.12, 0.39, 0.61, 0.88][Math.floor(rnd(0, 4))] + rnd(-0.015, 0.015), lean: rnd(-0.015, 0.015), from: 0.05, at: 0.06, pace: rnd(0.14, 0.34), w: Math.max(2.4, box.width * rnd(0.045, 0.075)), wait: rnd(0, 2.5) });

  return {
    // The dice lying on screen that still count. An empty list lets the last effects fade away.
    rest(skin, found, size, effect) {
      habit = habitOf(skin, effect);
      boxes = found.map((box) => ({ full: 1.05, ...box }));
      frameDice(found, size);
      const scale = (box) => Math.max(0.6, Math.min(1.1, box.width / 80));
      drips = habit.bleeds ? boxes.flatMap((box) => [rnd(0.16, 0.34), rnd(0.42, 0.6), rnd(0.68, 0.84)].slice(box.width < 50 ? 1 : 0)
        .map((along) => createDrip(box, along, scale(box)))) : [];
      const were = sixes;
      sixes = boxes.filter((box) => box.six).map((box) => {
        const sign = signOf(box.six, box.wide, picture(box.six, 'pale'));
        const fire = habit.burns && (were.find((six) => six.fire?.sign === sign && !six.gone)?.fire ?? createSignFire(sign));
        const old = were.find((six) => six.fire === fire);
        if (old) old.gone = true; // each goes on in one die only
        return { box, sign, fire };
      });
      if (sixes.length && !churn) kindle();
      runs = habit.bleeds ? boxes.flatMap((box) => {
        const sign = sixes.find((six) => six.box === box)?.sign;
        return sign ? [0, 1].map((turn) => ({ ...newRun(box), sign, turn, wait: rnd(0.2, 1.4) })) : [newRun(box)];
      }) : [];
      flies = habit.flies && boxes.length ? Array.from({ length: Math.min(9, 2 + boxes.length * 2) }, (_, i) => newFly(i)) : [];
      if (sixes.length) flies.forEach((fly, i) => { if (i % 3) fly.box = sixes[i % sixes.length].box; }); // they gather on a six
      const lit = fires.map(({ fire }) => fire); // those already burning go on
      fires = habit.burns ? boxes.map((box, i) => ({ box, fire: lit[i] ?? createFire() })) : [];
      beams = habit.beams ? boxes.map((box) => ({ box, age: rnd(0, 6) })) : [];
      if (!alive()) dice.clear();
      wake();
    },
    // The moment the dice hit the table.
    burst(skin, found, size, effect) {
      habit = habitOf(skin, effect);
      frameDice(found, size);
      const { burst = {}, colour } = habit;
      const share = Math.min(1, 4 / found.length); // many dice give off less each
      for (const box of found) {
        for (const kind of ['smoke', 'spark', 'blood']) {
          for (let i = 0; i < Math.ceil((burst[kind] ?? 0) * share); i++) make[kind](box, burst.colour ?? colour, true);
        }
      }
      busy = performance.now() + 1200;
      wake();
    },
    // `edge` is where the button ends, or null when there is no Bloodbath.
    bleed(edge, size) {
      if (!edge) {
        spill = [];
        if (!drops.length) button.clear();
        edgeOfButton = null;
        return;
      }
      button.size(...size);
      if (!edgeOfButton) {
        const places = [0.13, 0.22, 0.36, 0.47, 0.61, 0.73, 0.86];
        spill = places.map((at) => createDrip(null, at + rnd(-0.03, 0.03), 1.05));
      }
      edgeOfButton = edge;
      wake();
    },
    allow(value) {
      off = !value;
      wake();
    },
    // Stops on the picture of the moment.
    freeze(value) {
      frozen = value;
      wake();
    },
    cover(value) {
      covered = value;
      wake();
    },
  };
}
