# Product

## Goal

At the table, with one hand: set the modifier, roll, read the total. After the game: look back over every roll.

## Confirmed decisions

| Topic | Decision |
|---|---|
| Rolls | Independent, 2D6 by default |
| Modifier | One counter, one step for each +1D or -1D |
| Result | Every die, with the discarded ones faded, and the total in large type |
| Interpretation | None in the simple mode: the app never says success, critical or injury. The advanced mode names the result |
| Modes | Simple, the default, and `Advanced`, a switch in the menu. The choice is remembered and both share one log |
| After the roll | Chosen in the menu (`Keep after roll`): either back to 2 dice and modifier 0, or everything stays as it was. The default is back to 0 |
| Log | Keeps every roll of the game |
| Who rolls | One person per phone: the log does not tell players apart |
| Bloodbath | Button at the top left: 3 dice, 4 with a DEADLY weapon, plus the injury modifier |
| Screen | Stays on while the app is open in the foreground; works only from an https address |
| Menu | Top right: log, odds, `Themes and dice`, `Advanced`, `Keep after roll` `Buy me a coffee` (Ko-fi page) and `About` (credits) |
| Look | Five illustrated themes and one in solid colours chosen by the player; ten kinds of dice, usable with any theme |
| Animation | Under a second with 2 dice, about one with 12; no sounds and no shaking the phone to roll |
| Language | English, for the app and for everything in this repository |
| Distribution | Web app on GitHub Pages, public repository with the code only |

## How a roll works

1. Tap `+` or `−` until the modifier is right.
2. Tap `Roll`.
3. The roll is worked out and saved in the log at once, then the animation starts.
4. The dice, the total and the modifier used stay on screen. The counter is back at 0, unless `Keep after roll` is on.

`Roll` does not respond during the animation, so a double tap never makes two rolls.

## Bloodbath

1. Tap `Bloodbath` at the top: it is a switch, one tap on and one tap off. When on it reads `Bloodbath on`, the whole screen turns red, the 3 demonic dice appear ready and `Roll` becomes `Bloodbath`.
2. If needed, turn on `Deadly weapon` or change `Injury modifier` in the panel.
3. Set +1D or -1D as usual and tap the `Bloodbath` button at the bottom.
4. The screen stays red until the dice stop, then goes back to normal, unless `Keep after roll` is on. The dice of the result stay demonic.

Switching it off without rolling brings back the last roll.

The panel recalls the cost in Blood Markers, but the app does not count them. The app always reopens with 2 dice, even with `Keep after roll`.

## Odds

`Odds` in the menu opens a chart over the scene: the totals along the horizontal axis, the probability of each on the vertical one, with the bell curve on top.

- It starts from the next roll as set, normally 2 dice, and moves with every tap on `+`, `−` or `Bloodbath`: the controls stay usable.
- Red from 7 up, grey below. With a modifier, a dotted curve shows the same dice without modifiers.
- `To hit` shows the roll to hit: success (7+) and critical success (12+).
- `Injury` shows the injury roll: Out of Action (9+), Down (7-8), Minor Hit (2-6) and, when possible, No Effect (1 or less). It is the only view with a Bloodbath.
- `Injury modifier`, only in `Injury`, goes from -3 to +3. On a normal roll it only moves the chart. With a Bloodbath it is the same modifier as in the Bloodbath panel, so it changes the roll too.
- `Enemy armour`, only in `Injury`, goes from 0 to -3 and is added to `Injury modifier`, never below -3 in all (pages 10 and 22). It only counts in the chart and never changes a roll. With ARMOUR PIERCING set it one point lower, with IGNORE ARMOUR set it to 0.
- Tapping a bar shows the probability of that exact total and of that total or more.
- `Roll` closes the chart and rolls.

In the simple mode this is the only place where the app uses the thresholds of the rulebook: the results of the rolls are never interpreted.

## Advanced mode

The chart of the odds is the background, always visible, and follows every tap. There is no illustrated scene.

- `To hit` and `Injury` at the top left pick the roll. One roll at a time, and each keeps its own modifiers while the other is on screen.
- `Injury` has `Injury modifier` (-3 to +3) and `Enemy armour` (0 to -3). Here they change the **total of the roll**, not only the chart, together never below -3.
- `Bloodbath` and `Deadly` are separate switches, both off at the start: either one adds 3 dice together, both add 4 (pages 22 and 25). Only a Bloodbath turns the screen red.
- Before the roll: blank dice, as many as will be thrown, and a line such as `5 dice, keep 4 highest`.
- After the roll: the bar of the total lights up and the name of the result appears, such as `8 Down`. The chart stays on that roll until the next one is touched.
- Tapping a bar shows its odds, as in the simple mode.
- After a roll only the modifiers of that kind of roll go back to 0, unless `Keep after roll` is on.
- A critical success does not add its +1 injury die by itself: the player adds it with `+`.
- The theme does not apply, the chosen dice do: they tint the background and `Roll`.

## Log

The log is there to judge luck in the rolls, so it must not be lost by mistake.

- Each row has the time, the modifier, every die (discarded ones faded) and the total. The latest is at the top.
- At the top: the number of rolls and the average gap from the expected total, for example `23 rolls` and `+0.4 per roll vs average`. The comparison allows for the modifier of each roll; the calculation is in [Dice](2-dice.md#average-gap).
- Rolls made in the advanced mode also say `To hit` or `Injury`.
- The log survives closing the app and restarting the phone.
- `New game` asks for confirmation and starts a new game. Earlier games can still be read, with the date and time they started.
- A game is deleted only with an explicit command and a confirmation. Single rolls cannot be edited.

## Out of scope

The full text of the Success and Injury tables, Blood and Blessing Markers, D3, D66, Exploration dice, warbands, accounts, syncing between phones.
