// The log as a table for a spreadsheet: one line for each roll.

import { sideOf } from './log.js';
import { chance, fate, fateName } from './luck.js';
import { NORMAL, isBloodbath, isSingle, singleName } from './words.js';

const HEAD = ['Game', 'Date', 'Time', 'Side', 'Player', 'Roll', 'Bloodbath', 'Deadly', 'Dice modifier', 'Injury modifier', 'Dice', 'Kept', 'Total', 'Chance of 7+ (%)', 'Luck'];
const KINDS = { hit: 'Action', injury: 'Injury' };

const two = (n) => String(n).padStart(2, '0');
export const day = (at) => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
const hour = (at) => { const d = new Date(at); return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };

// Spreadsheets that write decimals with a comma expect semicolons between the columns.
export const commaDecimals = (locale) => (1.5).toLocaleString(locale).includes(',');

// A name is free text: it must not break the columns nor be read as a formula.
const written = (name) => {
  const text = /^[=+\-@]/.test(name) ? `'${name}` : name;
  return /[",;\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

// `games` from the oldest to the newest.
export function toCsv(games, comma = false) {
  const number = (n) => (comma ? String(n).replace('.', ',') : String(n));
  const rows = games.filter((g) => g.rolls.length).flatMap((game, i) => game.rolls.map((r) => [
    i + 1, day(r.at), hour(r.at), game.rolls.some((x) => x.player > 1) ? sideOf(game.rolls, r.player ?? 1) : '', written(game.names?.[r.player ?? 1] ?? ''), isSingle(r) ? singleName(r) : KINDS[r.kind] ?? '',
    !isSingle(r) && isBloodbath(r) ? 'yes' : 'no', !isSingle(r) && (r.deadly || r.base > NORMAL + 1) ? 'yes' : 'no',
    r.mod, r.injury ?? 0, r.dice.join(' '), r.kept.map((k) => r.dice[k]).join(' '), r.total,
    isSingle(r) ? '' : number(Math.round(chance(r) * 1000) / 10), fate(r) ? fateName(fate(r)).toLowerCase() : '']));
  return `${[HEAD, ...rows].map((row) => row.join(comma ? ';' : ',')).join('\r\n')}\r\n`;
}

// On a phone the share sheet offers to save the file or send it; elsewhere it is a plain download.
export async function saveFile(name, text) {
  const file = new File(['\ufeff', text], name, { type: 'text/csv' }); // the mark tells Excel it is UTF-8
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return; // closed without choosing
    }
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
