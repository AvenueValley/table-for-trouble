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
  statement: string;
  params: Record<string, unknown>;
}

/** Two seated guests at the same table in adjacent seats, deduplicated. */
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
    statement: `MATCH (a:Guest)-[:FRIENDS_WITH]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b)
RETURN a.id AS a, b.id AS b, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'family-together',
    label: 'Family together',
    weight: 2,
    caption: '{a} and {b} are family, at the same table.',
    statement: `MATCH (a:Guest)-[:FAMILY_OF]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b)
RETURN a.id AS a, b.id AS b, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'partners-together',
    label: 'Partners together',
    weight: 3,
    caption: '{a} and {b} are partners, at the same table.',
    statement: `MATCH (a:Guest)-[:PARTNER_OF]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b)
RETURN a.id AS a, b.id AS b, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'has-company',
    label: 'Good company',
    weight: 1,
    caption: '{a} is seated with a friend or family member.',
    // Satisfiable only: the guest HAS at least one friend/family in the guest
    // list. Guests with none are exempt — no impossible penalty.
    statement: `MATCH (g:Guest)
WHERE EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(:Guest) }
MATCH (g)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)
WHERE EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(h:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t) }
RETURN g.id AS a, t.id AS tbl
ORDER BY a`,
    params: {},
  },
  {
    id: 'feud-apart',
    label: 'A little space',
    weight: 3,
    caption: '{a} and {b} can relax — they are at different tables.',
    statement: `MATCH (a:Guest)-[:FEUDS_WITH]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(ta:Table)
MATCH (b)-[:SITS_IN]->(:Seat)-[:AT]->(tb:Table)
WHERE ta.id <> tb.id
RETURN a.id AS a, b.id AS b, ta.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'ex-apart',
    label: 'Diplomatic seating',
    weight: 2,
    caption: '{a} and {b} are at different tables. Very civil.',
    statement: `MATCH (a:Guest)-[:EX_OF]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(ta:Table)
MATCH (b)-[:SITS_IN]->(:Seat)-[:AT]->(tb:Table)
WHERE ta.id <> tb.id
RETURN a.id AS a, b.id AS b, ta.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'good-company',
    label: 'Friendly neighbours',
    weight: 1,
    caption: '{a} and {b} are friends, seated side by side.',
    statement: `${ADJACENT}
MATCH (a)-[:FRIENDS_WITH]-(b)
RETURN a.id AS a, b.id AS b, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
];

/** Fill a caption template with a result row's values. */
export function caption(rule: Rule, row: Record<string, unknown>): string {
  return rule.caption.replace(/\{(\w+)\}/g, (_m, key: string) => String(row[key] ?? key));
}

/** Total score contribution of one rule's result rows. */
export function ruleScore(rule: Rule, rows: Record<string, unknown>[]): number {
  return rule.weight * rows.length;
}

/** How each rule's row is projected into the unified result. */
const UNION_RETURN: Record<string, string> = {
  'friends-together': 'a.id AS a, b.id AS b, \'\' AS c, t.id AS tbl',
  'family-together': 'a.id AS a, b.id AS b, \'\' AS c, t.id AS tbl',
  'partners-together': 'a.id AS a, b.id AS b, \'\' AS c, t.id AS tbl',
  'has-company': "g.id AS a, '' AS b, '' AS c, t.id AS tbl",
  'feud-apart': "a.id AS a, b.id AS b, '' AS c, ta.id AS tbl",
  'ex-apart': "a.id AS a, b.id AS b, '' AS c, ta.id AS tbl",
  'good-company': "a.id AS a, b.id AS b, '' AS c, t.id AS tbl",
};

/** ONE statement that evaluates every scoring rule (GAMEPLAN bet 1): each rule
 * runs as a `CALL { … }` subquery and the rows are combined with UNION ALL. */
export function unifiedScoreStatement(): string {
  const parts = SCORING_RULES.map((r) => {
    const cols = UNION_RETURN[r.id];
    if (!cols) throw new Error(`no union projection for rule ${r.id}`);
    const body = r.statement.replace(/\nRETURN [^\n]*(?:\nORDER BY [^\n]*)?\s*$/, '');
    return `CALL {
${body}
RETURN '${r.id}' AS rule, ${cols}
}`;
  });
  return `${parts.join('\nUNION ALL\n')}
RETURN rule, a, b, c, tbl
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
