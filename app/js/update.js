// Finds a new version and puts it in place with one tap, without closing the app.

const HOUR = 3600000;

// `tell(state)` hears `ready` when a new copy waits on the device, then what comes of a tap: `checking`, `loading`,
// `latest`, `offline` or `failed`. `reload` opens the page again. Returns what to do at a tap.
export function createUpdate({ workers, register, tell, reload, page = document, now = Date.now }) {
  if (!workers) return async () => reload(); // no copy on the device: the page itself is always the latest
  let copy = null, asked = now(), wanted = false, busy = false;

  // Resolves to true once the copy that is arriving is complete.
  const arrival = (worker) => new Promise((done) => {
    const look = () => {
      if (worker.state === 'installed' || worker.state === 'activating' || worker.state === 'activated') done(true);
      else if (worker.state === 'redundant') done(false);
    };
    worker.addEventListener('statechange', look);
    look();
  });
  const follow = async () => {
    const worker = copy.waiting ?? copy.installing;
    if (worker && workers.controller && await arrival(worker) && copy.waiting && !busy) tell('ready');
  };

  const registered = register().then((found) => {
    copy = found;
    copy.addEventListener('updatefound', follow);
    follow();
  }, () => {});
  // An app left open for days hears of new versions too.
  page.addEventListener('visibilitychange', () => {
    if (page.hidden || !copy || now() - asked < HOUR) return;
    asked = now();
    copy.update().catch(() => {});
  });
  workers.addEventListener('controllerchange', () => { if (wanted) reload(); });

  return async () => {
    if (busy) return;
    busy = true;
    await registered;
    if (!copy) { reload(); return; }
    if (!copy.waiting) {
      tell('checking');
      try { await copy.update(); } catch { busy = false; tell('offline'); return; }
      asked = now();
    }
    const arriving = copy.waiting ?? copy.installing;
    if (!arriving) { busy = false; tell('latest'); return; }
    tell('loading');
    if (!await arrival(arriving)) { busy = false; tell('failed'); return; }
    wanted = true;
    if (copy.waiting) copy.waiting.postMessage('take over'); // see sw.js; then `controllerchange` opens the page again
    else reload();
  };
}
