// Puts a new version in place, only when somebody asks for it with a tap: the app never looks for one by itself.
// The copy on the device is a cache named after its version; which one is in use is written in another cache: see sw.js.

const PREFIX = 'trench-dice-', CURRENT = `${PREFIX}current`;

const digest = async (data) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
  .map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 16);

// `tell(state)` hears `checking`, `loading` with the part done, from 0 to 1, and how it ended: `latest`, `offline` or `failed`.
// `reload` opens the page again. `ready()` says whether the page runs from a copy. Returns what to do at a tap.
export function createUpdate({ caches, fetch, ready, tell, reload }) {
  let busy = false;

  async function install({ version, files }, before) {
    const fresh = await caches.open(PREFIX + version), old = before && await caches.open(PREFIX + before);
    const had = (old && await (await old.match('files.json'))?.json())?.files ?? {};
    const left = Object.entries(files), all = left.length;
    let done = 0;
    const work = async () => {
      while (left.length) {
        const [file, hash] = left.pop();
        const same = hash && had[file] === hash && await old.match(file); // only what has changed is downloaded
        if (same) await fresh.put(file, same);
        else {
          const got = await fetch(`${file}?${hash}`, { cache: 'reload' });
          if (!got.ok) throw new Error(`${file}: ${got.status}`);
          if (hash && await digest(await got.clone().arrayBuffer()) !== hash) throw new Error(`${file}: not the right one`);
          await fresh.put(file, got);
        }
        tell('loading', ++done / all);
      }
    };
    // If one file fails the others stop, and only then is it called a failure.
    const ends = await Promise.allSettled(Array.from({ length: 6 }, () => work().catch((error) => { left.length = 0; throw error; })));
    const bad = ends.find((end) => end.status === 'rejected');
    if (bad) throw bad.reason;
    await fresh.put('files.json', new Response(JSON.stringify({ version, files })));
    await (await caches.open(CURRENT)).put('version', new Response(version)); // last of all: until here the old copy is in use
  }

  return async () => {
    if (busy) return;
    if (!ready()) { reload(); return; } // straight from the network, so already the latest
    busy = true;
    tell('checking');
    let next;
    try {
      const got = await fetch('files.json', { cache: 'no-store' });
      if (!got.ok) throw new Error(got.status);
      next = await got.json();
    } catch { busy = false; tell('offline'); return; }
    try {
      const now = await (await (await caches.open(CURRENT)).match('version'))?.text();
      if (now === next.version) { busy = false; tell('latest'); return; }
      tell('loading', 0);
      await install(next, now);
    } catch {
      await caches.delete(PREFIX + next.version).catch(() => {});
      busy = false;
      tell('failed');
      return;
    }
    reload();
  };
}
