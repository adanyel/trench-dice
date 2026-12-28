// The knock of one die on the rotten planks of a trench. Every kind of dice has its own, told apart by ear: a few tones
// of its body, how it falls and what it drags along. Nothing is recorded, and nothing is high: a body so low that a phone
// only hints at it, dirt thrown up, and tones between 100 and 1300 Hz.

// low, high, parts, fade, tilt: the rough tones that die out. body: [Hz, seconds, loudness] of the ones that are recognised.
// falls: [seconds, force] of every contact; bounces: [seconds, loudness, speed] of the whole die. rattle: small hard things.
const HARD = [[0, 1], [0.021, 0.65], [0.06, 0.37], [0.11, 0.17]], ONCE = [[0, 1]];
const BACK = [[0.24, 0.24, 1]];
const VOICES = {
  bone: { low: 210, high: 2400, parts: 14, fade: 0.05, tilt: 1, dirt: 0.4, dust: 0.05, thump: 0.6, seconds: 0.42, body: [[330, 0.05, 0.9], [515, 0.035, 0.5]] },
  // An ammunition box: hollow wood.
  plain: { low: 160, high: 1200, parts: 8, fade: 0.05, tilt: 1.3, dirt: 0.25, dust: 0.04, thump: 0.8, seconds: 0.5, body: [[172, 0.11, 1.3], [268, 0.08, 0.9], [431, 0.05, 0.5]], falls: [[0, 1], [0.075, 0.5]] },
  // A handful of dry bones that go on rattling.
  bones: { low: 300, high: 2200, parts: 8, fade: 0.025, tilt: 0.9, dirt: 0.2, dust: 0.03, thump: 0.35, seconds: 0.75, body: [[455, 0.03, 0.8]], rattle: { many: 13, from: 520, to: 1150, fade: 0.013, loud: 0.75, until: 0.5 } },
  // Dead branches that snap.
  thorns: { low: 190, high: 1500, parts: 8, fade: 0.03, tilt: 1.2, dirt: 0.5, dust: 0.05, thump: 0.4, seconds: 0.7, body: [[240, 0.04, 0.6]], falls: [[0, 1], [0.13, 0.75], [0.3, 0.4]], crackle: 16, bounces: [] },
  // A reliquary: a muffled bell inside.
  relic: { low: 200, high: 1200, parts: 6, fade: 0.04, tilt: 1.3, dirt: 0.2, dust: 0.03, thump: 0.6, seconds: 1.7, body: [[196, 0.5, 0.8], [233, 0.55, 0.7], [392, 0.4, 0.55], [588, 0.22, 0.25]], falls: ONCE, bounces: [] },
  // Mud, then gravel running down.
  trench: { low: 90, high: 500, parts: 6, fade: 0.04, tilt: 1.5, dirt: 1.1, dust: 0.2, thump: 1.7, seconds: 0.95, body: [[118, 0.07, 0.8]], falls: ONCE, gravel: 26, bounces: [] },
  // The teeth of a trap: two snaps.
  fangs: { low: 260, high: 2000, parts: 10, fade: 0.03, tilt: 1, dirt: 0.25, dust: 0.03, thump: 0.7, seconds: 0.6, body: [[372, 0.045, 1.1], [558, 0.03, 0.7]], falls: [[0, 0.8], [0.1, 1.15]], growl: 0.35, bounces: [] },
  // An empty shell case that rolls on.
  brass: { low: 200, high: 1900, parts: 10, fade: 0.16, tilt: 1, dirt: 0.15, dust: 0.03, thump: 0.4, seconds: 1.4, body: [[311, 0.34, 1], [494, 0.26, 0.8], [787, 0.16, 0.45]], falls: ONCE, bounces: [[0.17, 0.4, 1.03], [0.27, 0.22, 1.06]] },
  // The plate of a tank.
  iron: { low: 110, high: 1600, parts: 16, fade: 0.3, tilt: 1, dirt: 0.4, dust: 0.05, thump: 1, seconds: 1.5, body: [[139, 0.4, 1], [203, 0.4, 0.9], [331, 0.3, 0.6], [467, 0.2, 0.35]] },
  // Rusted iron and barbed wire dragged over the planks. The links of the chain rang like small bells: now they only scrape.
  spikes: { low: 105, high: 1500, parts: 18, fade: 0.055, tilt: 0.95, dirt: 0.6, dust: 0.05, thump: 0.9, seconds: 0.9, body: [[163, 0.06, 0.6], [229, 0.045, 0.45]], falls: [[0, 1], [0.07, 0.6], [0.19, 0.45], [0.27, 0.25]], grind: 0.55, crackle: 30, bounces: [] },
  // An anvil.
  deadly: { low: 80, high: 900, parts: 10, fade: 0.4, tilt: 1.2, dirt: 0.4, dust: 0.05, thump: 1.4, seconds: 2.1, body: [[98, 0.8, 1.2], [147, 0.8, 1], [208, 0.6, 0.8], [311, 0.4, 0.5]], falls: [[0, 1], [0.2, 0.8]], bounces: [] },
  // Close and heavy, polished.
  lapis: { low: 170, high: 1500, parts: 8, fade: 0.035, tilt: 1.2, dirt: 0.15, dust: 0.03, thump: 0.9, seconds: 0.4, body: [[220, 0.06, 1.2], [614, 0.045, 0.7]], falls: ONCE, bounces: [[0.17, 0.5, 1.02], [0.27, 0.25, 1.04]] },
  // A piece of wall that comes down: stone, then plaster and broken tile. No tones for the pieces: they sounded like a xylophone.
  sultan: { low: 95, high: 1100, parts: 14, fade: 0.032, tilt: 1.1, dirt: 0.85, dust: 0.13, thump: 1.1, seconds: 0.9, body: [[132, 0.05, 0.8]], falls: [[0, 1], [0.1, 0.55]], grind: 0.3, crackle: 26, gravel: 14, bounces: [] },
  // Scales, and a long breath.
  serpent: { low: 130, high: 1100, parts: 8, fade: 0.05, tilt: 1.3, dirt: 0.15, dust: 0.03, thump: 0.45, seconds: 1.1, body: [[165, 0.07, 0.9]], falls: [[0, 1], [0.05, 0.5]], hiss: 1.5, bounces: [] },
  // A tombstone dragged into place.
  marble: { low: 85, high: 900, parts: 14, fade: 0.09, tilt: 1.2, dirt: 0.8, dust: 0.14, thump: 1.3, seconds: 1.1, body: [[104, 0.12, 1.1], [187, 0.09, 0.8]], falls: ONCE, grind: 0.9, bounces: [] },
  // Volcanic glass, by the block: it cracks through and splinters, without a note.
  obsidian: { low: 80, high: 1500, parts: 18, fade: 0.03, tilt: 1.05, dirt: 0.45, dust: 0.06, thump: 1.2, seconds: 0.8, body: [[128, 0.05, 0.7]], falls: [[0, 1], [0.045, 0.8], [0.16, 0.45]], crackle: 44, bounces: [] },
  ember: { low: 110, high: 1200, parts: 10, fade: 0.05, tilt: 1.2, dirt: 0.8, dust: 0.2, thump: 0.8, seconds: 1.15, body: [], falls: ONCE, crackle: 46, bounces: [] },
  flesh: { low: 70, high: 500, parts: 6, fade: 0.05, tilt: 1.4, dirt: 0.2, dust: 0.04, thump: 1.3, seconds: 0.63, body: [], falls: ONCE, wet: 2.6, bounces: [] },
  // Something in it is alive.
  blood: { low: 70, high: 500, parts: 6, fade: 0.06, tilt: 1.4, dirt: 0.2, dust: 0.04, thump: 1.4, seconds: 1.15, body: [], falls: ONCE, wet: 1.3, growl: 1.2, bounces: [] },
  // Thick blood on stone.
  gore: { low: 80, high: 700, parts: 8, fade: 0.05, tilt: 1.4, dirt: 0.35, dust: 0.05, thump: 1.5, seconds: 0.8, body: [[112, 0.08, 0.9]], falls: [[0, 1], [0.11, 0.7]], wet: 2, bounces: [] },
  // A leathery slap, and a snarl.
  hide: { low: 120, high: 900, parts: 8, fade: 0.03, tilt: 1.3, dirt: 0.3, dust: 0.04, thump: 1.1, seconds: 0.9, body: [[151, 0.04, 0.8]], falls: [[0, 1], [0.09, 0.6]], growl: 0.9, bounces: [] },
  // A slab let down on its base.
  altar: { low: 75, high: 800, parts: 12, fade: 0.12, tilt: 1.3, dirt: 0.6, dust: 0.1, thump: 1.6, seconds: 1, body: [[92, 0.16, 1.2], [139, 0.12, 0.8]], falls: [[0, 1], [0.12, 0.55]], grind: 0.35, bounces: [] },
  // Slag that splits as it cools.
  brimstone: { low: 95, high: 1000, parts: 10, fade: 0.06, tilt: 1.2, dirt: 0.7, dust: 0.1, thump: 1.2, seconds: 1, body: [[124, 0.07, 0.8]], falls: [[0, 1], [0.15, 0.45]], crackle: 24, growl: 0.4, bounces: [] },
  // Pus: bubbles.
  plague: { low: 90, high: 500, parts: 5, fade: 0.04, tilt: 1.4, dirt: 0.15, dust: 0.03, thump: 0.8, seconds: 1, body: [], falls: ONCE, wet: 0.9, bubbles: 9, bounces: [] },
  // The same slime as Gore on hollow, eaten stone.
  poison: { low: 85, high: 620, parts: 7, fade: 0.05, tilt: 1.4, dirt: 0.3, dust: 0.04, thump: 1.2, seconds: 0.9, body: [[98, 0.07, 0.8]], falls: [[0, 1], [0.1, 0.55]], wet: 2.2, bubbles: 5, bounces: [] },
  // Burning coal: it catches again as it falls.
  fire: { low: 100, high: 900, parts: 9, fade: 0.05, tilt: 1.25, dirt: 0.6, dust: 0.2, thump: 1.3, seconds: 0.9, body: [[108, 0.06, 0.8]], falls: [[0, 1], [0.12, 0.4]], crackle: 34, bounces: [] },
};
const DEEP = 0.42; // every tone is lowered to this
const DULL = 0.3; // how little of the treble of the dirt is left
const DRIVE = 3.4; // pushed until it breaks: what makes the low part heard on a phone

const voiceOf = (skin) => (VOICES[skin] ? skin : 'bone');
export const VOICED = Object.keys(VOICES);

// One knock as samples between -1 and 1. `chance` gives numbers from 0 to 1.
// A fall is over in less than a second: heard at every roll, a longer one tires.
const LONGEST = 0.62, FALLING = 0.22; // seconds, and when it starts to give way

export function knock(skin, rate, chance = Math.random) {
  const m = VOICES[voiceOf(skin)], data = new Float32Array(Math.ceil(rate * Math.min(LONGEST, m.seconds)));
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
  // An edge, a corner, a face, never quite in the same time.
  const own = m.body.map(([hertz, fade, loud]) => [hertz * between(0.985, 1.015), fade, loud]);
  for (const [when, force] of m.falls ?? HARD) {
    const from = Math.floor(when * between(0.85, 1.15) * rate);
    for (const [hertz, fade, loud] of tones) ring(hertz, fade, 0.22 * loud * force * between(0.5, 1), from);
    for (const [hertz, fade, loud] of own) ring(hertz, fade, 0.62 * loud * force * between(0.85, 1), from);
    grit(from, 0.006, 1.1 * force, DULL);
    grit(from, 1.05 * m.dust + 0.02, 1.26 * m.dirt * force, 0.45 * DULL);
  }
  for (let i = 0, phase = 0; i < data.length; i++) {
    const t = i / rate;
    phase += (2 * Math.PI * (48 + 105 * Math.exp(-t / 0.022))) / rate;
    data[i] += 0.97 * m.thump * Math.sin(phase) * Math.exp(-t / 0.135) * Math.min(1, t * 900);
  }
  for (let n = m.crackle ?? 0; n > 0; n--) grit(Math.floor(data.length * 0.9 * chance() ** 1.7), between(0.0006, 0.004), 0.25 + 1.3 * chance() ** 4, 0.27);
  for (let n = m.gravel ?? 0; n > 0; n--) grit(Math.floor(rate * between(0.06, 0.4)), between(0.004, 0.016), between(0.15, 0.9), 0.13);
  if (m.rattle) {
    const { many, from, to, fade, loud } = m.rattle, until = Math.min(0.36, m.rattle.until);
    for (let n = 0; n < many; n++) { // thick at first, then thinner and weaker
      const when = 0.02 + until * chance() ** 1.5;
      ring(between(from, to), fade * between(0.7, 1.3), loud * between(0.4, 1) * (1 - (0.75 * when) / (until + 0.02)), Math.floor(when * rate));
    }
  }
  for (let n = m.bubbles ?? 0; n > 0; n--) { // each rises as it bursts
    const from = Math.floor(rate * between(0.05, 0.42)), pitch = between(130, 300), loud = between(0.4, 1), long = between(0.03, 0.07);
    for (let i = from, phase = 0; i < data.length && i < from + long * rate; i++) {
      const t = (i - from) / rate / long;
      phase += (2 * Math.PI * pitch * (1 + 1.3 * t * t)) / rate;
      data[i] += loud * Math.sin(phase) * Math.sin(Math.PI * t);
    }
  }
  // Noise that lasts: a breath, stone on stone, a throat.
  const drawn = (loud, dull, swell) => {
    let a = 0, b = 0;
    for (let i = 0; i < data.length; i++) {
      a += (between(-1, 1) - a) * dull;
      b += (a - b) * dull;
      data[i] += loud * b * swell(i / rate);
    }
  };
  if (m.hiss) drawn(3 * m.hiss, 0.16, (t) => Math.min(1, t / 0.2) ** 2 * Math.exp(-Math.max(0, t - 0.2) / 0.3));
  if (m.grind) { const bite = between(21, 27); drawn(7 * m.grind, 0.05, (t) => Math.min(1, t / 0.05) * Math.exp(-t / 0.4) * (0.3 + 0.7 * Math.abs(Math.sin(Math.PI * bite * t)))); }
  if (m.growl) {
    const throat = between(62, 70);
    for (let i = 0, phase = 0; i < data.length; i++) {
      const t = i / rate;
      phase += (throat * (1 + 0.12 * Math.sin(2 * Math.PI * 5 * t) - 0.2 * t)) / rate;
      const saw = 2 * (phase % 1) - 1;
      data[i] += 0.55 * m.growl * Math.tanh(1.5 * saw) * (0.55 + 0.45 * Math.sin(2 * Math.PI * 27 * t)) * Math.min(1, t / 0.06) * Math.exp(-t / 0.38);
    }
  }
  if (m.wet) { // gristle, then something that lets go
    const start = between(300, 420), grip = between(17, 26);
    let low = 0, band = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate, f = 2 * Math.sin((Math.PI * (start + 500 * Math.exp(-(((t - 0.11) / 0.06) ** 2)) - 160 * Math.min(1, t * 4))) / rate);
      low += f * band;
      band += f * (between(-1, 1) - low - 0.22 * band);
      data[i] += m.wet * band * Math.exp(-t / 0.11) * (0.25 + 0.75 * Math.max(0, Math.sin(2 * Math.PI * grip * t + 1)) ** 2);
    }
    for (let n = 7; n > 0; n--) grit(Math.floor(rate * between(0, 0.09)), between(0.001, 0.003), between(0.5, 1.4), 0.35);
  }

  for (let i = Math.floor(FALLING * rate); i < data.length; i++) data[i] *= Math.exp(-(i / rate - FALLING) / 0.13);

  const most = () => data.reduce((top, x) => Math.max(top, Math.abs(x)), 0);
  const loudest = most(), tail = rate * 0.05;
  for (let i = 0; i < data.length; i++) data[i] = Math.tanh((DRIVE * data[i]) / loudest);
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
  const hit = (kind, at, loud, speed, distant, through) => play(some(kind), at, loud, speed, rnd(-0.4, 0.4), distant ?? 1, through);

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
