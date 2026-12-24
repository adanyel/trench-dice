// Drawing and throwing the dice on screen.

import { place } from './place.js';

const PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};
// How far to turn a cube so that a given value faces the player: [around X, around Y].
const TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const FALL_MS = 760;
const STAGGER_MS = 28;
const FLICKER_MS = 420;
const LOOK_MS = 160, SLIDE_MS = 230;

const pips = (value) => `<svg viewBox="0 0 100 100">${PIPS[value].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.5"/>`).join('')}</svg>`;
const STRIKE = '<svg class="strike" viewBox="0 0 100 100"><path d="M12 88 88 12"/></svg>';

export const face = (value) => `<div class="face front">${pips(value)}</div>`;
const cube = (value) => `<div class="cube" style="transform:rotateX(${TURN[value][0]}deg) rotateY(${TURN[value][1]}deg)">${
  [1, 2, 3, 4, 5, 6].map((v) => `<div class="face f${v}">${pips(v)}</div>`).join('')}</div>`;

const size = (count) => (count <= 3 ? 'large' : count <= 5 ? 'medium' : count <= 10 ? 'small' : 'tiny');

export function drawDice(box, values, solid) {
  box.dataset.size = size(values.length);
  box.innerHTML = values.map((v) => `<div class="die">${solid ? cube(v) : face(v)}${STRIKE}</div>`).join('');
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Slides the dice into the given order, once the player has seen them where they fell.
// Resolves to false if they were replaced meanwhile, by another roll or a tap.
export async function slideInto(box, order) {
  const dice = [...box.children];
  await wait(LOOK_MS);
  if (dice[0].parentNode !== box) return false;
  const from = dice.map(place);
  box.append(...order.map((i) => dice[i]));
  const moves = dice.map((die, i) => {
    const to = place(die), dx = from[i].left - to.left, dy = from[i].top - to.top;
    if (!dx && !dy) return null;
    const rest = die.style.transform;
    die.style.zIndex = dice.length - order.indexOf(i); // the highest pass in front
    return die.animate([
      { transform: `translate(${dx}px, ${dy}px) ${rest}`, easing: 'cubic-bezier(.45, 0, .55, 1)' },
      { offset: 0.5, transform: `translate(${dx / 2}px, ${dy / 2 + (dx > 0 ? -12 : 6)}px) ${rest}`, easing: 'cubic-bezier(.3, 0, .25, 1)' },
      { transform: `translate(0px, 0px) ${rest}` },
    ], { duration: SLIDE_MS });
  }).filter(Boolean);
  await Promise.all(moves.map((move) => move.finished.catch(() => {})));
  for (const die of dice) die.style.zIndex = '';
  return dice[0].parentNode === box;
}

// Resolves when the dice have come to rest on the given values.
export async function throwOnto(box, values, { solid, onImpact }) {
  if (!solid) {
    const end = performance.now() + FLICKER_MS;
    while (performance.now() < end) {
      drawDice(box, values.map(() => 1 + Math.floor(Math.random() * 6)), false);
      await wait(70);
    }
    drawDice(box, values, false);
    return;
  }

  drawDice(box, values, true);
  const drop = place(box).bottom + 40;
  const spin = () => (Math.random() < 0.5 ? -1 : 1) * 360 * (1 + Math.floor(Math.random() * 2));
  [...box.children].forEach((die, i) => {
    const [x, y] = TURN[values[i]];
    const [sx, sy] = [spin(), spin()];
    const side = (Math.random() - 0.5) * 120, tilt = (Math.random() - 0.5) * 10;
    const options = { duration: FALL_MS, delay: i * STAGGER_MS, fill: 'backwards' };
    const at = (dx, dy, z) => `translate(${dx}px, ${dy}px) rotate(${z}deg)`;
    die.style.transform = at(0, 0, tilt);
    die.animate([
      { transform: at(side, -drop, 0), easing: 'cubic-bezier(.45, 0, 1, .8)' },
      { offset: 0.42, transform: at(side * 0.3, 0, -tilt * 3), easing: 'cubic-bezier(0, .5, .5, 1)' },
      { offset: 0.62, transform: at(side * 0.12, -34, tilt * 2), easing: 'cubic-bezier(.5, 0, 1, .6)' },
      { offset: 0.8, transform: at(side * 0.03, 0, tilt), easing: 'cubic-bezier(0, .5, .5, 1)' },
      { offset: 0.9, transform: at(0, -7, tilt), easing: 'ease-in' },
      { transform: at(0, 0, tilt) },
    ], options);
    die.firstChild.animate([
      { transform: `rotateX(${x + sx}deg) rotateY(${y + sy}deg)`, easing: 'linear' },
      { offset: 0.42, transform: `rotateX(${x + sx * 0.4}deg) rotateY(${y + sy * 0.4}deg)`, easing: 'ease-out' },
      { offset: 0.86, transform: `rotateX(${x}deg) rotateY(${y}deg)` },
      { transform: `rotateX(${x}deg) rotateY(${y}deg)` },
    ], options);
  });
  await wait(FALL_MS * 0.42);
  onImpact?.();
  await wait(FALL_MS * 0.5 + (values.length - 1) * STAGGER_MS);
}
