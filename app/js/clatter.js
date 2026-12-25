// The knock of one die on the planks, by what it is made of. Nothing is recorded: each is a few tones that die out and a short burst of noise.

const RUNG = {
  bone: { tones: [[640, 0.022, 0.6], [1220, 0.018, 1], [2480, 0.011, 0.8], [4300, 0.006, 0.4]], snap: 0.003, bright: 0.9, seconds: 0.16, wood: 0.5 },
  stone: { tones: [[290, 0.045, 0.9], [610, 0.03, 1], [1370, 0.014, 0.5], [2900, 0.006, 0.25]], snap: 0.007, bright: 0.4, seconds: 0.26, wood: 0.7 },
  metal: { tones: [[410, 0.05, 0.7], [1130, 0.13, 0.5], [2390, 0.17, 0.5], [3810, 0.11, 0.35], [5570, 0.07, 0.2]], snap: 0.003, bright: 0.8, seconds: 0.65, wood: 0.6 },
  glass: { tones: [[1690, 0.03, 0.5], [2930, 0.075, 0.8], [4570, 0.055, 0.6], [6790, 0.035, 0.35]], snap: 0.002, bright: 1, seconds: 0.35, wood: 0.25 },
  ember: { tones: [[330, 0.035, 1], [720, 0.02, 0.8], [1500, 0.01, 0.35]], snap: 0.012, bright: 0.5, seconds: 0.55, wood: 0.5, crackle: 22 },
  flesh: { tones: [], snap: 0.02, bright: 0.1, seconds: 0.34, wood: 0, wet: true },
};

const MADE_OF = {
  bone: 'bone', bones: 'bone', plain: 'bone', iron: 'metal', brass: 'metal', deadly: 'metal', marble: 'stone', lapis: 'stone',
  obsidian: 'glass', ember: 'ember', flesh: 'flesh', blood: 'flesh', plague: 'flesh',
};
export const material = (skin) => MADE_OF[skin] ?? 'bone';

// One knock as samples between -1 and 1. `chance` gives numbers from 0 to 1.
export function knock(kind, rate, chance = Math.random) {
  const { tones, snap, bright, seconds, wood, crackle, wet } = RUNG[kind];
  const data = new Float32Array(Math.ceil(rate * seconds));
  const ring = (hertz, fade, loud) => {
    const pitch = hertz * (0.96 + 0.08 * chance()), turn = 2 * Math.PI * chance();
    for (let i = 0; i < data.length; i++) data[i] += loud * Math.sin((2 * Math.PI * pitch * i) / rate + turn) * Math.exp(-i / rate / fade);
  };
  for (const tone of tones) ring(...tone);
  if (wood) for (const [hertz, fade] of [[190, 0.03], [370, 0.022]]) ring(hertz, fade, wood); // the planks answer

  let dull = 0;
  for (let i = 0; i < data.length; i++) {
    dull += (chance() * 2 - 1 - dull) * bright;
    data[i] += 1.4 * dull * Math.exp(-i / rate / snap);
  }
  for (let n = crackle ?? 0; n > 0; n--) { // splinters, fewer and fewer
    const start = Math.floor(data.length * 0.85 * chance() ** 2), loud = 0.12 + 0.4 * chance() ** 3;
    for (let i = 0; i < rate * 0.003 && start + i < data.length; i++) data[start + i] += loud * (chance() * 2 - 1) * Math.exp(-i / rate / 0.0007);
  }
  if (wet) {
    // A slap, a heavy thud and a squelch: noise through a throat that opens and closes.
    let turn = 0, low = 0, band = 0;
    const grip = 24 + 10 * chance(), start = 420 + 160 * chance();
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      turn += (2 * Math.PI * (70 + 150 * Math.exp(-t / 0.018))) / rate;
      const f = 2 * Math.sin((Math.PI * (start + 650 * Math.exp(-(((t - 0.09) / 0.05) ** 2)))) / rate);
      low += f * band;
      band += f * (chance() * 2 - 1 - low - 0.35 * band);
      const squelch = Math.exp(-t / 0.075) * (0.45 + 0.55 * Math.sin(2 * Math.PI * grip * t) ** 2);
      data[i] += 0.8 * Math.sin(turn) * Math.exp(-t / 0.06) + 3 * band * squelch;
    }
  }

  const peak = data.reduce((most, x) => Math.max(most, Math.abs(x)), 0), tail = rate * 0.02;
  for (let i = 0; i < data.length; i++) data[i] *= Math.min(1, (data.length - i) / tail) / peak;
  return data;
}

const rnd = (low, high) => low + Math.random() * (high - low);
const KINDS = 4; // different knocks of each material, further varied by speed
const MOST = 5; // knocks at once: more is only a din
const SPREAD = 0.028; // seconds between one die and the next: see throw.js
const BOUNCE = 0.29; // and until they fall back

export function createClatter(ctx, end) {
  const made = {};
  const some = (kind) => (made[kind] ??= Array.from({ length: KINDS }, () => {
    const data = knock(kind, ctx.sampleRate), buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    return buffer;
  }));
  const hit = (kind, at, loud, speed = rnd(0.88, 1.14)) => {
    const source = ctx.createBufferSource(), level = ctx.createGain(), side = ctx.createStereoPanner();
    source.buffer = some(kind)[Math.floor(rnd(0, KINDS))];
    source.playbackRate.value = speed;
    level.gain.value = loud;
    side.pan.value = rnd(-0.5, 0.5);
    source.connect(level).connect(side).connect(end);
    source.onended = () => side.disconnect();
    source.start(at);
  };

  return {
    ready: (skin) => some(material(skin)),
    // `count` dice touch the planks now, one after the other, and bounce once. Meat stays where it falls.
    land(skin, count) {
      const kind = material(skin), now = ctx.currentTime, heard = Math.min(count, MOST), gap = (SPREAD * (count - 1)) / Math.max(1, heard - 1);
      for (let i = 0; i < heard; i++) {
        hit(kind, now + i * gap + rnd(0, 0.012), rnd(0.55, 0.8) / Math.sqrt(heard) * 1.3);
        if (kind !== 'flesh' && i < 3) hit(kind, now + BOUNCE + i * gap + rnd(0, 0.03), rnd(0.16, 0.28), rnd(1, 1.25));
      }
    },
    // Dice knocking together in the hand, until the function it returns is called.
    shake(skin) {
      const kind = material(skin), wet = kind === 'flesh';
      const timer = setInterval(() => {
        if (ctx.state === 'running' && Math.random() < 0.8) hit(kind, ctx.currentTime + rnd(0, 0.04), rnd(0.06, 0.16), wet ? rnd(0.8, 1.1) : rnd(1.15, 1.5));
      }, wet ? 150 : 75);
      return () => clearInterval(timer);
    },
  };
}
