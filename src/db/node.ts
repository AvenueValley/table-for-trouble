// Node backend: uses @relate/relate (the native client) to open a durable
// .rl store. This is how we build the committed store files judges can open —
// the WASM build cannot open .rl files (DESIGN.md §3, Q1).
//
// Also usable headlessly (e.g. the generator, tests) with :memory:.

import { createRequire } from 'node:module';
import type { Envelope } from '../schema.js';
import type { SeedStatement } from './seed.js';
import type { Engine } from './engine.js';

const require = createRequire(import.meta.url);
// @relate/relate is CJS with a typed C ABI; load at runtime so the browser
// build never references it.
interface Conn {
  query(statement: string, params?: Record<string, unknown>): { rows: Record<string, unknown>[]; columns: string[]; stats?: Record<string, number>; [k: string]: unknown };
}
interface Db {
  connect(): Conn;
  checkpoint(): void;
  close?: () => void;
}
interface RelateNode {
  Database: { open(uri: string, opts?: { readOnly?: boolean }): Db };
}

let cached: RelateNode | null = null;
function relate(): RelateNode {
  if (!cached) cached = require('@relate/relate') as RelateNode;
  return cached;
}

export class NodeEngine implements Engine {
  private db: Db;
  private conn: Conn;

  constructor(uri: string = ':memory:', opts?: { readOnly?: boolean }) {
    this.db = relate().Database.open(uri, opts);
    this.conn = this.db.connect();
  }

  async run(statement: string, params?: Record<string, unknown>): Promise<Envelope> {
    // The Node client returns a result object, not envelope text. Normalize it
    // to our Envelope shape so the rest of the app is backend-agnostic.
    const r = this.conn.query(statement, params ?? {});
    const rows = Array.isArray(r.rows) ? r.rows : [];
    return {
      columns: Array.isArray(r.columns) ? r.columns : [],
      columnTypes: (r.columnTypes as string[] | undefined) ?? [],
      rows,
      stats: r.stats,
      error: null,
    };
  }

  async runAll(statements: SeedStatement[]): Promise<Envelope[]> {
    const out: Envelope[] = [];
    for (const s of statements) out.push(await this.run(s.statement, s.params));
    return out;
  }

  async reset(seed?: SeedStatement[]): Promise<void> {
    await this.run('MATCH (n) DETACH DELETE n');
    if (seed) await this.runAll(seed);
  }

  /** Flush a durable store to disk. No-op for :memory:. */
  checkpoint(): void {
    this.db.checkpoint();
  }

  close(): void {
    this.db.close?.();
  }
}
