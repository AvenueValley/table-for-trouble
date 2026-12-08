// Sound effects, synthesized with the Web Audio API — no audio files, no
// network. Sound is OFF by default; the player turns it on from the masthead,
// and the choice is remembered in localStorage (session metadata, not game
// state). There is no music: every recipe is a short one-shot tied to an event.

export type Sfx =
  | 'pick' | 'drop' | 'good' | 'bad' | 'bells'
  | 'pluck0' | 'pluck1' | 'pluck2' | 'pluck3'
  | 'win' | 'lose' | 'star1' | 'star2' | 'star3';

const KEY = 'tft-sound';

interface ToneSpec {
  type?: OscillatorType;
  f: number;
  /** Glide to this frequency over the note. */
  to?: number;
  /** Start offset in seconds. */
  t?: number;
  dur: number;
  gain?: number;
}

function tone(ctx: BaseAudioContext, out: AudioNode, s: ToneSpec): void {
  const t0 = ctx.currentTime + (s.t ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = s.type ?? 'sine';
  osc.frequency.setValueAtTime(s.f, t0);
  if (s.to) osc.frequency.exponentialRampToValueAtTime(s.to, t0 + s.dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(s.gain ?? 0.2, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + s.dur);
  osc.connect(g).connect(out);
  osc.start(t0);
  osc.stop(t0 + s.dur + 0.03);
}

interface NoiseSpec {
  t?: number;
  dur: number;
  gain?: number;
  freq: number;
  type?: BiquadFilterType;
}

/** A short burst of filtered noise; the buffer is seeded so it is identical every time. */
function noise(ctx: BaseAudioContext, out: AudioNode, s: NoiseSpec): void {
  const t0 = ctx.currentTime + (s.t ?? 0);
  const len = Math.max(1, Math.floor(ctx.sampleRate * s.dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let a = 0x2545f491;
  for (let i = 0; i < len; i++) {
    a ^= a << 13; a ^= a >>> 17; a ^= a << 5;
    data[i] = ((a >>> 0) / 4294967296) * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = s.type ?? 'lowpass';
  filter.frequency.value = s.freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(s.gain ?? 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + s.dur);
  src.connect(filter).connect(g).connect(out);
  src.start(t0);
}

function bell(ctx: BaseAudioContext, out: AudioNode, t: number, gain = 0.12): void {
  tone(ctx, out, { f: 1568, t, dur: 0.9, gain });
  tone(ctx, out, { f: 2093, t, dur: 0.7, gain: gain * 0.6 });
  tone(ctx, out, { f: 3136, t, dur: 0.35, gain: gain * 0.3 });
}

/** One recipe per event. Each takes the context, an output node and runs at "now". */
export const RECIPES: Record<Sfx, (ctx: BaseAudioContext, out: AudioNode) => void> = {
  pick: (c, o) => tone(c, o, { type: 'triangle', f: 620, to: 880, dur: 0.06, gain: 0.1 }),
  drop: (c, o) => {
    noise(c, o, { dur: 0.05, gain: 0.3, freq: 900 });
    tone(c, o, { f: 190, to: 90, dur: 0.1, gain: 0.35 });
  },
  good: (c, o) => {
    tone(c, o, { f: 880, dur: 0.16, gain: 0.16 });
    tone(c, o, { f: 1318.5, t: 0.08, dur: 0.24, gain: 0.16 });
  },
  bad: (c, o) => {
    tone(c, o, { type: 'triangle', f: 196, to: 98, dur: 0.26, gain: 0.3 });
    tone(c, o, { f: 98, to: 70, dur: 0.26, gain: 0.2 });
  },
  bells: (c, o) => { bell(c, o, 0); bell(c, o, 0.3); bell(c, o, 0.6); },
  // One pizzicato note per wave: the cascade climbs as it spreads.
  pluck0: (c, o) => { tone(c, o, { type: 'triangle', f: 261.6, dur: 0.2, gain: 0.26 }); noise(c, o, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  pluck1: (c, o) => { tone(c, o, { type: 'triangle', f: 329.6, dur: 0.2, gain: 0.26 }); noise(c, o, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  pluck2: (c, o) => { tone(c, o, { type: 'triangle', f: 392, dur: 0.2, gain: 0.26 }); noise(c, o, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  pluck3: (c, o) => { tone(c, o, { type: 'triangle', f: 523.3, dur: 0.24, gain: 0.26 }); noise(c, o, { dur: 0.02, gain: 0.12, freq: 2500 }); },
  win: (c, o) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, o, { type: 'triangle', f, t: i * 0.11, dur: 0.3, gain: 0.2 }));
    bell(c, o, 0.5, 0.1);
  },
  lose: (c, o) => {
    tone(c, o, { type: 'triangle', f: 392, to: 330, dur: 0.26, gain: 0.24 });
    tone(c, o, { type: 'triangle', f: 330, to: 262, t: 0.26, dur: 0.26, gain: 0.24 });
    tone(c, o, { type: 'triangle', f: 262, to: 185, t: 0.52, dur: 0.5, gain: 0.26 });
  },
  star1: (c, o) => tone(c, o, { f: 1318.5, dur: 0.3, gain: 0.16 }),
  star2: (c, o) => tone(c, o, { f: 1568, dur: 0.3, gain: 0.16 }),
  star3: (c, o) => tone(c, o, { f: 2093, dur: 0.45, gain: 0.16 }),
};

export const SFX_NAMES = Object.keys(RECIPES) as Sfx[];

/**
 * Render one recipe offline and return its peak sample value. Used by the
 * browser test to check every effect is audible and does not clip, since a
 * headless run cannot listen.
 */
export async function recipePeak(name: Sfx): Promise<number> {
  const ctx = new OfflineAudioContext(1, 44100 * 2, 44100);
  const master = ctx.createGain();
  master.gain.value = MASTER;
  master.connect(ctx.destination);
  RECIPES[name](ctx, master);
  const buf = await ctx.startRendering();
  const data = buf.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]!));
  return peak;
}

const MASTER = 0.6;

export class Sound {
  enabled: boolean;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  constructor() {
    let stored: string | null = null;
    try { stored = localStorage.getItem(KEY); } catch { /* storage blocked */ }
    this.enabled = stored === 'on';
  }

  /** Turn sound on/off and remember the choice. Turning on plays a tick (and unlocks audio). */
  setEnabled(on: boolean): void {
    this.enabled = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage blocked */ }
    if (on) this.play('pick');
  }

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = MASTER;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** Play one effect if sound is on. Never throws: audio is a garnish. */
  play(name: Sfx): void {
    if (!this.enabled) return;
    try {
      const ctx = this.ensure();
      if (!ctx || !this.master) return;
      RECIPES[name](ctx, this.master);
    } catch { /* ignore */ }
  }
}
