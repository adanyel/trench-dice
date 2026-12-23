# Dice roller for Trench Crusade

A minimalist web app for iPhone: it rolls 2D6 or a Bloodbath, adds +1D or -1D and keeps a log of the game. Reading the results is up to the player.

**Status:** versions 1 and 2 are live at <https://adanyel.github.io/trench-dice/>.

This is an unofficial fan project. It contains no logos, artwork or rulebook pages from the game.

## Getting started

```bash
npm start
```

Then open `http://127.0.0.1:8123`. Run the tests with `npm test`. There is nothing to install besides Node and Python 3.

## Documents

| Document | Answers |
|---|---|
| [Product](docs/1-product.md) | What the app does, what it doesn't do, and why |
| [Dice](docs/2-dice.md) | How a roll is worked out and how it is checked |
| [Design](docs/3-design.md) | Look, screens, wording |
| [Technical](docs/4-technical.md) | Files, offline use, publishing, native app |
| [Plan](docs/5-plan.md) | Order of work and what counts as done |

The rulebook PDF is never published: `.gitignore` keeps it out of the repository.
