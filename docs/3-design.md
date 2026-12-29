# Design

## Idea

A grimdark mood: burnished iron, bone, dried blood and firelight. The app has seven themes. They change scene, colours and motion; layout, wording and rules stay the same, so switching between them leaves nothing to relearn.

Everything is drawn in code or modelled in 3D for this project. No logo, illustration or text from the game is used: the repository is public.

## Themes

| Theme | Scene | Total | Dice |
|---|---|---|---|
| **Front Line** (default) | Photorealistic 3D trench, wet mud, lantern, burning cathedral | Bone, with an ember glow | Fall and bounce |
| **Poison Fog** | The trench at night: cold moon, gas rolling between the walls | Bone, with an ember glow | Fall and bounce |
| **Hellfire** | Only smoke and a wall of flames, with no trench and no ruins | Bone, with an ember glow | Fall and bounce |
| **No Man's Land** | Smoky sunset, crosses, barbed wire | Inside the dead sun | Fall on the edge of the trench |
| **Stained Glass** | Gothic window | At the centre of the rose window | Panes that go dark when discarded |
| **Field Gun** | Dial of a gun, with a needle from −8 to +8 | Enamelled counter | Fall into a red tray |
| **Plain Colours** | None: solid background | Light or dark, depending on the background | Fall and bounce |

The theme is chosen from the menu, under `Style`, with previews, and is remembered. The advanced mode has four dim backdrops instead, and the page says why.

`Style` has five shelves: Theme, Dice, Effects, Symbols and Letters. Two dice and a total, as they are worn now, stay at the top while choosing. Dice of one kind stand together in the list.

The dots must stand out from the face by at least 3 to 1 in brightness, on every kind of dice: with eight dice each is only about 49 px wide.

### Front Line and Poison Fog

- Sky, smoke, flames, embers and the light on the planks are worked out in real time.
- The modifier is visible: +1D feeds the fire, or thickens the gas, −1D smothers it.
- When the dice hit the ground there is an explosion on the horizon and the screen shakes for a third of a second. In the advanced mode the shake is half as strong and moves only the dice and the fire: the chart and the figures stay still.
- Now and then distant artillery flashes light up.

### Plain Colours

The player picks the background and the `Roll` button, from seven ready colours or with the phone's colour picker. The lettering turns light or dark by itself to stay readable. With a Bloodbath the background turns dark red.

## Advanced mode

- The dice come first. They and the total take all the height the chart leaves; the chart stays low and muted, and steps back further once the dice are thrown.
- In the `Dice` view the bars go on faintly under the controls to the bottom of the screen, so the chart is the background and not a panel. In the `Chart` view they stand on their own line, shaded from light to dark, each with its odds written over it instead of an axis and a curve.
- Colour is meaning, the same with any dice: red gold for a critical success or Out of Action (plain red looked like bad news, and it is the best result there is), amber for a success or Down, dull earth for a failure or Minor Hit, darker still for No Effect. After a roll the total, its name, its bar and its percentage take the colour of the result, brighter than in the chart: ash without any glow, gold, or gold melting into red over embers. The fire turns the same way, slowly, through its own light and not a filter; a failure all but puts it out. With a Bloodbath or `Deadly` still set the scene keeps their light. Names and thresholds are always written, so colour is never the only sign.
- In the `Dice` view the bars are at 20% opacity or less, without a scale, and fill all the height behind the dice: shape and colour can be read, but nothing competes with the dice. The bar that came up is only a little lighter, because the total is written over it. Two worn signs, `−` and `+`, say where to tap: they belong to the background, at the edges and behind the dice, and never move; fainter after a roll; the half that was tapped glows for less than half a second.
- Under the chart a single strip of scratched enamel in an iron frame is worth 100% and is shared out in proportion between the results; the figures below are its key. In `Action`, `7+` includes the critical successes, which are the last piece of the strip.
- Iron and soot, not glass: the worn iron frame of `Roll` also goes around the two kinds of roll, the menu, `Bloodbath` and `Deadly`, soot when off, the enamel of `Roll` (steel for `Deadly`, cracked and burning like its button for `Bloodbath`) when on, running under the frame: 36 px to the eye, 44 to the finger. The two modifiers have round knobs like the dice counter, 33 px to the eye and 44 to the finger.
- What matters most is brightest: dice, total, their counter and `Roll`. Injury modifier, armour, `Bloodbath`, `Deadly`, the menu and the less likely results are smaller or dimmer, and light up as soon as they count in the next roll.

- The chosen dice tint the smoke, the glow and `Roll`; a Bloodbath turns the screen red.
- `Bloodbath` and `Deadly` share one frame. Two buttons apart, each with a lamp, were tried and dropped.
- The number of dice added is written on `Roll`, `+2D`, and only when it is not 0. `Roll 4D6` would be wrong: there the sum of all four is meant, here only two count.
- `Deadly` is cold where the Bloodbath is hot: ash light, dice of black iron with a pale edge, `Roll` in steel. Never red, or the two would be confused.
- The bar of the last total is in the colour of its result, and glows unless it is a failure. In the strip the other results fade.
- Dice waiting to be thrown are blank and faded: pips would look like a result.
- On phones shorter than 600 px, and on their side, dice, total and chart all shrink together.

## Dice

Marble (the first choice), Ivory (flat, in cream), Bones, Flesh, Demon, Gore, Hide, Altar, Brimstone, Poison, Fire, Iron, Gunmetal, Brass, Obsidian, Plague, Lapis, Embers, Trench, Relic, Mosaic, Spikes, Serpent, Thorns, Fangs and Plain, whose colour is up to the player. They work in every theme.

- The scene takes on the light of the chosen dice: blue for Lapis, green for Plague, brass for Brass, and the chosen colour for Plain. The buttons stay red whatever the dice; only the one that passes the phone has the colour of the other player. Marble, Ivory and Bones leave the original colours; Plain Colours never changes its background.
- The tint covers at most 72% of the colour, the red of the Bloodbath 82%: the Bloodbath can always be told apart.
- To keep the dice from blending into a scene of the same colour they get more light, a pale edge and a dark shadow behind.
- A Bloodbath and a `Deadly` roll have dice of their own, Gore and Iron until the player picks others at the top of the `Dice` shelf. The choice is the same for every player: the red or the cold light says what is being rolled, whatever the dice.
- Gore, Hide, Altar and Brimstone are Demon in 3D: wet blood over stone, scales, an altar and burning slag, with dots and pictures that glow from inside. Their blood is darker than the one on the button. Poison is the same family in green, Fire is coal cracked by the heat inside, with no flame drawn on it: the flames are all moving ones, dark red, torn and never with a straight edge, low in front so that the dots stay readable.
- In Front Line, Poison Fog, Hellfire and Plain Colours the total stands clear of the bar and the dice fill the width: up to four in a row, then two rows, in a tray of fixed height so that nothing moves.
- Discarded dice are darker, struck through **and** smaller. The stroke is the cut of a blade, dark inside with a broken bright edge, three of them in turn; a plain line looked drawn on top. All three signs are needed: on dark materials the shade alone would not be enough.

- All but Ivory, Demon and Plain are photographs of 3D models: chipped, stained, lit from one side, never the same edge twice.
- Five take after factions of the game, but never carry their names, which are trademarks: Trench is duckboard with spent cartridges for dots, Relic vellum with seals of red wax under tallow, Mosaic glazed tiles joined in brass, Spikes black iron with bloody spikes, Serpent wet scales inlaid with gold. Thorns wears a crown of thorns and Fangs has teeth all round. The spikes stick out of the face, which is smaller to make room.
- The signs of the factions are our own, never their official marks: a shield over bayonets, a burning heart, a crescent with a star of eight points, a sword with horns, a fly, a serpent with seven heads.
- In the air the dice are smaller: a cube that turns needs far more room than one lying flat, and they ran into each other. The lower rows land first.
- Flesh is meat going off, matt and heavy. It falls flat, gives once and stays, with a dark stain under it: no bounce and no wobble, which made it look like jelly.
- The picture on a six glows more than anything else on the dice, but its cut stays black: without the black it looked flat. The light is uneven, two layers that take turns at different speeds, never a neon outline.
- The skull follows plate 190 of Gray's Anatomy (public domain): the ones drawn from memory looked fake.
- Symbols look carved by hand and worn, never like icons: the small ones are those of the six with stronger lines, bone as a woodcut, the others hammered in old brass, in worn bone or in forged iron, lit from the top left like the dice. Clean, straight outlines looked like a cartoon. Three inks: dark on light dice, pale on dark ones, gold on Demon, Lapis, Antioch, Sultanate and Serpent. No more than 15% of the face each, so that a 5 and a 6 can be counted at a glance. All are made for this app (`assets/dice`).

## Buttons

Plates of forged iron with a worn edge, round for `−` and `+`, chipped red enamel for `Roll`. With a Bloodbath the enamel cracks and lets the fire out. Panels and switches have rounded corners. In Plain Colours the buttons are flat.

## Typefaces

| Lettering | Total and red buttons | Everything else |
|---|---|---|
| Trench | Grenze Gotisch | Grenze, `Roll` included: the blackletter R is hard to read |
| Gothic | Pirata One | Texturina |
| Soldier | Germania One | Germania One |
| Old Bible | IM Fell English SC | IM Fell English |
| Dispatch | Special Elite | Special Elite |
| Cathedral | UnifrakturCook | Almendra |
| Psalter | Manufacturing Consent | Texturina |
| Rebel | New Rocker | New Rocker |
| Barbed Wire | Metal Mania | Grenze |
| Gore | Nosifer | Grenze |
| Stencil | Black Ops One | Germania One |
| Mud | Rubik Dirt | Germania One |

The signs that add and take away, on the buttons, in the counters and at the edges of the `Dice` view, are drawn, not typed: a blade and a cross with pointed ends, the same in every lettering.

In Old Bible and in the text of Cathedral the 1 looks like an I and the 0 like an o, so figures and signs are Grenze's. Each set is scaled to take the same room as the first.

They all ship with the project along with their licences. Reading the digits from a metre away is still to be tried on an iPhone.

## Main screen

```
┌───────────────────────────┐
│ Bloodbath  Deadly     ⟳ ≡ │
│                           │
│       ▣     ▢     ▣       │  ▣ kept  ▢ discarded
│                           │
│             6             │  total
│        3 dice, −1D        │  roll just made
│                           │
│▁▂▁▁▃▂▁▁▁▂▁▁▃▁▂▁▁▂▁▁▁▃▂▁▁▁▁│  horizon
│                           │
│    [ − ]     0     [ + ]  │  next roll
│                           │
│      ┌─────────────┐      │
│      │    Roll     │      │
│      └─────────────┘      │
│Faithful 3 unlucky, …      │
└───────────────────────────┘
```

- `−` and `+` are 62 px, `Roll` is 212 × 61 px, within reach of the thumb. On short phones the heights drop to 56 and 52 px.
- In the `Chart` view `−` and `+` are at the sides of `Roll`, 14 points away, to leave the height to the chart. Elsewhere they are above it.
- With the Bloodbath on, four things change together: its half of the switch in red enamel, a red screen, blood-coloured dice with glowing pips, and a `Bloodbath` button in place of `Roll`. `Deadly` does the same in steel and ash.
- Everything that can be pressed or opened has the worn iron frame of `Roll`, in both modes: bar, menu, switches, panels, dialogs, lists (`iron.css`). Inside the frame the panels keep their smoked glass. The controls at the bottom have no pane, so the trench stays in sight. Plain Colours stays flat. With reduced transparency on the phone the panels are solid.
- Two quick taps never zoom the page; pinching still does.
- The music and the dice are made by the app (`sound.js`, `battle.js`, `clatter.js`), with no recordings and no melody taken from a game.
- The dice sound heavy and dull, never like clean ticks on a table, which did not belong in a trench.
- The voice was recorded for the app, then lowered and put in a hall, like the announcers of fighting games. It speaks only for a Bloodbath and for Out of Action, or it would tire.
- On the iPhone's Home Screen the scene fades to black behind the clock, where iOS blurs the page, and the bar starts 12 px lower.
- The panels at the top close with a tap outside; that tap still counts, so the player can roll straight away.
- The roll just made is at the top, the one to make at the bottom: this way a counter at 0 does not seem to contradict the result.
- Once the dice lie still, those that count come forward and the others make room, in the width the row already had: up to 28% larger with three or four dice. Rows one over the other grow less.
- The space for the dice is always two rows high: going from 2 to 12 dice moves nothing else.
- The dice stay where they land, in the order they were rolled. Sorting them looked fake, even as an animation.
- With the phone on its side, the total is on the left, the dice in the middle and the controls on the right, over a scene as wide as the screen. In the advanced mode the chart takes the middle and the dice stand over their total. The menu opens in two columns.

- With two players or more, the button that turns the screen is beside the menu, 48 px: next to the player opposite, who takes the turn as on a chess clock, and far from `Roll`. It has the frame of the menu button and the light of the other player's dice. A tap by mistake costs nothing: another tap brings everything back, modifiers included.
- Right under `Roll`, in very small letters, the name of who is playing in the colour of their light, and their luck. The bar at the top stays free.
- The turn takes 0.4 seconds, so it is clear that the same page went to the other side. The name of who gets the phone stands in the middle for half a second and then fades. With reduced motion the turn is instant.
- The second player gets another light on the scene and another `Roll`, even when the dice of the two have similar colours, never another meaning: red, amber and brown say the same in the chart, and a Bloodbath is always red.

### First launch

Two still dice and the line `Set your dice, then roll`. No total.

## Log

```
┌───────────────────────────┐
│ Close            New game │
│ This game               ⌫ │
│ 26 Dec, 20:12 · 48 rolls  │
│ [ Summary ][   Rolls    ] │
│ Successes                 │
│ ■ Anna ✎              33% │
│ ▬▬▬▬▬▬▬▬      |           │
│ 4 of 12 rolls expected 56%│
│ ■ Luca ✎              53% │
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬ |           │
│ Luck during the game   ∿  │
│ Previous games            │
│ 14 Dec, 20:30     ▬|▬   › │
└───────────────────────────┘
```

- Dark background from the chosen theme, light text (`log.css`).
- Player 1 is amber (`#cf8a3c`), 2 blue (`#5b8fd0`), 3 rose (`#db4b87`), 4 green (`#0f7b3f`), in every chart, whatever their dice: they stay apart for the colour-blind too, and a name always stands beside the colour. Text is never in the colour of a player.
- What to expect is a white mark across the bar.

## Wording

| Moment | Text |
|---|---|
| Empty log | `No rolls yet. Every roll you make is saved here.` |
| Names of the players | `Who is playing?`, `Only for this game, and only on this phone.` with `Cancel` and `Save` |
| Confirming a new game | `Start a new game? This one, with 23 rolls, stays in the log.` with `New game` and `Cancel` |
| Confirming a deletion | `Delete this game and its 31 rolls?` with `Delete game` and `Keep`; for the one being played, `Delete the game you are playing and its 23 rolls?` |
| Storage not available | `Rolls can't be saved on this device. Turn off Private Browsing to keep a log.` |

## Motion

- The 3D dice fall, bounce and stop in about 0.7 seconds, plus 0.03 for each extra die. In Stained Glass the panes tremble for 0.4 seconds.
- Then the total appears and the discarded dice fade.
- With *Reduce Motion* on, the result appears at once and the scene stays still.

## Accessibility

- Discarded dice are darkened **and** struck through: colour is never the only sign.
- VoiceOver announces, for example, `Total 6. Rolled 5, 5, 1. Kept 5, 1.`
- Text zoom is not blocked; keyboard focus is visible.
