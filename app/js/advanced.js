// The advanced mode: the odds are the background, and there are two rolls, for an action and for injury,
// each with modifiers of its own that count in the roll as well as in the chart.

import { createChart } from './chart.js';
import { INJURY, MAX_MOD, percent } from './dice.js';
import { armourLeft, diceOf, panel, tags, toggle, withoutDice } from './marks.js';
import { place } from './place.js';
import { forecast, likeliest, netInjury, outcome, shares, summary } from './rules.js';
import { flat, minus, ownDice } from './words.js';

const MOST_ARMOUR = -INJURY.min;
const $ = (id) => document.getElementById(id);
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const fresh = () => ({ mod: 0, injury: 0, armour: 0, bloodbath: false, deadly: false, marks: [] });

// `onChange()` runs after every tap that changes the next roll.
export function createAdvanced(onChange) {
  const sets = { hit: fresh(), injury: fresh() };
  let kind = 'hit';
  let thrown = null; // the roll on screen, until the next one is touched
  let total = null; // its total, once the dice have landed
  let thrownMarks = []; // the modifiers it was thrown with
  let marking = false; // the panel of modifiers is in use

  // Fills the whole screen, but the bars stand on the line of figures under them.
  const chart = createChart($('backdrop'), () => {
    const screen = place($('screen')), stats = place($('shares'));
    if (!stats.width) return null;
    const dice = place($('result'));
    if (dice.right <= stats.left) return { left: stats.left + 16, right: stats.right + 8, top: dice.top + 26, floor: stats.top - 28, deep: screen.height }; // on its side, the dice are to the left
    const top = document.documentElement.classList.contains('dice-first') ? dice.top + 34 : dice.bottom + 8;
    return { left: stats.left + 16, right: stats.right + 8, top, floor: Math.max(top + 20, stats.top - 28), deep: screen.height };
  });
  const watch = new ResizeObserver(chart.draw);
  for (const id of ['screen', 'shares', 'result', 'chances']) watch.observe($(id));

  // What Roll will throw.
  const plan = () => {
    const { mod, injury, armour, bloodbath, deadly, marks } = sets[kind];
    return { kind, base: 2 + bloodbath + deadly, mod: clamp(mod + diceOf(marks), -MAX_MOD, MAX_MOD), injury: netInjury(injury, armourLeft(armour, marks)), deadly };
  };

  const touch = (change) => {
    Object.assign(sets[kind], change);
    thrown = total = null;
    chart.unpick();
    showMarks(); // first: it moves the dice, and what they give off follows them
    onChange();
  };

  function drawChart() {
    const drawn = forecast((({ injury, ...roll }) => ({ ...roll, shift: injury }))(thrown ?? plan()));
    chart.show(drawn, total);
    const rows = summary(drawn);
    // What came up stands out; before the roll, what is likeliest. A critical success stands out only once rolled.
    const names = total === null ? likeliest(drawn) : [outcome(drawn.kind, total).name];
    const lit = (name) => (names.includes(name) ? ' lit' : '');
    const parts = shares(drawn);
    $('shares').innerHTML = parts.map(({ name, tone, p }) => `<i class="${tone}${lit(name)}" style="flex-grow:${p}"></i>`).join('');
    // Same order as the bars above: worst on the left, best on the right.
    const [worst] = parts;
    const figures = drawn.kind === 'injury' ? [...rows].reverse()
      : [...(worst.name === 'Failure' ? [['2–6', 'Failure', percent(worst.p), 'miss']] : []), ...rows];
    $('chances').innerHTML = figures.map(([range, name, p, tone]) =>
      `<div class="${tone}${total === null && name === 'Critical success' ? '' : lit(name)}"><dt>${name}<b>${range}</b></dt><dd>${p}</dd></div>`).join('');
    $('backdrop').setAttribute('aria-label', `Odds of each total. ${rows.map(([range, name, p]) => `${name}, ${range}: ${p}`).join('. ')}`);
    $('every-chance').innerHTML = `<tr><th>Total</th><th>Odds</th></tr>${drawn.chances.map(([t, p]) => `<tr><td>${minus(t)}</td><td>${percent(p)}</td></tr>`).join('')}`;
  }

  function showMarks() {
    const { injury, armour, marks } = sets[kind];
    $('open-marks').hidden = !marking;
    $('extras').hidden = marking || kind === 'hit'; // the panel has both of them
    $('open-marks').lastElementChild.textContent = marks.length + !!armour + !!injury || ''; // all that is set in the panel
    for (const box of $('marks').children) box.hidden = box.dataset.kind !== kind;
    for (const button of $('marks').querySelectorAll('[data-mark]')) button.setAttribute('aria-pressed', marks.includes(button.dataset.mark));
    for (const button of $('marks').querySelectorAll('[data-armour]')) button.setAttribute('aria-pressed', +button.dataset.armour === armour);
    // A model Out of Action is taken away: no markers to place.
    const gone = total !== null && outcome(thrown.kind, total).name === 'Out of Action';
    $('tags').innerHTML = gone || !marking ? '' : tags(thrown ? thrownMarks : marks, { armour, injury }, !!thrown).map(({ text, blood }) => `<span${blood ? ' class="blood"' : ''}>${text}</span>`).join('');
  }

  function show() {
    const { injury, armour, bloodbath, deadly } = sets[kind];
    $('kind-hit').setAttribute('aria-pressed', kind === 'hit');
    $('kind-injury').setAttribute('aria-pressed', kind === 'injury');
    $('harm').hidden = kind === 'hit';
    $('wound').textContent = flat(injury);
    $('wound-zero').hidden = !injury;
    $('wound-less').disabled = injury <= INJURY.min;
    $('wound-more').disabled = injury >= INJURY.max;
    $('plate').textContent = minus(-armour || 0);
    $('plate-zero').hidden = !armour;
    $('plate-less').disabled = armour <= 0;
    $('plate-more').disabled = armour >= MOST_ARMOUR;
    $('frenzy').setAttribute('aria-pressed', bloodbath);
    $('lethal').setAttribute('aria-pressed', deadly);
    showMarks();
    drawChart();
  }

  const turn = (to) => {
    if (kind === to && !thrown) return;
    kind = to;
    touch({});
  };
  $('kind-hit').onclick = () => turn('hit');
  $('kind-injury').onclick = () => turn('injury');
  const step = (name, by, low, high) => () => touch({ [name]: clamp(sets[kind][name] + by, low, high) });
  $('wound-less').onclick = step('injury', -1, INJURY.min, INJURY.max);
  $('wound-more').onclick = step('injury', 1, INJURY.min, INJURY.max);
  $('plate-less').onclick = step('armour', -1, 0, MOST_ARMOUR);
  $('plate-more').onclick = step('armour', 1, 0, MOST_ARMOUR);
  $('wound-zero').onclick = () => touch({ injury: 0 });
  $('plate-zero').onclick = () => touch({ armour: 0 });
  $('frenzy').onclick = () => touch({ bloodbath: !sets.injury.bloodbath });
  $('lethal').onclick = () => touch({ deadly: !sets.injury.deadly });

  $('marks').innerHTML = panel(MOST_ARMOUR);
  $('marks').onclick = ({ target }) => {
    const { mark, armour } = target.closest('button')?.dataset ?? {};
    if (mark) touch({ marks: toggle(sets[kind].marks, mark) });
    else if (armour) touch({ armour: +armour });
  };

  return {
    plan,
    show,
    get landed() { return total !== null; },
    get dice() { return ownDice(plan()); },
    // The counter shows the taps and the panel together, so it moves from there.
    step(by) { touch({ mod: clamp(plan().mod + by, -MAX_MOD, MAX_MOD) - diceOf(sets[kind].marks) }); },
    zero() { touch({ mod: 0, marks: withoutDice(sets[kind].marks) }); },
    // Without the panel nothing it set is left behind.
    set marking(on) {
      marking = on;
      (on ? $('wound-place') : $('extras')).prepend($('wound-row')); // the same control, in the panel or under the odds
      if (!on) for (const set of Object.values(sets)) set.marks = [];
    },
    // The chart stays on this roll while the controls go back to the next one.
    launch(roll, keep) {
      thrown = roll;
      thrownMarks = sets[kind].marks;
      total = null;
      chart.unpick();
      if (!keep) sets[kind] = fresh();
    },
    land(result) {
      total = result.total;
      show();
    },
    // What is set for the next roll, and back to it, or to the start: each player keeps their own.
    get settings() { return { hit: { ...sets.hit }, injury: { ...sets.injury }, kind }; },
    restore(settings) {
      sets.hit = settings?.hit ?? fresh();
      sets.injury = settings?.injury ?? fresh();
      this.marking = marking;
      kind = settings?.kind ?? 'hit';
      this.clear();
    },
    clear() {
      thrown = total = null;
      chart.unpick();
    },
    unpick() { chart.unpick(); },
    // Returns the odds of the tapped bar in words, or an empty text when it was let go.
    pick(clientX) {
      chart.pick(clientX);
      return chart.reading();
    },
  };
}
