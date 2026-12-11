#!/usr/bin/env node
// Assembles the trailer from an edit file: every scene's frames, in order, cut
// exactly as the edit says, with the score muxed on. The same file that places
// the sounds places the pictures, so the two cannot disagree.
//
//   node assemble.mjs examples/x/edit.mjs --dir out --out out/trailer.mp4
//
// --dir holds each scene as <name>-frames/0000.png... (what render.mjs and
// record.mjs write). A scene whose frames are missing is an error, not a skip.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), flags = new Map();
let file;
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) flags.set(args[i], args[++i]); else if (!file) file = args[i]; }
if (!file) { console.error('Usage: node assemble.mjs <edit.mjs> --dir DIR --out FILE [--score WAV]'); process.exit(2); }
const DIR = flags.get('--dir') || 'out';
const DIR_R = path.resolve(DIR);
const OUT_GIVEN = flags.get('--out') || path.join(DIR, 'trailer.mp4');
const OUT = path.resolve(OUT_GIVEN);
const SCORE = flags.get('--score') ? path.resolve(flags.get('--score')) : path.join(DIR, 'score.wav');
const FPS = Number(flags.get('--fps') || 24);

const edit = await import(pathToFileURL(path.resolve(file)).href);
const { SCENES } = edit;
if (!Array.isArray(SCENES) || !SCENES.length) throw new Error('The edit file must export SCENES[]');

// --- check every scene is present, with exactly the frames its duration implies -------
const missing = [], wrong = [];
for (const s of SCENES) {
  const d = path.join(DIR_R, `${s.name}-frames`);
  if (!existsSync(d)) { missing.push(s.name); continue; }
  const n = readdirSync(d).filter((f) => f.endsWith('.png')).length;
  const want = Math.round(s.dur * FPS);
  if (n !== want) wrong.push(`${s.name}: ${n} frames on disk, edit says ${want} (${s.dur} s at ${FPS} fps)`);
}
if (missing.length) throw new Error(`No frames for: ${missing.join(', ')} (looked in ${DIR} as <name>-frames/)`);
if (wrong.length) throw new Error(`Frame counts disagree with the edit:\n  ${wrong.join('\n  ')}\nRe-render the scene, or change its dur in the edit.`);

// --- cut: one clip per scene, normalised to the same encoding, then concatenated ----------
mkdirSync(path.dirname(OUT), { recursive: true });
const work = mkdtempSync(path.join(DIR_R, '.assemble-'));
const ff = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' });
const clips = [];
try {
  for (const [k, s] of SCENES.entries()) {
    const clip = path.join(work, `${s.name}.mp4`);
    const frames = Math.round(s.dur * FPS);
    const inputs = ['-framerate', String(FPS), '-i', path.join(DIR_R, `${s.name}-frames`, '%04d.png')];
    let vf = '';
    // The transition IN. A dissolve holds the previous scene's last frame and fades
    // it out over this scene's first frames. No time is borrowed, so cues stay put.
    const dissolve = s.in === 'dissolve' && k > 0;
    if (dissolve) {
      const prev = SCENES[k - 1];
      const last = String(Math.round(prev.dur * FPS) - 1).padStart(4, '0');
      inputs.push('-i', path.join(DIR_R, `${prev.name}-frames`, last + '.png'));
      const n = Math.max(1, Math.round((s.inDur ?? 0.5) * FPS));
      // prev (held still) underneath, this scene fading in on top
      vf = `[1:v]scale=iw:ih,setsar=1,fps=${FPS}[under];[0:v]format=rgba,fade=t=in:st=0:d=${(n / FPS).toFixed(4)}:alpha=1[top];[under][top]overlay=format=auto,format=yuv420p`;
    } else if (s.in && s.in !== 'cut') throw new Error(`Scene ${s.name}: unknown transition '${s.in}'`);
    ff([...inputs, '-frames:v', String(frames), ...(vf ? ['-filter_complex', vf, '-map', '0:v'] : ['-vf', 'format=yuv420p']),
        '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-r', String(FPS), '-vsync', 'cfr', clip]);
    clips.push(clip);
    console.log(`  ${(dissolve ? 'dissolve' : 'cut').padEnd(8)} ${s.name.padEnd(14)} ${s.dur.toFixed(2).padStart(6)} s  at ${s.at.toFixed(2).padStart(6)} s`);
  }
  // Concatenate with the demuxer: a stream copy, so the scenes are not re-encoded.
  const list = path.join(work, 'clips.txt');
  writeFileSync(list, clips.map((c) => `file '${c}'`).join('\n') + '\n');
  const silent = path.join(work, 'silent.mp4');
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent]);

  if (!existsSync(SCORE)) throw new Error(`No score at ${SCORE}. Run: node scripts/score.mjs --edit ${file} --out ${SCORE}`);
  const scoreDur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SCORE]).toString().trim());
  const total = SCENES.reduce((a, s) => a + s.dur, 0);
  if (Math.abs(scoreDur - total) > 0.25) throw new Error(`The score is ${scoreDur.toFixed(2)} s but the picture is ${total.toFixed(2)} s. They come from the same edit file; re-run score.mjs.`);

  // Mux: video copied, audio encoded to AAC, padded/trimmed to the picture's exact length.
  ff(['-i', silent, '-i', SCORE, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
      '-af', 'apad', '-t', total.toFixed(4), '-movflags', '+faststart', OUT]);
} finally {
  rmSync(work, { recursive: true, force: true });
}

// --- verify the encoded file, not the inputs ------------------------------------------------
const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', OUT]).toString());
const v = probe.streams.find((s) => s.codec_type === 'video'), a = probe.streams.find((s) => s.codec_type === 'audio');
const dur = Number(probe.format.duration);
// Decode the whole file: a broken frame would make this fail.
execFileSync('ffmpeg', ['-v', 'error', '-i', OUT, '-f', 'null', '-'], { stdio: 'inherit' });
const report = {
  // The path as given, not the resolved absolute one: the report travels with the
  // repo, and an absolute path would hardcode whoever built it.
  file: OUT_GIVEN,
  bytes: Number(probe.format.size), seconds: +dur.toFixed(3),
  video: v && { codec: v.codec_name, width: v.width, height: v.height, fps: v.r_frame_rate, frames: Number(v.nb_frames), pixFmt: v.pix_fmt },
  audio: a && { codec: a.codec_name, channels: a.channels, sampleRate: a.sample_rate },
  scenes: SCENES.map((s) => ({ name: s.name, at: +s.at.toFixed(3), dur: +s.dur.toFixed(3) })),
  decodedEndToEnd: true,
};
writeFileSync(OUT.replace(/\.mp4$/i, '') + '.json', JSON.stringify(report, null, 2) + '\n');
console.log(`\n${OUT}\n  ${report.seconds} s, ${report.video.width}x${report.video.height} ${report.video.fps} ${report.video.codec}, ${report.video.frames} frames\n  ${report.audio.codec} ${report.audio.sampleRate} Hz, ${(report.bytes / 1024 / 1024).toFixed(1)} MB, decoded end to end`);
