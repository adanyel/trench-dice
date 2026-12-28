// The other music: great drums, low strings, horns and a battle going on around them. Like the first it is worked out on the phone,
// bar by bar, never twice the same, and no melody is taken from anywhere.

const rnd = (a, b) => a + Math.random() * (b - a);
const hertz = (note) => 440 * 2 ** ((note - 69) / 12);
const BEAT = 60 / 76, BAR = BEAT * 4;
const ROOTS = [38, 38, 34, 33, 38, 41, 34, 33]; // D D B flat A, D F B flat A
const PART = 24; // bars before it starts again: it gathers, fights, holds its breath and fights again
const MARCH = [[0, 1.1], [1.5, 0.55], [2, 0.95], [3, 0.6], [3.5, 0.75]], GATHER = [[0, 1], [2.5, 0.5], [3, 0.7]], HOLD = [[0, 0.8], [3.5, 0.4]];

// A phone plays little under 300 Hz: less of the lowest, which would only take room, and more of what is heard.
export function tone(ctx, end) {
  const filter = (type, frequency, gain, Q = 0.7) => {
    const made = ctx.createBiquadFilter();
    made.type = type;
    made.frequency.value = frequency;
    made.gain.value = gain;
    made.Q.value = Q;
    return made;
  };
  const level = ctx.createGain();
  level.gain.value = 0.6; // as loud as the other music
  const first = filter('highpass', 38, 0);
  first.connect(filter('lowshelf', 110, -6)).connect(filter('peaking', 900, 5, 0.5)).connect(level).connect(end);
  return first;
}

// `base` is what `compose` returns: the wind, the drone and the hall they share.
export function createBattle(ctx, { node, noise, send }) {
  const slap = noise(ctx, 0.12, (t) => (1 - t) ** 4), hiss = noise(ctx, 2.2);
  const burst = noise(ctx, 3, (t) => Math.min(1, t * 90) * (1 - t) ** 3.5), crack = noise(ctx, 0.5, (t) => Math.exp(-t * 8));
  // Gone from the hall as soon as they are silent, or they would pile up.
  const sound = (source, last, at, until, ...where) => {
    const leave = send(last, ...where);
    source.onended = leave;
    source.start(at);
    if (until) source.stop(until);
  };

  function drum(at, loud) {
    const skin = node('createOscillator', { type: 'sine' }), swell = node('createGain', { gain: 0 }), all = node('createGain', { gain: 1 });
    skin.frequency.setValueAtTime(135, at);
    skin.frequency.exponentialRampToValueAtTime(52, at + 0.09);
    swell.gain.setValueAtTime(0, at);
    swell.gain.linearRampToValueAtTime(loud, at + 0.004);
    swell.gain.exponentialRampToValueAtTime(0.001, at + 1.1);
    skin.connect(swell).connect(all);
    const rim = node('createOscillator', { type: 'triangle', frequency: 150 }), short = node('createGain', { gain: 0 });
    short.gain.setValueAtTime(loud * 0.35, at);
    short.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
    rim.connect(short).connect(all);
    rim.start(at);
    rim.stop(at + 0.5);
    const stick = node('createBufferSource', { buffer: slap });
    stick.connect(node('createBiquadFilter', { type: 'lowpass', frequency: 900 })).connect(node('createGain', { gain: loud * 0.7 })).connect(all);
    stick.start(at);
    sound(skin, all, at, at + 1.2, rnd(-0.1, 0.1), 1, 0.5);
  }
  function boom(at, loud, pan, pitch) {
    const source = node('createBufferSource', { buffer: burst }), dull = node('createBiquadFilter', { type: 'lowpass', Q: 0.7 }), level = node('createGain', { gain: loud });
    dull.frequency.setValueAtTime(pitch * 2.4, at);
    dull.frequency.exponentialRampToValueAtTime(pitch * 0.5, at + 1.6);
    source.connect(dull).connect(level);
    sound(source, level, at, 0, pan, 0.8, 0.7);
  }
  function shot(at, loud, pan) {
    const source = node('createBufferSource', { buffer: crack, playbackRate: rnd(0.85, 1.15) }), level = node('createGain', { gain: loud });
    source.connect(node('createBiquadFilter', { type: 'bandpass', frequency: rnd(420, 900), Q: 0.7 })).connect(level);
    sound(source, level, at, 0, pan, 0.5, 0.9);
  }
  function machineGun(at) {
    const gap = rnd(0.105, 0.125), loud = rnd(0.18, 0.4), pan = rnd(-0.8, 0.8);
    for (let i = Math.floor(rnd(6, 16)); i > 0; i--) shot(at + i * gap + rnd(-0.004, 0.004), loud * rnd(0.7, 1), pan);
  }
  function shell(at) {
    const source = node('createBufferSource', { buffer: hiss }), band = node('createBiquadFilter', { type: 'bandpass', Q: 14 }), level = node('createGain', { gain: 0 }), pan = rnd(-0.7, 0.7);
    band.frequency.setValueAtTime(1500, at);
    band.frequency.exponentialRampToValueAtTime(480, at + 1.9);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(0.5, at + 1.6);
    level.gain.linearRampToValueAtTime(0, at + 1.95);
    source.connect(band).connect(level);
    sound(source, level, at, at + 2, pan, 0.5, 0.6);
    boom(at + 2, 1.5, pan, 240);
  }
  // A few strings slightly out of tune, through one filter.
  function strings(at, until, notes, dull, level, ...where) {
    dull.connect(level);
    const made = notes.map(([note, detune]) => node('createOscillator', { type: 'sawtooth', frequency: hertz(note), detune }));
    for (const one of made) one.connect(dull);
    for (const one of made.slice(1)) { one.start(at); one.stop(until); }
    sound(made[0], level, at, until, ...where);
  }
  function horn(at, note, long, loud) {
    const dull = node('createBiquadFilter', { type: 'lowpass', Q: 0.9 }), level = node('createGain', { gain: 0 });
    dull.frequency.setValueAtTime(180, at);
    dull.frequency.linearRampToValueAtTime(950, at + long * 0.55);
    dull.frequency.linearRampToValueAtTime(240, at + long);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + Math.min(0.5, long * 0.3));
    level.gain.setValueAtTime(loud, at + long * 0.7);
    level.gain.linearRampToValueAtTime(0, at + long);
    strings(at, at + long, [[note, -9], [note, 0], [note, 8]], dull, level, rnd(-0.3, 0.3), 0.7, 0.8);
  }
  function bow(at, note, loud) {
    const level = node('createGain', { gain: 0 });
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.02);
    level.gain.exponentialRampToValueAtTime(0.001, at + 0.24);
    strings(at, at + 0.26, [[note, -6], [note, 7], [note + 12, 3]], node('createBiquadFilter', { type: 'lowpass', frequency: rnd(420, 620), Q: 1 }), level, -0.15, 0.8, 0.35);
  }

  return {
    long: BAR,
    // Bar number `n`, from `at`.
    bar(n, at) {
      const here = n % PART, root = ROOTS[n % 8], hold = here >= 16 && here < 20, full = here >= 4 && !hold;
      for (const [beat, loud] of full ? MARCH : hold ? HOLD : GATHER) drum(at + beat * BEAT + rnd(0, 0.016), loud * rnd(0.85, 1));
      if (here >= 2 && !hold) for (let i = 0; i < 8; i++) if (full || i % 4 !== 1) bow(at + i * BEAT / 2, root + (i === 7), full ? 0.16 : 0.1);
      if (here >= 1 && n % 2 === 0) {
        horn(at, root + 12, BAR * 1.8, 0.17);
        horn(at + 0.08, root + 19, BAR * 1.7, 0.11);
      }
      if (full && here % 4 === 2) [62, 65, 64, 61].forEach((note, i) => horn(at + i * BEAT * 2, note, BEAT * 2.1, 0.12));
      const some = () => at + rnd(0, BAR);
      if (Math.random() < 0.75) boom(some(), rnd(0.6, 1.3), rnd(-0.85, 0.85), rnd(120, 230));
      if (Math.random() < 0.4) machineGun(some());
      if (Math.random() < 0.8) shot(some(), rnd(0.15, 0.45), rnd(-0.9, 0.9));
      if (Math.random() < 0.09) shell(some());
    },
  };
}
