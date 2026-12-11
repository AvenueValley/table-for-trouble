// Motion maths for a trailer. Every function here is PURE: a function of its
// arguments with no hidden state, so the same frame always draws the same
// pixels. That is what makes a film re-renderable and seekable.
//
// Conventions: t is seconds. Easing functions map 0..1 to 0..1. Springs may
// overshoot past 1. Nothing reads the clock.

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, u) => a + (b - a) * u;

/** 0 before `start`, 1 after `start + dur`, eased in between. The workhorse. */
export const tween = (t, start, dur, ease = easeOutCubic) =>
  dur <= 0 ? (t < start ? 0 : 1) : ease(clamp((t - start) / dur));

// --- easing -------------------------------------------------------------------
export const linear = (u) => u;
export const easeInQuad = (u) => u * u;
export const easeOutQuad = (u) => 1 - (1 - u) * (1 - u);
export const easeInCubic = (u) => u * u * u;
export const easeOutCubic = (u) => 1 - Math.pow(1 - u, 3);
export const easeInOutCubic = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const easeOutQuint = (u) => 1 - Math.pow(1 - u, 5);
export const easeInOutSine = (u) => -(Math.cos(Math.PI * u) - 1) / 2;
export const easeOutExpo = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u));
/** Overshoots then settles: for things that land with a bounce. */
export const easeOutBack = (u, s = 1.7) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2);

/** A damped spring starting at t0: 0 before, overshooting toward 1 after. */
export function spring(t, t0, { freq = 3.2, damp = 6 } = {}) {
  const x = t - t0;
  if (x <= 0) return 0;
  return 1 - Math.exp(-damp * x) * Math.cos(2 * Math.PI * freq * x);
}

/** A decaying wobble after an impact at t0. Add it to a settled position. */
export function settle(t, t0, amp = 1, freq = 9, decay = 7) {
  const x = t - t0;
  if (x <= 0) return 0;
  return amp * Math.exp(-decay * x) * Math.sin(2 * Math.PI * freq * x);
}

// --- keyframes ----------------------------------------------------------------
/**
 * Piecewise keyframes: keys = [[time, value, ease?], ...] in time order.
 * Values are numbers. The optional ease applies to the segment LEAVING that key.
 */
export function key(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let k = 0; k < keys.length - 1; k++) {
    const [t0, v0, ease = easeInOutCubic] = keys[k];
    const [t1, v1] = keys[k + 1];
    if (t < t1) return lerp(v0, v1, ease(clamp((t - t0) / (t1 - t0))));
  }
  return keys[keys.length - 1][1];
}

/** The same for [x, y] pairs: keys = [[time, [x, y], ease?], ...]. */
export function keyPair(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let k = 0; k < keys.length - 1; k++) {
    const [t0, [x0, y0], ease = easeInOutCubic] = keys[k];
    const [t1, [x1, y1]] = keys[k + 1];
    if (t < t1) { const u = ease(clamp((t - t0) / (t1 - t0))); return [lerp(x0, x1, u), lerp(y0, y1, u)]; }
  }
  return keys[keys.length - 1][1];
}

/** Straight-line travel a -> b with an arc of height `lift` (positive = up). */
export function arc(a, b, u, lift = 0) {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(Math.PI * u) * lift];
}

// --- deterministic randomness ---------------------------------------------------
/** A small seeded PRNG (mulberry32). Same seed, same sequence, on every machine. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 0..1 hash of an integer pair: for per-item variation that does not flicker. */
export function hash(k, seed = 0) {
  let x = Math.imul(k ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(seed + 0x165667b1, 0xc2b2ae35);
  x ^= x >>> 13;
  x = Math.imul(x, 0x27d4eb2d);
  x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}

/** Smooth 1-D value noise in [-1, 1]. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i, seed), hash(i + 1, seed), u) * 2 - 1;
}

/** A gentle organic drift: sum of two sines with per-seed phases. */
export function drift(t, seed = 0, amp = 1, freq = 0.6) {
  const p1 = hash(seed, 11) * Math.PI * 2, p2 = hash(seed, 23) * Math.PI * 2;
  return amp * (0.7 * Math.sin(2 * Math.PI * freq * t + p1) + 0.3 * Math.sin(2 * Math.PI * freq * 2.3 * t + p2));
}

// --- holds and repetition -------------------------------------------------------
/** True for `hold` seconds every `period` seconds, starting at t0: a stepped "on twos" look. */
export const steps = (t, period, t0 = 0) => period <= 0 ? t : t0 + Math.floor((t - t0) / period) * period;

/** A blink-and-hold: 1 for `on` seconds every `every` seconds. */
export const blink = (t, every, on = 0.08, t0 = 0) => ((t - t0) % every + every) % every < on ? 1 : 0;

/** Fades in over `in` and out over `out`, across a total duration. */
export function envelope(t, dur, fadeIn = 0.3, fadeOut = 0.3) {
  return Math.min(tween(t, 0, fadeIn, linear), 1 - tween(t, dur - fadeOut, fadeOut, linear));
}
