// The sound of the trench: wind, a low drone, guns far away and a few plucked notes. Nothing is recorded:
// it is all worked out on the phone, never twice the same, and no melody is taken from anywhere.

import { createBattle, tone } from './battle.js';
import { createClatter } from './clatter.js';

const LOUD = 2; // the music at full volume
const HUSH = 0.16; // what is left of it while the voice speaks
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const hertz = (note) => 440 * 2 ** ((note - 69) / 12);

function noise(ctx, seconds, shape = () => 1) {
  const buffer = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length);
  }
  return buffer;
}

// A plucked wire (Karplus-Strong): a burst of noise going round a loop as long as the note, duller at every turn.
function pluck(ctx, note, seconds = 3.2) {
  const rate = ctx.sampleRate, loop = Math.round(rate / hertz(note) - 0.5);
  const buffer = ctx.createBuffer(1, Math.ceil(rate * seconds), rate), data = buffer.getChannelData(0);
  let soft = 0;
  for (let i = 0; i < loop; i++) data[i] = soft += (Math.random() * 2 - 1 - soft) * 0.45;
  for (let i = loop; i < data.length; i++) data[i] = 0.4985 * (data[i - loop] + data[Math.max(0, i - loop - 1)]);
  for (let i = 0, fade = rate * 0.4; i < fade; i++) data[data.length - 1 - i] *= i / fade;
  return buffer;
}

// Builds everything that never stops and returns what comes and goes. Times are those of `ctx`.
// `low` is how loud the wind and the drone are: they never stop.
export function compose(ctx, end, low = 1) {
  const out = ctx.createGain();
  const limit = ctx.createDynamicsCompressor();
  out.connect(limit).connect(end);
  const hall = ctx.createConvolver();
  hall.buffer = noise(ctx, 3.6, (t) => (1 - t) ** 3.2);
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  hall.connect(wet).connect(out);

  const under = ctx.createGain();
  under.gain.value = low;
  under.connect(out);

  const node = (make, set) => {
    const made = ctx[make]();
    for (const [key, value] of Object.entries(set)) {
      if (made[key] instanceof AudioParam) made[key].value = value;
      else made[key] = value;
    }
    return made;
  };
  const sway = (param, pace, depth) => {
    const slow = node('createOscillator', { frequency: pace }), by = node('createGain', { gain: depth });
    slow.connect(by).connect(param);
    slow.start();
  };

  // Wind: two bands of the same noise, wandering at paces that never meet.
  const air = node('createBufferSource', { buffer: noise(ctx, 7), loop: true });
  for (const [frequency, Q, gain, pace] of [[420, 1.1, 0.075, 0.071], [900, 3, 0.022, 0.113]]) {
    const band = node('createBiquadFilter', { type: 'bandpass', frequency, Q }), level = node('createGain', { gain });
    air.connect(band).connect(level).connect(under);
    sway(band.frequency, pace, frequency * 0.4);
    sway(level.gain, pace * 1.7, gain * 0.6);
  }
  air.start();

  // The drone: D and A, each on two strings slightly out of tune. A phone cannot play the lowest, so they are there twice.
  const dull = node('createBiquadFilter', { type: 'lowpass', frequency: 650, Q: 0.6 }), hum = node('createGain', { gain: 0.05 });
  sway(dull.frequency, 0.043, 260);
  sway(hum.gain, 0.057, 0.018);
  dull.connect(hum);
  hum.connect(under);
  const far = node('createGain', { gain: low });
  hum.connect(far).connect(hall);
  for (const [note, gain] of [[38, 0.8], [45, 0.45], [50, 0.5], [57, 0.22]]) {
    for (const detune of [-6, 7]) {
      const string = node('createOscillator', { type: 'sawtooth', frequency: hertz(note), detune }), level = node('createGain', { gain: gain / 2 });
      string.connect(level).connect(dull);
      string.start();
    }
  }

  const play = (buffer, at, gain, pan, through) => {
    const source = node('createBufferSource', { buffer }), level = node('createGain', { gain }), side = node('createStereoPanner', { pan });
    source.connect(through ?? level);
    through?.connect(level);
    level.connect(side);
    side.connect(out);
    side.connect(hall);
    source.start(at);
    source.onended = () => side.disconnect();
  };
  const boom = noise(ctx, 2.6, (t) => Math.min(1, t * 40) * (1 - t) ** 4);

  return {
    out,
    node,
    noise,
    // Puts a sound on its side, near and in the hall, and returns how to take it away.
    send(last, pan, near, away) {
      const side = node('createStereoPanner', { pan }), dry = node('createGain', { gain: near }), wide = node('createGain', { gain: away });
      last.connect(side);
      side.connect(dry).connect(out);
      side.connect(wide).connect(hall);
      return () => { dry.disconnect(); wide.disconnect(); };
    },
    // A gun beyond the horizon, sometimes a few in a row.
    guns(at) {
      const pan = rnd(-0.8, 0.8);
      for (let i = pick([1, 1, 2, 3]), t = at; i > 0; i--, t += rnd(0.25, 0.9)) {
        play(boom, t, rnd(0.35, 0.8), pan, node('createBiquadFilter', { type: 'lowpass', frequency: rnd(170, 330), Q: 0.8 }));
      }
    },
    // A few slow notes on a guitar with double strings, in a dark scale on D.
    notes(at) {
      const scale = [50, 51, 53, 57, 58, 60, 62, 65];
      let step = Math.floor(rnd(0, scale.length)), t = at;
      for (let i = Math.floor(rnd(2, 6)); i > 0; i--) {
        const gain = rnd(0.4, 0.7), pan = rnd(-0.35, 0.35);
        play(pluck(ctx, scale[step]), t, gain, pan);
        play(pluck(ctx, scale[step] + 12.06), t + 0.018, gain * 0.45, pan);
        step = Math.max(0, Math.min(scale.length - 1, step + pick([-2, -1, -1, 1, 2])));
        t += pick([0.45, 0.9, 0.9, 1.35]);
      }
    },
    // The bell of a church that is no longer there.
    bell(at) {
      const level = node('createGain', { gain: 0 });
      level.gain.setValueAtTime(0, at);
      level.gain.linearRampToValueAtTime(0.035, at + 0.015);
      level.gain.exponentialRampToValueAtTime(0.0001, at + 6);
      level.connect(hall);
      for (const ratio of [0.5, 1, 1.19, 1.5, 2, 2.74]) {
        const part = node('createOscillator', { frequency: hertz(62) * ratio });
        part.connect(level);
        part.start(at);
        part.stop(at + 6);
      }
    },
  };
}

// What the voice may call out for each event: a Bloodbath, Out of Action, nothing but ones. Each was spoken three times and made deep in two ways.
export const CALLS = {
  bloodbath: ['bloodbath', 'finish-him'],
  out: ['out-of-action', 'death', 'go-to-hell', 'piece-of-cake', 'you-are-death'],
  ones: ['laugh'],
};
export const TAKES = [1, 2, 3], WAYS = ['deep', 'demon'];
const LATE = 700; // ms after which a call is no longer worth making

// Any of them, but never the same twice in a row; with enough of them, not even the same words.
export function another(event, last) {
  const all = CALLS[event].flatMap((words) => TAKES.flatMap((take) => WAYS.map((way) => ({ words, file: `${words}-${take}-${way}` }))));
  return pick(all.filter(({ words, file }) => (CALLS[event].length > 2 ? words !== last?.words : file !== last?.file)));
}

// The music of the trench, and apart from it the dice with a voice that calls out. Each has its own switch.
// The phone only lets a page be heard after a tap, so it starts with the first one.
export function createSound() {
  let ctx = null, gate = null, clatter = null, table = null, music = false, tune = 'trench', dice = false, volume = 1;
  let speaking = null, wanted = 'bone';
  const timers = {}, next = {}, tunes = {}; // each is made the first time it is wanted
  const every = (name, low, high) => {
    clearTimeout(timers[name]);
    timers[name] = setTimeout(() => {
      if (music && tune === 'trench' && ctx.state === 'running') tunes.trench[name](ctx.currentTime + 0.1);
      every(name, low, high);
    }, rnd(low, high) * 1000);
  };

  function startMusic() {
    gate ??= ctx.createGain();
    const own = ctx.createGain(); // what lets this one be heard
    if (tune === 'battle') {
      tunes.battle = compose(ctx, tone(ctx, own), 0.55);
      march(createBattle(ctx, tunes.battle));
    } else {
      tunes.trench = compose(ctx, own);
      every('notes', 5, 9);
      every('guns', 6, 20);
      every('bell', 35, 80);
    }
    tunes[tune].own = own;
    tunes[tune].out.gain.value = 0;
  }

  // Each bar is laid down a little before it is heard. After a pause it begins again.
  function march(battle) {
    let n = 0, at = 0;
    setInterval(() => {
      if (!music || tune !== 'battle') { n = at = 0; return; }
      if (ctx.state !== 'running') return;
      if (at < ctx.currentTime) at = ctx.currentTime + 0.1;
      while (at < ctx.currentTime + 1.5) {
        battle.bar(n++, at);
        at += battle.long;
      }
    }, 400);
  }

  function startDice() {
    table = ctx.createDynamicsCompressor();
    table.connect(ctx.destination);
    clatter = createClatter(ctx, table);
    clatter.ready(wanted);
    for (const event in CALLS) prepare(event);
  }

  // Chosen and made ready beforehand, or it would come late.
  function prepare(event) {
    const { words, file } = another(event, next[event]);
    next[event] = { words, file, buffer: fetch(`voice/${file}.mp3`).then((r) => r.arrayBuffer()).then((data) => ctx.decodeAudioData(data)).catch(() => null) }; // then it says nothing
  }

  function wake() {
    if (!(music || dice) || document.hidden) return;
    try {
      if (!ctx) {
        if (navigator.audioSession) navigator.audioSession.type = 'playback'; // heard with the silent switch on too: whoever turns it on wants to hear it
        ctx = new AudioContext();
      }
      if (music && !tunes[tune]) startMusic();
      if (dice && !clatter) startDice();
      if (ctx.state !== 'running') ctx.resume().catch(() => {}); // refused without a tap: the next one tries again
      if (!gate) return;
      if (music) gate.connect(ctx.destination);
      else gate.disconnect(); // nothing is worked out for a music that is off
      for (const [name, { own, out }] of Object.entries(tunes)) {
        if (name !== tune) { own.disconnect(); continue; }
        own.connect(gate);
        out.gain.cancelScheduledValues(ctx.currentTime);
        out.gain.setTargetAtTime(LOUD * volume, ctx.currentTime, 0.5);
      }
    } catch { music = dice = false; /* no sound on this device */ }
  }
  const rest = () => { ctx?.suspend().catch(() => {}); };
  const change = () => (music || dice ? wake() : rest());
  const audible = () => dice && clatter && ctx.state === 'running';

  document.addEventListener('visibilitychange', () => (document.hidden ? rest() : wake()));
  for (const tap of ['touchend', 'click', 'keydown']) {
    document.addEventListener(tap, () => { if ((music || dice) && ctx?.state !== 'running') wake(); }, { passive: true, capture: true });
  }
  return {
    // `tapped`: switched by hand just now, so it can start at once, with a few notes to show that it works.
    allowMusic(value, tapped) {
      music = value;
      if (tapped) change();
      if (tapped && music && tune === 'trench') tunes.trench?.notes(ctx.currentTime + 0.3);
    },
    // `trench` or `battle`: see battle.js.
    setTune(value, tapped) {
      tune = value;
      if (music) this.allowMusic(true, tapped);
    },
    // From 0 to 1, as the hand feels it: half way sounds half as loud.
    setVolume(value) {
      volume = value ** 1.7;
      if (music) tunes[tune]?.out.gain.setTargetAtTime(LOUD * volume, ctx.currentTime, 0.05);
    },
    // Here the dice themselves show it: `skin` is what they are made of.
    allowDice(value, tapped, skin) {
      dice = value;
      wanted = skin;
      if (tapped) change();
      if (tapped && dice) clatter?.sample(skin);
    },
    land(skin, count) { if (audible()) clatter.land(skin, count); },
    // Two dice falling, to hear what they are like before a roll. Nothing while the sounds are off.
    sample(skin) { if (dice) clatter?.sample(skin); },
    shake: (skin) => (audible() ? clatter.shake(skin) : () => {}),
    // Works out the sound of these dice before they are thrown.
    ready(skin) { wanted = skin; if (clatter && dice) clatter.ready(skin); },
    // `event` is one of CALLS.
    async say(event) {
      if (!dice || !ctx) return;
      const asked = performance.now();
      if (ctx.state !== 'running') await ctx.resume().catch(() => {});
      const buffer = await next[event]?.buffer;
      if (next[event]) prepare(event);
      if (!buffer || !audible() || performance.now() - asked > LATE) return;
      speaking?.stop(); // one voice
      speaking = ctx.createBufferSource();
      speaking.buffer = buffer;
      speaking.connect(ctx.destination);
      speaking.start();
      if (!gate) return;
      const now = ctx.currentTime, back = now + Math.max(0.6, buffer.duration - 0.9); // the echo may mix with it
      gate.gain.cancelScheduledValues(now);
      gate.gain.setTargetAtTime(HUSH, now, 0.05);
      gate.gain.setTargetAtTime(1, back, 0.45);
    },
  };
}
