// The bell of the odds: one bar for every total, with the curve drawn over them.

import { atLeast, outcome } from './rules.js';
import { oneIn, percent } from './dice.js';
import { minus } from './words.js';

const GLIDE_MS = 240;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const f = (n) => Math.round(n * 10) / 10;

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

// The chart of the advanced mode: what each total is worth is written over its bar, as a percentage and as rolls,
// and with a modifier the outlines show the same dice without it.
function paintBars({ left, right, top, floor }, { kind, chances, plain }, picked, rolled) {
  const step = (right - left) / chances.length, bar = step - 3;
  const roomy = step >= 30 || (step >= 15.5 && floor - top > 90); // for "1 in 6", and for "1 in" over "36"
  const tight = step < 26.5; // a Bloodbath has many totals: whole percentages, smaller letters
  const size = Math.min(13, Math.max(8.5, step * 0.46)), small = Math.min(11, Math.max(8, step * 0.44));
  const line = tight ? small : 11, over = !roomy ? 18 : step < 30 ? 12 + 2 * line + size : 32;
  const highest = Math.max(...chances.map(([, p]) => p), ...(plain ?? []).map(([, p]) => p));
  const y = (p) => floor - (p / highest) * (floor - top - over);
  const crowd = chances.length > 16 || step < 17;
  const body = (x, tall) => {
    const r = Math.min(3, tall, bar / 2);
    return `M${f(x - bar / 2)} ${f(floor)}v${f(r - tall)}q0 ${f(-r)} ${f(r)} ${f(-r)}h${f(bar - 2 * r)}q${f(r)} 0 ${f(r)} ${f(r)}v${f(tall - r)}z`;
  };
  return '<defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.24"/><stop offset="0.35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity="0.5"/></linearGradient></defs>'
    + `<path class="ground-line" d="M${f(left)} ${f(floor + 0.5)}H${f(right)}"/>`
    + chances.map(([t, p], i) => {
      const x = left + (i + 0.5) * step, { tone } = outcome(kind, t), usual = plain?.[i][1] ?? 0;
      const mark = `${t === picked ? ' picked' : ''}${t === rolled ? ' rolled' : ''}`;
      const worth = p < 1e-12 ? '' : roomy && !tight ? percent(p) : p < 0.01 ? '<1%' : `${Math.round(p * 100)}%`;
      const said = oneIn(p), lines = said.length * 4.1 > step - 2 || tight ? said.split(/(?<=in) /) : [said];
      const next = !mark && !roomy && [picked, rolled].some((m) => m !== null && Math.abs(m - t) === 1);
      return (p > 0 ? `<path class="${tone}${mark}" d="${body(x, Math.max(1, floor - y(p)))}"/><path class="shine" d="${body(x, Math.max(1, floor - y(p)))}"/>` : '')
        + (usual ? `<path class="usual" d="${body(x, floor - y(usual))}"/>` : '')
        + (worth && !next && (roomy || mark || !crowd) ? `<text class="worth${mark}" x="${f(x)}" y="${f(y(p) - (roomy ? 6 + line * lines.length : 5))}" text-anchor="middle" style="font-size:${f(worth.length > 4 ? size * 0.85 : size)}px">${worth.replace('<', '&lt;')}</text>` : '')
        + (worth && roomy ? lines.map((words, n) => `<text class="rolls-in${mark}" x="${f(x)}" y="${f(y(p) - 5 - line * (lines.length - 1 - n))}" text-anchor="middle" style="font-size:${f(small)}px">${words}</text>`).join('') : '')
        + (mark || !crowd || i % 2 === 0 ? `<text class="total-label${mark}" x="${f(x)}" y="${f(floor + 17)}" text-anchor="middle">${minus(t)}</text>` : '');
    }).join('');
}

function paint({ left, right, top, floor, deep }, { kind, chances, plain, ceiling }, picked, rolled) {
  const first = chances[0][0], count = chances.length;
  const step = (right - left) / count;
  const x = (total) => left + (total - first + 0.5) * step;
  const y = (p) => floor - (Math.min(p, ceiling) / ceiling) * (floor - top);
  const bar = Math.min(step - 2, deep ? 40 : 24);

  let grid = '';
  const gap = ceiling > 0.45 ? 0.2 : ceiling > 0.2 ? 0.1 : 0.05;
  for (let p = 0; p <= ceiling + 1e-9; p += gap) {
    grid += `<path d="M${f(left)} ${f(y(p))}H${f(right)}"/><text x="${f(left - 6)}" y="${f(y(p) + 4)}" text-anchor="end">${Math.round(p * 100)}%</text>`;
  }
  const every = step < 8.5 ? 4 : count > 16 || step < 17 ? 2 : 1;
  const bars = chances.map(([t, p]) => {
    const tall = floor - y(p), r = Math.min(3, tall, bar / 2);
    const shape = `M${f(x(t) - bar / 2)} ${f(floor)}v${f(r - tall)}q0 ${f(-r)} ${f(r)} ${f(-r)}h${f(bar - 2 * r)}q${f(r)} 0 ${f(r)} ${f(r)}v${f(tall - r)}z`;
    const { tone } = outcome(kind, t);
    const crowded = !(t === picked || t === rolled) && step < 24 && [picked, rolled].some((m) => m !== null && Math.abs(m - t) === 1);
    const mark = `${t === picked ? ' picked' : ''}${t === rolled ? ' rolled' : ''}`;
    return (deep && p > 0 ? `<path class="deep ${tone}${mark}" d="M${f(x(t) - bar / 2)} ${f(floor + 24)}h${f(bar)}V${f(deep)}h${f(-bar)}z"/>` : '')
      + `<path class="${tone}${mark}" d="${shape}"/>`
      + (mark || (!crowded && (t - first) % every === 0) ? `<text class="total-label${mark}" x="${f(x(t))}" y="${f(floor + 17)}" text-anchor="middle">${minus(t)}</text>` : '');
  }).join('');
  const line = (list) => curve(list.map(([t, p]) => [x(t), y(p)]));
  return `<g class="grid">${grid}</g>${bars}`
    + (plain ? `<path class="plain-curve" d="${line(plain)}"/>` : '')
    + `<path class="bell" d="${line(chances)}"/>`;
}

// `frame()` gives the edges of the chart inside the svg, or null while it has no size.
// With `deep`, the bars go on faintly below the totals, down to that height. With `worth`, each bar says its odds.
export function createChart(svg, frame) {
  let now = null; // what is drawn, halfway through a glide too
  let goal = null;
  let picked = null, rolled = null;
  let moving = 0;

  const draw = () => {
    const edges = now && frame();
    if (edges) svg.innerHTML = (edges.worth ? paintBars : paint)(edges, now, picked, rolled);
  };

  function show(next, landed = null) {
    const same = goal && ['kind', 'base', 'mod', 'shift'].every((k) => goal[k] === next[k]);
    rolled = landed;
    if (same) return moving ? undefined : draw();
    goal = next;
    if (!next.chances.some(([t]) => t === picked)) picked = null;

    // Glide from the old bell to the new one, unless the totals themselves have changed.
    cancelAnimationFrame(moving);
    moving = 0;
    if (!now || now.kind !== next.kind || now.base !== next.base || now.chances.length !== next.chances.length
      || calm.matches || document.hidden || !frame()) {
      now = next;
      return draw();
    }
    const from = now, start = performance.now();
    const slide = (time) => {
      const k = Math.min(1, Math.max(0, (time - start) / GLIDE_MS)), e = 1 - (1 - k) ** 3;
      now = k === 1 ? next : {
        ...next,
        ceiling: from.ceiling + (next.ceiling - from.ceiling) * e,
        chances: next.chances.map(([t, p], i) => [t, from.chances[i][1] + (p - from.chances[i][1]) * e]),
      };
      draw();
      moving = k < 1 ? requestAnimationFrame(slide) : 0;
    };
    moving = requestAnimationFrame(slide);
  }

  return {
    draw,
    show,
    // Picks the bar at this position on the screen; picking it again lets it go.
    pick(clientX) {
      const { left, right } = svg.getBoundingClientRect();
      const x = svg.closest('.flipped') ? right - clientX : clientX - left;
      const edges = frame();
      if (!goal || !edges) return;
      const i = Math.floor((x - edges.left) / ((edges.right - edges.left) / goal.chances.length));
      const total = goal.chances[i]?.[0] ?? null;
      picked = total === picked ? null : total;
      draw();
    },
    unpick() { picked = null; },
    // The odds of the picked bar in words, or an empty text.
    reading() {
      const hit = goal?.chances.find(([t]) => t === picked);
      return hit ? `Exactly ${minus(picked)}: ${percent(hit[1])}, ${oneIn(hit[1])}. ${minus(picked)} or more: ${percent(atLeast(goal.chances, picked))}.` : '';
    },
  };
}
