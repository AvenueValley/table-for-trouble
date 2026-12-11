#!/usr/bin/env node
// Records REAL gameplay from a running web game, one frame at a time, at an
// exact frame rate. This is the part a screen recorder cannot do: nothing is
// captured in real time, so nothing can drop, stutter or drift.
//
//   node record.mjs take.mjs            (a take file exports default { url, steps, ... })
//   node record.mjs take.mjs --fps 24 --out out/take
//
// How it works, and why each piece is needed (all verified on a live game):
//
//  1. JS TIMERS. The page is frozen with Chromium's virtual time
//     (Emulation.setVirtualTimePolicy) and then granted exactly 1/fps of a
//     second per frame. setTimeout chains, requestAnimationFrame and
//     performance.now() all advance by exactly one frame.
//  2. CSS ANIMATIONS do NOT follow virtual time. They are held at playback
//     rate 0 and seeked by hand each frame: each animation is placed at
//     (film time - the moment it started).
//  3. CAPTURE. Playwright's page.screenshot() waits for a new compositor frame,
//     which never comes while time is paused, so it hangs after the first frame.
//     Raw CDP Page.captureScreenshot forces a frame. A capture can still stall
//     if a Worker round-trip is in flight; the guard grants 1 ms and retries.
//
// The take is a list of steps. Each step is one of:
//   { do: 'click',   sel: '#start-reception' }
//   { do: 'hover',   sel: '.guest-token[data-guest-id="g3"] .token-hit' }
//   { do: 'drag',    from: '<selector>', to: '<selector>', frames: 14 }   a smooth pointer drag
//   { do: 'key',     key: 'Escape' }
//   { do: 'eval',    js: 'document.title' }                                run page JS
//   { do: 'wait',    frames: 12 }                                          hold, recording
//   { do: 'waitUntil', js: '<expression that becomes truthy>', maxFrames: 120 }
//   { do: 'seek',    css: 120 }          force every CSS animation to 120 ms (rarely needed)
//   { do: 'zoom',    scale: 2, sel: '#code' }  scale the page about an element: a push-in on small type
//   { do: 'scroll',  y: 0 }                  scroll by pixel offset
//   { do: 'scroll',  sel: '#drawer' }       or bring a selector into view (preferred)
//
// `do` steps happen between frames and cost no film time. `wait`/`drag` steps
// advance the clock and record every frame.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { findChromium } from './browser.mjs';

// --- arguments ---------------------------------------------------------------------
const args = process.argv.slice(2), flags = new Map();
let file;
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) flags.set(args[i], args[++i]);
  else if (!file) file = args[i];
}
if (!file) { console.error('Usage: node record.mjs take.mjs [--fps 24] [--out DIR] [--w 1920] [--h 1080] [--name take]'); process.exit(2); }
const FPS = Number(flags.get('--fps') || 24);
const OUT = path.resolve(flags.get('--out') || path.join(path.dirname(file), 'out'));
const NAME = flags.get('--name') || path.basename(file).replace(/\.\w+$/, '');
const W = Number(flags.get('--w') || 1920), H = Number(flags.get('--h') || 1080);
const framesDir = path.join(OUT, `${NAME}-frames`);
mkdirSync(framesDir, { recursive: true });
if (existsSync(path.join(framesDir, '0000.png'))) { console.error(`Frames already exist in ${framesDir}; remove them or use --out/--name.`); process.exit(2); }

const take = (await import(pathToFileURL(path.resolve(file)).href)).default;
if (!take?.url || !Array.isArray(take.steps)) throw new Error('The take file must export default { url, steps: [...] }');

// --- browser + clocks -----------------------------------------------------------------
const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--no-sandbox', '--disable-gpu', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const cdp = await page.context().newCDPSession(page);

const withTimeout = (p, ms, label) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`Timed out (${ms} ms): ${label}`)), ms))]);
const pause = () => cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pause' });
const grant = (ms) => cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pauseIfNetworkFetchesPending', budget: ms });

let frame = 0;               // frames written
let filmTime = 0;            // seconds of film recorded

// Freeze the page's clocks. Call AFTER a short real-time settle following any click.
async function freeze() {
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 });
  await pause();
}
// Advance the game by exactly one frame of film.
async function step() {
  await pause();
  await grant(Math.round(1000 / FPS));
  await withTimeout(page.evaluate(() => 0), 8000, 'stepping virtual time');
  filmTime += 1 / FPS;
}
// CSS animations: a new animation is recorded as starting now; every animation is
// placed at (filmTime - start), so it plays in step with the game's timers.
async function seekCss() {
  await page.evaluate((now) => {
    for (const a of document.getAnimations()) {
      if (a.playState !== 'paused') { a.pause(); a.__filmStart = now; }
      if (a.__filmStart === undefined) a.__filmStart = now;
      a.currentTime = Math.max(0, (now - a.__filmStart) * 1000);
    }
  }, filmTime);
}
async function capture() {
  const shot = () => withTimeout(cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }), 12000, 'capturing a frame');
  try { return (await shot()).data; }
  catch {
    // A Worker round-trip was probably in flight. Let 1 ms of work run, then retry once.
    await grant(1);
    await withTimeout(page.evaluate(() => 0), 4000, 'nudging after a stalled capture');
    return (await shot()).data;
  }
}
async function recordFrame() {
  const data = await capture();
  writeFileSync(path.join(framesDir, `${String(frame).padStart(4, '0')}.png`), Buffer.from(data, 'base64'));
  frame++;
}

// --- step actions (between frames; no film time passes) --------------------------------
async function realSettle(ms = 120) { await new Promise((r) => setTimeout(r, ms)); }
// Run an action in REAL time (unfreeze, act, settle, refreeze). Clicks need this
// so the page can process the event and answer any Worker round-trip.
async function inRealTime(fn) {
  await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' });
  await realSettle(30);
  try { await fn(); } finally { await realSettle(take.settleMs ?? 150); await pause(); }
}
const actions = {
  async click({ sel, force }) { await inRealTime(() => page.locator(sel).first().click({ force: !!force, timeout: 8000 })); },
  async hover({ sel }) { await inRealTime(() => page.locator(sel).first().hover({ timeout: 8000 })); },
  async key({ key }) { await inRealTime(() => page.keyboard.press(key)); },
  async eval({ js }) { await inRealTime(() => page.evaluate(js)); },
  // Scroll by pixel offset, or bring a SELECTOR into view. Prefer the selector:
  // the page's height changes as the product changes state, so a pixel offset
  // that framed one screen overshoots the next.
  async scroll({ y = 0, x = 0, sel = null, block = 'start', offset = 0 }) {
    await inRealTime(() => {
      if (!sel) return page.evaluate(([x, y]) => window.scrollTo(x, y), [x, y]);
      return page.evaluate(([sel, block, offset]) => {
        const el = document.querySelector(sel);
        if (!el) throw new Error('scroll: no element matches ' + sel);
        el.scrollIntoView({ block, behavior: 'instant' });
        if (offset) window.scrollBy(0, offset);
      }, [sel, block, offset]);
    });
  },
  // A camera push-in: scale the whole page, then centre a selector in it. Use it
  // for small type a viewer must read. It changes nothing in the product; it is
  // the video's lens.
  async zoom({ scale = 1, sel = null }) {
    await page.evaluate(([scale, sel]) => {
      document.documentElement.style.zoom = '';
      const el = sel ? document.querySelector(sel) : null;
      if (!el) { document.documentElement.style.zoom = String(scale); window.scrollTo(0, 0); return; }
      // Scale FIRST. Zoom re-lays the page out, so scrolling before it would aim at
      // where the element used to be. Then centre the target in the scaled page.
      document.documentElement.style.zoom = String(scale);
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    }, [scale, sel]);
    await realSettle(take.settleMs ?? 150);
  },
  async seek({ css }) { await page.evaluate((t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } }, css); },
  async wait({ frames }) { for (let k = 0; k < frames; k++) { await step(); await seekCss(); await recordFrame(); } },
  async waitUntil({ js, maxFrames = 120 }) {
    for (let k = 0; k < maxFrames; k++) {
      await step(); await seekCss(); await recordFrame();
      if (await page.evaluate(js)) return;
    }
    throw new Error(`waitUntil gave up after ${maxFrames} frames: ${js}`);
  },
  // A smooth pointer drag over `frames` frames: the pointer moves a little each
  // frame while the game's own drag handling runs, so the drag animates on film.
  async drag({ from, to, frames = 14 }) {
    const a = await page.locator(from).first().boundingBox();
    const b = await page.locator(to).first().boundingBox();
    if (!a || !b) throw new Error(`drag: cannot find ${!a ? from : to}`);
    const p0 = { x: a.x + a.width / 2, y: a.y + a.height / 2 }, p1 = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' });
    await page.mouse.move(p0.x, p0.y); await page.mouse.down(); await realSettle(40);
    for (let k = 1; k <= frames; k++) {
      const u = k / frames, e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; // ease in-out
      await page.mouse.move(p0.x + (p1.x - p0.x) * e, p0.y + (p1.y - p0.y) * e);
      await pause(); await step(); await seekCss(); await recordFrame();
    }
    await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' });
    await page.mouse.up(); await realSettle(take.settleMs ?? 150);
    await pause();
  },
};

// --- the take --------------------------------------------------------------------------
const t0 = Date.now();
try {
  // 1. Load and settle in REAL time: the engine boots, a Worker seeds the graph, fonts decode.
  await page.goto(take.url, { waitUntil: 'load' });
  if (take.readyJs) await page.waitForFunction(take.readyJs, null, { timeout: take.readyTimeout ?? 30000 });
  await page.evaluate(() => document.fonts.ready);
  if (take.setup) for (const s of take.setup) { const a = actions[s.do]; if (!a) throw new Error(`Unknown setup step: ${s.do}`); await a(s); }
  if (take.css) await page.addStyleTag({ content: take.css });
  await realSettle(take.settleMs ?? 150);

  // 2. Freeze and record the take.
  await freeze();
  await seekCss();
  await recordFrame();                       // frame 0 is the starting state
  for (const [n, s] of take.steps.entries()) {
    const a = actions[s.do];
    if (!a) throw new Error(`Unknown step ${n}: ${s.do}`);
    if (errors.length) throw new Error(`Page error before step ${n} (${s.do}): ${errors[0]}`);
    await a(s);
    if ((n + 1) % 10 === 0) console.log(`  step ${n + 1}/${take.steps.length}, ${frame} frames`);
  }
  await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' });
  const secs = (Date.now() - t0) / 1000;
  writeFileSync(path.join(OUT, `${NAME}-take.json`), JSON.stringify({ take: path.resolve(file), fps: FPS, frames: frame, seconds: +(frame / FPS).toFixed(3), size: { w: W, h: H }, errors, wallSeconds: +secs.toFixed(1) }, null, 2) + '\n');
  console.log(`Recorded ${frame} frames (${(frame / FPS).toFixed(2)} s at ${FPS} fps) in ${secs.toFixed(1)} s -> ${framesDir}${errors.length ? `  WARNING: ${errors.length} page error(s)` : ''}`);
  if (errors.length) { console.error(errors.slice(0, 5).join('\n')); process.exitCode = 1; }
} catch (e) {
  console.error(`Recording failed at frame ${frame} (film time ${filmTime.toFixed(2)} s):`, e.message);
  console.error(`Frames so far kept in: ${framesDir}`);
  process.exitCode = 1;
} finally {
  await browser.close();
}
