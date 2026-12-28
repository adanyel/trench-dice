// A light tick under the finger when Roll is pressed.
// Android vibrates when asked to. An iPhone does not let a page ask, but it ticks by itself when a finger lifts from one of its own
// switches, or from the label of one: an invisible label over the button, with a hidden switch, is enough. Only a real tap counts.

const asks = 'vibrate' in navigator && navigator.maxTouchPoints > 0;
const ticks = !asks && 'switch' in document.createElement('input') && navigator.maxTouchPoints > 0;
export const canTick = asks || ticks;
let on = false;

export function addTick(button) {
  if (!ticks) return;
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.tabIndex = -1;
  input.addEventListener('click', (event) => event.stopPropagation()); // the button has already had the tap on the label
  const label = document.createElement('label');
  label.className = 'tick';
  label.setAttribute('aria-hidden', 'true');
  label.append(input);
  button.append(label);
}

export function allowTick(value) {
  on = value;
  document.documentElement.classList.toggle('ticking', on); // the labels are only there with it: see dice.css
}

// `long` in milliseconds.
export function tick(long) {
  if (asks && on) navigator.vibrate(long);
}
