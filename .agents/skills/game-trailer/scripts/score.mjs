#!/usr/bin/env node
// Synthesises the trailer's score as a WAV file: music plus the game's own sound
// effects, placed on the beat sheet's timeline. Pure Node, no browser, no
// samples. The instruments are the game's (src/ui/sound.ts): the same
// pizzicato plucks, bells and star chimes a player hears, so the trailer's
// stings match the product.
//
//   node score.mjs --edit examples/x/edit.mjs --out out/score.wav
//
// The piece is a short waltz (3/4) played as a phrase per scene: the title
// asks a question, the ribbons turn it into a tune, the hint leaves space to
// read, the reception's band answers the game's own plucks, and the signoff
// resolves under the end card. See PHRASES below.
//
// Output is deterministic: the same arguments give byte-identical audio.
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), flags = new Map();
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) flags.set(args[i], args[++i]);
const SR = 48000;
// The edit file (CUES, MUSIC, TOTAL) is the one description of the cut, and is
// required: a score that is not tied to a picture is not a score.
if (!flags.get('--edit')) { console.error('Usage: node score.mjs --edit <edit.mjs> [--out out/score.wav]'); process.exit(2); }
const editMod = await import(pathToFileURL(path.resolve(flags.get('--edit'))).href);
const CUES = editMod.CUES, MUSIC = editMod.MUSIC;
const DUR = editMod.TOTAL;
if (!Array.isArray(CUES) || !Array.isArray(MUSIC) || !(DUR > 0)) throw new Error('The edit file must export CUES[], MUSIC[] and TOTAL');
const OUT = path.resolve(flags.get('--out') || path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'out', 'score.wav'));

// --- the instruments (the game's recipes, as pure sample maths) ----------------------
// Each returns samples added into `buf` starting at time `t`.
const TAU = Math.PI * 2;

/**
 * A tone with the game's envelope: a 6 ms linear attack, then an exponential
 * decay to -80 dB over `dur`, scaled once by `gain`. An optional `to` glides
 * the pitch exponentially from `f` to `to`.
 *
 * Phase is integrated sample by sample, so a glide has no discontinuity and the
 * waveform never depends on where the note started.
 */
function tone(buf, t, { type = 'sine', f, to, dur, gain = 0.2, floorDb = -80 }) {
  const n0 = Math.floor(t * SR), len = Math.floor(dur * SR);
  const ATTACK = 0.006, FLOOR = Math.pow(10, floorDb / 20);   // how far the note decays by its end
  const glide = to ? Math.pow(to / f, 1 / (dur * SR)) : 1;   // per-sample pitch ratio
  const decay = Math.pow(FLOOR, 1 / len);              // per-sample amplitude ratio
  let freq = f, ph = 0, amp = gain;
  for (let i = 0; i < len; i++) {
    let v;
    switch (type) {
      case 'triangle': v = (2 / Math.PI) * Math.asin(Math.sin(ph)); break;
      case 'square': v = Math.sign(Math.sin(ph)) * 0.5; break;
      case 'sawtooth': v = 2 * (ph / TAU % 1) - 1; break;
      default: v = Math.sin(ph);
    }
    const atk = Math.min((i / SR) / ATTACK, 1);
    const idx = n0 + i;
    if (idx >= 0 && idx < buf.length) buf[idx] += v * amp * atk;
    ph = (ph + (TAU * freq) / SR) % TAU;
    freq *= glide;
    amp *= decay;
  }
}

/** A short burst of low-passed noise with the game's seeded buffer. */
function noise(buf, t, { dur, gain = 0.2, freq = 900 }) {
  const n0 = Math.floor(t * SR), len = Math.max(1, Math.floor(dur * SR));
  let a = 0x2545f491;
  const raw = new Float32Array(len);
  for (let i = 0; i < len; i++) { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; raw[i] = ((a >>> 0) / 4294967296) * 2 - 1; }
  // A one-pole low-pass, cutoff `freq`.
  const alpha = Math.min(1, (TAU * freq) / SR), y = new Float32Array(len);
  let prev = 0;
  for (let i = 0; i < len; i++) { prev = prev + alpha * (raw[i] - prev); y[i] = prev; }
  const norm = 1 / Math.max(1e-6, Math.max(...Array.from(y.slice(0, Math.min(len, 400))).map(Math.abs)));
  for (let i = 0; i < len; i++) {
    const idx = n0 + i; if (idx < 0 || idx >= buf.length) continue;
    buf[idx] += y[i] * norm * gain * Math.exp(Math.log(0.0001) * (i / len));
  }
}

function bell(buf, t, gain = 0.12) {
  tone(buf, t, { f: 1568, dur: 0.9, gain });
  tone(buf, t, { f: 2093, dur: 0.7, gain: gain * 0.6 });
  tone(buf, t, { f: 3136, dur: 0.35, gain: gain * 0.3 });
}

// The game's sound effects, by name, as functions of (buf, t).
export const SFX = {
  pick: (b, t) => tone(b, t, { type: 'triangle', f: 620, to: 880, dur: 0.06, gain: 0.1 }),
  drop: (b, t) => { noise(b, t, { dur: 0.05, gain: 0.3, freq: 900 }); tone(b, t, { f: 190, to: 90, dur: 0.1, gain: 0.35 }); },
  good: (b, t) => { tone(b, t, { f: 880, dur: 0.16, gain: 0.16 }); tone(b, t + 0.08, { f: 1318.5, dur: 0.24, gain: 0.16 }); },
  // The four cascade plucks: C E G C'. The reception's band answers them.
  pluck0: (b, t, g = 0.26) => { tone(b, t, { type: 'triangle', f: 261.6, dur: 0.2, gain: g }); noise(b, t, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  pluck1: (b, t, g = 0.26) => { tone(b, t, { type: 'triangle', f: 329.6, dur: 0.2, gain: g }); noise(b, t, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  pluck2: (b, t, g = 0.26) => { tone(b, t, { type: 'triangle', f: 392, dur: 0.2, gain: g }); noise(b, t, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  pluck3: (b, t, g = 0.26) => { tone(b, t, { type: 'triangle', f: 523.3, dur: 0.24, gain: g }); noise(b, t, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  star1: (b, t) => tone(b, t, { f: 1318.5, dur: 0.3, gain: 0.16 }),
  star2: (b, t) => tone(b, t, { f: 1568, dur: 0.3, gain: 0.16 }),
  star3: (b, t) => tone(b, t, { f: 2093, dur: 0.45, gain: 0.16 }),
  win: (b, t) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(b, t + i * 0.11, { type: 'triangle', f, dur: 0.3, gain: 0.2 })); bell(b, t + 0.5, 0.1); },
};

// --- the waltz: a phrase per scene ------------------------------------------------------
// One bass note and three upper voices. Inversions keep the bass moving
// while the upper voices stay in roughly the same register.
const VOICINGS = {
  C6:     'C3 E4 G4 A4',
  'C/E':  'E3 C4 G4 C5',
  Am7:    'A2 C4 E4 G4',
  Dm7:    'D3 C4 F4 A4',
  D7:     'D3 C4 F#4 A4',
  Fm6:    'F3 C4 D4 Ab4',
  G7:     'G2 B3 F4 G4',
  Gsus:   'G2 C4 F4 G4',
};

// Each bar is [chord, [[beat offset, note, length in beats], ...]].
// Beat offsets are zero-based. Omitted notes are deliberate rests.
const PHRASES = {
  title: [
    ['C6',  [[0.5, 'E5', 0.40], [1, 'G5', 0.70], [2, 'A5', 0.50]]],
    ['Gsus',[[0, 'G5', 1.30], [2, 'D5', 0.48]]],
  ],
  ribbons: [
    ['C6',  [[0, 'E5', 0.43], [0.5, 'G5', 0.42], [1, 'A5', 0.75], [2, 'G5', 0.60]]],
    ['Am7', [[0, 'E5', 1.20], [1.5, 'C5', 0.45], [2, 'E5', 0.65]]],
    ['Dm7', [[0.5, 'F5', 0.43], [1, 'A5', 0.65], [2, 'F5', 0.60]]],
    ['G7',  [[0, 'D5', 0.90], [1.5, 'B4', 1.00]]],
    ['C/E', [[0, 'E5', 0.43], [0.5, 'G5', 0.42], [1, 'A5', 0.75], [2, 'G5', 0.60]]],
    ['Fm6', [[0, 'Ab5', 0.85], [1, 'F5', 0.75], [2, 'D5', 0.65]]],
    ['D7',  [[0.5, 'F#5', 0.45], [1, 'A5', 0.65], [2, 'F#5', 0.65]]],
    ['G7',  [[0, 'G5', 0.95], [1.5, 'D5', 0.48], [2, 'B4', 0.70]]],
  ],
  hint: [
    ['Am7', [[0.5, 'E5', 0.45], [1, 'G5', 1.20]]],
    ['Dm7'],
    ['Fm6', [[1, 'Ab4', 0.60], [2, 'F4', 0.65]]],
    ['C/E', [[0, 'E4', 1.50]]],
  ],
  swap: [
    ['C6',  [[0, 'E5', 0.43], [0.5, 'G5', 0.42], [1, 'A5', 0.70]]],
    ['Am7', [[0, 'G5', 0.75], [1, 'E5', 0.75]]],
    ['Dm7', [[0.5, 'F5', 0.48], [1.5, 'A5', 0.80]]],
    ['G7',  [[0, 'G5', 0.70], [1, 'D5', 0.65]]],
    ['C/E', [[0, 'E5', 0.90], [1.5, 'G5', 0.55]]],
    ['Gsus'],
  ],
  cascade: [
    ['C6',  [[1, 'E5', 0.43], [1.5, 'G5', 0.62]]],
    ['Am7', [[1, 'A5', 0.70], [2, 'G5', 0.52]]],
    ['G7',  [[1, 'F5', 0.43], [1.5, 'D5', 0.68]]],
    ['Fm6', [[1, 'Ab5', 0.56], [2, 'F5', 0.55]]],
    ['Gsus',[[1, 'D5', 0.80]]],
  ],
  cypher: [
    ['Am7', [[1, 'E5', 0.80]]],
    ['Dm7', [[1, 'F5', 0.80]]],
    ['Gsus',[[0, 'G5', 1.45]]],
  ],
  signoff: [
    ['Fm6', [[0.5, 'Ab5', 0.55], [1.5, 'F5', 0.80]]],
    ['G7',  [[0, 'D5', 0.75], [1.5, 'B4', 0.75]]],
    ['C6'], // The logo's existing win arpeggio supplies the tune here.
    ['C6',  [[0, 'C5', 2.80]]],
  ],
};

const PITCH_CLASS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function hz(note) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(note);
  const midi = 12 * (Number(octave) + 1) + PITCH_CLASS[letter]
    + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

function smooth01(x) {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
}

function playPhrase(buf, {
  phrase, from, to, starts, gain = 0.65, fadeIn = 0.12, fadeOut = 0.24,
}) {
  const bars = PHRASES[phrase];
  const edges = starts
    ? [...starts, to]
    : Array.from({ length: bars.length + 1 }, (_, i) =>
        from + (to - from) * i / bars.length);
  if (edges.length !== bars.length + 1 || edges[0] !== from
      || edges.some((t, i) => !Number.isFinite(t) || (i > 0 && t <= edges[i - 1]))) {
    throw new Error(`Invalid bar timing for ${phrase}`);
  }

  // Render to a separate bus: fades act on sounding notes as well as onsets,
  // and no music can leak into an unscored interval.
  const first = Math.ceil(from * SR);
  const last = Math.min(buf.length, Math.ceil(to * SR));
  const music = new Float64Array(last - first);
  const sparse = ['hint', 'cypher', 'signoff'].includes(phrase);

  for (const [i, [chord, lead = []]] of bars.entries()) {
    const beat = (edges[i + 1] - edges[i]) / 3;
    const [bass, ...upper] = VOICINGS[chord].split(' ');
    const final = phrase === 'signoff' && i === bars.length - 1;
    const g = gain * (i % 2 === 0 ? 1 : 0.86);

    function note(pitch, at, beats, level, type = 'triangle', floorDb = -40) {
      const t = edges[i] - first / SR + at * beat;
      tone(music, t, { f: hz(pitch), type, dur: beats * beat, gain: level * g, floorDb });
    }

    if (final) {
      note(bass, 0, 3, 0.14, 'triangle', -28);
      upper.forEach(p => note(p, 0, 3, 0.045, 'triangle', -28));
    } else if (phrase === 'cascade') {
      // Beat one belongs to the game's pluck. The band answers it.
      note(bass, 0.5, 1.45, 0.13);
      note(upper[0], 1, 0.75, 0.044);
      note(upper[1], 2, 0.65, 0.038);
    } else {
      note(bass, 0, sparse ? 2.1 : 1.6, sparse ? 0.12 : 0.18);
      note(upper[0], 1, 0.85, 0.060);
      note(upper[1], sparse ? 1.25 : 1, 0.80, 0.048);
      if (!sparse) {
        note(upper[2], 2, 0.68, 0.055);
        if (i % 2 === 0) note(upper[0], 2, 0.68, 0.037);
      }
    }

    for (const [at, pitch, beats] of lead) {
      note(pitch, at, beats, final ? 0.075 : 0.13, 'triangle', -44);
    }
  }

  // Briefly make room around picture hits, on the MUSIC bus only.
  // Fixed SFX are still rendered and mixed by the original cue loop.
  for (const c of CUES) {
    const featured = c.sfx.startsWith('pluck') || c.sfx === 'win' || c.sfx === 'bell';
    const pre = 0.065;
    const recovery = c.sfx === 'win' ? 0.52 : featured ? 0.24 : 0.14;
    const depth = featured ? 0.50 : 0.24;
    const a = Math.max(0, Math.floor((c.t - pre) * SR) - first);
    const b = Math.min(music.length, Math.ceil((c.t + recovery) * SR) - first);
    for (let i = a; i < b; i++) {
      const dt = (first + i) / SR - c.t;
      const shape = dt < 0
        ? smooth01(1 + dt / pre)
        : smooth01(1 - dt / recovery);
      music[i] *= 1 - depth * shape;
    }
  }

  for (let i = 0; i < music.length; i++) {
    const t = (first + i) / SR;
    const up = fadeIn > 0 ? smooth01((t - from) / fadeIn) : 1;
    const down = fadeOut > 0 ? smooth01((to - t) / fadeOut) : 1;
    buf[first + i] += music[i] * up * down;
  }
}

// --- the timeline ----------------------------------------------------------------------
// CUES and MUSIC come from the edit file (--edit), which is the one description of
// the cut: the same file tells the assembly which frames go where. Each cue is
// { t, sfx, why }; `why` is only for humans and for the report.

// How loud each sound effect sits in the mix. The cascade's plucks are the
// game's own sound design and sit forward; clicks sit back.
const SFX_GAIN = { pick: 1.0, drop: 1.0, good: 1.0, bad: 1.0, win: 1.0, bell: 0.9, star1: 1.0, star2: 1.0, star3: 1.0, pluck0: 1.05, pluck1: 1.05, pluck2: 1.05, pluck3: 1.05 };

function build() {
  const buf = new Float64Array(Math.ceil(DUR * SR));

  // The music, where the edit says, and only there: gaps are deliberate hushes.
  for (const m of MUSIC) playPhrase(buf, m);

  // One sound per cue, at its moment. Each recipe keeps the game's own level (a
  // pluck is louder than a click, on purpose); only the trim below is applied.
  const trims = { pluck0: 0.85, pluck1: 0.85, pluck2: 0.85, pluck3: 0.85 };
  for (const c of CUES) {
    const trim = SFX_GAIN[c.sfx] ?? 1;
    if (c.sfx === 'bell') { bell(buf, c.t, 0.12 * trim); continue; }
    const fn = SFX[c.sfx];
    if (!fn) throw new Error('Unknown sound effect: ' + c.sfx);
    // Plucks take an optional level; the others use the game's default.
    if (c.sfx.startsWith('pluck')) fn(buf, c.t, 0.26 * (trims[c.sfx] ?? 1) * trim);
    else fn(buf, c.t);
  }

  // The signoff's held chord (its last bar) rings out under the last card.
  return buf;
}

// --- master: hit a loudness target, limit the peaks, then 16-bit PCM -----------------
// A web video sits at about -14 to -16 LUFS. We approximate integrated loudness
// with a K-weighted-ish RMS over 400 ms windows gated at -40 dB (a simplified
// ITU-R BS.1770), which is close enough to aim by; verify with ffmpeg's ebur128.
const buf = build();
const WIN = Math.floor(0.4 * SR);
function loudnessDb(x) {
  let sum = 0, n = 0;
  for (let s = 0; s + WIN <= x.length; s += WIN) {
    let e = 0;
    for (let i = s; i < s + WIN; i++) e += x[i] * x[i];
    const ms = e / WIN;
    if (ms > 1e-8) { sum += ms; n++; }                 // gate out silence
  }
  return n ? 10 * Math.log10(sum / n) : -Infinity;
}
const TARGET_LUFS = -16;
const gainDb = TARGET_LUFS - loudnessDb(buf);
const gain = Math.pow(10, gainDb / 20);
const CEIL = 0.89;                                     // leave headroom for AAC
const tail = Math.floor(0.35 * SR);
const out = new Int16Array(buf.length);
let peak = 0, limited = 0;
for (let i = 0; i < buf.length; i++) {
  let v = buf[i] * gain;
  if (i > buf.length - tail) v *= (buf.length - i) / tail;      // no click at the end
  // Soft limit: above 0.7, compress toward the ceiling with a smooth knee.
  const a = Math.abs(v);
  if (a > 0.7) { const over = a - 0.7, soft = 0.7 + (CEIL - 0.7) * Math.tanh(over / (CEIL - 0.7)); v = Math.sign(v) * soft; limited++; }
  peak = Math.max(peak, Math.abs(v));
  out[i] = Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
}

const header = Buffer.alloc(44);
header.write('RIFF', 0); header.writeUInt32LE(36 + out.length * 2, 4); header.write('WAVE', 8);
header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
header.writeUInt32LE(SR, 24); header.writeUInt32LE(SR * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
header.write('data', 36); header.writeUInt32LE(out.length * 2, 40);
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, Buffer.concat([header, Buffer.from(out.buffer)]));

// Report the facts a listener would otherwise have to judge by ear.
let rms = 0; for (let i = 0; i < out.length; i++) rms += out[i] * out[i];
rms = Math.sqrt(rms / out.length) / 32768;
const seconds = (out.length / SR).toFixed(2);
console.log(`score: ${seconds} s, ${SR} Hz mono 16-bit, ${(out.length * 2 / 1024 / 1024).toFixed(1)} MB -> ${OUT}`);
console.log(`levels: applied ${gainDb >= 0 ? '+' : ''}${gainDb.toFixed(1)} dB to reach about ${TARGET_LUFS} LUFS; peak ${peak.toFixed(3)}; ${limited} samples soft-limited (${(100 * limited / out.length).toFixed(2)}%)`);
console.log('verify with: ffmpeg -i score.wav -af ebur128 -f null -');
console.log(`cues: ${CUES.length}, from ${CUES[0].t.toFixed(2)} s to ${CUES[CUES.length - 1].t.toFixed(2)} s; music over ${MUSIC.reduce((a, m) => a + (m.to - m.from), 0).toFixed(1)} s of ${DUR.toFixed(1)} s`);
