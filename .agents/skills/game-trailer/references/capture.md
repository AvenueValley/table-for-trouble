# Capturing gameplay

The recorder (`scripts/record.mjs`) freezes the product and steps it. This is
what was learned making it work on a live game, so the next take starts from
there.

## The one-loop

For each frame:

1. **Pause**, then **grant exactly 1000/fps ms** of virtual time. Every JS
   timer that comes due in that slice fires, once.
2. **Seek CSS animations by hand.** Virtual time does not move them. Each
   `Animation` object is paused and given `currentTime = (filmTime - start)`.
   A newly seen animation is recorded as starting at the current film time.
3. **Capture through `Page.captureScreenshot`** (raw CDP). If it stalls, a
   Worker round-trip is probably in flight: grant 1 ms and capture again.

## Set the viewport, and set it once

`{ width: 1920, height: 1080, deviceScaleFactor: 1 }`. The screenshot is the
viewport, so:

- **Decide what the frame is.** If the product is a tall page, the top of the
  page is the top of the frame. Scroll (`{ do: 'scroll', y: 900 }`) to bring the
  product's hero into view, and check the first frame.
- **Hide what is not the product**, sparingly, with the take's `css`: carets,
  scrollbars (`::-webkit-scrollbar { display: none }`), a debug banner. Never
  hide a control the video then pretends to use.
- **Do not change `deviceScaleFactor` to zoom.** That changes layout in ways a
  player would never see. To enlarge something, make the viewport smaller and
  let the product's responsive layout do it, or film that moment in the intro.

## Actions run in real time

`click`, `hover`, `key`, `eval` and `scroll` happen with time running:

```
advance time -> (small settle) -> act -> settle ~150 ms -> pause
```

The settle is not optional. A click often starts a Worker round-trip; freezing
in the middle of it makes the next capture hang. `settleMs` in the take tunes it
(raise it for a slow product; 150 ms was right for the game).

## Steps

| Step | Records frames? | Use |
| --- | --- | --- |
| `wait { frames }` | yes | A hold. Always hold after an action. |
| `drag { from, to, frames }` | yes | A smooth pointer drag: the pointer eases across while the product's drag logic runs. |
| `waitUntil { js, maxFrames }` | yes | Wait on a DOM condition instead of guessing a count. |
| `click { sel, force? }` | no | A real click through the product's event path. |
| `hover { sel }` | no | Show a hover state. |
| `key { key }` | no | Escape, Enter, a shortcut. |
| `scroll { x, y }` | no | Reframe a tall page. |
| `eval { js }` | no | Read state, or set something a player could set. |
| `seek { css }` | no | Force all CSS animations to one instant (rare). |

## Take-file contract

```js
export default {
  url: 'http://localhost:8095/',
  readyJs: 'document.querySelectorAll(".seat").length > 0', // or null
  readyTimeout: 30000,
  settleMs: 150,
  setup: [ /* steps run in real time before the first frame */ ],
  css: '/* injected after setup */',
  steps: [ /* the take */ ],
};
```

Start the product's server inside the take file, on a port nothing else uses,
and kill it on exit. Then the take is one command.

## Things that went wrong, so they need not go wrong again

- **The first-run dialog swallowed every click.** A product that shows a
  welcome dialog on first visit must have `{ do: 'click', sel: '#dismiss' }` as
  a setup step. Setting localStorage after `load` is too late: the dialog has
  already opened.
- **`page.screenshot()` hung after the first frame.** It waits for a compositor
  frame. Use raw CDP capture.
- **A capture stalled on the very first frame.** The freeze raced a Worker
  round-trip begun by the previous click. Settle in real time before freezing.
- **The first attempt at stepping waited on the wrong event.**
  `Emulation.virtualTimeBudgetExpired` arrives after the budget is spent, and
  awaiting it before touching the page deadlocks. Grant, then make any CDP
  round-trip; it resolves when the budget is used up.
- **CSS animations looked frozen.** They do not follow virtual time. Seek them.
- **A drag jumped instead of animating.** The pointer has to move a little per
  frame with time stepping in between; that is what the `drag` step does.

## Judging a take without watching it

You cannot play video. Do these instead, and then hand over:

- `ffmpeg -i take.mp4 -vf "fps=3,scale=384:-2,tile=6x6" -frames:v 1 contact.jpg`
  and look at the sheet for order and pacing.
- Open three frames at full size: the first, one mid-action, the last.
- Check `ffprobe` for dimensions, frame rate, frame count and duration.
- Check `<name>-take.json`: `errors` must be empty; `frames` must equal the sum
  of the take's `wait`/`drag` frames plus one.
- For motion, subtract consecutive frames and look at the difference: it should
  be near zero during a hold and non-zero during a drag.
