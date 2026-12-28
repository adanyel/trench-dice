// The knock of one die on the rotten planks of a trench. Every kind of dice has its own, told apart by ear: how it falls, how heavy
// it is and what it is made of. Nothing is recorded, and nothing sings: a clean note sounds like a toy, so metal is noise
// squeezed through a few narrow bands, and the rest is dirt, cracks, breath and slime.

// A blow comes first and is the loudest, then it only dies away: anything that pulses, swells or slides afterwards sounds like
// a record being scratched.

// life: seconds in which a blow dies away. falls: [seconds, force] of every contact, each weaker than the one before.
// thump: [loudness, Hz, seconds] of the weight. dirt: [loudness, seconds, brightness] of what is thrown up. hiss: [loudness, brightness] of what lasts as long as the blow.
// body: [Hz, seconds, loudness] of short dull tones, for hollow things. clang: the same for metal and stone, with how rough it is.
// snaps: [seconds, loudness, brightness]. crackle, crumbs, links: [how many, until when, loudness], thick at first and then thinner. wet: [loudness, Hz].
const BACK = [[0.24, 0.24, 1]];
const VOICES = {
  // Dry and light.
  bone: { life: 0.03, falls: [[0, 1], [0.11, 0.35], [0.18, 0.15]], dirt: [0.5, 0.008, 0.34], body: [[205, 0.022, 0.9], [345, 0.014, 0.6]] },
  // An ammunition box: hollow wood.
  plain: { life: 0.07, falls: [[0, 1], [0.17, 0.4]], thump: [0.5, 78, 0.05], dirt: [0.2, 0.01, 0.12], body: [[134, 0.05, 1.4], [211, 0.036, 1.2], [347, 0.02, 0.8]], bounces: [] },
  // A few dry bones at once.
  bones: { life: 0.036, falls: [[0, 1], [0.085, 0.45], [0.19, 0.22]], dirt: [0.6, 0.007, 0.28], links: { many: 5, until: 0.04, low: 380, high: 900, fade: 0.007, loud: 0.5, rough: 0.35 }, bounces: [] },
  // A dead branch that snaps.
  thorns: { life: 0.028, falls: [[0, 1], [0.045, 0.6]], dirt: [1, 0.014, 0.17], body: [[290, 0.012, 0.8], [470, 0.008, 0.5]], snaps: [[0, 1.1, 0.26], [0.012, 0.8, 0.22]], bounces: [] },
  // A reliquary: a lead lid.
  relic: { life: 0.08, falls: [[0, 1], [0.12, 0.35], [0.2, 0.16]], thump: [0.35, 75, 0.05], dirt: [0.3, 0.01, 0.12], clang: [[236, 0.1, 1.2, 0.1], [391, 0.09, 1.1, 0.1], [587, 0.06, 0.7, 0.1]], bounces: [] },
  // Mud: a boot that sinks.
  trench: { life: 0.12, falls: [[0, 1]], thump: [1.5, 36, 0.12], dirt: [3, 0.13, 0.035], crumbs: [8, 0.12, 0.25], bounces: [] },
  // The teeth of a trap.
  fangs: { life: 0.045, falls: [[0, 1], [0.095, 0.48]], thump: [0.35, 70, 0.05], dirt: [0.6, 0.01, 0.35], clang: [[390, 0.05, 1.3, 0.1], [700, 0.04, 1.1, 0.1]], bounces: [] },
  // A spent shell case: hollow, it hops a few times.
  brass: { life: 0.06, falls: [[0, 1], [0.17, 0.42], [0.29, 0.22], [0.37, 0.11]], dirt: [0.25, 0.007, 0.3], clang: [[447, 0.05, 1.2, 0.1], [742, 0.04, 0.9, 0.11]], bounces: [] },
  // The bolt of a rifle: shut, and locked.
  iron: { life: 0.02, falls: [[0, 1], [0.1, 0.5]], dirt: [0.8, 0.006, 0.55], clang: [[560, 0.014, 1, 0.2], [930, 0.011, 0.9, 0.22]], bounces: [] },
  // Black iron and barbed wire.
  spikes: { life: 0.05, falls: [[0, 1], [0.065, 0.45], [0.165, 0.28]], thump: [0.6, 62, 0.06], dirt: [0.8, 0.012, 0.4], clang: [[290, 0.05, 0.8, 0.2], [880, 0.05, 0.9, 0.2]], links: { many: 7, until: 0.08, low: 700, high: 1200, fade: 0.012, loud: 0.35, rough: 0.12 }, bounces: [] },
  // The door of a bunker.
  deadly: { life: 0.17, falls: [[0, 1]], thump: [0.5, 41, 0.1], dirt: [0.8, 0.02, 0.3], clang: [[97, 0.14, 0.7, 0.12], [207, 0.14, 1.2, 0.09], [349, 0.13, 1.4, 0.08], [585, 0.09, 1, 0.1]], bounces: [] },
  // A river stone, set down hard.
  lapis: { life: 0.022, falls: [[0, 1]], thump: [0.9, 105, 0.022], dirt: [0.35, 0.005, 0.18], body: [[186, 0.022, 1.3], [308, 0.012, 0.6]], bounces: [] },
  // A piece of wall that comes down: plaster and broken tile.
  sultan: { life: 0.09, falls: [[0, 1], [0.05, 0.45], [0.16, 0.35]], thump: [0.8, 55, 0.06], dirt: [0.6, 0.02, 0.2], crumbs: [34, 0.2, 1.3], bounces: [] },
  // Scales, and a breath let out.
  serpent: { life: 0.13, falls: [[0, 1]], thump: [0.4, 70, 0.05], dirt: [0.7, 0.012, 0.2], hiss: [1.1, 0.18], bounces: [] },
  // A tombstone let down.
  marble: { life: 0.13, falls: [[0, 1]], thump: [1, 58, 0.06], dirt: [1.6, 0.05, 0.12], clang: [[168, 0.05, 1, 0.35], [390, 0.03, 0.6, 0.4]], bounces: [] },
  // Volcanic glass: it cracks right through, sharp and dry.
  obsidian: { life: 0.03, falls: [[0, 1], [0.09, 0.3]], dirt: [0.6, 0.006, 0.17], snaps: [[0, 1.4, 0.2], [0.011, 0.9, 0.18], [0.024, 0.6, 0.18]], crackle: [14, 0.07, 0.7, 0.1], bounces: [] },
  // Embers: hardly any weight, and a few sparks.
  ember: { life: 0.04, falls: [[0, 1], [0.12, 0.45], [0.22, 0.2]], dirt: [1.2, 0.03, 0.09], crackle: [10, 0.1, 1.3, 0.13], bounces: [] },
  // Meat: one wet slap.
  flesh: { life: 0.05, falls: [[0, 1]], thump: [0.8, 85, 0.035], dirt: [0.6, 0.016, 0.14], wet: [2.2, 330], bounces: [] },
  // Something in it is alive: a heart.
  blood: { life: 0.085, falls: [[0, 1], [0.21, 0.5]], thump: [1.7, 46, 0.08], dirt: [0.25, 0.012, 0.07], wet: [0.7, 170], bounces: [] },
  // Thick blood on stone.
  gore: { life: 0.07, falls: [[0, 1], [0.15, 0.45]], thump: [0.5, 52, 0.06], dirt: [0.4, 0.02, 0.1], wet: [2.6, 260], crumbs: [9, 0.16, 0.8], bounces: [] },
  // A strap of leather.
  hide: { life: 0.055, falls: [[0, 1], [0.13, 0.3]], thump: [1.3, 118, 0.035], dirt: [1.4, 0.022, 0.1], bounces: [] },
  // A slab let down on its base: one end, then the other.
  altar: { life: 0.15, falls: [[0, 1], [0.27, 0.42]], thump: [1.6, 39, 0.11], dirt: [1, 0.04, 0.09], clang: [[112, 0.08, 1, 0.3], [260, 0.05, 0.6, 0.35]], bounces: [] },
  // Slag that splits.
  brimstone: { life: 0.045, falls: [[0, 1], [0.095, 0.45], [0.2, 0.2]], thump: [0.7, 60, 0.05], dirt: [0.8, 0.014, 0.24], clang: [[240, 0.02, 1.1, 0.35], [520, 0.016, 0.8, 0.35]], crackle: [10, 0.12, 0.8, 0.2], bounces: [] },
  // Pus: thick, it gives.
  plague: { life: 0.1, falls: [[0, 1], [0.16, 0.3]], thump: [1.5, 82, 0.07], dirt: [0.2, 0.012, 0.05], wet: [0.8, 120], bounces: [] },
  // Acid: a splash that fizzes out.
  poison: { life: 0.075, falls: [[0, 1]], thump: [0.7, 90, 0.04], dirt: [0.4, 0.02, 0.15], wet: [1.8, 480], hiss: [0.8, 0.3], bounces: [] },
  // Burning coal: a puff, and a few sparks.
  fire: { life: 0.15, falls: [[0, 1]], thump: [0.6, 60, 0.05], dirt: [0.5, 0.03, 0.12], hiss: [2.2, 0.05], crackle: [7, 0.16, 1, 0.2], bounces: [] },
};
const DRIVE = 2.6; // pushed until it breaks: what makes the low part heard on a phone

const voiceOf = (skin) => (VOICES[skin] ? skin : 'bone');
export const VOICED = Object.keys(VOICES);

// One knock as samples between -1 and 1. `chance` gives numbers from 0 to 1.
// A fall is over in less than a second: heard at every roll, a longer one tires.
const LONGEST = 0.62;

export function knock(skin, rate, chance = Math.random) {
  const m = VOICES[voiceOf(skin)], long = 6 * m.life;
  const between = (a, b) => a + (b - a) * chance();
  const at = (seconds) => Math.floor(seconds * rate);
  const most = (list) => list.reduce((top, x) => Math.max(top, Math.abs(x)), 0);

  // One contact with the planks, from its first moment to silence.
  function blow() {
    const data = new Float32Array(at(long));
    const ring = (hertz, fade, loud) => {
      const turn = (2 * Math.PI * hertz) / rate, less = Math.exp(-1 / rate / fade);
      for (let i = 0, phase = between(0, 2 * Math.PI); i < data.length && loud > 1e-4; i++, loud *= less) data[i] += loud * Math.sin((phase += turn));
    };
    // Noise that dies out; `bright` is how much of its treble is left.
    const grit = (from, fade, loud, bright) => {
      const less = Math.exp(-1 / rate / fade), dull = Math.min(1, (bright * 44100) / rate);
      let a = 0, b = 0, left = 2.4 * loud * Math.sqrt(0.14 / bright);
      for (let i = from; i < data.length && left > 1e-4; i++, left *= less) {
        a += (between(-1, 1) - a) * dull;
        b += (a - b) * dull;
        data[i] += left * b;
      }
    };
    // Noise in a narrow band: `rough` is how wide it is against its pitch. It has the colour of metal and no note.
    const clang = (hertz, fade, loud, rough, from = 0) => {
      const r = Math.exp((-Math.PI * hertz * rough) / rate), turn = (2 * Math.PI * hertz) / rate, less = Math.exp(-1 / rate / fade);
      let one = 0, two = 0, push = 8.3 * loud * Math.sqrt((1 - r * r) * Math.sin(turn));
      for (let i = from; i < data.length && push > 1e-5; i++, push *= less) {
        const now = 2 * r * Math.cos(turn) * one - r * r * two + push * between(-1, 1);
        two = one;
        one = now;
        data[i] += now;
      }
    };

    for (const [hertz, fade, loud] of m.body ?? []) ring(hertz * between(0.97, 1.03), fade, 0.7 * loud * between(0.85, 1));
    for (const [hertz, fade, loud, rough] of m.clang ?? []) clang(hertz * between(0.97, 1.03), fade, loud * between(0.85, 1), rough);
    const [dirt, dust, bright] = m.dirt;
    grit(0, 0.004, 1, bright);
    grit(0, dust, 1.3 * dirt, bright);
    if (m.hiss) grit(0, m.life * 2, m.hiss[0], m.hiss[1]);
    if (m.thump) {
      const [loud, deep, heavy] = m.thump;
      for (let i = 0, phase = 0; i < data.length; i++) {
        const t = i / rate;
        phase += (2 * Math.PI * deep * (1 + 1.6 * Math.exp(-t / 0.018))) / rate;
        data[i] += loud * Math.sin(phase) * Math.exp(-t / heavy) * Math.min(1, t * 900);
      }
    }
    if (m.wet) { // the same band all along: one that moves is what scratches
      const [loud, pitch] = m.wet;
      clang(pitch * between(0.9, 1.1), m.life, 0.6 * loud, 0.7);
      for (let n = 5; n > 0; n--) grit(at(0.03 * chance()), between(0.001, 0.003), between(0.4, 0.9), 0.3);
    }
    // Small things: early ones are loud, late ones faint.
    const late = () => chance() ** 1.6;
    for (const [when, loud, sharp] of m.snaps ?? []) grit(at(when * between(0.8, 1.2)), between(0.002, 0.005), 1.4 * loud, sharp);
    if (m.crackle) for (let [n, until, loud, sharp] = m.crackle; n > 0; n--) { const when = late(); grit(at(until * when), between(0.0008, 0.0025), loud * between(0.3, 1.2) * (1 - 0.8 * when), sharp); }
    if (m.crumbs) for (let [n, until, loud] = m.crumbs; n > 0; n--) { const when = late(); grit(at(until * when), between(0.003, 0.01), loud * between(0.2, 0.7) * (1 - 0.8 * when), between(0.08, 0.24)); }
    if (m.links) {
      const { many, until, low, high, fade, loud, rough } = m.links;
      for (let n = 0; n < many; n++) { const when = late(); clang(between(low, high), fade * between(0.7, 1.3), loud * between(0.5, 1) * (1 - 0.7 * when), rough, at(until * when)); }
    }

    const loudest = most(data);
    for (let i = 0; i < data.length; i++) data[i] = Math.tanh((DRIVE * data[i]) / loudest) * Math.exp(-i / rate / m.life);
    return data;
  }

  // An edge, a corner, a face, never quite in the same time.
  const [last] = m.falls.at(-1), data = new Float32Array(at(Math.min(LONGEST, last * 1.07 + long)));
  for (const [when, force] of m.falls) {
    const from = at(when * between(0.93, 1.07));
    blow().forEach((x, i) => { if (from + i < data.length) data[from + i] += force * x; });
  }
  const peak = most(data), tail = rate * 0.03;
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
