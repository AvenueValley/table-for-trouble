#!/usr/bin/env node
// The trailer's music step, as a script, because the one-line ffmpeg version
// did not reproduce its own result.
//
// What went wrong, so it is not repeated. The recording is a wide STEREO mp3
// whose channels are only partly correlated, so summing it to mono loses about
// 3 dB. The old command measured the level in stereo and then downmixed to mono
// AFTER applying the gain, so the file came out 3 dB quiet (-19.3 LUFS against
// the -16 it claimed). Separately, ffmpeg's loudnorm in a single pass only
// measures; it cannot hit a target that needs more gain than the true-peak
// ceiling allows, and it says so only in its JSON.
//
// So the order here is: convert FIRST (trim, sample rate, channels); MEASURE the
// converted file in a first pass; apply that measurement in a second pass; fade
// over the end card. Then it measures the RESULT with the reference meter
// (ebur128) and exits non-zero if it is not on target.
//
//   node music.mjs <music.mp3> --out out/score.wav [--duration 53.708] [--start 7]
//                                        [--fade-at 50.7] [--fade 3] [--stereo] [--i -16]
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), flags = new Map();
let file;
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) flags.set(args[i], args[++i]); else if (!file) file = args[i]; }
if (!file || !flags.get('--out')) {
  console.error('Usage: node music.mjs <music.mp3> --out out/score.wav [--duration 53.708] [--start 7] [--fade-at 50.7] [--fade 3] [--stereo] [--i -16]');
  process.exit(2);
}
const SRC = path.resolve(file), OUT = path.resolve(flags.get('--out'));
const DUR = Number(flags.get('--duration') || 53.708);            // the picture's length
const START = Number(flags.get("--start") ?? 7);                 // the README cuts from 7 s (the opening theme)
const FADE = Number(flags.get('--fade') ?? 3);                     // fade-out length; 0 for none
const FADE_AT = Number(flags.has('--fade-at') ? flags.get('--fade-at') : DUR - FADE);
const CHANNELS = flags.has('--stereo') ? 2 : 1;
const I = flags.get('--i') || '-16';                               // target integrated loudness
const TP = flags.get('--tp') || '-1.5';                            // true-peak ceiling
if (!existsSync(SRC)) { console.error(`No such file: ${SRC}`); process.exit(1); }

// --- ffmpeg ---------------------------------------------------------------------------
// ffmpeg reports on STDERR (loudnorm's JSON, ebur128's summary) and exits 0 whether
// it measured or rendered. spawnSync returns both streams, unlike execFileSync,
// which returns only stdout (empty for a measurement).
const ffmpeg = (argv) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...argv], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`ffmpeg exited ${r.status}:\n${r.stderr.slice(-800)}`);
  return r.stderr;
};
/** Integrated loudness and true peak of a file, by the reference meter.
 *  ebur128 prints a running `I:` for every 100 ms window and THEN a summary; the
 *  first window can be silence (-70). The answer is the LAST match. */
const lufs = (f) => {
  const o = ffmpeg(['-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const m = [...o.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop(), p = [...o.matchAll(/Peak:\s+(-?[\d.]+) dBFS/g)].pop();
  if (!m) throw new Error('could not read the loudness of ' + f + ':\n' + o.slice(-400));
  return { i: Number(m[1]), peak: p ? Number(p[1]) : NaN };
};
/** loudnorm's first-pass measurement of a file. */
const measure = (f) => {
  const o = ffmpeg(['-i', f, '-af', `loudnorm=I=${I}:TP=${TP}:LRA=11:print_format=json`, '-f', 'null', '-']);
  const j = o.match(/\{[\s\S]*\}/);
  if (!j) throw new Error('loudnorm printed no measurement:\n' + o.slice(-400));
  return JSON.parse(j[0]);
};

// 1. Convert FIRST. From here on, the meter and the gain see the same signal.
const tmp = OUT.replace(/\.wav$/i, '.trimmed.wav');
ffmpeg(['-v', 'error', '-y', '-i', SRC, '-af', `atrim=start=${START}:end=${START + DUR},asetpts=PTS-STARTPTS`, '-ar', '48000', '-ac', String(CHANNELS), tmp]);
const before = lufs(tmp);
const m = measure(tmp);

// 2. Apply the measurement in a second pass, then fade over the end card.
const fade = FADE > 0 ? `,afade=t=out:st=${FADE_AT}:d=${FADE}` : '';
ffmpeg(['-v', 'error', '-y', '-i', tmp, '-af',
  `loudnorm=I=${I}:TP=${TP}:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true${fade}`,
  '-c:a', 'pcm_s16le', OUT]);

// 3. Check the RESULT with the reference meter, not with loudnorm's own claim.
const after = lufs(OUT);
const target = Number(I), off = after.i - target;
writeFileSync(OUT.replace(/\.wav$/i, '.json'), JSON.stringify({
  source: SRC, start: START, duration: DUR, channels: CHANNELS, target: I,
  measuredIn: before, applied: m, result: after, fade: { at: FADE_AT, duration: FADE },
}, null, 2) + '\n');
console.log(`music: ${path.basename(SRC)} ${START}-${(START + DUR).toFixed(3)} s, ${CHANNELS === 2 ? 'stereo' : 'mono'}`);
console.log(`  ${before.i.toFixed(1)} LUFS -> ${after.i.toFixed(1)} LUFS (target ${I}), peak ${after.peak.toFixed(1)} dBFS, ${m.normalization_type} gain, fade ${FADE} s from ${FADE_AT.toFixed(1)} s`);
if (Math.abs(off) > 0.5) { console.error(`  NOT ON TARGET: off by ${off.toFixed(1)} dB. Do not use this file.`); process.exit(1); }
console.log(`  -> ${OUT}`);
