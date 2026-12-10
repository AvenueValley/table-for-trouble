// Named scoring rules. Every rule is a Cypher pattern with a weight and a
// caption template, in one place (DESIGN.md §2.2, §6). The UI shows these
// queries in the query drawer; judges can read them.
//
// CALIBRATION (user direction, Dec 8): the Happily Ever After score is a
// SATISFACTION score. Every rule fires when a constraint is SATISFIABLE and
// SATISFIED, and awards POSITIVE points. So:
//   - 0 = nothing satisfied (the floor; never negative in calm mode),
//   - a perfect arrangement = the maximum possible satisfaction,
//   - no rule ever penalizes something impossible to avoid.
// The old "stranded" penalty is gone: it used to subtract 2 for every guest
// with no friend/family at their table, but 5 of the 8 tutorial guests have NO
// friend/family edge at all — an unavoidable, unfair penalty. Replaced by
// "has-company", which only concerns guests who HAVE someone to sit with.
// Likewise rival pairs earn points when kept apart ("feud-apart"/"ex-apart")
// instead of being fined when adjacent.
//
// "Let It Burn" inverts the SIGN of the seating score (count down from 0) —
// see `signedScore()`. Reception drama stays a separate, nonnegative number.
//
// All queries use forms verified on Relate 1.5.0 WASM (spike/probe-satisfaction.mjs).

export interface Rule {
  id: string;
  label: string;
  /** Positive: points for a satisfied, satisfiable constraint. */
  weight: number;
  caption: string;
  /** The same constraint, UNSATISFIED: what the player has not settled yet. */
  openCaption: string;
  statement: string;
  /** The unmet half of the rule: the rows this rule would pay for next.
   * `statement` and `openStatement` partition each rule's satisfiable set, so
   * every connection is accounted for exactly once (asserted in tests). */
  openStatement: string;
  params: Record<string, unknown>;
}

/** Seats, tables and the two relationships, ready for the projections below. */
const SEATED = `MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b)`;

/** `has-company` splits in two: the guest HAS someone to sit with (otherwise
 * the constraint is not satisfiable and no rule should mention it), and is
 * either alone at their table (unmet) or not (met). */
const HAS_SOMEONE = `EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(:Guest) }`;
const SITS_ALONE = `NOT EXISTS { MATCH (g)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(h:Guest) WHERE h.id <> g.id }`;
const SITS_WITH = `EXISTS { MATCH (g)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(h:Guest) WHERE h.id <> g.id }`;

/** Two seated guests at the same table, deduplicated pairs. */
const SAME_TABLE = `MATCH (a:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)
MATCH (b:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t)
WHERE a.id < b.id`;

/** NOT the same table — true when either guest is unseated, too. This is the
 * complement of SAME_TABLE, so an unseated party is never in neither half. */
const NOT_SAME_TABLE = `NOT EXISTS {
  MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b)
}`;

/** NOT in neighbouring chairs (for a pair already known to share a table). */
const NOT_ADJACENT = `NOT EXISTS { MATCH (a)-[:SITS_IN]->(:Seat)-[:NEXT_TO]-(:Seat)<-[:SITS_IN]-(b) }`;

/** The same pair, on neighbouring chairs (a subset of SAME_TABLE). */
const ADJACENT = `MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)
MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t)
MATCH (sa)-[:NEXT_TO]-(sb)
WHERE a.id < b.id`;

export const SCORING_RULES: Rule[] = [
  {
    id: 'friends-together',
    label: 'Friends together',
    weight: 2,
    caption: '{a} and {b} are friends, at the same table.',
    openCaption: '{a} and {b} are friends, but not at the same table.',
    statement: `MATCH (a:Guest)-[:FRIENDS_WITH]-(b:Guest)
WHERE a.id < b.id
${SEATED}
RETURN a.id AS a, b.id AS b, '' AS c, t.id AS tbl
ORDER BY a, b`,
    openStatement: `MATCH (a:Guest)-[:FRIENDS_WITH]-(b:Guest)
WHERE a.id < b.id AND ${NOT_SAME_TABLE}
RETURN a.id AS a, b.id AS b, '' AS c, '' AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'family-together',
    label: 'Family together',
    weight: 2,
    caption: '{a} and {b} are family, at the same table.',
    openCaption: '{a} and {b} are family, but not at the same table.',
    statement: `MATCH (a:Guest)-[:FAMILY_OF]-(b:Guest)
WHERE a.id < b.id
${SEATED}
RETURN a.id AS a, b.id AS b, '' AS c, t.id AS tbl
ORDER BY a, b`,
    openStatement: `MATCH (a:Guest)-[:FAMILY_OF]-(b:Guest)
WHERE a.id < b.id AND ${NOT_SAME_TABLE}
RETURN a.id AS a, b.id AS b, '' AS c, '' AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'partners-together',
    label: 'Partners together',
    weight: 3,
    caption: '{a} and {b} are partners, at the same table.',
    openCaption: '{a} and {b} are partners, seated at different tables.',
    statement: `MATCH (a:Guest)-[:PARTNER_OF]-(b:Guest)
WHERE a.id < b.id
${SEATED}
RETURN a.id AS a, b.id AS b, '' AS c, t.id AS tbl
ORDER BY a, b`,
    openStatement: `MATCH (a:Guest)-[:PARTNER_OF]-(b:Guest)
WHERE a.id < b.id AND ${NOT_SAME_TABLE}
RETURN a.id AS a, b.id AS b, '' AS c, '' AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'has-company',
    label: 'Good company',
    weight: 1,
    caption: '{a} is seated with a friend or family member.',
    openCaption: '{a} has no friend or family at their table.',
    // Satisfiable only: the guest HAS at least one friend/family in the guest
    // list. Guests with none are exempt — no impossible penalty.
    statement: `MATCH (g:Guest)
WHERE ${HAS_SOMEONE}
MATCH (g)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)
WHERE ${SITS_WITH}
RETURN g.id AS a, '' AS b, '' AS c, t.id AS tbl
ORDER BY a`,
    // Open: only guests for whom the rule is SATISFIABLE — those with someone
    // to sit with — who are not currently with company (alone, or not seated).
    // Guests with no friend or family at all are not the player's to fix, so
    // they never appear here (the same "no impossible penalty" rule the score
    // follows).
    openStatement: `MATCH (g:Guest)
WHERE ${HAS_SOMEONE} AND ${SITS_ALONE}
RETURN g.id AS a, '' AS b, '' AS c, '' AS tbl
ORDER BY a`,
    params: {},
  },
  {
    id: 'feud-apart',
    label: 'A little space',
    weight: 3,
    caption: '{a} and {b} can relax — they are at different tables.',
    openCaption: '{a} and {b} are feuding, at the same table.',
    statement: `MATCH (a:Guest)-[:FEUDS_WITH]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(ta:Table)
MATCH (b)-[:SITS_IN]->(:Seat)-[:AT]->(tb:Table)
WHERE ta.id <> tb.id
RETURN a.id AS a, b.id AS b, '' AS c, ta.id AS tbl
ORDER BY a, b`,
    openStatement: `MATCH (a:Guest)-[:FEUDS_WITH]-(b:Guest)
WHERE a.id < b.id AND NOT EXISTS {
  MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(ta:Table)
  MATCH (b)-[:SITS_IN]->(:Seat)-[:AT]->(tb:Table)
  WHERE ta.id <> tb.id
}
RETURN a.id AS a, b.id AS b, '' AS c, '' AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'ex-apart',
    label: 'Diplomatic seating',
    weight: 2,
    caption: '{a} and {b} are at different tables. Very civil.',
    openCaption: '{a} and {b} are exes, at the same table.',
    statement: `MATCH (a:Guest)-[:EX_OF]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(ta:Table)
MATCH (b)-[:SITS_IN]->(:Seat)-[:AT]->(tb:Table)
WHERE ta.id <> tb.id
RETURN a.id AS a, b.id AS b, '' AS c, ta.id AS tbl
ORDER BY a, b`,
    openStatement: `MATCH (a:Guest)-[:EX_OF]-(b:Guest)
WHERE a.id < b.id AND NOT EXISTS {
  MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(ta:Table)
  MATCH (b)-[:SITS_IN]->(:Seat)-[:AT]->(tb:Table)
  WHERE ta.id <> tb.id
}
RETURN a.id AS a, b.id AS b, '' AS c, '' AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'good-company',
    label: 'Friendly neighbours',
    weight: 1,
    caption: '{a} and {b} are friends, seated side by side.',
    openCaption: '{a} and {b} are friends, but there is a chair between them.',
    statement: `${ADJACENT}
MATCH (a)-[:FRIENDS_WITH]-(b)
RETURN a.id AS a, b.id AS b, '' AS c, t.id AS tbl
ORDER BY a, b`,
    openStatement: `${SAME_TABLE}
MATCH (a)-[:FRIENDS_WITH]-(b)
WHERE ${NOT_ADJACENT}
RETURN a.id AS a, b.id AS b, '' AS c, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
];

/** Fill a caption template with a result row's values. */
export function caption(rule: Rule, row: Record<string, unknown>): string {
  return rule.caption.replace(/\{(\w+)\}/g, (_m, key: string) => String(row[key] ?? key));
}

/** Fill the unmet half's caption template. */
export function openCaption(rule: Rule, row: Record<string, unknown>): string {
  return rule.openCaption.replace(/\{(\w+)\}/g, (_m, key: string) => String(row[key] ?? key));
}

/** Strip a clause's trailing RETURN/ORDER BY — the union supplies its own. */
function clauseBody(statement: string): string {
  return statement.replace(/\nRETURN [^\n]*(?:\nORDER BY [^\n]*)?\s*$/, '');
}

/** The projection a clause's RETURN uses, so a union can re-emit it verbatim
 * (one source of truth per rule: no parallel column map to drift). */
function clauseProjection(statement: string): string {
  const m = /\nRETURN ([^\n]*)(?:\nORDER BY [^\n]*)?\s*$/.exec(statement);
  if (!m) throw new Error(`clause has no RETURN to project: ${statement.slice(0, 60)}`);
  return m[1]!;
}

/** One `CALL { … }` subquery for a clause, tagged with its rule and half. */
function unionPart(r: Rule, statement: string, open: boolean): string {
  return `CALL {
${clauseBody(statement)}
RETURN '${r.id}' AS rule, ${open} AS open, ${clauseProjection(statement)}
}`;
}

/** Total score contribution of one rule's result rows. */
export function ruleScore(rule: Rule, rows: Record<string, unknown>[]): number {
  return rule.weight * rows.length;
}

/** ONE statement that evaluates every scoring rule (GAMEPLAN bet 1): each rule
 * runs as a `CALL { … }` subquery and the rows are combined with UNION ALL. */
export function unifiedScoreStatement(): string {
  return `${SCORING_RULES.map((r) => unionPart(r, r.statement, false)).join('\nUNION ALL\n')}
RETURN rule, open, a, b, c, tbl
ORDER BY rule, a, b, c`;
}

/** ONE statement for everything the arrangement has NOT claimed yet: the other
 * half of every rule. This is what "Planner's notes" lists in red, and it is
 * the hint's shopping list (a swap that closes an open row gains its weight).
 * It stays out of the score: the score only ever counts satisfaction. */
export function openNotesStatement(): string {
  return `${SCORING_RULES.map((r) => unionPart(r, r.openStatement, true)).join('\nUNION ALL\n')}
RETURN rule, open, a, b, c, tbl
ORDER BY rule, a, b, c`;
}

/** Compute the live score breakdown from unified-statement rows. A PURE
 * function, so it is testable headlessly. Total is the nonnegative
 * satisfaction sum (0 = nothing satisfied). */
export interface ScoreLine {
  rule: string;
  caption: string;
  weight: number;
  count: number;
  contribution: number;
}
export interface ScoreBreakdown {
  total: number;
  lines: ScoreLine[];
}

export function scoreFromRuleRows(rows: Record<string, unknown>[]): ScoreBreakdown {
  const byRule = new Map<string, ScoreLine>();
  for (const row of rows) {
    const id = String(row['rule'] ?? '');
    const rule = SCORING_RULES.find((r) => r.id === id);
    if (!rule) continue;
    let line = byRule.get(id);
    if (!line) {
      line = { rule: id, caption: rule.caption, weight: rule.weight, count: 0, contribution: 0 };
      byRule.set(id, line);
    }
    line.count++;
    line.contribution = line.weight * line.count;
  }
  const lines = [...byRule.values()].sort((x, y) => x.rule.localeCompare(y.rule));
  const total = lines.reduce((s, l) => s + l.contribution, 0);
  return { total, lines };
}

/** Mode-aware signed score: calm = positive satisfaction (0 floor),
 * burn = the same number counted DOWN from zero (negative). */
export function signedScore(breakdown: ScoreBreakdown, mode: 'calm' | 'burn'): ScoreBreakdown {
  if (mode === 'calm') return breakdown;
  return {
    total: -breakdown.total,
    lines: breakdown.lines.map((l) => ({ ...l, weight: -l.weight, contribution: -l.contribution })),
  };
}

/** The "why did this happen?" chain query (verified). */
export const WHY_CHAIN = `MATCH p = (root:Incident {wave: 0})-[:TRIGGERED*0..3]->(i:Incident {id: $id})
RETURN [n IN nodes(p) | n.id] AS chain`;
