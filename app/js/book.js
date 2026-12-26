// The page of the log. Everything it shows about a game comes from that game alone: people share the phone.

import { oneIn, percent } from './dice.js';
import { nameOf, rollsOf } from './log.js';
import { count, fate, fateName, luck } from './luck.js';
import { outcome } from './rules.js';
import { isMade, record } from './stats.js';
import { describe, flat, isBloodbath, isSingle, minus, plural, remark, signed, singleName } from './words.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const draw = (tag, attributes, text = '') => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.textContent = text;
  return node;
};
const icon = (path, box = '0 0 24 24') => {
  const svg = draw('svg', { viewBox: box, 'aria-hidden': true });
  svg.append(draw('path', { d: path }));
  return svg;
};
const BIN = 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', PEN = 'M4 20l1-4L16 5l3 3L8 19z', NEXT = 'M1 1l8 8-8 8', BACK = 'M9 1L1 9l8 8';

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const REMEMBERED = 2; // of each kind; the list of rolls marks them all
const LEAST = 0.1; // a smaller gap than this, as a share of the rolls, doesn't fill a bar
const FEW = 10; // rolls: with fewer a percentage says little

const gap = (n) => { const text = Math.abs(n).toFixed(1); return text === '0.0' ? text : `${n > 0 ? '+' : '−'}${text}`; };
const share = (x) => `${Math.round(x * 100)}%`;
const short = (name) => (name.length > 9 ? `${name.slice(0, 8)}…` : name);
const button = (className, label, onclick, ...children) => {
  const node = el('button', { type: 'button', className, onclick }, ...children);
  if (label) node.setAttribute('aria-label', label);
  return node;
};

// `playing` says how many share the phone now, `name` what they are called now.
export function createBook({ log, ask, rename, startOver, playing, name }) {
  let opened = null; // the earlier game being read
  let tab = 'summary', filter = 'all', left = 0;

  const isCurrent = (game) => game.id === log.current.id;
  const nameIn = (game, n) => (isCurrent(game) ? name(n) : nameOf(game, n));
  const playersOf = (game) => [1, 2, 3, 4].filter((n) => n <= (isCurrent(game) ? playing() : 1) || (n < 3 ? game.rolls.some((r) => r.player > 1) : game.rolls.some((r) => r.player === n)))
    .map((n) => ({ n, name: '', ...record(rollsOf(game.rolls, n)) }))
    .map((p, _, all) => ({ ...p, name: all.length > 1 ? nameIn(game, p.n) : 'You' }));

  const change = async (game) => { await rename(game, playersOf(game).at(-1).n); show(); };
  const own = (tag, player, props = {}, ...children) => {
    const node = el(tag, props, ...children);
    node.dataset.player = player;
    return node;
  };
  const label = (p) => own('span', p.n, { className: 'whose', textContent: p.name });
  const card = (title, note, ...children) => el('section', { className: 'card' }, el('h3', { textContent: title }),
    ...(note ? [el('p', { className: 'drift', textContent: note })] : []), ...children);

  /* The summary */

  // As a share of their own rolls: whoever rolls more often has more successes and more misses, not more luck.
  function result(p, made, expected, of, title = label(p)) {
    const bar = own('i', p.n), track = el('span', { className: 'track' }, bar, el('s'));
    bar.style.width = share(made / of);
    track.lastChild.style.left = share(expected / of);
    return el('div', { className: 'result-of' }, title, el('b', { textContent: of < FEW ? `${made} of ${of}` : share(made / of) }), track, // a large 0% after one roll would say too much
      el('small', { textContent: of < FEW ? `${share(made / of)}, still few rolls` : `${made} of ${plural(of, 'roll')}` }), el('small', { textContent: `expected ${share(expected / of)}` }));
  }

  function successes(game, players, many) {
    return players.map((p) => {
      const title = many ? button('naming', `Change the names, ${p.name}`, () => change(game), label(p), icon(PEN)) : label(p);
      return p.rolls.length ? result(p, p.made, p.expected, p.rolls.length, title)
        : el('div', { className: 'result-of' }, title, el('small', { textContent: 'No rolls yet' }));
    });
  }

  // Each player's successes above or below the expected ones, roll after roll, in the order they were made.
  function course(game, players) {
    const W = 330, H = 132, L = 30, R = 66, right = W - R;
    const measured = game.rolls.filter((r) => !isSingle(r));
    const x = (i) => L + (i / measured.length) * (right - L);
    const top = Math.ceil(Math.max(2, ...players.flatMap((p) => p.drifts.map(Math.abs))));
    const y = (v) => H / 2 - (v / top) * (H / 2 - 8);
    const lines = players.filter((p) => p.rolls.length).map((p) => {
      let next = 0;
      const points = [[L, y(0)]];
      measured.forEach((r, i) => { if ((r.player ?? 1) === p.n) points.push([x(i + 1), y(p.drifts[next++])]); });
      return { p, points, end: points.at(-1), at: points.at(-1)[1] };
    });
    // The names must not cover each other: from the top each one keeps its distance, then from the bottom they are brought back in.
    const stack = [...lines].sort((a, b) => a.at - b.at), APART = 17;
    stack.forEach((l, i) => { l.at = Math.max(l.at, i ? stack[i - 1].at + APART : 8); });
    stack.toReversed().forEach((l, i, all) => { l.at = Math.min(l.at, i ? all[i - 1].at - APART : H - 8); });
    const svg = draw('svg', { class: 'course', viewBox: `0 0 ${W} ${H + 18}`, role: 'img', 'aria-label': players.map((p) => `${p.name}: ${gap(p.drift)}`).join(', ') });
    for (const v of [top, -top]) svg.append(draw('path', { class: 'grid', d: `M${L} ${y(v)}H${right}` }));
    svg.append(draw('path', { class: 'even', d: `M${L} ${y(0)}H${right}` }));
    for (const { p, points, end } of lines) {
      const line = draw('g', { 'data-player': p.n });
      line.append(draw('path', { class: 'line', d: `M${points.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}` }),
        draw('circle', { cx: end[0], cy: end[1], r: 4.5 }));
      svg.append(line);
    }
    for (const { p, at } of lines) if (players.length > 1) svg.append(draw('text', { class: 'end', x: right + 9, y: at + 5 }, short(p.name)));
    for (const v of [top, 0, -top]) svg.append(draw('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, flat(v)));
    svg.append(draw('text', { x: L, y: H + 14 }, clock.format(measured[0].at)), draw('text', { x: right, y: H + 14, 'text-anchor': 'end' }, clock.format(measured.at(-1).at)));
    return svg;
  }

  const strip = (p) => {
    const { from, count: missed, p: rarity } = p.streak;
    return el('div', { className: 'strip' }, label(p),
      ...(missed > 1 ? [el('small', {}, `${missed} missed in a row, `, el('b', { textContent: oneIn(rarity) }))] : []),
      own('span', p.n, { className: 'ticks', role: 'img', ariaLabel: `${p.made} of ${p.rolls.length} made` },
        ...p.rolls.map((r, i) => el('i', { className: `${isMade(r) ? 'made-it' : ''}${missed > 1 && i >= from && i < from + missed ? ' worst' : ''}` }))));
  };

  function remembered(game, active, many) {
    const found = luck(game.rolls), odd = [...found.lucky.slice(0, REMEMBERED), ...found.unlucky.slice(0, REMEMBERED)];
    const all = found.lucky.length + found.unlucky.length;
    return card('Against the odds', '',
      ...active.map((p) => el('div', { className: 'tally' }, label(p), el('span', { textContent: count(luck(p.rolls)) }))),
      ...odd.map((r) => el('div', { className: 'odd' }, el('b', { textContent: minus(r.total) }),
        el('span', {}, fateName(fate(r)), el('small', { textContent: `${many ? `${nameIn(game, r.player ?? 1)}, ` : ''}${describe(r)}` })),
        el('small', { textContent: `${percent(fate(r).p)} chance of ${fate(r).goal}+` }))),
      ...(all > odd.length ? [button('see-all', '', () => { tab = 'rolls'; filter = 'odd'; show(); pages().scrollTop = 0; }, `See all ${all}`)] : []),
      el('p', { className: 'drift rule', textContent: 'Lucky: a success, Down or Out of Action that had a chance of 20% or lower; super lucky, 5% or lower. Unlucky: a better result had 80% or higher.' }));
  }

  // The Simple view doesn't say whether a roll was an Action or an Injury, so there is nothing to count for whoever uses it.
  function unsaid(players) {
    const names = players.filter((p) => p.rolls.some((r) => !r.kind)).map((p) => p.name);
    return names.length ? [el('p', { className: 'drift rule', textContent: `Not counted: normal injury rolls made in the Simple view, by ${names.join(', ')}.` })] : [];
  }

  // From the answer to the details: how it went, what counted most, how it came to that, the single rolls.
  function summary(game) {
    const players = playersOf(game), many = players.length > 1, active = players.filter((p) => p.rolls.length);
    if (!active.length) return [card('Players', '', ...successes(game, players, many))];
    const hurt = active.filter((p) => p.injuries);
    return [
      card('Successes', 'Rolls of 7 or more. White mark: expected with those dice.', ...successes(game, players, many)),
      ...(hurt.length ? [card('Out of Action', 'Injury rolls of 9 or more.', ...hurt.map((p) => result(p, p.out, p.outExpected, p.injuries)), ...unsaid(active))] : []),
      card('Luck during the game', 'Successes gained or lost against the expected ones.', course(game, players)),
      card('Roll by roll', 'Full: made. Empty: missed. Outlined: the longest run of misses.', ...active.map(strip)),
      remembered(game, active, many),
    ];
  }

  /* The rolls */

  const kindOf = (r) => {
    if (isSingle(r)) return `${singleName(r)}${remark(r) ? `, ${remark(r)}` : ''}`;
    const parts = [r.kind === 'hit' ? 'Action' : isBloodbath(r) || r.deadly ? describe({ ...r, mod: 0, injury: 0 }) : r.kind === 'injury' ? 'Injury' : ''];
    if (r.mod) parts.push(signed(r.mod));
    if (r.injury) parts.push(`injury\u00a0${flat(r.injury)}`);
    return parts.filter(Boolean).join(', ') || describe(r);
  };

  function line(game, r, many) {
    const odd = fate(r), n = r.player ?? 1;
    return own('li', n, {},
      el('time', {}, clock.format(r.at), ...(many ? [el('span', { textContent: nameIn(game, n) })] : [])),
      el('div', {}, el('div', { className: 'thrown' }, ...r.dice.map((d, i) => el(r.kept.includes(i) ? 'span' : 's', { textContent: d }))),
        el('small', {}, kindOf(r), ...(odd ? [el('b', { textContent: `${fateName(odd)}, ${percent(odd.p)} chance of ${odd.goal}+` })] : []))),
      el('div', { className: 'got' }, el('strong', { textContent: minus(r.total) }), ...(r.kind && !isSingle(r) ? [el('small', { textContent: outcome(r.kind, r.total).name })] : [])));
  }

  function rolls(game) {
    const many = playersOf(game).length > 1;
    const choices = [['all', 'All'], ...(many ? playersOf(game).map((p) => [p.n, p.name]) : []), ['odd', 'Against the odds']];
    if (!choices.some(([id]) => id === filter)) filter = 'all';
    const found = game.rolls.filter((r) => (filter === 'all' ? true : filter === 'odd' ? fate(r) : (r.player ?? 1) === filter));
    return [
      el('div', { className: 'filters' }, ...choices.map(([id, text]) => {
        const choice = button('', '', () => { filter = id; show(); }, text);
        choice.setAttribute('aria-pressed', filter === id);
        return choice;
      })),
      found.length ? el('ol', { className: 'rolls' }, ...found.toReversed().map((r) => line(game, r, many)))
        : el('p', { className: 'drift', textContent: filter === 'odd' ? 'Every roll went about as expected.' : 'No rolls yet.' }),
    ];
  }

  /* The page */

  function page(game) {
    const amount = plural(game.rolls.length, 'roll'), now = isCurrent(game);
    const remove = async () => {
      if (!await ask(now ? `Delete the game you are playing and its ${amount}?` : `Delete this game and its ${amount}?`, 'Delete game', 'Keep')) return;
      log.remove(game.id);
      $('warning').hidden = log.saved;
      if (now) startOver();
      close();
    };
    const tabs = el('div', { className: 'halves', role: 'group', ariaLabel: 'What to show' }, ...[['summary', 'Summary'], ['rolls', 'Rolls']].map(([id, text]) => {
      const half = button('', '', () => { tab = id; show(); }, text);
      half.setAttribute('aria-pressed', tab === id);
      return half;
    }));
    return [
      ...(now ? [] : [button('back', '', close, icon(BACK, '0 0 10 18'), 'All games')]),
      el('div', { className: 'title' }, el('div', {}, el('h2', { textContent: now ? 'This game' : 'Earlier game' }), el('p', { className: 'drift', textContent: `${day.format(game.startedAt)} · ${amount}` })),
        button('plain bin', `Delete game, ${day.format(game.startedAt)}`, remove, icon(BIN))),
      tabs, ...(tab === 'rolls' ? rolls(game) : summary(game)),
    ];
  }

  const above = (p) => (p.rolls.length ? p.drift / p.rolls.length : 0);

  // One line for each earlier game. The bars compare its own players with each other, never with another game.
  function entry(game) {
    const players = playersOf(game), many = players.length > 1, most = Math.max(LEAST, ...players.map((p) => Math.abs(above(p))));
    const bars = el('span', { className: 'balance', role: 'img', ariaLabel: players.map((p) => `${p.name} ${gap(above(p) * 100)} points`).join(', ') }, ...players.map((p) => {
      const bar = own('i', p.n, { className: above(p) < 0 ? 'under' : '' });
      bar.style.width = `${(Math.abs(above(p)) / most) * 50}%`;
      return bar;
    }));
    return button('game', '', () => { left = pages().scrollTop; opened = game.id; tab = 'summary'; filter = 'all'; show(); pages().scrollTop = 0; },
      el('span', {}, day.format(game.startedAt), el('small', { textContent: `${many ? `${players.map((p) => p.name).join(', ')} · ` : ''}${plural(game.rolls.length, 'roll')}` })), bars, icon(NEXT, '0 0 10 18'));
  }

  const pages = () => $('current').parentElement;
  function close() {
    const back = opened !== null;
    opened = null;
    show();
    if (back) pages().scrollTop = left;
  }

  function show() {
    const past = log.previous.find((g) => g.id === opened), game = past ?? log.current;
    if (!past) opened = null;
    $('new-game').hidden = !!past || !log.current.rolls.length;
    $('current').replaceChildren(...(game.rolls.length ? page(game) : [
      el('p', { textContent: 'No rolls yet. Every roll you make is saved here.' }),
      ...(playing() > 1 ? summary(game) : []),
    ]));
    $('previous').replaceChildren(...(past || !log.previous.length ? [] : [
      el('h2', { className: 'past', textContent: 'Previous games' }),
      ...(log.previous.some((g) => playersOf(g).length > 1) ? [el('p', { className: 'drift', textContent: 'Who was luckier in each game: to the right of the line, more successes than expected.' })] : []),
      ...log.previous.map(entry)]));
    $('save-csv').hidden = !!past || (!log.current.rolls.length && !log.previous.length);
  }

  return {
    open() { opened = null; tab = 'summary'; filter = 'all'; show(); },
    rename: change,
  };
}
