// Keeps the screen on while the app is in front.
// Browsers allow it only on https (or localhost); elsewhere the phone sleeps as usual.

export function keepAwake() {
  if (!('wakeLock' in navigator)) return;
  let lock = null, asking = false;

  const hold = async () => {
    if (asking || document.hidden || (lock && !lock.released)) return;
    asking = true;
    try { lock = await navigator.wakeLock.request('screen'); } catch { /* refused, for example in Low Power Mode: the next tap tries again */ }
    asking = false;
  };

  hold();
  document.addEventListener('visibilitychange', hold); // the lock is lost whenever the app is left
  document.addEventListener('pointerup', hold); // some phones only grant it after a tap
}
