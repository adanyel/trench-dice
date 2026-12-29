// The advanced mode: the odds are the background, and there are two rolls, for an action and for injury,
// each with modifiers of its own that count in the roll as well as in the chart.

import { createChart } from './chart.js';
import { INJURY, MAX_MOD, percent } from './dice.js';
import { place } from './place.js';
import { compare, forecast, gains, goals, likeliest, netInjury, outcome, shares, summary } from './rules.js';
import { flat, minus, ownDice, signed, withSign } from './words.js';

const MOST_ARMOUR = -INJURY.min;
const $ = (id) => document.getElementById(id);
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const diceFirst = () => document.documentElement.classList.contains('dice-first');
const fresh = () => ({ mod: 0, injury: 0, armour: 0, bloodbath: false, deadly: false });

// `onChange()` runs after every tap that changes the next roll.
export function createAdvanced(onChange) {
  const sets = { hit: fresh(), injury: fresh() };
  let kind = 'hit';
  let thrown = null; // the roll on screen, until the next one is touched
  let total = null; // its total, once the dice have landed

  // Fills the whole screen, but the bars stand on the line of figures under them.
  const chart = createChart($('backdrop'), () => {
    const screen = place($('screen')), stats = place($('shares'));
    if (!stats.width) return null;
    const dice = place($('result'));
    const beside = dice.right <= stats.left; // on its side, the dice are to the left
    if (!diceFirst()) {
      $('backdrop').classList.add('worth');
      const { fontSize } = getComputedStyle(document.documentElement), { fontFamily } = getComputedStyle($('backdrop'));
      return { worth: true, left: stats.left - 2, right: stats.right + 2, top: beside ? dice.top + 6 : dice.bottom + 8, floor: stats.top - 26, font: { rem: parseFloat(fontSize), family: fontFamily } };
    }
    $('backdrop').classList.remove('worth');
    const controls = place($('roll'));
    // On its side the controls are to the right: the chart has all the height over the figures, and stops there.
    if (controls.left >= stats.right) return { left: stats.left + 16, right: stats.right + 8, top: dice.top + 6, floor: stats.top - 28, deep: 0 };
    const top = place($('flanks')).top + 60;
    return { left: stats.left + 16, right: stats.right + 8, top, floor: Math.max(top + 20, stats.top - 28), deep: screen.height };
  });
  // The number of dice belongs to the controls, but in the Dice view it stands under the result, measured from the figures.
  // The signs at the edges are as high as it is, measured from the halves they belong to.
  const follow = () => {
    const { top } = place($('shares'));
    $('screen').style.setProperty('--figures', `${top - place($('ground')).top}px`);
    $('screen').style.setProperty('--abreast', `${top - place($('flanks')).top}px`);
  };
  const watch = new ResizeObserver(() => { follow(); chart.draw(); });
  for (const id of ['screen', 'shares', 'result', 'chances', 'ground']) watch.observe($(id));

  // What Roll will throw.
  const plan = () => {
    const { mod, injury, armour, bloodbath, deadly } = sets[kind];
    return { kind, base: 2 + bloodbath + deadly, mod, injury: netInjury(injury, armour), deadly };
  };

  const touch = (change) => {
    Object.assign(sets[kind], change);
    thrown = total = null;
    chart.unpick();
    onChange();
  };

  function drawChart() {
    const drawn = forecast((({ injury, ...roll }) => ({ ...roll, shift: injury }))(thrown ?? plan()));
    // Totals out of reach would only take room from the others.
    const crowd = drawn.chances.length > 16, possible = new Set(drawn.chances.filter(([, p]) => p > 0).map(([t]) => t));
    const reached = ([t]) => (crowd ? possible.has(t) : t >= drawn.base + Math.min(0, drawn.shift));
    const gained = gains(drawn);
    const points = (name) => (gained[name] ? `${gained[name] > 0 ? '▲' : '▼'}${Math.abs(gained[name])}` : '');
    const turn = (name) => (name === 'Down' ? '' : ['Failure', 'Minor Hit', 'No Effect'].includes(name) === gained[name] < 0 ? ' better' : ' worse');
    const change = (name) => (points(name) ? `<b class="change${turn(name)}">${points(name)}</b>` : '');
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
    const results = figures.map(([, name, share, tone]) => ({
      name: name === 'Critical success' ? 'critical' : name, tone, share, change: points(name), turn: turn(name), lit: !(total === null && name === 'Critical success') && names.includes(name),
    }));
    chart.show({ ...drawn, results, chances: drawn.chances.filter(reached), plain: drawn.plain?.filter(reached) ?? null }, total);
    // A critical success is a success too: without saying so the figures would seem to add up to more than 100%.
    // Once it came up it has its full name, as over the dice.
    $('chances').innerHTML = figures.map(([range, name, p, tone]) =>
      `<div class="${tone}${total === null && name === 'Critical success' ? '' : lit(name)}"><dt>${name === 'Critical success' && (total === null || !names.includes(name)) ? 'of which critical' : name}<b>${range}</b></dt><dd>${p}${change(name)}</dd></div>`).join('');
    $('backdrop').setAttribute('aria-label', `Odds of each total. ${rows.map(([range, name, p]) => `${name}, ${range}: ${p}`).join('. ')}`);
    drawChances(drawn);
    $('every-chance').innerHTML = `<tr><th>Total</th><th>Odds</th></tr>${drawn.chances.map(([t, p]) => `<tr><td>${minus(t)}</td><td>${percent(p)}</td></tr>`).join('')}`;
  }

  // The Chances view: the same roll with other dice, one line each.
  function drawChances(drawn) {
    const came = total === null ? null : outcome(drawn.kind, total).name;
    const strip = (parts, now) => parts.map(({ name, tone, p }) =>
      `<i class="${tone}${now && came && name !== came ? ' dim' : ''}" style="flex-grow:${p}">${p > 0.115 ? percent(p) : ''}</i>`).join('');
    const line = (label, parts, now = false) => `<li${now ? ' class="now" aria-current="true"' : ''}><span>${label}</span>`
      + `<div aria-hidden="true">${strip(parts, now)}</div><span class="spoken">${parts.map(({ name, p }) => `${name} ${percent(p)}`).join(', ')}</span></li>`;
    const { lines, others, bloodbath } = compare({ ...drawn, deadly: (thrown ?? plan()).deadly });
    $('compare').innerHTML = `<dl>${goals(drawn).map(({ name, tone, p, gain }) =>
      `<div class="${tone}"><dt>${name}</dt><dd>${percent(p)}${gain ? `<b class="change ${gain > 0 ? 'better' : 'worse'}">${gain > 0 ? '▲' : '▼'}${Math.abs(gain)}</b>` : ''}</dd></div>`).join('')}</dl>`
      + `<ul>${lines.map(({ base, mod, shares: parts, now }) => line(mod ? signed(mod) : `${base} dice`, parts, now)).join('')}`
      + (others.length ? `<li class="or">${bloodbath ? 'Or dice only, for the same markers' : 'Or a Bloodbath: 3 if Down, 6 if not'}</li>` : '')
      + others.map((o) => line(`${o.mod ? signed(o.mod) : `${o.base} dice`}<small>${o.cost} markers</small>`, o.shares)
        .replace('<li', `<li class="more${o.short ? ' short' : ''}"`)).join('')
      + '</ul>';
  }

  function show() {
    const { injury, armour, bloodbath, deadly } = sets[kind];
    $('kind-hit').setAttribute('aria-pressed', kind === 'hit');
    $('kind-injury').setAttribute('aria-pressed', kind === 'injury');
    $('extras').hidden = $('harm').hidden = kind === 'hit';
    $('wound').innerHTML = withSign(flat(injury));
    $('wound-zero').hidden = !injury;
    $('wound-less').disabled = injury <= INJURY.min;
    $('wound-more').disabled = injury >= INJURY.max;
    $('plate').innerHTML = withSign(minus(-armour || 0));
    $('plate-zero').hidden = !armour;
    $('plate-less').disabled = armour <= 0;
    $('plate-more').disabled = armour >= MOST_ARMOUR;
    $('frenzy').setAttribute('aria-pressed', bloodbath);
    $('lethal').setAttribute('aria-pressed', deadly);
    drawChart();
    follow();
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
  // Three dice, or four with both, whatever was set before.
  const harm = (name) => touch({ [name]: !sets.injury[name], ...(!sets.injury[name] && { mod: 0 }) });
  $('frenzy').onclick = () => harm('bloodbath');
  $('lethal').onclick = () => harm('deadly');

  return {
    plan,
    show,
    get landed() { return total !== null; },
    get dice() { return ownDice(plan()); },
    step(by) { touch({ mod: clamp(sets[kind].mod + by, -MAX_MOD, MAX_MOD) }); },
    zero() { touch({ mod: 0 }); },
    // The chart stays on this roll while the controls go back to the next one.
    launch(roll, keep) {
      thrown = roll;
      total = null;
      chart.unpick();
      sets[kind] = keep ? { ...sets[kind], bloodbath: false, deadly: false } : fresh(); // these last one roll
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
      kind = settings?.kind ?? 'hit';
      this.clear();
    },
    clear() {
      thrown = total = null;
      chart.unpick();
    },
    unpick() { chart.unpick(); },
    // Returns the odds of the tapped bar in words, or an empty text when it was let go.
    pick(point) {
      chart.pick(point);
      return chart.reading();
    },
  };
}
