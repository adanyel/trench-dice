// The animated scene: looking along a trench towards a burning horizon.
// A canvas paints the trench and the ruins once; a shader adds sky, fire and firelight every frame.

const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, burn, rise, horizon, middle, heat, blast, tinge, dim;
uniform vec3 tint;
uniform sampler2D trench, ruins;
uniform vec4 frame; // where the photograph sits on the screen: left, top, width, height

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    a *= .5;
  }
  return v;
}

// One tongue-shaped layer of flame. Returns 0 outside, 1 at the core.
float flame(vec2 q, float base, float tall, float scale, float shift) {
  float y = (base - q.y) / tall;
  float sway = (fbm(vec2(q.x * scale * .5 + shift, q.y * scale * .4 + burn * .7)) - .5) * .12 * max(y, 0.);
  float n = fbm(vec2((q.x + sway) * scale + shift, q.y * scale * .55 + burn * 1.5));
  float patch = .45 + .75 * noise(vec2(q.x * scale * .28 + shift, burn * .12));
  return smoothstep(-.12, .0, y) * clamp(n * 1.7 * patch - y * .95 + .12, 0., 1.);
}
vec3 fireColour(float f) {
  vec3 c = vec3(1.15, .16, .02) * smoothstep(.02, .3, f);
  c += vec3(.75, .55, .06) * smoothstep(.22, .58, f);
  c += vec3(.3, .45, .4) * smoothstep(.55, .95, f);
  return c;
}

float embers(vec2 q) {
  float sum = 0.;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float scale = 7. + k * 5.;
    vec2 p = q * scale;
    p.y += rise * (1.5 + k * .55);
    p.x += sin(p.y * .55 + k * 2.1 + time * .35) * .55;
    vec2 cell = floor(p);
    float h = hash(cell + k * 17.);
    vec2 centre = vec2(.25 + .5 * hash(cell + 3.1), .25 + .5 * hash(cell + 8.7));
    float d = length((fract(p) - centre) * vec2(1., .65));
    float lit = step(1. - .16 - .1 * heat - .4 * blast, h);
    sum += lit * smoothstep(.1, .0, d) * (.45 + .55 * sin(time * 7. * h + h * 40.));
  }
  return max(sum, 0.);
}

void main() {
  vec2 p = gl_FragCoord.xy / size;
  p.y = 1. - p.y;
  float wide = size.x / size.y;
  vec2 q = vec2((p.x - middle) * wide, p.y);
  float up = clamp(1. - p.y / horizon, 0., 1.);
  float flicker = .86 + .14 * noise(vec2(burn * 2.4, 1.)) + .12 * noise(vec2(burn * 6., 9.));
  float glow = flicker * (1. + .45 * heat + 1.7 * blast);

#if defined(PHOTO) && !defined(BARE)
  // light.jpg: the trench lit by the fire. shape.jpg: red = night light, green = anything solid, blue = trench only.
  vec2 at = (p - frame.xy) / frame.zw;
  vec3 shape = at.y < 0. ? vec3(0.) : texture2D(ruins, at).rgb;
  vec3 seen = pow(texture2D(trench, at).rgb, vec3(2.2)) * glow * 1.15
    + pow(shape.r, 2.2) * vec3(.62, .7, .9);
  seen = -log(1. - min(pow(seen, vec3(.4545)), .97)) / 1.25; // undoes the final exposure
#endif

  // Sky: rolling smoke lit from below.
  vec2 s = q * vec2(3.2, 6.4) + vec2(time * .03, time * .035);
  float bend = fbm(s * .8 + time * .02);
  float smoke = fbm(s + bend * 1.9);
  vec3 col = mix(vec3(1.05, .34, .07), vec3(.3, .04, .03), smoothstep(0., .8, up));
  col *= .7 + .35 * glow;
  float thick = smoothstep(.4, .6, smoke + up * .04 - .04 * heat);
  col = mix(col, vec3(.045, .016, .022) + vec3(.09, .02, .008) * (1. - up) * glow, thick * .93);
  float folds = fbm(s * 2.3 + vec2(bend * 2.2, -time * .05));
  col += vec3(.85, .17, .06) * smoothstep(.44, .74, folds) * (.35 + .65 * thick) * (.5 + .5 * (1. - up)) * glow;
  float lining = smoothstep(.36, .45, smoke) * (1. - smoothstep(.45, .55, smoke));
  col += vec3(.75, .2, .04) * lining * pow(1. - up, 1.1) * .6 * glow;

#ifdef NIGHT
  // The sky again, in the cold: a moon behind torn clouds.
  vec2 moon = q - vec2(-.13, horizon * .5);
  float reach = length(moon), veil = smoothstep(.34, .66, smoke);
  col = mix(vec3(.13, .2, .17), vec3(.012, .022, .032), smoothstep(0., .9, up));
  col += vec3(.2, .27, .24) * veil * (.18 + .6 * exp(-reach * 7.));
  col += vec3(.8, .92, .82) * smoothstep(.052, .048, reach) * (.8 + .35 * noise(moon * 55.)) * (1. - .75 * veil);
  col += vec3(.3, .42, .36) * exp(-reach * 11.) * (.75 + .25 * heat);
#endif
#ifdef PHOTO
  col = mix(vec3(dot(col, vec3(.35, .5, .15))), col, .74) * vec3(.74, .72, .78);
#endif

  // Distant guns, now and then.
  float beat = time / 2.7, shot = floor(beat);
  float flash = exp(-fract(beat) * 11.) * step(.45, hash(vec2(shot, 4.)));
  vec2 gun = vec2((hash(vec2(shot, 9.)) - .5) * wide, horizon - .05);
#ifdef NIGHT
  flash *= .4;
#endif
  col += vec3(1., .62, .32) * flash * exp(-length((q - gun) * vec2(1., 1.5)) * 8.) * 1.1;
  col += vec3(1.2, .55, .18) * blast * exp(-length(q - vec2(0., horizon)) * 4.2);

#ifndef NIGHT
#ifdef BARE
  float edge = (fbm(vec2(q.x * 5., 2.)) - .5) * .05; // no trench to hide where the fire starts, so it is not a straight line
#else
  float edge = 0.;
#endif
  // Fire behind the ruins, the ruins, then fire in front of them.
  col += fireColour(flame(q, horizon + .015 + edge, .15 + .06 * heat + .15 * blast, 11., 3.)) * .75;
#endif
#ifdef BARE
  float r = 0.;
#elif defined(PHOTO)
  float r = clamp(shape.g - shape.b, 0., 1.);
#else
  float r = texture2D(ruins, p).a;
#endif
  col = mix(col, vec3(.05, .014, .012) + col * .13 * (1. - up), r);
#ifndef NIGHT
  col += fireColour(flame(q, horizon + .03 + edge, .085 + .06 * heat + .13 * blast, 17., 40.));
#endif

#ifdef BARE
  float solid = 0.;
#elif defined(PHOTO)
  col = mix(col, seen, shape.b);
  float solid = shape.b;
#else
  // Trench, lit by the fire at its far end.
  vec4 t = texture2D(trench, p);
  vec3 wood = t.a > 0. ? t.rgb / t.a : vec3(0.);
  float far = length((q - vec2(0., horizon)) * vec2(1.25, 1.));
  vec3 light = vec3(1.5, .6, .24) * glow * (exp(-far * 7.) * 2.1 + .2 * exp(-far * 2.2));
  light += vec3(.13, .085, .09);
#ifdef NIGHT
  light = vec3(.17, .23, .22) + vec3(.35, .45, .3) * exp(-far * 5.) + vec3(1., .6, .3) * blast * exp(-far * 5.);
#endif
  wood = pow(wood, vec3(1.35)) * 1.25; // deepen the gaps between planks
  col = mix(col, wood * light * 1.5, t.a);
  float solid = t.a;
#endif

#ifdef NIGHT
  // Gas that rolls towards the player: thick in the distance and along the ground, thin where the dice are.
  vec2 g = vec2(q.x * 2.6 / (.35 + abs(p.y - horizon) * 1.6), log(.05 + abs(p.y - horizon)) * 1.7) + vec2(time * .035, -time * .05);
  float roll = fbm(g + fbm(g * 1.4 + time * .03) * 1.3);
  float low = p.y - horizon;
  float bank = low < 0. ? exp(low * 9.) : .55 + .45 * exp(-low * 5.);
  float gas = clamp(bank * smoothstep(.22, .72, roll + .22 * exp(-abs(low) * 9.)) * (1. + .3 * heat), 0., .93);
  vec3 sick = mix(vec3(.1, .125, .075), vec3(.36, .42, .22), roll) * (.45 + .75 * exp(-abs(low) * 5.) + .25 * heat);
  col = mix(col, sick + vec3(1., .5, .2) * blast * exp(-length(q - vec2(0., horizon)) * 5.), gas);
#else
  float haze = exp(-abs(p.y - horizon) * 13.) * .22 * glow;
  col += vec3(.9, .3, .07) * haze * (1. - .55 * solid);
  col += vec3(1.5, .62, .16) * embers(q) * (.55 + .5 * blast);
#endif

#ifndef PHOTO
  col = mix(vec3(dot(col, vec3(.35, .5, .15))), col, .8) * vec3(.84, .82, .88);
#endif
#ifndef NIGHT
  if (dim < 1.) col *= vec3(1., .66, .5); // burning low: redder, not only darker
#endif
  // The light of the chosen dice, or the red of a Bloodbath.
  float grey = dot(col, vec3(.4, .45, .15));
  col = mix(col, tint * (grey + .025), tinge);
  col *= 1. - .5 * pow(abs(p.x - .5) * 2., 2.6);
  col = 1. - exp(-col * 1.25);
  col += (hash(gl_FragCoord.xy + fract(time)) - .5) * .035;
  if (dim < 1.) col = pow(col, vec3(1.3)) * dim;
  gl_FragColor = vec4(col, 1.);
}`;

/* Painting the trench */

function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function layer(w, h, scale, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  paint(ctx);
  return canvas;
}

const shade = (r, g, b, k) => `rgb(${Math.min(255, r * k) | 0} ${Math.min(255, g * k) | 0} ${Math.min(255, b * k) | 0})`;

function poly(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function paintTrench(ctx, w, h, hy, cx) {
  const rnd = random(77);
  const reach = Math.min(w, 460);
  // Everything is placed by depth: d is 1 near the viewer and close to 0 at the horizon.
  const at = (side, d, x, y) => [cx + side * d * x * reach, hy + d * y * reach];
  const TOP = -0.5, FOOT = 0.72, WALL = 0.72, FLOOR = 0.86;
  const depths = [];
  for (let d = 0.075; d < 3.4; d *= 1.3) depths.push(d);

  // Floor
  const near = depths.at(-1);
  poly(ctx, [at(-1, 0.075, FLOOR, FOOT), at(1, 0.075, FLOOR, FOOT), at(1, near, FLOOR, FOOT), at(-1, near, FLOOR, FOOT)], shade(66, 48, 40, 1));
  for (let i = 0; i < 1300; i++) {
    const d = 0.09 + rnd() ** 2 * 3;
    const [x, y] = at(rnd() < 0.5 ? -1 : 1, d, rnd() * FLOOR, FOOT);
    ctx.fillStyle = shade(70, 52, 42, 0.35 + rnd() * 1.1);
    ctx.globalAlpha = 0.5;
    ctx.fillRect(x, y, d * (10 + rnd() * 34), Math.max(0.7, d * (1 + rnd() * 4)));
  }
  ctx.globalAlpha = 1;

  // Duckboards
  for (const side of [-1, 1]) {
    poly(ctx, [at(side, 0.075, 0.27, FOOT), at(side, 0.075, 0.33, FOOT), at(side, near, 0.33, FOOT), at(side, near, 0.27, FOOT)], shade(60, 42, 30, 0.7));
  }
  for (let d = 0.08; d < near; d *= 1.085) {
    const e = d * 1.052, tilt = (rnd() - 0.5) * 0.02, k = 0.75 + rnd() * 0.7;
    const a = at(-1, d, 0.42 + rnd() * 0.03, FOOT + tilt), b = at(1, d, 0.42 + rnd() * 0.03, FOOT - tilt);
    const c = at(1, e, 0.42, FOOT - tilt), f = at(-1, e, 0.42, FOOT + tilt);
    poly(ctx, [[a[0], a[1] + d * 9], [b[0], b[1] + d * 9], [c[0], c[1] + d * 9], [f[0], f[1] + d * 9]], '#120b09');
    poly(ctx, [a, b, c, f], shade(108, 82, 64, k * 0.85));
    ctx.strokeStyle = shade(165, 128, 98, k * 0.85);
    ctx.lineWidth = Math.max(0.5, d * 1.6);
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
  }

  // Walls: planks, then posts, then sandbags along the top
  const ROWS = 7;
  for (const side of [-1, 1]) {
    for (let i = 0; i < depths.length - 1; i++) {
      const d = depths[i], e = depths[i + 1];
      poly(ctx, [at(side, d, WALL, TOP), at(side, e, WALL, TOP), at(side, e, FLOOR, FOOT + 0.03), at(side, d, FLOOR, FOOT + 0.03)], '#0c0706');
      for (let r = 0; r < ROWS; r++) {
        const a = r / ROWS, b = (r + 0.9 - rnd() * 0.05) / ROWS;
        const X = (v) => WALL + (FLOOR - WALL) * v, Y = (v) => TOP + (FOOT - TOP) * v;
        if (rnd() < 0.05) continue;
        const k = 0.5 + rnd() * 0.6 + 0.25 * (1 - a), sag = (rnd() - 0.5) * 0.02;
        poly(ctx, [at(side, d, X(a), Y(a) + sag), at(side, e, X(a), Y(a)), at(side, e, X(b), Y(b)), at(side, d, X(b), Y(b) + sag)], shade(104, 80, 64, k));
        for (let g = 0; g < 7; g++) {
          const v = a + (b - a) * (0.15 + rnd() * 0.7), m = d + (e - d) * rnd() * 0.6, n = m + (e - m) * (0.3 + rnd() * 0.7);
          ctx.strokeStyle = shade(112, 80, 58, k * (rnd() < 0.6 ? 0.55 : 1.35));
          ctx.lineWidth = Math.max(0.4, d * 1.3);
          ctx.beginPath(); ctx.moveTo(...at(side, m, X(v), Y(v))); ctx.lineTo(...at(side, n, X(v), Y(v))); ctx.stroke();
        }
      }
      const post = d * 1.09;
      poly(ctx, [at(side, d, WALL - 0.02, TOP - 0.05), at(side, post, WALL - 0.03, TOP - 0.05), at(side, post, FLOOR - 0.03, FOOT + 0.04), at(side, d, FLOOR - 0.02, FOOT + 0.04)], shade(118, 90, 70, 0.7 + rnd() * 0.4));
    }
    for (const [row, lift] of [[0, 0], [1, 0.07], [2, 0.14]]) {
      for (let d = 0.078 * 1.06 ** row; d < near; d *= 1.13) {
        const [x, y] = at(side, d, WALL + 0.05 + row * 0.015, TOP - 0.03 - lift);
        const bw = d * reach * (0.1 + rnd() * 0.02), bh = d * reach * 0.078, k = 0.55 + rnd() * 0.45;
        ctx.save();
        ctx.translate(x, y);
        ctx.transform(1, -side * 0.42 + (rnd() - 0.5) * 0.16, 0, 1, 0, 0);
        const fill = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
        fill.addColorStop(0, shade(158, 130, 102, k));
        fill.addColorStop(0.45, shade(112, 90, 70, k));
        fill.addColorStop(1, shade(34, 24, 20, k));
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh * 0.42);
        ctx.fill();
        ctx.strokeStyle = 'rgb(16 9 8 / 0.55)';
        ctx.lineWidth = Math.max(0.4, d * 1.2);
        ctx.beginPath(); ctx.moveTo(-bw * 0.36, -bh * 0.3); ctx.lineTo(-bw * 0.33, bh * 0.35); ctx.stroke();
        ctx.restore();
      }
    }
    // Barbed wire stakes above the bags
    let last = null;
    for (let d = 0.11; d < near; d *= 1.5) {
      const lean = (rnd() - 0.5) * 0.1;
      const foot = at(side, d, WALL + 0.12, TOP - 0.08), tip = at(side, d, WALL + 0.12 + lean, TOP - 0.5);
      ctx.strokeStyle = '#1b100d';
      ctx.lineWidth = d * 9;
      ctx.beginPath(); ctx.moveTo(...foot); ctx.lineTo(...tip); ctx.stroke();
      if (last) {
        for (const v of [0.35, 0.62, 0.9]) {
          const mix = (p, q) => [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v];
          const a = mix(last.foot, last.tip), b = mix(foot, tip);
          ctx.lineWidth = Math.max(0.6, d * 1.6);
          ctx.beginPath(); ctx.moveTo(...a);
          ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + d * 16, ...b); ctx.stroke();
          for (let u = 0.15; u < 1; u += 0.17) {
            const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u + d * 32 * u * (1 - u), z = d * 6 * (0.4 + u * 0.6);
            ctx.beginPath(); ctx.moveTo(x - z, y - z); ctx.lineTo(x + z, y + z); ctx.moveTo(x + z, y - z); ctx.lineTo(x - z, y + z); ctx.stroke();
          }
        }
      }
      last = { foot, tip };
    }
  }

  // Loose brushwork, only where something is already painted
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * w, y = hy - 0.35 * h + rnd() * (h * 1.35 - hy), l = 4 + rnd() * 26;
    ctx.strokeStyle = rnd() < 0.55 ? 'rgb(10 5 5)' : 'rgb(205 150 105)';
    ctx.globalAlpha = 0.05 + rnd() * 0.12;
    ctx.lineWidth = 0.6 + rnd() * 3;
    const a = Math.atan2(y - hy, x - cx) + (rnd() - 0.5) * 0.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // Soldiers heading out of the trench
  const soldier = (x, d, lean) => {
    const [sx, sy] = [cx + x * d * reach, hy + d * FOOT * reach], k = d * reach / 100;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(lean);
    ctx.scale(k, k);
    ctx.fillStyle = ctx.strokeStyle = '#080404';
    ctx.beginPath(); // greatcoat
    ctx.moveTo(-13, -4); ctx.lineTo(-15, -40); ctx.lineTo(-13, -72); ctx.quadraticCurveTo(0, -82, 13, -72);
    ctx.lineTo(15, -40); ctx.lineTo(17, -6); ctx.lineTo(4, -12); ctx.lineTo(3, 0); ctx.lineTo(-4, 0); ctx.lineTo(-3, -10);
    ctx.fill();
    ctx.fillRect(-10, -8, 7, 9); ctx.fillRect(4, -8, 7, 9);
    ctx.beginPath(); ctx.arc(0, -86, 8, 0, 7); ctx.fill(); // head
    ctx.beginPath(); ctx.ellipse(0, -90, 14, 4, 0, 0, 7); ctx.fill(); // brimmed helmet
    ctx.beginPath(); ctx.ellipse(0, -92, 9, 7, 0, Math.PI, 0); ctx.fill();
    ctx.lineWidth = 3.4; // rifle and bayonet
    ctx.beginPath(); ctx.moveTo(18, -34); ctx.lineTo(9, -104); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(9, -104); ctx.lineTo(6, -126); ctx.stroke();
    ctx.restore();
  };
  soldier(0.02, 0.092, 0.02);
  soldier(0.34, 0.115, -0.04);
  soldier(-0.3, 0.15, 0.03);
}

function paintRuins(ctx, w, hy, cx) {
  const rnd = random(5);
  const u = Math.min(w, 460) / 390;
  const P = (points) => poly(ctx, points.map(([x, y]) => [cx + x * u, hy + y * u]), '#000');
  const cut = (draw) => { ctx.globalCompositeOperation = 'destination-out'; draw(); ctx.globalCompositeOperation = 'source-over'; };
  const arch = (x, y, a, b) => cut(() => {
    ctx.beginPath();
    ctx.moveTo(cx + (x - a) * u, hy + y * u);
    ctx.lineTo(cx + (x - a) * u, hy + (y - b * 0.55) * u);
    ctx.quadraticCurveTo(cx + (x - a) * u, hy + (y - b * 0.85) * u, cx + x * u, hy + (y - b) * u);
    ctx.quadraticCurveTo(cx + (x + a) * u, hy + (y - b * 0.85) * u, cx + (x + a) * u, hy + (y - b * 0.55) * u);
    ctx.lineTo(cx + (x + a) * u, hy + y * u);
    ctx.fill();
  });

  // Low rubble along the whole horizon
  const line = [[-w, 40]];
  for (let x = -w / u; x < w / u; x += 7) line.push([x, -4 - rnd() * 11]);
  line.push([w, 40]);
  P(line);

  // A shelled cathedral: one whole tower, one broken, a nave with open windows
  P([[-62, 6], [-62, -74], [-65, -78], [-59, -82], [-55, -104], [-46, -142], [-37, -104], [-33, -82], [-27, -78], [-30, -74], [-30, 6]]);
  P([[-47.5, -136], [-47.5, -156], [-52, -156], [-52, -159], [-47.5, -159], [-47.5, -166], [-44.5, -166], [-44.5, -159], [-40, -159], [-40, -156], [-44.5, -156], [-44.5, -136]]);
  P([[-32, 6], [-32, -58], [-12, -76], [4, -60], [14, -56], [14, 6]]);
  P([[12, 6], [12, -72], [17, -88], [20, -80], [25, -97], [29, -78], [35, -84], [40, -58], [43, -61], [44, 6]]);
  P([[42, 6], [42, -30], [52, -36], [60, -22], [72, -28], [78, -12], [92, -14], [96, 6]]);
  for (const x of [-52, -40]) arch(x, -48, 3, 22);
  arch(-46, -84, 3.2, 16);
  arch(22, -44, 3, 22); arch(34, -40, 3, 20);
  arch(-9, -2, 6, 26);
  arch(56, -6, 3, 14); arch(68, -5, 3, 12);
  cut(() => { ctx.beginPath(); ctx.arc(cx - 9 * u, hy - 46 * u, 8 * u, 0, 7); ctx.fill(); });
  ctx.lineWidth = 1.4 * u;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + (-9 + 8 * Math.cos(a)) * u, hy + (-46 + 8 * Math.sin(a)) * u);
    ctx.lineTo(cx + (-9 - 8 * Math.cos(a)) * u, hy + (-46 - 8 * Math.sin(a)) * u);
    ctx.stroke();
  }

  // Grave crosses and dead trees either side
  for (const [x, s, tilt] of [[-128, 1, -0.12], [-108, 0.7, 0.1], [118, 0.8, 0.14], [138, 1.1, -0.08], [-168, 1.3, 0.09], [172, 1.2, 0.1]]) {
    ctx.save();
    ctx.translate(cx + x * u, hy); ctx.rotate(tilt); ctx.scale(s * u, s * u);
    ctx.fillRect(-2, -46, 4, 54); ctx.fillRect(-13, -36, 26, 4);
    ctx.restore();
  }
  const branch = (x, y, a, l, t) => {
    if (l < 5) return;
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
    ctx.lineWidth = t; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
    branch(x2, y2, a - 0.25 - rnd() * 0.5, l * (0.55 + rnd() * 0.2), t * 0.62);
    branch(x2, y2, a + 0.2 + rnd() * 0.6, l * (0.5 + rnd() * 0.25), t * 0.62);
  };
  branch(cx - 88 * u, hy + 4, -1.65, 34 * u, 4.5 * u);
  branch(cx + 104 * u, hy + 4, -1.45, 40 * u, 5 * u);
}

/* Running it */

// `photos` holds the addresses of the two pictures rendered by assets/trench.py; without it the trench is painted.
// `bare`: only the sky and the fire. `night`: moon and gas in place of the fire.
export function createFire(canvas, { photos, bare, night }) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const compile = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, (photos || bare ? '#define PHOTO\n' : '') + (bare ? '#define BARE\n' : '') + (night ? '#define NIGHT\n' : '') + FRAGMENT));
  } catch (error) {
    console.warn('Animated scene unavailable:', error);
    return null;
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);

  const uniform = {};
  for (const name of ['size', 'time', 'burn', 'rise', 'horizon', 'middle', 'heat', 'blast', 'tinge', 'tint', 'trench', 'ruins', 'frame', 'dim']) {
    uniform[name] = gl.getUniformLocation(program, name);
  }
  const textures = [gl.createTexture(), gl.createTexture()];
  const upload = (unit, image) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) {
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
  };

  photos?.forEach((address, unit) => {
    const image = new Image();
    image.onload = () => {
      if (gl.isContextLost()) return; // the theme changed meanwhile
      upload(unit, image);
      if (w) draw();
    };
    image.src = address;
  });

  let w = 0, h = 0, horizon = 0.4, middle = 0.5;
  let quality = photos || bare ? 1.75 : 1.25, slow = 0, touched = 0;
  let place = [0, 0, 1, 1];
  let dim = 1;
  let time = 20, burn = 20, rise = 0;
  let heat = 0, heatGoal = 0, blast = 0, tinge = 0, tingeGoal = 0;
  let tint = [1, 1, 1], tintGoal = tint;
  let frame = 0, before = 0;

  const resize = () => {
    canvas.width = Math.round(w * quality);
    canvas.height = Math.round(h * quality);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const draw = () => {
    gl.uniform2f(uniform.size, canvas.width, canvas.height);
    gl.uniform1f(uniform.time, time);
    gl.uniform1f(uniform.burn, burn);
    gl.uniform1f(uniform.rise, rise);
    gl.uniform1f(uniform.horizon, horizon);
    gl.uniform1f(uniform.middle, middle);
    gl.uniform1f(uniform.heat, heat);
    gl.uniform1f(uniform.blast, blast);
    gl.uniform1f(uniform.tinge, tinge);
    gl.uniform3f(uniform.tint, ...tint);
    gl.uniform4f(uniform.frame, ...place);
    gl.uniform1f(uniform.dim, dim);
    gl.uniform1i(uniform.trench, 0);
    gl.uniform1i(uniform.ruins, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const passed = now - before;
    // About 30 pictures a second are enough while something happens, 20 for a fire that only burns: it spares the battery.
    const calm = now - touched > 4000 && blast < 0.02 && Math.abs(heatGoal - heat) < 0.02 && Math.abs(tingeGoal - tinge) < 0.02;
    if (passed < (calm ? 46 : 30)) return;
    before = now;
    // On a slow phone, draw fewer pixels rather than fewer pictures.
    slow = passed > (calm ? 75 : 55) && passed < 500 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 12 && quality > 0.5) { quality *= 0.75; slow = 0; resize(); }

    const dt = Math.min(passed, 100) / 1000;
    heat += (heatGoal - heat) * Math.min(1, dt * 4);
    const ease = Math.min(1, dt * 7);
    tinge += (tingeGoal - tinge) * ease;
    tint = tint.map((v, i) => v + (tintGoal[i] - v) * ease);
    blast *= Math.exp(-dt * 2.6);
    time += dt;
    burn += dt * (1 + 0.5 * heat + 1.2 * blast);
    rise += dt * (0.55 + 0.4 * heat + 2.6 * blast);
    draw();
  };

  return {
    // How much of the light is left when the fire is only a backdrop.
    shade(light) { dim = light; },
    layout(width, height, horizonY, centreX, room) {
      if (!width || !height) return;
      w = width; h = height; horizon = horizonY / height; middle = centreX / width;
      resize();
      if (photos) {
        // The picture is twice as tall as wide, with its horizon 42% of the way down.
        const wide = Math.max(room, (h - horizonY) / 1.16) * 1.02;
        place = [(centreX - wide / 2) / w, (horizonY - 0.84 * wide) / h, wide / w, (2 * wide) / h];
      } else if (!bare) {
        const detail = Math.min(2, devicePixelRatio || 1);
        upload(0, layer(w, h, detail, (ctx) => paintTrench(ctx, w, h, horizonY, centreX)));
        upload(1, layer(w, h, detail, (ctx) => paintRuins(ctx, w, horizonY, centreX)));
      }
      draw();
    },
    // -1 to 1: penalty dice choke the fire, bonus dice feed it.
    heat(value) { heatGoal = value; touched = performance.now(); if (!frame) { heat = value; draw(); } },
    // light: how strongly each of red, green and blue comes through; amount: 0 leaves the scene as it is.
    tint(light, amount) {
      tingeGoal = amount;
      if (amount) tintGoal = light;
      if (tinge < 0.02) tint = tintGoal; // nothing showing yet: no need to pass through other colours
      if (!frame) { tinge = amount; tint = tintGoal; draw(); }
    },
    blast() { if (frame) blast = 1; },
    play() { if (!frame) { before = performance.now(); frame = requestAnimationFrame(tick); } },
    pause() { cancelAnimationFrame(frame); frame = 0; },
    destroy() { this.pause(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
