// The film runtime. A trailer is an HTML page that calls defineFilm() with a
// list of scenes. From then on, drawing frame i is a PURE function of i: the
// same frame is the same pixels, on every render, on every seek.
//
// The contract (the renderer and recorder depend on exactly these):
//   window.__ready   true once fonts and images are decoded
//   window.__error   a string if the film failed to load
//   window.__frame(i)  the frame as a PNG data URL
//   window.__grid(n)   n evenly spaced frames, tiled into one sheet
//   window.__strip(a, n) n consecutive frames from a, tiled
//   window.__NDRAW, __fps, __size
//   window.__wav()    the score as a base64 WAV, if the film defines one
//
// The same runtime plays the film live in a browser (with a scrubber), so a
// human can watch it without rendering.
//
// Written fresh for this project. The design follows the pure-frame,
// canvas-captured architecture popularised by 9r4n4y's
// hand-drawn-canvas-animation skill; no code is taken from it.

export function defineFilm({ timeline, fps = 24, format = {}, score = null, prepare = null }) {
  if (![12, 24, 30].includes(fps)) throw new Error('film fps must be 12, 24 or 30');
  if (!Array.isArray(timeline) || timeline.length === 0) throw new Error('timeline needs at least one scene');
  for (const s of timeline) {
    if (!(s.dur > 0) || typeof s.fn !== 'function') throw new Error('each scene needs dur > 0 and fn(ctx, t, i, tools)');
  }

  // --- format: the short side is 1080 units; the long side follows the aspect ratio.
  const qs = new URLSearchParams(location.search);
  const arRaw = qs.get('ar') || format.ar || '16:9';
  const [aw, ah] = arRaw.split(/[:x/]/).map(Number);
  if (!(aw > 0 && ah > 0)) throw new Error('bad aspect ratio: ' + arRaw);
  const landscape = aw >= ah;
  const W = landscape ? Math.round((1080 * aw) / ah) : 1080;
  const H = landscape ? 1080 : Math.round((1080 * ah) / aw);
  const OUT_W = Math.round(qs.get('w') ? +qs.get('w') : (format.width || W));
  const OUT_H = Math.max(2, 2 * Math.round((OUT_W * H) / W / 2)); // even, for H.264
  const S = OUT_W / W;

  const cv = document.getElementById('film');
  if (!cv) throw new Error('the page needs <canvas id="film">');
  cv.width = OUT_W; cv.height = OUT_H;
  const ctx = cv.getContext('2d');

  const DUR = timeline.reduce((a, s) => a + s.dur, 0);
  const NDRAW = Math.max(1, Math.round(DUR * fps));

  // --- the layer cache: heavy static art is drawn once per scene and reused.
  const layers = new Map();
  function layer(name, w = W, h = H) {
    let c = layers.get(name);
    if (!c) { c = document.createElement('canvas'); c.width = Math.round(w * S); c.height = Math.round(h * S); layers.set(name, c); }
    return c;
  }
  // Deleting during iteration is safe for a Map: current entries are visited once.
  function dropLayers(prefix = '') { for (const k of layers.keys()) if (k.startsWith(prefix)) layers.delete(k); }

  /** Draw a path so that it reveals from 0..1 along its length (a ribbon drawing itself). */
  function reveal(path, u, { from = 0, to = 1 } = {}) {
    const len = path.getTotalLength ? path.getTotalLength() : 0;
    return { dash: [len], offset: len * (1 - (from + (to - from) * u)) };
  }

  /** Build a Path2D from points with a smooth curve through them (Catmull-Rom -> Bezier). */
  function smoothPath(pts, closed = false) {
    const p = new Path2D();
    if (pts.length < 2) return p;
    const n = pts.length;
    const P = (k) => closed ? pts[((k % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, k))];
    p.moveTo(pts[0][0], pts[0][1]);
    const last = closed ? n : n - 1;
    for (let k = 0; k < last; k++) {
      const p0 = P(k - 1), p1 = P(k), p2 = P(k + 1), p3 = P(k + 2);
      p.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
        p2[0], p2[1],
      );
    }
    if (closed) p.closePath();
    return p;
  }

  /** A rounded rectangle path, in world units. */
  function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    const p = new Path2D();
    p.moveTo(x + rr, y);
    p.lineTo(x + w - rr, y); p.quadraticCurveTo(x + w, y, x + w, y + rr);
    p.lineTo(x + w, y + h - rr); p.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    p.lineTo(x + rr, y + h); p.quadraticCurveTo(x, y + h, x, y + h - rr);
    p.lineTo(x, y + rr); p.quadraticCurveTo(x, y, x + rr, y);
    p.closePath();
    return p;
  }

  /**
   * The house style's signature: a shape with a thick ink outline and a hard,
   * offset shadow (no blur). Draw shadow first, then the shape, then the stroke.
   */
  function toyShape(draw, { x = 0, y = 0, fill = '#fff', ink = '#3B2330', lw = 5, shadow = 7, alpha = 1 } = {}) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.save(); ctx.translate(x + shadow, y + shadow); ctx.fillStyle = 'rgba(59,35,48,.28)'; draw(ctx); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = fill; draw(ctx); ctx.fill();
    if (lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.restore();
    ctx.restore();
  }

  /** Text on a baseline, centred, with an optional thick ink outline (the logo look). */
  function outlinedText(text, x, y, { font = '700 80px sans-serif', fill = '#fff', ink = '#3B2330', lw = 10, align = 'center', alpha = 1, spacing = 0 } = {}) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
    if (lw > 0) { ctx.lineJoin = 'round'; ctx.lineWidth = lw * 2; ctx.strokeStyle = ink; ctx.strokeText(text, x, y); }
    ctx.fillStyle = fill; ctx.fillText(text, x, y);
    ctx.restore();
  }

  /** Wrap text to a width; returns the lines. Uses the CURRENT ctx font. */
  function wrap(text, maxW) {
    const words = String(text).split(/\s+/), lines = []; let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  // A film that rasterises art (portraits, logos) registers the work here; the
  // renderer does not start until every promise has settled.
  const pending = new Set();
  function whenReady(p) { pending.add(Promise.resolve(p).catch((e) => console.error('asset failed to load', e))); return p; }

  const tools = { W, H, CX: W / 2, CY: H / 2, S, OUT_W, OUT_H, landscape, layer, dropLayers, reveal, smoothPath, roundRect, toyShape, outlinedText, wrap, whenReady };

  // Let the film build its art BEFORE readiness is decided. Rasterising during a
  // frame draw is too late: the renderer has already been told the film is ready.
  if (prepare) prepare(tools);

  // --- which scene owns global frame i, and how far into it we are.
  function locate(i) {
    if (!Number.isInteger(i) || i < 0 || i >= NDRAW) throw new RangeError('frame outside film: ' + i);
    const t = i / fps;
    let acc = 0;
    for (let k = 0; k < timeline.length; k++) {
      const s = timeline[k];
      if (t < acc + s.dur - 1e-9 || k === timeline.length - 1) return { scene: s, k, t, tau: t - acc, i };
      acc += s.dur;
    }
    throw new Error('unreachable');
  }

  let currentScene = -1;
  function drawFrame(i) {
    const L = locate(i);
    // A new scene invalidates its cached layers only if it asks (name them per scene).
    if (L.k !== currentScene) { currentScene = L.k; if (L.scene.reset) L.scene.reset(tools); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, OUT_W, OUT_H);
    ctx.save();
    ctx.scale(S, S);            // scenes draw in world units
    try { L.scene.fn(ctx, L.tau, i, tools); }
    catch (e) { console.error(`frame ${i} (scene ${L.k}, ${L.tau.toFixed(2)}s) threw`, e); throw e; }
    ctx.restore();
  }

  // --- export hooks -------------------------------------------------------------
  const frameKey = (i) => { const L = locate(i); return `${L.k}|${L.tau.toFixed(6)}`; };
  let lastKey = null, lastPng = null;
  window.__frame = (i) => {
    const k = frameKey(i);
    if (k === lastKey) return lastPng;   // a held drawing is exported once
    drawFrame(i); lastKey = k; lastPng = cv.toDataURL('image/png'); return lastPng;
  };
  function sheet(n, cellW, startFrame = null) {
    const cols = Math.min(6, n), rows = Math.ceil(n / cols), cellH = Math.round((cellW * OUT_H) / OUT_W), label = 18;
    const c = document.createElement('canvas'); c.width = cols * cellW; c.height = rows * (cellH + label);
    const g = c.getContext('2d'); g.fillStyle = '#141414'; g.fillRect(0, 0, c.width, c.height);
    g.font = '12px ui-monospace, Menlo, Consolas, monospace'; g.fillStyle = '#e6e6e6'; g.textBaseline = 'top';
    for (let k = 0; k < n; k++) {
      const i = startFrame === null ? Math.round((k * (NDRAW - 1)) / Math.max(1, n - 1)) : Math.min(NDRAW - 1, startFrame + k);
      drawFrame(i);
      const x = (k % cols) * cellW, y = Math.floor(k / cols) * (cellH + label);
      g.drawImage(cv, x, y, cellW, cellH);
      g.fillText(`${String(i).padStart(4, '0')}  ${(i / fps).toFixed(2)}s`, x + 4, y + cellH + 2);
    }
    currentScene = -1; // drawFrame toggled scenes; force a reset on the next draw
    return c.toDataURL('image/jpeg', 0.9);
  }
  window.__grid = (n = 24, cellW = 320) => sheet(n, cellW);
  window.__strip = (start, n = 12, cellW = 320) => sheet(n, cellW, start);
  window.__NDRAW = NDRAW; window.__fps = fps; window.__size = { w: OUT_W, h: OUT_H, W, H, S }; window.__FILM = { DUR, NDRAW, fps };
  window.__wav = score ? async () => {
    const buf = await score();
    const bytes = new Uint8Array(buf);
    let s = ''; for (let k = 0; k < bytes.length; k += 32768) s += String.fromCharCode.apply(null, bytes.subarray(k, k + 32768));
    return btoa(s);
  } : null;

  // --- the live player (a human watching in a browser) ---------------------------
  if (!qs.has('bare')) {
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;align-items:center;padding:8px 12px;background:#141414;color:#ddd;font:12px system-ui';
    bar.innerHTML = '<button id="pf-play">play</button><input id="pf-scrub" type="range" min="0" style="flex:1"><span id="pf-info"></span>';
    document.body.appendChild(bar);
    cv.style.cssText = `display:block;max-width:100vw;max-height:calc(100vh - 40px);object-fit:contain;margin:auto`;
    document.body.style.cssText += ';margin:0;background:#141414;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh';
    const scrub = bar.querySelector('#pf-scrub'), info = bar.querySelector('#pf-info'), play = bar.querySelector('#pf-play');
    scrub.max = String(NDRAW - 1);
    let playing = false, start = 0, startFrame = 0;
    const show = (i) => { drawFrame(i); scrub.value = String(i); info.textContent = `${String(i).padStart(4, '0')}/${NDRAW}  ${(i / fps).toFixed(2)}s / ${DUR.toFixed(2)}s`; };
    const loop = () => { if (!playing) return; const i = Math.min(NDRAW - 1, Math.floor(((performance.now() - start) / 1000) * fps) + startFrame); show(i); if (i >= NDRAW - 1) { playing = false; play.textContent = 'replay'; return; } requestAnimationFrame(loop); };
    play.onclick = () => { playing = !playing; play.textContent = playing ? 'pause' : 'play'; if (playing) { start = performance.now(); startFrame = +scrub.value; loop(); } };
    scrub.oninput = () => { playing = false; play.textContent = 'play'; show(+scrub.value); };
    window.__playerShow = show;
  }

  Promise.all([document.fonts.ready, ...pending]).then(() => {
    if (qs.has('grid')) { const img = new Image(); img.src = window.__grid(+qs.get('grid') || 24); img.style.cssText = 'max-width:96vw'; cv.replaceWith(img); }
    else { const i = qs.has('frame') ? +qs.get('frame') : 0; if (window.__playerShow) window.__playerShow(i); else drawFrame(i); }
    window.__ready = true;
  }).catch((e) => { window.__error = String(e); console.error(e); });
}
