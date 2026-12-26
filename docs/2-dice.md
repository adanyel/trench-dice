# Dice

Source: *Trench Crusade Digital Rulebook* 1.1, pages 9, 13, 14 and 22.

## Rule

With `base` = 2 and `mod` = the value of the counter:

1. Roll `base + |mod|` six-sided dice.
2. If `mod` is positive, keep the `base` highest dice.
3. If `mod` is negative, keep the `base` lowest dice.
4. The total is the sum of the dice kept.

+1D and -1D cancel out in pairs. A single counter already does this: +2D and -1D make +1D.

The counter goes from -8 to +8: 6 is the most Blood or Blessing Markers on a model, plus 2 to spare for other modifiers. That makes at most 10 dice, or 12 with a DEADLY Bloodbath.

### Examples

| Modifier | Dice | Kept | Total |
|---|---|---|---|
| 0 | 4, 3 | 4, 3 | 7 |
| +1D | 5, 1, 4 | 5, 4 | 9 |
| -1D | 5, 5, 1 | 5, 1 | 6 |

All of these are examples from the rulebook (pages 13 and 14).

### Equal dice

When several dice show the same value, the first one rolled is kept. What must be recorded is the **position** of the die kept, not its value: otherwise with 5, 5, 1 the app could light up or fade both 5s.

## Randomness

The app uses `crypto.getRandomValues`, never `Math.random`. A byte goes from 0 to 255 and 256 is not divisible by 6: values from 252 up are thrown away and drawn again, otherwise some faces would come up more often.

## Bloodbath

Rules on pages 11, 22 and 25.

| Roll | `base` | Added together |
|---|---|---|
| Normal | 2 | 2 dice |
| Bloodbath | 3 | 3 dice |
| Bloodbath with a DEADLY weapon | 4 | 4 dice |

- +1D and -1D add dice as usual: the 3 (or 4) highest or lowest are kept.
- The `Injury modifier` is added to the total and does not change the dice. The minimum is -3, as in the rulebook; the rulebook sets no maximum. The app stops at +6, what a Scripture Guardian gets from the 6 Blood Markers a model can have; there a Bloodbath is already certain to take the target Out of Action.
- A normal injury roll with a DEADLY weapon adds 3 dice together: for the app it is the same as a Bloodbath. `Deadly` is a switch of its own in both modes.
- In the advanced mode the net modifier is `injury - armour`, never below -3 (page 22).

## Shape of the data

```js
roll({ base: 2, mod: -1 })
// { base: 2, mod: -1, injury: 0, dice: [5, 5, 1], kept: [0, 2], total: 6 }
```

`kept` holds positions, not values. Rolls of the advanced mode also have `kind` (`hit` or `injury`) and `deadly`; their `injury` is the net modifier.

## Reference values

Worked out by counting every possible combination.

| Mod | Average 2D | Total ≥ 7 (2D) | Total 12 (2D) | Average 3D |
|---|---|---|---|---|
| -3 | 4.070 | 9.4% | 0.01% | 6.726 |
| -2 | 4.656 | 17.4% | 0.08% | 7.570 |
| -1 | 5.542 | 31.9% | 0.46% | 8.755 |
| 0 | 7.000 | 58.3% | 2.78% | 10.500 |
| +1 | 8.458 | 80.6% | 7.41% | 12.245 |
| +2 | 9.344 | 91.0% | 13.19% | 13.430 |
| +3 | 9.930 | 95.8% | 19.62% | 14.274 |

The `Odds` chart uses the same count (`odds` in `dice.js`): the probabilities are exact, neither simulated nor approximated with a Gaussian. Thresholds: 7+ and 12+ on page 13, 9+ on page 22. Percentages are rounded, but 0% and 100% appear only when the result is impossible or certain.

## Luck

For each roll `luck.js` works out the chance of a total of 7 or more, and of 9 or more for an injury, with its own `base`, `mod` and `injury`, then compares it with what happened. See [Product](1-product.md#luck) for the rule.

| Mod | Chance of 7+ (2D) | Missed | Made |
|---|---|---|---|
| -2D | 17% | - | Lucky |
| -1D | 32% | - | - |
| 0 | 58% | - | - |
| +1D | 81% | Unlucky | - |
| +2D | 91% | Unlucky | - |

In a Bloodbath 7 or more comes up 91% of the time with 3 dice, so a miss is always unlucky unless there are penalties: with an injury modifier of -2 it is 74%, and no longer counts.

## Required tests

- The three examples above, passing fixed dice to the function that picks them.
- The injury modifier changes the total, not the dice.
- Equal dice: the number of positions kept is always `base`.
- The right number of dice for every `mod` from -8 to +8.
- Exact averages equal to the table, for 2D and 3D.
- Probabilities of 7+ and 12+ equal to the table; in every case they add up to 1.
- The thresholds of both tables, the cap of -3 with armour, and the name of every result.
- Bytes from 252 to 255 thrown away.
- 600,000 simulated dice: every face within 1% of 100,000 (over 3 standard deviations, so a false alarm is rare).
