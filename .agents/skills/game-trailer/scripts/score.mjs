#!/usr/bin/env node
// Synthesises the trailer's score as a WAV file: music plus the game's own sound
// effects, placed on the beat sheet's timeline. Pure Node, no browser, no
// samples. The instruments are the game's (src/ui/sound.ts): the same
// pizzicato plucks, bells and star chimes a player hears, so the trailer's
// stings match the product.
//
//   node score.mjs [--out out/score.wav] [--duration 64] [--cue name=time ...]
//
// The piece is a short waltz (3/4): an "oom-pah-pah" on a soft triangle bass
// with off-beat chords, and a pizzicato melody that is literally the game's
// four cascade plucks. It ends on a held chord with bells.
//
// Output is deterministic: the same arguments give byte-identical audio.
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), flags = new Map();
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) flags.set(args[i], args[++i]);
const SR = 48000;
const DUR = Number(flags.get('--duration') || 64);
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
  // The four cascade plucks: C E G C'. They double as the waltz's melody notes.
  pluck0: (b, t, g = 0.26) => { tone(b, t, { type: 'triangle', f: 261.6, dur: 0.2, gain: g }); noise(b, t, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  pluck1: (b, t, g = 0.26) => { tone(b, t, { type: 'triangle', f: 329.6, dur: 0.2, gain: g }); noise(b, t, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  pluck2: (b, t, g = 0.26) => { tone(b, t, { type: 'triangle', f: 392, dur: 0.2, gain: g }); noise(b, t, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  pluck3: (b, t, g = 0.26) => { tone(b, t, { type: 'triangle', f: 523.3, dur: 0.24, gain: g }); noise(b, t, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  star1: (b, t) => tone(b, t, { f: 1318.5, dur: 0.3, gain: 0.16 }),
  star2: (b, t) => tone(b, t, { f: 1568, dur: 0.3, gain: 0.16 }),
  star3: (b, t) => tone(b, t, { f: 2093, dur: 0.45, gain: 0.16 }),
  win: (b, t) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(b, t + i * 0.11, { type: 'triangle', f, dur: 0.3, gain: 0.2 })); bell(b, t + 0.5, 0.1); },
};

// --- the waltz --------------------------------------------------------------------------
// Chords in C: I (C E G), IV (F A C), V (G B D), vi (A C E). Four bars, repeated.
const H = { C3: 130.81, F3: 174.61, G3: 196.0, A3: 220.0, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25 };
const CHORDS = [
  { root: H.C3, notes: [H.C4, H.E4, H.G4] },     // I
  { root: H.F3, notes: [H.F4, H.A4, H.C5] },     // IV
  { root: H.G3, notes: [H.G4, H.B4, H.D4] },     // V
  { root: H.A3, notes: [H.A4, H.C5, H.E4] },     // vi
];
// One melody note per bar (the game's plucks), as [string index, chord step].
const MELODY = [0, 1, 2, 3, 2, 1, 0, 1];

/** Play the waltz from `from` to `to` seconds at `bpm`, fading in and out. */
function waltz(buf, from, to, { bpm = 132, gain = 0.5, fadeIn = 1.2, fadeOut = 1.5 } = {}) {
  const beat = 60 / bpm;                 // one beat = one waltz step
  let step = 0;
  for (let t = from; t < to; t += beat, step++) {
    const u = Math.min(1, (t - from) / fadeIn, (to - t) / fadeOut);
    const g = gain * Math.max(0, u);
    const bar = Math.floor(step / 3) % CHORDS.length;
    const inBar = step % 3;
    const ch = CHORDS[bar];
    if (inBar === 0) {
      // The "oom": a bass note that rings through the beat.
      tone(buf, t, { type: 'triangle', f: ch.root, dur: beat * 1.8, gain: 0.30 * g, floorDb: -26 });
    } else {
      // The "pah": the chord, softer and shorter, but a ring rather than a click.
      for (const f of ch.notes) tone(buf, t, { type: 'triangle', f, dur: beat * 1.1, gain: 0.11 * g, floorDb: -22 });
    }
    // The melody: a pluck on the downbeat of every other bar, climbing.
    if (inBar === 0 && step % 6 === 0) {
      const m = MELODY[(step / 6) % MELODY.length];
      SFX[['pluck0', 'pluck1', 'pluck2', 'pluck3'][m]](buf, t, 0.2 * g);
    }
  }
}

// --- the timeline ----------------------------------------------------------------------
// Cues: the places where picture and sound must line up. Keep in step with the
// beat sheet (references/beat-sheet.md) and the final cut.
const CUES = {
  title: 0.6,        // the title lands
  ribbons: [4.0, 5.0, 6.0, 7.0],  // each ribbon draws
  hint: 12.0,        // "Who should swap?"
  tagline: 17.5,
  swap: 27.0,        // the guest lands in the new seat
  reception: 31.0,   // Begin the reception
  beat: [32.3, 33.6, 34.9, 36.2, 37.5], // the cascade's beats, 1300 ms apart
  results: 46.0,
  stars: [46.6, 46.95, 47.3],
  cypher: 53.0,
  end: 60.0,
};

function build() {
  const buf = new Float64Array(Math.ceil(DUR * SR));
  // Music: under the intro, out for the hint, back in for the reception, thinning to the end.
  // Music runs under everything, and changes with the picture: fuller for the
  // intro, a hush while the hint is read, a lift and a quicker tempo for the
  // reception, then thinning out to the end.
  waltz(buf, 0.0, 11.4, { bpm: 132, gain: 0.55, fadeIn: 0.8, fadeOut: 0.9 });     // intro: ribbons
  waltz(buf, 12.4, 20.0, { bpm: 132, gain: 0.30, fadeIn: 0.5, fadeOut: 0.8 });    // the hint, quieter
  waltz(buf, 20.6, 30.6, { bpm: 132, gain: 0.42, fadeIn: 0.8, fadeOut: 0.6 });    // gameplay: the swap
  waltz(buf, 31.0, 45.2, { bpm: 156, gain: 0.5, fadeIn: 0.25, fadeOut: 0.8 });    // the reception: quicker
  waltz(buf, 48.4, 59.0, { bpm: 132, gain: 0.22, fadeIn: 0.8, fadeOut: 1.4 });    // results and the Cypher

  // Sfx on the cues.
  bell(buf, CUES.title, 0.1);                                   // the title lands
  CUES.ribbons.forEach((t, k) => SFX[['pluck0', 'pluck1', 'pluck2', 'pluck3'][k % 4]](buf, t, 0.22));
  SFX.pick(buf, CUES.hint);                                     // click: Who should swap?
  SFX.good(buf, CUES.hint + 0.9);                               // the card answers
  SFX.pick(buf, CUES.swap - 1.4); SFX.drop(buf, CUES.swap);     // pick a guest, then the swap lands
  SFX.good(buf, CUES.swap + 0.15);                              // it was a good swap
  SFX.pick(buf, CUES.reception);                                // Begin the reception
  // The cascade's own sound: a pluck per beat, climbing. That IS the game's sound design.
  CUES.beat.forEach((t, k) => SFX[['pluck0', 'pluck1', 'pluck2', 'pluck3', 'pluck3'][k]](buf, t, 0.3));
  SFX.win(buf, CUES.results);                                   // the morning after
  CUES.stars.forEach((t, k) => SFX[['star1', 'star2', 'star3'][k]](buf, t));
  // The end: a held chord and bells.
  for (const f of [H.C4, H.E4, H.G4, H.C5]) tone(buf, CUES.end, { type: 'triangle', f, dur: 3.2, gain: 0.07 });
  bell(buf, CUES.end + 0.1, 0.12); bell(buf, CUES.end + 0.7, 0.08);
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
console.log(`cues: ${Object.entries(CUES).map(([k, v]) => `${k}=${Array.isArray(v) ? v.join('+') : v}`).join('  ')}`);
