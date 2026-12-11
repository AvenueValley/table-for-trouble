// Level definitions. A tutorial (8 guests, 2 tables) with hand-planted traps
// so the first two minutes of the video are legible and reproducible.
// Later levels come from gen.ts (seeded). See DESIGN.md §4.

import type { Wedding, SocialEdge, SeatingEdge } from './schema.js';
import { roundTableLayout } from './schema.js';
import { generateWedding } from './gen.js';

function guest(id: string, name: string, side: string, traits: Wedding['guests'][number]['traits'], bio: string) {
  return { id, name, side, traits, bio };
}

/** The tutorial: 8 guests, 2 round tables of 4, several deliberate conflicts. */
export function tutorial(): Wedding {
  const { tables, seats, spatial } = roundTableLayout(2, 4);

  const guests = [
    guest('g1', 'Ada', 'bride', ['hothead'], 'The bride, Ada, has a temper she insists is "passion".'),
    guest('g2', 'Bea', 'bride', ['peacemaker'], "The bride's sister, everyone's favorite aunt."),
    guest('g3', 'Cleo', 'groom', [], "The groom's old university rival."),
    guest('g4', 'Dan', 'groom', ['gossip'], 'Knows everyone and repeats everything.'),
    guest('g5', 'Eve', 'bride', [], "Ada's closest friend from school."),
    guest('g6', 'Fred', 'groom', [], "Cleo's current partner."),
    guest('g7', 'Gus', 'groom', [], 'Owes Ada money and would rather forget it.'),
    guest('g8', 'Hope', 'bride', [], 'Has a hopeless crush on Fred.'),
  ];

  // Planted traps. Undirected types are stored a->b once.
  const social: SocialEdge[] = [
    { a: 'g1', b: 'g3', type: 'FEUDS_WITH' }, // feud
    { a: 'g1', b: 'g5', type: 'FRIENDS_WITH' }, // good company
    { a: 'g7', b: 'g1', type: 'OWES' }, // directed: g7 (Gus) owes g1 (Ada)
    { a: 'g2', b: 'g1', type: 'FAMILY_OF' },
    { a: 'g3', b: 'g6', type: 'PARTNER_OF' },
    { a: 'g8', b: 'g6', type: 'CRUSH_ON' }, // jealousy with g3/g6
    { a: 'g4', b: 'g2', type: 'EX_OF' },
  ];

  // Intentionally bad initial seating: feuding pair adjacent, exes adjacent,
  // partners split, crush + partner at one table. Player must reshuffle.
  const seating: SeatingEdge[] = [
    { guest: 'g1', seat: 's1' }, { guest: 'g3', seat: 's2' }, // feud adjacent
    { guest: 'g4', seat: 's3' }, { guest: 'g2', seat: 's4' }, // exes adjacent (ring: s4-s1)
    { guest: 'g6', seat: 's5' }, { guest: 'g8', seat: 's6' }, // crush + Fred
    { guest: 'g5', seat: 's7' }, { guest: 'g7', seat: 's8' },
  ];

  return {
    id: 'tutorial',
    name: 'The Tutorial Reception',
    seed: 1,
    guests,
    seats,
    tables,
    social,
    seating,
    spatial,
  };
}

/**
 * The canonical level list, shared by the UI picker and the .rl store builder
 * so the two never drift. Ordered easiest → hardest. The two "easy" levels
 * (10 / 12 guests) were chosen by a difficulty search (spike/find-easy-levels.mjs
 * + spike/probe-easy-clean.mjs): few conflict edges, mostly satisfiable
 * positive constraints, and a verified reachable zero-drama arrangement.
 *
 * The starting seating of every generated level is dealt UNSETTLED: the
 * generator re-deals (deterministically, bounded) until at least one adjacent
 * negative pair exists, so no level starts already won (user playtest, Dec 12:
 * levels 3 and 4 gave three free stars from the starting position).
 */
export interface LevelDef {
  id: string;
  label: string;
  wedding: () => Wedding;
}

export const LEVEL_DEFS: LevelDef[] = [
  { id: 'tutorial', label: 'The Intimate Wedding · 8', wedding: () => tutorial() },
  { id: 'easy-1', label: 'The Garden Party · 10', wedding: () => generateWedding({ seed: 30, guestCount: 10, tableCount: 3, seatsPerTable: 4, edgeDensity: 1.0 }) },
  { id: 'easy-2', label: 'The Small Reception · 12', wedding: () => generateWedding({ seed: 36, guestCount: 12, tableCount: 3, seatsPerTable: 4, edgeDensity: 1.0 }) },
  { id: 'mid', label: 'The Complicated Cousins · 16', wedding: () => generateWedding({ seed: 42, guestCount: 16, tableCount: 4, seatsPerTable: 4 }) },
  { id: 'showpiece', label: 'The Society Wedding · 40', wedding: () => generateWedding({ seed: 7, guestCount: 40, tableCount: 8, seatsPerTable: 5, edgeDensity: 1.6 }) },
];

export const LEVEL_IDS = LEVEL_DEFS.map((l) => l.id);

/** Look up a level by id; falls back to the tutorial for an unknown id. */
export function levelById(id: string): Wedding {
  const def = LEVEL_DEFS.find((l) => l.id === id);
  return (def ?? LEVEL_DEFS[0]!).wedding();
}
