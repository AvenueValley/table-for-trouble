// After the generator's reshuffle: measure every level's starting drama and
// the best reachable drama, to confirm none starts already won and all still
// have a zero-drama arrangement reachable.
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { LEVEL_DEFS } from '../build/src/levels.js';
import { seedStatements } from '../build/src/db/seed.js';
import { WAVE0, WAVE1, WAVE2, WAVE3, CLEAR_CASCADE, NORMALIZE_SEQ, TIMELINE } from '../build/src/ui/cascade.js';

const here = new URL('.', import.meta.url);
await init({ module_or_path: readFileSync(new URL('../node_modules/@relate/relate-wasm/relate_bg.wasm', here)) });
const WAVES = [CLEAR_CASCADE, WAVE0, WAVE1, WAVE2, WAVE3, NORMALIZE_SEQ];
const SWAP = `MATCH (a:Guest {id:$a})-[:SITS_IN]->(sa:Seat), (b:Guest {id:$b})-[:SITS_IN]->(sb:Seat)
OPTIONAL MATCH (a)-[ra:SITS_IN]->() OPTIONAL MATCH (b)-[rb:SITS_IN]->()
DELETE ra, rb CREATE (a)-[:SITS_IN]->(sb) CREATE (b)-[:SITS_IN]->(sa)`;

function drama(db) {
  const q = (s, p) => JSON.parse(db.execute(s, p ? JSON.stringify(p) : null));
  for (const s of WAVES) q(s);
  return q(TIMELINE).rows.reduce((t, r) => t + Number(r['severity']), 0);
}

for (const { id, wedding } of LEVEL_DEFS) {
  const w = wedding();
  const db = new RelateDb();
  const q = (s, p) => JSON.parse(db.execute(s, p ? JSON.stringify(p) : null));
  for (const s of seedStatements(w)) q(s.statement, s.params);
  const d0 = drama(db);
  let best = d0, improved = true, rounds = 0;
  const guests = w.guests.map((g) => g.id);
  while (improved && best > 0 && rounds < 40) {
    improved = false; rounds++;
    for (let i = 0; i < guests.length && best > 0; i++) {
      for (let j = i + 1; j < guests.length && best > 0; j++) {
        q(SWAP, { a: guests[i], b: guests[j] });
        const d = drama(db);
        if (d < best) { best = d; improved = true; }
        else q(SWAP, { a: guests[i], b: guests[j] });
      }
    }
  }
  console.log(`${id.padEnd(10)} (seed ${w.seed}): starts at ${d0} drama, best reachable ${best}`);
  db.free();
}
