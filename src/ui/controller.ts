// Controller: the ONLY place that mutates the game, and the ONLY place that
// decides when to re-render. Implements the convergent advice from Sol + Kimi:
//   - one SERIALIZED action queue (no overlapping writes/reads),
//   - a revision token so stale/out-of-order results never render,
//   - reject on Envelope.error,
//   - the graph is the state; query results are disposable render snapshots.
//
// Ephemeral UI state (selected guest, hovered seat) lives here, NOT in a
// parallel copy of guests/seating. See DESIGN.md §2, LOG.md D13.

import type { Engine } from '../db/engine.js';
import type { Wedding } from '../schema.js';
import { scoreFromRuleRows, SCORING_RULES, caption, openCaption } from '../rules.js';
import {
  SEATED_GUESTS, LOBBY_GUESTS, ALL_GUESTS, SOCIAL_EDGES, TABLES, SEATS,
  NEAR_EDGES, SCORE_UNION, OPEN_NOTES, MOVE_OR_SWAP, UNSEAT,
} from './queries.js';
import { seedStatements } from '../db/seed.js';
import {
  WAVE0, WAVE1, WAVE2, WAVE3, NORMALIZE_SEQ, CLEAR_CASCADE, TIMELINE, WHY_CHAIN,
  type Incident,
} from './cascade.js';
import { goalFor, starsFor, type GoalMode } from './goals.js';

export type Phase = 'seating' | 'reception' | 'results';

/** The goal the player is playing toward (Happily Ever After / Let It Burn). */
export interface GoalView {
  mode: GoalMode;
  /** Drama total to stay at or below (calm) or reach (burn). */
  target: number;
  /** True when the target is met for the current drama total. */
  met: boolean;
  /** 0..3, only meaningful once the reception has run. */
  stars: number;
  /** The meter scale: the drama value at which the bar is full. */
  scale: number;
}

/** Everything the UI needs to play the cascade. The timeline is a disposable
 * query result; cursor/playing/why are ephemeral UI state (never a 2nd model). */
export interface ReceptionView {
  phase: Phase;
  timeline: Incident[];
  /** -1 = seating; 0..n-1 = active beat; n = results. */
  cursor: number;
  playing: boolean;
  active: Incident | null;
  why: { incidentId: string; chain: string[] } | null;
  dramaTotal: number;
}

export interface ViewSnapshot {
  level: Wedding;
  /** Room geometry, built ONCE per level (stable DOM nodes). */
  room: {
    tables: { id: string; name: string; x: number; y: number }[];
    seats: { id: string; table: string; idx: number }[];
    near: { a: string; b: string }[];
  };
  /** Per-render data (patched into the stable room). */
  seated: { guest: string; name: string; seat: string }[];
  lobby: { guest: string; name: string; side: string; traits: string[]; bio: string }[];
  guests: { guest: string; name: string; side: string; traits: string[]; bio: string }[];
  social: { a: string; b: string; kind: string }[];
  score: ReturnType<typeof scoreFromRuleRows>;
  /** One caption per rule match, for the live-sparks list. */
  sparks: { kind: string; a: string; b: string; caption: string; weight: number }[];
  /** One caption per UNSATISFIED rule match: what the player has not settled. */
  openNotes: { kind: string; a: string; b: string; caption: string; weight: number }[];
  ruleQueries: { label: string; statement: string; weight: number }[];
  /** Live drama so far: 0 while seating, the running total during the reception. */
  dramaSoFar: number;
  goal: GoalView;
  reception: ReceptionView;
  error: string | null;
  busy: boolean;
}

export interface EphemeralState {
  selectedGuest: string | null;
  hoverSeat: string | null;
  /** "all" shows every ribbon; "selected" only the picked guest's. */
  ribbons: 'all' | 'selected';
}

export type ViewListener = (view: ViewSnapshot, ui: EphemeralState) => void;

function emptyReception(): ReceptionView {
  return { phase: 'seating', timeline: [], cursor: -1, playing: false, active: null, why: null, dramaTotal: 0 };
}

export class GameController {
  private engine: Engine;
  private level: Wedding;
  private listener: ViewListener;
  private view: ViewSnapshot;
  private ui: EphemeralState = { selectedGuest: null, hoverSeat: null, ribbons: 'all' };
  private mode: GoalMode = 'calm';
  /** Session metadata (not game state): true once a run has reached its results. */
  private finished = false;
  private revision = 0;
  private queue: Promise<void> = Promise.resolve();
  /** One cancellable replay controller: a generation token. Timers/animations
   * from an older run are ignored when this changes (Sol + Kimi advice). */
  private playbackGeneration = 0;
  private autoTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(engine: Engine, level: Wedding, listener: ViewListener) {
    this.engine = engine;
    this.level = level;
    this.listener = listener;
    this.view = {
      level,
      room: { tables: [], seats: [], near: [] },
      seated: [], lobby: [], guests: [], social: [],
      score: { total: 0, lines: [] }, sparks: [], openNotes: [],
      ruleQueries: SCORING_RULES.map((r) => ({ label: r.label, statement: r.statement, weight: r.weight })),
      reception: emptyReception(),
      dramaSoFar: 0,
      goal: { mode: 'calm', target: 0, met: false, stars: 0, scale: 1 },
      error: null, busy: false,
    };
    this.view.goal = this.computeGoal();
  }

  /** The goal for the current level + mode, judged against the drama so far. */
  private computeGoal(): GoalView {
    const target = goalFor(this.level, this.mode);
    const drama = this.view.dramaSoFar;
    const met = this.mode === 'calm' ? drama <= target : drama >= target;
    return {
      mode: this.mode,
      target,
      met,
      stars: this.finished ? starsFor(this.level, this.mode, this.view.reception.dramaTotal) : 0,
      scale: Math.max(target * 1.5, this.view.reception.dramaTotal, 1),
    };
  }

  /** Switch the goal mode (calm <-> burn). Re-judges the same reception. */
  setMode(mode: GoalMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.view.goal = this.computeGoal();
    this.emit();
  }

  /** Show every ribbon or only the selected guest's. */
  setRibbons(show: 'all' | 'selected'): void {
    if (this.ui.ribbons === show) return;
    this.ui.ribbons = show;
    this.emit();
  }

  /** Serialize every action: no two run concurrently, no stale render wins. */
  private enqueue(task: () => Promise<void>): Promise<void> {
    const run = this.queue.then(task, task);
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Load a level: seed it, build the room, then refresh. */
  async load(level: Wedding): Promise<void> {
    return this.enqueue(async () => {
      const myRev = ++this.revision;
      this.cancelPlayback();
      this.finished = false;
      this.view.reception = emptyReception();
      this.view.dramaSoFar = 0;
      this.view.busy = true;
      this.view.error = null;
      this.emit();
      try {
        // reset() wipes any previous level's graph, then seeds this one in the
        // same round-trip — a level switch must not accumulate two weddings.
        await this.engine.reset(seedStatements(level));
        if (myRev !== this.revision) return;
        this.level = level;
        this.view.level = level;
        const [tables, seats, near] = await Promise.all([
          this.engine.run(TABLES),
          this.engine.run(SEATS),
          this.engine.run(NEAR_EDGES),
        ]);
        if (myRev !== this.revision) return;
        this.view.room = {
          tables: tables.rows.map((r) => ({
            id: String(r['table']), name: String(r['tableName']),
            x: Number(r['x']), y: Number(r['y']),
          })),
          seats: seats.rows.map((r) => ({
            id: String(r['seat']), table: String(r['table']), idx: Number(r['idx'] ?? 0),
          })),
          near: near.rows.map((r) => ({ a: String(r['a']), b: String(r['b']) })),
        };
        await this.refresh(myRev);
      } catch (e) {
        if (myRev === this.revision) {
          this.view.error = (e as Error).message;
          this.view.busy = false;
          this.emit();
        }
      }
    });
  }

  /** Refresh all per-render data from the graph, then render once. */
  private async refresh(myRev: number): Promise<void> {
    const [seated, lobby, guests, social, scoreRows, openRows] = await Promise.all([
      this.engine.run(SEATED_GUESTS),
      this.engine.run(LOBBY_GUESTS),
      this.engine.run(ALL_GUESTS),
      this.engine.run(SOCIAL_EDGES),
      this.engine.run(SCORE_UNION),
      this.engine.run(OPEN_NOTES),
    ]);
    if (myRev !== this.revision) return; // stale — discard
    for (const v of [seated, lobby, guests, social, scoreRows, openRows]) {
      if (v.error) { this.view.error = v.error; this.view.busy = false; this.emit(); return; }
    }
    const nameOf = new Map<string, string>();
    for (const r of guests.rows) nameOf.set(String(r['guest']), String(r['name']));
    // One note per rule match, straight from the unified statement's rows.
    const sparks = scoreRows.rows.map((r) => {
      const rule = SCORING_RULES.find((x) => x.id === String(r['rule']));
      if (!rule) return null;
      const a = String(r['a']);
      const b = String(r['b']);
      const cc = String(r['c'] ?? '');
      const text = caption(rule, {
        a: nameOf.get(a) ?? a,
        b: b ? (nameOf.get(b) ?? b) : '',
        c: cc ? (nameOf.get(cc) ?? cc) : '',
      });
      return { kind: rule.id, a, b, caption: text, weight: rule.weight };
    }).filter((s): s is NonNullable<typeof s> => s !== null);
    // The other half: every constraint still unclaimed, in the same shape so
    // both lists read as one ledger (green settled, red outstanding).
    const openNotes = openRows.rows.map((r) => {
      const rule = SCORING_RULES.find((x) => x.id === String(r['rule']));
      if (!rule) return null;
      const a = String(r['a']);
      const b = String(r['b']);
      const cc = String(r['c'] ?? '');
      const text = openCaption(rule, {
        a: nameOf.get(a) ?? a,
        b: b ? (nameOf.get(b) ?? b) : '',
        c: cc ? (nameOf.get(cc) ?? cc) : '',
      });
      return { kind: rule.id, a, b, caption: text, weight: rule.weight };
    }).filter((s): s is NonNullable<typeof s> => s !== null);
    this.view.seated = seated.rows.map((r) => ({ guest: String(r['guest']), name: String(r['name']), seat: String(r['seat']) }));
    this.view.lobby = lobby.rows.map((r) => ({
      guest: String(r['guest']), name: String(r['name']), side: String(r['side']),
      traits: (r['traits'] as string[]) ?? [], bio: String(r['bio'] ?? ''),
    }));
    this.view.guests = guests.rows.map((r) => ({
      guest: String(r['guest']), name: String(r['name']), side: String(r['side']),
      traits: (r['traits'] as string[]) ?? [], bio: String(r['bio'] ?? ''),
    }));
    this.view.social = social.rows.map((r) => ({ a: String(r['a']), b: String(r['b']), kind: String(r['kind']) }));
    this.view.score = scoreFromRuleRows(scoreRows.rows);
    this.view.sparks = sparks;
    this.view.openNotes = openNotes;
    this.view.error = null;
    this.view.busy = false;
    this.emit();
  }

  /** Move/swap a guest to a seat. Guards the same-seat no-op (duplicate-edge trap). */
  moveGuest(guest: string, seat: string): Promise<void> {
    return this.enqueue(async () => {
      const myRev = ++this.revision;
      this.view.busy = true;
      this.emit();
      // Guard: dropping onto the seat the guest already occupies would create
      // TWO SITS_IN edges (verified in spike/probe-noop.mjs).
      const current = this.view.seated.find((s) => s.guest === guest);
      if (current && current.seat === seat) {
        this.view.busy = false;
        this.emit();
        return;
      }
      try {
        const res = await this.engine.run(MOVE_OR_SWAP, { guest, seat });
        if (myRev !== this.revision) return;
        if (res.error) throw new Error(res.error);
        await this.refresh(myRev);
      } catch (e) {
        if (myRev === this.revision) {
          this.view.error = (e as Error).message;
          this.view.busy = false;
          this.emit();
        }
      }
    });
  }

  /** Return a guest to the lobby. */
  unseat(guest: string): Promise<void> {
    return this.enqueue(async () => {
      const myRev = ++this.revision;
      this.view.busy = true;
      this.emit();
      try {
        const res = await this.engine.run(UNSEAT, { guest });
        if (myRev !== this.revision) return;
        if (res.error) throw new Error(res.error);
        await this.refresh(myRev);
      } catch (e) {
        if (myRev === this.revision) {
          this.view.error = (e as Error).message;
          this.view.busy = false;
          this.emit();
        }
      }
    });
  }

  /** Select a guest (tap-to-seat flow). Does not touch the graph. */
  selectGuest(guest: string | null): void {
    this.ui.selectedGuest = guest;
    this.emit();
  }

  /** Hover highlight for a candidate seat (drag). Does not touch the graph. */
  hoverSeat(seat: string | null): void {
    if (this.ui.hoverSeat === seat) return;
    this.ui.hoverSeat = seat;
    this.emit();
  }

  // -------------------------------------------------------------------------
  // Reception cascade
  // -------------------------------------------------------------------------

  /** Run the three waves (each ONE atomic statement) then load the timeline.
   * Duplicate-start protection: enqueued + a phase guard. */
  startReception(): Promise<void> {
    return this.enqueue(async () => {
      if (this.view.reception.phase !== 'seating') return; // no double start
      const myRev = ++this.revision;
      this.view.busy = true;
      this.view.error = null;
      this.emit();
      try {
        // Clear any prior cascade, then run wave 0 -> 1 -> 2 in order. Each
        // commits on its own; a failure leaves earlier waves but we surface it.
        for (const [label, statement] of [
          ['clear', CLEAR_CASCADE],
          ['wave 0', WAVE0], ['wave 1', WAVE1], ['wave 2', WAVE2], ['wave 3', WAVE3],
          ['seq', NORMALIZE_SEQ],
        ] as const) {
          const res = await this.engine.run(statement);
          if (res.error) throw new Error(`${label}: ${res.error}`);
        }
        if (myRev !== this.revision) return;
        await this.loadTimeline(myRev);
      } catch (e) {
        if (myRev === this.revision) {
          this.view.error = (e as Error).message;
          this.view.busy = false;
          this.emit();
        }
      }
    });
  }

  /** Read the ordered timeline from the graph and enter the first beat. */
  private async loadTimeline(myRev: number): Promise<void> {
    const env = await this.engine.run(TIMELINE);
    if (myRev !== this.revision) return;
    if (env.error) throw new Error(`timeline: ${env.error}`);
    const timeline: Incident[] = env.rows.map((r) => ({
      wave: Number(r['wave']), seq: Number(r['seq']), id: String(r['id']),
      kind: String(r['kind']), severity: Number(r['severity']),
      text: String(r['text'] ?? ''), tbl: String(r['tbl'] ?? ''),
      a: String(r['a'] ?? ''), b: String(r['b'] ?? ''),
      involved: ((r['involved'] as (string | null)[]) ?? []).filter((x): x is string => x != null),
      dampened: r['dampened'] === true,
      heated: r['heated'] === true,
    }));
    const dramaTotal = timeline.reduce((s, i) => s + i.severity, 0);
    this.finished = true;
    this.view.dramaSoFar = 0;
    this.view.reception = {
      phase: timeline.length ? 'reception' : 'results',
      timeline, cursor: timeline.length ? 0 : timeline.length,
      playing: false, active: timeline[0] ?? null, why: null, dramaTotal,
    };
    this.view.goal = this.computeGoal();
    this.view.busy = false;
    this.emit();
  }

  /** Show one beat (cursor). Cancels any running auto-advance. */
  private setCursor(cursor: number): void {
    const r = this.view.reception;
    const clamped = Math.max(0, Math.min(r.timeline.length, cursor));
    r.cursor = clamped;
    r.active = clamped < r.timeline.length ? r.timeline[clamped]! : null;
    r.why = null;
    // The meter counts the incident on screen, so the number moves as each beat lands.
    this.view.dramaSoFar = r.timeline.slice(0, clamped + (clamped < r.timeline.length ? 1 : 0)).reduce((s, i) => s + i.severity, 0);
    this.view.goal = this.computeGoal();
    r.phase = clamped >= r.timeline.length ? 'results' : 'reception';
    if (r.phase === 'results') r.playing = false;
    this.emit();
  }

  /** Advance one beat (Step / auto-advance). */
  step(): void {
    const r = this.view.reception;
    if (r.phase === 'seating' || r.phase === 'results') return;
    this.pauseAuto();
    this.setCursor(r.cursor + 1);
  }

  /** Start timed playback. Each beat advances after ~1.3s (or instantly under
   * reduced motion). One generation token makes the whole run cancellable. */
  play(): void {
    const phase = this.view.reception.phase;
    if (phase !== 'reception') return;
    const gen = ++this.playbackGeneration;
    this.view.reception.playing = true;
    this.emit();
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const period = reduced ? 400 : 1300;
    const advance = () => {
      if (gen !== this.playbackGeneration) return; // cancelled/skip/restart
      const cur: Phase = this.view.reception.phase;
      if (cur === 'results' || cur === 'seating') { this.pauseAuto(); this.emit(); return; }
      this.setCursor(this.view.reception.cursor + 1);
      // setCursor moves to 'results' on the last beat; the next tick stops.
      this.autoTimer = setTimeout(advance, period);
    };
    this.autoTimer = setTimeout(advance, period);
  }

  pause(): void {
    this.pauseAuto();
  }

  private pauseAuto(): void {
    this.playbackGeneration++;
    if (this.autoTimer) { clearTimeout(this.autoTimer); this.autoTimer = null; }
    this.view.reception.playing = false;
  }

  /** Skip straight to the results. */
  skipToResults(): void {
    this.pauseAuto();
    this.setCursor(this.view.reception.timeline.length);
  }

  /** Cancel playback entirely (level switch / back to seating). */
  private cancelPlayback(): void {
    this.pauseAuto();
  }

  /** Show the causal chain for the active incident (the "why"). */
  showWhy(): Promise<void> {
    return this.enqueue(async () => {
      const inc = this.view.reception.active;
      if (!inc) return;
      const env = await this.engine.run(WHY_CHAIN, { id: inc.id });
      if (env.error) { this.view.error = env.error; this.emit(); return; }
      const chain = (env.rows[0]?.['chain'] as string[] | undefined) ?? [inc.id];
      this.view.reception.why = { incidentId: inc.id, chain };
      this.pauseAuto();
      this.emit();
    });
  }

  clearWhy(): void {
    this.view.reception.why = null;
    this.emit();
  }

  /** Back to seating: clear the cascade from the graph and resume seating. */
  backToSeating(): Promise<void> {
    return this.enqueue(async () => {
      const myRev = ++this.revision;
      this.cancelPlayback();
      this.finished = false;
      this.view.reception = emptyReception();
      this.view.dramaSoFar = 0;
      this.view.goal = this.computeGoal();
      this.view.busy = true;
      this.emit();
      try {
        const res = await this.engine.run(CLEAR_CASCADE);
        if (res.error) throw new Error(res.error);
        if (myRev !== this.revision) return;
        await this.refresh(myRev);
      } catch (e) {
        if (myRev === this.revision) {
          this.view.error = (e as Error).message;
          this.view.busy = false;
          this.emit();
        }
      }
    });
  }

  getView(): ViewSnapshot { return this.view; }
  getUI(): EphemeralState { return this.ui; }

  private emit(): void { this.listener(this.view, this.ui); }
}
