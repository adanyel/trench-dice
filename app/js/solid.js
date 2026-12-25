// The D66 as one die: 36 triangles, like a D20 with more faces, numbered 11 to 16, 21 to 26 and so on to 66.
// No solid has 36 sides exactly alike in the way of a D20. These are 20 points spread as far apart as they go on a ball,
// which makes sides alike to within 4%. The number comes from chance alone (roll.js), so the shape can't favour any.

const POINTS = [
  [0.6, 0.7866, -0.1462], [-0.8882, -0.2153, 0.4058], [-0.9118, -0.1273, -0.3905], [-0.8, 0.5916, -0.1003],
  [0.5225, -0.3328, 0.7851], [0.9445, 0.0498, -0.3248], [-0.3059, -0.546, -0.78], [0.1975, -0.9475, -0.2513],
  [-0.1652, 0.8703, -0.464], [0.3798, 0.3698, -0.8479], [0.4721, -0.4112, -0.7798], [0.8498, 0.3066, 0.4288],
  [0.2115, 0.4345, 0.8755], [0.8, -0.5915, 0.1004], [-0.5873, 0.4878, 0.6458], [-0.0166, 0.9472, 0.3201],
  [-0.3961, 0.2309, -0.8887], [-0.5921, -0.8054, -0.0274], [-0.0203, -0.8572, 0.5147], [-0.2942, -0.241, 0.9249],
];
const SIDES = [
  [0, 5, 9], [11, 5, 0], [9, 8, 0], [0, 8, 15], [15, 11, 0], [3, 2, 1], [1, 2, 17], [14, 3, 1], [19, 14, 1],
  [1, 17, 18], [1, 18, 19], [2, 3, 16], [16, 6, 2], [2, 6, 17], [15, 8, 3], [3, 8, 16], [3, 14, 15], [4, 11, 12],
  [13, 11, 4], [4, 12, 19], [18, 13, 4], [19, 18, 4], [10, 9, 5], [13, 10, 5], [5, 11, 13], [10, 7, 6], [6, 7, 17],
  [16, 10, 6], [7, 10, 13], [7, 13, 18], [18, 17, 7], [8, 9, 16], [9, 10, 16], [15, 12, 11], [15, 14, 12], [12, 14, 19],
];
const RADIUS = 115; // px, before the --k of dice.css
const LIGHT = [-0.42, -0.62, 0.66]; // from the upper left, towards the player; y goes down, as on the screen

const add = (a, b, by = 1) => a.map((x, i) => x + by * b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => a.map((x) => x / Math.hypot(...a));
const apart = (a, b) => Math.hypot(...add(a, b, -1));
const round = (x) => +x.toFixed(4);

// Each side with its middle, the way it looks, and which way is right and down for its number. The number points at the corner
// between the two edges most alike, so that it stands straight.
const sides = SIDES.map((side) => {
  let corners = side.map((i) => POINTS[i]);
  const uneven = ([a, b, c]) => Math.abs(apart(a, b) - apart(a, c));
  corners = [0, 1, 2].map((i) => [corners[i], corners[(i + 1) % 3], corners[(i + 2) % 3]]).sort((a, b) => uneven(a) - uneven(b))[0];
  const [a, b, c] = corners;
  const edges = [apart(b, c), apart(c, a), apart(a, b)], around = edges[0] + edges[1] + edges[2];
  const middle = [0, 1, 2].map((i) => (edges[0] * a[i] + edges[1] * b[i] + edges[2] * c[i]) / around);
  let out = unit(cross(add(b, a, -1), add(c, a, -1)));
  if (dot(out, middle) < 0) out = out.map((x) => -x);
  const down = unit(add(middle, a, -1)), right = cross(down, out);
  const flat = corners.map((p) => add(p, middle, -1)).map((p) => [round(dot(p, right) * RADIUS), round(dot(p, down) * RADIUS)]);
  return { middle, out, down, right, flat };
});

// Neighbours get numbers far apart, as on any die: 11 shares no factor with 36.
export const sideOf = (value) => ((Math.floor(value / 10) - 1) * 6 + (value % 10) - 1) * 11 % 36;
const valueAt = Array.from({ length: 36 }, (_, i) => (Math.floor(i / 6) + 1) * 10 + (i % 6) + 1)
  .reduce((all, value) => { all[sideOf(value)] = value; return all; }, []);

// Turns the die until the side with this value faces the player.
export function facing(value) {
  const { right, down, out } = sides[sideOf(value)];
  return `matrix3d(${[0, 1, 2].map((i) => `${round(right[i])}, ${round(down[i])}, ${round(out[i])}, 0`).join(', ')}, 0, 0, 0, 1)`;
}

// The light is worked out for the die at rest on `value`; it goes round with the die while it turns, too fast to be seen.
export function solidSides(value) {
  const rest = sides[sideOf(value)];
  const bone = '<svg width="0" height="0" style="position:absolute"><radialGradient id="bone" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="58"><stop offset="0.3" stop-color="#e9dab7"/><stop offset="1" stop-color="#a98a58"/></radialGradient></svg>';
  return bone + sides.map(({ middle, out, down, right, flat }, i) => {
    const seen = [dot(out, rest.right), dot(out, rest.down), dot(out, rest.out)];
    const shade = sides[i] === rest ? 0 : Math.min(0.64, Math.max(0.08, 0.66 - 0.8 * dot(seen, LIGHT))); // the one to read is the brightest
    const at = [...right, 0, ...down, 0, ...out, 0, ...middle.map((x) => x * RADIUS), 1].map(round);
    const points = flat.map((p) => p.join()).join(' ');
    return `<svg class="facet" viewBox="-70 -70 140 140" style="transform:matrix3d(${at.join()})"><polygon points="${points}"/>`
      + `<text class="cut" y="13">${valueAt[i]}</text><text y="13">${valueAt[i]}</text>`
      + `<polygon class="shade" points="${points}" style="fill-opacity:${shade.toFixed(2)}"/></svg>`;
  }).join('');
}
