// The chart of the odds: one bar for every total, with the bell curve drawn over them.

import { INJURY, average, odds } from './dice.js';

const LEFT = 34, RIGHT = 6, TOP = 14, BOTTOM = 26;
const SUCCESS = 7;
const MOST_ARMOUR = -INJURY.min; // the rulebook never lets the injury modifier go below -3
const GLIDE_MS = 240;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const minus = (n) => String(n).replace('-', '−');
const f = (n) => Math.round(n * 10) / 10;

export function percent(p) {
  const n = p * 100;
  if (n > 0 && n < 0.1) return 'under 0.1%';
  if (n < 100 && n > 99.9) return 'over 99.9%';
  return `${n < 10 && n % 1 ? n.toFixed(1) : Math.round(n)}%`;
}

const atLeast = (chances, total) => chances.reduce((sum, [t, p]) => (t >= total ? sum + p : sum), 0);

// A smooth line through the tops of the bars that never rises above or dips below them.
function curve(points) {
  const slope = points.map(([x, y], i) => {
    const a = points[i - 1], b = points[i + 1];
    if (!a || !b) return 0;
    const before = (y - a[1]) / (x - a[0]), after = (b[1] - y) / (b[0] - x);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return points.map(([x, y], i) => {
    if (!i) return `M${f(x)} ${f(y)}`;
    const [px, py] = points[i - 1], third = (x - px) / 3;
    return `C${f(px + third)} ${f(py + slope[i - 1] * third)} ${f(x - third)} ${f(y - slope[i] * third)} ${f(x)} ${f(y)}`;
  }).join('');
}

function paint(W, H, chances, plain, ceiling, picked) {
  const FLOOR = H - BOTTOM;
  const first = chances[0][0], count = chances.length;
  const step = (W - LEFT - RIGHT) / count;
  const x = (total) => LEFT + (total - first + 0.5) * step;
  const y = (p) => FLOOR - (Math.min(p, ceiling) / ceiling) * (FLOOR - TOP);
  const bar = Math.min(step - 2, 24);

  let grid = '';
  const gap = ceiling > 0.45 ? 0.2 : ceiling > 0.2 ? 0.1 : 0.05;
  for (let p = 0; p <= ceiling + 1e-9; p += gap) {
    grid += `<path d="M${LEFT} ${f(y(p))}H${W - RIGHT}"/><text x="${LEFT - 6}" y="${f(y(p) + 4)}" text-anchor="end">${Math.round(p * 100)}%</text>`;
  }
  const every = count > 16 ? 2 : 1;
  const bars = chances.map(([t, p]) => {
    const tall = FLOOR - y(p), r = Math.min(3, tall, bar / 2);
    const shape = `M${f(x(t) - bar / 2)} ${FLOOR}v${f(r - tall)}q0 ${f(-r)} ${f(r)} ${f(-r)}h${f(bar - 2 * r)}q${f(r)} 0 ${f(r)} ${f(r)}v${f(tall - r)}z`;
    return `<path class="${t >= SUCCESS ? 'hit' : 'miss'}${t === picked ? ' picked' : ''}" d="${shape}"/>`
      + ((t - first) % every === 0 ? `<text class="total-label${t === picked ? ' picked' : ''}" x="${f(x(t))}" y="${FLOOR + 17}" text-anchor="middle">${minus(t)}</text>` : '');
  }).join('');
  const line = (list) => curve(list.map(([t, p]) => [x(t), y(p)]));
  return `<g class="grid">${grid}</g>${bars}`
    + (plain ? `<path class="plain-curve" d="${line(plain)}"/>` : '')
    + `<path class="bell" d="${line(chances)}"/>`;
}

// `onInjury(by)` changes the modifier of a Bloodbath, which belongs to the next roll.
export function createOdds(box, onInjury) {
  const svg = box.querySelector('svg'), note = box.querySelector('.note'), stats = box.querySelector('.stats');
  const key = box.querySelector('.key'), table = box.querySelector('table');
  const tabs = { hit: box.querySelector('#odds-hit'), injury: box.querySelector('#odds-injury') };
  const armourBox = { less: box.querySelector('#armour-less'), more: box.querySelector('#armour-more'), value: box.querySelector('#armour') };
  const bonusBox = { less: box.querySelector('#bonus-less'), more: box.querySelector('#bonus-more'), value: box.querySelector('#bonus') };
  let now = null; // what is drawn: { base, hitting, chances, plain, ceiling }
  let goal = null;
  let picked = null;
  let frame = 0;
  let asked = null; // the next roll, as last passed in
  let toHit = true;
  let armour = 0;
  let bonus = 0; // injury modifier of a plain injury roll: like the armour, it only moves these odds

  // The odds of every total from `low` to `high`, moved by a flat modifier.
  const spread = (base, mod, by, low, high) => {
    const chances = new Map(odds(base, mod).map(([t, p]) => [t + by, p]));
    return Array.from({ length: high - low + 1 }, (_, i) => [low + i, chances.get(low + i) ?? 0]);
  };
  // Drawn at the size it has on screen, so the lettering stays the same everywhere.
  const draw = () => {
    const { width, height } = svg.getBoundingClientRect();
    if (width && height) svg.innerHTML = paint(width, height, now.chances, now.plain, now.ceiling, picked);
  };
  new ResizeObserver(() => now && draw()).observe(svg);

  function read() {
    const hit = goal.chances.find(([t]) => t === picked);
    note.textContent = hit
      ? `Exactly ${minus(picked)}: ${percent(hit[1])}. ${minus(picked)} or more: ${percent(atLeast(goal.chances, picked))}.`
      : `Average ${(average(goal.base, goal.mod) + goal.shift).toFixed(1).replace('-', '−')}. Tap a bar for its odds.`;
  }

  svg.addEventListener('pointerdown', (event) => {
    const r = svg.getBoundingClientRect();
    const i = Math.floor((event.clientX - r.left - LEFT) / ((r.width - LEFT - RIGHT) / goal.chances.length));
    const total = goal.chances[i]?.[0] ?? null;
    picked = total === picked ? null : total;
    draw();
    read();
  });

  function show(roll) {
    asked = roll;
    const { base, mod } = roll;
    const bloodbath = base !== 2;
    const injury = bloodbath ? roll.injury : bonus;
    const hitting = toHit && !bloodbath; // a Bloodbath is always an injury roll
    const shift = hitting ? 0 : Math.max(-MOST_ARMOUR, injury - armour);
    const low = hitting ? base : base - MOST_ARMOUR, high = 6 * base + Math.max(0, shift);

    tabs.hit.setAttribute('aria-pressed', hitting);
    tabs.hit.disabled = bloodbath;
    tabs.injury.setAttribute('aria-pressed', !hitting);
    box.querySelector('#bonus-row').hidden = box.querySelector('#armour-row').hidden = hitting;
    box.querySelector('#bonus-note').textContent = bloodbath ? 'Also changes the roll' : 'Only for these odds';
    bonusBox.value.textContent = `${injury > 0 ? '+' : ''}${minus(injury)}`;
    bonusBox.less.disabled = injury <= INJURY.min;
    bonusBox.more.disabled = injury >= INJURY.max;
    armourBox.value.textContent = armour ? `−${armour}` : '0';
    armourBox.less.disabled = armour <= 0;
    armourBox.more.disabled = armour >= MOST_ARMOUR;

    if (goal && goal.base === base && goal.mod === mod && goal.shift === shift && goal.hitting === hitting) return;
    const chances = spread(base, mod, shift, low, high);
    const top = Math.max(...chances.map(([, p]) => p));
    goal = {
      base, mod, shift, hitting, chances,
      ceiling: Math.max(0.2, Math.ceil(top * 10) / 10),
      plain: mod || shift ? spread(base, 0, 0, low, high) : null,
    };
    if (!chances.some(([t]) => t === picked)) picked = null;

    const reach = (t) => atLeast(chances, t);
    const rows = hitting
      ? [['7+', 'Success', reach(7)], ['12+', 'Critical success', reach(12)]]
      : [['9+', 'Out of Action', reach(9)], ['7–8', 'Down', reach(7) - reach(9)], ['2–6', 'Minor Hit', reach(2) - reach(7)]];
    if (!hitting && 1 - reach(2) > 1e-9) rows.push(['≤1', 'No Effect', 1 - reach(2)]);
    stats.innerHTML = rows.map(([range, name, p]) => `<div><dt><b>${range}</b> ${name}</dt><dd>${percent(p)}</dd></div>`).join('');
    key.hidden = !goal.plain;
    svg.setAttribute('aria-label', `Odds of each total. ${rows.map(([range, name, p]) => `${name}, ${range}: ${percent(p)}`).join('. ')}`);
    table.innerHTML = `<tr><th>Total</th><th>Odds</th></tr>${chances.map(([t, p]) => `<tr><td>${minus(t)}</td><td>${percent(p)}</td></tr>`).join('')}`;
    read();

    // Glide from the old bell to the new one, unless the totals themselves have changed.
    cancelAnimationFrame(frame);
    if (!now || now.base !== base || now.chances.length !== chances.length || now.hitting !== hitting || calm.matches || document.hidden || box.hidden) {
      now = goal;
      return draw();
    }
    const from = now, start = performance.now(), to = goal;
    const slide = (time) => {
      const k = Math.min(1, Math.max(0, (time - start) / GLIDE_MS)), e = 1 - (1 - k) ** 3;
      now = k === 1 ? to : {
        ...to,
        ceiling: from.ceiling + (to.ceiling - from.ceiling) * e,
        chances: to.chances.map(([t, p], i) => [t, from.chances[i][1] + (p - from.chances[i][1]) * e]),
      };
      draw();
      if (k < 1) frame = requestAnimationFrame(slide);
    };
    frame = requestAnimationFrame(slide);
  }

  const view = (hit) => { toHit = hit; show(asked); };
  const wear = (by) => { armour = Math.max(0, Math.min(MOST_ARMOUR, armour + by)); show(asked); };
  const shiftInjury = (by) => {
    if (asked.base !== 2) return onInjury(by);
    bonus = Math.max(INJURY.min, Math.min(INJURY.max, bonus + by));
    show(asked);
  };
  tabs.hit.onclick = () => view(true);
  tabs.injury.onclick = () => view(false);
  bonusBox.less.onclick = () => shiftInjury(-1);
  bonusBox.more.onclick = () => shiftInjury(1);
  armourBox.less.onclick = () => wear(-1);
  armourBox.more.onclick = () => wear(1);
  return show;
}
