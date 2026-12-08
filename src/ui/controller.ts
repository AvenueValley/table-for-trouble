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
import { scoreFromRows, SCORING_RULES, caption } from '../rules.js';
import {
  SEATED_GUESTS, LOBBY_GUESTS, ALL_GUESTS, SOCIAL_EDGES, TABLES, SEATS,
  NEAR_EDGES, SCORE_ROWS, MOVE_OR_SWAP, UNSEAT,
} from './queries.js';
import { seedStatements } from '../db/seed.js';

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
  score: ReturnType<typeof scoreFromRows>;
  /** One caption per rule match, for the live-sparks list. */
  sparks: { kind: string; a: string; b: string; caption: string; weight: number }[];
  ruleQueries: { label: string; statement: string; weight: number }[];
  error: string | null;
  busy: boolean;
}

export interface EphemeralState {
  selectedGuest: string | null;
  hoverSeat: string | null;
}

export type ViewListener = (view: ViewSnapshot, ui: EphemeralState) => void;

export class GameController {
  private engine: Engine;
  private level: Wedding;
  private listener: ViewListener;
  private view: ViewSnapshot;
  private ui: EphemeralState = { selectedGuest: null, hoverSeat: null };
  private revision = 0;
  private queue: Promise<void> = Promise.resolve();

  constructor(engine: Engine, level: Wedding, listener: ViewListener) {
    this.engine = engine;
    this.level = level;
    this.listener = listener;
    this.view = {
      level,
      room: { tables: [], seats: [], near: [] },
      seated: [], lobby: [], guests: [], social: [],
      score: { total: 0, lines: [] }, sparks: [],
      ruleQueries: SCORING_RULES.map((r) => ({ label: r.label, statement: r.statement, weight: r.weight })),
      error: null, busy: false,
    };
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
    const [seated, lobby, guests, social, scoreRows] = await Promise.all([
      this.engine.run(SEATED_GUESTS),
      this.engine.run(LOBBY_GUESTS),
      this.engine.run(ALL_GUESTS),
      this.engine.run(SOCIAL_EDGES),
      this.engine.run(SCORE_ROWS),
    ]);
    if (myRev !== this.revision) return; // stale — discard
    for (const v of [seated, lobby, guests, social, scoreRows]) {
      if (v.error) { this.view.error = v.error; this.view.busy = false; this.emit(); return; }
    }
    const nameOf = new Map<string, string>();
    for (const r of guests.rows) nameOf.set(String(r['guest']), String(r['name']));
    const sparks = scoreRows.rows.map((r) => {
      const kind = String(r['kind']);
      const a = String(r['a']);
      const b = String(r['b']);
      const rule = SCORING_RULES.find((x) => x.id === sparkRuleId(kind));
      const an = nameOf.get(a) ?? a;
      const bn = nameOf.get(b) ?? b;
      const text = rule ? caption(rule, { a: an, b: bn }) : `${an} and ${bn}: ${sparkLabel(kind)}`;
      return { kind, a, b, caption: text, weight: rule ? rule.weight : 0 };
    });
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
    this.view.score = scoreFromRows(scoreRows.rows);
    this.view.sparks = sparks;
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

  getView(): ViewSnapshot { return this.view; }
  getUI(): EphemeralState { return this.ui; }

  private emit(): void { this.listener(this.view, this.ui); }
}

function sparkRuleId(kind: string): string {
  switch (kind) {
    case 'FEUDS_WITH': return 'feud-adjacent';
    case 'EX_OF': return 'ex-adjacent';
    case 'FRIENDS_WITH': return 'good-company';
    case 'OWES': return 'cornered';
    case 'PARTNER_OF': return 'good-company';
    default: return '';
  }
}

/** Human-readable label for social edges that aren't scored by adjacency rules. */
function sparkLabel(kind: string): string {
  switch (kind) {
    case 'CRUSH_ON': return 'a hopeless crush';
    case 'FAMILY_OF': return 'family';
    case 'OWES': return 'an unpaid debt';
    default: return kind.toLowerCase().replace(/_/g, ' ');
  }
}
