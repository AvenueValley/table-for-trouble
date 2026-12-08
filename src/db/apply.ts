// Applies a Wedding to any Engine (Node or WASM) and verifies the result.
// Shared by the browser bootstrap and the Node-side .rl store builder, so both
// paths seed from the exact same schema + statements (DESIGN.md §3, Q1).

import type { Wedding } from '../schema.js';
import type { Engine } from './engine.js';
import { seedStatements, VERIFY_SEED } from './seed.js';

export interface SeedResult {
  statements: number;
  counts: Record<string, number>;
}

export async function applyWedding(engine: Engine, wedding: Wedding): Promise<SeedResult> {
  const statements = seedStatements(wedding);
  await engine.runAll(statements);
  const verify = await engine.run(VERIFY_SEED);
  const counts: Record<string, number> = {};
  for (const row of verify.rows) {
    const label = String(row['label'] ?? '?');
    counts[label] = Number(row['n'] ?? 0);
  }
  return { statements: statements.length, counts };
}
