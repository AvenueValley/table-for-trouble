// Investigate the score-calibration complaint: perfect arrangements still
// score negative; "stranded" fires for guests who HAVE no friends/family.
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedStatements } from '../build/src/db/seed.js';
import { levelById } from '../build/src/levels.js';
import { SCORE_UNION } from '../build/src/ui/queries.js';
import { scoreFromRuleRows } from '../build/src/rules.js';

const here = dirname(fileURLToPath(import.meta.url));
await init({ module_or_path: readFileSync(join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });
const db = new RelateDb();
const run = (q, p) => JSON.parse(db.execute(q, p ? JSON.stringify(p) : null));
for (const s of seedStatements(levelById('tutorial'))) run(s.statement, s.params);

const show = (label) => {
  const env = run(SCORE_UNION);
  const b = scoreFromRuleRows(env.rows);
  const byRule = {};
  for (const r of env.rows) byRule[r['rule']] = (byRule[r['rule']] ?? 0) + 1;
  console.log(label, 'total=', b.total, 'byRule=', JSON.stringify(byRule));
  return b;
};
console.log('=== initial (bad) tutorial seating ===');
show('initial');

// The tutorial: which guests have NO friend/family edge at all?
const edges = run(`MATCH (g:Guest) OPTIONAL MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(h:Guest)
RETURN g.id AS g, g.name AS name, collect(h.id) AS friends ORDER BY g`);
console.log('=== friend/family availability ===');
for (const r of edges.rows) console.log(' ', r['g'], r['name'], 'friends/family:', JSON.stringify(r['friends']));

// "Clean" arrangement: the doc claims a clean tutorial arrangement produces 0 drama.
// Try a specific good seating: keep feuding/exes apart, partners together.
const CLEAN = [
  ['g1','s1'],['g5','s2'],['g2','s3'],['g7','s4'],  // table1: Ada+Eve(friends), Bea, Gus
  ['g3','s5'],['g6','s6'],['g4','s7'],['g8','s8'],  // table2: Cleo+Fred(partners), Dan, Hope
];
for (const [guest, seat] of CLEAN) {
  run(`MATCH (g:Guest {id:$guest}), (s:Seat {id:$seat})
OPTIONAL MATCH (g)-[og:SITS_IN]->(old:Seat) OPTIONAL MATCH (o:Guest)-[oo:SITS_IN]->(s)
DELETE og, oo CREATE (g)-[:SITS_IN]->(s) WITH o, old WHERE o IS NOT NULL AND old IS NOT NULL AND old.id <> s.id
CREATE (o)-[:SITS_IN]->(old)`, { guest, seat });
}
console.log('=== a "good" arrangement ===');
const good = show('good');
console.log('lines:', JSON.stringify(good.lines));
db.free();
