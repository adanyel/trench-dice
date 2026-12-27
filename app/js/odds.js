// The odds panel of the simple mode: a chart over the scene, with its own view and enemy armour.

import { createChart } from './chart.js';
import { INJURY, average, percent } from './dice.js';
import { forecast, netInjury, summary } from './rules.js';
import { flat, minus, withSign } from './words.js';

const MOST_ARMOUR = -INJURY.min;

// `onInjury(by)` changes the modifier of a Bloodbath, which belongs to the next roll.
export function createOdds(box, onInjury) {
  const $ = (selector) => box.querySelector(selector);
  const svg = $('.chart');
  let asked = null; // the next roll, as last passed in
  let toHit = true;
  let armour = 0;
  let bonus = 0; // injury modifier of a plain injury roll: like the armour, it only moves these odds
  let drawn = null;

  // Drawn at the size it has on screen, so the lettering stays the same everywhere.
  const chart = createChart(svg, () => {
    const { clientWidth: width, clientHeight: height } = svg; // unlike the bounding box, right while the screen turns too
    return width && height ? { left: 34, right: width - 6, top: 14, floor: height - 26 } : null;
  });
  new ResizeObserver(chart.draw).observe(svg);

  const read = () => {
    $('.note').textContent = chart.reading()
      || `Average ${minus((average(drawn.base, drawn.mod) + drawn.shift).toFixed(1))}. Tap a bar for its odds.`;
  };
  svg.addEventListener('pointerdown', (event) => {
    chart.pick(event);
    read();
  });

  function show(roll) {
    asked = roll;
    const { base, mod } = roll;
    const bloodbath = base !== 2;
    const injury = bloodbath ? roll.injury : bonus;
    const hitting = toHit && !bloodbath; // a Bloodbath is always an injury roll

    $('#odds-hit').setAttribute('aria-pressed', hitting);
    $('#odds-hit').disabled = bloodbath;
    $('#odds-injury').setAttribute('aria-pressed', !hitting);
    $('#bonus-row').hidden = $('#armour-row').hidden = hitting;
    $('#bonus-note').textContent = bloodbath ? 'Also changes the roll' : 'Only for these odds';
    $('#bonus').innerHTML = withSign(flat(injury));
    $('#bonus-zero').hidden = !injury;
    $('#bonus-less').disabled = injury <= INJURY.min;
    $('#bonus-more').disabled = injury >= INJURY.max;
    $('#armour').innerHTML = withSign(minus(-armour || 0));
    $('#armour-zero').hidden = !armour;
    $('#armour-less').disabled = armour <= 0;
    $('#armour-more').disabled = armour >= MOST_ARMOUR;

    drawn = forecast({ kind: hitting ? 'hit' : 'injury', base, mod, shift: hitting ? 0 : netInjury(injury, armour) });
    chart.show(drawn);
    const rows = summary(drawn);
    $('.stats').innerHTML = rows.map(([range, name, p]) => `<div><dt><b>${range}</b> ${name}</dt><dd>${p}</dd></div>`).join('');
    $('.key').hidden = !drawn.plain;
    svg.setAttribute('aria-label', `Odds of each total. ${rows.map(([range, name, p]) => `${name}, ${range}: ${p}`).join('. ')}`);
    $('table').innerHTML = `<tr><th>Total</th><th>Odds</th></tr>${drawn.chances.map(([t, p]) => `<tr><td>${minus(t)}</td><td>${percent(p)}</td></tr>`).join('')}`;
    read();
  }

  const view = (hit) => { toHit = hit; show(asked); };
  const wear = (by) => { armour = Math.max(0, Math.min(MOST_ARMOUR, armour + by)); show(asked); };
  const shiftInjury = (by) => {
    if (asked.base !== 2) return onInjury(by);
    bonus = Math.max(INJURY.min, Math.min(INJURY.max, bonus + by));
    show(asked);
  };
  $('#odds-hit').onclick = () => view(true);
  $('#odds-injury').onclick = () => view(false);
  $('#bonus-less').onclick = () => shiftInjury(-1);
  $('#bonus-more').onclick = () => shiftInjury(1);
  $('#bonus-zero').onclick = () => shiftInjury(-(asked.base !== 2 ? asked.injury : bonus));
  $('#armour-zero').onclick = () => wear(-armour);
  $('#armour-less').onclick = () => wear(-1);
  $('#armour-more').onclick = () => wear(1);
  return show;
}
