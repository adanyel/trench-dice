# Plan

Each phase ends when its criterion has been checked.

## Version 1

Phases 1-4 were built and tried in Chrome on 22 December 2026, themes included. Still to be tried on a real iPhone: reading from a metre away, the log after restarting the phone, and the smoothness and battery use of Front Line and Trench Fire.

| Phase | Work | Done when |
|---|---|---|
| 1. Calculation | `dice.js` and tests | Every test listed in [Dice](2-dice.md#required-tests) passes |
| 2. Screen | Counter, Roll, dice, total, style | It works with one hand and the total can be read from a metre; tried at 0, ±1 and ±8 |
| 3. Log | Saving, list, games | Rolls survive closing and restarting; `New game` erases nothing |
| 4. Offline | Icon, manifest, `sw.js` | Locally, the app reopens and rolls without a network |
| 5. Publishing | Repository and GitHub Pages | Installed on the iPhone from the public link, it works in airplane mode; no PDF in the repository |

Phase 5: published on 22 December 2026 at <https://adanyel.github.io/trench-dice/> and tried in Chrome, also without a network. The airplane mode test on the iPhone remains. Every push to `main` publishes the app again.

## Version 2

Bloodbath, single menu, `Keep dice after roll` and photorealistic theme: built and tried in Chrome on 22 December 2026, published together with version 1.

On 23 December 2026 `Injury modifier` was added to the odds of normal injury rolls: until then it was only available with a Bloodbath.

## Version 3

Advanced mode: To hit and Injury as separate rolls, with the odds as background. Built, tried in Chrome and published on 23 December 2026, together with the `About` page. Still to be tried on a real iPhone.

The strip shared out in proportion and the larger dice came the same day, after the first look at it.

## Version 4

Two players on one phone and the luck of the game at the top of the screen: built and tried in Chrome and in the iOS Simulator on 24 December 2026.

## Version 5

Blood, smoke, sparks and reflections on the dice, smoked glass for the bar, menus and lists, dice of their own for the second player, iron, soot and barbed wire for the advanced mode, why the dice are fair, privacy and offline notes in `About`, and the log as a CSV file: built, tried in Chrome and in the iOS Simulator and published on 24 December 2026.

## Version 6

`Deadly` with a look of its own, the `Dice` view, iron frames, sorted dice, how rare a lucky or unlucky roll was, a tap to reset a counter, `Action` in place of `To hit` and six letterings: built, tried in Chrome and in the iOS Simulator and published on 24 December 2026.

## Version 7

Dice that land as rolled and then slide into line, the Hellfire theme, the same fire behind the advanced mode, round knobs for the modifiers and smaller percentages: built, tried in Chrome and in the iOS Simulator and published on 24 December 2026.

## Version 8

Dice stay in the order they were rolled, `Bloodbath` and `Deadly` side by side in the simple mode too, iron frames everywhere, the strip of results in enamel, symbols in place of the dots and a six of its own: built and published on 24 December 2026.

## Version 9

Carved symbols, a light shake in the advanced mode, dice that appear as they are added, a layout for the phone on its side, and a new way to share the phone: `Faithful` and `Heretics`, a turn taken from the other side of the table, modifiers kept for each player, name and luck under `Roll`: built, tried in Chrome and in the iOS Simulator and published on 24 December 2026.

## Version 10

In the advanced mode, results in ash, gold or molten red together with the fire behind them, and in the `Dice` view the two halves of the screen in place of the `−` and `+` of the dice: built, tried in Chrome and in the iOS Simulator and published on 24 December 2026.

## Version 11

`Injury modifier` up to +6. In the advanced mode `Bloodbath` and `Deadly` move to the top, under `Injury`, and the barbed wire over the controls is gone: built and tried in Chrome on 25 December 2026.

## Version 12

Zoom on quick taps stopped again, luck in the corner and opened with two taps, `−` and `+` fixed in the background, `Roll` held down to whirl the dice, `Visual effects` for everything that moves, and a sound of the trench: built and tried in Chrome on 25 December 2026. To be tried on a real iPhone: the zoom and how the sound comes across.

## Version 13

`Sound` off at first and heard with the silent switch on, secondary controls smaller and dimmer, a new icon (a die of old bone with a skull, in the mud): built and tried in Chrome on 25 December 2026.

## Version 14

A single `D6` from the bar and `Reset look`: built and tried in Chrome on 25 December 2026.

## Version 15

New dice next to the flat one, which stays the first choice, Flesh among them, nine pictures for the six that glow, a new icon (a die half marble, half embers, with a skull), and a list of themes that stays open while choosing: built and tried in Chrome on 25 December 2026.

## Version 16

Dice with a sound of their own, a voice for Bloodbath and Out of Action, and `Background music` on a switch apart: built and tried in Chrome on 25 December 2026.

## Version 17

Lower, dirtier dice and a recorded voice with seven phrases picked at random: built and tried in Chrome on 25 December 2026.

## Version 18

A laugh for nothing but ones, a volume for the music, which sinks while the voice speaks, and decorations that stop when nobody touches the app: built and tried in Chrome on 25 December 2026.

## Version 19

New small symbols in the style of the six, except the pentagram; samples that follow the choice at once; dice that no longer overlap while they turn; seven new dice and a sign for each faction: built and tried in Chrome on 25 December 2026.

A panel with the modifiers of the rulebook, one button each, was published on 25 December 2026 and taken away the same day: too many.

## Version 20

A log with charts and names, and up to four players around one phone, each on their own side of the table: built and tried in Chrome on 26 December 2026. Still to be tried on a real iPhone: the page turned to the left and right, and the keyboard over `Who is playing?`.

## To consider after a few games

Totals for teams in the log, for the 2 against 2 of the official [All Out War](https://www.trenchcrusade.com/trench-wire/rules/all-out-war-multiplayer-rules/) supplement.

- Native app with Capacitor.

Ruled out on 22 December 2026: undoing the last roll, labels on rolls. The log only serves to judge luck in the rolls. Exporting it was ruled out the same day, then asked for on 24 December.

## Risks

| Risk | Answer |
|---|---|
| The log is lost if the icon is deleted | Accepted |
| Blackletter digits are hard to read | Tried in phase 2, with Grenze as the alternative |
| The animated scenes use too much battery | Those with a drawn or plain background have a still background; the frame rate can be lowered |
| An old version stays in memory | A different name for the copy at each publication, checked in phase 4 |
| Game material published by mistake | `.gitignore` and a check before each push |

On 26 December 2026, after a critique of dice and themes: clearer dots on Trench, Relic, Serpent, Thorns, Flesh and Obsidian, Trench Fire turned into Poison Fog, `Style` on four shelves with the dice always in sight. Still to be tried on a real iPhone.

The same day: a view for each player (`Simple`, `Chart` or `Dice`) in place of `Advanced mode` and `Show first`, four dim backdrops behind the advanced mode, and the installed version at the bottom of the menu. Still to be tried on a real iPhone.
