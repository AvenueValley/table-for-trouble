// Authoritative graph schema and seed data shape for Table for Trouble.
// This is the single source of truth: the browser seed, the Node-side .rl store
// builder, the generator, and the rules all derive from these types.
// See DESIGN.md §5 and §3 (verified Cypher traps).

/** Relationship types stored as a single, direction-matched-as-undirected edge. */
export const UNDIRECTED_SOCIAL = [
  'EX_OF',
  'FEUDS_WITH',
  'FRIENDS_WITH',
  'FAMILY_OF',
  'PARTNER_OF',
] as const;
/** Relationship types with meaningful direction. */
export const DIRECTED_SOCIAL = ['OWES', 'CRUSH_ON'] as const;

export type UndirectedSocial = (typeof UNDIRECTED_SOCIAL)[number];
export type DirectedSocial = (typeof DIRECTED_SOCIAL)[number];
export type SocialType = UndirectedSocial | DirectedSocial;
export const SOCIAL_TYPES: readonly SocialType[] = [...UNDIRECTED_SOCIAL, ...DIRECTED_SOCIAL];

export type Trait = 'peacemaker' | 'gossip' | 'hothead';
export const TRAITS: readonly Trait[] = ['peacemaker', 'gossip', 'hothead'];

export interface Guest {
  id: string;
  name: string;
  side: string;
  traits: Trait[];
  bio: string;
}

export interface Seat {
  id: string;
  index: number;
}

export interface Table {
  id: string;
  name: string;
  x: number;
  y: number;
}

/** A social edge. Undirected types are stored a -> b once, matched with `-[]-`. */
export interface SocialEdge {
  a: string;
  b: string;
  type: SocialType;
}

export interface SeatingEdge {
  guest: string;
  seat: string;
}

/** Spatial edges, all derived from the table/seat layout at seed time. */
export interface Spatial {
  seatAt: { seat: string; table: string }[];
  nextTo: { a: string; b: string }[];
  near: { a: string; b: string }[];
}

/**
 * A complete, deterministic level. The seed builder turns this into an ordered
 * list of Cypher statements; the generator produces these from a seed.
 */
export interface Wedding {
  id: string;
  name: string;
  seed: number;
  guests: Guest[];
  seats: Seat[];
  tables: Table[];
  social: SocialEdge[];
  /** Initial seating. May be empty (guests start in the lobby). */
  seating: SeatingEdge[];
  spatial: Spatial;
}

/** Cypher identifiers used for labels / relationship types (validated by TS). */
export const LABELS = {
  Guest: 'Guest',
  Seat: 'Seat',
  Table: 'Table',
  Incident: 'Incident',
} as const;

export const SPATIAL_RELS = {
  NEXT_TO: 'NEXT_TO',
  AT: 'AT',
  NEAR: 'NEAR',
  SITS_IN: 'SITS_IN',
  INVOLVES: 'INVOLVES',
  TRIGGERED: 'TRIGGERED',
} as const;

/**
 * Build the canonical spatial layout for round tables: each table has `seatsPer`
 * seats, arranged in a ring (seat i NEXT_TO seat i+1, wrapping), and every
 * table is NEAR every other table (small weddings; keeps the cascade legible).
 * Ids are deterministic: table `t1`.., seats `s1`.. allocated in table order.
 */
export function roundTableLayout(
  tableCount: number,
  seatsPer: number,
  spacing = 220,
): { tables: Table[]; seats: Seat[]; spatial: Spatial } {
  const tables: Table[] = [];
  const seats: Seat[] = [];
  const spatial: Spatial = { seatAt: [], nextTo: [], near: [] };
  let seatNo = 0;
  for (let t = 0; t < tableCount; t++) {
    const tableId = `t${t + 1}`;
    tables.push({
      id: tableId,
      name: `Table ${t + 1}`,
      x: (t % 2) * spacing + 120,
      y: Math.floor(t / 2) * spacing + 120,
    });
    const firstSeatNo = seatNo;
    for (let s = 0; s < seatsPer; s++) {
      seatNo++;
      const seatId = `s${seatNo}`;
      seats.push({ id: seatId, index: s });
      spatial.seatAt.push({ seat: seatId, table: tableId });
    }
    // Ring of adjacent seats at this table.
    for (let s = 0; s < seatsPer; s++) {
      const a = `s${firstSeatNo + s + 1}`;
      const b = `s${firstSeatNo + ((s + 1) % seatsPer) + 1}`;
      spatial.nextTo.push({ a, b });
    }
  }
  for (let a = 0; a < tableCount; a++) {
    for (let b = a + 1; b < tableCount; b++) {
      spatial.near.push({ a: `t${a + 1}`, b: `t${b + 1}` });
    }
  }
  return { tables, seats, spatial };
}

/** Node / relationship shapes as returned in a WASM envelope's `rows`. */
export interface EnvelopeRow {
  [column: string]: unknown;
}
export interface Envelope {
  columns: string[];
  columnTypes?: string[];
  rows: EnvelopeRow[];
  stats?: Record<string, number>;
  error: string | null;
  notifications?: unknown[];
  plan?: unknown;
  elapsed_ms?: number;
  parse_ms?: number;
  plan_ms?: number;
  execute_ms?: number;
  [key: string]: unknown;
}
