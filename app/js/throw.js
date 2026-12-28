// Drawing and throwing the dice on screen.

import { currentLook, wornBy } from './looks.js';
import { place } from './place.js';
import { faceArt } from './symbols.js';

// How far to turn a cube so that a given value faces the player: [around X, around Y].
const TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const FALL_MS = 760;
const STAGGER_MS = 28;
const FLICKER_MS = 420;

const strike = (i) => `<span class="strike" style="--cut:${i % 3}"></span>`; // shown only on a die that doesn't count

export const face = (value, look) => `<div class="face front">${faceArt(value, look)}</div>`;
const cube = (value, look) => `<div class="cube" style="transform:rotateX(${TURN[value][0]}deg) rotateY(${TURN[value][1]}deg)">${
  [1, 2, 3, 4, 5, 6].map((v) => `<div class="face f${v}">${faceArt(v, look)}</div>`).join('')}</div>`;

// How a die is turned, on its way or at rest, to end with `value` towards the player.
const turned = (value, x = 0, y = 0) => `rotateX(${TURN[value][0] + x}deg) rotateY(${TURN[value][1] + y}deg)`;

const size = (count) => (count <= 3 ? 'large' : count <= 5 ? 'medium' : count <= 10 ? 'small' : 'tiny');

export function drawDice(box, values, solid) {
  box.dataset.size = size(values.length);
  const look = { ...currentLook(), ...wornBy(box) };
  box.dataset.six = look.six === 'normal' ? '' : look.six ?? ''; // the picture that stands for it, for the effects
  box.innerHTML = values.map((v, i) => `<div class="die" data-value="${v}">${solid ? cube(v, look) : face(v, look)}${strike(i)}</div>`).join('');
}

const CLOSER = 1.28, AWAY = 0.7; // how much larger the dice that count come to be, and how much smaller the others

// The dice that count come forward and the others make room for them, row by row, in the width they already had.
// `on` is false for dice that have not been thrown. It sets only `scale` and `translate`: how they lie is in `transform`.
export function closeUp(box, on) {
  const rows = new Map();
  for (const die of box.children) rows.set(die.offsetTop, [...(rows.get(die.offsetTop) ?? []), die]);
  const style = getComputedStyle(box), gap = parseFloat(style.columnGap) || 0, between = parseFloat(style.rowGap) || 0;
  const closer = parseFloat(style.getPropertyValue('--closer')) || CLOSER;
  for (const row of rows.values()) {
    const side = row[0].offsetWidth, away = row.filter((die) => die.classList.contains('out')).length;
    const room = (box.offsetWidth - gap * (row.length - 1)) / side;
    const most = Math.min(away ? closer : 1.08, rows.size > 1 ? 1 + between * 0.4 / side : closer);
    const large = Math.max(1, Math.min(most, (room - AWAY * away) / (row.length - away)));
    const sizes = row.map((die) => side * (!on ? 1 : die.classList.contains('out') ? AWAY : large));
    let left = row[0].offsetLeft + (side * row.length + gap * (row.length - 1) - sizes.reduce((a, b) => a + b, gap * (row.length - 1))) / 2;
    row.forEach((die, i) => {
      die.style.scale = on ? sizes[i] / side : '';
      die.style.translate = on ? `${(left + sizes[i] / 2 - die.offsetLeft - side / 2).toFixed(1)}px` : '';
      left += sizes[i] + gap;
    });
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const LIFT = 16; // px the dice float while Roll is held down

// How much smaller the dice are in the air: a cube that turns takes far more room than one lying flat, and would run into the next.
const TURNING = 1.62; // times its side, seen from the front
function smaller(box) {
  const { columnGap, rowGap } = getComputedStyle(box), side = box.firstElementChild.offsetWidth;
  const gap = Math.min(parseFloat(columnGap) || 0, parseFloat(rowGap) || 0);
  return Math.min(1, (side + gap) / (side * TURNING));
}

// The dice whirl where they are, on no value in particular, until the function it returns is called.
export function whirl(box, count, solid) {
  const any = () => Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6));
  drawDice(box, any(), solid);
  if (!solid) {
    const timer = setInterval(() => drawDice(box, any(), false), 70);
    return () => clearInterval(timer);
  }
  const small = smaller(box);
  [...box.children].forEach((die, i) => {
    const way = i % 2 ? -1 : 1, x = Math.random() * 360, y = Math.random() * 360;
    die.animate([{ transform: 'none' }, { transform: `translateY(${-LIFT}px) scale(${small})` }], { duration: 120, easing: 'ease-out', fill: 'forwards' });
    die.firstChild.animate(
      [{ transform: `rotateX(${x}deg) rotateY(${y}deg)` }, { transform: `rotateX(${x + way * 720}deg) rotateY(${y + 360}deg)` }],
      { duration: 560 + Math.random() * 160, iterations: Infinity },
    );
  });
  return () => {}; // the next drawing takes these dice away, and their turning with them
}

// One die of those on screen hops and turns where it lies, and comes to rest on another value.
export async function throwAgain(box, i, value, solid) {
  const AGAIN_MS = 520, die = box.children[i], look = { ...currentLook(), ...wornBy(box) }, rest = die.style.transform, small = smaller(box);
  die.dataset.value = value;
  die.innerHTML = `${solid ? cube(value, look) : face(value, look)}${strike(i)}`;
  if (solid) {
    die.animate([{ transform: `${rest} scale(${small})` }, { offset: 0.4, transform: `translateY(${-LIFT}px) ${rest} scale(${small})` }, { offset: 0.8, transform: `${rest} scale(${small})` }, { transform: rest || 'none' }], { duration: AGAIN_MS, easing: 'ease-in-out' });
    die.firstChild.animate([{ transform: turned(value, 720, -360) }, { offset: 0.8, transform: turned(value) }, { transform: turned(value) }], { duration: AGAIN_MS, easing: 'ease-out' });
  } else die.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: FLICKER_MS });
  await wait(AGAIN_MS);
}

// `onImpact` is for what only solid dice do, `onLand` for any.
// Resolves when the dice have come to rest on the given values. After a whirl they drop from where they are.
export async function throwOnto(box, values, { solid, whirled, onImpact, onLand }) {
  if (!solid) {
    const end = performance.now() + FLICKER_MS;
    while (performance.now() < end) {
      drawDice(box, values.map(() => 1 + Math.floor(Math.random() * 6)), false);
      await wait(70);
    }
    drawDice(box, values, false);
    onLand?.();
    return;
  }

  drawDice(box, values, true);
  const meat = box.dataset.skin === 'flesh';
  const drop = whirled ? LIFT : place(box).bottom + 40;
  const small = smaller(box), from = whirled ? 0 : (Math.random() - 0.5) * 90; // all from one side, so that they never cross
  const bounce = Math.min(34, box.firstElementChild.offsetWidth * 0.32);
  const spin = () => (Math.random() < 0.5 ? -1 : 1) * 360 * (1 + Math.floor(Math.random() * 2));
  // The last falls first: the rows below are in place before those above arrive.
  [...box.children].forEach((die, i) => {
    const spun = (part) => turned(values[i], sx * part, sy * part);
    const [sx, sy] = [spin(), spin()];
    const side = from, tilt = (Math.random() - 0.5) * 10;
    const options = { duration: FALL_MS, delay: (values.length - 1 - i) * STAGGER_MS, fill: 'backwards' };
    const at = (dx, dy, z, large = 1) => `translate(${dx}px, ${dy}px) rotate(${z}deg) scale(${large})`;
    die.style.transform = at(0, 0, tilt);
    if (meat) { // a dead weight: it slaps down, gives once and stays
      die.style.transformOrigin = '50% 100%';
      die.animate([
        { transform: at(side, -drop, 0, whirled ? small : 1), easing: 'cubic-bezier(.6, 0, 1, .7)' },
        { offset: 0.42, transform: at(side * 0.12, 0, tilt), easing: 'ease-out' },
        { offset: 0.5, transform: `${at(side * 0.06, 0, tilt)} scale(1.09, .87)`, easing: 'cubic-bezier(.2, .6, .2, 1)' },
        { transform: at(0, 0, tilt) },
      ], options);
    } else die.animate([
      { transform: at(side, -drop, 0, small), easing: 'cubic-bezier(.45, 0, 1, .8)' },
      { offset: 0.42, transform: at(side * 0.3, 0, -tilt * 3, small), easing: 'cubic-bezier(0, .5, .5, 1)' },
      { offset: 0.62, transform: at(side * 0.12, -bounce, tilt * 2, (2 * small + 1) / 3), easing: 'cubic-bezier(.5, 0, 1, .6)' },
      { offset: 0.8, transform: at(side * 0.03, 0, tilt), easing: 'cubic-bezier(0, .5, .5, 1)' },
      { offset: 0.9, transform: at(0, -bounce / 5, tilt), easing: 'ease-in' },
      { transform: at(0, 0, tilt) },
    ], options);
    die.firstChild.animate([
      { transform: spun(1), easing: 'linear' },
      { offset: 0.42, transform: spun(meat ? 0.02 : 0.4), easing: 'ease-out' },
      { offset: meat ? 0.5 : 0.86, transform: spun(0) },
      { transform: spun(0) },
    ], options);
  });
  await wait(FALL_MS * 0.42);
  onImpact?.();
  onLand?.();
  await wait(FALL_MS * 0.5 + (values.length - 1) * STAGGER_MS);
}
