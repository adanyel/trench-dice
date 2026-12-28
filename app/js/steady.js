// Two quick taps zoom the page on an iPhone, even with `touch-action: manipulation`.
// On the main screen, which never scrolls, no tap is left to the browser: each one is stopped and pressed by hand.
// In lists and menus, which do scroll, only the second of two quick taps is.

const QUICK_MS = 500;
const DRIFT = 10; // px a finger may slide and still be tapping
const PRESSABLE = 'button, a, summary, label, input';

export function neverZoom() {
  let last = -Infinity;
  const fingers = new Map(); // where each one came down

  function lift(event) {
    for (const t of event.changedTouches) {
      const start = fingers.get(t.identifier);
      fingers.delete(t.identifier);
      if (!start || !event.cancelable) continue;
      const quick = event.timeStamp - last < QUICK_MS;
      last = event.timeStamp;
      const still = Math.hypot(t.clientX - start.x, t.clientY - start.y) < DRIFT;
      const ticks = start.on.closest('.tick');
      if (ticks && !quick && still) continue; // an iPhone only ticks for a tap of its own: see tick.js
      const target = (ticks?.parentElement ?? start.on).closest(PRESSABLE);
      if (target?.matches('input, label')) continue; // the colour picker only opens for a real tap
      if (start.free ? target?.matches('a') : !quick || !still) continue;
      event.preventDefault();
      // On the main screen a thumb may slide a little, as long as it lifts from the same button.
      const near = still || (start.free && !start.together);
      if (near && target?.contains(document.elementFromPoint(t.clientX, t.clientY))) target.click();
    }
  }

  document.addEventListener('touchstart', ({ target, touches, changedTouches }) => {
    const free = !!target.closest('#screen') && !target.closest('.panel, .odds');
    for (const t of changedTouches) {
      fingers.set(t.identifier, { x: t.clientX, y: t.clientY, on: target, free, together: touches.length > 1 });
    }
    // On the target too: if something redraws what is under the finger, the page never hears it lift.
    target.addEventListener('touchend', lift, { passive: false });
    const done = ({ type, changedTouches: gone }) => {
      if (type === 'touchcancel') for (const t of gone) fingers.delete(t.identifier);
      if ([...fingers.values()].some(({ on }) => on === target)) return;
      target.removeEventListener('touchend', lift);
      target.removeEventListener('touchend', done);
      target.removeEventListener('touchcancel', done);
    };
    target.addEventListener('touchend', done);
    target.addEventListener('touchcancel', done);
  }, { passive: true });
  document.addEventListener('touchend', lift, { passive: false });
}
