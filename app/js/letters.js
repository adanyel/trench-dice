// The lettering picked by the player. The typefaces themselves are in letters.css.

const KEY = 'trench-dice-letters';

export const LETTERS = [
  { id: 'trench', name: 'Trench' },
  { id: 'gothic', name: 'Gothic' },
  { id: 'soldier', name: 'Soldier' },
  { id: 'bible', name: 'Old Bible' },
  { id: 'dispatch', name: 'Dispatch' },
  { id: 'cathedral', name: 'Cathedral' },
];

export const currentLetters = () => document.documentElement.dataset.letters;

export function setLetters(id) {
  const { id: known } = LETTERS.find((l) => l.id === id) ?? LETTERS[0];
  document.documentElement.dataset.letters = known;
  try { localStorage.setItem(KEY, known); } catch { /* lasts until closing */ }
}

export function startLetters() {
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* use the first one */ }
  setLetters(saved);
}
