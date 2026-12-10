// The hint's brain: a TypeScript mirror of SCORING_RULES that scores every
// possible swap WITHOUT touching the graph, and ranks them.
//
// Why a mirror at all (GAMEPLAN bet 2): a full score costs 6-10 ms on the real
// engine, and the showpiece has 780 candidate swaps, so scoring every swap
// through Cypher would take about 8 seconds. A Cypher query to narrow the
// candidates was tried too and measured slower than not bothering: 140 ms for
// the query plus ranking, against 30 ms to score all 780 swaps here, finding
// the same winner. Measured Dec 10, all five levels.
//
// The hard rule that makes this safe: the mirror is proven equal to the
// engine. `tests/run.ts` scores random swaps both ways on every level and
// asserts the full match sets agree (750/750 when this was written), so any
// change to a rule that is not mirrored here fails the build. The hint also
// refuses to answer if the seating changed while it was thinking.
//
// The engine still takes part, in the drawer: `HINT_EVIDENCE` (queries.ts)
// returns, in Cypher, the relationships the proposed swap touches.
//
// This is not a second copy of the game state. It is a pure function over a
// snapshot the controller already holds (guest -> seat, seat -> table), used
// for the duration of one hint request and thrown away.

import { SCORING_RULES } from '../rules.js';

/** The fixed geometry of one level: which table each seat is at and which
 * seats are neighbouring chairs. Derived from query results, never stored. */
export interface HintGeometry {
  seatTable: ReadonlyMap<string, string>;
  /** Undirected adjacency; each pair may appear once or twice. */
  nextTo: ReadonlyMap<string, ReadonlySet<string>>;
}

/** A seating to evaluate: guest id -> seat id. Every guest is seated. */
export type Seating = ReadonlyMap<string, string>;

/** Social edges as the graph stores them. Undirected kinds are stored once
 * (a -> b) and matched either way; OWES/CRUSH_ON are directed (unused by the
 * scoring rules, which only read the five undirected kinds). */
export interface HintEdge {
  a: string;
  b: string;
  kind: string;
}

export interface HintWorld {
  /** Every guest id, seated or not (for `has-company`'s satisfiability test). */
  guests: readonly string[];
  edges: readonly HintEdge[];
  geometry: HintGeometry;
}

/** One satisfied rule instance under a given seating. */
export interface HintMatch {
  rule: string;
  a: string;
  b: string;
}

const UNDIRECTED = new Set(['FRIENDS_WITH', 'FAMILY_OF', 'PARTNER_OF', 'FEUDS_WITH', 'EX_OF']);

/** Index the social graph once per hint request. */
function indexEdges(edges: readonly HintEdge[]): Map<string, Map<string, Set<string>>> {
  const byKind = new Map<string, Map<string, Set<string>>>();
  for (const e of edges) {
    const add = (x: string, y: string) => {
      let m = byKind.get(e.kind);
      if (!m) { m = new Map(); byKind.set(e.kind, m); }
      let s = m.get(x);
      if (!s) { s = new Set(); m.set(x, s); }
      s.add(y);
    };
    add(e.a, e.b);
    // Undirected kinds are stored once; make the mirror symmetric.
    if (UNDIRECTED.has(e.kind)) add(e.b, e.a);
  }
  return byKind;
}

/**
 * Evaluate every rule against a seating, in the same order and with the same
 * pair-deduplication (`a.id < b.id`) as the Cypher statements.
 *
 * Each rule below cites the Cypher it mirrors (src/rules.ts). When a rule
 * changes, change its mirror here in the same commit; the equivalence test
 * will fail otherwise.
 */
export function scoreSeating(world: HintWorld, seating: Seating): HintMatch[] {
  const byKind = indexEdges(world.edges);
  const g = world.geometry;
  const tableOf = (guest: string): string | null => {
    const seat = seating.get(guest);
    return seat ? g.seatTable.get(seat) ?? null : null;
  };
  const sameTable = (x: string, y: string): boolean => {
    const tx = tableOf(x);
    return tx !== null && tx === tableOf(y);
  };
  const adjacent = (x: string, y: string): boolean => {
    const sx = seating.get(x);
    const sy = seating.get(y);
    return sx !== undefined && sy !== undefined && (g.nextTo.get(sx)?.has(sy) ?? false);
  };
  /** Guests linked to `x` by `kind`. */
  const partners = (kind: string, x: string): string[] => {
    const s = byKind.get(kind)?.get(x);
    return s ? [...s] : [];
  };

  const out: HintMatch[] = [];
  // Every guest who sits at `t`, excluding `except`. Tables seat >= 4, but a
  // swap can briefly be evaluated on any seating, so do not assume a crowd.
  const atTable = (t: string, except: string): string[] =>
    [...seating.keys()].filter((k) => k !== except && tableOf(k) === t);

  // Collect each undirected pair exactly once, in (a < b) order, like the
  // Cypher's `WHERE a.id < b.id`.
  const pairs = (kind: string): [string, string][] => {
    const seen = new Set<string>();
    const res: [string, string][] = [];
    const m = byKind.get(kind);
    if (!m) return res;
    for (const [a, bs] of m) for (const b of bs) {
      if (a >= b) continue; // only the (a < b) orientation
      const key = `${a}|${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      res.push([a, b]);
    }
    return res;
  };

  for (const rule of SCORING_RULES) {
    switch (rule.id) {
      // MATCH (a)-[:FRIENDS_WITH]-(b) WHERE a.id < b.id, both SITS_IN a seat AT t
      case 'friends-together':
      case 'family-together':
      case 'partners-together': {
        const kind = { 'friends-together': 'FRIENDS_WITH', 'family-together': 'FAMILY_OF', 'partners-together': 'PARTNER_OF' }[rule.id]!;
        for (const [a, b] of pairs(kind)) if (sameTable(a, b)) out.push({ rule: rule.id, a, b });
        break;
      }
      // MATCH (g) WHERE g HAS a friend/family anywhere, and g sits with >= 1 other guest
      case 'has-company': {
        for (const guest of world.guests) {
          const t = tableOf(guest);
          if (t === null) continue;
          const hasSomeone = partners('FRIENDS_WITH', guest).length > 0 || partners('FAMILY_OF', guest).length > 0;
          if (hasSomeone && atTable(t, guest).length > 0) out.push({ rule: rule.id, a: guest, b: '' });
        }
        break;
      }
      // MATCH (a)-[:FEUDS_WITH|EX_OF]-(b) WHERE a.id < b.id, at DIFFERENT tables
      case 'feud-apart':
      case 'ex-apart': {
        const kind = rule.id === 'feud-apart' ? 'FEUDS_WITH' : 'EX_OF';
        for (const [a, b] of pairs(kind)) if (!sameTable(a, b)) out.push({ rule: rule.id, a, b });
        break;
      }
      // Friends on NEIGHBOURING chairs at the same table (ADJACENT + FRIENDS_WITH)
      case 'good-company': {
        for (const [a, b] of pairs('FRIENDS_WITH')) if (adjacent(a, b)) out.push({ rule: rule.id, a, b });
        break;
      }
      default:
        // A new rule was added to SCORING_RULES without a mirror. Fail loudly
        // in tests rather than silently under-scoring.
        throw new Error(`hint mirror has no implementation for rule '${rule.id}'`);
    }
  }
  return out;
}

/** Total satisfaction points for a seating, per rule weights. */
export function scoreTotal(matches: readonly HintMatch[]): number {
  const w = new Map(SCORING_RULES.map((r) => [r.id, r.weight]));
  return matches.reduce((s, m) => s + (w.get(m.rule) ?? 0), 0);
}

/** Per-rule counts, for "what changed" explanations. */
export function countByRule(matches: readonly HintMatch[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of matches) m.set(x.rule, (m.get(x.rule) ?? 0) + 1);
  return m;
}

/** Swap the seats of two guests. Returns a new map; the input is untouched. */
export function withSwap(seating: Seating, x: string, y: string): Seating {
  const sx = seating.get(x);
  const sy = seating.get(y);
  if (sx === undefined || sy === undefined || sx === sy) return seating;
  const next = new Map(seating);
  next.set(x, sy);
  next.set(y, sx);
  return next;
}

/** A rule instance keyed for comparison. */
const matchKey = (m: HintMatch): string => `${m.rule}|${m.a}|${m.b}`;

/** What one swap does to the score, in enough detail to explain it. */
export interface SwapEffect {
  x: string;
  y: string;
  /** Change in satisfaction points (may be negative). */
  delta: number;
  /** Rule instances the swap would newly satisfy. */
  gained: HintMatch[];
  /** Rule instances the swap would break. */
  lost: HintMatch[];
  /** How many rule instances change either way: the tie-breaker (fewer is tidier). */
  churn: number;
}

/** Score a single swap against the current seating. */
export function effectOfSwap(world: HintWorld, seating: Seating, x: string, y: string): SwapEffect {
  const before = scoreSeating(world, seating);
  const after = scoreSeating(world, withSwap(seating, x, y));
  const b = new Set(before.map(matchKey));
  const a = new Set(after.map(matchKey));
  const w = new Map(SCORING_RULES.map((r) => [r.id, r.weight]));
  const gained = after.filter((m) => !b.has(matchKey(m)));
  const lost = before.filter((m) => !a.has(matchKey(m)));
  const delta = gained.reduce((s, m) => s + (w.get(m.rule) ?? 0), 0) - lost.reduce((s, m) => s + (w.get(m.rule) ?? 0), 0);
  return { x, y, delta, gained, lost, churn: gained.length + lost.length };
}

export type HintMode = 'calm' | 'burn';

/** The best single swap for the mode, or null when no single swap helps. */
export interface HintPick {
  mode: HintMode;
  effect: SwapEffect;
}

/**
 * Rank EVERY swap of two seated guests and return the one that best serves the
 * mode. Deterministic: ties are broken by fewer changed rule instances, then by
 * guest ids. Returns null when the arrangement is already at a local optimum
 * for the mode (no single swap improves it), which the UI reports honestly.
 *
 * Calm maximises satisfaction (delta > 0). Burn minimises it (delta < 0): the
 * comedy goal counts down, so a helpful hint there is one that breaks things.
 */
export function bestSwap(world: HintWorld, seating: Seating, mode: HintMode): HintPick | null {
  const seated = [...seating.keys()].sort();
  const want = mode === 'calm' ? 1 : -1;
  let best: SwapEffect | null = null;
  for (let i = 0; i < seated.length; i++) {
    for (let j = i + 1; j < seated.length; j++) {
      const x = seated[i]!;
      const y = seated[j]!;
      const e = effectOfSwap(world, seating, x, y);
      if (e.delta * want <= 0) continue; // not an improvement for this mode
      if (
        !best ||
        e.delta * want > best.delta * want ||
        (e.delta === best.delta && e.churn < best.churn) ||
        (e.delta === best.delta && e.churn === best.churn && (x < best.x || (x === best.x && y < best.y)))
      ) {
        best = e;
      }
    }
  }
  return best ? { mode, effect: best } : null;
}

export const HINT_RULE_IDS = SCORING_RULES.map((r) => r.id);
