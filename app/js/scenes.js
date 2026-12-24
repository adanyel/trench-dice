// Drawn backgrounds for the three still themes. Each is built for the measured screen,
// so the sun and the rose window sit exactly behind the total on any phone.

const f = (n) => Math.round(n * 10) / 10;
// Soot in the corners and film grain over every scene
const GRIME = `<defs>
  <radialGradient id="soot" cx=".5" cy=".4" r=".75"><stop offset=".45" stop-opacity="0"/><stop offset="1" stop-opacity=".78"/></radialGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -.7"/></filter>
  <filter id="stain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="5" seed="31"/><feColorMatrix values="0 0 0 0 .03  0 0 0 0 .02  0 0 0 0 .015  2.6 0 0 0 -1.25"/></filter>
</defs><rect width="100%" height="100%" filter="url(#stain)" opacity=".5"/><rect width="100%" height="100%" filter="url(#grain)" opacity=".3"/><rect width="100%" height="100%" fill="url(#soot)"/>`;
const svg = (w, h, body) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${GRIME}</svg>`;

export function noMansLand({ w, h, sky, halo, horizon }) {
  const { x, y } = halo;
  const r = halo.h / 2;
  let wire = '';
  for (const [y0, sag] of [[440, 16], [458, 13]]) {
    wire += `<path d="M-4 ${y0 - 6}Q8 ${y0 + 4} 19 ${y0}Q195 ${y0 + sag * 2} 371 ${y0 - 3}Q382 ${y0 + 3} 396 ${y0 - 8}"/>`;
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      const bx = (1 - t) ** 2 * 19 + 2 * t * (1 - t) * 195 + t * t * 371;
      const by = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * (y0 + sag * 2) + t * t * (y0 - 3);
      wire += `<path d="M${f(bx - 5)} ${f(by - 6)}l10 12M${f(bx + 5)} ${f(by - 6)}l-10 12"/>`;
    }
  }
  return svg(w, h, `
    <defs>
      <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120809"/><stop offset=".35" stop-color="#3f1510"/><stop offset=".68" stop-color="#7d3019"/><stop offset=".9" stop-color="#b8672c"/></linearGradient>
      <radialGradient id="sun"><stop offset="0" stop-color="#ecd3a0"/><stop offset=".75" stop-color="#d79c55"/><stop offset="1" stop-color="#a9552a"/></radialGradient>
      <radialGradient id="glow"><stop offset=".4" stop-color="#d9803a" stop-opacity=".5"/><stop offset="1" stop-color="#ffb050" stop-opacity="0"/></radialGradient>
      <filter id="cloud" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .021" numOctaves="4" seed="11"/><feColorMatrix values="0 0 0 0 .13  0 0 0 0 .04  0 0 0 0 .04  2.8 0 0 0 -1.05"/></filter>
      <filter id="soil" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5 .12" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .32  0 0 0 0 .22  1.5 0 0 0 -.72"/></filter>
    </defs>
    <rect width="${w}" height="${horizon + 20}" fill="url(#dusk)"/>
    <circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="url(#glow)"/>
    <rect width="${w}" height="${horizon}" filter="url(#cloud)"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="url(#sun)"/>
    <g transform="translate(0 ${horizon - 484}) scale(${sky.w / 390} 1)">
      <path fill="#4f1d13" d="M0 408l40-10 52 8 44-14 60 11 48-9 58 10 40-12 48 9v90H0z"/>
      <g fill="#2b0d09" stroke="#2b0d09"><path d="M0 436l54-9 60 8 70-11 66 10 72-9 68 9v60H0z"/>
        <g stroke-width="5" fill="none"><path d="M42 432l-5-56M22 391l31-4M92 432l3-40M81 402l25 2M322 428l-3-50M304 391l32-3"/><path stroke-width="6" d="M362 432l-6-104"/><path stroke-width="3" d="M359 382l-24-27M357 360l19-26M358 398l17-15M345 367l-15 1M356 330l-7-14"/></g></g>
      <path fill="#120908" d="M0 484l34-9 38 6 30-11 44 9 54-5 38 7 46-10 40 8 30-7 36 9v900H0z"/>
      <g fill="none" stroke="#160908" stroke-width="5"><path d="M14 494l7-62M378 494l-9-66"/></g>
      <g fill="none" stroke="#160908" stroke-width="2">${wire}</g>
    </g>
    <rect y="${horizon + 4}" width="${w}" height="${Math.max(0, h - horizon)}" filter="url(#soil)" opacity=".28"/>`);
}

export function stainedGlass({ w, h, sky, total, sideways }) {
  const cx = sideways ? total.x : sky.w / 2, cy = total.y;
  const inner = total.h * 0.62;
  const k = inner / 68;
  const sill = sky.h - 14;
  const wide = sideways ? 212 : Math.min(sky.w - 28, 420); // on its side, a narrow window with the total in it
  const l = cx - wide / 2, r = cx + wide / 2;
  const top = Math.max(6, cy - 152 * k);
  const shoulder = Math.min(cy + 92 * k, sill - 30);
  const arch = (m) => `M${f(l + m)} ${sill}V${f(shoulder)}C${f(l + m)} ${f(shoulder - (shoulder - top) * 0.48)} ${f(cx - wide * 0.27)} ${f(top + (shoulder - top) * 0.17 + m)} ${f(cx)} ${f(top + m * 1.1)}C${f(cx + wide * 0.27)} ${f(top + (shoulder - top) * 0.17 + m)} ${f(r - m)} ${f(shoulder - (shoulder - top) * 0.48)} ${f(r - m)} ${f(shoulder)}V${sill}z`;

  let seed = 9;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const glass = ['#131d42', '#1a2c5c', '#101836', '#470f18', '#5e141c', '#203765', '#2d0e1f'];
  let panes = '';
  for (let row = 0; row * 36 < sill + 72; row++) {
    for (let x = l - 24 + (row % 2) * 24; x < r + 48; x += 48) {
      panes += `<path d="M${f(x)} ${row * 36 - 56}l24 36-24 36-24-36z" fill="${glass[Math.floor(rnd() * glass.length)]}"/>`;
    }
  }
  const p = (radius, a) => `${f(cx + radius * k * Math.cos(a))} ${f(cy + radius * k * Math.sin(a))}`;
  let petals = '';
  const half = Math.PI / 12;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 - Math.PI / 2;
    petals += `<path class="petal" d="M${p(68, a - half)}L${p(98, a - half)}Q${p(136, a)} ${p(98, a + half)}L${p(68, a + half)}z" fill="${i % 2 ? '#8c1e22' : '#b47a22'}"/>`
      + `<path class="petal" d="M${p(122, a + half - 0.13)}L${p(104, a + half)}L${p(122, a + half + 0.13)}z" fill="#2c4a86"/>`;
  }
  return svg(w, h, `
    <defs>
      <clipPath id="window"><path d="${arch(14)}"/></clipPath>
      <radialGradient id="light" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${sky.h * 0.72}"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".5" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>
      <filter id="stone" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .5  0 0 0 0 .56  1.4 0 0 0 -.62"/></filter>
    </defs>
    <rect width="${w}" height="${h}" fill="#211e27"/><rect width="${w}" height="${h}" filter="url(#stone)" opacity=".3"/>
    <path d="${arch(0)}" fill="#4b4552" stroke="#6d6575" stroke-width="2"/>
    <g clip-path="url(#window)"><g stroke="#0d0b10" stroke-width="3">${panes}</g><rect width="${w}" height="${sky.h}" fill="url(#light)"/></g>
    <path d="${arch(14)}" fill="none" stroke="#0d0b10" stroke-width="6"/>
    <g stroke="#0d0b10" stroke-width="4"><circle cx="${cx}" cy="${cy}" r="${f(124 * k)}" fill="#0d0b10"/>${petals}<circle cx="${cx}" cy="${cy}" r="${f(inner)}" fill="#e3bf72"/></g>
    <rect x="${f(l - 8)}" y="${sill}" width="${f(wide + 16)}" height="14" fill="#5c5563"/><rect x="${f(l - 8)}" y="${sill + 13}" width="${f(wide + 16)}" height="4" fill="#17141b"/>`);
}

export function fieldGun({ w, h }) {
  return svg(w, h, `
    <defs><filter id="paint" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="5" seed="21"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .1  0 0 0 0 .07  3.2 0 0 0 -1.7"/></filter></defs>
    <rect width="${w}" height="${h}" fill="#35392b"/><rect width="${w}" height="${h}" filter="url(#paint)" opacity=".55"/>
    <rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="30" fill="none" stroke="#2b2f23" stroke-width="3"/>`);
}

export function gauge() {
  let ticks = '';
  for (let m = -8; m <= 8; m++) {
    const a = m * Math.PI / 18, long = m % 4 === 0;
    const p = (r) => `${f(100 + r * Math.sin(a))} ${f(104 - r * Math.cos(a))}`;
    ticks += `<path d="M${p(90)}L${p(long ? 74 : 81)}" stroke="#1a1b14" stroke-width="${long ? 3 : 1.5}"/>`;
    if (long) ticks += `<text x="${f(100 + 62 * Math.sin(a))}" y="${f(109 - 62 * Math.cos(a))}" text-anchor="middle" font-size="15" font-weight="600" fill="#1a1b14">${m < 0 ? '−' : m > 0 ? '+' : ''}${Math.abs(m)}</text>`;
  }
  return `<svg viewBox="0 0 200 116"><path d="M4 104a96 96 0 0 1 192 0z" fill="#c9bb97" stroke="#14150f" stroke-width="5"/>${ticks}<path class="needle" d="M97 104l3-54 3 54z" fill="#7e130d"/><circle cx="100" cy="104" r="9" fill="#b78b3a" stroke="#14150f" stroke-width="3"/></svg>`;
}
