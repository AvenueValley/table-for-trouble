// Design the "satisfaction points" rule set. A rule fires when a constraint is
// SATISFIABLE and SATISFIED. No rule penalizes something impossible to avoid.
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedStatements } from '../build/src/db/seed.js';
import { levelById } from '../build/src/levels.js';
const here = dirname(fileURLToPath(import.meta.url));
await init({ module_or_path: readFileSync(join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });
const db = new RelateDb();
const run = (q, p) => JSON.parse(db.execute(q, p ? JSON.stringify(p) : null));
for (const s of seedStatements(levelById('tutorial'))) run(s.statement, s.params);

// Candidate positive rules. Each = "a satisfiable constraint that holds".
const RULES = {
  // friends seated at the same table (satisfiable only if g has friends)
  'friends-together': `MATCH (a:Guest)-[:FRIENDS_WITH]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b)
RETURN a.id AS a, b.id AS b, '' AS c, t.id AS tbl`,
  // family together
  'family-together': `MATCH (a:Guest)-[:FAMILY_OF]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b)
RETURN a.id AS a, b.id AS b, '' AS c, t.id AS tbl`,
  // partners together (constraint satisfiable: they exist)
  'partners-together': `MATCH (a:Guest)-[:PARTNER_OF]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b)
RETURN a.id AS a, b.id AS b, '' AS c, t.id AS tbl`,
  // a guest WITH friends/family is seated with at least one of them
  // (the "satisfiable stranded" — only satisfiable guests can earn/miss this)
  'has-company': `MATCH (g:Guest)
WHERE EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(:Guest) }
MATCH (g)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)
WHERE EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(h:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t) }
RETURN g.id AS a, '' AS b, '' AS c, t.id AS tbl`,
  // feuding pair kept at DIFFERENT tables (satisfiable: they exist)
  'feud-apart': `MATCH (a:Guest)-[:FEUDS_WITH]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(ta:Table)
MATCH (b)-[:SITS_IN]->(:Seat)-[:AT]->(tb:Table)
WHERE ta.id <> tb.id
RETURN a.id AS a, b.id AS b, '' AS c, ta.id AS tbl`,
  // exes kept at different tables
  'ex-apart': `MATCH (a:Guest)-[:EX_OF]-(b:Guest)
WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(ta:Table)
MATCH (b)-[:SITS_IN]->(:Seat)-[:AT]->(tb:Table)
WHERE ta.id <> tb.id
RETURN a.id AS a, b.id AS b, '' AS c, ta.id AS tbl`,
};

const show = (label) => {
  console.log('===', label, '===');
  for (const [id, q] of Object.entries(RULES)) {
    const env = run(q);
    console.log(' ', id, env.error ?? env.rows.length, env.rows.length ? JSON.stringify(env.rows.slice(0,2)) : '');
  }
};
show('initial (bad) tutorial');

// the "good" arrangement from the earlier probe
const CLEAN = [['g1','s1'],['g5','s2'],['g2','s3'],['g7','s4'],['g3','s5'],['g6','s6'],['g4','s7'],['g8','s8']];
for (const [guest, seat] of CLEAN) run(`MATCH (g:Guest {id:$guest}), (s:Seat {id:$seat})
OPTIONAL MATCH (g)-[og:SITS_IN]->(old:Seat) OPTIONAL MATCH (o:Guest)-[oo:SITS_IN]->(s)
DELETE og, oo CREATE (g)-[:SITS_IN]->(s) WITH o, old WHERE o IS NOT NULL AND old IS NOT NULL AND old.id <> s.id
CREATE (o)-[:SITS_IN]->(old)`, { guest, seat });
show('good arrangement');
db.free();
