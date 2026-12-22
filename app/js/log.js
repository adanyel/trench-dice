// Games and their rolls, saved on this device. The newest game is last.

import { average } from './dice.js';

const KEY = 'trench-dice';

const isGame = (g) => g && typeof g.startedAt === 'number' && Array.isArray(g.rolls);

export function createLog(storage, now = Date.now) {
  let games = [];
  let saved = true;

  try {
    const text = storage.getItem(KEY);
    if (text) {
      let data = null;
      try { data = JSON.parse(text); } catch { /* handled below */ }
      if (data?.version === 1 && Array.isArray(data.games) && data.games.every(isGame)) {
        games = data.games;
      } else {
        // Unreadable data is set aside, never overwritten.
        storage.setItem(`${KEY}-unreadable-${now()}`, text);
      }
    }
  } catch {
    saved = false;
  }

  const save = () => {
    try {
      storage.setItem(KEY, JSON.stringify({ version: 1, games }));
      saved = true;
    } catch {
      saved = false;
    }
  };

  const start = () => {
    const startedAt = now();
    const id = Math.max(startedAt, ...games.map((g) => g.id + 1));
    games.push({ id, startedAt, rolls: [] });
  };

  return {
    get saved() { return saved; },
    get current() { return games.at(-1) ?? { rolls: [] }; },
    get previous() { return games.slice(0, -1).reverse(); },

    add(result) {
      if (!games.length) start();
      const game = games.at(-1);
      const at = now();
      if (!game.rolls.length) game.startedAt = at;
      game.rolls.push({ at, ...result });
      save();
    },

    // An empty game is reused, so repeated taps don't fill the list.
    newGame() {
      if (!games.at(-1)?.rolls.length) return;
      start();
      save();
    },

    remove(id) {
      games = games.filter((g) => g.id !== id);
      save();
    },
  };
}

// How far totals landed from the average expected for each roll's own dice.
export function drift(rolls) {
  if (!rolls.length) return 0;
  return rolls.reduce((sum, r) => sum + r.total - (r.injury ?? 0) - average(r.base, r.mod), 0) / rolls.length;
}
