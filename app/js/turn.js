// Turns the page towards the side of the table where a player sits: N near, F far, L left, R right.
// The phone itself does not move, so for the sides the page is laid out as wide as the screen is tall.

export const SEATS = { N: 'Near', F: 'Far', L: 'Left', R: 'Right' };
const CLASSES = { F: ['flipped'], L: ['quarter', 'to-left'], R: ['quarter', 'to-right'] };

let quarter = false;
const written = new Map(); // every rule that asks about the screen, with its own words

const OTHER = { width: 'height', height: 'width', landscape: 'portrait', portrait: 'landscape' };
export const swapped = (query) => query.replace(/\b(width|height|landscape|portrait)\b/g, (word) => OTHER[word]);

function collect(rules) {
  for (const rule of rules) {
    if (rule.media && /width|height|orientation/.test(rule.media.mediaText)) written.set(rule, rule.media.mediaText);
    if (rule.cssRules) collect(rule.cssRules);
  }
}

// The style sheets ask how wide and tall the screen is; on its side the page needs the opposite answers.
function askAgain() {
  if (!written.size) for (const sheet of document.styleSheets) collect(sheet.cssRules);
  for (const [rule, text] of written) rule.media.mediaText = quarter ? swapped(text) : text;
}

export function face(seat) {
  const { classList } = document.documentElement, turned = seat === 'L' || seat === 'R';
  classList.remove('flipped', 'quarter', 'to-left', 'to-right');
  classList.add(...CLASSES[seat] ?? []);
  if (turned === quarter) return;
  quarter = turned;
  askAgain();
}

// Like matchMedia, for the page as it is laid out.
export const matches = (query) => matchMedia(quarter ? swapped(query) : query).matches;

// How far along a node, from its own left edge, a point of the screen is.
export function along(node, { clientX, clientY }) {
  const { left, right, top, bottom } = node.getBoundingClientRect(), { classList } = document.documentElement;
  if (classList.contains('flipped')) return right - clientX;
  if (!quarter) return clientX - left;
  return classList.contains('to-left') ? clientY - top : bottom - clientY;
}

function measure() {
  const { style } = document.documentElement, { clientWidth, clientHeight } = document.body;
  style.setProperty('--page-w', `${clientWidth}px`);
  style.setProperty('--page-h', `${clientHeight}px`);
}
export function watchPage() {
  measure();
  addEventListener('resize', measure);
}
