// The picture on a six, as the effects see it: where it is solid, where it drips from, its eyes and its mouth.
// Worked out once for each picture, from the pale one, on a grid as large as the face.

export const GRID = 96;
// In hundredths of the picture. Those without a mouth breathe out from their middle.
const EYES = { skull: [[39, 45], [60, 45]], goat: [[41, 52], [58.5, 52]], nails: [[43, 51], [57, 51]], sigil: [[44.5, 51], [56, 51]] };
const MOUTHS = { skull: [50, 70], goat: [50, 76], nails: [50, 63], sigil: [50, 66] };
const TONGUE = 0.21; // how far a flame climbs from the picture, in sizes of the face

// From a solid shape to its lowest points, the deepest first: what is wet drips from there.
export function lowest(solid, size = GRID, most = 3) {
  const ends = [];
  for (let i = 0; i < size; i++) {
    let j = size - 1;
    while (j >= 0 && !solid[j * size + i]) j--;
    if (j >= 0) ends.push([i, j]);
  }
  const found = [];
  for (const [i, j] of ends.sort((a, b) => b[1] - a[1] || Math.abs(a[0] - size / 2) - Math.abs(b[0] - size / 2))) {
    if (found.length < most && found.every(([x]) => Math.abs(x - i) > size * 0.17)) found.push([i, j]);
  }
  return found.map(([i, j]) => [(i + 0.5) / size, (j + 0.5) / size]);
}

// How far each point is above something solid, 9 where there is nothing below it.
export function climbs(solid, size = GRID) {
  const far = new Float32Array(size * size).fill(9);
  for (let i = 0; i < size; i++) {
    let last = 1e4;
    for (let j = size - 1; j >= 0; j--) {
      if (solid[j * size + i]) last = j;
      else if (last < 1e4) far[j * size + i] = (last - j) / size / TONGUE;
    }
  }
  return far;
}

const signs = new Map();
// `wide`: the side of the picture, in sizes of the face. It is empty until the picture has come.
export function signOf(id, wide, address) {
  const key = `${id} ${wide}`;
  if (signs.has(key)) return signs.get(key);
  const place = ([x, y]) => [0.5 + (x / 100 - 0.5) * wide, 0.5 + (y / 100 - 0.5) * wide];
  const eyes = (EYES[id] ?? []).map(place), sign = { ready: false, eyes, mouth: place(MOUTHS[id] ?? [50, 50]), sources: eyes };
  signs.set(key, sign);
  const image = new Image();
  image.onload = () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: GRID, height: GRID });
    const ctx = canvas.getContext('2d', { willReadFrequently: true }), side = GRID * wide;
    ctx.drawImage(image, (GRID - side) / 2, (GRID - side) / 2, side, side);
    const { data } = ctx.getImageData(0, 0, GRID, GRID);
    const solid = Uint8Array.from({ length: GRID * GRID }, (_, n) => (data[n * 4 + 3] > 140 ? 1 : 0));
    const far = climbs(solid), hides = solid.slice(); // what stands in front of the fire: all but the sockets
    for (const [u, v] of eyes) { // fire comes out of the sockets, over the brow
      for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
        const x = ((i + 0.5) / GRID - u) / 0.036, y = v + 0.03 - (j + 0.5) / GRID;
        if (Math.abs(x) < 1 && y >= 0 && y < 0.15) { far[j * GRID + i] = y / 0.1 + x * x * 0.7; hides[j * GRID + i] = 0; }
      }
    }
    Object.assign(sign, { solid, hides, far, sources: eyes.length ? eyes : lowest(solid), ready: true });
  };
  image.onerror = () => signs.delete(key); // another time
  image.src = address;
  return sign;
}

// A seam of light around the picture, in one colour and in two that take turns; and the picture cut out, for what shines behind it.
export function seams(sign, colour, at) {
  sign.seams ??= new Map();
  if (sign.seams.has(colour)) return sign.seams.get(colour);
  const [red, green, blue] = colour.split(' ').map(Number), REACH = 5;
  const made = [0, 1].map((turn) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: GRID, height: GRID });
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(GRID, GRID), p = image.data;
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const n = j * GRID + i;
      if (sign.solid[n]) continue;
      let near = 99;
      for (let y = Math.max(0, j - REACH); y <= Math.min(GRID - 1, j + REACH); y++) {
        for (let x = Math.max(0, i - REACH); x <= Math.min(GRID - 1, i + REACH); x++) if (sign.solid[y * GRID + x]) near = Math.min(near, Math.hypot(x - i, y - j));
      }
      if (near > REACH) continue;
      const hot = Math.max(0, 1 - (near - 1) / 1.6), uneven = Math.max(0.12, Math.min(1, (at(i * 1.6 + turn * 97, j * 1.6 + turn * 41) - 0.3) * 2.6));
      p[n * 4] = red + (255 - red) * hot * 0.35;
      p[n * 4 + 1] = green + (255 - green) * hot * 0.3;
      p[n * 4 + 2] = blue + (255 - blue) * hot * 0.2;
      p[n * 4 + 3] = 255 * uneven * (hot * 0.65 + 0.5 * (1 - near / REACH) ** 2);
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  });
  sign.seams.set(colour, made);
  return made;
}
export function cutOut(sign) {
  if (sign.cut) return sign.cut;
  sign.cut = Object.assign(document.createElement('canvas'), { width: GRID, height: GRID });
  const ctx = sign.cut.getContext('2d'), image = ctx.createImageData(GRID, GRID);
  for (let n = 0; n < GRID * GRID; n++) image.data[n * 4 + 3] = sign.solid[n] * 255;
  ctx.putImageData(image, 0, 0);
  return sign.cut;
}
