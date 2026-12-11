# Styling: the product's own art

The intro must look like the product, because it is followed immediately by the
product. A beautiful intro in a different visual language makes the cut to
gameplay feel like a different video. So the intro does not invent a style; it
reuses the product's.

## Use the real assets

| Asset | How |
| --- | --- |
| Fonts | Load the product's own font files with `@font-face`, same family names. Do not use host fonts: they differ between machines and break reproducibility. |
| Colours | Copy the design tokens from the product's stylesheet into the film as constants. If the tokens change, the film changes. |
| Logos and icons | Embed the product's SVG markup, or fetch the same file the page uses. |
| Generated art (portraits, tiles) | If the product generates art in JS, import that module and call it. The video then shows exactly what a player sees. |
| Copy | Quote the product's real strings. Do not write new lines for the video that the product does not say. |

Serve the film from a location where relative paths to these assets resolve,
or inline them. A film page that 404s on a font falls back silently to a system
font, and the render is wrong on every frame.

## The house style, as reusable moves

Whatever the product's style is, name its two or three signature moves and use
them in the intro. For Table for Trouble ("The Toy Reception"):

- **Thick ink outline + hard offset shadow, no blur.** `tools.toyShape()` draws
  this: shadow, fill, stroke.
- **Outlined display type.** `tools.outlinedText()` strokes text before filling.
- **Chunky rounded shapes**, pill buttons, dotted rules.
- **A limited palette**: linen, venue green, raspberry, gold, sky.

Motion that suits a chunky toy look: fast in, small overshoot, hard stop
(`easeOutBack` with a modest overshoot; `spring` with damping around 9–11 so it
peaks near 1.1, not 1.4). Avoid long soft eases and motion blur; they belong to
a different style.

## Type sizes for video

At 1920×1080: a title is 120–200 px, a line of copy is 56–72 px, a caption is
at least 36 px. Then check it at 240 px wide: if the title is still legible in
the thumbnail, the size is right.

## Determinism

- Every random choice uses `rng(seed)` or `hash(k, seed)` from `motion.js`.
  Never `Math.random()`.
- Heavy static art is drawn once into `tools.layer('name')` and blitted.
  Name layers per scene and call `dropLayers('scene3/')` if memory matters.
- A scene must not keep state between frames. Anything that changes over time
  is a function of `t`.

## A minimal film page

```html
<!doctype html><meta charset="utf-8"><title>intro</title>
<style>
  @font-face { font-family: "Product Display"; src: url("../../public/fonts/display.woff2") format("woff2"); }
  html, body { margin: 0; background: #141414; }
  canvas#film { display: block; }
</style>
<canvas id="film"></canvas>
<script type="module">
  import { defineFilm } from '../assets/film.js';
  import * as M from '../assets/motion.js';
  const INK = '#3B2330', LINEN = '#F7EBD3', RASPBERRY = '#D43D6B';
  defineFilm({
    timeline: [
      { dur: 3, fn(c, t, i, T) {
          c.fillStyle = LINEN; c.fillRect(0, 0, T.W, T.H);
          const u = M.easeOutBack(M.clamp(t / 0.6), 1.2);
          T.outlinedText('Table for Trouble', T.CX, T.CY, { font: '700 170px "Product Display"', fill: '#fff', ink: INK, lw: 12, alpha: M.clamp(t / 0.3) });
        } },
    ],
    format: { ar: '16:9', width: 1920 },
  });
</script>
```

Open it in a browser to watch it with a scrubber; render it with
`scripts/render.mjs`.
