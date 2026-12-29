# Technical

## Choice

HTML, CSS and JavaScript with no framework, libraries or build step. The app has two screens and one calculation: a framework would only add upkeep.

## Files

```
app/                      everything that gets published
  index.html
  style.css               shared layout
  themes.css              look of the themes
  dice.css                dice surfaces and how they are picked
  advanced.css            look of the advanced mode
  iron.css                iron frames of buttons, switches and panels
  side.css                the phone on its side
  log.css                 the page of the log and its charts
  turn.css                the turned page, the players and their sides
  outcome.css             colours of a result and the halves to tap in the `Dice` view
  js/dice.js              works out the roll, never touches the screen
  js/effects.js           blood, poison, flames, flies, souls, light, smoke and sparks
  js/sign.js              the picture on a six as the effects see it: outline, eyes, where it drips
  js/steady.js            stops the zoom of two quick taps
  js/export.js            the log as a CSV file
  js/log.js               games and saving
  js/book.js              the page of the log
  js/stats.js             how a player's rolls went against their odds in one game
  js/letters.js           chosen lettering (typefaces in letters.css)
  js/luck.js              which rolls went against the odds, and how rare they were
  js/turn.js              turns the page to one of the four sides of the table
  js/seats.js             who is playing, from which side, and who rolls next
  js/place.js             positions in the page, even when it is turned
  js/main.js              screens and controls
  js/throw.js             3D dice and the throw
  js/themes.js            current theme and fitting it to the screen
  js/looks.js             chosen dice, symbols and colours
  js/symbols.js           faces of the dice and which ink suits them
  js/rules.js             thresholds of the rulebook and forecasts
  js/words.js             how rolls are written
  js/chart.js             chart of the odds
  js/odds.js              odds panel of the simple mode
  js/advanced.js          controls and background of the advanced mode
  js/awake.js             keeps the screen on
  js/sound.js             wind, guns and notes, worked out on the phone, and the voice
  js/clatter.js           knocks of the dice, one sound for each kind
  voice/                  what the voice calls out, made by assets/voice.py
  js/scenes.js            drawn backgrounds (SVG)
  js/fire.js              animated trench (WebGL)
  js/knocks.js            works out the sounds of the dice in a worker, so that no tap waits for them
  js/update.js            looks for a new version and puts it in place
  js/idle.js              tells when nobody has touched the app for a while
  photo/                  rendered 3D trench
  pieces/                 rendered buttons and dice surfaces
  pieces/carved/          symbols of the dice, each in three inks
  previews/               theme previews
  fonts/                  typefaces and licences
  icons/                  rendered by assets/dice
  manifest.webmanifest
  sw.js                   offline use
assets/dice/              3D models of dice, pictures of the six, their embers, the small symbols (pips.py), the cut on discarded dice (cut.py) and the icon
assets/trench.py          3D model of the trench, for Blender
assets/voice.py           makes the recorded voice deep
assets/pieces.py          models of the buttons, for Blender
assets/frame.py           empties the iron plate into the frame that goes over what is picked
assets/scratch.py         the scratches over the bars of the chart, taken from the enamel of `Roll`
assets/pack-pieces.sh     prepares those images for the app
assets/pack.sh            prepares the trench images for the app
test/                     tests for dice, rules, log, luck, statistics, export, looks, offline list and syntax
.github/workflows/        publishing
docs/                     these documents
```

`dice.js` knows nothing about the screen: it can be tested on its own and would stay the same in a native app.

## Effects

`effects.js` draws on two transparent canvases, one over the dice and one over the button. It gets the position of the dice that count and their kind, and never knows the values. The canvas is only as large as what the effect can reach, at one point per pixel for what is blurred (fire, light) and two for the rest: it is its size, not the sums, that costs battery. It draws every frame while the dice land, then 30 per second for what drips and about 25 for the rest, and stops when nothing moves, when a full-screen list is open or with reduced motion.

`EFFECTS` lists what can be given to any dice. The liquid on the faces is a picture, `pieces/coat.webp` (assets/dice/coat.py), with a column for each value, open around the dots. Fire is worked out point by point on a grid of 80 x 116 for each die, from three layers of scrolling noise, and stretched over it: 1.4 ms a frame for four dice on a computer. The list in `Style` uses the same code, one small canvas for each effect, only while it is in sight.

Symbols in a colour of the player's own are the pale pictures dyed on a canvas (`dye` in `symbols.js`) and drawn over a blank face, dots included.

No CSS `filter` on the faces or on the cube of a die: some browsers then flatten the cube and the die vanishes.

## CSV

Plain text with a UTF-8 mark for Excel. Where decimals are written with a comma, as in Italy, the columns are separated by semicolons, or a spreadsheet would put everything in one column. The modifier is a plain number, because `+2D` would be read as a formula.

## Turning the page

The phone doesn't move, so the browser knows nothing of the turn. For the player opposite `main` and the lists only rotate by 180 degrees. For the left and the right they also swap width and height, and every media query about the size or orientation of the screen is rewritten with the opposite question (`turn.js`): the layout is then exactly the one of a phone on its side. Style sheets use `--wide` and `--high` instead of `100vw` and `100vh`, and scripts `matches()` instead of `matchMedia()` and `along()` for the place of a finger.

## Saving

`localStorage`, a single entry with a version number:

```js
{
  version: 1,
  games: [
    { id, startedAt, names?: { 1?, 2?, 3?, 4? }, rolls: [{ at, base, mod, injury, dice, kept, total, kind?, deadly?, player?, side? }] }
  ]
}
```

- Every roll is saved before its animation.
- Rolls saved before the Bloodbath existed have no `injury`: it counts as 0.
- Rolls of the simple mode have no `kind` and no `deadly`. A single D6 has `kind: 'die'` and `base: 1`; `die` says whether it was a `D6`, a `D66` (`base: 2`) or, in games of December 2026, a `D3`, and is missing in older rolls. Several D6 have `die: 'D6'` and `base` from 2 to 8; `again` is the position of the die thrown again, if any. `total` is the sum of the D6, or what a D66 says.
- Rolls have a `player` only when more than one shares the phone, and a `side` only with two; without it they count as player 1. `side` is what that player was called then, so swapping sides later doesn't rename old games.
- `names` belong to the game, not to the phone, and a new game starts without them.
- Mode, number of players, where they sit, their sides of the war, theme, dice with their colours, effects and symbols, `Keep dice after roll`, `Battery saver` with the sounds it has switched off, `Background music` with its volume and `Dice and voice sounds` have entries of their own.
- If saving fails the app keeps rolling and shows the warning.
- The data stays on the phone. Safari and the app on the Home Screen have separate storage: always use the icon.
- Deleting the icon from the Home Screen can erase the log.

## Animated scene

`fire.js` prepares the trench and the ruins once (painted in Poison Fog, 3D images in Front Line, none in Hellfire and in the advanced mode), then a shader adds sky, fire and light to every frame.

- About 30 frames per second while something happens and 20 while the fire only burns, to save battery. After 30 seconds without a touch everything decorative stops on the picture of the moment; the next touch starts it again. The screen always stays on.
- If the phone slows down, the scene lowers its own resolution.
- It stops when the app is in the background or when `Log` or `Style` is open.
- Without WebGL a gradient background remains and the app works all the same.

The result of the roll is already decided and saved before the dice move: the animation has no effect on it.

When the look of a theme changes, its image in `previews/` has to be made again.

### Rendering the 3D trench again

`light.jpg` holds the trench lit only by the fire, `shape.jpg` the night light and the silhouettes. Keeping them apart lets the flames really light the wood and stand both in front of and behind the cathedral.

It takes Blender 4.4 and ImageMagick; on an M1 Pro Mac the render lasts about six minutes.

```bash
mkdir -p /tmp/trench && /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P assets/trench.py -- /tmp/trench 880 64
```

```bash
zsh assets/pack.sh /tmp/trench app/photo
```

### Rendering the buttons again

```bash
mkdir -p /tmp/pieces && /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P assets/pieces.py -- /tmp/pieces
```

```bash
zsh assets/pack-pieces.sh /tmp/pieces app/pieces
```

### Going back

Every push to `main` is a version that can be restored. Two were noted on 26 December 2026, before the dots, Poison Fog and the shelves of `Style`: `b05f50f`, and `2c22fc3`, the same with fewer lines on the screen. `git revert --no-edit 2c22fc3..HEAD` and a push bring the second one back without erasing what came later.

### Rendering dice and icon again

It takes Python with `bpy`, `numpy`, `scipy` and `pillow`, and about ten minutes on four cores.

```bash
PYTHON=python3 bash assets/dice/make.sh /tmp/dice
```

`samples.webp`, the small picture behind the list of dice, has its rows in the order of `DICE`: after changing that order run `python3 assets/dice/samples.py app`.

A new kind of dice needs its material in `faces.py`, its name in `make.sh` and `pack.py`, a line in `dice.css`, an entry in `looks.js`, its ink in `symbols.js` and its file in the list in `files.json`.

## Offline

`sw.js` saves every file on the first visit and then always serves them from that copy, online too. An update is only ever done by hand, with a tap on the version in the menu: `update.js` reads `files.json`, downloads the files whose hash has changed into a new copy, checks them, and only then makes it the one in use and opens the page again. If anything goes wrong the old copy stays.

Each time the app is opened, browsers ask for `sw.js` (2 kB) on their own; no page can stop that. Publishing writes the version in it, so a new one is noticed without any other request: the new `sw.js` keeps the copy that is there and only notes the name of the version, and the menu shows `update` beside the number.

In the repository `files.json` has `dev` as its version and no hashes: publishing writes them with `assets/files.mjs`, and the same version in `sw.js`. A test checks that every file of the app is in it.

The offline copy is off on localhost, so that it does not hide edits. To try it, open the address with `?offline`.

GitHub Pages publishes in a subfolder (`user.github.io/repository/`): every path, `start_url` and `scope` included, must be **relative**.

## iPhone

- `display: standalone` and a 180 px `apple-touch-icon` for the icon and full screen.
- The scene reaches 10 px past the screen to cover the edges when it shakes. `overflow: hidden` is needed on both `html` and `body`: otherwise the phone zooms the page out and a pale strip shows at the bottom. The page background (`--floor`) matches the bottom of the scene in any case.
- Opened from the Home Screen, some versions of iOS give the page less height than the screen ([WebKit bug 313800](https://bugs.webkit.org/show_bug.cgi?id=313800)). On an iPhone 13 with iOS 27.3 it is 797 of 844 points. The page can still draw down to the edge, but not with `position: fixed`, which is cut at the short height. There `main.js` adds the class `alone`, and `--tall: 100vh` in `style.css` gives the page and the full-screen lists the whole height. Measuring `innerHeight` at the start does not work: the page stayed short. Checked in the iOS Simulator.
- For the second player `flipped` on the page turns `main` and the dialogs by 180 degrees. The margins for the notch and the home bar swap (`--above`, `--below`), and positions are read with `place`, because `getBoundingClientRect` gives those of the turned page.
- `viewport-fit=cover` with the `safe-area-inset` margins for the notch and the bar at the bottom.
- `touch-action: manipulation` on the buttons, to avoid zooming on a double tap. It is not enough on an iPhone: on the main screen `steady.js` stops every tap and presses the button itself.
- Vibration: Safari on iPhone does not offer the vibration API to web pages, and since iOS 26.5 it ignores a script that presses a switch. It does tick when a finger flips a switch, so `Roll`, `Roll D6` and `Vibration` itself have an invisible one over them (`tick.js`). The label of a switch, which others use, did nothing on an iPhone 13 with iOS 27.3. It is one light tick, on release, and Apple may take it away. `steady.js` leaves that tap to the browser, unless it comes right after another, when it could zoom. Android vibrates when the dice land. `Vibration` in the menu, marked `beta`, off at first and remembered, switches it on; it is only there on phones that can do it, and `Battery saver` switches it off.

## Publishing

1. A public repository on GitHub.
2. On every push to the main branch, GitHub Actions runs the tests and, if they pass, publishes the `app/` folder.
3. On an iPhone: open the address in Safari, then Share and Add to Home Screen.

Everything in the repository is written in English. The rulebook PDF must never be committed.

## Native app, in the future

Capacitor wraps the `app/` folder in an Xcode project, without rewriting the app.

| | Free Apple ID | Paid developer account |
|---|---|---|
| Installing | From a Mac with Xcode | TestFlight and App Store too |
| Lasts | 7 days, then it is installed again | One year for the development signature |

It is only worth it for features the web does not offer, such as vibration. The log of the web app does not move to the native one by itself: it would need an export first. The [Community License](https://www.trenchcrusade.com/community-license/) of the game, version 1.00 of February 2026, does not allow projects with its IP on the App Store or Google Play.
