// Dedicated module Web Worker: owns the RelateDb. The page talks to it through
// postMessage. This is the browser-side counterpart to node.ts.
//
// The engine glue is loaded BY URL at runtime (never bundled): relate.js fetches
// relate_bg.wasm from beside itself and imports snippets/ relative to itself,
// so a bundler renaming/inlining them breaks it (DESIGN.md §3, LOG.md D1).
// OPFS open is worker-only; a worker can also be terminated to bound a runaway
// statement (WASM has no statement timeout).
//
// Compiled output lives at <base>/app/db/worker.js; the static engine files are
// served from <base>/relate/. Both are plain ES modules, no bundler involved.

/// <reference lib="webworker" />

import type { SeedStatement } from './seed.js';
import type { Envelope } from '../schema.js';

interface DbHandle {
  execute(statement: string, paramsJson: string | null): string;
  reset(): void;
  free(): void;
  [Symbol.dispose](): void;
}
interface RelateGlue {
  default(init?: { module_or_path: unknown } | unknown): Promise<unknown>;
  RelateDb: (new (readOnly?: boolean | null) => DbHandle) & {
    open(uri: string, readOnly?: boolean | null): Promise<DbHandle>;
  };
}

// Where the static engine files are, relative to THIS worker module.
const RELATE_DIR = new URL('../../relate/', import.meta.url);
const glueUrl = new URL('relate.js', RELATE_DIR).href;
const wasmUrl = new URL('relate_bg.wasm', RELATE_DIR).href;
const trapUrl = new URL('trap.js', RELATE_DIR).href;

let glue: RelateGlue;
let db: DbHandle;
let isWasmTrap: (err: unknown) => boolean = () => false;

async function load(): Promise<boolean> {
  try {
    const [g, trap] = await Promise.all([
      import(/* @vite-ignore */ glueUrl) as Promise<RelateGlue>,
      import(/* @vite-ignore */ trapUrl) as Promise<{ isWasmTrap(e: unknown): boolean }>,
    ]);
    glue = g;
    isWasmTrap = trap.isWasmTrap;
    await glue.default({ module_or_path: wasmUrl });
    db = new glue.RelateDb(); // :memory:, writable
    return true;
  } catch (e) {
    self.postMessage({ type: 'fatal', message: String((e as Error)?.message ?? e) });
    return false;
  }
}

function execute(statement: string, params?: Record<string, unknown>): string {
  const paramsJson = params && Object.keys(params).length > 0 ? JSON.stringify(params) : null;
  return db.execute(statement, paramsJson);
}

interface InitMsg {
  type: 'init';
  store?: string;
  seed?: SeedStatement[];
}
interface RunMsg {
  type: 'run';
  id: number;
  statement: string;
  params?: Record<string, unknown>;
}
interface ResetMsg {
  type: 'reset';
  id: number;
  seed?: SeedStatement[];
}
type InMsg = InitMsg | RunMsg | ResetMsg;

const ready = load();

self.onmessage = async (event: MessageEvent<InMsg>) => {
  const msg = event.data;
  const ok = await ready;
  if (!ok) return;

  if (msg.type === 'init') {
    try {
      if (msg.store && msg.store.startsWith('opfs://')) {
        db.free();
        db = await glue.RelateDb.open(msg.store);
      } else {
        db.reset();
      }
      let seeded = 0;
      if (msg.seed) {
        for (const s of msg.seed) {
          const env = JSON.parse(execute(s.statement, s.params)) as Envelope;
          if (env.error) throw new Error(`seed ${s.label}: ${env.error}`);
          seeded++;
        }
      }
      self.postMessage({ type: 'ready', seeded });
    } catch (e) {
      self.postMessage({ type: 'fatal', message: String((e as Error)?.message ?? e) });
    }
    return;
  }

  if (msg.type === 'reset') {
    try {
      db.reset();
      let seeded = 0;
      if (msg.seed) {
        for (const s of msg.seed) {
          const env = JSON.parse(execute(s.statement, s.params)) as Envelope;
          if (env.error) throw new Error(`seed ${s.label}: ${env.error}`);
          seeded++;
        }
      }
      self.postMessage({ type: 'resetDone', id: msg.id, seeded });
    } catch (e) {
      self.postMessage({ type: 'failed', id: msg.id, message: String((e as Error)?.message ?? e), trap: isWasmTrap(e) });
    }
    return;
  }

  const { id, statement, params } = msg;
  try {
    const envelope = JSON.parse(execute(statement, params)) as Envelope;
    self.postMessage({ type: 'result', id, envelope });
  } catch (err) {
    self.postMessage({
      type: 'failed',
      id,
      message: String((err as Error)?.message ?? err),
      trap: isWasmTrap(err),
    });
  }
};
