// Page-side transport to the WASM worker. Exposes a promise-based run() that
// mirrors NodeEngine.run(), so the app is backend-agnostic (DESIGN.md §7).
//
// On a WASM trap the instance is dead; we reject the pending call and surface a
// 'trap' error so the caller can recreate the worker. OPFS is optional.

import type { Envelope } from '../schema.js';
import type { SeedStatement } from './seed.js';
import type { Engine } from './engine.js';
import { QueryError } from './engine.js';

export interface BackendOptions {
  /** URL of the compiled worker module (app/db/worker.js). */
  workerUrl: string | URL;
  /** Optional OPFS store name, e.g. 'table-for-trouble'. Omit for :memory:. */
  store?: string;
  /** Statements to seed on init (from seedStatements()). */
  seed?: SeedStatement[];
}

interface Pending {
  resolve: (env: Envelope) => void;
  reject: (err: Error) => void;
}

export class WasmEngine implements Engine {
  private worker: Worker;
  private pending = new Map<number, Pending>();
  private nextId = 0;
  private initResolve!: () => void;
  private initReject!: (e: Error) => void;
  readonly ready: Promise<void>;

  constructor(opts: BackendOptions) {
    this.ready = new Promise<void>((resolve, reject) => {
      this.initResolve = resolve;
      this.initReject = reject;
    });
    this.worker = new Worker(opts.workerUrl, { type: 'module' });
    this.worker.onmessage = (event: MessageEvent) => this.onMessage(event.data);
    this.worker.onerror = (event) => this.initReject(new Error(event.message));
    this.worker.postMessage({
      type: 'init',
      store: opts.store,
      seed: opts.seed,
    });
  }

  private onMessage(msg: {
    type: string;
    id?: number;
    envelope?: Envelope;
    message?: string;
    trap?: boolean;
    seeded?: number;
  }): void {
    switch (msg.type) {
      case 'ready':
        this.initResolve();
        return;
      case 'fatal':
        this.initReject(new Error(msg.message ?? 'engine init failed'));
        return;
      case 'result': {
        const p = this.pending.get(msg.id ?? -1);
        if (!p) return;
        this.pending.delete(msg.id ?? -1);
        const env = msg.envelope!;
        if (env.error) p.reject(new QueryError(env));
        else p.resolve(env);
        return;
      }
      case 'resetDone': {
        const p = this.pending.get(msg.id ?? -1);
        if (!p) return;
        this.pending.delete(msg.id ?? -1);
        p.resolve({ columns: [], rows: [], error: null, stats: {} });
        return;
      }
      case 'failed': {
        const p = this.pending.get(msg.id ?? -1);
        if (!p) return;
        this.pending.delete(msg.id ?? -1);
        p.reject(new Error(msg.trap ? `WASM trap: ${msg.message}` : (msg.message ?? 'query failed')));
        return;
      }
      default:
        return;
    }
  }

  async run(statement: string, params?: Record<string, unknown>): Promise<Envelope> {
    await this.ready;
    const id = this.nextId++;
    return new Promise<Envelope>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ type: 'run', id, statement, params });
    });
  }

  async runAll(statements: SeedStatement[]): Promise<Envelope[]> {
    const out: Envelope[] = [];
    for (const s of statements) out.push(await this.run(s.statement, s.params));
    return out;
  }

  /** Wipe the store and optionally re-seed it (one round-trip, level switch). */
  async reset(seed?: SeedStatement[]): Promise<void> {
    await this.ready;
    const id = this.nextId++;
    return new Promise<void>((resolve, reject) => {
      this.pending.set(id, { resolve: () => resolve(), reject });
      this.worker.postMessage({ type: 'reset', id, seed });
    });
  }

  close(): void {
    this.worker.terminate();
    this.pending.clear();
  }
}
