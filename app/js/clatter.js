// The knock of one die on the rotten planks of a trench, by what it is made of. Nothing is recorded: each is a handful
// of uneven tones that die out, dirt thrown up, and a body so low that a phone only hints at it.

const MATTER = {
  bone: { low: 210, high: 3600, parts: 16, fade: 0.05, tilt: 1, dirt: 0.5, dust: 0.05, thump: 0.7, seconds: 0.42 },
  stone: { low: 95, high: 1900, parts: 18, fade: 0.07, tilt: 1.25, dirt: 0.9, dust: 0.12, thump: 1, seconds: 0.63 },
  metal: { low: 130, high: 4200, parts: 26, fade: 0.42, tilt: 0.75, dirt: 0.35, dust: 0.03, thump: 0.9, seconds: 1.7 },
  slab: { low: 88, high: 1500, parts: 20, fade: 0.09, tilt: 1.15, dirt: 0.65, dust: 0.14, thump: 1.2, seconds: 0.8, shards: 7 }, // volcanic glass, by the block
  ember: { low: 110, high: 1700, parts: 14, fade: 0.05, tilt: 1.2, dirt: 1, dust: 0.2, thump: 0.9, seconds: 1.15, crackle: 46 },
  flesh: { low: 70, high: 500, parts: 6, fade: 0.05, tilt: 1.4, dirt: 0.2, dust: 0.04, thump: 1.3, seconds: 0.63, wet: true },
};
const DEEP = 0.42; // every tone is lowered to this
const DULL = 0.3; // how little of the treble of the dirt is left
const DRIVE = 5.5; // pushed until it breaks: what makes the low part heard on a phone

const MADE_OF = {
  bone: 'bone', bones: 'bone', plain: 'bone', iron: 'metal', brass: 'metal', deadly: 'metal', marble: 'stone', lapis: 'stone',
  sultan: 'stone', serpent: 'stone', spikes: 'metal', trench: 'bone', relic: 'bone', thorns: 'bone', fangs: 'bone',
  obsidian: 'slab', ember: 'ember', flesh: 'flesh', blood: 'flesh', plague: 'flesh',
};
export const material = (skin) => MADE_OF[skin] ?? 'bone';

// One knock as samples between -1 and 1. `chance` gives numbers from 0 to 1.
export function knock(kind, rate, chance = Math.random) {
  const m = MATTER[kind], data = new Float32Array(Math.ceil(rate * m.seconds));
  const between = (a, b) => a + (b - a) * chance();
  const ring = (hertz, fade, loud, from) => {
    const turn = (2 * Math.PI * hertz) / rate, less = Math.exp(-1 / rate / fade);
    let phase = between(0, 2 * Math.PI);
    for (let i = from; i < data.length && loud > 1e-4; i++, loud *= less) data[i] += loud * Math.sin((phase += turn));
  };
  const grit = (from, fade, loud, dull) => {
    const less = Math.exp(-1 / rate / fade);
    let a = 0, b = 0;
    for (let i = from; i < data.length && loud > 1e-4; i++, loud *= less) {
      a += (between(-1, 1) - a) * dull;
      b += (a - b) * dull;
      data[i] += 2.4 * loud * b;
    }
  };

  // The tones belong to the die: the same at every contact, struck unevenly.
  const lowest = m.low * DEEP;
  const tones = Array.from({ length: m.parts }, (_, i) => {
    const hertz = lowest * (m.high / m.low) ** Math.max(0, (i + between(-0.4, 0.4)) / m.parts);
    return [hertz, 1.05 * m.fade * (lowest / hertz) ** 0.45 * between(0.6, 1.3), (lowest / hertz) ** (0.6 * m.tilt) * between(0.4, 1)];
  });
  // An edge, a corner, a face: meat lands all at once.
  const contacts = [[0, 1], [between(0.012, 0.03), between(0.5, 0.8)], [between(0.045, 0.075), between(0.25, 0.5)], [between(0.09, 0.13), between(0.1, 0.25)]];
  for (const [at, force] of m.wet ? contacts.slice(0, 1) : contacts) {
    const from = Math.floor(at * rate);
    for (const [hertz, fade, loud] of tones) ring(hertz, fade, 0.35 * loud * force * between(0.5, 1), from);
    grit(from, 0.006, 1.1 * force, DULL);
    grit(from, 1.05 * m.dust + 0.02, 1.26 * m.dirt * force, 0.45 * DULL);
  }
  for (let i = 0, phase = 0; i < data.length; i++) {
    const t = i / rate;
    phase += (2 * Math.PI * (48 + 105 * Math.exp(-t / 0.022))) / rate;
    data[i] += 0.97 * m.thump * Math.sin(phase) * Math.exp(-t / 0.135) * Math.min(1, t * 900);
  }
  for (let n = m.crackle ?? 0; n > 0; n--) grit(Math.floor(data.length * 0.9 * chance() ** 1.7), between(0.0006, 0.004), 0.25 + 1.3 * chance() ** 4, 0.4);
  for (let n = m.shards ?? 0; n > 0; n--) ring(DEEP * between(620, 1500), between(0.03, 0.08), between(0.05, 0.16), Math.floor(rate * between(0.03, 0.3)));
  if (m.wet) { // gristle, then something that lets go
    const start = between(300, 420), grip = between(17, 26);
    let low = 0, band = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate, f = 2 * Math.sin((Math.PI * (start + 700 * Math.exp(-(((t - 0.11) / 0.06) ** 2)) - 160 * Math.min(1, t * 4))) / rate);
      low += f * band;
      band += f * (between(-1, 1) - low - 0.22 * band);
      data[i] += 2.6 * band * Math.exp(-t / 0.11) * (0.25 + 0.75 * Math.max(0, Math.sin(2 * Math.PI * grip * t + 1)) ** 2);
    }
    for (let n = 7; n > 0; n--) grit(Math.floor(rate * between(0, 0.09)), between(0.001, 0.003), between(0.5, 1.4), 0.6);
  }

  const most = () => data.reduce((top, x) => Math.max(top, Math.abs(x)), 0);
  const loudest = most(), tail = rate * 0.05;
  for (let i = 0; i < data.length; i++) data[i] = Math.tanh((DRIVE * data[i]) / loudest);
  const peak = most();
  for (let i = 0; i < data.length; i++) data[i] *= Math.min(1, (data.length - i) / tail) / peak;
  return data;
}

const rnd = (low, high) => low + Math.random() * (high - low);
const KINDS = 3; // different knocks of each material, further varied by speed
const MOST = 5; // knocks at once: more is only a din
const SPREAD = 0.028; // seconds between one die and the next: see throw.js
const IN_HAND = 700; // Hz: above this a hand lets little through
const BOUNCE = 0.29; // and until they fall back

const fill = (rate, seconds, each) => {
  const data = new Float32Array(Math.ceil(rate * seconds));
  for (let i = 0, dull = 0; i < data.length; i++) {
    const t = i / rate;
    dull += (rnd(-1, 1) - dull) * each.dull(t);
    data[i] = each.sound(dull, t);
  }
  return data;
};
// The trench around: a short, dark echo. And a gun far away, that goes off as they land.
const AROUND = {
  echo: (rate) => fill(rate, 2.2, { dull: (t) => 0.5 * Math.exp(-1.6 * t) + 0.06, sound: (dull, t) => (t < 0.02 ? 0 : dull * Math.exp(-t / 0.42)) }),
  gun: (rate) => fill(rate, 2, { dull: () => 0.03, sound: (dull, t) => Math.tanh(9 * dull * Math.min(1, t * 30) * Math.exp(-t / 0.45)) * Math.min(1, (2 - t) * 8) }),
};
// The samples of a knock, by its material, or of what is around it.
export const shape = (what, rate) => (AROUND[what] ? AROUND[what](rate) : knock(what, rate));

export function createClatter(ctx, end) {
  const rate = ctx.sampleRate, made = {};
  let sampled = ''; // the material to be heard as soon as it is ready
  const echo = ctx.createConvolver(), far = ctx.createGain();
  far.gain.value = 0.42;
  far.connect(echo).connect(end);

  // Dice in a closed hand: nothing sharp comes out, whatever they are made of.
  const hand = ctx.createBiquadFilter();
  hand.type = 'lowpass';
  hand.frequency.value = IN_HAND;
  hand.Q.value = 0.5;
  hand.connect(end);

  const keep = (what, data) => {
    made[what].push(data);
    if (what === 'echo' && made.echo.length < 2) return; // one for each ear
    const sides = what === 'echo' ? made.echo : [data], buffer = ctx.createBuffer(sides.length, data.length, rate);
    sides.forEach((side, i) => buffer.copyToChannel(side, i));
    made[what][made[what].length - 1] = buffer;
    if (what === 'echo') echo.buffer = buffer;
    if (what === sampled) { sampled = ''; land(what, 2); }
  };
  // Worked out by knocks.js; where that cannot run, here, one at a time.
  let worker = null, asked = [];
  const here = (what) => setTimeout(() => keep(what, shape(what, rate)), 0);
  try {
    worker = new Worker(new URL('./knocks.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: { what, data } }) => { asked.splice(asked.indexOf(what), 1); keep(what, data); };
    worker.onerror = () => { worker = null; asked.forEach(here); asked = []; };
  } catch { /* an old phone */ }
  const ask = (what, times) => {
    if (made[what]) return;
    made[what] = [];
    for (let i = 0; i < times; i++) {
      if (!worker) here(what);
      else { asked.push(what); worker.postMessage({ what, rate }); }
    }
  };
  queueMicrotask(() => { ask('echo', 2); ask('gun', 1); }); // after the dice, which may be thrown at once
  // One of the knocks made so far, or nothing if none is ready: better silent than late.
  const some = (kind) => {
    ask(kind, KINDS);
    return made[kind][Math.floor(rnd(0, made[kind].length))];
  };

  const play = (sound, at, loud, speed = 1, pan = 0, distant = 0, through = end) => {
    if (!sound) return;
    const source = ctx.createBufferSource(), level = ctx.createGain(), side = ctx.createStereoPanner(), away = ctx.createGain();
    source.buffer = sound;
    source.playbackRate.value = speed;
    level.gain.value = loud;
    side.pan.value = pan;
    away.gain.value = distant;
    source.connect(level).connect(side).connect(through);
    side.connect(away).connect(far);
    source.onended = () => { side.disconnect(); away.disconnect(); };
    source.start(at);
  };
  const hit = (kind, at, loud, speed, distant, through) => play(some(kind), at, loud, speed, rnd(-0.4, 0.4), distant ?? 1, through);

  // `count` dice touch the planks now, one after the other, and bounce once. Meat stays where it falls.
  function land(kind, count) {
    const heard = Math.min(count, MOST), gap = (SPREAD * (count - 1)) / Math.max(1, heard - 1), now = ctx.currentTime;
    for (let i = 0; i < heard; i++) {
      hit(kind, now + i * gap + rnd(0, 0.012), rnd(0.75, 1) / Math.sqrt(heard), rnd(0.88, 1.1));
      if (kind !== 'flesh' && i < 3) hit(kind, now + BOUNCE + i * gap + rnd(0, 0.03), rnd(0.2, 0.32), rnd(0.92, 1.08));
    }
    play(made.gun?.[0], now + 0.02, 0.3);
  }

  return {
    ready(skin) { ask(material(skin), KINDS); },
    land(skin, count) { land(material(skin), count); },
    // To hear them once when the sounds are switched on.
    sample(skin) {
      const kind = material(skin);
      ask(kind, KINDS);
      if (made[kind].length) land(kind, 2);
      else sampled = kind;
    },
    // Dice knocking together in the hand, until the function it returns is called.
    shake(skin) {
      const kind = material(skin);
      some(kind);
      const timer = setInterval(() => {
        if (ctx.state === 'running') hit(kind, ctx.currentTime + rnd(0, 0.04), rnd(0.12, 0.28), rnd(0.62, 0.86), 0, hand);
      }, kind === 'flesh' ? 150 : 110);
      return () => clearInterval(timer);
    },
  };
}
