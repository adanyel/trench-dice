// The panel of modifiers of the advanced mode: what applies to a roll, and what it is worth (pages 21 to 27).

import { flat, minus } from './words.js';

// `dice` counts in the dice modifier; `way` keeps shooting and melee apart; `needs` is what must be true as well.
export const MARKS = {
  hit: [
    { title: 'Shooting', of: [
      { id: 'cover', name: 'Target in cover', tag: 'Cover', dice: -1, way: 'shoot' },
      { id: 'far', name: 'Long range', note: 'not with a shotgun', dice: -1, way: 'shoot' },
      { id: 'high', name: 'Higher ground', note: '3” or more', dice: 1, way: 'shoot' },
    ] },
    { title: 'Melee', of: [
      { id: 'dive', name: 'Diving charge', dice: 1, way: 'melee' },
      { id: 'offhand', name: 'Off-hand weapon', tag: 'Off-hand', dice: -1, way: 'melee' },
      { id: 'obstacle', name: 'Defended obstacle', tag: 'Obstacle', dice: -1, way: 'melee' },
      { id: 'fear', name: 'Causes fear', note: 'only the target', tag: 'Fear', dice: -1, way: 'melee' },
      { id: 'block', name: 'Blocks charges', note: 'after a charge', tag: 'Blocked', dice: -1, way: 'melee' },
    ] },
    { title: 'Any action', of: [{ id: 'floored', name: 'Model is Down', tag: 'Down', dice: -1 }] },
  ],
  injury: [
    { title: 'The hit', of: [
      { id: 'critical', name: 'Critical success', tag: 'Critical', dice: 1 },
      { id: 'prone', name: 'Target Down', note: 'melee only', dice: 1, way: 'melee' },
    ] },
    { title: 'Weapon', of: [
      { id: 'keen', name: 'Critical weapon', note: 'on a critical success', tag: '', dice: 1, needs: 'critical' },
      { id: 'shotgun', name: 'Shotgun', note: 'at long range', dice: -1, way: 'shoot' },
      { id: 'pierce', name: 'Pierces armour', worth: '1 less', part: 'armour' },
      { id: 'ignore', name: 'Ignores armour', worth: 'none', part: 'armour' },
    ] },
    { title: 'Extra Blood Marker', row: true, of: [
      { id: 'fire', name: 'Fire', blood: 1 }, { id: 'gas', name: 'Gas', blood: 1 }, { id: 'shrapnel', name: 'Shrapnel', blood: 1 },
    ] },
  ],
};

const ALL = Object.values(MARKS).flat().flatMap(({ of }) => of);
const find = (id) => ALL.find((mark) => mark.id === id);

// Switches one on or off, with what depends on it and without what can't be true at the same time.
export function toggle(list, id) {
  if (list.includes(id)) return list.filter((other) => other !== id && find(other).needs !== id);
  const { way, part, needs } = find(id);
  const clash = (other) => (way && find(other).way && find(other).way !== way) || (part && find(other).part === part);
  return [...list.filter((other) => !clash(other)), ...(needs && !list.includes(needs) ? [needs] : []), id];
}

export const diceOf = (list) => list.reduce((sum, id) => sum + (find(id).dice ?? 0), 0);
export const bloodOf = (list) => list.reduce((sum, id) => sum + (find(id).blood ?? 0), 0);
export const withoutDice = (list) => list.filter((id) => !find(id).dice);
export const armourLeft = (armour, list) => (list.includes('ignore') ? 0 : Math.max(0, armour - list.includes('pierce')));

const bloodTag = (list) => { const n = bloodOf(list); return n ? [{ text: `+${n} Blood Marker${n > 1 ? 's' : ''}`, blood: true }] : []; };

// The short labels under the dice. Once rolled only the Blood Markers are left: the rest is already in the result.
export function tags(list, { armour = 0, injury = 0 }, rolled) {
  if (rolled) return bloodTag(list);
  const named = list.map(find).filter(({ dice, tag }) => dice && tag !== '').map(({ id, name, tag = name, dice }) =>
    ({ text: `${tag} ${flat(dice + (id === 'critical' && list.includes('keen')))}D` }));
  if (list.includes('ignore')) named.push({ text: 'Armour ignored' });
  else if (armour && !list.includes('pierce')) named.push({ text: `Armour ${minus(-armour)}` });
  if (list.includes('pierce')) named.push({ text: armour ? `Armour ${minus(-armour)}, pierced: ${minus(-armourLeft(armour, list) || 0)}` : 'Pierces armour' });
  if (injury) named.push({ text: `Injury ${flat(injury)}` });
  return [...named, ...bloodTag(list)];
}

const button = ({ id, name, note, dice, worth = dice ? `${flat(dice)}D` : '' }) =>
  `<button type="button" data-mark="${id}" aria-pressed="false"><span>${name}${note ? `<small>${note}</small>` : ''}</span>${worth ? `<em>${worth}</em>` : ''}</button>`;
export const panel = (most) => Object.entries(MARKS).map(([kind, groups]) => `<div data-kind="${kind}">${groups.map(({ title, row, of }) =>
  `<h3>${title}</h3><div class="${row ? 'line' : 'pairs'}">${of.map(button).join('')}</div>`).join('')}${kind === 'injury'
  ? `<h3>Armour and shield of the target</h3><div class="line">${Array.from({ length: most + 1 }, (_, n) =>
    `<button type="button" data-armour="${n}" aria-pressed="false">${minus(-n || 0)}</button>`).join('')}</div>
    <h3>Other weapons and abilities</h3><div id="wound-place"></div>` : ''}</div>`).join('');
