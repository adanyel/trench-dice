// The knock of one die on the rotten planks of a trench. Every kind of dice has its own, told apart by ear: how it falls, how heavy
// it is and what it is made of. Nothing is recorded, and nothing sings: a clean note sounds like a toy, so metal is noise
// squeezed through a few narrow bands, and the rest is dirt, cracks, breath and slime.

// falls: [seconds, force] of every contact. thump: [loudness, Hz, seconds] of the weight. dirt: [loudness, seconds, brightness] of what each contact throws up.
// body: [Hz, seconds, loudness] of short dull tones, for hollow things. clang: the same for metal, with how rough it is.
// snaps: [seconds, loudness, brightness]. crackle, crumbs, links: [how many, from, to, loudness], in seconds; the first with its brightness. roar: noise that lasts, see below.
// hold: seconds before it gives way, and how fast it does. quiet: how much is left of those that last, or they would drown the others. bounces: [seconds, loudness, speed] of the whole die.
const BACK = [[0.24, 0.24, 1]];
const VOICES = {
  // Three dry taps, light.
  bone: { falls: [[0, 1], [0.1, 0.6], [0.17, 0.4]], dirt: [0.5, 0.008, 0.34], body: [[205, 0.022, 0.9], [345, 0.014, 0.6]], hold: [0.18, 0.03] },
  // An ammunition box: hollow wood, two slow knocks.
  plain: { falls: [[0, 1], [0.17, 0.7]], thump: [0.5, 78, 0.05], dirt: [0.2, 0.01, 0.12], body: [[134, 0.05, 1.4], [211, 0.036, 1.2], [347, 0.02, 0.8]], bounces: [] },
  // A heap of dry bones that goes on rattling.
  bones: { quiet: 0.85, falls: [[0, 1.3], [0.05, 0.7]], dirt: [0.7, 0.01, 0.3], links: { many: 22, from: 0.02, to: 0.5, low: 340, high: 820, fade: 0.006, loud: 0.13 }, hold: [0.42, 0.06], bounces: [] },
  // Dead branches: three snaps, far apart.
  thorns: { falls: [[0, 0.9], [0.15, 1], [0.39, 0.8]], dirt: [0.7, 0.014, 0.16], body: [[290, 0.012, 0.8], [470, 0.008, 0.5]], snaps: [[0, 0.9, 0.4], [0.17, 0.6, 0.3]], crackle: [10, 0.01, 0.42, 0.35], hold: [0.42, 0.04], bounces: [] },
  // A reliquary: a lead lid that hums under the hand.
  relic: { quiet: 0.75, falls: [[0, 1]], thump: [0.35, 75, 0.05], dirt: [0.2, 0.01, 0.12], clang: [[236, 0.24, 1.2, 0.1], [391, 0.26, 1.2, 0.09], [587, 0.16, 0.8, 0.09]], hold: [0.36, 0.09], bounces: [] },
  // Mud: a boot that sinks.
  trench: { falls: [[0, 1]], thump: [1.8, 34, 0.2], dirt: [2.4, 0.13, 0.06], crumbs: [10, 0.12, 0.5, 0.5], drive: 4, hold: [0.3, 0.1], bounces: [] },
  // The teeth of a trap: it is set off, then it shuts.
  fangs: { falls: [[0, 0.45], [0.13, 1.3]], thump: [0.35, 70, 0.05], dirt: [0.6, 0.012, 0.4], clang: [[410, 0.05, 1.1, 0.09], [735, 0.035, 0.9, 0.1]], hold: [0.24, 0.035], bounces: [] },
  // A spent shell case: hollow, it rolls to and fro ever faster.
  brass: { falls: [[0, 1], [0.15, 0.72], [0.265, 0.55], [0.35, 0.42], [0.415, 0.32], [0.465, 0.25], [0.505, 0.18]], dirt: [0.25, 0.008, 0.3], clang: [[265, 0.035, 1.2, 0.12], [447, 0.03, 1, 0.12], [690, 0.02, 0.5, 0.14]], hold: [0.5, 0.05], bounces: [] },
  // The bolt of a rifle: back, forward, locked.
  iron: { falls: [[0, 0.8], [0.055, 0.5], [0.215, 1], [0.262, 1.1]], dirt: [0.75, 0.007, 0.55], clang: [[560, 0.014, 1, 0.2], [930, 0.011, 0.9, 0.22]], hold: [0.3, 0.025], bounces: [] },
  // Barbed wire and chain, dragged.
  spikes: { quiet: 0.6, falls: [[0, 1.2]], thump: [0.6, 62, 0.06], dirt: [1, 0.03, 0.3], links: { many: 34, from: 0.03, to: 0.52, low: 420, high: 1100, fade: 0.022, loud: 0.13, metal: true }, roar: [2.2, 0.3, 0.06, 0.4, 31, 0.9], hold: [0.46, 0.06], bounces: [] },
  // The door of a bunker.
  deadly: { falls: [[0, 1]], thump: [1.5, 41, 0.16], dirt: [0.5, 0.03, 0.2], clang: [[73, 0.4, 1.8, 0.09], [121, 0.36, 1.5, 0.08], [207, 0.28, 1.2, 0.08], [349, 0.18, 0.8, 0.08]], drive: 5, hold: [0.42, 0.09], bounces: [] },
  // A river stone, set down hard: one blow and nothing more.
  lapis: { falls: [[0, 1]], thump: [0.9, 105, 0.022], dirt: [0.35, 0.005, 0.18], body: [[186, 0.022, 1.3], [308, 0.012, 0.6]], drive: 4, hold: [0.05, 0.022], bounces: [] },
  // A piece of wall that comes down: a blow, then plaster and broken tile.
  sultan: { falls: [[0, 1], [0.06, 0.5]], thump: [0.9, 55, 0.07], dirt: [0.5, 0.02, 0.2], snaps: [[0.2, 0.7, 0.45], [0.31, 0.5, 0.45]], crumbs: [60, 0.14, 0.52, 0.8], hold: [0.48, 0.06], bounces: [] },
  // Scales, and a long breath.
  serpent: { quiet: 0.65, falls: [[0, 1], [0.05, 0.5]], thump: [0.35, 70, 0.05], dirt: [0.4, 0.01, 0.2], roar: [6, 0.18, 0.24, 0.3, 0, 0], hold: [0.4, 0.09], bounces: [] },
  // A tombstone dragged into place.
  marble: { quiet: 0.75, falls: [[0, 0.8]], thump: [0.8, 58, 0.06], dirt: [0.6, 0.02, 0.15], roar: [9, 0.075, 0.05, 1, 13, 1], hold: [0.46, 0.05], bounces: [] },
  // Volcanic glass: it cracks right through, sharp and dry.
  obsidian: { falls: [[0, 0.5]], dirt: [0.6, 0.006, 0.6], snaps: [[0, 1.6, 0.7], [0.02, 1.2, 0.7], [0.034, 1, 0.65], [0.058, 1.5, 0.7]], crackle: [30, 0, 0.15, 0.8, 0.13], hold: [0.1, 0.02], bounces: [] },
  // Embers: hardly any weight, a crackle that dies out.
  ember: { falls: [[0, 0.45]], dirt: [1, 0.03, 0.12], crackle: [70, 0.01, 0.56, 1, 0.13], hold: [0.5, 0.06], bounces: [] },
  // Meat: one wet slap.
  flesh: { falls: [[0, 0.8]], thump: [0.8, 85, 0.035], dirt: [0.5, 0.02, 0.14], wet: [3, 330, 0.1], hold: [0.2, 0.05], bounces: [] },
  // Something in it is alive: a heart, and a throat.
  blood: { falls: [[0, 0.9], [0.21, 0.7]], thump: [1.7, 44, 0.08, true], dirt: [0.2, 0.01, 0.07], growl: [1.1, 58, 23], hold: [0.46, 0.07], bounces: [] },
  // Thick blood: it falls and goes on dripping.
  gore: { falls: [[0, 0.8]], thump: [1.1, 52, 0.07], dirt: [0.3, 0.02, 0.08], wet: [1.6, 260, 0.08], drips: [[0.23, 1.1], [0.34, 0.8], [0.49, 0.95]], hold: [0.5, 0.05], bounces: [] },
  // A strap of leather, and a snarl.
  hide: { falls: [[0, 1]], thump: [0.4, 120, 0.02], dirt: [1.3, 0.022, 0.42], growl: [1, 104, 41, 0.12], hold: [0.34, 0.06], bounces: [] },
  // A slab let down on its base: one end, then the other.
  altar: { falls: [[0, 0.6], [0.29, 1.1]], thump: [2.2, 38, 0.13, true], dirt: [0.8, 0.035, 0.09], roar: [3, 0.05, 0.02, 0.14, 19, 0.8], drive: 4.5, hold: [0.42, 0.08], bounces: [] },
  // Slag that splits: a creak that grows and gives way.
  brimstone: { falls: [[0, 1.9]], thump: [1.1, 50, 0.08], dirt: [0.6, 0.02, 0.12], creak: [0.5, 0.08, 0.4, 24, 95], snaps: [[0.41, 1.3, 0.24], [0.43, 0.8, 0.24]], hold: [0.46, 0.04], bounces: [] },
  // Pus: bubbles.
  plague: { falls: [[0, 1.2]], thump: [0.6, 66, 0.06], dirt: [0.2, 0.01, 0.08], bubbles: [12, 90, 210, 0.055], hold: [0.46, 0.08], bounces: [] },
  // Acid: it fizzes and eats.
  poison: { quiet: 0.6, falls: [[0, 0.8]], thump: [0.6, 90, 0.04], dirt: [0.4, 0.02, 0.15], roar: [3.6, 0.3, 0.04, 0.24, 57, 0.8], bubbles: [22, 280, 520, 0.018], hold: [0.42, 0.08], bounces: [] },
  // Burning coal: the flame catches with a gust.
  fire: { falls: [[0, 0.6]], thump: [0.7, 60, 0.05], dirt: [0.6, 0.03, 0.12], roar: [9, 0.045, 0.2, 0.24, 9, 0.6], crackle: [12, 0.1, 0.5, 1, 0.2], hold: [0.42, 0.09], bounces: [] },
};
const DRIVE = 3.4; // pushed until it breaks: what makes the low part heard on a phone

const voiceOf = (skin) => (VOICES[skin] ? skin : 'bone');
export const VOICED = Object.keys(VOICES);

// One knock as samples between -1 and 1. `chance` gives numbers from 0 to 1.
// A fall is over in less than a second: heard at every roll, a longer one tires.
const LONGEST = 0.62;

export function knock(skin, rate, chance = Math.random) {
  const m = VOICES[voiceOf(skin)], [hold, giving] = m.hold ?? [0.22, 0.1];
  const data = new Float32Array(Math.ceil(rate * Math.min(LONGEST, hold + 5 * giving)));
  const between = (a, b) => a + (b - a) * chance();
  const at = (seconds) => Math.floor(seconds * rate);
  const ring = (hertz, fade, loud, from) => {
    const turn = (2 * Math.PI * hertz) / rate, less = Math.exp(-1 / rate / fade);
    let phase = between(0, 2 * Math.PI);
    for (let i = from; i < data.length && loud > 1e-4; i++, loud *= less) data[i] += loud * Math.sin((phase += turn));
  };
  // Noise that dies out; `bright` is how much of its treble is left.
  const grit = (from, fade, loud, bright) => {
    const less = Math.exp(-1 / rate / fade), dull = Math.min(1, (bright * 44100) / rate), level = 2.4 * loud * Math.sqrt(0.14 / bright);
    let a = 0, b = 0, left = level;
    for (let i = from; i < data.length && left > 1e-4; i++, left *= less) {
      a += (between(-1, 1) - a) * dull;
      b += (a - b) * dull;
      data[i] += left * b;
    }
  };
  // Noise in a narrow band: `rough` is how wide it is against its pitch. It has the colour of metal and no note.
  const clang = (hertz, fade, loud, rough, from) => {
    const r = Math.exp((-Math.PI * hertz * rough) / rate), near = 2 * r * Math.cos((2 * Math.PI * hertz) / rate), less = Math.exp(-1 / rate / fade);
    let one = 0, two = 0, push = 2.6 * loud * Math.sqrt(1 - r * r);
    for (let i = from; i < data.length && push > 1e-5; i++, push *= less) {
      const now = near * one - r * r * two + push * between(-1, 1);
      two = one;
      one = now;
      data[i] += now * 0.8 * Math.sin((2 * Math.PI * hertz) / rate) ** 0.5 / 0.25;
    }
  };

  const [weight = 0, deep = 48, heavy = 0.1, everyTime] = m.thump ?? [];
  const [dirt, dust, bright] = m.dirt;
  // An edge, a corner, a face, never quite in the same time.
  m.falls.forEach(([when, force], n) => {
    const from = at(when * between(0.93, 1.07));
    for (const [hertz, fade, loud] of m.body ?? []) ring(hertz * between(0.97, 1.03), fade, 0.7 * loud * force * between(0.85, 1), from);
    for (const [hertz, fade, loud, rough] of m.clang ?? []) clang(hertz * between(0.97, 1.03), fade, loud * force * between(0.8, 1), rough, from);
    grit(from, 0.004, 0.8 * force, bright);
    grit(from, dust, 1.3 * dirt * force, bright);
    if (n && !everyTime) return;
    for (let i = from, phase = 0; i < data.length; i++) {
      const t = (i - from) / rate;
      phase += (2 * Math.PI * deep * (1 + 1.6 * Math.exp(-t / 0.018))) / rate;
      data[i] += weight * force * Math.sin(phase) * Math.exp(-t / heavy) * Math.min(1, t * 900);
    }
  });
  for (const [when, loud, sharp] of m.snaps ?? []) grit(at(when * between(0.92, 1.08)), between(0.003, 0.006), 1.6 * loud, sharp);
  if (m.crackle) for (let [n, from, to, loud, sharp = 0.4] = m.crackle; n > 0; n--) grit(at(from + (to - from) * chance() ** 1.4), between(0.0008, 0.003), loud * (0.25 + 1.5 * chance() ** 4), sharp);
  if (m.crumbs) for (let [n, from, to, loud] = m.crumbs; n > 0; n--) grit(at(from + (to - from) * chance() ** 1.3), between(0.003, 0.012), loud * between(0.15, 0.7), between(0.08, 0.24));
  if (m.links) { // small hard things, thick at first, then thinner and weaker
    const { many, from, to, low, high, fade, loud, metal } = m.links;
    for (let n = 0; n < many; n++) {
      const late = chance() ** 1.3, force = loud * between(0.4, 1) * (1 - 0.7 * late);
      clang(between(low, high), fade * between(0.7, 1.3), 1.6 * force, metal ? 0.09 : 0.35, at(from + (to - from) * late));
    }
  }
  // One bubble or drop: its pitch climbs as it bursts, or falls as it lands.
  const blob = (from, pitch, long, loud, climb) => {
    for (let i = from, phase = 0; i < data.length && i < from + long * rate; i++) {
      const t = (i - from) / rate / long;
      phase += (2 * Math.PI * pitch * (1 + climb * t * t)) / rate;
      data[i] += loud * Math.sin(phase) * Math.sin(Math.PI * t);
    }
  };
  if (m.bubbles) for (let [n, low, high, long] = m.bubbles; n > 0; n--) blob(at(between(0.04, hold)), between(low, high), long * between(0.7, 1.4), between(0.4, 1), 1.1);
  for (const [when, loud] of m.drips ?? []) {
    const from = at(when * between(0.93, 1.07));
    blob(from, between(150, 190), 0.045, loud, -0.6);
    grit(from, 0.008, 0.9 * loud, 0.12);
  }
  // Noise that lasts, a breath or stone on stone: loudness, brightness, seconds to swell and to fade, how many times a second it catches and how much.
  if (m.roar) {
    const [loud, clear, swell, fade, times, depth] = m.roar, pace = times * between(0.88, 1.12), dull = Math.min(1, (clear * 44100) / rate);
    let a = 0, b = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      a += (between(-1, 1) - a) * dull;
      b += (a - b) * dull;
      data[i] += loud * b * Math.min(1, t / swell) ** 2 * Math.exp(-Math.max(0, t - swell) / fade) * (1 - depth + depth * Math.abs(Math.sin(Math.PI * pace * t)) ** 3);
    }
  }
  // Something that gives way a little at a time, ever faster: loudness, from, to, times a second at first and at last.
  if (m.creak) {
    const [loud, from, to, slow, fast] = m.creak;
    for (let t = from; t < to; t += between(0.8, 1.2) / (slow + (fast - slow) * ((t - from) / (to - from)) ** 2)) {
      clang(between(230, 300), 0.007, loud * (0.3 + 0.7 * ((t - from) / (to - from))), 0.3, at(t));
    }
  }
  // A throat: loudness, pitch, how many times a second it rattles, and when it starts.
  if (m.growl) {
    const [loud, pitch, times, late = 0] = m.growl, throat = pitch * between(0.94, 1.06);
    for (let i = at(late), phase = 0; i < data.length; i++) {
      const t = i / rate - late;
      phase += (throat * (1 + 0.12 * Math.sin(2 * Math.PI * 5 * t) - 0.25 * t)) / rate;
      data[i] += 0.55 * loud * Math.tanh(1.5 * (2 * (phase % 1) - 1)) * (0.5 + 0.5 * Math.sin(2 * Math.PI * times * t)) * Math.min(1, t / 0.06) * Math.exp(-t / 0.38) * between(0.55, 1);
    }
  }
  if (m.wet) { // gristle, then something that lets go: loudness, pitch, seconds
    const [loud, pitch, fade] = m.wet, start = pitch * between(0.85, 1.15), grip = between(17, 26);
    let low = 0, band = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate, f = 2 * Math.sin((Math.PI * (start + 450 * Math.exp(-(((t - 0.07) / 0.04) ** 2)))) / rate);
      low += f * band;
      band += f * (between(-1, 1) - low - 0.3 * band);
      data[i] += loud * band * Math.exp(-t / fade) * (0.25 + 0.75 * Math.max(0, Math.sin(2 * Math.PI * grip * t + 1)) ** 2);
    }
    for (let n = 7; n > 0; n--) grit(at(between(0, 0.07)), between(0.001, 0.003), between(0.5, 1.2), 0.35);
  }

  for (let i = at(hold); i < data.length; i++) data[i] *= Math.exp(-(i / rate - hold) / giving);

  const most = () => data.reduce((top, x) => Math.max(top, Math.abs(x)), 0);
  const loudest = most(), tail = rate * 0.03;
  for (let i = 0; i < data.length; i++) data[i] = Math.tanh(((m.drive ?? DRIVE) * data[i]) / loudest);
  const peak = most();
  for (let i = 0; i < data.length; i++) data[i] *= Math.min(1, (data.length - i) / tail) / peak;
  return data;
}

const rnd = (low, high) => low + Math.random() * (high - low);
const KINDS = 5; // different knocks of each kind of dice, further varied by speed
const MOST = 5; // knocks at once: more is only a din
const SPREAD = 0.028; // seconds between one die and the next: see throw.js
const IN_HAND = 700; // Hz: above this a hand lets little through

const fill = (rate, seconds, each) => {
  const data = new Float32Array(Math.ceil(rate * seconds));
  for (let i = 0, dull = 0; i < data.length; i++) {
    const t = i / rate;
    dull += (rnd(-1, 1) - dull) * each.dull(t);
    data[i] = each.sound(dull, t);
  }
  return data;
};
// The trench around: a short, dark echo.
const AROUND = {
  echo: (rate) => fill(rate, 0.7, { dull: (t) => 0.5 * Math.exp(-1.6 * t) + 0.06, sound: (dull, t) => (t < 0.02 ? 0 : dull * Math.exp(-t / 0.13)) }),
};
// The samples of a knock, by the dice, or of what is around it.
export const shape = (what, rate) => (AROUND[what] ? AROUND[what](rate) : knock(what, rate));

export function createClatter(ctx, end) {
  const rate = ctx.sampleRate, made = {};
  let sampled = ''; // the dice to be heard as soon as it is ready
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
  queueMicrotask(() => { ask('echo', 2); }); // after the dice, which may be thrown at once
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
  const hit = (kind, at, loud, speed, distant, through) => play(some(kind), at, loud * (VOICES[kind].quiet ?? 1), speed, rnd(-0.4, 0.4), distant ?? 1, through);

  // `count` dice touch the planks now, one after the other, and some of them fall back, never the same ones. Meat stays where it falls.
  function land(kind, count) {
    const heard = Math.min(count, MOST), gap = (SPREAD * (count - 1)) / Math.max(1, heard - 1), now = ctx.currentTime;
    for (let i = 0; i < heard; i++) {
      hit(kind, now + i * gap + rnd(0, 0.012), rnd(0.75, 1) / Math.sqrt(heard), rnd(0.93, 1.07));
      if (i < 3 && Math.random() < 0.6) for (const [after, loud, speed] of VOICES[kind].bounces ?? BACK) hit(kind, now + after + i * gap * 1.3 + rnd(0, 0.03), loud * rnd(0.8, 1.15) * (heard > 1 ? 0.8 : 1), speed * rnd(0.95, 1.05));
    }
  }

  return {
    ready(skin) { ask(voiceOf(skin), KINDS); },
    land(skin, count) { land(voiceOf(skin), count); },
    // To hear them once, when the sounds are switched on or these dice are picked.
    sample(skin) {
      const kind = voiceOf(skin);
      ask(kind, KINDS);
      sampled = ''; // only the last one picked
      if (made[kind].length) land(kind, 2);
      else sampled = kind;
    },
    // Dice knocking together in the hand, until the function it returns is called.
    shake(skin) {
      const kind = voiceOf(skin);
      some(kind);
      const timer = setInterval(() => {
        if (ctx.state === 'running') hit(kind, ctx.currentTime + rnd(0, 0.04), rnd(0.12, 0.28), rnd(0.62, 0.86), 0, hand);
      }, VOICES[kind].wet ? 150 : 110);
      return () => clearInterval(timer);
    },
  };
}
