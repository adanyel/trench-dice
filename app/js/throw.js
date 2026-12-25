// Drawing and throwing the dice on screen.

import { currentLook, wornBy } from './looks.js';
import { place } from './place.js';
import { facing, solidSides } from './solid.js';
import { faceArt } from './symbols.js';

// How far to turn a cube so that a given value faces the player: [around X, around Y].
const TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const FALL_MS = 760;
const STAGGER_MS = 28;
const FLICKER_MS = 420;

const STRIKE = '<svg class="strike" viewBox="0 0 100 100"><path d="M12 88 88 12"/></svg>';

export const face = (value, look) => `<div class="face front">${faceArt(value, look)}</div>`;
const cube = (value, look) => `<div class="cube" style="transform:rotateX(${TURN[value][0]}deg) rotateY(${TURN[value][1]}deg)">${
  [1, 2, 3, 4, 5, 6].map((v) => `<div class="face f${v}">${faceArt(v, look)}</div>`).join('')}</div>`;

// The D3 and the D66 are dice of their own, in `box.dataset.die`, always in the bone of Default whatever dice are worn:
// a long die with three sides and pointed ends, and one with 36 (solid.js).
const number = (n) => `<svg viewBox="0 0 100 100"><text class="cut" x="50" y="72">${n}</text><text x="50" y="72">${n}</text></svg>`;
const THIRD = { 1: [0, 0], 2: [-120, 0], 3: [-240, 0] };
const long = (value) => `<div class="cube" style="transform:rotateX(${THIRD[value][0]}deg)">${
  [1, 2, 3].map((v) => `<div class="side" style="--at:${(v - 1) * 120}deg">${number(v)}</div>${
    ['left', 'right'].map((end) => `<div class="tip ${end}" style="--at:${(v - 1) * 120}deg"></div>`).join('')}`).join('')}</div>`;

const many = (value) => `<div class="cube" style="transform:${facing(value)}"><div class="solid">${solidSides(value)}</div></div>`;

// How a die is turned, on its way or at rest, to end with `value` towards the player.
function turned(die, value, x = 0, y = 0) {
  if (die === 'D66') return `rotateX(${x}deg) rotateY(${y}deg) ${facing(value)}`;
  const [restX, restY] = (die === 'D3' ? THIRD : TURN)[value];
  return `rotateX(${restX + x}deg) rotateY(${restY + y}deg)`;
}

const size = (count) => (count <= 3 ? 'large' : count <= 5 ? 'medium' : count <= 10 ? 'small' : 'tiny');

export function drawDice(box, values, solid) {
  box.dataset.size = size(values.length);
  const { die } = box.dataset;
  if (die) {
    box.innerHTML = values.map((v) => `<div class="die">${die === 'D3' ? long(v) : many(v)}</div>`).join('');
    return;
  }
  const look = { ...currentLook(), ...wornBy(box) };
  box.innerHTML = values.map((v) => `<div class="die">${solid ? cube(v, look) : face(v, look)}${STRIKE}</div>`).join('');
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const LIFT = 16; // px the dice float while Roll is held down

// How much smaller the dice are in the air: a cube that turns takes far more room than one lying flat, and would run into the next.
const TURNING = 1.62; // times its side, seen from the front
function smaller(box) {
  if (box.dataset.die === 'D66') return 1; // round, and alone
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
    const spun = (part) => turned(box.dataset.die, values[i], sx * part, sy * part);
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
