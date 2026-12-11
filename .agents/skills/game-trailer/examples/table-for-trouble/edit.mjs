// The edit, as data: one source of truth for the cut. Both the score (so every
// sound lands on its picture) and the assembly (so the picture is cut the same
// way) read this file. Times are seconds from the start of the trailer.
//
// Durations are those of the rendered footage (24 fps), so change a scene and
// its numbers here in the same commit.

/** Scenes in order. `at` is derived; `dur` is the footage's real length.
 *  `in`: how the scene ENTERS. 'cut' is a hard cut. 'dissolve' fades from the
 *  previous scene's LAST FRAME (held) over the first `inDur` seconds of this
 *  one. Scenes do not overlap in time: `at` is still the plain running total,
 *  so every sound cue keeps its time. A scene that animates in from an empty
 *  frame (guests sliding in, a band growing) must enter on a dissolve, or its
 *  blank first frame flashes on its own. */
export const SCENES = [
  { name: 'title-card',   dur: 3.0,        in: 'cut',      note: 'the name lands, then the subtitle' },
  { name: 'ribbons',      dur: 12.208333,  in: 'dissolve', inDur: 0.5, note: 'three true relationships draw themselves' },
  { name: 'hint',         dur: 8.0,        in: 'dissolve', inDur: 0.5, note: 'the question, then the engine’s real answer' },
  { name: 'trailer-game', dur: 24.0,       in: 'cut',      note: 'real gameplay: the full chart is there from frame one' },
  { name: 'end-card',     dur: 6.5,        in: 'dissolve', inDur: 0.6, note: 'what it is, and what it runs on' },
];

let acc = 0;
for (const s of SCENES) { s.at = acc; acc += s.dur; }
export const TOTAL = acc;

/** Where the gameplay take's beats fall, measured from its frames. */
export const GAME = Object.fromEntries(Object.entries({
  hintShown: 2.25,     // the hint card appears
  swapLands: 5.96,     // the guests have traded seats
  reception: 8.54,     // Begin the reception: the room dims
  beat: [8.92, 10.25, 11.58, 12.92, 14.17],   // the cascade's beats, ~1.3 s apart
  results: 16.83,      // The Place Card Post
  cypher: 19.42,       // push-in on the Cypher
}).map(([k, v]) => [k, Array.isArray(v) ? v.map((t) => t + SCENES[3].at) : v + SCENES[3].at]));

/** Every cue, with the sound for it. Absolute time, in seconds. */
export const CUES = [
  // --- title card
  { t: 0.6, sfx: 'bell', why: 'the title lands' },
  // --- ribbons: a pluck as each ribbon draws (3.0 + 0.7 s into each 3.0 s beat)
  { t: SCENES[1].at + 0.7, sfx: 'pluck0', why: 'feud ribbon' },
  { t: SCENES[1].at + 3.7, sfx: 'pluck1', why: 'partner ribbon' },
  { t: SCENES[1].at + 6.7, sfx: 'pluck2', why: 'debt ribbon; its arrowhead' },
  { t: SCENES[1].at + 9.9, sfx: 'pluck3', why: '"has connections."' },
  // --- hint
  { t: SCENES[2].at + 0.1, sfx: 'pick', why: '"Who should swap?"' },
  { t: SCENES[2].at + 1.55, sfx: 'drop', why: 'the button is pressed' },
  { t: SCENES[2].at + 2.45, sfx: 'good', why: 'the card answers' },
  { t: SCENES[2].at + 4.5, sfx: 'pick', why: 'the trade arrow' },
  // --- gameplay (measured)
  { t: GAME.hintShown, sfx: 'pick', why: 'the hint button' },
  { t: GAME.swapLands - 0.25, sfx: 'drop', why: 'the swap lands' },
  { t: GAME.swapLands, sfx: 'good', why: 'it was a good swap' },
  { t: GAME.reception, sfx: 'pick', why: 'Begin the reception' },
  ...GAME.beat.map((t, k) => ({ t, sfx: ['pluck0', 'pluck1', 'pluck2', 'pluck3', 'pluck3'][k], why: `cascade beat ${k + 1}` })),
  { t: GAME.results, sfx: 'win', why: 'The Place Card Post' },
  { t: GAME.results + 0.35, sfx: 'star1', why: 'star 1' },
  { t: GAME.results + 0.7, sfx: 'star2', why: 'star 2' },
  { t: GAME.results + 1.05, sfx: 'star3', why: 'star 3' },
  { t: GAME.cypher, sfx: 'bell', why: 'push-in on the Cypher' },
  // --- end card
  { t: SCENES[4].at + 0.3, sfx: 'bell', why: 'the name again' },
  { t: SCENES[4].at + 2.9, sfx: 'win', why: '"Powered by Relate"' },
];

/** The music: where it plays, how loud, how quick. Gaps are deliberate (a hush while something is read). */
export const MUSIC = [
  { from: 0.0, to: SCENES[1].at + SCENES[1].dur, gain: 0.55, bpm: 132, fadeIn: 0.8, fadeOut: 0.9, why: 'intro: the title and the ribbons' },
  { from: SCENES[2].at + 0.2, to: SCENES[2].at + SCENES[2].dur, gain: 0.30, bpm: 132, fadeIn: 0.5, fadeOut: 0.7, why: 'the hint, quieter so the card can be read' },
  { from: SCENES[3].at + 0.1, to: GAME.reception, gain: 0.40, bpm: 132, fadeIn: 0.8, fadeOut: 0.25, why: 'gameplay: the hint and the swap' },
  { from: GAME.reception, to: GAME.results + 2.2, gain: 0.50, bpm: 156, fadeIn: 0.25, fadeOut: 0.8, why: 'the reception: quicker' },
  { from: GAME.cypher, to: SCENES[4].at + SCENES[4].dur - 0.6, gain: 0.24, bpm: 132, fadeIn: 0.8, fadeOut: 1.6, why: 'the Cypher, then the end card' },
];
