// The lettering picked by the player. The typefaces themselves are in letters.css.

const KEY = 'trench-dice-letters';

export const LETTERS = [ // the first is the usual one
  { id: 'rebel', name: 'Rebel' },
  { id: 'trench', name: 'Trench' },
  { id: 'gothic', name: 'Gothic' },
  { id: 'soldier', name: 'Soldier' },
  { id: 'bible', name: 'Old Bible' },
  { id: 'dispatch', name: 'Dispatch' },
  { id: 'cathedral', name: 'Cathedral' },
  { id: 'psalter', name: 'Psalter' },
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

// The size of the text, in hundredths of the usual one, which is 0.9 of the sizes in the stylesheets.
const SIZE_KEY = 'trench-dice-size', OLD_SIZE_KEY = 'trench-dice-type', USUAL = 0.9;
export const SIZES = { min: 50, max: 140, step: 10, usual: 100 };
let size = SIZES.usual;
export const currentSize = () => size;
export function setSize(value) {
  size = Math.max(SIZES.min, Math.min(SIZES.max, Number(value) || SIZES.usual));
  document.documentElement.style.setProperty('--type', Math.round(size * USUAL) / 100);
  try { localStorage.setItem(SIZE_KEY, size); } catch { /* lasts until closing */ }
}

// Up to version 60 the usual looks were Trench at what is now 110%, saved even if nobody had picked them:
// they give way to the new ones. Any other choice stays, a size as the nearest step of the new scale.
export function updated({ letters, size: now, old }) {
  if (now) return { letters, size: now };
  const { step } = SIZES;
  return { letters: letters === 'trench' ? null : letters, size: old && old !== '100' ? Math.round(old / USUAL / step) * step : null };
}

export function startLetters() {
  let saved = {};
  try {
    saved = updated({ letters: localStorage.getItem(KEY), size: localStorage.getItem(SIZE_KEY), old: localStorage.getItem(OLD_SIZE_KEY) });
    localStorage.removeItem(OLD_SIZE_KEY);
  } catch { /* the usual ones */ }
  setLetters(saved.letters);
  setSize(saved.size);
}
