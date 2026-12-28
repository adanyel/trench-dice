// A light tick under the finger when Roll is pressed.
// Android vibrates when asked to. An iPhone does not let a page ask, but it ticks by itself when a finger flips one of its own
// switches: an invisible one lies over the button, as large as it is. Only a real tap on the switch itself counts: one passed on
// by its label did nothing on an iPhone 13.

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
  input.className = 'tick';
  input.setAttribute('aria-hidden', 'true');
  button.append(input); // the tap goes on to the button
}

export function allowTick(value) {
  on = value;
  document.documentElement.classList.toggle('ticking', on); // the switches are only there with it: see dice.css
}

// `long` in milliseconds.
export function tick(long) {
  if (asks && on) navigator.vibrate(long);
}
