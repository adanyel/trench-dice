import { createAdvanced } from './advanced.js';
import { keepAwake } from './awake.js';
import { INJURY, MAX_MOD, roll } from './dice.js';
import { createLog, drift } from './log.js';
import { COLOURS, DICE, currentLook, dress, setLook, startLook } from './looks.js';
import { THEMES, coverScene, currentTheme, impact, refreshLook, setAdvanced, setBlood, setHeat, setTheme, startThemes } from './themes.js';
import { createOdds } from './odds.js';
import { outcome } from './rules.js';
import { drawDice, face, throwOnto } from './throw.js';
import { BLOODBATH, DEADLY, NORMAL, describe, flat, isBloodbath, plural, remark, signed } from './words.js';

const KEEP_KEY = 'trench-dice-keep', MODE_KEY = 'trench-dice-mode';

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
let advanced = false;
try { advanced = localStorage.getItem(MODE_KEY) === 'advanced'; } catch { /* start from the simple mode */ }
try { keepAfterRoll = localStorage.getItem(KEEP_KEY) === 'yes'; } catch { /* start from reset */ }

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
  if (advanced) {
    const { name, tone } = outcome(result.kind, total);
    $('verdict').textContent = name;
    $('verdict').dataset.tone = tone;
    expert.land(result);
  }
}

function showIdle() {
  draw(Array(base).fill(6), waiting);
  $('total').textContent = '';
  $('made').textContent = waiting ? 'Bloodbath ready' : 'Set your dice, then roll';
  $('result').classList.add('idle');
}

// The dice the next roll will throw, faded, so the background shows its odds without an old result over them.
function showPlan() {
  const { base: used, mod: dice, injury: shift } = expert.plan();
  const count = used + Math.abs(dice);
  draw(Array(count).fill(6), expert.bloodbath);
  $('total').textContent = '';
  $('verdict').textContent = '';
  $('made').textContent = `${count} dice`
    + (dice ? `, keep ${used} ${dice > 0 ? 'highest' : 'lowest'}` : '')
    + (shift ? `, then ${flat(shift)}` : '');
  $('result').classList.add('idle');
}

function redraw() {
  if (advanced) return showPlan();
  if (waiting || !shown) return showIdle();
  draw(shown.dice, isBloodbath(shown));
  showResult(shown);
}

/* Next roll */

const drawOdds = createOdds($('odds'), stepInjury);
const expert = createAdvanced(() => {
  if (!rolling) showPlan();
  showNext();
});

function showOdds(open) {
  $('odds').hidden = !open;
  if (open) drawOdds({ base, mod, injury });
}

function showNext() {
  if (!$('odds').hidden) drawOdds({ base, mod, injury });
  if (advanced) return showControls(expert.plan().mod, expert.bloodbath || throwingBlood);
  const count = base + Math.abs(mod);
  showControls(mod, base !== NORMAL || throwingBlood); // stays red until the dice have landed
  $('next').textContent = `Roll ${count} dice`
    + (mod === 0 ? '' : `, keep ${base} ${mod > 0 ? 'highest' : 'lowest'}`)
    + (injury === 0 ? '' : `, then ${flat(injury)}`);
  $('deadly').setAttribute('aria-checked', base === DEADLY);
  $('injury').textContent = flat(injury);
  $('injury-minus').disabled = injury <= INJURY.min;
  $('injury-plus').disabled = injury >= INJURY.max;
}

// The part shared by both modes: the counter, the button and the red of a Bloodbath.
function showControls(dice, bloodbath) {
  $('mod').textContent = signed(dice);
  $('minus').disabled = dice <= -MAX_MOD;
  $('plus').disabled = dice >= MAX_MOD;
  setHeat(dice / MAX_MOD);
  $('screen').classList.toggle('bloodbath', bloodbath);
  $('roll').firstElementChild.textContent = bloodbath ? 'Bloodbath' : 'Roll';
  setBlood(bloodbath);
  $('bloodbath').setAttribute('aria-pressed', bloodbath);
  if (advanced) expert.show();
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
  if (advanced) return expert.step(by);
  mod = Math.max(-MAX_MOD, Math.min(MAX_MOD, mod + by));
  showNext();
}

async function throwDice() {
  if (rolling) return;
  openPanel(null);
  showOdds(false); // the dice land where the chart is
  const plan = advanced ? expert.plan() : { base, mod, injury };
  const result = { ...roll(plan), ...(advanced && { kind: plan.kind, deadly: plan.deadly }) };
  log.add(result); // saved before the animation, so closing the app can't lose it
  $('warning').hidden = log.saved;
  const bloody = isBloodbath(result);
  waiting = false;
  throwingBlood = bloody;
  if (advanced) {
    expert.launch(plan, keepAfterRoll);
    $('result').classList.remove('idle');
    showNext();
  } else if (!keepAfterRoll) {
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
  const verdict = advanced ? ` ${outcome(result.kind, total).name}.` : '';
  $('spoken').textContent = `Total ${total}.${verdict} Rolled ${dice.join(', ')}.${keptText}${injuryText}`;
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
      ...(remark(r) ? [el('small', { className: isBloodbath(r) ? 'bloodied' : '', textContent: remark(r) })] : [])),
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

// In the advanced mode the background is the chart: a tap on a bar reads its odds.
$('sky').addEventListener('pointerdown', ({ target, clientX }) => {
  if (!advanced || rolling || !$('menu').hidden || target.closest('button, .panel')) return;
  const idle = !expert.landed;
  $('made').textContent = expert.pick(clientX) || '';
  if (!$('made').textContent) {
    if (idle) showPlan();
    else $('made').textContent = describe(shown);
  }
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

$('advanced').onclick = () => {
  if (rolling) return;
  advanced = !advanced;
  try { localStorage.setItem(MODE_KEY, advanced ? 'advanced' : 'simple'); } catch { /* lasts until closing */ }
  openPanel(null);
  showOdds(false);
  waiting = !advanced && base !== NORMAL;
  expert.clear();
  $('advanced').setAttribute('aria-checked', advanced);
  setAdvanced(advanced);
  redraw();
  showNext();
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
$('open-about').onclick = () => { openPanel(null); openSheet('about'); };
$('close-about').onclick = () => $('about').close();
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

// Opened from the Home Screen, some versions of iOS make the page shorter than the screen and leave a strip
// below it that no page can reach. The controls then move down, since that strip already clears the home bar.
function measureStrip() {
  const alone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const strip = alone && innerHeight > innerWidth ? screen.height - innerHeight : 0;
  document.documentElement.style.setProperty('--missing', `${strip > 0 && strip < 120 ? strip : 0}px`);
}
measureStrip();
addEventListener('resize', measureStrip);

$('warning').hidden = log.saved;
startLook();
startThemes(advanced);
$('advanced').setAttribute('aria-checked', advanced);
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
