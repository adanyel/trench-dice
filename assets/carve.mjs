// Renders the symbols of the dice into the small pictures the app loads. Everything is modelled in carve.js; no outside images.
//
//   node assets/carve.mjs OUT_DIR       (needs Google Chrome; set CHROME to use another copy)

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = process.argv[2], port = 9333;
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = mkdtempSync(join(tmpdir(), 'carve-'));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--enable-gpu', 'about:blank'], { stdio: 'ignore' });

let page;
for (let i = 0; i < 100 && !page; i++) {
  await wait(250);
  try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* still starting */ }
}
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((done) => { socket.onopen = done; });

const paint = async () => {
  const INKS = { dark: null, pale: [0.95, 0.92, 0.84], gold: [1, 0.68, 0.28] };
  const PIP = 132, SIX = 352;
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const sheet = () => Object.assign(document.createElement('canvas'), { width: SIX, height: SIX }).getContext('2d');
  const made = {};
  for (const [name, ink] of Object.entries(INKS)) {
    const pips = { skulls: 0, pentagrams: 2, bones: 3, crosses: 4, coffins: 5, holes: 6 };
    for (const [id, kind] of Object.entries(pips)) made[`${name}-${id}`] = [await load(carve(kind, PIP, true, ink)), PIP];
    const whole = {};
    for (const [id, kind] of Object.entries({ skull: 0, goat: 1, pentagram: 2, nails: 7 })) whole[id] = await load(carve(kind, SIX, false, ink));
    // Puts one picture over another, first clearing `gap` pixels around it so the two don't run together.
    const over = (back, front, x, y, size, gap) => {
      const ctx = sheet(), hole = sheet();
      ctx.drawImage(back, 0, 0);
      for (let a = 0; a < 32; a++) hole.drawImage(front, x + gap * Math.cos(a * Math.PI / 16), y + gap * Math.sin(a * Math.PI / 16), size, size);
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 3; i++) ctx.drawImage(hole.canvas, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(front, x, y, size, size);
      return ctx.canvas;
    };
    made[`${name}-skull`] = [whole.skull, SIX];
    made[`${name}-goat`] = [whole.goat, SIX];
    made[`${name}-pentagram`] = [whole.pentagram, SIX];
    made[`${name}-nails`] = [over(whole.nails, whole.skull, 64, 76, 224, 5), SIX];
    made[`${name}-sigil`] = [over(whole.pentagram, whole.goat, 48, 52, 256, 11), SIX];
  }
  return Object.fromEntries(Object.entries(made).map(([name, [picture, size]]) => {
    const ctx = Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d');
    ctx.drawImage(picture, 0, 0, size, size);
    return [name, ctx.canvas.toDataURL('image/webp', 0.82)];
  }));
};
const expression = `${readFileSync(new URL('carve.js', import.meta.url), 'utf8')}\n(${paint})()`;
const { result } = await new Promise((done) => {
  socket.onmessage = ({ data }) => done(JSON.parse(data));
  socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
});
if (result.exceptionDetails) console.error(result.exceptionDetails.exception.description);
else {
  mkdirSync(out, { recursive: true });
  for (const [name, url] of Object.entries(result.result.value)) writeFileSync(join(out, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
}
browser.once('exit', () => rmSync(profile, { recursive: true, force: true, maxRetries: 5 }));
browser.kill();
socket.close();
