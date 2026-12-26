// Which look is on, and keeping its background fitted to the screen.

import { createFire } from './fire.js';
import { currentLook, currentTint } from './looks.js';
import { matches } from './turn.js';
import { place } from './place.js';
import { fieldGun, gauge, noMansLand, stainedGlass } from './scenes.js';

const KEY = 'trench-dice-theme', FIRE_KEY = 'trench-dice-fire';

export const THEMES = [
  { id: 'front', name: 'Front Line', colour: '#0d0808', animated: true, photos: ['photo/light.jpg', 'photo/shape.jpg'] },
  { id: 'fire', name: 'Poison Fog', colour: '#0a100f', animated: true, night: true }, // its id is older than its scene
  { id: 'hell', name: 'Hellfire', colour: '#1a0807', animated: true, bare: true },
  { id: 'land', name: "No Man's Land", colour: '#120809', draw: noMansLand },
  { id: 'glass', name: 'Stained Glass', colour: '#141218', draw: stainedGlass },
  { id: 'gun', name: 'Field Gun', colour: '#1d2017', draw: fieldGun },
  { id: 'plain', name: 'Plain Colours' }, // its colours are picked by the player: see looks.js
];

// The advanced mode has a look of its own, which is not in the list: the chart stands over a dimmed scene, one of these.
const ADVANCED = { id: 'advanced', colour: '#0e0a09' };
export const BACKDROPS = [
  { id: 'on', name: 'Fire', scene: { bare: true } }, // `on` and `off` are older than the other two
  { id: 'fog', name: 'Poison Fog', scene: { night: true } },
  { id: 'front', name: 'Front Line', scene: { photos: THEMES[0].photos } },
  { id: 'off', name: 'None' },
];

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let theme = null;
let chosen = null; // the theme to go back to after the advanced mode
let fire = null;
let heat = 0;
let mood = null; // 'blood', 'deadly' or null
let came = null; // the tone of the result on screen in the advanced mode, or null
let covered = false;
let lively = true; // off: the fire is a still picture and nothing shakes
let backdrop = BACKDROPS[0]; // behind the advanced mode

const box = (node) => {
  const r = place(node);
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, top: r.top, bottom: r.bottom };
};

// Also needed after turning the screen, which swaps the margins at the top and bottom.
export function fit() {
  if (!theme) return;
  const screen = box($('screen')), sky = box($('sky'));
  const m = { w: screen.w, h: screen.h, sky, halo: box($('halo')), total: box($('total')) };
  const sideways = matches('(orientation: landscape) and (max-height: 500px)');
  m.sideways = sideways;
  m.horizon = sideways ? sky.h * 0.92 : box($('ground')).top;
  if (theme === ADVANCED) {
    // Only a backdrop: the flames rise from the bottom of the screen, behind everything, and the smoke is almost black.
    const { bare } = backdrop.scene ?? {};
    fire?.shade(bare ? 0.34 : backdrop.scene?.night ? 0.42 : 0.28);
    fire?.layout(m.w, m.h, m.h * (bare ? 1 : sideways ? 0.52 : 0.46), m.w / 2, m.w);
  } else if (theme.draw) $('scene').innerHTML = theme.draw(m);
  else if (sideways) fire?.layout(m.w, m.h, m.h * (theme.bare ? 0.97 : 0.52), box($('dice')).x, m.w * 0.62);
  else fire?.layout(m.w, m.h, m.halo.bottom + (box($('dice')).top - m.halo.bottom) * 0.72, sky.x, sky.w);
}

let resting = false; // nobody has touched the app for a while
export function setResting(on) {
  resting = on;
  breathe();
}

function breathe() {
  if (!fire) return;
  if (document.hidden || covered || resting || !lively || calm.matches) fire.pause();
  else fire.play();
}

// As bright as the light it replaces, whatever the colour.
function lightOf(colour) {
  const rgb = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16) / 255 + 0.02);
  const grey = rgb[0] * 0.4 + rgb[1] * 0.45 + rgb[2] * 0.15;
  return rgb.map((v) => Math.min(2.2, v / grey));
}

// The fire behind a result: ash after a failure, gold after a success, red gold after the best one.
const RESULT_LIGHT = {
  none: [[0.42, 0.43, 0.45], 0.97],
  miss: [[0.62, 0.63, 0.65], 0.97],
  good: [[2, 0.72, 0.08], 0.88],
  best: [[2.2, 0.5, 0.08], 0.8],
};

// Call after the dice or the colours change.
export function refreshLook() {
  document.querySelector('meta[name="theme-color"]').content = theme.colour ?? currentLook().screen;
  const tint = currentTint();
  if (mood === 'blood') fire?.tint([1.75, 0.07, 0.05], 0.82);
  else if (mood === 'deadly') fire?.tint(lightOf('#9fb0ae'), 0.9);
  else if (came) fire?.tint(...RESULT_LIGHT[came]);
  else fire?.tint(tint ? lightOf(tint.colour) : null, tint?.strength ?? 0);
}

export function setTheme(id) {
  chosen = THEMES.find((t) => t.id === id) ?? THEMES[0];
  try { localStorage.setItem(KEY, chosen.id); } catch { /* the choice lasts until closing */ }
  wear(chosen);
}

// The first theme, with the fire lit. In the advanced mode the theme waits behind it.
export function resetTheme() {
  chosen = THEMES[0];
  try { localStorage.setItem(KEY, chosen.id); } catch { /* lasts until closing */ }
  if (theme !== ADVANCED) wear(chosen);
  setBackdrop('on');
}

export const currentBackdrop = () => backdrop;

export function setBackdrop(id) {
  backdrop = BACKDROPS.find((b) => b.id === id) ?? BACKDROPS[0];
  try { localStorage.setItem(FIRE_KEY, backdrop.id); } catch { /* the choice lasts until closing */ }
  if (theme === ADVANCED) dressScene();
}

export function setLively(on) {
  lively = on;
  breathe();
}

export const setAdvanced = (on) => wear(on ? ADVANCED : chosen);

function wear(next) {
  if (next === theme) return;
  theme = next;
  dressScene();
}

function dressScene() {
  fire?.destroy();
  fire = null;
  document.documentElement.dataset.theme = theme.id;
  document.documentElement.toggleAttribute('data-animated', !!theme.animated);
  $('scene').replaceChildren();
  $('gauge').innerHTML = theme.id === 'gun' ? gauge() : '';
  const scene = theme === ADVANCED ? backdrop.scene : theme.animated && theme;
  if (scene) {
    const canvas = document.createElement('canvas');
    $('scene').append(canvas);
    fire = createFire(canvas, scene); // without WebGL the plain backdrop in the styles remains
  }
  fit();
  setHeat(heat);
  refreshLook();
  breathe();
}

export function startThemes(advanced) {
  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
    backdrop = BACKDROPS.find((b) => b.id === localStorage.getItem(FIRE_KEY)) ?? BACKDROPS[0];
  } catch { /* use the first theme */ }
  chosen = THEMES.find((t) => t.id === saved) ?? THEMES[0];
  setAdvanced(advanced);
  new ResizeObserver(fit).observe($('screen'));
  document.fonts.ready.then(fit);
  document.addEventListener('visibilitychange', breathe);
  calm.addEventListener('change', breathe);
}

export const currentTheme = () => theme;

export function setHeat(value) {
  heat = value;
  fire?.heat(value);
  const needle = document.querySelector('.needle');
  if (needle) needle.style.transform = `rotate(${value * 80}deg)`;
}

// The drawn themes change colour in the styles; the animated ones in their own light.
export function setMood(value) {
  mood = value;
  refreshLook();
}

// With a Bloodbath or a DEADLY weapon the scene keeps their light: only the result itself takes the colour.
export function setOutcome(tone) {
  if (tone === came) return;
  came = tone;
  refreshLook();
}

// Stops drawing while the log or the theme list hides the scene.
export function coverScene(value) {
  covered = value;
  breathe();
}

export function impact() {
  if (!lively) return;
  fire?.blast();
  const shake = (node, force) => node.animate(
    [[0, 0], [-7, 5], [6, -4], [-4, -3], [3, 2], [0, 0]].map(([x, y]) => ({ transform: `translate(${x * force}px, ${y * force}px)` })),
    { duration: 320, easing: 'ease-out' });
  if (theme.animated) shake($('screen'), 1);
  // In the advanced mode the chart and the figures stay still, or they could not be read.
  else if (theme === ADVANCED) for (const node of [$('scene'), $('dice').parentElement]) shake(node, 0.5);
}
