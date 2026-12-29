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
| Views | `Simple`, the default, `Chart`, `Chances` and `Dice`, chosen with `View` in the menu; the last three are the advanced mode. Remembered for each player who shares the phone, and all share one log. A roll of the simple view doesn't say whether it was an action or an injury: the log says so under `Out of Action` |
| After the roll | Chosen in the menu (`Keep dice after roll`): either back to 2 dice and modifier 0, or everything stays as it was. The default is to keep everything; Bloodbath and `Deadly` last one roll either way |
| Log | Keeps every roll of the game |
| Who rolls | From one to four people who share the phone, chosen with `Players` in the menu. The choice is remembered |
| Bloodbath | Button at the top left: 3 dice, 4 with a DEADLY weapon, plus the injury modifier |
| Screen | Stays on while the app is open in the foreground; works only from an https address |
| Menu | Top right, one short line for each choice, explained in `About`: log, odds, `Style` (background, dice and lettering), then `Game` (`Players`, `View`, `Keep dice after roll`) and `App` (`Battery saver`, `Background music`, `Dice and voice sounds`), `Buy me a coffee` (Ko-fi page) and `About` (credits, why the dice are fair, privacy and whether the offline copy is ready). In small letters at the bottom, the number of the installed version, underlined as a link (its date and commit are in `About`). A tap on it looks for a new one and installs it at once, without closing the app; `update` beside the number says that there is one, but the app never downloads it or puts it in place by itself. `About` says what goes over the network, and that nothing is tracked |
| Changing dice | Holding a die for 4 seconds opens `Style` on the dice; there a tap on an empty part of the page closes it, like `Close` |
| Look | Six illustrated themes and one in solid colours chosen by the player; 26 kinds of dice, usable with any theme, each with a choice of effects and a colour for its symbols, and dice of their own for `Bloodbath` and `Deadly` |
| Animation | Under a second with 2 dice, about one with 12; no sounds unless switched on, and no shaking the phone to roll |
| Language | English, for the app and for everything in this repository |
| Distribution | Web app on GitHub Pages, public repository with the code only |

## How a roll works

1. Tap `+` or `−` until the modifier is right.
2. Tap `Roll`.
3. The roll is worked out and saved in the log at once, then the animation starts.
4. The dice, the total and the modifier used stay on screen. The counter is back at 0, unless `Keep dice after roll` is on.

`Roll` does not respond during the animation, so a double tap never makes two rolls.

Held down for more than a quarter of a second, `Roll` keeps the dice whirling until it is let go; only then are the values drawn and the dice thrown. A tap rolls at once. A press interrupted by the phone rolls nothing. With reduced motion there is no whirl.

## Bloodbath

1. Tap `Bloodbath` at the top left: one tap on, one tap off. When on it is enamelled red, the whole screen turns red, the 3 dice of a Bloodbath appear ready and `Roll` becomes `Bloodbath`.
2. If the weapon is DEADLY, tap `Deadly` beside it. The two are separate, as in the rulebook: either one adds 3 dice together, both add 4. `Deadly` alone turns the screen cold and grey. `Injury modifier` is in the panel below them.
3. Set +1D or -1D as usual and tap the `Bloodbath` button at the bottom.
4. The screen stays red until the dice stop, then goes back to normal: Bloodbath and `Deadly` last one roll, because two in a row are rare. Switching either on starts from three dice, or four with both, whatever modifier was set before. The dice of the result stay demonic.

Switching it off without rolling brings back the last roll.

The panel recalls the cost in Blood Markers, but the app does not count them. The app always reopens with 2 dice, even with `Keep dice after roll`.

## One or several D6, or a D66

For charges, roll-offs, D3 rolls and the tables of the campaign. `D6` at the top, beside the menu, rolls one at once from any view.

- The die lies large over the screen, with its value and, under it, what it is worth as a D3 (half, rounded up, page 12 of the rulebook), and, at the bottom of the screen until two D66 have been rolled, that holding the button rolls one. A tap puts it away; `D6` again rolls again.
- `−` and `+` under the die set how many D6 the next throw has, up to 8, all added together: Exploration Dice (page 58) are 3 to 6, plus those of Exploration Skills. The dice wait blank until `Roll`. `Highest` and `lowest` are written under the total, for rules that only want one of them. A tap on one of several dice rolls it again. `D6` in the bar always starts from one.
- What was set for the next roll and the last result stay as they were.
- It is saved in the log as `D6`, `4D6` or `D66`; a die rolled again makes a new line, and the first one stays. None of them counts as lucky or unlucky.
- Holding `D6` down rolls a `D66`: two D6 side by side, `tens` and `units` (page 53), in the dice the player has chosen. The button stays a D6 for the next tap.
- There is no D3 of its own: the D6 already says it. Both once had dice made for them, a long one with three sides and one with 36, which looked like dice of another game. Logs from then still show their `D3`.

## Odds

`Odds` in the menu opens a chart over the scene: the totals along the horizontal axis, the probability of each on the vertical one, with the bell curve on top.

- It starts from the next roll as set, normally 2 dice, and moves with every tap on `+`, `−` or `Bloodbath`: the controls stay usable.
- Red from 7 up, grey below. With a modifier, a dotted curve shows the same dice without modifiers.
- `Action` shows the roll for an attack or any risky action: success (7+) and critical success (12+).
- `Injury` shows the injury roll: Out of Action (9+), Down (7-8), Minor Hit (2-6) and, when possible, No Effect (1 or less). It is the only view with a Bloodbath.
- `Injury modifier`, only in `Injury`, goes from -3 to +6. On a normal roll it only moves the chart. With a Bloodbath it is the same modifier as in the Bloodbath panel, so it changes the roll too.
- `Enemy armour`, only in `Injury`, goes from 0 to -3 and is added to `Injury modifier`, never below -3 in all (pages 10 and 22). It only counts in the chart and never changes a roll. With ARMOUR PIERCING set it one point lower, with IGNORE ARMOUR set it to 0.
- Tapping a bar shows the probability of that exact total and of that total or more.
- `Roll` closes the chart and rolls.

In the simple mode this is the only place where the app uses the thresholds of the rulebook: the results of the rolls are never interpreted.

## Advanced mode

The chart of the odds is the background, always visible, and follows every tap. Behind everything a dark fire burns low at the bottom of the screen; it can be put out in `Fire, dice and lettering`.

- `Action` and `Injury` at the top left pick the roll. One roll at a time, and each keeps its own modifiers while the other is on screen.
- `Injury` has `Injury modifier` (-3 to +6) and `Enemy armour` (0 to -3). Armour and shields go in the second, everything else in the first, such as the spells and relics that lower an injury roll without being armour: IGNORE ARMOUR takes away only the armour. Here they change the **total of the roll**, not only the chart, together never below -3.
- They lie side by side on a line of their own over the counter of the dice, or over `Roll` in the `Dice` view, always `−`, value, `+` and 44 points for the finger. Upright at the two sides of `Roll` was tried and dropped: more room for the chart, but smaller buttons all around the one that rolls. A panel to open first was dropped too: two taps are too many.
- `Bloodbath` and `Deadly` appear with `Injury`, on a line under it as in the simple mode, or beside it with the phone on its side. They are separate switches, both off at the start: either one adds 3 dice together, both add 4 (pages 22 and 25). A Bloodbath turns the screen red. `Deadly` alone turns it cold and grey, with dice of black iron, and `Roll` becomes `Deadly`. With both on the Bloodbath wins.
- Among the percentages the likeliest result is larger and bright, the others dimmed. After the roll it is the result that came up.
- In an action the critical success reads `of which critical`: it is part of the successes, so the three figures don't add up to 100%.
- Before the roll: blank dice, as many as will be thrown, and a line such as `5 dice, keep 4 highest`. With 2 dice and nothing added there is no line, before or after the roll: they are plain to see.
- After the roll: the bar of the total lights up and the name of the result appears, such as `8 Down`. The chart stays on that roll until the next one is touched.
- The result takes a colour before it is read: ash for a failure, gold for a success, gold melting into red for a critical success. The fire in the background follows until the next roll is touched.
- In the `Chart` view every bar says how rare its total is, on two lines: `1 in` and, larger, `6`. Percentages are left to the results, where they add up: they stand over the bars, each over a thin strip as wide as the bars that give it, with what the modifiers change. A success includes the critical ones. Where there is little room `Out of Action` is `OoA` and `No Effect` is `None`. Before, a strip shared out by probability and its captions stood under the chart, as they still do in the `Dice` view. The number is whole, except below 5, where rounding would be too far off (`4.2`). A tap on a bar tells the rest over the chart: the exact percentage and the odds of that total or more.
- The `Chances` view answers "is one more die worth it?". Two lines in the middle, `81% Down or OoA` and under it, smaller and set in because it is a part of the first, `52% Out of Action`; or `81% Success` and `7.4% Critical`; then the next roll in a frame between the same roll with one die less and with one and two more, each a strip shared out between the results. In an injury the lines are thinner, and under them two more are always there, the other way to spend the same Blood Markers: a Bloodbath costs 3 on a target that is Down and 6 on any other (page 22). `+4D` is set against `+1D` for `3 markers`; `+7D` against `+4D` for `3 markers` and `+1D` for `6 markers`. Where six dice or more or a large text leave too little room, the lines with fewer dice go first, then the one with two more. A line is dim until enough dice are added to pay for it, and shows a plain Bloodbath; a penalty counts in it too. The app can't tell dice from markers and dice from elsewhere. With a Bloodbath on the two lines are not there. The injury modifier and the armour count in every line.
- With a modifier the dotted outlines are the same dice without it, and an arrow beside each percentage says how many points out of 100 it adds or takes away: green if it helps the one who rolls, red if not.
- `View` in the menu chooses what comes first: `Chart`, the one described here and the first choice, or `Dice`, with large dice in the middle and the chart barely visible behind them. The percentages stay in both.
- In the `Dice` view the `−` and `+` of the dice are the screen itself: a tap on the left half takes a die away, on the right half adds one, from under the bar down to the controls. With `Bloodbath` and `Deadly` on the screen they start lower, and for a moment after a tap those two do nothing, so that a hurried thumb can't switch them on. The chart is only a background there. Taps do nothing while the dice roll, for one second after, and when they close the menu. The counter stays over `Roll`, and a tap on it goes back to 0.
- With the phone upright, the number of dice in the `Dice` view stands under the result, over the totals of the chart, at the same height before the roll and after it. The halves to tap are on both sides of it, but not on it: a tap on the number only takes it back to 0. Up to four dice stand in one row. The result stands right over the number, and the dice, as large as the rest of the height and the width allow, do not move when it comes.
- In the `Dice` view the dice are as large as the screen allows. Three always stand in one row, because two and one read badly; four stand two and two.
- After a roll only the modifiers of that kind of roll go back to 0, unless `Keep dice after roll` is on.
- A critical success does not add its +1 injury die by itself: the player adds it with `+`.
- The themes do not apply, as three of them hold the total inside their drawing: behind the chart there is a dim `Fire`, `Poison Fog`, `Front Line` or nothing. The chosen dice tint it, and `Roll`.

## Reading a roll

- Before the roll, the dice on screen are the ones about to be thrown, blank: each `+` or `−` adds one. They stay blank back at 0 too: once the next roll is being set, the last one is only in the log.
- Dice stay in the order they were rolled. The ones that don't count go dark and are struck through; nothing is moved or hidden.
- An unlucky or lucky roll says so with the chance it had, in both modes: `Unlucky, chance of 7+: 81%`, `Super lucky, chance of 9+: 2.8%`. Other rolls say nothing. How rare the total was, as `1 in 259`, was tried and dropped: beside the odds of the single totals in the chart it only confused.
- A tap on the number of any counter takes that counter alone back to 0. A small arrow beside the number shows it when it is not 0.
- The dice added stand on `Roll` itself, `Roll +2D`, so that they are never taken for what was just thrown. Where the number was, between `−` and `+`, `Reset` appears when there is something to take back. In the `Chart` view `−` and `+` are beside `Roll`, the line saved goes to the chart, and the words that say what is set, `4 dice, keep 2 highest`, are the `Reset`.

## Symbols on the dice

Under the dice in the menu, `Symbols` replaces the dots with pentagrams, skulls, goats, crosses, inverted crosses, grails, shields, burning hearts, crescents, horned swords, flies or serpents, and `The six` gives the 6 a picture of its own: skull, goat, nails, pentagram, sigil, cross, inverted cross, papal keys, the Holy Grail, or the sign of a faction: shield, burning heart, crescent, horned sword, fly and serpents. That picture glows, like embers for hell and like candles for heaven, unless `Battery saver` is on. They go with any dice, in both modes, and are remembered. Dots and a normal 6 at the start. With two players each picks their own; until then player 2 has those of player 1.

`Colour`, above them, gives dots and symbols a metal (gold, silver, bronze, copper or iron), one of seven colours or any other; `As made` leaves the one that suits each kind of dice. The colour goes on a relief, not on a flat shape.

## Lettering

`Lettering`, under the dice in the menu, picks the letters of the whole app: Rebel (the first), Trench, Gothic, Soldier, Old Bible, Dispatch, Cathedral, Psalter, Barbed Wire, Gore, Stencil and Mud. Under them `Text size` goes back to the main screen, where − and + in place of `Roll` change it from 50% to 140% and show it at once, until `Done`. It counts for the whole app, the list of letterings included. Both are remembered, and shared by all players.

Picking a theme or dice leaves the list open, to try others: `Close` goes back to the screen.

`Reset all looks`, at the end of every shelf, puts theme, fire, dice, symbols, colours and lettering back as they were at first, for every player, after a confirmation. The log and the other settings stay.

## Two players

The phone lies on the table between the players, always the same way round, and whoever is about to roll takes the turn. `Players` in the menu says how many share it, from 1 to 4. With two or more there is a button beside the menu.

- **Two**: a tap turns the whole screen to the other player, menus and log included, and changes its colour. The button has two turning arrows and the colour of the light of the player opposite.
- **Three or four**: the button shows two people and opens `Who is rolling?`, a map of the table with each name on its own side, facing its player. A tap on a name turns the screen to them; a tap in the middle changes nothing. The order can't be guessed: in the official multiplayer rules it is drawn with cards every turn.
- **Sides**: people stand behind their own miniatures, so each player has a side of the table: near, far, left or right, as seen with the phone upright. More than one can share a side. In the official scenarios miniatures start along all four edges, along two opposite ones or in the corners; from a corner the player picks either of its two sides.
- At first two sit near and far, three near, left and right, four one on each side. It is remembered for each number of players.
- For the left and the right the page turns by 90 degrees and takes the layout of the phone on its side.
- `Who is playing?` asks for number, names and sides. It opens for three or four, with a second tap on the same number in the menu, with the pencil in the log and with every `New game`. It never turns: it is a map of the table, and the keyboard of the phone doesn't turn either.
- A Bloodbath is red for everyone.
- Each player has dice of their own, which colour the light and `Roll`. Each picks them from the menu while holding the phone; they are remembered. Until then player 2 has Lapis, or Brass when player 1 already has cold dice. If both pick the same dice, player 2 still gets another light. The third starts with Fangs and a rose light, the fourth with Serpent and a green one, the colours they have in the log; those lights stay whatever dice they pick. Theme and background are shared.
- Two players are `Faithful` and `Heretics`, three or four `Player 1` to `Player 4`, until they write a name. The name of who is playing is right under `Roll`, clear of the clock when the page is turned, and shows large in the middle while the screen turns.
- `Your side` in the menu, under `Players` with two of them, gives the other side to whoever has the phone, and theirs to the opponent. It is remembered. Earlier games keep the names they were played with.
- Every roll is saved with its player. Rolls made before the switch was on belong to player 1.
- Each player keeps what they had set for the next roll until they roll: modifiers, `Bloodbath`, `Deadly` and, in the advanced mode, the kind of roll. A tap by mistake loses nothing. The last roll of that player is back on screen too; in the advanced mode the dice are blank.
- The app always reopens on player 1.

## Luck

The question after a game is which likely rolls failed, so luck is counted in rolls, not in points.

- An action, and a roll of the simple mode, does well with a total of **7 or more**, modifiers included.
- An injury has two steps, `Down` (7 or more) and `Out of Action` (9 or more), each judged on its own: taking out a model in heavy armour with two dice is not the same luck as knocking it down.
- **Lucky**: the step reached, or better, had a chance of 20% or lower. With 2 dice: a success with -2D or worse, `Out of Action` against armour -1. At 5% or lower it is **Super lucky**, such as `Out of Action` against armour -3 (2.8%). It counts among the lucky ones.
- **Unlucky**: a better step had a chance of 80% or higher. With 2 dice that means a failure with +1D or better. A Bloodbath with a DEADLY weapon is unlucky even with a `Down`: `Out of Action` had 95%.
- The simple mode doesn't know what a roll is for, but a Bloodbath and a DEADLY weapon are always injuries. A critical success is not judged.
- The limits were 2 chances in 3 and 1 in 3 at first, too common to be called luck.
- Every other roll went as it could be expected, and does not count.

The count, such as `3 unlucky, 1 lucky`, is always in very small letters right under `Roll` and covers the whole game. With two players it is about the one holding the phone, after their name. It changes when the dice have stopped. Until the first lucky or unlucky roll it isn't there, or is only the name of the player. Two taps open the log: one, so close to `Roll`, opened it by mistake.

The app cannot know which rolls mattered most: it only knows which ones went against the odds. The chances are in [Dice](2-dice.md#luck).

## Effects

The dice give something off, a little while they lie still and more when they land. Nothing covers the pips and nothing hints at the result before the dice stop.

| Dice | At rest | Landing |
|---|---|---|
| Demon, Gore, Hide, Altar, Brimstone | Blood runs down the faces and drips from the lower edge | Drops fly |
| Poison | Green slime does the same, with vapour and bubbles | Green drops fly |
| Fire | Dark red flames over it, up its sides and under it, sparks and smoke | Sparks |
| Gunmetal, Brass | Nothing | Sparks |
| Obsidian | Faces in the smoke: souls | Dark smoke |
| Marble | Nothing | White dust |
| Lapis | Nothing | A little smoke |
| Plague | Flies that crawl and take off | A little smoke |
| Embers | Flames, smoke and sparks | Sparks and smoke |
| Ivory | A faint band of light | Dust |
| Bones | Nothing | Dust |
| Flesh, Fangs | Blood | Drops of blood |
| Trench | Nothing | Dust |
| Relic | A ray of light from above, with dust in it | Smoke |
| Mosaic | Nothing | A little smoke |
| Spikes | A little smoke | Sparks |
| Serpent | Venom | Green drops |
| Thorns | Nothing | Drops of blood |
| Plain | A faint band of light | Nothing |

The table is what each does `As made`. `Effects` in `Style` gives any dice another one: None, Blood, Poison, Molten, Flames, Flies, Souls or Holy light, with one choice for normal rolls, one for a Bloodbath and one for `Deadly`, each shown moving. The three that drip also run down the faces, around the dots, so that these stay readable. Flames rise from behind the die, char its rim and light its face. Molten, Poison, Souls and Holy light throw their own light on it too, and what drips leaves a wet trail. A picture on a six has six small dots beside it, cut out of the same dice, or it could be taken for a one. It takes part: the light behind it has the colour of the effect, it burns, weeps from its eyes or its lowest edges, breathes out poison and souls, has a halo in Holy light and draws the flies. With more players, each picks their own for normal rolls. Remembered.

With a Bloodbath on, blood also drips from the button. Discarded dice give off nothing. `Battery saver` in the menu, off at first and remembered, switches off everything that moves only to be looked at: all of this, the fire in the background, which stays as a still picture, and the shaking. The dice still tumble. With reduced motion on the phone there are no effects. It also switches off music and sounds, and dims the whole app by 40%, 60% after 30 seconds without a touch, as a web page cannot change the brightness of the phone. Music and sounds can be switched on again one by one while it stays on; when it goes off, those it had silenced come back, unless they were touched in the meantime.

## Sound

Wind, a low drone, guns far away, now and then a few plucked notes and a bell. `Background music` in the menu, off at first and remembered, switches it on, with a few notes at once to show that it works. When the app is opened again it starts with the first tap, because phones allow no sound before, and it stops when the app is left. On an iPhone it is heard with the silent switch on too, and it may stop music from other apps.

That is `Trench`. While the music is on, the menu also offers `Battle`: war drums, low strings, horns, machine guns and shells, in parts of 24 bars with a lull in each. The choice is remembered; the volume is the same for both.

`Dice and voice sounds`, a switch of its own, off at first too, gives every kind of dice a sound of its own as it falls: Bones rattle, Brass hops like a shell case, Gunmetal is the bolt of a rifle, Iron the door of a bunker, Lapis a river stone, Marble a tombstone let down, Mosaic a piece of wall, Serpent breathes out, Thorns snap, Fangs are a trap, Obsidian cracks, Demon has a heartbeat, Poison fizzes out, and so on for the rest. The blow comes first and is the loudest, then it only dies away: noise that pulses, swells or slides sounded like a scratched record. Metal is rough noise, as a clean note sounds like a toy. Tests keep to both, and any two kinds apart. All of them low and dirty, on rotten planks, and over in about half a second, because they are heard at every roll; some of the dice bounce, never the same ones. They knock together while `Roll` is held, slow and muffled as in a closed hand, with nothing sharp; with many dice only five are heard. A deep voice calls out when a Bloodbath is switched on (`Bloodbath` or `Finish him`) and, in the advanced mode, when the result is Out of Action (`Out of Action`, `Death`, `Go to hell`, `Piece of cake` or `You are death`): at random, each phrase in six versions, never the same twice in a row. When every die that counts is a 1, it laughs. The music sinks while it speaks. `Volume`, under `Background music` while that is on, sets how loud the music is; half way at first, and remembered. Picked in `Style`, they let their own be heard at once, if the sounds are on.

## Log

The log is there to judge luck in the rolls, so it must not be lost by mistake.

- A game has two pages, `Summary` and `Rolls`.
- **Everything is about one game.** Nothing is compared or added up across games: people share the phone and may forget to change the names. A line such as `Luckier than 19% of games` was drawn and dropped, because it read as a comparison with other games.
- `Summary` goes from the answer to the details: successes, `Out of Action`, luck during the game, every roll as made or missed with the longest run of misses and how rare it was (`5 missed in a row, 1 in 79`), and the rolls against the odds with a way to see them all.
- **Players are compared by share, not by number**: `33%`, `4 of 12 rolls`, `expected 56%`. Under 10 rolls the large figure is the count, `1 of 2`, and the share is small, with `still few rolls`. One often rolls three times as much as another, and with more rolls a gap of 3 successes means less. The bars all go from 0 to 100%. Under 10 rolls the line adds `still few`.
- What to expect is the mean of the chances each roll had, with its own dice and modifiers. The rarity of a run is the chance of missing all of those rolls, not of finding such a run somewhere in the game.
- `Luck during the game` counts successes, not shares: at the start of a game a share jumps too much to be drawn.
- `Out of Action` counts only rolls known to be injuries: those of the advanced mode, a Bloodbath or a DEADLY weapon.
- `Rolls`: the time, every die (discarded ones faded), what the roll was, the total and its result, the latest at the top. Unlucky and lucky ones say the chance they had. It can be narrowed to one player or to the rolls against the odds.
- A single die says `D6` or `D66`; a D6 also says its value as a D3.
- With more than one player each has a colour and can have a name, up to 14 letters, with the pencil in `Summary`. Teams have no total of their own. Names belong to one game: `New game` asks for them again, empty. Those of an earlier game can be corrected.
- The log survives closing the app and restarting the phone.
- `New game` asks for confirmation and starts a new game. Earlier games are listed under it with the date and time they started, who played and two bars that compare those players; a tap opens one.
- The bin at the top of a game, the one being played or an earlier one, deletes it whole after a confirmation. Single rolls cannot be edited.
- `Download CSV`, after the games, saves every roll of every game for a spreadsheet: game, date, time, side, name, kind of roll, modifiers, dice, total, chance of 7+ and whether it was unlucky or lucky. On a phone it opens the share sheet, to save the file or send it.

## Out of scope

The full text of the Success and Injury tables, Blood and Blessing Markers, the Exploration Tables, warbands, accounts, syncing between phones.
