# Trench Dice

A minimalist dice roller for the tabletop, made as a web app for iPhone: it rolls 2D6 or a Bloodbath, adds +1D or -1D and keeps a log of the game that shows the rolls that went against the odds. Two players can share the phone: a button turns the screen around. In the simple mode reading the results is up to the player; the advanced mode rolls for actions and for injury with the odds as its background, and names the result.

**Status:** versions 1 to 10 are live at <https://adanyel.github.io/trench-dice/>.

## Credits

This project is an independent production and is not affiliated with or sponsored by Factory Fortress Inc or Trench Crusade.

Trench Crusade was created by Mike Franchina, and the tabletop wargame by Mike Franchina, Tuomas Pirinen and James Sherriff. The game, its rules, names and terms belong to Factory Fortress Inc. The official site is <https://www.trenchcrusade.com>.

No logos, artwork or rulebook pages from the game are included. The voice is made with Kokoro, an open speech model under the Apache License 2.0. The typefaces are under the SIL Open Font License, except Special Elite, under the Apache License 2.0; each licence is in [app/fonts](app/fonts), and `About` in the app names their authors.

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
