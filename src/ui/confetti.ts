// Paper confetti for the results screen — drawn on a full-viewport canvas with
// pointer-events: none, so the board's SVG and its hit-testing are untouched.
// No image assets. The pieces are seeded, so a given result always throws the
// same confetti. Under prefers-reduced-motion nothing moves: a still scatter
// is drawn instead, and it stays until the results are left.

export interface ConfettiOptions {
  seed: number;
  colors: string[];
  ink: string;
  reduced: boolean;
}

interface Piece {
  x: number; y: number;
  vx: number; vy: number;
  w: number; h: number;
  rot: number; vr: number;
  color: string;
  streamer: boolean;
}

const DURATION = 2600; // ms
const COUNT = 150;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Confetti {
  private raf = 0;
  private pieces: Piece[] = [];
  private opts: ConfettiOptions | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {}

  private resize(): { w: number; h: number } {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    const ctx = this.canvas.getContext('2d');
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  /** Throw the confetti once (replaces any current run). */
  burst(opts: ConfettiOptions): void {
    this.stop();
    this.opts = opts;
    const { w, h } = this.resize();
    const r = mulberry32(opts.seed);
    this.pieces = [];
    for (let i = 0; i < COUNT; i++) {
      const left = i % 2 === 0;
      // Two cannons in the bottom corners, firing up and inward.
      const spread = 0.25 + r() * 0.75;
      const speed = 700 + r() * 700;
      this.pieces.push({
        x: left ? w * 0.06 : w * 0.94,
        y: h * 0.96,
        vx: (left ? 1 : -1) * speed * spread * 0.75,
        vy: -speed * (0.75 + r() * 0.45),
        w: 7 + r() * 6,
        h: 4 + r() * 5,
        rot: r() * Math.PI * 2,
        vr: (r() - 0.5) * 12,
        color: opts.colors[Math.floor(r() * opts.colors.length)] ?? '#D43D6B',
        streamer: r() < 0.18,
      });
    }
    if (opts.reduced) { this.drawStill(w, h); return; }
    const start = performance.now();
    let last = start;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now - start;
      if (t >= DURATION) { this.clear(); return; }
      this.step(dt);
      this.draw(Math.min(1, (DURATION - t) / 600));
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private step(dt: number): void {
    for (const p of this.pieces) {
      p.vy += 1500 * dt; // gravity
      const drag = Math.pow(0.4, dt); // air resistance: paper slows, then flutters down
      p.vx *= drag;
      p.vy *= Math.pow(0.75, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  }

  private piece(ctx: CanvasRenderingContext2D, p: Piece, x: number, y: number, alpha: number): void {
    const w = p.streamer ? 5 : p.w;
    const h = p.streamer ? 24 : p.h;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = this.opts?.ink ?? '#3B2330';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }

  private draw(alpha: number): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const p of this.pieces) this.piece(ctx, p, p.x, p.y, alpha);
  }

  /** Reduced motion: a still scatter of paper across the top of the screen. */
  private drawStill(w: number, h: number): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const r = mulberry32((this.opts?.seed ?? 1) ^ 0x9e3779b9);
    for (const p of this.pieces) {
      this.piece(ctx, p, r() * w, r() * h * 0.7, 1);
    }
  }

  private stop(): void {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  /** Remove any confetti (leaving the results, switching level). */
  clear(): void {
    this.stop();
    const ctx = this.canvas.getContext('2d');
    ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}
