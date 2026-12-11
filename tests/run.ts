// Headless test suite. Runs against the REAL Relate 1.5.0 WASM engine in Node.
// No browser, no bundler, no mocks. `make test` runs this.
//
// The engine is loaded from bytes with initSync (Node has no file: fetch), the
// same way spike/wasm-spike.mjs does.

import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Envelope } from '../src/schema.js';
import { seedStatements, VERIFY_SEED, MOVE_GUEST } from '../src/db/seed.js';
import { SCORING_RULES, WHY_CHAIN, scoreFromRuleRows, unifiedScoreStatement, signedScore } from '../src/rules.js';
import { levelById, LEVEL_DEFS } from '../src/levels.js';
import { roundTableLayout } from '../src/schema.js';
import { goalFor, starsFor } from '../src/ui/goals.js';
import { generateWedding, genderCue, FIRST_NAMES } from '../src/gen.js';
import { portraitMarkup } from '../src/ui/portraits.js';
import { SCORE_UNION, SEATED_GUESTS, LOBBY_GUESTS, SOCIAL_EDGES, MOVE_OR_SWAP, UNSEAT, HINT_EVIDENCE } from '../src/ui/queries.js';
import { scoreSeating, scoreTotal, withSwap, bestSwap, effectOfSwap, type HintMatch, type HintWorld } from '../src/ui/hint.js';
import {
  WAVE0, WAVE1, WAVE2, WAVE3, NORMALIZE_SEQ, CLEAR_CASCADE, TIMELINE,
  WHY_CHAIN as CASCADE_WHY_CHAIN, incidentCaption, type Incident,
} from '../src/ui/cascade.js';

// __dirname is <root>/build/tests, so climb two to reach the project root.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
await init({ module_or_path: readFileSync(join(root, 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });

let passed = 0;
let failed = 0;
const results: string[] = [];

function ok(name: string, cond: boolean, detail = ''): void {
  if (cond) { passed++; results.push(`  ok   ${name}`); }
  else { failed++; results.push(`  FAIL ${name}${detail ? ' — ' + detail : ''}`); }
}

function freshDb(): { db: RelateDb; run: (s: string, p?: Record<string, unknown>) => Envelope } {
  const db = new RelateDb();
  const run = (s: string, p?: Record<string, unknown>): Envelope =>
    JSON.parse(db.execute(s, p && Object.keys(p).length ? JSON.stringify(p) : null)) as Envelope;
  return { db, run };
}

function seed(db: ReturnType<typeof freshDb>['db'], wedding: ReturnType<typeof levelById>): Envelope[] {
  const out: Envelope[] = [];
  for (const s of seedStatements(wedding)) {
    out.push(JSON.parse(db.execute(s.statement, JSON.stringify(s.params))) as Envelope);
  }
  return out;
}

// --- 1. Seed applies cleanly, atomically, with no duplicate ids -------------
{
  const { db, run } = freshDb();
  const w = levelById('tutorial');
  const envs = seed(db, w);
  ok('tutorial seed: no statement errors', envs.every((e) => e.error === null),
    envs.filter((e) => e.error).map((e) => e.error!).join('; '));
  const verify = run(VERIFY_SEED);
  const counts: Record<string, number> = {};
  for (const r of verify.rows) counts[String(r['label'])] = Number(r['n']);
  ok('seed creates 8 guests', counts['Guest'] === 8, JSON.stringify(counts));
  ok('seed creates 8 seats', counts['Seat'] === 8, JSON.stringify(counts));
  ok('seed creates 2 tables', counts['Table'] === 2, JSON.stringify(counts));
  const dupes = run(`MATCH (g:Guest) WITH g.id AS id, count(*) AS n WHERE n > 1 RETURN id, n`);
  ok('no duplicate guest ids (CREATE-map trap)', dupes.rows.length === 0, JSON.stringify(dupes.rows));
  db.free();
}

// --- 2. Every scoring rule runs without error ------------------------------
{
  const { db, run } = freshDb();
  seed(db, levelById('tutorial'));
  for (const rule of SCORING_RULES) {
    const env = run(rule.statement, rule.params);
    ok(`rule ${rule.id} executes`, env.error === null, env.error ?? '');
    // Every rule that matched must return the columns its caption needs.
    if (env.rows.length > 0) {
      ok(`rule ${rule.id} returns 'a'`, env.columns.includes('a') || env.columns.includes('admirer'),
        JSON.stringify(env.columns));
    }
  }
  db.free();
}

// --- 3. Specific planted traps in the tutorial -----------------------------
{
  const { db, run } = freshDb();
  seed(db, levelById('tutorial'));
  const feud = run(`MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)
MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t)
MATCH (sa)-[:NEXT_TO]-(sb) WHERE a.id < b.id
MATCH (a)-[:FEUDS_WITH]-(b) RETURN a.id AS a, b.id AS b`);
  ok('planted feud-adjacent spark detected', feud.rows.length === 1, JSON.stringify(feud.rows));
  db.free();
}

// --- 4. Move a guest (OPTIONAL MATCH + DELETE + CREATE) --------------------
{
  const { db, run } = freshDb();
  seed(db, levelById('tutorial'));
  const move = run(MOVE_GUEST, { guest: 'g1', seat: 's5' });
  ok('move guest has no error', move.error === null, move.error ?? '');
  const check = run(`MATCH (g:Guest {id:'g1'})-[:SITS_IN]->(s:Seat) RETURN s.id AS seat`);
  ok('move lands in target seat', check.rows[0]?.['seat'] === 's5', JSON.stringify(check.rows));
  const count = run(`MATCH (g:Guest {id:'g1'})-[:SITS_IN]->() RETURN count(*) AS n`);
  ok('move leaves exactly one SITS_IN edge', (count.rows[0]?.['n'] as number) === 1, JSON.stringify(count.rows));
  // Moving an unseated guest must also work (OPTIONAL MATCH handles it).
  run(`MATCH (g:Guest {id:'g2'})-[r:SITS_IN]->() DELETE r`);
  const unseated = run(MOVE_GUEST, { guest: 'g2', seat: 's6' });
  ok('move an unseated guest works', unseated.error === null, unseated.error ?? '');
  db.free();
}

// --- 5. Why-chains (variable-length TRIGGERED) -----------------------------
{
  const { db, run } = freshDb();
  seed(db, levelById('tutorial'));
  // Build an incident chain in ONE atomic statement (MATCH-first for INVOLVES).
  const create = run(`CREATE (i0:Incident {id:'i0', wave:0, severity:2}),
       (i1:Incident {id:'i1', wave:1, severity:3}),
       (i2:Incident {id:'i2', wave:2, severity:4}),
       (i0)-[:TRIGGERED]->(i1), (i1)-[:TRIGGERED]->(i2)
WITH i0
MATCH (g:Guest {id:'g1'}) CREATE (i0)-[:INVOLVES]->(g)`);
  ok('atomic incident wave has no error', create.error === null, create.error ?? '');
  const guestsAfter = run(`MATCH (g:Guest {id:'g1'}) RETURN count(g) AS n`);
  ok('MATCH-first INVOLVES made no duplicate guest', (guestsAfter.rows[0]?.['n'] as number) === 1,
    JSON.stringify(guestsAfter.rows));
  const why = run(WHY_CHAIN, { id: 'i2' });
  ok('why-chain returns i0,i1,i2', JSON.stringify(why.rows[0]?.['chain']) === JSON.stringify(['i0', 'i1', 'i2']),
    JSON.stringify(why.rows));
  db.free();
}

// --- 6. Determinism of the generator ---------------------------------------
{
  const a = generateWedding({ seed: 99, guestCount: 16, tableCount: 4, seatsPerTable: 4 });
  const b = generateWedding({ seed: 99, guestCount: 16, tableCount: 4, seatsPerTable: 4 });
  ok('generator is deterministic for a seed', JSON.stringify(a) === JSON.stringify(b));
  const c = generateWedding({ seed: 100, guestCount: 16, tableCount: 4, seatsPerTable: 4 });
  ok('different seed yields different wedding', JSON.stringify(a) !== JSON.stringify(c));
  // A generated 40-guest wedding seeds cleanly and has no duplicate ids.
  const big = generateWedding({ seed: 7, guestCount: 40, tableCount: 8, seatsPerTable: 5 });
  const { db, run } = freshDb();
  const envs = seed(db, big);
  ok('40-guest generated wedding seeds cleanly', envs.every((e) => e.error === null),
    envs.filter((e) => e.error).map((e) => e.error!).join('; '));
  const dupes = run(`MATCH (g:Guest) WITH g.id AS id, count(*) AS n WHERE n > 1 RETURN id`);
  ok('40-guest wedding has no duplicate ids', dupes.rows.length === 0);
  db.free();
}

// --- 7. No transaction API (documented constraint) -------------------------
{
  const { db, run } = freshDb();
  const begin = run('BEGIN');
  ok('BEGIN is a syntax error (no tx API)', begin.error !== null, String(begin.error));
  db.free();
}

// --- 8. Seating UI queries + invariants (MOVE_OR_SWAP) --------------------
// These are the graph-side of the seating UI. Both consultants named seating
// invariants as the #1 bug risk, so we test them headlessly against the engine.
{
  const { db, run } = freshDb();
  seed(db, levelById('tutorial'));

  const seated = run(SEATED_GUESTS);
  ok('UI SEATED_GUESTS returns 8 seated', seated.error === null && seated.rows.length === 8,
    seated.error ?? String(seated.rows.length));
  const lobby = run(LOBBY_GUESTS);
  ok('UI LOBBY_GUESTS empty when all seated', lobby.error === null && lobby.rows.length === 0,
    lobby.error ?? String(lobby.rows.length));
  const social = run(SOCIAL_EDGES);
  ok('UI SOCIAL_EDGES returns typed edges', social.error === null && social.rows.length > 0 &&
    social.rows.every((r) => typeof r['kind'] === 'string'), social.error ?? '');
  const scoreRows = run(SCORE_UNION);
  ok('UI SCORE_UNION has no error', scoreRows.error === null, scoreRows.error ?? '');
  ok('UI SCORE_UNION evaluates every rule (one statement)', scoreRows.rows.length > 0 &&
    scoreRows.rows.every((r) => typeof r['rule'] === 'string'), JSON.stringify(scoreRows.rows.slice(0, 2)));
  ok('UI SCORE_UNION sees non-adjacency rules', scoreRows.rows.some((r) =>
    ['has-company', 'friends-together', 'family-together', 'partners-together', 'feud-apart', 'ex-apart'].includes(String(r['rule']))),
    JSON.stringify(scoreRows.rows.map((r) => r['rule'])));
  ok('unified statement is derived from SCORING_RULES', SCORE_UNION === unifiedScoreStatement() &&
    SCORING_RULES.every((r) => SCORE_UNION.includes(`'${r.id}' AS rule`)));
  const breakdown = scoreFromRuleRows(scoreRows.rows);
  ok('scoreFromRuleRows is deterministic', JSON.stringify(breakdown) === JSON.stringify(scoreFromRuleRows(scoreRows.rows)));
  ok('scoreFromRuleRows total is a finite number', Number.isFinite(breakdown.total), String(breakdown.total));

  const invariants = () => {
    const dupSeat = run(`MATCH (g:Guest)-[:SITS_IN]->(s:Seat) WITH s.id AS seat, count(*) AS n WHERE n > 1 RETURN seat`);
    const dupGuest = run(`MATCH (g:Guest)-[:SITS_IN]->() WITH g.id AS g, count(*) AS n WHERE n > 1 RETURN g`);
    return dupSeat.rows.length === 0 && dupGuest.rows.length === 0 && dupSeat.error === null && dupGuest.error === null;
  };

  // Unseat g1 -> lobby, then move to an occupied seat (bumps occupant to lobby).
  ok('initially one guest/seat', invariants());
  run(UNSEAT, { guest: 'g1' });
  ok('after unseat, one guest/seat', invariants());
  ok('LOBBY now has g1', run(LOBBY_GUESTS).rows.some((r) => r['guest'] === 'g1'));

  run(MOVE_OR_SWAP, { guest: 'g1', seat: 's1' }); // lobby -> empty (s1 now empty)
  ok('lobby->empty keeps invariants', invariants());

  // Seated -> occupied: g2 (at s2) moves onto s5 (occupied by g6). g6 should
  // land in g2's old seat (s2) — but s2 is empty after the earlier unseat of
  // g1? No: g1 was at s1, so s2 stays occupied by g2 until now; g6 -> s2.
  const beforeSwap = new Map(run(SEATED_GUESTS).rows.map((r) => [String(r['guest']), String(r['seat'])]));
  run(MOVE_OR_SWAP, { guest: 'g2', seat: 's5' });
  ok('seated<->seated swap keeps invariants', invariants());
  const afterSwap = new Map(run(SEATED_GUESTS).rows.map((r) => [String(r['guest']), String(r['seat'])]));
  ok('swap exchanges the two occupants', afterSwap.get('g2') === 's5' && afterSwap.get('g6') === beforeSwap.get('g2'),
    JSON.stringify({ before: [...beforeSwap], after: [...afterSwap] }));

  run(MOVE_OR_SWAP, { guest: 'g3', seat: 's7' }); // seated -> empty
  ok('seated->empty keeps invariants', invariants());

  // Same-seat no-op is guarded IN THE QUERY (defense in depth).
  const snap = () => JSON.stringify(run(SEATED_GUESTS).rows);
  const before = snap();
  const noop = run(MOVE_OR_SWAP, { guest: 'g4', seat: 's3' });
  ok('same-seat no-op has no error', noop.error === null, noop.error ?? '');
  run(MOVE_OR_SWAP, { guest: 'g4', seat: 's3' }); // exact repeat
  ok('repeated same-seat move is a true no-op', snap() === before, `${before} -> ${snap()}`);
  ok('final seating invariants hold', invariants());
  db.free();
}

// --- 9. Reception cascade: waves, timeline, why-chain, determinism ---------
// The game's payoff, tested headlessly against the real engine (LOG.md:
// "one convincing tutorial cascade with Why?"). Each wave is ONE atomic
// statement; evidence is stored in the graph.
{
  const { db, run } = freshDb();
  seed(db, levelById('tutorial'));

  const runWaves = () => {
    const steps = [CLEAR_CASCADE, WAVE0, WAVE1, WAVE2, WAVE3, NORMALIZE_SEQ];
    return steps.map((s) => run(s));
  };
  const errs = runWaves().map((e) => e.error).filter((x): x is string => x != null);
  ok('cascade waves have no errors', errs.length === 0, errs.join('; '));

  const tl = run(TIMELINE);
  ok('TIMELINE has no error', tl.error === null, tl.error ?? '');
  const incidents: Incident[] = tl.rows.map((r) => ({
    wave: Number(r['wave']), seq: Number(r['seq']), id: String(r['id']),
    kind: String(r['kind']), severity: Number(r['severity']),
    text: String(r['text'] ?? ''), tbl: String(r['tbl'] ?? ''),
    a: String(r['a'] ?? ''), b: String(r['b'] ?? ''),
    involved: ((r['involved'] as (string | null)[]) ?? []).filter((x): x is string => x != null),
    dampened: r['dampened'] === true,
    heated: r['heated'] === true,
  }));
  ok('timeline has all 3 waves', [0, 1, 2].every((w) => incidents.some((i) => i.wave === w)),
    JSON.stringify(incidents.map((i) => i.wave)));
  ok('timeline ordered by wave,seq', incidents.every((i, idx) =>
    idx === 0 || incidents[idx - 1]!.wave < i.wave ||
    (incidents[idx - 1]!.wave === i.wave && incidents[idx - 1]!.seq <= i.seq)),
    JSON.stringify(incidents.map((i) => [i.wave, i.seq])));
  ok('numeric seq per wave', incidents.every((i) => Number.isInteger(i.seq) && i.seq >= 0));
  ok('every incident stores evidence (a,b,tbl,kind)',
    incidents.every((i) => i.a && i.b && i.tbl && i.kind), JSON.stringify(incidents));
  ok('every wave-0 incident is a spark with 2 instigators',
    incidents.filter((i) => i.wave === 0).every((i) => i.involved.length >= 2),
    JSON.stringify(incidents.filter((i) => i.wave === 0).map((i) => i.involved)));

  // Roles are stored on INVOLVES edges (renderer never guesses).
  const roles = run(`MATCH (i:Incident)-[r:INVOLVES]->() RETURN DISTINCT r.role AS role ORDER BY role`);
  ok('INVOLVES edges carry roles', roles.rows.length >= 2, JSON.stringify(roles.rows));

  // Why-chain from a wave-0 root to a wave-2 spillover (if one exists).
  const spill = incidents.find((i) => i.wave === 2);
  if (spill) {
    const why = run(CASCADE_WHY_CHAIN, { id: spill.id });
    ok('WHY_CHAIN has no error', why.error === null, why.error ?? '');
    const chain = (why.rows[0]?.['chain'] as string[] | undefined) ?? [];
    ok('why-chain starts at a wave-0 root and ends at the spillover',
      chain.length >= 2 && chain[chain.length - 1] === spill.id, JSON.stringify(chain));
  } else {
    ok('why-chain (no wave-2 incident in tutorial; skip)', true);
  }

  // Caption generation from evidence (pure, no guessing).
  const nameOf = new Map(levelById('tutorial').guests.map((g) => [g.id, g.name]));
  const caps = incidents.map((i) => incidentCaption(i, nameOf));
  ok('captions are non-empty strings', caps.every((c) => c.length > 0));
  ok('feud caption shows both trait effects', caps.includes(
    'Ada and Cleo agreed on one thing: the chair between them was missing. A Hothead has turned this up a notch. A Peacemaker in the next chair took the edge off it.'));
  const join = incidents.find((i) => i.wave === 1);
  ok('taking-sides caption names no ally and can show a hothead', join !== undefined &&
    incidentCaption({ ...join, a: 'g2', b: 'g1', heated: true }, nameOf) ===
      'Bea has decided this is their business now. A Hothead has turned this up a notch.');
  ok('spillover caption names the guest it picks up', spill !== undefined &&
    incidentCaption(spill, nameOf) === `The argument next door picked up ${nameOf.get(spill.a)}.`);

  // Determinism: clear + re-run produces an IDENTICAL timeline.
  const first = JSON.stringify(run(TIMELINE).rows);
  runWaves();
  const second = JSON.stringify(run(TIMELINE).rows);
  ok('cascade is deterministic for a given seating', first === second, 'timelines differ');

  // CLEAR_CASCADE actually clears (re-runnable reception).
  run(CLEAR_CASCADE);
  const cleared = run(`MATCH (i:Incident) RETURN count(i) AS n`);
  ok('CLEAR_CASCADE removes all incidents', (cleared.rows[0]?.['n'] as number) === 0);

  // No duplicate guest nodes created (MATCH-first discipline).
  const dupes = run(`MATCH (g:Guest) WITH g.id AS id, count(*) AS n WHERE n > 1 RETURN id`);
  ok('cascade created no duplicate guests', dupes.rows.length === 0, JSON.stringify(dupes.rows));
  db.free();
}

// --- 10. Traits change the cascade (Bet 4) ----------------------------------
{
  const { db, run } = freshDb();
  seed(db, levelById('tutorial'));
  const waves = () => [CLEAR_CASCADE, WAVE0, WAVE1, WAVE2, WAVE3, NORMALIZE_SEQ].map((s) => run(s));
  const sev = (id: string) => Number(run(`MATCH (i:Incident {id: $id}) RETURN i.severity AS s`, { id }).rows[0]?.['s'] ?? -1);

  // With the Dove away from Table 1: Ada (The Tempest) feuds with Cleo, side by
  // side -> 2 + 1 = 3. (Bea starts next to Ada, so the planted seating is
  // already dampened; move her to Table 2 to isolate the Tempest.)
  run(MOVE_OR_SWAP, { guest: 'g2', seat: 's6' });
  waves();
  ok('Tempest adds 1 to an incident they are party to', sev('i0_g1_g3_FEUDS_WITH') === 3, String(sev('i0_g1_g3_FEUDS_WITH')));

  // Bring Bea (The Dove) back next to Ada (s4 is NEXT_TO s1). She is not a party
  // to the feud, so she takes 1 off it; the Tempest is still a party, so it
  // stays heated.
  run(MOVE_OR_SWAP, { guest: 'g2', seat: 's4' });
  waves();
  ok('Dove next to a party takes 1 off', sev('i0_g1_g3_FEUDS_WITH') === 2, String(sev('i0_g1_g3_FEUDS_WITH')));
  const ev = run(`MATCH (i:Incident {id: 'i0_g1_g3_FEUDS_WITH'}) RETURN i.dampened AS d, i.heated AS h`);
  ok('trait evidence is stored on the incident', ev.rows[0]?.['d'] === true && ev.rows[0]?.['h'] === true, JSON.stringify(ev.rows));

  // Wave 3 only fires when a gossip sits at the source table AND a table two hops
  // away (not NEAR) holds a friend/family of a party. The tutorial has 2 tables,
  // so it must produce nothing — but the statement must still run cleanly.
  const w3 = run(WAVE3);
  ok('wave 3 (grapevine) runs cleanly with no two-hop table', w3.error === null && w3.rows[0]?.['created'] === 0,
    w3.error ?? JSON.stringify(w3.rows));
  db.free();
}

// --- 11. Spatial NEAR is real proximity, not a clique (Bet 3) --------------
{
  const four = roundTableLayout(4, 4);
  ok('4 tables: NEAR is a ring, not a clique', four.spatial.near.length === 4,
    JSON.stringify(four.spatial.near.map((n) => n.a + n.b)));
  const eight = roundTableLayout(8, 5);
  const pair = (a: string, b: string) => eight.spatial.near.some((n) => (n.a === a && n.b === b) || (n.a === b && n.b === a));
  ok('8 tables: a diagonal pair is not NEAR', !pair('t1', 't6'), JSON.stringify(eight.spatial.near.map((n) => n.a + n.b)));
  ok('8 tables: a two-hop table exists (the Grapevine has somewhere to go)',
    eight.spatial.near.some((n) => eight.spatial.near.some((m) =>
      m.a === n.b && !eight.spatial.near.some((k) => (k.a === n.a && k.b === m.b) || (k.a === m.b && k.b === n.a)))));
}

// --- 12. Goals and stars (Bet 4) -------------------------------------------
{
  const tut = levelById('tutorial');
  ok('calm goal is a drama number', goalFor(tut, 'calm') > 0 && Number.isInteger(goalFor(tut, 'calm')));
  ok('burn goal exceeds the calm goal on the tutorial', goalFor(tut, 'burn') > goalFor(tut, 'calm'));
  ok('calm stars: 3 for a spotless room, 2 for meeting the goal',
    starsFor(tut, 'calm', 0) === 3 && starsFor(tut, 'calm', goalFor(tut, 'calm')) === 2);
  ok('calm stars: 0 for a disaster', starsFor(tut, 'calm', 99) === 0);
  ok('burn stars: 3 for a headline night', starsFor(tut, 'burn', goalFor(tut, 'burn') * 2) === 3);
  ok('burn stars: 0 for a quiet night', starsFor(tut, 'burn', 0) === 0);
}

// --- 13. The generator never repeats a first name on the board -------------
{
  for (const opts of [
    { seed: 42, guestCount: 16, tableCount: 4, seatsPerTable: 4 },
    { seed: 7, guestCount: 40, tableCount: 8, seatsPerTable: 5, edgeDensity: 1.6 },
  ]) {
    const w = generateWedding(opts);
    const firsts = w.guests.map((g) => g.name.split(' ')[0]);
    ok(`${opts.guestCount} guests: every first name is unique`, new Set(firsts).size === firsts.length,
      firsts.join(' '));
  }
}

// --- 14. Score calibration (user direction: 0 floor, no impossible penalties) -
{
  // Every rule must be a SATISFIABLE, SATISFIED constraint worth positive points.
  ok('all rules have positive weights (satisfaction points)',
    SCORING_RULES.every((r) => r.weight > 0),
    JSON.stringify(SCORING_RULES.map((r) => [r.id, r.weight])));
  ok('no old unfair "stranded" penalty rule', !SCORING_RULES.some((r) => r.id === 'stranded'));
  ok('has-company is satisfiable-only (mentions friend/family existence)',
    SCORING_RULES.find((r) => r.id === 'has-company')!.statement.includes('EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]'),
    '');

  const { db, run } = freshDb();
  seed(db, levelById('tutorial'));
  const env = run(SCORE_UNION);
  const base = scoreFromRuleRows(env.rows);
  ok('calm satisfaction score is never negative', base.total >= 0, String(base.total));
  ok('every line contribution is nonnegative', base.lines.every((l) => l.contribution >= 0));

  // Burn mode counts DOWN from zero: same magnitude, opposite sign.
  const burn = signedScore(base, 'burn');
  ok('burn sign-inverts the total', burn.total === -base.total, `${base.total} -> ${burn.total}`);
  ok('burn sign-inverts every line', burn.lines.every((l, i) => l.contribution === -base.lines[i]!.contribution));
  ok('calm is unchanged', signedScore(base, 'calm').total === base.total);

  // The tutorial has 5 guests with NO friend/family edge. has-company must
  // never fire for them (no impossible penalty).
  const noFriends = run(`MATCH (g:Guest) WHERE NOT EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(:Guest) }
RETURN g.id AS id ORDER BY id`);
  const companyRows = env.rows.filter((r) => r['rule'] === 'has-company').map((r) => String(r['a']));
  const unfair = companyRows.filter((id) => noFriends.rows.some((r) => String(r['id']) === id));
  ok('no has-company penalty for guests with no friends/family', unfair.length === 0, unfair.join(','));
  db.free();
}

// --- 15. Planner's notes: every rule has an unmet half, and the two partition
// the rule's satisfiable set (nothing double-counted, nothing lost) ----------
{
  const { openNotesStatement } = await import('../src/rules.js');
  const OPEN = openNotesStatement();
  ok('every rule declares caption text for its unmet half',
    SCORING_RULES.every((r) => r.openCaption.length > 0), '');
  ok('every rule declares an unmet statement',
    SCORING_RULES.every((r) => r.openStatement.length > 0), '');
  ok('open notes are derived from SCORING_RULES', OPEN === openNotesStatement() &&
    SCORING_RULES.every((r) => OPEN.includes(`'${r.id}' AS rule`)));

  // For every rule, met + unmet == every satisfiable instance of it. TOTAL is
  // that universe per rule: the constraint's own pairs, counted once wherever
  // the guests happen to sit.
  const TOTAL: Record<string, string> = {
    'friends-together': `MATCH (a:Guest)-[:FRIENDS_WITH]-(b:Guest) WHERE a.id < b.id RETURN 'friends-together' AS rule, a.id AS a, b.id AS b`,
    'family-together': `MATCH (a:Guest)-[:FAMILY_OF]-(b:Guest) WHERE a.id < b.id RETURN 'family-together' AS rule, a.id AS a, b.id AS b`,
    'partners-together': `MATCH (a:Guest)-[:PARTNER_OF]-(b:Guest) WHERE a.id < b.id RETURN 'partners-together' AS rule, a.id AS a, b.id AS b`,
    'good-company': `MATCH (a:Guest)-[:FRIENDS_WITH]-(b:Guest) WHERE a.id < b.id
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b)
RETURN 'good-company' AS rule, a.id AS a, b.id AS b`,
    'feud-apart': `MATCH (a:Guest)-[:FEUDS_WITH]-(b:Guest) WHERE a.id < b.id RETURN 'feud-apart' AS rule, a.id AS a, b.id AS b`,
    'ex-apart': `MATCH (a:Guest)-[:EX_OF]-(b:Guest) WHERE a.id < b.id RETURN 'ex-apart' AS rule, a.id AS a, b.id AS b`,
    'has-company': `MATCH (g:Guest) WHERE EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(:Guest) } RETURN 'has-company' AS rule, g.id AS a, '' AS b`,
  };
  /** Check both halves partition every rule's satisfiable set. */
  const partition = (
    label: string,
    run: (s: string) => Envelope,
  ): void => {
    const met = run(SCORE_UNION);
    const unmet = run(OPEN);
    ok(`${label}: open notes run cleanly`, unmet.error === null, unmet.error ?? '');
    ok(`${label}: open rows are tagged open`, unmet.rows.every((r) => r['open'] === true), '');

    for (const rule of SCORING_RULES) {
      const key = (r: Record<string, unknown>) => `${r['a']}|${r['b']}`;
      const metSet = new Set(met.rows.filter((r) => r['rule'] === rule.id).map(key));
      const unmetSet = new Set(unmet.rows.filter((r) => r['rule'] === rule.id).map(key));
      const overlap = [...unmetSet].filter((k) => metSet.has(k));
      ok(`${label}: ${rule.id} — a constraint is never both met and unmet`,
        overlap.length === 0, overlap.join(' '));
      // Every satisfiable instance is accounted for in one half or the other.
      // good-company is the adjacent-half of friends-together, so its universe
      // is the friends scoring under friends-together (same table, any chair).
      const total = rule.id === 'good-company'
        ? met.rows.filter((r) => r['rule'] === 'friends-together').length
        : run(TOTAL[rule.id]!).rows.length;
      ok(`${label}: ${rule.id} — halves cover every instance (${metSet.size}+${unmetSet.size}=${total})`,
        metSet.size + unmetSet.size === total, `${metSet.size}+${unmetSet.size} vs ${total}`);
    }
    // The score itself never counts the open half.
    ok(`${label}: open notes do not affect the seating score`,
      met.rows.every((r) => r['open'] === false),
      String(scoreFromRuleRows(met.rows).total));
  };

  const levels = ['tutorial', 'easy-1', 'mid', 'showpiece'];
  for (const id of levels) {
    // Fully seated, then with guests in the lobby. An unseated party is in
    // NEITHER "same table" nor "different tables", so the open half must be
    // written as a true complement or the constraint silently disappears from
    // both the score and the notes (regression found Dec 10).
    for (const unseat of [[], ['g1'], ['g1', 'g2', 'g3']] as string[][]) {
      const { db, run } = freshDb();
      seed(db, levelById(id));
      for (const guest of unseat) run(UNSEAT, { guest });
      partition(`${id}${unseat.length ? ` (unseated ${unseat.join(',')})` : ''}`, run);
      db.free();
    }
  }

  // An unseated guest who has friends/family is satisfiable, so the rule that
  // would reward seating them must say so rather than going quiet.
  {
    const { db, run } = freshDb();
    seed(db, levelById('tutorial'));
    run(UNSEAT, { guest: 'g1' }); // Ada: friends with Eve, family to Bea
    const orphans = run(OPEN).rows
      .filter((r) => r['rule'] === 'has-company')
      .map((r) => String(r['a']));
    ok('an unseated guest with friends shows as an open has-company note',
      orphans.includes('g1'), JSON.stringify(orphans));
    // Guests with no friend or family at all are never the player's to fix.
    const noFriends = run(`MATCH (g:Guest) WHERE NOT EXISTS { MATCH (g)-[:FRIENDS_WITH|FAMILY_OF]-(:Guest) }
RETURN g.id AS id`).rows.map((r) => String(r['id']));
    ok('no open has-company note for guests with no friends or family',
      orphans.every((id) => !noFriends.includes(id)), `${JSON.stringify(orphans)} vs ${JSON.stringify(noFriends)}`);
    db.free();
  }
}

// --- 16. Easy levels stay easy; no level starts already won ----------------
{
  const WAVES = [CLEAR_CASCADE, WAVE0, WAVE1, WAVE2, WAVE3, NORMALIZE_SEQ];
  const dramaOf = (d: ReturnType<typeof freshDb>['db']) => {
    for (const s of WAVES) d.execute(s, null);
    const tl = JSON.parse(d.execute(TIMELINE, null)) as Envelope;
    return tl.rows.reduce((s, r) => s + Number(r['severity']), 0);
  };
  for (const [id, seed, n] of [['easy-1', 30, 10], ['easy-2', 36, 12]] as const) {
    const w = generateWedding({ seed, guestCount: n, tableCount: 3, seatsPerTable: 4, edgeDensity: 1.0 });
    const neg = w.social.filter((e) => ['FEUDS_WITH', 'EX_OF', 'OWES', 'CRUSH_ON'].includes(e.type)).length;
    const pos = w.social.filter((e) => ['FRIENDS_WITH', 'FAMILY_OF', 'PARTNER_OF'].includes(e.type)).length;
    ok(`${id}: mostly satisfiable positive constraints`, pos > neg, `pos=${pos} neg=${neg}`);
    ok(`${id}: few conflict edges`, neg <= 3, String(neg));
    const def = LEVEL_DEFS.find((l) => l.id === id);
    ok(`${id} is in the canonical level list`, def !== undefined && def.wedding().guests.length === n);
  }
  // EVERY level must start genuinely unsettled — at least one adjacent
  // negative pair, the condition wave 0 fires on. A blind first deal can land
  // on a near-solved arrangement, which gave three free stars from the
  // starting position (user playtest, Dec 12); the generator re-deals until
  // the seating is unsettled, and this guards the result per level.
  for (const def of LEVEL_DEFS) {
    const { db } = freshDb();
    for (const s of seedStatements(def.wedding())) db.execute(s.statement, JSON.stringify(s.params));
    const d0 = dramaOf(db);
    ok(`${def.id}: initial seating starts unsettled`, d0 > 0, String(d0));
    db.free();
  }
}

// --- 16. Portrait facial hair is congruent with the name's gender cue ------
{
  // A feminine name never gets a beard/mustache; masculine and ambiguous
  // (neutral) names still can, so variety and the intended ambiguity survive.
  const BEARD = 'M12.4 20 Q12.6 26.8 20 27.2';
  const STACHE = 'M15.4 21.4 Q20 19.4 24.6 21.4';
  const hasFacialHair = (m: string) => m.includes(BEARD) || m.includes(STACHE);
  const cues = { fem: 0, masc: 0, neutral: 0 };
  for (const n of FIRST_NAMES) cues[genderCue(n)]++;
  ok('every first name has a cue (none silently default to neutral by omission)',
    cues.fem > 0 && cues.masc > 0 && cues.neutral > 0 && cues.fem + cues.masc + cues.neutral === FIRST_NAMES.length,
    JSON.stringify(cues));
  // Tutorial names are hand-planted but drawn by the same portrait function.
  ok('tutorial names classify as expected',
    genderCue('Ada') === 'fem' && genderCue('Dan') === 'masc' && genderCue('Hope') === 'fem' && genderCue('Fred') === 'masc');

  const sides = ['bride', 'groom'];
  const traitSets: string[][] = [[], ['hothead'], ['peacemaker'], ['gossip']];
  let femHair = 0, mascHair = 0, neutralHair = 0, samples = 0;
  for (const n of FIRST_NAMES) {
    for (const side of sides) {
      for (const traits of traitSets) {
        for (const last of ['Ash', 'Birch', 'Cedar']) {
          samples++;
          const m = portraitMarkup(`${n} ${last}`, side, traits);
          if (!hasFacialHair(m)) continue;
          const cue = genderCue(n);
          if (cue === 'fem') femHair++;
          else if (cue === 'masc') mascHair++;
          else neutralHair++;
        }
      }
    }
  }
  ok('feminine names NEVER get facial hair', femHair === 0, `${femHair} of ${samples} samples`);
  ok('masculine names still can get facial hair', mascHair > 0, String(mascHair));
  ok('ambiguous (neutral) names still can get facial hair', neutralHair > 0, String(neutralHair));
  // Determinism: the same name always yields the same portrait.
  const a = portraitMarkup('Ada Ash', 'bride', ['hothead']);
  const b = portraitMarkup('Ada Ash', 'bride', ['hothead']);
  ok('portrait generation is deterministic', a === b);
}

// --- Hint ("Who should swap?"): the TS mirror must equal the engine -------------
// The mirror is only safe to trust because this block proves it, per level, on
// random swaps. If a rule changes without its mirror, this fails.
{
  const { db, run } = freshDb();
  // Small deterministic PRNG so failures are reproducible.
  let s = 0x2f6e2b1;
  const rand = (): number => {
    s = (s + 0x6D2B79F5) >>> 0; let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const key = (m: HintMatch): string => `${m.rule}|${m.a}|${m.b}`;
  let totalAgree = 0, totalDisagree = 0;
  for (const def of LEVEL_DEFS) {
    const w = def.wedding();
    run('MATCH (n) DETACH DELETE n');
    seed(db, w);
    const seatTable = new Map(run("MATCH (s:Seat)-[:AT]->(t:Table) RETURN s.id AS s, t.id AS t").rows.map((r) => [String(r['s']), String(r['t'])]));
    const nextTo = new Map<string, Set<string>>();
    for (const r of run('MATCH (a:Seat)-[:NEXT_TO]-(b:Seat) RETURN a.id AS a, b.id AS b').rows) {
      const a = String(r['a']), b = String(r['b']);
      if (!nextTo.has(a)) nextTo.set(a, new Set());
      nextTo.get(a)!.add(b);
    }
    const edges = run('MATCH (a:Guest)-[r]->(b:Guest) RETURN a.id AS a, b.id AS b, type(r) AS kind').rows
      .map((r) => ({ a: String(r['a']), b: String(r['b']), kind: String(r['kind']) }));
    const guests = run('MATCH (g:Guest) RETURN g.id AS id').rows.map((r) => String(r['id']));
    const world: HintWorld = { guests, edges, geometry: { seatTable, nextTo } };
    const snap = (): Map<string, string> => new Map(run('MATCH (g:Guest)-[:SITS_IN]->(s:Seat) RETURN g.id AS g, s.id AS s').rows.map((r) => [String(r['g']), String(r['s'])]));
    const engineKeys = (): string[] => run(SCORE_UNION).rows.map((r) => `${String(r['rule'])}|${String(r['a'])}|${String(r['b'])}`).sort();

    // The starting seating must agree before any swap does.
    const baseMine = scoreSeating(world, snap()).map(key).sort();
    ok(`${def.id}: hint mirror matches the engine on the starting seating`,
      JSON.stringify(baseMine) === JSON.stringify(engineKeys()),
      `mirror ${baseMine.length} vs engine ${engineKeys().length} matches`);

    let agree = 0, disagree = 0; let firstDiff = '';
    for (let i = 0; i < 60; i++) {
      const seating = snap();
      const x = guests[Math.floor(rand() * guests.length)]!;
      const y = guests[Math.floor(rand() * guests.length)]!;
      if (x === y) continue;
      const sx = seating.get(x)!, sy = seating.get(y)!;
      // Truth: really swap, ask the engine, swap back.
      run(MOVE_OR_SWAP, { guest: x, seat: sy });
      const truth = engineKeys();
      run(MOVE_OR_SWAP, { guest: x, seat: sx });
      // The mirror on the hypothetical.
      const mine = scoreSeating(world, withSwap(seating, x, y)).map(key).sort();
      if (JSON.stringify(mine) === JSON.stringify(truth)) agree++;
      else { disagree++; if (!firstDiff) firstDiff = `${x}<->${y}: mirror ${mine.length} vs engine ${truth.length}`; }
    }
    totalAgree += agree; totalDisagree += disagree;
    ok(`${def.id}: hint mirror equals the engine on random swaps (${agree} agree, ${disagree} disagree)`,
      disagree === 0, firstDiff);

    // The ranking: the chosen swap must be at least as good as every other swap,
    // in both modes, and it must be deterministic.
    const seating = snap();
    for (const mode of ['calm', 'burn'] as const) {
      const pick = bestSwap(world, seating, mode);
      const again = bestSwap(world, seating, mode);
      ok(`${def.id}: ${mode} hint is deterministic`, JSON.stringify(pick) === JSON.stringify(again));
      if (!pick) continue;
      // Compare against the best achievable by brute force.
      let bestDelta = mode === 'calm' ? -Infinity : Infinity;
      for (const x of guests) for (const y of guests) {
        if (x >= y) continue;
        const d = scoreTotal(scoreSeating(world, withSwap(seating, x, y))) - scoreTotal(scoreSeating(world, seating));
        bestDelta = mode === 'calm' ? Math.max(bestDelta, d) : Math.min(bestDelta, d);
      }
      ok(`${def.id}: ${mode} hint picks an optimal single swap (delta ${pick.effect.delta})`,
        pick.effect.delta === bestDelta, `best is ${bestDelta}`);
      ok(`${def.id}: ${mode} hint improves the score for that mode`,
        mode === 'calm' ? pick.effect.delta > 0 : pick.effect.delta < 0);
    }
    // The effect's gains and losses must account for the delta exactly.
    const e = effectOfSwap(world, seating, guests[0]!, guests[1]!);
    const wOf = new Map(SCORING_RULES.map((r) => [r.id, r.weight]));
    const sum = e.gained.reduce((t, m) => t + (wOf.get(m.rule) ?? 0), 0) - e.lost.reduce((t, m) => t + (wOf.get(m.rule) ?? 0), 0);
    ok(`${def.id}: a swap's gains minus losses equal its delta`, sum === e.delta, `${sum} vs ${e.delta}`);
  }
  ok('hint mirror: every random swap on every level agreed with the engine', totalDisagree === 0, `${totalAgree} agreed`);

  // The stuck case is real, not a failure: an arrangement that is already at a
  // local optimum for a mode returns null rather than a fake suggestion.
  {
    // Tutorial: the starting seating is deliberately bad for calm, hence already
    // good for burn. No single swap should lower satisfaction further there.
    run('MATCH (n) DETACH DELETE n');
    const w = levelById('tutorial');
    seed(db, w);
    const seatTable = new Map(run("MATCH (s:Seat)-[:AT]->(t:Table) RETURN s.id AS s, t.id AS t").rows.map((r) => [String(r['s']), String(r['t'])]));
    const nextTo = new Map<string, Set<string>>();
    for (const r of run('MATCH (a:Seat)-[:NEXT_TO]-(b:Seat) RETURN a.id AS a, b.id AS b').rows) {
      const a = String(r['a']), b = String(r['b']);
      if (!nextTo.has(a)) nextTo.set(a, new Set());
      nextTo.get(a)!.add(b);
    }
    const edges = run('MATCH (a:Guest)-[r]->(b:Guest) RETURN a.id AS a, b.id AS b, type(r) AS kind').rows
      .map((r) => ({ a: String(r['a']), b: String(r['b']), kind: String(r['kind']) }));
    const guests = run('MATCH (g:Guest) RETURN g.id AS id').rows.map((r) => String(r['id']));
    const world: HintWorld = { guests, edges, geometry: { seatTable, nextTo } };
    const seating = new Map(run('MATCH (g:Guest)-[:SITS_IN]->(s:Seat) RETURN g.id AS g, s.id AS s').rows.map((r) => [String(r['g']), String(r['s'])]));
    const stuck = bestSwap(world, seating, 'burn');
    ok('hint: a local optimum reports stuck (null) instead of a fake suggestion', stuck === null,
      stuck ? `expected null, got ${stuck.effect.x}<->${stuck.effect.y}` : '');
  }

  // The evidence query (the drawer's Cypher) runs and returns the touched relationships.
  {
    run('MATCH (n) DETACH DELETE n');
    const w = levelById('tutorial');
    seed(db, w);
    const ev = run(HINT_EVIDENCE, { x: 'g1', y: 'g2' });
    ok('hint evidence query runs without error', ev.error === null, ev.error ?? '');
    const involved = new Set(ev.rows.map((r) => `${String(r['a'])}|${String(r['b'])}|${String(r['kind'])}`));
    ok('hint evidence names the feuding pair for Ada (g1)', [...involved].some((k) => k.startsWith('g1|g3|FEUDS_WITH') || k.startsWith('g3|g1|FEUDS_WITH')), [...involved].join('; '));
  }
}

console.log(results.join('\n'));
console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
