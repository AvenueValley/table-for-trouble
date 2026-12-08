// Named scoring rules. Every rule is a Cypher pattern with a weight and a
// caption template, in one place (DESIGN.md §2.2, §6). The UI shows these
// queries in the query drawer; judges can read them.
//
// All queries are written against the schema in src/schema.ts and use only
// forms verified on Relate 1.5.0 WASM (spike/wasm-spike.mjs, tests/rules.test).
// Undirected social edges are stored a->b once and always matched `-[:TYPE]-`.
//
// A rule query returns rows with `a` and `b` guest ids (and optionally `c`,
// `tbl`). `weight` is the score contribution PER match. Negative = drama.

export interface Rule {
  id: string;
  label: string;
  weight: number;
  /** Caption template, e.g. "{a} and {b} are feuding, right next to each other." */
  caption: string;
  statement: string;
  params: Record<string, unknown>;
}

/** Two seated guests at the same table in adjacent seats, deduplicated. */
const ADJACENT = `MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)
MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t)
MATCH (sa)-[:NEXT_TO]-(sb)
WHERE a.id < b.id`;

/** Two seated guests sharing a table (not necessarily adjacent), deduplicated. */
const SAME_TABLE = `MATCH (a:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b:Guest)
WHERE a.id < b.id`;

export const SCORING_RULES: Rule[] = [
  {
    id: 'feud-adjacent',
    label: 'Feud, adjacent',
    weight: -4,
    caption: '{a} and {b} are feuding — seated side by side.',
    statement: `${ADJACENT}
MATCH (a)-[:FEUDS_WITH]-(b)
RETURN a.id AS a, b.id AS b, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'feud-same-table',
    label: 'Feud, same table',
    weight: -2,
    caption: '{a} and {b} are feuding across the same table.',
    statement: `${SAME_TABLE}
MATCH (a)-[:FEUDS_WITH]-(b)
RETURN a.id AS a, b.id AS b, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'ex-adjacent',
    label: 'Exes, adjacent',
    weight: -3,
    caption: '{a} and {b} are exes — seated side by side.',
    statement: `${ADJACENT}
MATCH (a)-[:EX_OF]-(b)
RETURN a.id AS a, b.id AS b, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'ex-same-table',
    label: 'Exes, same table',
    weight: -1,
    caption: '{a} and {b} are exes sharing a table.',
    statement: `${SAME_TABLE}
MATCH (a)-[:EX_OF]-(b)
RETURN a.id AS a, b.id AS b, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'cornered',
    label: 'Cornered by a debt',
    weight: -2,
    caption: '{a} owes {b}, and they are trapped next to each other.',
    statement: `${ADJACENT}
MATCH (a)-[:OWES]->(b)
RETURN a.id AS a, b.id AS b, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'split-couple',
    label: 'Split couple',
    weight: -5,
    caption: '{a} and {b} are partners, but not seated together.',
    statement: `MATCH (a:Guest)-[:PARTNER_OF]-(b:Guest)
WHERE a.id < b.id
OPTIONAL MATCH (a)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)<-[:AT]-(sb:Seat)<-[:SITS_IN]-(b)
WITH a, b, t
WHERE t IS NULL
RETURN a.id AS a, b.id AS b
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'jealousy',
    label: 'Jealousy',
    weight: -3,
    caption: '{a} has a crush on {b}, whose partner {c} is at the same table.',
    statement: `MATCH (a:Guest)-[:CRUSH_ON]->(b:Guest)-[:PARTNER_OF]-(c:Guest)
MATCH (a)-[:SITS_IN]->()-[:AT]->(t:Table)<-[:AT]-()<-[:SITS_IN]-(b)
MATCH (c)-[:SITS_IN]->()-[:AT]->(t)
RETURN a.id AS a, b.id AS b, c.id AS c, t.id AS tbl
ORDER BY a, b`,
    params: {},
  },
  {
    id: 'stranded',
    label: 'Stranded',
    weight: -2,
    caption: '{a} has no friend or family at their table.',
    statement: `MATCH (g:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)
WHERE NOT EXISTS {
  MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(h:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t)
}
RETURN g.id AS a, t.id AS tbl
ORDER BY a`,
    params: {},
  },
  {
    id: 'good-company',
    label: 'Good company',
    weight: 1,
    caption: '{a} and {b} are friends, seated together.',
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

/**
 * Compute the live score breakdown from a SCORE_ROWS result set (one query),
 * rather than running every SCORING_RULES statement on each render. This is a
 * PURE function so it is testable headlessly.
 *
 * Each row describes one social edge between two adjacent guests at the same
 * table. We map it to matching rules and count each rule once per (a,b) pair.
 * Returns deterministic, ordered lines with captions and a total.
 */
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

/** Which of our rules apply to a given (kind, adjacency) pair, and their weights. */
function rulesForPair(kind: string): { id: string; caption: string; weight: number }[] {
  switch (kind) {
    case 'FEUDS_WITH':
      return [{ id: 'feud-adjacent', caption: '{a} and {b} are feuding, seated side by side.', weight: -4 }];
    case 'EX_OF':
      return [{ id: 'ex-adjacent', caption: '{a} and {b} are exes, seated side by side.', weight: -3 }];
    case 'FRIENDS_WITH':
      return [{ id: 'good-company', caption: '{a} and {b} are friends, seated together.', weight: 1 }];
    case 'OWES':
      return [{ id: 'cornered', caption: '{a} owes {b}, trapped next to each other.', weight: -2 }];
    case 'PARTNER_OF':
      return [{ id: 'good-company', caption: '{a} and {b} are partners, seated together.', weight: 1 }];
    default:
      return [];
  }
}

export function scoreFromRows(rows: Record<string, unknown>[]): ScoreBreakdown {
  // name lookup is filled in by the caller via `resolveNames`; here we build
  // id-based captions. The UI swaps {a}/{b} for names before display.
  const byRule = new Map<string, ScoreLine>();
  for (const row of rows) {
    const kind = String(row['kind'] ?? '');
    for (const r of rulesForPair(kind)) {
      const key = r.id;
      let line = byRule.get(key);
      if (!line) {
        line = { rule: key, caption: r.caption, weight: r.weight, count: 0, contribution: 0 };
        byRule.set(key, line);
      }
      line.count++;
      line.contribution = line.weight * line.count;
    }
  }
  const lines = [...byRule.values()].sort((x, y) => x.rule.localeCompare(y.rule));
  const total = lines.reduce((s, l) => s + l.contribution, 0);
  return { total, lines };
}

/** The "why did this happen?" chain query (verified). */
export const WHY_CHAIN = `MATCH p = (root:Incident {wave: 0})-[:TRIGGERED*0..3]->(i:Incident {id: $id})
RETURN [n IN nodes(p) | n.id] AS chain`;
