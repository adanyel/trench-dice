// What the dice and the Bloodbath button give off: running blood, smoke, sparks and glints.
// Drawn on two transparent canvases, one over the dice and one over the button. Nothing here changes a roll.

const rnd = (low, high) => low + Math.random() * (high - low);
const TAU = Math.PI * 2;

// What each kind of dice does while it lies still (`rest`, how often per second and die) and when it lands (`burst`).
const HABITS = {
  bone: { burst: { smoke: 3, colour: '#b9a684' } },
  bones: { burst: { smoke: 3, colour: '#b9a684' } },
  flesh: { colour: '#5a1210', burst: { blood: 5 } },
  blood: { bleeds: true, rest: { smoke: 0.25 }, colour: '#7d1410', burst: { blood: 9 } },
  deadly: { rest: { smoke: 0.9, glint: 0.1 }, colour: '#93a5a1', burst: { spark: 5, smoke: 3 } },
  iron: { rest: { glint: 0.1 }, burst: { spark: 6 } },
  brass: { rest: { glint: 0.16 }, burst: { spark: 6 } },
  obsidian: { rest: { smoke: 0.9, glint: 0.08 }, colour: '#6d6a92', burst: { smoke: 4 } },
  marble: { rest: { glint: 0.06 }, colour: '#d8cfc0', burst: { smoke: 4 } },
  plague: { rest: { smoke: 1.3, bubble: 0.7 }, colour: '#93b32f', burst: { smoke: 5 } },
  lapis: { rest: { glint: 0.2 }, colour: '#5f8df0', burst: { smoke: 2, glint: 1 } },
  ember: { rest: { smoke: 1, spark: 0.9 }, colour: '#8d7a70', burst: { spark: 9, smoke: 3 } },
  trench: { colour: '#6f5f4a', burst: { smoke: 5 } },
  relic: { rest: { smoke: 0.3 }, colour: '#cbb48a', burst: { smoke: 3 } },
  sultan: { rest: { glint: 0.16 }, colour: '#6fb0b8', burst: { smoke: 2, glint: 1 } },
  spikes: { rest: { glint: 0.1, smoke: 0.4 }, colour: '#6b4a44', burst: { spark: 6 } },
  serpent: { rest: { smoke: 0.7, glint: 0.08 }, colour: '#5f8f52', burst: { smoke: 4 } },
  thorns: { colour: '#7a1a14', burst: { blood: 4, smoke: 2 } },
  fangs: { colour: '#7a1a18', burst: { blood: 6 } },
  plain: {},
};

const puffs = new Map();
// A soft, uneven cloud, painted once for each colour.
function puff(colour) {
  if (puffs.has(colour)) return puffs.get(colour);
  const picture = Object.assign(document.createElement('canvas'), { width: 96, height: 96 });
  const ctx = picture.getContext('2d');
  for (let i = 0; i < 9; i++) {
    const a = rnd(0, TAU), far = rnd(0, 20), r = rnd(14, 26);
    const x = 48 + Math.cos(a) * far, y = 48 + Math.sin(a) * far;
    const soft = ctx.createRadialGradient(x, y, 0, x, y, r);
    soft.addColorStop(0, `${colour}80`);
    soft.addColorStop(1, `${colour}00`);
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, 96, 96);
  }
  puffs.set(colour, picture);
  return picture;
}

function wet(ctx, top, bottom) {
  const fill = ctx.createLinearGradient(0, top, 0, bottom + 1);
  fill.addColorStop(0, '#7d0a06');
  fill.addColorStop(0.55, '#a30f09');
  fill.addColorStop(1, '#d21d12');
  return fill;
}

function shine(ctx, x, y, r) {
  ctx.fillStyle = 'rgb(255 205 190 / 0.6)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y - r * 0.2, r * 0.2, r * 0.38, 0.3, 0, TAU);
  ctx.fill();
}

// Blood hanging from an edge: wide where it leaves it, thin in the middle, round at the end.
function hang(ctx, { x, y, w, long }) {
  const r = w / 2, neck = Math.max(0.8, r * (1 - Math.min(0.62, long / 60))), end = y + long;
  ctx.fillStyle = wet(ctx, y, end + r);
  ctx.beginPath();
  ctx.moveTo(x - w * 1.5, y - 1.5);
  ctx.quadraticCurveTo(x - neck, y, x - neck, y + long * 0.42);
  ctx.quadraticCurveTo(x - neck, end - r, x - r, end);
  ctx.arc(x, end, r, Math.PI, 0, true);
  ctx.quadraticCurveTo(x + neck, end - r, x + neck, y + long * 0.42);
  ctx.quadraticCurveTo(x + neck, y, x + w * 1.5, y - 1.5);
  ctx.fill();
  if (long > w) shine(ctx, x, end, r);
}

function fall(ctx, { x, y, r, speed }, alpha) {
  const tail = r * (1.6 + Math.min(2.2, speed / 260));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = wet(ctx, y - tail, y + r);
  ctx.beginPath();
  ctx.moveTo(x, y - tail);
  ctx.quadraticCurveTo(x + r, y - r * 0.7, x + r, y);
  ctx.arc(x, y, r, 0, Math.PI);
  ctx.quadraticCurveTo(x - r, y - r * 0.7, x, y - tail);
  ctx.fill();
  shine(ctx, x, y, r);
  ctx.globalAlpha = 1;
}

// The wet rim the drips hang from: a thin line that swells where each of them starts.
function rim(ctx, from, to, thick) {
  const [x0, y0] = from, [x1, y1] = to, steps = 14;
  const soak = ctx.createLinearGradient(0, Math.min(y0, y1) - thick * 2.4, 0, Math.max(y0, y1));
  soak.addColorStop(0, 'rgb(125 10 6 / 0)');
  soak.addColorStop(1, 'rgb(125 10 6)');
  ctx.fillStyle = soak;
  ctx.beginPath();
  ctx.moveTo(x0, y0 - thick * 2.4);
  ctx.lineTo(x1, y1 - thick * 2.4);
  for (let i = steps; i >= 0; i--) {
    const t = i / steps, ends = Math.min(1, t * 6, (1 - t) * 6);
    ctx.lineTo(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + thick * ends * (0.4 + 0.45 * Math.sin(i * 2.4 + x0)));
  }
  ctx.fill();
}

// One place along an edge where blood gathers, stretches, lets a drop go and starts again.
function createDrip(edge, along, scale) {
  const w = rnd(5.5, 9) * scale;
  return { edge, along, w, long: 0, most: rnd(14, 36) * scale, pace: rnd(0.16, 0.42), age: rnd(0, 0.9), rest: 0, shrink: 0 };
}

// Moves a drip on; returns the drop it lets go, if any.
function flow(drip, dt) {
  if (drip.rest > 0) { drip.rest -= dt; return null; }
  if (drip.shrink) {
    drip.long += (drip.most * 0.22 - drip.long) * Math.min(1, dt * 7);
    if (drip.long < drip.most * 0.26) { drip.shrink = 0; drip.age = 0.35; drip.rest = rnd(0.2, 2.4); }
    return null;
  }
  drip.age += dt * drip.pace;
  drip.long = drip.most * Math.min(1, drip.age ** 2.2); // slow to gather, then it runs
  if (drip.age < 1) return null;
  drip.shrink = 1;
  return { r: drip.w * 0.44, speed: 30 };
}

function createLayer(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0;
  return {
    ctx,
    size(width, height) {
      const scale = Math.min(2, devicePixelRatio || 1);
      if (w === width && h === height) return;
      [w, h] = [width, height];
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    },
    clear() { ctx.clearRect(0, 0, w, h); },
    get height() { return h; },
  };
}

export function createEffects(overDice, overButton) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dice = createLayer(overDice), button = createLayer(overButton);
  let habit = {}, boxes = [], drips = [], runs = [], bits = []; // over the dice
  let spill = [], drops = []; // under the button
  let edgeOfButton = null;
  let covered = false, off = false, frozen = false, frame = 0, last = 0, busy = 0;

  const corner = (box, fx, fy) => { // a point of a die, which lies slightly turned
    const a = (box.tilt * Math.PI) / 180, x = (fx - 0.5) * box.width, y = (fy - 0.5) * box.height;
    return [box.left + box.width / 2 + x * Math.cos(a) - y * Math.sin(a), box.top + box.height / 2 + x * Math.sin(a) + y * Math.cos(a)];
  };

  const make = {
    smoke(box, colour, strong) {
      const [x, y] = strong ? corner(box, rnd(0, 1), 1) : corner(box, rnd(0.1, 0.9), rnd(0, 0.12));
      const side = strong ? Math.sign(x - box.left - box.width / 2) * rnd(20, 60) : rnd(-7, 7);
      bits.push({ kind: 'smoke', x, y, vx: side, vy: strong ? rnd(-26, -8) : rnd(-34, -18), life: strong ? rnd(0.6, 1.1) : rnd(1.6, 2.8), age: 0, size: box.width * rnd(0.3, 0.5), grow: box.width * rnd(0.25, 0.5), spin: rnd(-0.7, 0.7), colour, strength: strong ? 0.8 : 0.9 });
    },
    spark(box, colour, strong) {
      const [x, y] = strong ? corner(box, rnd(0, 1), 1) : corner(box, rnd(0.05, 0.95), rnd(0, 0.2));
      const a = strong ? rnd(-2.8, -0.34) : rnd(-2, -1.1), speed = strong ? rnd(120, 300) : rnd(22, 60);
      bits.push({ kind: 'spark', x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, pull: strong ? 520 : -12, life: strong ? rnd(0.3, 0.7) : rnd(0.8, 1.7), age: 0, size: rnd(0.9, 1.9) });
    },
    glint(box) {
      const [x, y] = corner(box, Math.random() < 0.5 ? rnd(0.07, 0.2) : rnd(0.8, 0.93), Math.random() < 0.5 ? rnd(0.07, 0.2) : rnd(0.8, 0.93));
      bits.push({ kind: 'glint', x, y, vx: 0, vy: 0, life: rnd(0.5, 0.9), age: 0, size: box.width * rnd(0.12, 0.22) });
    },
    bubble(box) {
      const [x, y] = corner(box, rnd(0.1, 0.9), 0.03);
      bits.push({ kind: 'bubble', x, y, vx: rnd(-4, 4), vy: rnd(-20, -10), life: rnd(0.8, 1.6), age: 0, size: rnd(1.6, 3.6) });
    },
    blood(box) {
      const [x, y] = corner(box, rnd(0, 1), 0.95);
      const a = rnd(-2.9, -0.24), speed = rnd(70, 260);
      bits.push({ kind: 'blood', x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, pull: 760, life: rnd(0.45, 0.8), age: 0, size: rnd(1.2, 3.8) });
    },
  };

  const draw = {
    smoke(ctx, b, t) {
      ctx.globalAlpha = b.strength * Math.min(1, t * 5) * (1 - t);
      const size = b.size + b.grow * t * 2;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spin * b.age);
      ctx.drawImage(puff(b.colour), -size / 2, -size / 2, size, size);
      ctx.restore();
    },
    spark(ctx, b, t) {
      ctx.globalAlpha = 1 - t * t;
      ctx.strokeStyle = t < 0.35 ? '#ffe9b0' : '#ff8a2c';
      ctx.lineWidth = b.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03 + 0.1);
      ctx.stroke();
    },
    glint(ctx, b, t) {
      const r = b.size * Math.sin(t * Math.PI), thin = r * 0.09;
      ctx.globalAlpha = Math.sin(t * Math.PI);
      ctx.fillStyle = '#fff6df';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + 0.2, far = i % 2 ? thin : r;
        ctx.lineTo(b.x + Math.cos(a) * far, b.y + Math.sin(a) * far);
      }
      ctx.fill();
    },
    bubble(ctx, b, t) {
      ctx.globalAlpha = t < 0.85 ? 0.75 : 0;
      ctx.strokeStyle = '#c4db5c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.size * Math.min(1, t * 3), 0, TAU);
      ctx.stroke();
    },
    blood(ctx, b, t) { fall(ctx, { x: b.x, y: b.y, r: b.size, speed: 0 }, t < 0.7 ? 1 : (1 - t) / 0.3); },
  };

  // A bead of blood sliding down the face of a die between the pips, with the wet line it leaves behind.
  function drawRun(ctx, run) {
    const [x0, y0] = corner(run.box, run.along, 0.06), [x1, y1] = corner(run.box, run.along + run.lean, run.at);
    ctx.globalAlpha = Math.min(1, (1.25 - run.at) * 4) * 0.85;
    ctx.strokeStyle = 'rgb(70 4 2 / 0.7)';
    ctx.lineWidth = run.w * 0.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    fall(ctx, { x: x1, y: y1, r: run.w / 2, speed: 0 }, ctx.globalAlpha);
  }

  function paintDice(dt) {
    const { ctx } = dice;
    dice.clear();
    const { rest = {}, colour } = habit;
    for (const box of boxes) for (const [kind, rate] of Object.entries(rest)) if (Math.random() < rate * dt) make[kind](box, colour);

    for (const run of runs) {
      run.wait -= dt;
      if (run.wait > 0) continue;
      run.at += dt * run.pace * (0.35 + Math.abs(Math.sin(run.at * 9))); // it sticks, then slips
      if (run.at < 0.94) drawRun(ctx, run);
      else Object.assign(run, newRun(run.box), { wait: rnd(0.6, 3.5) });
    }
    if (drips.length) for (const box of boxes) rim(ctx, corner(box, 0.09, 0.985), corner(box, 0.91, 0.985), box.width * 0.045);
    for (const drip of drips) {
      const [x, y] = corner(drip.edge, drip.along, 0.985);
      const drop = flow(drip, dt);
      if (drop) bits.push({ kind: 'drop', x, y: y + drip.long, vx: 0, vy: drop.speed, pull: 620, life: rnd(0.5, 0.75), age: 0, size: drop.r });
      hang(ctx, { x, y, w: drip.w, long: drip.long });
    }
    bits = bits.filter((b) => (b.age += dt) < b.life);
    for (const b of bits) {
      b.vy += (b.pull ?? 0) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.kind === 'smoke') b.vx *= 1 - dt * 1.6;
      const t = b.age / b.life;
      if (b.kind === 'drop') fall(ctx, { x: b.x, y: b.y, r: b.size, speed: b.vy }, Math.min(1, (1 - t) * 3));
      else draw[b.kind](ctx, b, t);
    }
    ctx.globalAlpha = 1;
  }

  function paintButton(dt) {
    const { ctx, height } = button;
    button.clear();
    if (spill.length) rim(ctx, [edgeOfButton.left + 14, edgeOfButton.bottom], [edgeOfButton.left + edgeOfButton.width - 14, edgeOfButton.bottom], 3.5);
    for (const drip of spill) {
      const drop = flow(drip, dt);
      const x = edgeOfButton.left + drip.along * edgeOfButton.width, y = edgeOfButton.bottom;
      if (drop) drops.push({ x, y: y + drip.long, r: drop.r, speed: drop.speed });
      hang(ctx, { x, y, w: drip.w, long: drip.long });
    }
    drops = drops.filter((d) => d.y < height + 20);
    for (const d of drops) {
      d.speed += 620 * dt;
      d.y += d.speed * dt;
      fall(ctx, d, 1);
    }
  }

  const alive = () => boxes.length > 0 && (habit.rest || habit.bleeds) || bits.length > 0 || spill.length > 0 || drops.length > 0;

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < (now < busy ? 0 : 30)) return; // half the frames are enough while the dice lie still
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    paintDice(dt);
    paintButton(dt);
    if (!alive()) stop();
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function wake() {
    if (covered || off || calm.matches) {
      stop();
      bits = [];
      drops = [];
      dice.clear();
      button.clear();
    } else if (frozen) {
      stop();
    } else if (!frame && alive()) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  calm.addEventListener('change', wake);

  const newRun = (box) => ({ box, along: [0.12, 0.39, 0.61, 0.88][Math.floor(rnd(0, 4))] + rnd(-0.015, 0.015), lean: rnd(-0.015, 0.015), at: 0.06, pace: rnd(0.14, 0.34), w: Math.max(2.4, box.width * rnd(0.045, 0.075)), wait: rnd(0, 2.5) });

  return {
    // The dice lying on screen that still count. An empty list lets the last effects fade away.
    rest(skin, found, size) {
      dice.size(...size);
      habit = HABITS[skin] ?? {};
      boxes = found;
      const scale = (box) => Math.max(0.6, Math.min(1.1, box.width / 80));
      drips = habit.bleeds ? boxes.flatMap((box) => [rnd(0.16, 0.34), rnd(0.42, 0.6), rnd(0.68, 0.84)].slice(box.width < 50 ? 1 : 0)
        .map((along) => createDrip(box, along, scale(box)))) : [];
      runs = habit.bleeds ? boxes.map(newRun) : [];
      if (!alive()) dice.clear();
      wake();
    },
    // The moment the dice hit the table.
    burst(skin, found, size) {
      dice.size(...size);
      const { burst = {}, colour } = HABITS[skin] ?? {};
      const share = Math.min(1, 4 / found.length); // many dice give off less each
      for (const box of found) {
        for (const kind of ['smoke', 'spark', 'glint', 'blood']) {
          for (let i = 0; i < Math.ceil((burst[kind] ?? 0) * share); i++) make[kind](box, burst.colour ?? colour, true);
        }
      }
      busy = performance.now() + 1200;
      wake();
    },
    // `edge` is where the button ends, or null when there is no Bloodbath.
    bleed(edge, size) {
      if (!edge) {
        spill = [];
        if (!drops.length) button.clear();
        edgeOfButton = null;
        return;
      }
      button.size(...size);
      if (!edgeOfButton) {
        const places = [0.13, 0.22, 0.36, 0.47, 0.61, 0.73, 0.86];
        spill = places.map((at) => createDrip(null, at + rnd(-0.03, 0.03), 1.05));
      }
      edgeOfButton = edge;
      wake();
    },
    allow(value) {
      off = !value;
      wake();
    },
    // Stops on the picture of the moment.
    freeze(value) {
      frozen = value;
      wake();
    },
    cover(value) {
      covered = value;
      wake();
    },
  };
}
