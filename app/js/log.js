// Games and their rolls, saved on this device. The newest game is last.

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

    // Names belong to one game: the next one starts without them, as other people may be playing.
    rename(id, names) {
      if (!games.length) start();
      const game = games.find((g) => g.id === id) ?? games.at(-1);
      game.names = Object.fromEntries(Object.entries(names).map(([n, name]) => [n, name.trim()]).filter(([, name]) => name));
      save();
    },

    // Without the game being played an empty one takes its place, or the next rolls would go into the game before it.
    remove(id) {
      const playing = games.at(-1)?.id === id;
      games = games.filter((g) => g.id !== id);
      if (playing && games.length) start();
      save();
    },
  };
}

// Rolls made before a second player joined belong to the first one.
export const rollsOf = (rolls, player) => rolls.filter((r) => (r.player ?? 1) === player);

// What each player fought for. The name is saved with the roll, so a later swap doesn't rename old games.
export const SIDES = ['Faithful', 'Heretics'];
export const playerCalled = (n) => `Player ${n}`; // with three or four there are no sides
export function sideOf(rolls, player) {
  if (rolls.some((r) => r.player > SIDES.length)) return playerCalled(player);
  const last = rolls.findLast((r) => r.side);
  if (!last) return SIDES[player - 1];
  return last.player === player ? last.side : SIDES.find((side) => side !== last.side);
}

// What to call a player of a saved game.
export const nameOf = (game, player) => game.names?.[player] ?? sideOf(game.rolls, player);
