#!/usr/bin/env node
// Renders a film page (one HTML file using assets/film.js) to PNG frames, an
// MP4 and a contact sheet, all offline and deterministically.
//
//   node render.mjs film.html                    full render -> out/<name>.mp4
//   node render.mjs film.html --grid 24          a sheet of 24 frames -> out/<name>-grid.jpg
//   node render.mjs film.html --strip 48,12      12 consecutive frames from 48
//   node render.mjs film.html --only 0,37,74     a few frames at full size
//   options: --out DIR  --ar 16:9  --width 1920
//
// Needs: the Playwright Chromium already installed for this repo (the same one
// spike/browser-smoke.mjs uses), and ffmpeg. No new dependency.
//
// Frames come from the page's own canvas (window.__frame), not from a
// screenshot, so device pixel ratio and CSS never matter.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { findChromium } from './browser.mjs';
import { serveStatic } from './serve.mjs';

// --- arguments -------------------------------------------------------------------
const args = process.argv.slice(2), flags = new Map();
let file;
const KNOWN = ['--out', '--ar', '--width', '--grid', '--strip', '--only'];
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) {
    if (!KNOWN.includes(args[i])) throw new Error(`Unknown option: ${args[i]}`);
    if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Missing value for ${args[i]}`);
    flags.set(args[i], args[++i]);
  } else if (!file) file = args[i];
  else throw new Error(`Unexpected argument: ${args[i]}`);
}
if (!file) { console.error('Usage: node render.mjs film.html [--out DIR] [--ar 16:9] [--width 1920] [--grid 24 | --strip START,COUNT | --only A,B,C]'); process.exit(2); }
const int = (v, name, lo, hi) => { const n = Number(v); if (!Number.isInteger(n) || n < lo || n > hi) throw new Error(`${name}: expected an integer ${lo}..${hi}`); return n; };
const only = flags.has('--only') ? flags.get('--only').split(',').map((v) => int(v, 'frame', 0, 1e7)) : null;
const grid = flags.has('--grid') ? int(flags.get('--grid'), 'grid', 1, 120) : null;
const strip = flags.has('--strip') ? flags.get('--strip').split(',').map((v) => int(v, 'strip', 0, 1e7)) : null;
if (strip && strip.length !== 2) throw new Error('--strip expects START_FRAME,COUNT');
if ([only, grid, strip].filter(Boolean).length > 1) throw new Error('Choose only one of --only, --grid, --strip');
const preview = !!(only || grid || strip);
const name = path.basename(file, '.html');
const out = path.resolve(flags.get('--out') || path.join(path.dirname(file), 'out'));
mkdirSync(out, { recursive: true });
// A full render stages into a fresh directory and only replaces the published files on success.
const work = preview ? out : mkdtempSync(path.join(out, `.${name}-render-`));
const frames = path.join(work, `${name}-frames`); mkdirSync(frames, { recursive: true });

// --- the browser -------------------------------------------------------------------
const save = (f, dataUrl) => writeFileSync(f, Buffer.from(dataUrl.split(',')[1], 'base64'));
const ff = (argv) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...argv], { stdio: 'inherit' });

const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--no-sandbox', '--disable-gpu'] });
let N, fps, size, hasAudio = false, dur, server = null;
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // A page with no icon makes Chromium request /favicon.ico and log a 404. That is
  // not a film error, so remember it and drop its generic message at the end. Any
  // OTHER failed request still fails the render. Films can avoid it entirely with
  // an inline icon (the examples do).
  let favicon404 = false;
  page.on('response', (r) => { if (r.status() === 404 && /\/favicon\.ico$/i.test(new URL(r.url()).pathname)) favicon404 = true; });
  /** The errors that are the film's fault. */
  const FAVICON_MSG = 'Failed to load resource: the server responded with a status of 404';
  const realErrors = () => (favicon404 ? errors.filter((e) => !e.startsWith(FAVICON_MSG)) : errors);
  // A film is an ES module page that loads the product's fonts with relative
  // paths that climb out of its own folder, so file:// is out (CORS blocks
  // module imports and fonts) and the server must be rooted high enough.
  // Root = $TRAILER_ROOT, else the nearest ancestor holding a package.json.
  const root = process.env.TRAILER_ROOT
    ? path.resolve(process.env.TRAILER_ROOT)
    : (() => { let d = path.dirname(path.resolve(file)); for (;;) { if (existsSync(path.join(d, 'package.json'))) return d; const p = path.dirname(d); if (p === d) return path.dirname(path.resolve(file)); d = p; } })();
  server = await serveStatic(root, 0);
  const url = server.url(path.relative(root, path.resolve(file)));
  url.searchParams.set('bare', '1');
  for (const k of ['ar', 'width']) if (flags.has('--' + k)) url.searchParams.set(k === 'width' ? 'w' : k, flags.get('--' + k));
  // The server stays up for the whole render: the page's module imports and
  // fonts are still fetching after `load`, and a closed server refuses them.
  await page.goto(url.href, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true || window.__error', { timeout: 60000 });
  const meta = await page.evaluate(() => ({ N: window.__NDRAW, fps: window.__fps, size: window.__size, error: window.__error }));
  ({ N, fps, size } = meta); dur = N / fps;
  if (meta.error || realErrors().length) throw new Error(meta.error || realErrors().join('\n'));
  if (!Number.isInteger(N) || N <= 0) throw new Error('Invalid film: no frames');
  console.log(`${name}: ${N} frames, ${fps} fps, ${size.w}x${size.h}, ${dur.toFixed(2)} s`);

  if (grid) save(path.join(out, `${name}-grid.jpg`), await page.evaluate((n) => window.__grid(n), grid));
  if (strip) save(path.join(out, `${name}-strip-${strip[0]}.jpg`), await page.evaluate(([a, b]) => window.__strip(a, b), strip));
  const list = grid || strip ? [] : only || Array.from({ length: N }, (_, i) => i);
  for (const [k, i] of list.entries()) {
    save(path.join(frames, `${String(i).padStart(4, '0')}.png`), await page.evaluate((i) => window.__frame(i), i));
    if (realErrors().length) throw new Error(`Frame ${i}: ${realErrors().join('\n')}`);
    if (!preview && ((k + 1) % 120 === 0 || k === list.length - 1)) console.log(`  rendered ${k + 1}/${N}`);
  }
  if (!preview && await page.evaluate(() => !!window.__wav)) {
    writeFileSync(path.join(work, `${name}-score.wav`), Buffer.from(await page.evaluate(() => window.__wav()), 'base64'));
    hasAudio = true;
  }
  if (realErrors().length) throw new Error(realErrors().join('\n'));
} catch (e) {
  console.error(`Render failed; diagnostic files kept in: ${work}`);
  throw e;
} finally {
  await browser.close();
  if (server) await server.close();
}

if (!preview) {
  const mp4 = path.join(work, `${name}.mp4`);
  ff(['-framerate', String(fps), '-i', path.join(frames, '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', '-movflags', '+faststart', mp4]);
  // The contact sheet: one row per ~6 s, two tiles per second, for judging pacing without playing.
  ff(['-i', mp4, '-vf', `fps=2,scale=320:-2,tile=6x${Math.max(1, Math.ceil(dur * 2 / 6))}`, '-frames:v', '1', path.join(work, `${name}-contact.jpg`)]);
  let final = mp4;
  if (hasAudio) {
    final = path.join(work, `${name}-final.mp4`);
    ff(['-i', mp4, '-i', path.join(work, `${name}-score.wav`), '-map', '0:v:0', '-map', '1:a:0', '-af', 'apad', '-t', String(dur.toFixed(4)), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', final]);
  }
  writeFileSync(path.join(work, `${name}-render.json`), JSON.stringify({ file: path.resolve(file), fps, frames: N, duration: +dur.toFixed(4), size, audio: hasAudio, chromium: findChromium() }, null, 2) + '\n');
  // Publish only completed outputs for this film; remove stale companions of the same film.
  for (const suffix of ['-frames', '.mp4', '-final.mp4', '-contact.jpg', '-score.wav', '-render.json']) {
    const dest = path.join(out, name + suffix), src = path.join(work, name + suffix);
    if (suffix === '-frames') { rmSync(dest, { recursive: true, force: true }); renameSync(src, dest); continue; }
    if (existsSync(src)) renameSync(src, dest); else rmSync(dest, { force: true });
  }
  rmSync(work, { recursive: true, force: true });
  console.log(`Finished: ${path.join(out, name + (hasAudio ? '-final' : ''))}.mp4  (${dur.toFixed(2)} s, ${N} frames)`);
} else {
  // --only exists to leave full-size stills behind; the sheet modes do not.
  if (grid || strip) rmSync(frames, { recursive: true, force: true });
  console.log(`Preview written to: ${only ? frames : out}`);
}
