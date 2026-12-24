// Two quick taps zoom the page on an iPhone, even with `touch-action: manipulation`.
// The second one is stopped here, and pressed again by hand when it was on a button, so none gets lost.

const QUICK_MS = 400;
const PRESSABLE = 'button, a, summary, label, input';

export function neverZoom() {
  let last = -Infinity, start = null;
  document.addEventListener('touchstart', ({ touches, changedTouches: [t] }) => {
    start = touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  document.addEventListener('touchend', (event) => {
    const [t] = event.changedTouches;
    const tap = start && Math.hypot(t.clientX - start.x, t.clientY - start.y) < 10;
    if (!tap) return;
    const quick = event.timeStamp - last < QUICK_MS;
    last = event.timeStamp;
    if (!quick || !event.cancelable) return;
    const target = event.target.closest(PRESSABLE);
    if (target?.matches('input, label')) return; // the colour picker only opens for a real tap
    event.preventDefault();
    if (target && target.contains(document.elementFromPoint(t.clientX, t.clientY))) target.click();
  }, { passive: false });
}
