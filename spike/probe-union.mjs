import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { seedStatements } from '../build/src/db/seed.js';
import { tutorial } from '../build/src/levels.js';
import { generateWedding } from '../build/src/gen.js';
await init({ module_or_path: readFileSync(new URL('../node_modules/@relate/relate-wasm/relate_bg.wasm', import.meta.url)) });
const db = new RelateDb();
const run = (s, p) => JSON.parse(db.execute(s, p ? JSON.stringify(p) : null));
function seed(w) { for (const s of seedStatements(w)) { const e = run(s.statement, s.params); if (e.error) console.log('SEED ERR', e.error); } }

const UNION = `
CALL { MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table) MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t) MATCH (sa)-[:NEXT_TO]-(sb) WHERE a.id < b.id MATCH (a)-[:FEUDS_WITH]-(b) RETURN 'feud-adjacent' AS rule, a.id AS a, b.id AS b, t.id AS tbl }
UNION ALL
CALL { MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table) MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t) MATCH (sa)-[:NEXT_TO]-(sb) WHERE a.id < b.id MATCH (a)-[:EX_OF]-(b) RETURN 'ex-adjacent' AS rule, a.id AS a, b.id AS b, t.id AS tbl }
UNION ALL
CALL { MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table) MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t) MATCH (sa)-[:NEXT_TO]-(sb) WHERE a.id < b.id MATCH (a)-[:OWES]->(b) RETURN 'cornered' AS rule, a.id AS a, b.id AS b, t.id AS tbl }
UNION ALL
CALL { MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table) MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t) MATCH (sa)-[:NEXT_TO]-(sb) WHERE a.id < b.id MATCH (a)-[:FRIENDS_WITH]-(b) RETURN 'good-company' AS rule, a.id AS a, b.id AS b, t.id AS tbl }
UNION ALL
CALL { MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table) MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t) MATCH (sa)-[:NEXT_TO]-(sb) WHERE a.id < b.id MATCH (a)-[:PARTNER_OF]-(b) RETURN 'partners-adjacent' AS rule, a.id AS a, b.id AS b, t.id AS tbl }
UNION ALL
CALL { MATCH (a:Guest)-[:PARTNER_OF]-(b:Guest) WHERE a.id < b.id OPTIONAL MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b) WITH a, b, t WHERE t IS NULL RETURN 'split-couple' AS rule, a.id AS a, b.id AS b, '' AS tbl }
UNION ALL
CALL { MATCH (a:Guest)-[:CRUSH_ON]->(b:Guest)-[:PARTNER_OF]-(c:Guest) MATCH (a)-[:SITS_IN]->()-[:AT]->(t:Table)<-[:AT]-()<-[:SITS_IN]-(b) MATCH (c)-[:SITS_IN]->()-[:AT]->(t) RETURN 'jealousy' AS rule, a.id AS a, b.id AS b, t.id AS tbl }
UNION ALL
CALL { MATCH (g:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table) WHERE NOT EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(h:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t) } RETURN 'stranded' AS rule, g.id AS a, '' AS b, t.id AS tbl }
RETURN rule, a, b, tbl
ORDER BY rule, a, b`;

for (const [name, w] of [['tutorial', tutorial()], ['mid', generateWedding({ seed: 42, guestCount: 16, tableCount: 4, seatsPerTable: 4 })], ['showpiece', generateWedding({ seed: 7, guestCount: 40, tableCount: 8, seatsPerTable: 5, edgeDensity: 1.6 })]]) {
  const d = new RelateDb();
  const r = (s, p) => JSON.parse(d.execute(s, p ? JSON.stringify(p) : null));
  for (const s of seedStatements(w)) r(s.statement, s.params);
  const e = r(UNION);
  console.log(name, 'error:', e.error, 'rows:', e.rows?.length, 'ms:', e.elapsed_ms);
  if (e.error) { console.log(String(e.error).slice(0, 600)); continue; }
  const by = {};
  for (const row of e.rows) by[row.rule] = (by[row.rule] ?? 0) + 1;
  console.log('  ', JSON.stringify(by));
  console.log('  sample', JSON.stringify(e.rows.slice(0, 3)));
}
