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
const W0=`MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)
MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t) MATCH (sa)-[:NEXT_TO]-(sb)
WHERE a.id < b.id MATCH (a)-[r:FEUDS_WITH|EX_OF|OWES]-(b)
WITH a,b,t,type(r) AS kind, CASE type(r) WHEN 'OWES' THEN 1 ELSE 2 END AS sev
CREATE (i:Incident {id:'i0_'+a.id+'_'+b.id+'_'+kind,wave:0,seq:0,kind:kind,severity:sev,text:a.name+' and '+b.name,tbl:t.id,a:a.id,b:b.id})
CREATE (i)-[:INVOLVES {role:'instigator'}]->(a) CREATE (i)-[:INVOLVES {role:'instigator'}]->(b) RETURN count(i) AS n`;
const W1=`MATCH (root:Incident {wave:0})-[:INVOLVES]->(party:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)
MATCH (joiner:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t) MATCH (joiner)-[why:FRIENDS_WITH|FAMILY_OF]-(party)
WHERE NOT EXISTS { MATCH (root)-[:INVOLVES]->(joiner) }
WITH root,joiner,t,count(DISTINCT party) AS pc WHERE pc=1
CREATE (i:Incident {id:'i1_'+root.id+'_'+joiner.id,wave:1,seq:0,kind:'taking-sides',severity:root.severity+1,text:joiner.name+' takes a side',tbl:t.id,a:joiner.id,b:root.a})
CREATE (i)-[:INVOLVES {role:'joiner'}]->(joiner) CREATE (root)-[:TRIGGERED]->(i) RETURN count(i) AS n`;
const W2=`MATCH (src:Incident)-[:INVOLVES]->(party:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(fromT:Table)
MATCH (fromT)-[:NEAR]-(toT:Table) MATCH (joiner:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(toT)
MATCH (joiner)-[:FRIENDS_WITH|FAMILY_OF]-(party) WHERE src.severity>=3
WITH src,joiner,toT,count(DISTINCT party) AS n
CREATE (i:Incident {id:'i2_'+src.id+'_'+joiner.id,wave:2,seq:0,kind:'spillover',severity:src.severity+1,text:joiner.name+' pulled in',tbl:toT.id,a:joiner.id,b:src.a})
CREATE (i)-[:INVOLVES {role:'joiner'}]->(joiner) CREATE (src)-[:TRIGGERED]->(i) RETURN count(i) AS n`;
console.log('W0',run(W0).rows,'W1',run(W1).rows,'W2',run(W2).rows);

// seq normalization: assign numeric seq in deterministic order within wave
const SEQ=`MATCH (i:Incident)
WITH i ORDER BY i.wave, i.id
WITH collect(i) AS incs, i.wave AS w
UNWIND range(0, size(incs)-1) AS idx
WITH incs[idx] AS i, idx, w
SET i.seq = idx RETURN count(i) AS n`;
console.log('SEQ error:', run(SEQ).error, 'rows:', JSON.stringify(run(`MATCH (i:Incident) RETURN i.wave AS w, i.seq AS seq, i.id AS id ORDER BY w, seq`).rows));

// why chain from a wave-0 root to a real wave-2 incident
const chain = run(`MATCH p=(root:Incident {wave:0})-[:TRIGGERED*0..3]->(i:Incident {wave:2})
RETURN [n IN nodes(p) | n.id] AS chain ORDER BY chain LIMIT 3`);
console.log('WHY-CHAIN error:', chain.error, 'rows:', JSON.stringify(chain.rows));

// timeline with roles + the responsible kind
const tl = run(`MATCH (i:Incident)
OPTIONAL MATCH (i)-[:INVOLVES]->(g:Guest)
RETURN i.wave AS wave, i.seq AS seq, i.id AS id, i.kind AS kind, i.severity AS sev,
       i.text AS text, i.tbl AS tbl, i.a AS a, i.b AS b, collect(g.id) AS involved
ORDER BY wave, seq`);
console.log('TIMELINE:', JSON.stringify(tl.rows, null, 0));
db.free();
