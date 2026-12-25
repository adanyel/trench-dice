// Tells when nobody has touched the app for a while, so that what only decorates can stop and spare the battery.
// The screen stays on all the same: see awake.js.

export const REST_MS = 30000;

// `rest(true)` after the last touch, `rest(false)` as soon as there is another. While `busy()` it waits.
export function whenIdle(rest, busy, page = document) {
  let last = performance.now(), resting = false, timer = 0;
  const look = () => {
    const left = last + REST_MS - performance.now();
    if (left > 0 || busy()) { timer = setTimeout(look, Math.max(left, 1000)); return; }
    timer = 0;
    resting = true;
    rest(true);
  };
  const touched = () => {
    last = performance.now();
    if (!timer) timer = setTimeout(look, REST_MS); // one timer, not one for every movement
    if (!resting) return;
    resting = false;
    rest(false);
  };
  for (const sign of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'visibilitychange']) {
    page.addEventListener(sign, touched, { passive: true, capture: true });
  }
  touched();
}
