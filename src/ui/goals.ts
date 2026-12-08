// Goals and stars: what "winning" means for a level. A goal is a drama number
// judged against the reception's total — session rules, not game state, so
// they live here rather than in the graph.
//
// The targets are deliberately honest about what they assume:
//  - tutorial: the planted bad seating produces 16 drama; a clean arrangement
//    of the same guests produces 0 (verified in tests/run.ts), so a small
//    non-zero target leaves room for one small incident.
//  - mid / showpiece: one incident of the worst kind (a Tempest at a feud,
//    taken up by a hothead, then carried across the room) is 5-6 drama, so the
//    calm targets allow "a little trouble" and the third star demands a clean
//    or near-clean room. They are starting values, to be tuned by playtesting.
import type { Wedding } from '../schema.js';

export type GoalMode = 'calm' | 'burn';

export function goalFor(level: Wedding, mode: GoalMode): number {
  const calm = level.guests.length <= 8 ? 4 : level.guests.length <= 16 ? 6 : 10;
  const burn = level.guests.length <= 8 ? 14 : level.guests.length <= 16 ? 12 : 16;
  return mode === 'calm' ? calm : burn;
}

/** 0..3 stars for a finished reception. */
export function starsFor(level: Wedding, mode: GoalMode, drama: number): number {
  const goal = goalFor(level, mode);
  if (mode === 'calm') {
    if (drama === 0) return 3;
    if (drama <= goal) return 2;
    return drama <= goal * 2 ? 1 : 0;
  }
  if (drama >= goal * 1.5) return 3;
  if (drama >= goal) return 2;
  return drama >= goal * 0.5 ? 1 : 0;
}
