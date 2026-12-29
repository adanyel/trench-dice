// The bell of the odds: one bar for every total, with the curve drawn over them.

import { along } from './turn.js';
import { atLeast, outcome } from './rules.js';
import { oneIn, percent, rarity } from './dice.js';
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

const pen = document.createElement('canvas').getContext('2d');
const SHORT = { 'Out of Action': 'OoA', 'No Effect': 'None', 'Minor Hit': 'Minor' };

// Over the bars, how often each result comes up, and under it a thin strip as wide as the bars that give it.
// A success includes the critical ones, so its figure starts where the successes do and the critical stays at the far end.
function paintResults({ left, step, top, floor, font }, { kind, chances, results }, landed) {
  const { rem, family } = font;
  const wide = (text, size) => { pen.font = `600 ${size}px ${family}`; return pen.measureText(text).width; };
  const heads = results.map((result) => {
    const at = chances.flatMap(([t, p], i) => (p > 0 && outcome(kind, t).tone === result.tone ? [i] : []));
    return { ...result, from: left + at[0] * step + 1.5, to: left + (at.at(-1) + 1) * step - 1.5 };
  }).filter(({ from }) => from >= 0).sort((a, b) => a.from - b.from);
  const end = left + chances.length * step;
  for (const head of heads) {
    const { tone, to, from, share, change, lit } = head;
    head.size = rem * (lit ? 1.65 : 1.375);
    const reach = kind === 'hit' && tone === 'good' ? end - from - wide('100%', rem * 1.375) - rem * 2.5 : to - from;
    if (kind === 'injury' && wide(head.name, rem * 0.875) > reach + 4) head.name = SHORT[head.name] ?? head.name;
    head.figure = wide(share, head.size);
    head.more = change ? wide(change, rem * 0.75) + 4 : 0;
    if (kind === 'injury' && head.figure + head.more > reach + 4) head.more = 0;
    head.width = Math.max(head.figure + head.more, wide(head.name, rem * 0.875));
    head.x = kind === 'injury' ? (from + to - head.width) / 2 : tone === 'best' ? to - head.width : from;
  }
  // Results of one or two totals are narrower than their figures: these make room for each other, inside the chart.
  heads.forEach((head, i) => { head.x = Math.max(head.x, i ? heads[i - 1].x + heads[i - 1].width + 7 : left); });
  heads.reduceRight((limit, head) => { head.x = Math.min(head.x, limit - head.width); return head.x - 7; }, end);
  const figures = top + rem * 1.4, names = figures + rem * 1.05, strip = names + rem * 0.45, height = strip + 13 - top;
  const drawn = heads.map(({ name, tone, share, change, turn, lit, from, to, x, width, size, figure, more }, i) => {
    const middle = kind === 'injury', right = !middle && tone === 'best';
    const start = middle ? x + (width - figure - more) / 2 : right ? x + width - figure - more : x;
    const label = middle ? [x + width / 2, 'middle'] : right ? [x + width, 'end'] : [x, 'start'];
    return `<g class="head of-${tone}${lit ? ' lit' : landed ? ' past' : ''}">`
      + (i ? `<path class="limit" d="M${f(from - 1.5)} ${f(strip + 11)}V${f(floor)}"/>` : '')
      + `<rect x="${f(from)}" y="${f(strip)}" width="${f(to - from)}" height="7" rx="3"/><rect class="worn" x="${f(from)}" y="${f(strip)}" width="${f(to - from)}" height="7" rx="3"/>`
      + `<text class="share" x="${f(start)}" y="${f(figures)}" style="font-size:${f(size)}px">${share.replace('<', '&lt;').replace('>', '&gt;')}</text>`
      + (more ? `<text class="change${turn}" x="${f(start + figure + 4)}" y="${f(figures)}" style="font-size:${f(rem * 0.75)}px">${change}</text>` : '')
      + `<text class="name" x="${f(label[0])}" y="${f(names)}" text-anchor="${label[1]}" style="font-size:${f(rem * 0.875)}px">${name}</text></g>`;
  }).join('');
  return { drawn, height };
}

// The chart of the advanced mode: over each bar is how rare its total is, 1 roll in so many,
// and with a modifier the outlines show the same dice without it.
function paintBars({ left, right, top: ceiling, floor, font }, { kind, chances, plain, results }, picked, rolled) {
  const step = (right - left) / chances.length, bar = step - 3;
  const { drawn: heads, height } = paintResults({ left, step, top: ceiling, floor, font }, { kind, chances, results }, rolled !== null);
  const top = ceiling + height;
  const size = Math.min(17, Math.max(9, step * 0.56)), small = Math.max(10, size * 0.7), over = size + small + 9;
  const highest = Math.max(...chances.map(([, p]) => p), ...(plain ?? []).map(([, p]) => p));
  const y = (p) => floor - (p / highest) * (floor - top - over);
  const crowd = chances.length > 16 || step < 17;
  const body = (x, tall) => {
    const r = Math.min(3, tall, bar / 2);
    return `M${f(x - bar / 2)} ${f(floor)}v${f(r - tall)}q0 ${f(-r)} ${f(r)} ${f(-r)}h${f(bar - 2 * r)}q${f(r)} 0 ${f(r)} ${f(r)}v${f(tall - r)}z`;
  };
  return '<defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.24"/><stop offset="0.35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity="0.5"/></linearGradient></defs>'
    + heads
    + `<path class="ground-line" d="M${f(left)} ${f(floor + 0.5)}H${f(right)}"/>`
    + chances.map(([t, p], i) => {
      const x = left + (i + 0.5) * step, { tone } = outcome(kind, t), usual = plain?.[i][1] ?? 0;
      const mark = `${t === picked ? ' picked' : ''}${t === rolled ? ' rolled' : ''}`;
      const worth = rarity(p);
      const next = !mark && step < 17 && [picked, rolled].some((m) => m !== null && Math.abs(m - t) === 1);
      return (p > 0 ? `<path class="${tone}${mark}" d="${body(x, Math.max(1, floor - y(p)))}"/><path class="shine" d="${body(x, Math.max(1, floor - y(p)))}"/><path class="worn" d="${body(x, Math.max(1, floor - y(p)))}"/>` : '')
        + (usual ? `<path class="usual" d="${body(x, floor - y(usual))}"/>` : '')
        + (worth && !next && (mark || (step >= 15.5 && (step >= 21 || p > 0.0095))) ? /* so close together, `1 in 23k` would run over the next */ `<text class="worth${mark}" x="${f(x)}" y="${f(y(p) - 6 - size * 0.95)}" text-anchor="middle" style="font-size:${f(worth.length > 3 ? size * 0.85 : size)}px"><tspan style="font-size:${f(small)}px">1 in</tspan><tspan x="${f(x)}" dy="${f(size * 0.95)}">${worth}</tspan></text>` : '')
        + (mark || !crowd || i % 2 === 0 ? `<text class="total-label${mark}" x="${f(x)}" y="${f(floor + 17)}" text-anchor="middle">${minus(t)}</text>` : '');
    }).join('');
}

function paint({ left, right, top, floor, deep }, { kind, chances, plain, ceiling }, picked, rolled) {
  const first = chances[0][0], count = chances.length;
  const step = (right - left) / count;
  const x = (total) => left + (total - first + 0.5) * step;
  const y = (p) => floor - (Math.min(p, ceiling) / ceiling) * (floor - top);
  const bar = Math.min(step - 2, deep === undefined ? 24 : 40);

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
      + `<path class="${tone}${mark}" d="${shape}"/>${deep === undefined ? '' : `<path class="worn" d="${shape}"/>`}`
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
    if (same) {
      goal.results = now.results = next.results; // what came up stands out
      return moving ? undefined : draw();
    }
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
    pick(point) {
      const x = along(svg, point);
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
