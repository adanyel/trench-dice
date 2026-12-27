// The lettering picked by the player. The typefaces themselves are in letters.css.

const KEY = 'trench-dice-letters';

export const LETTERS = [
  { id: 'trench', name: 'Trench' },
  { id: 'gothic', name: 'Gothic' },
  { id: 'soldier', name: 'Soldier' },
  { id: 'bible', name: 'Old Bible' },
  { id: 'dispatch', name: 'Dispatch' },
  { id: 'cathedral', name: 'Cathedral' },
  { id: 'psalter', name: 'Psalter' },
  { id: 'rebel', name: 'Rebel' },
  { id: 'wire', name: 'Barbed Wire' },
  { id: 'gore', name: 'Gore' },
  { id: 'stencil', name: 'Stencil' },
  { id: 'mud', name: 'Mud' },
];

export const currentLetters = () => document.documentElement.dataset.letters;

export function setLetters(id) {
  const { id: known } = LETTERS.find((l) => l.id === id) ?? LETTERS[0];
  document.documentElement.dataset.letters = known;
  try { localStorage.setItem(KEY, known); } catch { /* lasts until closing */ }
}

// The size of the text, in hundredths of the usual one.
const SIZE_KEY = 'trench-dice-type';
export const SIZES = { min: 80, max: 130, step: 10, usual: 100 };
let size = SIZES.usual;
export const currentSize = () => size;
export function setSize(value) {
  size = Math.max(SIZES.min, Math.min(SIZES.max, Number(value) || SIZES.usual));
  document.documentElement.style.setProperty('--type', size / 100);
  try { localStorage.setItem(SIZE_KEY, size); } catch { /* lasts until closing */ }
}

export function startLetters() {
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* use the first one */ }
  setLetters(saved);
  try { saved = localStorage.getItem(SIZE_KEY); } catch { /* the usual one */ }
  setSize(saved);
}
