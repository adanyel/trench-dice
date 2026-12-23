import { keepAwake } from './awake.js';
import { INJURY, MAX_MOD, roll } from './dice.js';
import { createLog, drift } from './log.js';
import { COLOURS, DICE, currentLook, dress, setLook, startLook } from './looks.js';
import { THEMES, coverScene, currentTheme, impact, refreshLook, setBlood, setHeat, setTheme, startThemes } from './themes.js';
import { createOdds } from './odds.js';
import { drawDice, face, throwOnto } from './throw.js';

const NORMAL = 2, BLOODBATH = 3, DEADLY = 4; // dice added together
const KEEP_KEY = 'trench-dice-keep';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

// The page for donations; while empty, the menu doesn't mention it.
const COFFEE = 'https://ko-fi.com/d4nd4nd4n';

// Reading localStorage itself can throw when storage is blocked.
const storage = {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
};
const log = createLog(storage);

let base = NORMAL;
let mod = 0;
let injury = 0;
let keepAfterRoll = false;
let rolling = false;
let throwingBlood = false;
try { keepAfterRoll = localStorage.getItem(KEEP_KEY) === 'yes'; } catch { /* start from reset */ }

const signed = (n) => (n === 0 ? '0' : `${n > 0 ? '+' : '−'}${Math.abs(n)}D`);
const flat = (n) => (n === 0 ? '0' : `${n > 0 ? '+' : '−'}${Math.abs(n)}`);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* Dice */

const solid = () => currentTheme().id !== 'glass'; // glass panes flicker instead of falling

let shown = null; // the last roll, or null before the first one
let waiting = false; // a Bloodbath was switched on and its dice are waiting to be thrown

function draw(values, bloody) {
  dress($('dice'), bloody ? 'blood' : currentLook().skin); // a Bloodbath always gets the demonic ones
  drawDice($('dice'), values, solid());
}

// Expects the dice to be drawn already, so the discarded ones can fade out.
function showResult(result) {
  const { dice, kept, total } = result;
  shown = result;
  $('result').classList.remove('idle');
  [...$('dice').children].forEach((die, i) => die.classList.toggle('out', !kept.includes(i)));
  $('total').textContent = total;
  $('made').textContent = describe(result);
}

function describe({ base: used, mod: dice, injury: bonus = 0, dice: { length } }) {
  const parts = [used === DEADLY ? 'Deadly Bloodbath' : used === BLOODBATH ? 'Bloodbath' : `${length} dice`];
  if (dice) parts.push(signed(dice));
  if (bonus) parts.push(`injury\u00a0${flat(bonus)}`);
  return parts.join(', ');
}

function showIdle() {
  draw(Array(base).fill(6), waiting);
  $('total').textContent = '';
  $('made').textContent = waiting ? 'Bloodbath ready' : 'Set your dice, then roll';
  $('result').classList.add('idle');
}

function redraw() {
  if (waiting || !shown) return showIdle();
  draw(shown.dice, shown.base !== NORMAL);
  showResult(shown);
}

/* Next roll */

const drawOdds = createOdds($('odds'), stepInjury);

function showOdds(open) {
  $('odds').hidden = !open;
  if (open) drawOdds({ base, mod, injury });
}

function showNext() {
  if (!$('odds').hidden) drawOdds({ base, mod, injury });
  const count = base + Math.abs(mod);
  const bloodbath = base !== NORMAL || throwingBlood; // stays red until the dice have landed
  $('mod').textContent = signed(mod);
  $('next').textContent = `Roll ${count} dice`
    + (mod === 0 ? '' : `, keep ${base} ${mod > 0 ? 'highest' : 'lowest'}`)
    + (injury === 0 ? '' : `, then ${flat(injury)}`);
  $('minus').disabled = mod <= -MAX_MOD;
  $('plus').disabled = mod >= MAX_MOD;
  setHeat(mod / MAX_MOD);

  $('screen').classList.toggle('bloodbath', bloodbath);
  $('roll').firstElementChild.textContent = bloodbath ? 'Bloodbath' : 'Roll';
  setBlood(bloodbath);
  $('bloodbath').setAttribute('aria-pressed', bloodbath);
  $('deadly').setAttribute('aria-checked', base === DEADLY);
  $('injury').textContent = flat(injury);
  $('injury-minus').disabled = injury <= INJURY.min;
  $('injury-plus').disabled = injury >= INJURY.max;
}

function setBloodbath(dice) {
  base = dice;
  if (base === NORMAL) injury = 0;
  showNext();
}

function stepInjury(by) {
  injury = Math.max(INJURY.min, Math.min(INJURY.max, injury + by));
  showNext();
}

function step(by) {
  mod = Math.max(-MAX_MOD, Math.min(MAX_MOD, mod + by));
  showNext();
}

async function throwDice() {
  if (rolling) return;
  openPanel(null);
  showOdds(false); // the dice land where the chart is
  const result = roll({ base, mod, injury });
  log.add(result); // saved before the animation, so closing the app can't lose it
  $('warning').hidden = log.saved;
  const bloody = base !== NORMAL;
  waiting = false;
  throwingBlood = bloody;
  if (!keepAfterRoll) {
    mod = 0;
    setBloodbath(NORMAL);
  }

  $('spoken').textContent = '';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    draw(result.dice, bloody);
  } else {
    rolling = true;
    $('screen').classList.add('rolling');
    dress($('dice'), bloody ? 'blood' : currentLook().skin);
    await throwOnto($('dice'), result.dice, { solid: solid(), onImpact: impact });
    $('screen').classList.remove('rolling');
    rolling = false;
  }
  throwingBlood = false;
  showNext();

  showResult(result);
  const { dice, kept, total } = result;
  const injuryText = result.injury ? ` Injury modifier ${flat(result.injury)}.` : '';
  const keptText = dice.length > kept.length ? ` Kept ${kept.map((i) => dice[i]).join(', ')}.` : '';
  $('spoken').textContent = `Total ${total}. Rolled ${dice.join(', ')}.${keptText}${injuryText}`;
}

/* Log */

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function driftText(rolls) {
  const value = drift(rolls).toFixed(1).replace('-', '−');
  if (value === '0.0' || value === '−0.0') return 'Right on average';
  return `${value.startsWith('−') ? '' : '+'}${value} per roll vs average`;
}

function rollList(rolls) {
  return el('ol', { className: 'rolls' }, ...rolls.toReversed().map((r) => el('li', {},
    el('time', { textContent: clock.format(r.at) }),
    el('span', { textContent: signed(r.mod) }),
    el('span', { className: 'values' },
      ...r.dice.map((d, i) => el(r.kept.includes(i) ? 'span' : 's', { textContent: d })),
      ...(r.base === NORMAL ? [] : [el('small', { textContent: describe({ ...r, mod: 0 }) })])),
    el('strong', { textContent: r.total }),
  )));
}

function showLog() {
  const { rolls } = log.current;
  $('new-game').hidden = !rolls.length;
  $('current').replaceChildren(...(rolls.length
    ? [el('h2', { textContent: plural(rolls.length, 'roll') }),
       el('p', { className: 'drift', textContent: driftText(rolls) }),
       rollList(rolls)]
    : [el('p', { textContent: 'No rolls yet. Every roll you make is saved here.' })]));

  $('previous').replaceChildren(...(log.previous.length
    ? [el('h2', { className: 'past', textContent: 'Previous games' }), ...log.previous.map(gameEntry)]
    : []));
}

function gameEntry(game) {
  const count = plural(game.rolls.length, 'roll');
  const remove = el('button', { type: 'button', className: 'plain delete', textContent: 'Delete game' });
  remove.onclick = async () => {
    if (await ask(`Delete this game and its ${count}?`, 'Delete game', 'Keep')) {
      log.remove(game.id);
      showLog();
    }
  };
  return el('details', {},
    el('summary', {}, el('span', { textContent: day.format(game.startedAt) }), el('span', { textContent: count })),
    el('p', { className: 'drift', textContent: driftText(game.rolls) }),
    rollList(game.rolls),
    remove);
}

function ask(question, yes, no) {
  const box = $('confirm');
  $('question').textContent = question;
  $('yes').textContent = yes;
  $('no').textContent = no;
  box.returnValue = '';
  box.showModal();
  return new Promise((resolve) => {
    box.addEventListener('close', () => resolve(box.returnValue === 'yes'), { once: true });
  });
}

function openSheet(id) {
  coverScene(true);
  $(id).showModal();
  $(id).addEventListener('close', () => coverScene(false), { once: true });
}

/* Small panels under the top bar: they close on any tap outside, which still counts as a tap. */

const panels = { 'open-menu': 'menu', bloodbath: 'options' };

function openPanel(opener) {
  for (const [button, panel] of Object.entries(panels)) {
    $(panel).hidden = button !== opener;
    if (button === 'open-menu') $(button).setAttribute('aria-expanded', button === opener);
  }
}

document.addEventListener('pointerdown', ({ target }) => {
  if (!target.closest('.panel') && !target.closest('.bar button')) openPanel(null);
});
document.addEventListener('keydown', ({ key }) => {
  if (key !== 'Escape') return;
  const open = Object.keys(panels).find((button) => !$(panels[button]).hidden);
  openPanel(null);
  if (open) $(open).focus();
  else showOdds(false);
});

$('open-menu').onclick = () => openPanel($('menu').hidden ? 'open-menu' : null);
// A plain switch: one tap on, one tap off. Switching on also offers its options.
$('bloodbath').onclick = () => {
  if (rolling) return;
  waiting = base === NORMAL;
  setBloodbath(waiting ? BLOODBATH : NORMAL);
  openPanel(waiting ? 'bloodbath' : null);
  redraw();
};
$('deadly').onclick = () => {
  setBloodbath(base === DEADLY ? BLOODBATH : DEADLY);
  redraw();
};
$('injury-minus').onclick = () => stepInjury(-1);
$('injury-plus').onclick = () => stepInjury(1);

const showKeep = () => $('keep').setAttribute('aria-checked', keepAfterRoll);
$('keep').onclick = () => {
  keepAfterRoll = !keepAfterRoll;
  showKeep();
  try { localStorage.setItem(KEEP_KEY, keepAfterRoll ? 'yes' : 'no'); } catch { /* lasts until closing */ }
};

/* Themes */

function showThemes() {
  $('choices').replaceChildren(...THEMES.map((theme) => {
    const choice = el('button', { type: 'button', className: 'choice' },
      theme.id === 'plain'
        ? el('div', { className: 'preview plain-preview' }, el('i'), el('b'))
        : el('img', { className: 'preview', src: `previews/${theme.id}.jpg`, alt: '', width: 195, height: 390 }),
      el('span', { textContent: theme.name }));
    choice.setAttribute('aria-pressed', theme === currentTheme());
    choice.disabled = rolling;
    choice.onclick = () => {
      setTheme(theme.id);
      redraw();
      if (theme.id === 'plain') showThemes(); // stay, to pick the colours
      else $('themes').close();
    };
    return choice;
  }));
  $('theme-colours').replaceChildren(...(currentTheme().id === 'plain' ? [colourRow('screen'), colourRow('button')] : []));
  showSkins();
}

function showSkins() {
  const { skin } = currentLook();
  $('skins').replaceChildren(...DICE.map(({ id, name }) => {
    const sample = el('div', { className: 'sample' });
    dress(sample, id);
    sample.innerHTML = face(5);
    const choice = el('button', { type: 'button', className: 'skin' }, sample, el('span', { textContent: name }));
    choice.setAttribute('aria-pressed', id === skin);
    choice.disabled = rolling;
    choice.onclick = () => {
      setLook({ skin: id });
      refreshLook();
      redraw();
      if (id === 'plain') showSkins();
      else $('themes').close();
    };
    return choice;
  }));
  $('dice-colours').replaceChildren(...(skin === 'plain' ? [colourRow('dice')] : []));
}

// Ready colours plus the phone's own colour picker.
function colourRow(part) {
  const { name, swatches } = COLOURS[part];
  const input = el('input', { type: 'color', value: currentLook()[part] });
  input.setAttribute('aria-label', `${name}: any colour`);
  const custom = el('label', { className: 'custom' }, input);
  const buttons = swatches.map((colour) => {
    const swatch = el('button', { type: 'button', className: 'swatch', onclick: () => pick(colour) });
    swatch.style.setProperty('--swatch', colour);
    swatch.setAttribute('aria-label', `${name} ${colour}`);
    return swatch;
  });
  const mark = () => {
    const now = currentLook()[part];
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', swatches[i] === now));
    custom.classList.toggle('on', !swatches.includes(now));
  };
  const pick = (colour) => {
    setLook({ [part]: colour });
    input.value = colour;
    refreshLook();
    mark();
  };
  input.oninput = () => pick(input.value);
  mark();
  return el('fieldset', {}, el('legend', { textContent: name }), el('div', { className: 'swatches' }, ...buttons, custom));
}

$('yes').onclick = () => $('confirm').close('yes');
$('no').onclick = () => $('confirm').close('no');
$('minus').onclick = () => step(-1);
$('plus').onclick = () => step(1);
$('roll').onclick = throwDice;
$('open-log').onclick = () => { openPanel(null); showLog(); openSheet('log'); };
$('open-odds').onclick = () => { openPanel(null); showOdds(true); };
$('close-odds').onclick = () => { showOdds(false); $('open-menu').focus(); };
$('close-log').onclick = () => $('log').close();
$('open-themes').onclick = () => { openPanel(null); showThemes(); openSheet('themes'); };
$('close-themes').onclick = () => $('themes').close();
$('new-game').onclick = async () => {
  const count = plural(log.current.rolls.length, 'roll');
  if (await ask(`Start a new game? This one, with ${count}, stays in the log.`, 'New game', 'Cancel')) {
    log.newGame();
    showLog();
    shown = null;
    waiting = base !== NORMAL;
    redraw();
  }
};

/* Start */

$('warning').hidden = log.saved;
startLook();
startThemes();
shown = log.current.rolls.at(-1) ?? null;
redraw();
showNext();
showKeep();
keepAwake();
if (COFFEE) {
  $('coffee').href = COFFEE;
  $('coffee').hidden = false;
}

// The offline copy would hide edits while developing: on localhost it needs ?offline.
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!local || location.search === '?offline')) {
  navigator.serviceWorker.register('sw.js').catch(() => {}); // without it the app still works online
}
