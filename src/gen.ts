// Seeded wedding generator. Produces a deterministic Wedding from an integer
// seed (DESIGN.md §4, §2.4). No Math.random, no uuid(): ids are generated.

import type { Wedding, Guest, SocialEdge, Trait } from './schema.js';
import { roundTableLayout, SOCIAL_TYPES, TRAITS } from './schema.js';

/** Small deterministic PRNG (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ['Ada', 'Bea', 'Cleo', 'Dan', 'Eve', 'Fred', 'Gus', 'Hope', 'Iris', 'Jules', 'Kit', 'Lena', 'Milo', 'Nora', 'Otto', 'Pia', 'Quinn', 'Rex', 'Suki', 'Theo', 'Uma', 'Vic', 'Wren', 'Xavi', 'Yara', 'Zed', 'Amara', 'Boris', 'Cora', 'Dmitri', 'Esme', 'Finn', 'Greta', 'Hugo', 'Ines', 'Jonas', 'Kira', 'Liam', 'Maya', 'Nico'];
const LAST = ['Ash', 'Birch', 'Cedar', 'Dahl', 'Elm', 'Fern', 'Grove', 'Hart', 'Ivy', 'Jade', 'Kerr', 'Lark', 'Moss', 'Noble', 'Oak', 'Pine', 'Quill', 'Reed', 'Sage', 'Thorne', 'Vale', 'Wilde', 'Yew', 'Zinn'];
const BIOS = [
  'Claims to have invented the group chat.',
  'Once brought a plus-one to a funeral.',
  'Has strong opinions about the canapés.',
  'Keeps a spreadsheet of grudges.',
  'A excellent dancer, a questionable listener.',
  'Met the couple in a very long airport queue.',
  'Writes poetry about roundabouts.',
  'Will definitely make a speech.',
];

export interface GenOptions {
  seed: number;
  guestCount: number;
  tableCount: number;
  seatsPerTable: number;
  /** Rough number of social edges to plant. */
  edgeDensity?: number;
}

/** Fisher–Yates shuffle driven by the level's seeded PRNG (deterministic). */
function shuffle<T>(xs: T[], r: () => number): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [xs[i], xs[j]] = [xs[j]!, xs[i]!];
  }
  return xs;
}

/** Generate a wedding. Seats always equal guestCount (every guest sits). */
export function generateWedding(opts: GenOptions): Wedding {
  const r = rng(opts.seed);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
  const chance = (p: number) => r() < p;

  const { tables, seats, spatial } = roundTableLayout(opts.tableCount, opts.seatsPerTable);
  const guestCount = Math.min(opts.guestCount, seats.length);

  const guests: Guest[] = [];
  const usedNames = new Set<string>();
  // First names are dealt from a shuffled pool so no two plates show the same
  // first name (the board shows first names; a repeat reads as the same guest).
  const firstPool = shuffle([...FIRST], r);
  for (let i = 0; i < guestCount; i++) {
    let name = `${firstPool[i % firstPool.length]} ${pick(LAST)}`;
    while (usedNames.has(name)) name = `${firstPool[i % firstPool.length]} ${pick(LAST)}`;
    usedNames.add(name);
    const traits: Trait[] = [];
    if (chance(0.25)) traits.push(pick(TRAITS));
    guests.push({
      id: `g${i + 1}`,
      name,
      side: chance(0.5) ? 'bride' : 'groom',
      traits,
      bio: pick(BIOS),
    });
  }

  // Plant social edges with a deliberate mix, avoiding duplicates between the
  // same pair. Undirected types are stored once (a<b by id order).
  const social: SocialEdge[] = [];
  const seenPairs = new Set<string>();
  const edgeCount = Math.floor(guestCount * (opts.edgeDensity ?? 1.4));
  let attempts = 0;
  while (social.length < edgeCount && attempts < edgeCount * 10) {
    attempts++;
    const a = 1 + Math.floor(r() * guestCount);
    const b = 1 + Math.floor(r() * guestCount);
    if (a === b) continue;
    const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
    if (seenPairs.has(key)) continue;
    seenPairs.add(key);
    const type = pick(SOCIAL_TYPES);
    const ga = `g${a}`;
    const gb = `g${b}`;
    // For undirected types, store the lower id first for stable output.
    const undirected = type !== 'OWES' && type !== 'CRUSH_ON';
    const from = undirected ? `g${Math.min(a, b)}` : ga;
    const to = undirected ? `g${Math.max(a, b)}` : gb;
    social.push({ a: from, b: to, type });
  }

  // Random initial seating: assign each guest to a distinct seat.
  const shuffledSeats = [...seats];
  for (let i = shuffledSeats.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [shuffledSeats[i], shuffledSeats[j]] = [shuffledSeats[j]!, shuffledSeats[i]!];
  }
  const seating = guests.map((g, i) => ({ guest: g.id, seat: shuffledSeats[i]!.id }));

  return {
    id: `seed-${opts.seed}`,
    name: `The Seed ${opts.seed} Reception`,
    seed: opts.seed,
    guests,
    seats,
    tables,
    social,
    seating,
    spatial,
  };
}
