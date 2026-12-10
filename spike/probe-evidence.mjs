// Throwaway evidence probe (Dec 10) for the incident-copy review. READ-ONLY as far
// as the repo is concerned: it runs the same WASM engine the game uses, in
// memory, seeds every level, runs the cascade, and reports what evidence the
// graph actually stores for each caption. It does not edit any file.
//
// Usage: node spike/probe-evidence.mjs   (needs a current `make build`)
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { LEVEL_DEFS } from '../build/src/levels.js';
import { seedStatements } from '../build/src/db/seed.js';
import { WAVE0, WAVE1, WAVE2, WAVE3, NORMALIZE_SEQ, TIMELINE } from '../build/src/ui/cascade.js';

await init({ module_or_path: readFileSync(new URL('../node_modules/@relate/relate-wasm/relate_bg.wasm', import.meta.url)) });

function fresh() {
  const db = new RelateDb();
  const run = (text, params) => {
    const env = JSON.parse(db.execute(text, params ? JSON.stringify(params) : null));
    if (env.error) throw new Error(`${env.error}\n  in: ${text.slice(0, 160)}`);
    return env.rows;
  };
  return { db, run };
}

const out = {};
for (const def of LEVEL_DEFS) {
  const w = def.wedding();
  const { db, run } = fresh();
  for (const s of seedStatements(w)) run(s.statement, s.params);
  const nameOf = new Map(w.guests.map((g) => [g.id, g.name]));
  const nm = (id) => nameOf.get(id) ?? id;
  const f = {};

  // --- Relationship storage: which kinds are directed, and which way ----------
  f.relKinds = run(`MATCH ()-[r]->() RETURN type(r) AS kind, count(r) AS n ORDER BY kind`);
  // An undirected match on a single stored edge: does each undirected pair appear once or twice?
  f.feudPairsUndirected = run(`MATCH (a:Guest)-[:FEUDS_WITH]-(b:Guest) RETURN count(*) AS n`)[0].n;
  f.feudPairsStored = run(`MATCH (a:Guest)-[r:FEUDS_WITH]-(b:Guest) WHERE a.id < b.id RETURN count(r) AS n`)[0].n;
  f.feudStoredBothWays = run(`MATCH (a:Guest)-[r:FEUDS_WITH]->(b:Guest), (b)-[r2:FEUDS_WITH]->(a) RETURN count(r) AS n`)[0].n;
  // OWES direction vs. the incident's stored (a, b). WAVE0 takes a.id < b.id.
  f.owesDirection = run(`MATCH (d:Guest)-[:OWES]->(c:Guest)
    RETURN d.name AS debtor, c.name AS creditor, d.id < c.id AS lowerIsDebtor ORDER BY d.id`);
  f.owesMutual = run(`MATCH (a:Guest)-[:OWES]->(b:Guest)-[:OWES]->(a:Guest) WHERE a.id < b.id RETURN count(*) AS n`)[0].n;

  // --- Table geometry ---------------------------------------------------------
  f.tables = run(`MATCH (t:Table)<-[:AT]-(s:Seat) RETURN t.id AS t, count(s) AS seats ORDER BY t`);
  f.seated = run(`MATCH (g:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table) RETURN t.id AS t, count(g) AS n ORDER BY t`);
  f.near = run(`MATCH (a:Table)-[:NEAR]-(b:Table) WHERE a.id < b.id RETURN a.id AS a, b.id AS b ORDER BY a, b`);
  f.nearStoredEdges = run(`MATCH ()-[r:NEAR]->() RETURN count(r) AS n`)[0].n;
  f.hops = run(`MATCH (a:Table), (b:Table) WHERE a.id < b.id
    MATCH p = (a)-[:NEAR*1..8]-(b)
    WITH a.id AS a, b.id AS b, min(length(p)) AS hops
    RETURN a, b, hops ORDER BY hops, a, b`);
  f.maxHops = f.hops.length ? Math.max(...f.hops.map((r) => r.hops)) : 0;
  f.tablePositions = run(`MATCH (t:Table) RETURN t.id AS t, t.x AS x, t.y AS y ORDER BY t`);

  // --- Traits -----------------------------------------------------------------
  f.traits = run(`MATCH (g:Guest) UNWIND g.traits AS tr RETURN tr AS trait, count(g) AS n ORDER BY tr`);
  f.traitNames = [...new Set(w.guests.flatMap((g) => g.traits ?? []))];

  // --- The cascade on the level's STARTING seating ----------------------------
  run(WAVE0); run(WAVE1); run(WAVE2); run(WAVE3); run(NORMALIZE_SEQ);
  const tl = run(TIMELINE);
  f.counts = { w0: 0, w1: 0, w2: 0, w3: 0 };
  for (const i of tl) f.counts[`w${i.wave}`]++;
  f.timeline = tl.map((i) => ({
    w: i.wave, kind: i.kind, sev: i.severity,
    a: nm(i.a), b: nm(i.b), tbl: i.tbl, heated: !!i.heated, dampened: !!i.dampened,
    raw: i.text,
  }));

  // Who is the joiner linked to, and by what? (the caption gets only the joiner's name)
  f.joinerLinks = run(`MATCH (root:Incident {wave: 0})-[:TRIGGERED]->(i:Incident {wave: 1})
    MATCH (i)-[:INVOLVES {role:'joiner'}]->(j:Guest)-[r:FRIENDS_WITH|FAMILY_OF]-(p:Guest)
    MATCH (root)-[:INVOLVES {role:'instigator'}]->(p)
    RETURN i.a AS joiner, p.name AS linkedTo, i.b = p.id AS storedBIsAlly, type(r) AS link
    ORDER BY i.id`).map((r) => ({ joiner: nm(r.joiner), linkedTo: r.linkedTo, storedBIsAlly: r.storedBIsAlly, link: r.link }));
  f.joiners = [...new Set(f.joinerLinks.map((r) => r.joiner))];

  // Spillover: which table did it come FROM, and how far is the joiner from the source table?
  f.spillovers = run(`MATCH (src:Incident)-[:TRIGGERED]->(i:Incident {wave: 2})
    MATCH (src)-[:INVOLVES]->(:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(from:Table)
    RETURN i.a AS joiner, src.tbl AS fromT, i.tbl AS toT, src.wave AS srcWave ORDER BY i.id`
  ).map((r) => ({ joiner: nm(r.joiner), fromT: r.fromT, toT: r.toT, srcWave: r.srcWave }));

  // Grapevine: carrier + listener, and the true distance between the tables.
  f.grapevines = run(`MATCH (src:Incident)-[:TRIGGERED]->(i:Incident)
    WHERE i.wave = 3
    MATCH (i)-[rc:INVOLVES]->(c:Guest) WHERE rc.role = 'carrier'
    MATCH (c)-[:SITS_IN]->(:Seat)-[:AT]->(from:Table)
    MATCH (i)-[rl:INVOLVES]->(l:Guest) WHERE rl.role = 'joiner'
    MATCH (l)-[:SITS_IN]->(:Seat)-[:AT]->(to:Table)
    MATCH p = (from)-[:NEAR*1..6]-(to)
    WITH i, src, c.name AS carrier, l.name AS listener, from.id AS fromT, to.id AS toT, min(length(p)) AS hops
    RETURN carrier, listener, fromT, toT, hops, src.wave AS srcWave
    ORDER BY i.id`).map((r) => ({ ...r, srcWave: r.srcWave }));

  // Flags: can `heated` / `dampened` appear on later waves?
  f.flagsByWave = run(`MATCH (i:Incident) RETURN i.wave AS wave, i.heated AS heated, i.dampened AS dampened, count(i) AS n ORDER BY wave, heated, dampened`);

  // Does one guest ever appear in several wave-0 incidents (a "serial" troublemaker)?
  f.repeatParties = run(`MATCH (i:Incident {wave: 0})-[:INVOLVES]->(g:Guest)
    WITH g.name AS guest, count(i) AS n WHERE n > 1 RETURN guest, n ORDER BY n DESC`);

  // "No eye contact" / "chair between them was missing": how many others sit at the table, at minimum?
  f.othersAtTable = run(`MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)
    MATCH (b:Guest)-[:SITS_IN]->(:Seat)-[:NEXT_TO]-(sa), (b)-[:SITS_IN]->(:Seat)-[:AT]->(t)
    MATCH (a)-[:FEUDS_WITH|EX_OF|OWES]-(b) WHERE a.id < b.id
    MATCH (o:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t) WHERE o <> a AND o <> b
    WITH a, b, t, count(o) AS others RETURN min(others) AS minOthers, max(others) AS maxOthers`)[0];

  out[def.id] = f;
  db.free();
}
console.log(JSON.stringify(out, null, 1));
