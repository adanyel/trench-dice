// Who is playing, from which side of the table, and whose turn it is to roll.
// Both windows stay as the phone lies, whoever has it: they are a map of the table, and the keyboard never turns.

import { SEATS } from './turn.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const ALL = [1, 2, 3, 4];
const ARROW = { N: 'M12 4v15M6 13l6 6 6-6', F: 'M12 20V5M6 11l6-6 6 6', L: 'M20 12H5M11 6l-6 6 6 6', R: 'M4 12h15M13 6l6 6-6 6' };
const arrow = (seat) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROW[seat]}"/></svg>`;

// Where they sit until they say otherwise.
export const USUAL = { 1: ['N'], 2: ['N', 'F'], 3: ['N', 'L', 'R'], 4: ['N', 'F', 'L', 'R'] };
export const isSeating = (seats, count) => Array.isArray(seats) && seats.length === count && seats.every((s) => Object.hasOwn(SEATS, s));

// Calls back with what was chosen, or null. Without `seating`, for an earlier game, only the names are asked.
// `called(n, count)` is what a player without a name is called.
export function askTable({ count, names = {}, seating, called }) {
  const box = $('names');
  const chosen = seating && Object.fromEntries(Object.entries(seating).map(([n, seats]) => [n, [...seats]]));
  const rows = ALL.map((n) => {
    const input = el('input', { type: 'text', maxLength: 14, value: names[n] ?? '', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', oninput: draw });
    input.setAttribute('autocapitalize', 'words');
    const sides = el('div', { className: 'where', role: 'group' }, ...Object.entries(SEATS).map(([seat, title]) => {
      const button = el('button', { type: 'button', innerHTML: arrow(seat), onclick: () => { chosen[count][n - 1] = seat; draw(); } });
      button.setAttribute('aria-label', title);
      button.dataset.seat = seat;
      return button;
    }));
    const row = el('div', { className: 'person' }, input, sides);
    row.dataset.player = n;
    return { n, input, sides, row };
  });

  function draw() {
    for (const button of $('how-many').children) button.setAttribute('aria-pressed', Number(button.textContent) === count);
    for (const { n, input, sides, row } of rows) {
      row.hidden = n > count;
      if (n > count) continue;
      input.placeholder = called(n, count);
      input.setAttribute('aria-label', `Name, ${called(n, count)}`);
      sides.setAttribute('aria-label', `Side of the table, ${called(n, count)}`);
      if (chosen) for (const button of sides.children) button.setAttribute('aria-pressed', chosen[count][n - 1] === button.dataset.seat);
    }
    if (!chosen) return;
    $('map').replaceChildren(el('span', { className: 'board' }), ...Object.keys(SEATS).map((seat) => {
      const side = el('div', { className: `at-${seat}` }, ...rows.filter(({ n }) => n <= count && chosen[count][n - 1] === seat).map(({ n, input }) => {
        const label = el('span', { textContent: input.value.trim() || called(n, count) });
        label.dataset.player = n;
        return label;
      }));
      return side;
    }));
  }

  $('how-many').replaceChildren(...ALL.slice(1).map((n) => el('button', { type: 'button', textContent: n, onclick: () => { count = n; draw(); } })));
  for (const id of ['how-many', 'map', 'sides-head']) $(id).hidden = !chosen;
  box.classList.toggle('only-names', !chosen);
  $('people').replaceChildren(...rows.map(({ row }) => row));
  draw();
  box.returnValue = '';
  box.showModal();
  box.scrollTop = 0;
  return new Promise((resolve) => {
    box.addEventListener('close', () => resolve(box.returnValue !== 'yes' ? null
      : { count, seating: chosen, names: Object.fromEntries(rows.filter(({ n }) => n <= count).map(({ n, input }) => [n, input.value])) }), { once: true });
  });
}

// Each name faces its own player. Calls back with the one tapped, or null.
export function askWho({ seats, now, name }) {
  const box = $('seats');
  let who = null;
  const banks = Object.keys(SEATS).map((seat) => {
    const people = seats.map((at, i) => [at, i + 1]).filter(([at]) => at === seat).map(([, n]) => {
      const button = el('button', { type: 'button', className: 'seat', onclick: () => { who = n; box.close(); } },
        el('span', {}, el('b', { textContent: name(n) }), el('small', { textContent: n === now ? 'now playing' : 'tap to play' })));
      button.dataset.player = n;
      if (n === now) button.setAttribute('aria-current', 'true');
      return button;
    });
    return people.length ? el('div', { className: `bank at-${seat}` }, ...people) : null;
  }).filter(Boolean);
  const middle = el('button', { type: 'button', className: 'middle', textContent: 'Who is rolling?', onclick: () => box.close() });
  middle.setAttribute('aria-label', 'Who is rolling? Close without changing');
  box.replaceChildren(...banks, middle);
  box.showModal();
  return new Promise((resolve) => { box.addEventListener('close', () => resolve(who), { once: true }); });
}
