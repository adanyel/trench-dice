// Puts a new version in place, only when somebody asks for it with a tap. By itself the app asks the network for nothing:
// that there is a new one comes from sw.js, which browsers read each time the app is opened.
// The copy on the device is a cache named after its version; which one is in use is written in another cache: see sw.js.

const PREFIX = 'trench-dice-', CURRENT = `${PREFIX}current`;

const digest = async (data) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
  .map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 16);

// Calls `there(is)` with whether a newer version than the one in use is known, now and whenever sw.js brings news.
export async function watchNews({ caches, copy, there }) {
  const look = async () => {
    const notes = await caches.open(CURRENT);
    const [now, newest] = await Promise.all(['version', 'newest'].map(async (key) => (await notes.match(key))?.text()));
    there(!!now && !!newest && now !== newest);
  };
  const follow = () => copy.installing?.addEventListener('statechange', look);
  copy.addEventListener('updatefound', follow);
  follow(); // it may have begun before this
  await look();
}

// `tell(state)` hears `checking`, `loading` with the part done, from 0 to 1, and how it ended: `latest`, `offline` or `failed`.
// `reload` opens the page again. `ready()` says whether the page runs from a copy. Returns what to do at a tap,
// and `busy()` says whether it is at work.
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
    const notes = await caches.open(CURRENT);
    await notes.put('newest', new Response(version));
    await notes.put('version', new Response(version)); // last of all: until here the old copy is in use
  }

  const tap = async () => {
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
      const notes = await caches.open(CURRENT), now = await (await notes.match('version'))?.text();
      if (now === next.version) {
        await notes.put('newest', new Response(now));
        busy = false;
        tell('latest');
        return;
      }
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
  return Object.assign(tap, { busy: () => busy });
}
