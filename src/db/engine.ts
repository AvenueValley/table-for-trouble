// The one interface every backend implements. This is the ONLY module boundary
// that touches Relate; the rest of the app talks in terms of `run()`.
// See DESIGN.md §7 and LOG.md D4.

import type { Envelope } from '../schema.js';
import type { SeedStatement } from './seed.js';

/** A statement + its bound parameters. */
export interface Query {
  statement: string;
  params?: Record<string, unknown>;
}

/** Minimal database contract shared by the browser worker and the Node client. */
export interface Engine {
  /** Run one statement, returning its parsed envelope. Throws on envelope error. */
  run(statement: string, params?: Record<string, unknown>): Promise<Envelope>;
  /** Run an ordered list of statements (e.g. a seed), each atomic on its own. */
  runAll(statements: SeedStatement[]): Promise<Envelope[]>;
  /** Wipe the store; optionally re-seed it. Used on level switch. */
  reset(seed?: SeedStatement[]): Promise<void>;
  /** Close the handle / release resources. */
  close(): void;
}

export class QueryError extends Error {
  constructor(public readonly envelope: Envelope) {
    super(envelope.error ?? 'unknown query error');
    this.name = 'QueryError';
  }
}

/** Parse one envelope text and turn engine errors into thrown QueryError. */
export function parseEnvelope(text: string): Envelope {
  const env = JSON.parse(text) as Envelope;
  if (env.error) throw new QueryError(env);
  return env;
}
