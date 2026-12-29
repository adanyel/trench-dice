import { createAdvanced } from './advanced.js';
import { createBook } from './book.js';
import { keepAwake } from './awake.js';
import { whenIdle } from './idle.js';
import { commaDecimals, day as isoDay, saveFile, toCsv } from './export.js';
import { INJURY, MAX_MOD, percent, roll, rollDice } from './dice.js';
import { createEffects, EFFECTS } from './effects.js';
import { SIDES, createLog, playerCalled, rollsOf, sideOf } from './log.js';
import { COLOURS, DICE, STAIN, bodyOf, currentLook, dress, effectOf, fetchDice, fetchSymbols, resetLook, sampleRow, sixWide, setHolder, setLook, skinOf, startLook, wornBy } from './looks.js';
import { LETTERS, SIZES, currentLetters, currentSize, setLetters, setSize, startLetters } from './letters.js';
import { count, fate, fateName, luck } from './luck.js';
import { BACKDROPS, currentBackdrop, THEMES, coverScene, currentTheme, fit, impact, refreshLook, resetTheme, setAdvanced, setBackdrop, setHeat, setLively, setResting, setMood, setOutcome, setTheme, startThemes } from './themes.js';
import { createOdds } from './odds.js';
import { place } from './place.js';
import { USUAL, askTable, askWho, isSeating } from './seats.js';
import { outcome } from './rules.js';
import { createSound } from './sound.js';
import { neverZoom } from './steady.js';
import { addTick, allowTick, canTick, tick } from './tick.js';
import { METALS, PIPS, SIXES } from './symbols.js';
import { closeUp, drawDice, face, throwAgain, throwOnto, whirl } from './throw.js';
import { face as turnTo, watchPage } from './turn.js';
import { createUpdate, watchNews } from './update.js';
import { MANY, NORMAL, SINGLES, describe, flat, isBloodbath, isSingle, ownDice, plural, remark, signed, singleName, withSign } from './words.js';

const KEEP_KEY = 'trench-dice-keep', MODE_KEY = 'trench-dice-mode', PLAYERS_KEY = 'trench-dice-players', EFFECTS_KEY = 'trench-dice-effects', VIEW_KEY = 'trench-dice-view', VIEWS_KEY = 'trench-dice-views', SIDES_KEY = 'trench-dice-sides', SEATS_KEY = 'trench-dice-seats', SOUND_KEY = 'trench-dice-sound', TICK_KEY = 'trench-dice-tick', TUNE_KEY = 'trench-dice-tune', CLATTER_KEY = 'trench-dice-clatter', VOLUME_KEY = 'trench-dice-volume', D66_KEY = 'trench-dice-d66', SILENCED_KEY = 'trench-dice-silenced';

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

let bloody = false, deadly = false; // a Bloodbath, a DEADLY weapon: each adds a die, as in the advanced mode
let mod = 0;
let injury = 0;
let keepAfterRoll = true;
let rolling = false;
let throwing = null; // the roll in the air, when it asks for dice of its own
let advanced = false, diceFirst = false; // the view of whoever has the phone: see wearView
let sharing = 1; // how many players share the phone
let seating = { ...USUAL }; // where they sit, for each number of them
let player = 1; // who holds it now
let swapped = false; // player 1 is a Heretic
try { swapped = localStorage.getItem(SIDES_KEY) === 'swapped'; } catch { /* start from Faithful */ }
try { sharing = Object.hasOwn(USUAL, localStorage.getItem(PLAYERS_KEY)) ? Number(localStorage.getItem(PLAYERS_KEY)) : 1; } catch { /* start from one */ }
try {
  const saved = JSON.parse(localStorage.getItem(SEATS_KEY)) ?? {};
  for (const n of Object.keys(USUAL)) if (isSeating(saved[n], Number(n))) seating[n] = saved[n];
} catch { /* start from the usual ones */ }
// The view of each player; those who never chose have the first player's. MODE_KEY and VIEW_KEY are from when there was one for all.
const VIEWS = ['simple', 'chart', 'chances', 'dice'];
const views = {};
const viewOf = (n) => views[n] ?? views[1];
try {
  views[1] = localStorage.getItem(MODE_KEY) !== 'advanced' ? 'simple' : localStorage.getItem(VIEW_KEY) === 'dice' ? 'dice' : 'chart';
  for (const [n, view] of Object.entries(JSON.parse(localStorage.getItem(VIEWS_KEY)) ?? {})) if (VIEWS.includes(view)) views[n] = view;
} catch { /* start from the simple one */ }
views[1] ??= 'simple';
try { keepAfterRoll = localStorage.getItem(KEEP_KEY) !== 'no'; } catch { /* keep them */ }

/* Dice */

const solid = () => currentTheme().id !== 'glass'; // glass panes flicker instead of falling


let shown = null; // the last roll, or null before the first one
let waiting = false; // something was set since the last roll: the dice on screen are waiting to be thrown

let worn = null; // what `ownDice` says of the dice on screen: a Bloodbath and a DEADLY weapon have dice of their own
function wear(own) {
  worn = own ?? null;
  dress($('dice'), skinOf(own), effectOf(own));
}
function draw(values, own) {
  wear(own);
  drawDice($('dice'), values, solid());
  sound.ready(skinNow());
}

// Safari may leave a die clear when a picture on it arrives late.
const arrivedDice = (skin) => { if (skin === $('dice').dataset.skin || $('themes').open) redrawDice(); };
// Dozens may arrive one after the other: they are drawn together.
let arriving = 0;
function redrawDice() {
  arriving ||= setTimeout(() => {
    arriving = 0;
    if (!rolling) $('dice').replaceChildren(...$('dice').children);
    if ($('themes').open) for (const sample of $('themes').querySelectorAll('.sample')) if (sample.offsetParent) sample.replaceChildren(...sample.children);
  }, 150);
}

/* What they give off */

const effects = createEffects($('over-dice'), $('over-roll'));
const FALL = 150; // drops may fall this far below the part of the screen with the dice

const skinNow = () => ($('dice').classList.contains('bloody') ? 'blood' : $('dice').dataset.skin ?? 'bone');

function found() {
  const sky = place($('sky'));
  const full = bodyOf(skinNow());
  return [...$('dice').children].filter((die) => !die.classList.contains('out')).map((die) => {
    const { left, top, width, height } = place(die), large = parseFloat(die.style.scale) || 1;
    return { left: left - sky.left + (parseFloat(die.style.translate) || 0) - width * (large - 1) / 2, six: die.dataset.value === '6' && $('dice').dataset.six, wide: sixWide($('dice')), top: top - sky.top - height * (large - 1) / 2, width: width * large, height: height * large, full, tilt: parseFloat(die.style.transform.split('rotate(')[1]) || 0 };
  });
}
const spread = () => [$('sky').offsetWidth, $('sky').offsetHeight + FALL];

function giveOff() {
  if (!rolling) closeUp($('dice'), shown && !$('result').classList.contains('idle'));
  if (!rolling) effects.rest(skinNow(), found(), spread(), effectOf(worn));
}

function bleedButton(bloodbath) {
  const ground = $('ground'), { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = $('roll');
  effects.bleed(bloodbath && { left, width, bottom: top + height - (currentTheme().id === 'plain' ? 1 : 9) }, [ground.offsetWidth, ground.offsetHeight]);
}

// Two dice with nothing added are plain to see: words only when there is more to say.
const BLANK = '\u00a0'; // an empty line, so nothing moves when the words come
const isPlain = ({ base, mod, injury = 0 }) => base === NORMAL && !mod && !injury;
// What was thrown, under what came of it.
function tell(result) {
  const by = result.mod ? `, ${signed(result.mod)}` : '';
  const [before, after = ''] = isPlain(result) ? [''] : by ? describe(result).split(by) : [describe(result)];
  $('made').replaceChildren(before, by, after);
}

// The colour of a result, on everything that tells it: see outcome.css.
function tinge(tone) {
  if (tone) $('screen').dataset.came = tone;
  else delete $('screen').dataset.came;
  setOutcome(tone);
}

// Expects the dice to be drawn already, so the discarded ones can fade out.
function showResult(result) {
  const { kept, total } = result;
  shown = result;
  $('result').classList.remove('idle');
  tinge(null);
  [...$('dice').children].forEach((die, i) => die.classList.toggle('out', !kept.includes(i)));
  $('total').textContent = total;
  tell(result);
  const odd = fate(result);
  $('fate').hidden = !odd;
  $('fate').className = `fate ${odd?.verdict ?? ''}`;
  if (odd) {
    $('fate').firstElementChild.textContent = `${fateName(odd)}, chance of ${odd.goal}+:`;
    $('fate').lastElementChild.textContent = percent(odd.p);
  }
  if (advanced) {
    const { name, tone } = outcome(result.kind, total);
    $('verdict').textContent = name;
    tinge(tone);
    expert.land(result);
  }
  giveOff();
}

function showIdle() {
  tinge(null);
  const next = plan();
  const count = next.base + Math.abs(mod);
  draw(Array(count).fill(6), waiting ? ownDice(next) : null);
  $('total').textContent = '';
  $('made').textContent = !waiting ? 'Set your dice, then roll'
    : next.base === NORMAL ? `${count} dice ready` : `${describe({ ...next, mod: 0, injury: 0 })} ready`;
  $('result').classList.add('idle');
  giveOff();
}

// The dice the next roll will throw, faded, so the background shows its odds without an old result over them.
function showPlan() {
  tinge(null);
  const { base: used, mod: dice, injury: shift } = expert.plan();
  const count = used + Math.abs(dice);
  draw(Array(count).fill(6), expert.dice);
  $('total').textContent = '';
  $('verdict').textContent = '';
  $('made').textContent = isPlain(expert.plan()) ? BLANK : `${count} dice`
    + (dice ? `, keep ${used} ${dice > 0 ? 'highest' : 'lowest'}` : '')
    + (shift ? `, then ${flat(shift)}` : '');
  $('result').classList.add('idle');
  giveOff();
}

function redraw() {
  if (advanced ? !expert.landed : waiting || !shown) return advanced ? showPlan() : showIdle();
  draw(shown.dice, ownDice(shown));
  showResult(shown);
}

/* Next roll */

const drawOdds = createOdds($('odds'), stepInjury);
const expert = createAdvanced(() => {
  if (!rolling) showPlan();
  showNext();
});

// What the next roll of the simple mode will be. `deadly` is only there when it is true, like in the log.
const plan = () => ({ base: NORMAL + bloody + deadly, mod, injury, ...(deadly && { deadly }) });

function showOdds(open) {
  $('odds').hidden = !open;
  if (open) drawOdds(plan());
}

function showNext() {
  if (!$('odds').hidden) drawOdds(plan());
  if (advanced) return showControls(expert.plan().mod, throwing ? ownDice(throwing) : expert.dice);
  const { base } = plan(), count = base + Math.abs(mod);
  const lit = base === NORMAL && throwing || plan(); // stays red or cold until the dice have landed
  showControls(mod, ownDice(lit));
  $('bloodbath').setAttribute('aria-pressed', isBloodbath(lit));
  $('deadly').setAttribute('aria-pressed', !!lit.deadly);
  $('cost').hidden = !bloody;
  $('next').textContent = isPlain(plan()) ? BLANK : `Roll ${count} dice`
    + (mod === 0 ? '' : `, keep ${base} ${mod > 0 ? 'highest' : 'lowest'}`)
    + (injury === 0 ? '' : `, then ${flat(injury)}`);
  $('injury').innerHTML = withSign(flat(injury));
  $('injury-zero').hidden = !injury;
  $('injury-minus').disabled = injury <= INJURY.min;
  $('injury-plus').disabled = injury >= INJURY.max;
}

// The part shared by both modes: the counter, the button, the red of a Bloodbath and the cold light of a DEADLY weapon.
function showControls(dice, own) {
  const bloodbath = own === 'blood';
  $('mod').textContent = dice ? signed(dice) : '+0D';
  $('mod-zero').hidden = $('made-zero').hidden = $('set').hidden = !dice;
  $('set').innerHTML = dice ? withSign(signed(dice)) : ''; // on Roll itself: what it will throw is never taken for what was thrown
  $('minus').disabled = $('side-minus').disabled = dice <= -MAX_MOD;
  $('plus').disabled = $('side-plus').disabled = dice >= MAX_MOD;
  setHeat(dice / MAX_MOD);
  $('screen').classList.toggle('bloodbath', bloodbath);
  $('screen').classList.toggle('deadly', own === 'deadly');
  $('roll').querySelector('b').textContent = { blood: 'Bloodbath', deadly: 'Deadly' }[own] ?? 'Roll';
  setMood(own);
  if (advanced) expert.show();
  bleedButton(bloodbath);
}

function setInjury(bath, weapon) {
  bloody = bath;
  deadly = weapon;
  if (!bloody && !deadly) injury = 0;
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
  if (rolling) return;
  waiting = true; // the dice on screen are the ones about to be thrown, also back at 0: the last roll is over
  redraw();
}

let landed = -Infinity; // when the last dice stopped
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Holding Roll down keeps the dice whirling; they are thrown, and their values drawn, when it is let go.
const HOLD_MS = 260; // a tap is shorter
let pressing = 0, finger = null, stopWhirl = null, stopShake = null, held = false;

function startWhirl() {
  if (rolling || single || calm.matches) return;
  openPanel(null);
  showOdds(false);
  held = rolling = true;
  if (advanced) expert.clear(); // the chart leaves the last roll for the next one
  showNext();
  tinge(null);
  $('result').classList.remove('idle');
  $('screen').classList.add('rolling');
  effects.rest('', [], spread());
  const next = advanced ? expert.plan() : plan();
  wear(ownDice(next));
  stopWhirl = whirl($('dice'), next.base + Math.abs(next.mod), solid());
  stopShake = sound.shake(skinNow());
}

// `thrown` is false when something interrupts the press, such as a call: nothing is rolled then.
function letGo(thrown) {
  clearTimeout(pressing);
  if (!stopWhirl) return;
  stopWhirl();
  stopShake();
  stopWhirl = null;
  rolling = false;
  if (thrown) return throwDice(true);
  $('screen').classList.remove('rolling');
  redraw();
}

async function throwDice(whirled) {
  if (rolling || single) return;
  closeSingle();
  openPanel(null);
  showOdds(false); // the dice land where the chart is
  const next = advanced ? expert.plan() : plan();
  const result = { ...roll(next), ...(advanced && { kind: next.kind }), ...('deadly' in next && { deadly: next.deadly }), ...whose() };
  log.add(result); // saved before the animation, so closing the app can't lose it
  $('warning').hidden = log.saved;
  const own = ownDice(result);
  waiting = false;
  throwing = own && result;
  sound.ready(skinNow());
  tinge(null);
  if (advanced) {
    expert.launch(next, keepAfterRoll);
    $('result').classList.remove('idle');
    showNext();
  } else {
    if (!keepAfterRoll) mod = 0;
    setInjury(false, false); // these last one roll
  }

  $('spoken').textContent = '';
  if (calm.matches) {
    draw(result.dice, own);
    sound.land(skinNow(), result.dice.length);
  } else {
    rolling = true;
    $('screen').classList.add('rolling');
    wear(own);
    effects.rest('', [], spread());
    await throwOnto($('dice'), result.dice, {
      solid: solid(),
      whirled,
      onImpact() {
        impact();
        tick(25);
        effects.burst(skinNow(), found(), spread(), effectOf(worn));
      },
      onLand: () => sound.land(skinNow(), result.dice.length),
    });
    $('screen').classList.remove('rolling');
    rolling = false;
  }
  if ($('themes').open) showThemes(); // opened during the throw, when nothing could be picked
  landed = performance.now();
  throwing = null;
  showNext();

  showResult(result);
  if (advanced && outcome(result.kind, result.total).name === 'Out of Action') sound.say('out');
  else if (result.kept.every((i) => result.dice[i] === 1)) sound.say('ones'); // the worst there is
  showLuck(); // only now, or it would give the result away
  const { dice, kept, total } = result;
  const injuryText = result.injury ? ` Injury modifier ${flat(result.injury)}.` : '';
  const keptText = dice.length > kept.length ? ` Kept ${kept.map((i) => dice[i]).join(', ')}.` : '';
  const verdict = advanced ? ` ${outcome(result.kind, total).name}.` : '';
  const odd = fate(result), lucky = odd ? ` ${fateName(odd)}, chance of ${odd.goal} or more: ${percent(odd.p)}.` : '';
  $('spoken').textContent = `Total ${total}.${verdict}${lucky} Rolled ${dice.join(', ')}.${keptText}${injuryText}`;
}

/* A single D6, or several, or the two of a D66: for a charge, a roll-off, the tables of a campaign. It lies over the screen and leaves the next roll and the last one alone. */

let casting = 0; // counts the throws, so that an old one can't write over a new one
let single = false; // in the air
const LEARNT = 2; // after so many D66 there is no need to say how to roll one
let sixties = 0;
try { sixties = Number(localStorage.getItem(D66_KEY)) || 0; } catch { /* say it */ }

let several = 1; // how many D6 the next throw is made of
let cast = null; // the last throw, while it is on screen

async function throwSingle(die = 'D6', count = SINGLES[die].base) {
  if (rolling || single) return;
  openPanel(null);
  showOdds(false);
  several = die === 'D6' ? count : 1;
  const thrown = roll({ base: count });
  const result = { ...thrown, total: SINGLES[die].read(thrown.dice), kind: 'die', die, ...whose() };
  log.add(result);
  $('warning').hidden = log.saved;
  const mine = ++casting, box = laySingle(die, count);
  if (die === 'D66' && sixties < LEARNT) {
    sixties++;
    try { localStorage.setItem(D66_KEY, sixties); } catch { /* lasts until closing */ }
  }
  const { skin } = currentLook(), shown = result.dice;
  const land = () => sound.land(skin, shown.length);
  if (calm.matches) {
    drawDice(box, shown, solid());
    land();
  } else {
    single = true;
    await throwOnto(box, shown, { solid: solid(), onImpact: impact, onLand: land });
    if (mine !== casting) return;
    single = false;
  }
  tellSingle(result);
}

// Room for the dice, with nothing said yet.
function laySingle(die, count) {
  const box = $('single-die'), { skin, effect } = currentLook();
  cast = null;
  $('single').hidden = false;
  $('single').classList.remove('idle');
  $('single-total').textContent = $('single-half').textContent = $('spoken').textContent = '';
  $('single-hint').hidden = true;
  $('pool').hidden = die === 'D66';
  $('single-places').hidden = die !== 'D66';
  $('throw').firstElementChild.textContent = `Roll ${count > 1 ? count : ''}D6`;
  $('fewer').disabled = count === 1;
  $('further').disabled = count === MANY;
  sizeSingle(count);
  dress(box, skin, effect);
  return box;
}

function tellSingle(result) {
  const { die, dice, total } = result, many = die === 'D6' && dice.length > 1;
  cast = result;
  $('single-total').textContent = total;
  // The two of a D66 have their names under them. Some rules want only the best or the worst of several.
  const note = many ? `Highest ${Math.max(...dice)}, lowest ${Math.min(...dice)}` : die === 'D6' ? remark(result) : '';
  $('single-half').textContent = note;
  $('single-hint').textContent = many ? 'Tap a die to roll it again' : 'Hold the D6 button to roll a D66';
  $('single-hint').hidden = !many && (die !== 'D6' || sixties >= LEARNT);
  if (many) [...$('single-die').children].forEach((one, i) => {
    Object.assign(one, { role: 'button', tabIndex: 0, ariaLabel: `Die ${i + 1}: ${dice[i]}. Roll it again` });
  });
  $('spoken').textContent = [`${singleName(result)}: ${total}`, note].filter(Boolean).join('. ');
  showLuck();
}

// Another number of dice: they wait, blank, to be thrown.
function setSeveral(count) {
  if (rolling || single || count < 1 || count > MANY) return;
  casting++;
  several = count;
  const box = laySingle('D6', count);
  $('single').classList.add('idle');
  drawDice(box, Array(count).fill(6), solid());
  $('spoken').textContent = `${count > 1 ? count : ''}D6 ready`; // on screen the button says it
}

// One of several, thrown again: it is another line of the log, and the first one stays.
async function throwOne(i) {
  if (rolling || single || !cast || cast.dice.length < 2 || cast.die !== 'D6') return;
  const { at, again, ...before } = cast, dice = before.dice.with(i, rollDice(1)[0]);
  const result = { ...before, dice, total: SINGLES.D6.read(dice), again: i };
  log.add(result);
  $('warning').hidden = log.saved;
  const mine = ++casting, box = $('single-die');
  single = true;
  $('single-total').textContent = $('single-half').textContent = '';
  if (calm.matches) drawDice(box, dice, solid());
  else await throwAgain(box, i, dice[i], solid());
  if (mine !== casting) return;
  sound.land(currentLook().skin, 1);
  single = false;
  tellSingle(result);
}
$('throw').onclick = () => throwSingle('D6', several);
$('fewer').onclick = () => setSeveral(several - 1);
$('further').onclick = () => setSeveral(several + 1);
const dieAt = (target) => [...$('single-die').children].indexOf(target.closest('.die'));
$('single-die').addEventListener('pointerup', ({ target, button }) => { if (!button) throwOne(dieAt(target)); });
$('single-die').addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  throwOne(dieAt(event.target));
});

// As large as they fit: up to three in a row, then in two rows. On its side the phone has room for one row alone.
function sizeSingle(count = $('single-die').childElementCount) {
  const { offsetWidth: width, offsetHeight: height } = $('screen'), wide = width > height;
  const across = wide || count < 4 ? count : Math.ceil(count / 2), rows = Math.ceil(count / across), apart = count > 2 ? 22 : 32;
  const one = Math.floor(Math.min(count > 2 ? 108 : 124, (width - 44 - (across - 1) * apart) / across, (height * (wide ? 0.24 : 0.4) - (rows - 1) * apart) / rows));
  $('single').style.cssText = `height: ${height}px; --one: ${one}px; --apart: ${apart}px; --across: ${across}`; // over the controls too, below the bar
}

function closeSingle() {
  casting++;
  cast = null;
  single = false;
  $('single').hidden = true;
}

/* Two players */

// Two players are the two sides of the war; three or four are only numbered.
const sideName = (n) => SIDES[+((n === 2) !== swapped)];
const called = (n, among = sharing) => (among > 2 ? playerCalled(n) : sideName(n));
const whose = () => (sharing > 1 ? { player, ...(sharing === 2 && { side: sideName(player) }) } : {});
const playerName = (n) => log.current.names?.[n] ?? called(n);
let left = {}; // what each player had set when the phone went to the other side

const ownRolls = () => (sharing > 1 ? rollsOf(log.current.rolls, player) : log.current.rolls).filter((r) => !isSingle(r));
const lastRoll = () => ownRolls().at(-1) ?? null;

function showLuck() {
  const rolls = ownRolls();
  const [first, second] = $('luck').children;
  const { lucky, unlucky } = luck(rolls), found = lucky.length + unlucky.length ? count({ lucky, unlucky }) : ''; // nothing to say until there is one
  $('luck').hidden = sharing === 1 && !found;
  first.textContent = sharing > 1 ? playerName(player) : found;
  second.textContent = sharing > 1 ? found : `in ${plural(rolls.length, 'roll')}`;
}

function nameSides() {
  $('turn').setAttribute('aria-label', sharing > 2 ? 'Who is rolling?' : `Turn the screen to ${playerName(3 - player)}`);
  $('screen').dataset.name = playerName(player);
  $('sides').hidden = sharing !== 2;
  $('side-faithful').setAttribute('aria-pressed', sideName(player) === SIDES[0]);
  $('side-heretics').setAttribute('aria-pressed', sideName(player) === SIDES[1]);
}

// Each player finds the phone as they left it: their last roll and what they had set for the next one.
function passTo(next) {
  player = next;
  closeSingle();
  openPanel(null);
  showOdds(false);
  wearView();
  ({ bloody, deadly, mod, injury, waiting } = left[player]?.simple ?? { bloody: false, deadly: false, mod: 0, injury: 0, waiting: false });
  expert.restore(left[player]?.advanced);
  turnTo(seating[sharing][player - 1]);
  document.documentElement.classList.toggle('guest', player > 1); // the scene takes their light
  setHolder(player, sharing);
  $('turn').hidden = sharing === 1;
  $('turn').classList.toggle('ask', sharing > 2);
  nameSides();
  for (const button of $('players').children) button.setAttribute('aria-pressed', Number(button.textContent) === sharing);
  shown = lastRoll();
  redraw();
  showNext();
  showLuck();
  fit();
}

// The name of who gets the phone, large, while the screen turns.
let naming = 0;
function announce() {
  const { classList } = document.documentElement;
  classList.remove('passing');
  void $('screen').offsetWidth; // starts again after a quick second tap
  classList.add('passing');
  clearTimeout(naming);
  naming = setTimeout(() => classList.remove('passing'), 900);
}

const hold = () => { left[player] = { simple: { bloody, deadly, mod, injury, waiting }, advanced: expert.settings }; };
$('turn').onclick = async () => {
  if (rolling) return;
  let next = 3 - player;
  if (sharing > 2) {
    closeSingle();
    openPanel(null);
    next = await askWho({ seats: seating[sharing], now: player, name: playerName });
    if (!next || next === player) return;
  }
  hold();
  passTo(next);
  announce();
  $('spoken').textContent = playerName(player);
};
// Whoever has the phone picks their side, and the other gets the other one.
function takeSide(name) {
  if (name === sideName(player)) return;
  swapped = !swapped;
  try { localStorage.setItem(SIDES_KEY, swapped ? 'swapped' : 'usual'); } catch { /* lasts until closing */ }
  nameSides();
  showLuck();
}
$('side-faithful').onclick = () => takeSide(SIDES[0]);
$('side-heretics').onclick = () => takeSide(SIDES[1]);
function saveTable() {
  try {
    localStorage.setItem(PLAYERS_KEY, sharing);
    localStorage.setItem(SEATS_KEY, JSON.stringify(seating));
  } catch { /* lasts until closing */ }
}
function share(count, seats = seating) {
  const moved = count !== sharing;
  if (!moved && seats[count][player - 1] === seating[count][player - 1]) { // the screen stays as it is
    seating = seats;
    saveTable();
    nameSides();
    showLuck();
    return;
  }
  if (moved) left = {}; // another table: everyone starts afresh
  else hold();
  sharing = count;
  seating = seats;
  saveTable();
  passTo(moved ? 1 : player);
  fetchDice(arrivedDice);
  fetchSymbols(redrawDice);
}
// One and two need no questions. For three or four, and for a second tap, it matters who sits where.
for (const button of $('players').children) {
  button.onclick = () => {
    if (rolling) return;
    const count = Number(button.textContent), again = count === sharing;
    if (!again) share(count);
    if (count > 2 || (again && count > 1)) {
      openPanel(null);
      askNames(log.current);
    }
  };
}

/* Log */

const book = createBook({
  log, ask, startOver,
  playing: () => sharing,
  name: playerName,
  rename: askNames,
});
const showLog = () => book.open();

// Empty fields leave the names of the sides, or the numbers. An earlier game, of `count` players, only has its names to change.
async function askNames(game, count = sharing) {
  const now = game.id === log.current.id;
  const answer = await askTable(now ? { count: Math.max(2, sharing), names: game.names, seating, called } : { count, names: game.names, called: (n) => sideOf(game.rolls, n) });
  if (!answer) return;
  log.rename(game.id, { ...game.names, ...answer.names });
  $('warning').hidden = log.saved;
  if (now) share(answer.count, answer.seating);
}
$('names-no').onclick = () => $('names').close();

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
  if (!$('sizer').hidden) sizing(false);
  coverScene(true);
  effects.cover(true);
  $(id).showModal();
  $(id).addEventListener('close', () => { coverScene(false); effects.cover(false); }, { once: true });
}

/* Small panels under the top bar: they close on any tap outside, which still counts as a tap. */

const panels = { 'open-menu': 'menu', bloodbath: 'options' };

function openPanel(opener) {
  for (const [button, panel] of Object.entries(panels)) {
    $(panel).hidden = button !== opener;
    if ($(button).hasAttribute('aria-expanded')) $(button).setAttribute('aria-expanded', button === opener);
  }
}

let closing = false; // this tap closed a panel
document.addEventListener('pointerdown', ({ target }) => {
  // A tap anywhere puts the D6 away, once it has been seen; one on several dice throws them again.
  if (!single && !target.closest('#d6, #pool') && !(cast?.dice.length > 1 && cast.die === 'D6' && target.closest('#single-die .die'))) closeSingle();
  const outside = !target.closest('.panel') && !target.closest('.bar button');
  closing = outside && Object.values(panels).some((panel) => !$(panel).hidden);
  if (outside) openPanel(null);
});
document.addEventListener('keydown', ({ key }) => {
  if (key !== 'Escape') return;
  if (!$('single').hidden) return closeSingle();
  const open = Object.keys(panels).find((button) => !$(panels[button]).hidden);
  openPanel(null);
  if (open) $(open).focus();
  else showOdds(false);
});

// In the advanced mode the background is the chart: a tap on a bar reads its odds.
$('sky').addEventListener('pointerdown', (event) => {
  const { target } = event;
  if (viewOf(player) !== 'chart' || rolling || !$('menu').hidden || target.closest('button, .panel, .single')) return;
  const idle = !expert.landed;
  $('made').textContent = expert.pick(event) || '';
  if (!$('made').textContent) {
    if (idle) showPlan();
    else tell(shown);
  }
});

// A tap rolls a D6. Holding it down rolls a D66.
let holding = 0, heldDown = false;
$('d6').onpointerdown = (event) => {
  heldDown = false;
  clearTimeout(holding);
  if (event.button || rolling || single) return;
  holding = setTimeout(() => {
    heldDown = true;
    throwSingle('D66');
  }, HOLD_MS);
};
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => {
  clearTimeout(holding);
  setTimeout(() => { heldDown = false; }, 50); // after the click, if there is one
});
$('d6').oncontextmenu = (event) => event.preventDefault();
$('d6').onclick = () => {
  if (!heldDown) throwSingle(); // the click that ends a long press is not a roll
  heldDown = false;
};
$('d6').onkeydown = ({ key }) => { if (key === 'ArrowDown') throwSingle('D66'); };
addEventListener('resize', () => sizeSingle());
$('open-menu').onclick = () => openPanel($('menu').hidden ? 'open-menu' : null);
// Plain switches: one tap on, one tap off, and both can be on. Switching on also offers the injury modifier.
function toggle(bath, weapon) {
  if (rolling) return;
  const on = bath > bloody || weapon > deadly;
  if (on) mod = 0; // three dice, or four with both, whatever was set before
  setInjury(bath, weapon);
  waiting = true;
  openPanel(on ? 'bloodbath' : null);
  redraw();
}
$('bloodbath').onclick = () => {
  if (!bloody && !rolling) sound.say('bloodbath');
  toggle(!bloody, deadly);
};
$('frenzy').addEventListener('click', () => { if ($('frenzy').getAttribute('aria-pressed') === 'true') sound.say('bloodbath'); }); // the one of the advanced mode
$('deadly').onclick = () => toggle(bloody, !deadly);
$('injury-zero').onclick = () => stepInjury(-injury);
$('injury-minus').onclick = () => stepInjury(-1);
$('injury-plus').onclick = () => stepInjury(1);

const showKeep = () => $('keep').setAttribute('aria-checked', keepAfterRoll);
$('keep').onclick = () => {
  keepAfterRoll = !keepAfterRoll;
  showKeep();
  try { localStorage.setItem(KEEP_KEY, keepAfterRoll ? 'yes' : 'no'); } catch { /* lasts until closing */ }
};

let lively = true; // everything that moves only to be looked at; the dice tumble either way. `Battery saver` stops it
try { lively = localStorage.getItem(EFFECTS_KEY) !== 'no'; } catch { /* start with them */ }
function showLively() {
  $('saver').setAttribute('aria-checked', !lively);
  document.documentElement.classList.toggle('still', !lively);
  effects.allow(lively);
  setLively(lively);
}
const sound = createSound();
let loud = false; // a phone that starts to play by itself would be a nuisance at the table
try { loud = localStorage.getItem(SOUND_KEY) === 'yes'; } catch { /* start without */ }
function showSound(tapped) {
  $('sound').setAttribute('aria-checked', loud);
  $('volume-row').hidden = $('tunes').hidden = !loud;
  sound.allowMusic(loud, tapped);
}
function setTune(tune, tapped) {
  for (const one of ['trench', 'battle']) $(`tune-${one}`).setAttribute('aria-pressed', one === tune);
  sound.setTune(tune, tapped);
}
for (const one of ['trench', 'battle']) {
  $(`tune-${one}`).onclick = () => {
    setTune(one, true);
    try { localStorage.setItem(TUNE_KEY, one); } catch { /* lasts until closing */ }
  };
}
let volume = 50;
try { volume = Number(localStorage.getItem(VOLUME_KEY)) || 50; } catch { /* start half way */ }
function showVolume() {
  $('volume').value = volume;
  $('volume').style.setProperty('--at', `${(volume - 5) / 0.95}%`);
  sound.setVolume(volume / 100);
}
$('volume').oninput = () => {
  volume = Number($('volume').value);
  showVolume();
  try { localStorage.setItem(VOLUME_KEY, volume); } catch { /* lasts until closing */ }
};
let clatter = false;
try { clatter = localStorage.getItem(CLATTER_KEY) === 'yes'; } catch { /* start without */ }
function showClatter(tapped) {
  $('clatter').setAttribute('aria-checked', clatter);
  sound.allowDice(clatter, tapped, skinNow());
}
function setClatter(on) {
  clatter = on;
  showClatter(true);
  try { localStorage.setItem(CLATTER_KEY, clatter ? 'yes' : 'no'); } catch { /* lasts until closing */ }
}
function setSound(on) {
  loud = on;
  showSound(true);
  try { localStorage.setItem(SOUND_KEY, loud ? 'yes' : 'no'); } catch { /* lasts until closing */ }
}
let ticking = false; // on trial: only for who asks for it
try { ticking = canTick && localStorage.getItem(TICK_KEY) === 'yes'; } catch { /* start without */ }
function showTicking() {
  $('ticking').hidden = !canTick;
  $('ticking').setAttribute('aria-checked', ticking);
  allowTick(ticking);
}
function setTicking(on) {
  ticking = on;
  showTicking();
  tick(25);
  try { localStorage.setItem(TICK_KEY, ticking ? 'yes' : 'no'); } catch { /* lasts until closing */ }
}
// What `Battery saver` has switched off and will switch on again, unless it is picked by hand in the meantime.
let silenced = [];
try { silenced = (localStorage.getItem(SILENCED_KEY) ?? '').split(' ').filter(Boolean); } catch { /* nothing */ }
function silence(list) {
  silenced = list;
  try { localStorage.setItem(SILENCED_KEY, silenced.join(' ')); } catch { /* lasts until closing */ }
}
$('ticking').onclick = () => { silence(silenced.filter((one) => one !== 'tick')); setTicking(!ticking); };
$('clatter').onclick = () => { silence(silenced.filter((one) => one !== 'dice')); setClatter(!clatter); };
$('sound').onclick = () => { silence(silenced.filter((one) => one !== 'music')); setSound(!loud); };

$('saver').onclick = () => {
  lively = !lively;
  showLively();
  if (lively) {
    if (silenced.includes('music')) setSound(true);
    if (silenced.includes('dice')) setClatter(true);
    if (silenced.includes('tick')) setTicking(true);
    silence([]);
  } else {
    silence([loud && 'music', clatter && 'dice', ticking && 'tick'].filter(Boolean));
    if (loud) setSound(false);
    if (clatter) setClatter(false);
    if (ticking) setTicking(false);
  }
  try { localStorage.setItem(EFFECTS_KEY, lively ? 'yes' : 'no'); } catch { /* lasts until closing */ }
};

// Whoever has the phone picks their view: the simple one, or the advanced mode with the chart, the odds compared or the dice first.
function wearView() {
  const view = viewOf(player);
  advanced = view !== 'simple';
  diceFirst = view === 'dice';
  document.documentElement.classList.toggle('dice-first', diceFirst);
  document.documentElement.classList.toggle('compared', view === 'chances');
  document.documentElement.classList.toggle('charted', view === 'chart');
  for (const name of VIEWS) $(`view-${name}`).setAttribute('aria-pressed', name === view);
  $('view-of').textContent = sharing > 1 ? 'Your view' : 'View';
  setAdvanced(advanced);
}
function setView(view) {
  if (rolling || view === viewOf(player)) return;
  const before = advanced;
  views[player] = view;
  try { localStorage.setItem(VIEWS_KEY, JSON.stringify(views)); } catch { /* lasts until closing */ }
  openPanel(null);
  showOdds(false);
  wearView();
  if (advanced !== before) {
    waiting = !advanced && (!!mod || bloody || deadly);
    expert.clear();
    redraw();
  } else {
    expert.unpick();
    if (expert.landed) tell(shown);
    else showPlan();
  }
  fit();
  showNext();
}
for (const name of VIEWS) $(`view-${name}`).onclick = () => setView(name);

/* Themes */

// One shelf at a time.
let shelf = null;
function showShelf(name) {
  shelf = name;
  for (const part of $('themes').querySelectorAll('.pages > [data-shelf]')) part.hidden = !part.dataset.shelf.split(' ').includes(name);
  for (const button of $('shelves').children) button.setAttribute('aria-pressed', button.dataset.shelf === name);
  if (name === 'symbols') fetchSymbols(redrawDice, true);
  playEffects();
}
for (const button of $('shelves').children) {
  button.onclick = () => {
    showShelf(button.dataset.shelf);
    $('themes').querySelector('.pages').scrollTop = 0;
  };
}

// Which dice are being picked: those of every roll, or 'blood' and 'deadly' for the ones of a Bloodbath and of a DEADLY weapon.
let aim = null;
const AIMS = { 'aim-rolls': null, 'aim-blood': 'blood', 'aim-deadly': 'deadly' };
function showAim() {
  for (const [id, own] of Object.entries(AIMS)) $(id).setAttribute('aria-pressed', own === aim);
  $('whose').textContent = aim ? { blood: 'Bloodbath dice', deadly: 'Deadly dice' }[aim] : sharing > 1 ? `Dice for ${playerName(player)}` : 'Dice';
  $('whose-effect').textContent = aim ? { blood: 'Bloodbath effect', deadly: 'Deadly effect' }[aim] : sharing > 1 ? `Effect for ${playerName(player)}` : 'Effect';
}
for (const [id, own] of Object.entries(AIMS)) $(id).onclick = () => { aim = own; showSkins(); };

// The dice and the lettering as they are now, always in sight while choosing.
function sampleOf(value) {
  const sample = el('div', { className: 'sample' });
  dress(sample, skinOf(aim), effectOf(aim));
  sample.innerHTML = face(value, { ...currentLook(), ...wornBy(sample) });
  return sample;
}
function showWorn() {
  $('worn').replaceChildren(sampleOf(5), sampleOf(6), el('b', { textContent: '11' }));
  $('choices').querySelector('.plain-preview div')?.replaceChildren(sampleOf(5), sampleOf(6));
}

function showThemes() {
  $('choices').replaceChildren(...THEMES.map((theme) => {
    const choice = el('button', { type: 'button', className: 'choice' },
      theme.id === 'plain'
        ? el('div', { className: 'preview plain-preview' }, el('b', { textContent: '11' }), el('div'), el('i'))
        : el('img', { className: 'preview', src: `previews/${theme.id}.jpg`, alt: '', width: 195, height: 390 }),
      el('span', { textContent: theme.name }));
    choice.setAttribute('aria-pressed', theme === currentTheme());
    choice.disabled = rolling;
    choice.onclick = () => {
      setTheme(theme.id);
      redraw();
      showNext();
      showThemes(); // the list stays open: closing it is up to the player
    };
    return choice;
  }));
  $('backdrops').replaceChildren(...BACKDROPS.map(({ id, name }) => {
    const choice = el('button', { type: 'button', className: 'choice' },
      el('img', { className: 'preview', src: `previews/behind-${id}.jpg`, alt: '', width: 195, height: 390 }), el('span', { textContent: name }));
    choice.setAttribute('aria-pressed', id === currentBackdrop().id);
    choice.disabled = rolling;
    choice.onclick = () => { setBackdrop(id); showThemes(); };
    return choice;
  }));
  $('theme-colours').replaceChildren(...(currentTheme().id === 'plain' ? [colourRow('screen'), colourRow('button')] : []));
  showSkins();
  showLetters();
}

// Each one written in its own letters.
function showLetters() {
  $('letters').replaceChildren(...LETTERS.map(({ id, name }) => {
    const choice = el('button', { type: 'button' }, el('span', { textContent: name }), el('b', { textContent: '7 12' }));
    choice.dataset.letters = id;
    choice.setAttribute('aria-pressed', id === currentLetters());
    choice.onclick = () => {
      setLetters(id);
      showLetters();
      document.fonts.ready.then(() => { fit(); showNext(); });
    };
    return choice;
  }));
  showSize();
}

// The size of the text is picked on the main screen, in place of Roll, where it shows at once.
function showSize() {
  $('type').textContent = $('size-now').textContent = `${currentSize()}%`;
  $('type-less').disabled = currentSize() <= SIZES.min;
  $('type-more').disabled = currentSize() >= SIZES.max;
}
function sizing(on) {
  if (on) { // nothing else moves
    const { marginTop, marginBottom } = getComputedStyle($('roll'));
    Object.assign($('sizer').style, { height: `${$('roll').offsetHeight}px`, marginTop, marginBottom });
  }
  $('sizer').hidden = !on;
  $('roll').hidden = on;
}
$('open-size').onclick = () => { $('themes').close(); sizing(true); $('type-more').focus({ preventScroll: true }); };
$('close-size').onclick = () => { sizing(false); $('roll').focus({ preventScroll: true }); };
for (const [id, by] of [['type-less', -SIZES.step], ['type-more', SIZES.step]]) $(id).onclick = () => {
  setSize(currentSize() + by);
  showSize();
  fit();
  showNext();
};

function showSkins() {
  showAim();
  showWorn();
  showDice();
  $('dice-colours').replaceChildren(...(skinOf(aim) === 'plain' ? [colourRow('dice')] : []));
  $('stain').replaceChildren(colourRow('stain'));
  showSymbols();
  showEffects();
}

// Every effect on the dice it is for, moving as it will.
const playing = EFFECTS.map(({ id }) => { // made once, and used again whatever the dice
  const canvas = el('canvas', { className: 'gives' });
  return Object.assign(createEffects(canvas), { canvas, id });
});
function showEffects() {
  const now = effectOf(aim), skin = skinOf(aim);
  $('effects').replaceChildren(...EFFECTS.map(({ id, name }, i) => {
    const sample = el('div', { className: 'sample' });
    dress(sample, skin, id);
    sample.innerHTML = face(5, { ...currentLook(), ...wornBy(sample) });
    sample.append(playing[i].canvas);
    playing[i].skin = skin;
    const choice = el('button', { type: 'button', className: 'skin' }, sample, el('span', { textContent: name }));
    choice.setAttribute('aria-pressed', id === now);
    choice.disabled = rolling;
    choice.onclick = () => {
      setLook({ [{ blood: 'bathEffect', deadly: 'weaponEffect' }[aim] ?? 'effect']: id });
      redraw();
      showSkins();
    };
    return choice;
  }));
  playEffects();
}
// They only move while they are in sight.
function playEffects() {
  const seen = shelf === 'effects' && $('themes').open;
  $('effects-off').hidden = lively;
  for (const layer of playing) {
    layer.allow(lively && seen);
    // As in dice.css: the picture goes 10 px beyond the sample at the sides, 46 above and 24 below.
    layer.rest(layer.skin, seen ? [{ left: 10, top: 46, width: 52, height: 52, full: bodyOf(layer.skin), tilt: 0 }] : [], [72, 122], layer.id);
  }
}
$('themes').addEventListener('close', playEffects);

// All the dice, each with the symbols picked below.
function showDice() {
  const skin = skinOf(aim);
  $('skins').replaceChildren(...DICE.map(({ id, name }) => {
    const sample = el('div', { className: 'sample' });
    dress(sample, id);
    sample.style.setProperty('--at', sampleRow(id));
    sample.innerHTML = face(5, { ...currentLook(), ...wornBy(sample) });
    const choice = el('button', { type: 'button', className: 'skin' }, sample, el('span', { textContent: name }));
    choice.setAttribute('aria-pressed', id === skin);
    choice.disabled = rolling;
    choice.onclick = () => {
      setLook({ [{ blood: 'bath', deadly: 'weapon' }[aim] ?? 'skin']: id });
      sound.sample(id);
      fetchSymbols(redrawDice);
      fetchDice(arrivedDice);
      refreshLook();
      redraw();
      showSkins();
    };
    return choice;
  }));
}

// The dots and the six, cut into the dice picked above. The list stays open, as there are two things to choose.
function showSymbols() {
  const look = currentLook();
  const list = (all, part, value) => all.map(({ id, name }) => {
    const sample = el('div', { className: 'sample' });
    dress(sample, skinOf(aim), 'none');
    sample.innerHTML = face(value, { ...look, [part]: id, ...wornBy(sample) });
    const choice = el('button', { type: 'button', className: 'skin' }, sample, el('span', { textContent: name }));
    choice.setAttribute('aria-pressed', id === look[part]);
    choice.disabled = rolling;
    choice.onclick = () => {
      setLook({ [part]: id });
      fetchSymbols(redrawDice);
      redraw();
      showWorn();
      showDice();
      showSymbols();
    };
    return choice;
  });
  $('pips').replaceChildren(...list(PIPS, 'pips', 5));
  $('sixes').replaceChildren(...list(SIXES, 'six', 6));
}

// Ready colours plus the phone's own colour picker.
function colourRow(part) {
  const { name, swatches } = part === 'stain' ? STAIN : COLOURS[part], was = currentLook()[part];
  const input = el('input', { type: 'color', value: was[0] === '#' ? was : swatches[0] });
  input.setAttribute('aria-label', `${name}: any colour`);
  const custom = el('label', { className: 'custom' }, input);
  const buttons = swatches.map((colour) => {
    const swatch = el('button', { type: 'button', className: 'swatch', onclick: () => pick(colour) });
    swatch.style.setProperty('--swatch', colour);
    swatch.setAttribute('aria-label', `${name} ${colour}`);
    return swatch;
  });
  const own = part === 'stain' && el('button', { type: 'button', className: 'as-made', textContent: 'As made', onclick: () => pick('own') });
  const metals = part !== 'stain' ? [] : METALS.map(({ id, name: called, tones }) => {
    const metal = el('button', { type: 'button', className: 'metal', textContent: called, onclick: () => pick(id) });
    metal.style.setProperty('--swatch', `linear-gradient(135deg, ${tones[2]}, ${tones[3]} 32%, ${tones[2]} 46%, ${tones[1]} 72%, ${tones[2]})`);
    return metal;
  });
  const mark = () => {
    const now = currentLook()[part];
    metals.forEach((b, i) => b.setAttribute('aria-pressed', METALS[i].id === now));
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', swatches[i] === now));
    if (own) own.setAttribute('aria-pressed', now === 'own');
    custom.classList.toggle('on', now[0] === '#' && !swatches.includes(now));
  };
  const pick = (colour) => {
    setLook({ [part]: colour });
    if (colour[0] === '#') input.value = colour;
    refreshLook();
    mark();
    if (part !== 'dice' && part !== 'stain') return;
    showDice();
    showWorn();
    showSymbols(); // light symbols on a dark colour and the other way round
    showEffects();
    fetchSymbols(redrawDice, part === 'stain');
    if (!rolling) redraw();
  };
  input.oninput = () => pick(input.value);
  mark();
  return el('fieldset', {}, el('legend', { textContent: name }), el('div', { className: 'swatches' }, ...(own ? [own] : []), ...metals, ...buttons, custom));
}

$('yes').onclick = () => $('confirm').close('yes');
$('no').onclick = () => $('confirm').close('no');
$('minus').onclick = () => step(-1);
$('plus').onclick = () => step(1);
// In the Dice view the two halves of the screen are the buttons. They are so large that a hand may brush them:
// they wait a second after a roll, or the result would vanish, and the tap that closes the menu does nothing else.
const REST_MS = 1000;
// Right after one of those taps, Bloodbath and Deadly were hit by mistake.
const SLIP_MS = 800;
let stepped = -Infinity;
$('harm').addEventListener('click', (event) => { if (performance.now() - stepped < SLIP_MS) event.stopPropagation(); }, true);
for (const [id, by] of [['side-minus', -1], ['side-plus', 1]]) {
  $(id).onclick = () => {
    if (rolling || closing || performance.now() - landed < REST_MS) return;
    step(by);
    stepped = performance.now();
    $(id).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' });
  };
}
$('mod-zero').onclick = $('made-zero').onclick = () => (advanced ? expert.zero() : step(-mod));
$('roll').onpointerdown = ({ button, pointerId }) => {
  if (button || stopWhirl) return;
  finger = pointerId;
  held = false;
  clearTimeout(pressing);
  pressing = setTimeout(startWhirl, HOLD_MS);
};
addEventListener('pointerup', ({ pointerId }) => { if (pointerId === finger) letGo(true); });
addEventListener('pointercancel', ({ pointerId }) => { if (pointerId === finger) letGo(false); });
addEventListener('blur', () => letGo(false));
for (const id of ['roll', 'throw', 'ticking']) addTick($(id));
$('roll').oncontextmenu = (event) => event.preventDefault();
$('roll').onclick = () => {
  if (!held) throwDice(false); // the click that ends a long press is not another roll
  held = false;
};
const openLog = () => { openPanel(null); showLog(); openSheet('log'); };
$('open-log').onclick = openLog;
// So close to Roll, one tap would open it by mistake: it takes two. From a keyboard, one press.
let lastLuck = -Infinity;
$('luck').onclick = ({ isTrusted, detail }) => {
  const now = performance.now();
  if ((isTrusted && !detail) || now - lastLuck < 500) {
    lastLuck = -Infinity;
    openLog();
  } else lastLuck = now;
};
$('open-odds').onclick = () => { openPanel(null); showOdds(true); };
$('close-odds').onclick = () => { showOdds(false); $('open-menu').focus(); };
$('close-log').onclick = () => $('log').close();
const openThemes = (name, own = null) => { openPanel(null); aim = own; showThemes(); openSheet('themes'); showShelf(name); };
$('open-themes').onclick = () => openThemes(shelf ?? 'theme');
$('open-about').onclick = () => { openPanel(null); openSheet('about'); };
$('close-about').onclick = () => $('about').close();
$('reset-look').onclick = async () => {
  if (rolling || !await ask('Put theme, dice, symbols, colours and lettering back as they were at first? The log and the other settings stay.', 'Reset look', 'Cancel')) return;
  resetLook();
  resetTheme();
  refreshLook();
  setLetters(LETTERS[0].id);
  setSize(SIZES.usual);
  showThemes();
  redraw();
  showNext();
  document.fonts.ready.then(() => { fit(); showNext(); });
};
$('close-themes').onclick = () => $('themes').close();
// A tap on an empty part of the sheet closes it too: not one that just misses a button, nor the one that puts the colours of the phone away.
const MISS = 10; // px
let picking = false;
$('themes').addEventListener('pointerdown', () => { picking = document.activeElement?.type === 'color'; });
$('themes').addEventListener('click', ({ target, clientX: x, clientY: y }) => {
  if (picking || target.closest('button, input, label')) return;
  const near = [...$('themes').querySelectorAll('button, input, label')].some((one) => {
    const { left, right, top, bottom, width } = one.getBoundingClientRect();
    return width && x > left - MISS && x < right + MISS && y > top - MISS && y < bottom + MISS;
  });
  if (!near) $('themes').close();
});

// Holding a die down opens the choice of dice.
const CHOOSE_MS = 4000;
const TAP_MS = 900; // longer than this on a die is a press given up, not a tap
let choosing = 0, pressedAt = Infinity, from = null;
document.addEventListener('pointerdown', ({ target, button, isPrimary, clientX: x, clientY: y }) => {
  clearTimeout(choosing);
  pressedAt = Infinity;
  from = null;
  if (button || !isPrimary || rolling || single || document.querySelector('dialog[open]') || target.closest('.panel, .bar, .single, #roll')) return;
  const on = [...$('dice').children].some((die) => {
    const { left, right, top, bottom } = die.getBoundingClientRect();
    return x > left && x < right && y > top && y < bottom;
  });
  if (!on) return;
  from = [x, y];
  pressedAt = performance.now();
  choosing = setTimeout(() => {
    if (rolling || single || document.querySelector('dialog[open]')) return;
    openThemes('dice', worn);
  }, CHOOSE_MS);
}, true);
document.addEventListener('pointermove', ({ clientX, clientY }) => { if (from && Math.hypot(clientX - from[0], clientY - from[1]) > 14) clearTimeout(choosing); });
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { clearTimeout(choosing); setTimeout(() => { pressedAt = Infinity; }, 350); });
addEventListener('blur', () => clearTimeout(choosing));
// The click that ends such a press is not a tap: it would add a die, or close the sheet.
document.addEventListener('click', (event) => {
  if (performance.now() - pressedAt > TAP_MS) { event.stopPropagation(); event.preventDefault(); }
  pressedAt = Infinity;
}, true);
$('save-csv').onclick = () => saveFile(`trench-dice-${isoDay(Date.now())}.csv`, toCsv([...log.previous.toReversed(), log.current], commaDecimals()));
$('new-game').onclick = async () => {
  const amount = plural(log.current.rolls.length, 'roll');
  if (await ask(`Start a new game? This one, with ${amount}, stays in the log.`, 'New game', 'Cancel')) {
    log.newGame();
    startOver();
    nameSides();
    showLog();
    if (sharing > 1) book.rename(log.current); // whoever plays now may not be who played before
  }
};
// The screen as before the first roll of a game.
function startOver() {
  shown = null;
  left = {};
  waiting = !!mod || bloody || deadly;
  expert.clear();
  redraw();
  showNext();
  showLuck();
}

/* Start */

// Opened from the Home Screen: the page takes the whole height of the screen (see style.css).
document.documentElement.classList.toggle('alone', navigator.standalone === true);

$('warning').hidden = log.saved;
startLetters();
startLook();
startThemes(viewOf(1) !== 'simple');
watchPage();
passTo(1);
fetchDice(arrivedDice);
fetchSymbols(redrawDice);
showKeep();
showLively();
try { setTune(localStorage.getItem(TUNE_KEY) === 'battle' ? 'battle' : 'trench'); } catch { /* the first */ }
showVolume();
showSound();
showClatter();
showTicking();
keepAwake();
whenIdle((resting) => {
  document.documentElement.classList.toggle('resting', resting);
  for (const layer of [effects, ...playing]) layer.freeze(resting);
  setResting(resting);
}, () => rolling);
neverZoom();
// The dice also move when the controls under them grow or shrink, as between `Action` and `Injury`.
const settle = new ResizeObserver(() => { giveOff(); bleedButton($('screen').classList.contains('bloodbath')); });
for (const id of ['screen', 'sky', 'result', 'halo', 'dice', 'ground']) settle.observe($(id));
if (COFFEE) {
  $('coffee').href = COFFEE;
  $('coffee').hidden = false;
}

// The offline copy would hide edits while developing: on localhost it needs ?offline.
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const offline = 'serviceWorker' in navigator && (!local || location.search === '?offline');
const NEWS = {
  checking: 'Looking for updates…',
  loading: 'Installing the new version…',
  latest: 'You have the latest version',
  offline: 'No network: try again later',
  failed: 'It did not work: try again',
};
const installed = $('version').textContent;
let newer = false, newsLeft = 0;
const showVersion = () => { $('version').textContent = newer ? `${installed} · update` : installed; };
// Only at a tap: the app never downloads a new version by itself.
const update = createUpdate({
  caches: window.caches,
  fetch: (...request) => fetch(...request),
  ready: () => offline && !!navigator.serviceWorker.controller,
  tell(state, part) {
    $('version').textContent = NEWS[state] + (part ? ` ${Math.floor(part * 100)}%` : '');
    clearTimeout(newsLeft);
    if (state === 'latest') newer = false;
    if (!['checking', 'loading'].includes(state)) newsLeft = setTimeout(showVersion, 4000);
  },
  reload: () => location.reload(),
});
$('version').onclick = update;
if (offline) {
  // Registering asks the network once more: only when there is no copy yet. Without one the app still works online.
  navigator.serviceWorker.getRegistration().then((found) => found ?? navigator.serviceWorker.register('sw.js'))
    .then((copy) => watchNews({ caches: window.caches, copy, there(is) { newer = is; if (!update.busy()) showVersion(); } })).catch(() => {});
  navigator.serviceWorker.ready.then(() => { $('offline').textContent = 'The copy on this device is ready: rolls, log and themes work without a network.'; });
}
