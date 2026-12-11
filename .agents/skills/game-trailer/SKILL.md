---
name: game-trailer
description: Make a short trailer video for a web game or interactive site as code: an animated intro in the product's own art, real gameplay captured frame by frame at an exact frame rate, and a synthesised score. Use when asked for a demo video, trailer, GIF preview, Devpost/jam submission video, or product walkthrough of something that runs in a browser. Not for hand-drawn films, slide decks, or footage of native apps.
---

# Game trailer

Produce a trailer for something that already runs in a browser, without a
screen recorder and without a video editor. Two kinds of footage, one timeline:

- **Intro scenes**: an HTML page that draws each frame on a canvas. A frame is a
  pure function of its index, so the film is deterministic and re-renderable.
- **Gameplay**: the real product, in a real browser, frozen and stepped one
  frame at a time so nothing drops, stutters or drifts.

Everything is code and lives with the project, so a copy change or a new
feature means re-running one command, not re-recording by hand.

**Status of this skill:** the runtime, the renderer, the gameplay recorder and
the score synthesiser are built and proven on Table for Trouble (see
`examples/table-for-trouble`). The verifier (`scripts/verify.mjs`) is **not
written yet**. Check what exists before promising it.

## When to use which footage

| Use | When |
| --- | --- |
| Gameplay only | The product is self-explanatory and the deadline is close. One take file, one command. |
| Intro + gameplay | Judges will skim. The intro states the idea in the first seconds, in large type. |
| Intro only | A title sequence or an end card. Never for the whole video: the Relate/product showcase is the point. |

Keep the whole video under the limit the brief sets (Devpost: 2 minutes; aim
for 60–75 s). Front-load what judges score.

## Workflow

1. **Write the beat sheet first** (`references/beat-sheet.md`): start time,
   duration, what the viewer notices, the action, the sound cue. One row per
   scene. Get the structure right before drawing anything.
2. **Prove the gameplay recorder on one short take** before designing anything:
   ten seconds, the core action, encoded and probed. If the product's clocks
   resist stepping (see "What the recorder controls"), you need to know now.
3. **Frame the shot.** The viewport is the camera. Choose what fills it:
   scroll, hide chrome that is not the product, pick the aspect ratio.
   `references/capture.md`.
4. **Draw the intro in the product's own art**: its real fonts, colour tokens,
   logos, generated art. Link the product's own stylesheet rather than copying
   rules, and build any rasterised art in the film's `prepare(tools)` hook so
   readiness waits for it. `references/styling.md`.
5. **Finish one representative scene** and look at it at full size and at 240 px
   wide before building the rest. A contact sheet alone cannot judge a drawing.
6. **Assemble** the scenes and takes on one timeline, cut to the score.
7. **Verify the encoded file**, not the PNGs: duration, dimensions, frame
   count, that it decodes, and that the last frame is not blank.
8. **Hand the contact sheet and the file to a human.** You cannot watch video or
   hear audio. Say so, and say what to look at.

## What the recorder controls, and what it does not

These were measured on a live game, in Chromium 136 (Playwright's build).

| Clock in the product | Controlled by | Notes |
| --- | --- | --- |
| `setTimeout` / `setInterval` | Virtual time | Advance exactly 1/fps per frame. Verified: a 1300 ms chain fired at frames 31, 62, 93. |
| `requestAnimationFrame` | Virtual time | Callbacks run once per granted frame. |
| `performance.now()` | Virtual time | Physics that read it step correctly. |
| CSS transitions and keyframe animations | **Not** virtual time | Held at playback rate 0 and seeked by hand each frame. The recorder does this. |
| Web Worker messages | Virtual time, with a catch | A capture can stall while a Worker round-trip is in flight; the recorder grants 1 ms and retries. |
| Web Audio | Not captured | Offline-render the score separately. Mute the product while recording. |

Two traps that cost real time, so you do not repeat them:

- **`page.screenshot()` hangs after the first frame** while virtual time is
  paused, because it waits for a compositor frame that never comes. Capture
  through raw CDP (`Page.captureScreenshot`). The recorder does.
- **Clicks need real time.** An action is taken with time running, then the page
  settles (~150 ms) before freezing again. Clicking while frozen races the
  Worker and stalls the next capture. The recorder's `inRealTime` does this.

If the product renders on a fixed timestep of its own (a game loop with an
accumulator), stepping virtual time still works: grant exactly one product tick
per film frame.

## Writing a take

A take is a `.mjs` file that exports `{ url, readyJs, setup, css, steps }`. It
is a list of steps; `wait` and `drag` record frames, everything else acts
between frames. The full step list is at the top of `scripts/record.mjs`.

```js
{ do: 'click',    sel: '#start-reception' }
{ do: 'wait',     frames: 48 }                    // 2 s at 24 fps
{ do: 'waitUntil', js: "!document.getElementById('results').hidden", maxFrames: 90 }
```

Rules for takes:

- **Drive it like a player.** Real clicks on real selectors. Do not reach into
  the product's internals to force a state; the video would show something a
  player cannot do.
- **Dismissing a first-run dialog is a step**, done the way a player would. Do
  not pre-seed storage after load; it is too late, and the dialog then swallows
  every click.
- **Hold after each action** long enough to read the result: about 1–2 s.
- **Wait on a condition, not a guess.** `waitUntil` with a DOM expression beats
  a fixed frame count whenever the product's timing can vary on load.
- **Start the product's server in the take file** on a spare port, so the take
  is one command and leaves nothing running.

## Rendering

```sh
node scripts/render.mjs intro.html                    # -> out/<name>.mp4 + contact sheet
node scripts/render.mjs intro.html --grid 24          # 24 frames, one sheet, seconds
node scripts/render.mjs intro.html --strip 48,12      # 12 consecutive frames from 48
node scripts/render.mjs intro.html --only 0,37,74     # full-size stills
node scripts/record.mjs take.mjs                      # -> out/<name>-frames/NNNN.png
```

`--grid` is the first thing to look at and the cheapest. `--strip` is for fast
action: motion is only visible in consecutive frames. `--only` is for detail.
Previews never replace a full render.

The score is a script, like everything else:

```sh
node scripts/score.mjs --out out/score.wav --duration 64   # then check with ffmpeg's ebur128
```

It uses the product's own sound-effect recipes (copy them from the product's
audio module), adds a waltz underneath, and normalises to about −16 LUFS. You
cannot hear it, so trust the meter: `ffmpeg -i score.wav -af ebur128 -f null -`
should report an integrated loudness near −16 and a loudness range under
about 12 LU. Aim for the web-video norm of −14 to −16.

Stitching takes and intro scenes, and muxing the score, is plain ffmpeg:

```sh
ffmpeg -framerate 24 -i intro-frames/%04d.png -framerate 24 -i take-frames/%04d.png \
  -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0[v]" -map "[v]" -c:v libx264 -pix_fmt yuv420p -crf 17 film.mp4
ffmpeg -i film.mp4 -i score.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest final.mp4
```

## Quality gates

**Framing:** the subject fills the frame; text that must be read is at least
about 28 px tall at 1080p; nothing important sits in the outer 5 % (players
round corners and overlay controls); the page's own chrome is shown only when it
is the product.

**Motion:** no action is clipped by a cut; each beat lands and is held long
enough to read; a drag animates over several frames rather than jumping.

**Capture:** zero page errors in `<name>-take.json`; the frame count equals the
sum of the take's `wait`/`drag` frames plus one; no two consecutive frames are
identical during motion, and no frame is blank.

**Delivery:** duration within the brief's limit; even dimensions; H.264
`yuv420p` with `+faststart`; AAC audio if scored; the file decodes end to end;
the last frame holds long enough to read.

**Sound:** integrated loudness about −16 LUFS (measure with `ebur128`); true
peak under −1 dBTP; no silent stretch longer than the final chord's ring-out.

**Honesty:** report what you could not check. You cannot see motion or hear
sound; a human has to.

## Traps that cost real time

- **An `@import` placed after `@font-face` is silently ignored.** The portrait
  classes then compute to black and every face rasterises as a black disc.
  `<link>` the product's stylesheet instead.
- **A rasterised SVG inherits no page CSS.** Not the class rules, not the
  variables. Freeze each element's computed paint into inline attributes before
  serialising (see `freezePaint` in the ribbons example).
- **Rasterising during a frame draw is too late.** The renderer has already been
  told the film is ready. Build art in `prepare(tools)` and register it with
  `tools.whenReady(promise)`.
- **A page with no icon requests `/favicon.ico`** and logs a 404, which the
  renderer treats as an error. Declare an inline icon; the renderer also
  excuses that one message.

## Known limits

- Chromium only (the stepping uses its DevTools protocol). Firefox and WebKit
  cannot be recorded this way.
- Real-time capture is deliberately unsupported. If a product cannot be stepped
  (a third-party embed, a Webcam feed), record that part some other way.
- CSS animations are seeked by hand, so an animation started by a timer the
  recorder did not witness may start a frame late.
- Fonts must be available to the film page as files. `handText`-style host fonts
  differ between machines.

## Provenance

Written for Table for Trouble (Relate by Neo4j hackathon, Dec 2026). The
architecture, a pure `drawFrame(i)` exported from a canvas and encoded offline,
follows the approach of 9r4n4y's `hand-drawn-canvas-animation` skill, which its
author shared publicly. That skill carries no licence, so **no code was taken
from it**: this engine, renderer and recorder were written from scratch, and the
gameplay recorder (virtual time + raw CDP capture) is not part of it. This
skill is about a product's own art and real footage, not a hand-drawn look.
