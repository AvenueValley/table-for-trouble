// Centralized player-facing copy. Every string the UI shows lives here so the
// voice stays consistent (VISUAL_IDENTITY.md). Voice: an unflappable wedding
// planner who also writes a discreet society column. Wit in the observations,
// not the buttons. Laugh at social choreography, never at guests.
//
// Standing rule (user, Dec 8): metaphors for verbal conflict are fine as long
// as clearly metaphorical; the contest rule bars violent CONTENT, not
// figurative speech. We never depict fire/violence. "Let It Burn" is the
// sanctioned comedy-mode name — a metaphor, never shown.

export const TITLE = 'Table for Trouble';
export const SUBTITLE = 'A seating-chart game about exes, feuds, and favours.';

export const HELP = {
  label: 'How to play',
  title: 'You’re on seating duty.',
  intro: 'It’s a wedding seating puzzle. Keep the drama down—or switch to',
  introEnd: 'and see how much you can stir up.',
  steps: [
    ['Seat the guests.', 'Pick a guest, then any seat. Or drag their place card.'],
    ['Read the ribbons.', 'Friends, exes, old feuds. Not everyone wants to sit together.'],
    ['Begin the reception.', 'See what happens—and how far the gossip travels.'],
  ],
  close: 'Take your seats',
} as const;

/** The technical line, shown only in the query drawer, not the player subtitle. */
export const ENGINE_LINE =
  'The seating chart and its social history are one graph. Powered by Relate.';

// --- Relationship ribbons --------------------------------------------------
export interface RelationshipLabel {
  short: string;
  describe: (a: string, b: string) => string;
}

export const RELATIONSHIPS: Record<string, RelationshipLabel> = {
  FEUDS_WITH: { short: 'Old feud', describe: (a, b) => `${a} and ${b} have an old disagreement and would prefer a little space.` },
  EX_OF: { short: 'Former couple', describe: (a, b) => `${a} and ${b} used to be together. They now make separate plans.` },
  FRIENDS_WITH: { short: 'Friends', describe: (a, b) => `${a} and ${b} are glad to see a familiar face.` },
  FAMILY_OF: { short: 'Family', describe: () => 'Shared history, whether they asked for it or not.' },
  PARTNER_OF: { short: 'Partners', describe: () => 'They arrived together and would prefer adjacent chairs.' },
  OWES: { short: 'Owes a favour', describe: (a, b) => `${a} owes ${b}. This may not be the evening to bring it up.` },
  CRUSH_ON: { short: 'Quiet crush', describe: (a, b) => `${a} has a soft spot for ${b}. Whether ${b} knows is another matter.` },
};

/** Order for the ribbon key legend. */
export const RIBBON_ORDER = ['FEUDS_WITH', 'EX_OF', 'FRIENDS_WITH', 'FAMILY_OF', 'PARTNER_OF', 'OWES', 'CRUSH_ON'] as const;

export function relationshipLabel(kind: string): string {
  return RELATIONSHIPS[kind]?.short ?? kind.toLowerCase().replace(/_/g, ' ');
}

// --- Traits ----------------------------------------------------------------
export interface TraitLabel {
  name: string;
  /** Mechanic description — only display once traits are wired into the waves. */
  mechanic: string;
}

export const TRAITS: Record<string, TraitLabel> = {
  peacemaker: { name: 'Peacemaker', mechanic: 'Can soften an opening incident from a neighbouring chair.' },
  gossip: { name: 'Correspondent', mechanic: 'Can carry news of an incident two tables over.' },
  hothead: { name: 'Hothead', mechanic: 'Adds drama when involved in an opening incident or when taking a side.' },
};

export const TRAIT_ORDER = ['peacemaker', 'gossip', 'hothead'] as const;

export function traitName(trait: string): string {
  return TRAITS[trait]?.name ?? trait;
}

// --- Reception waves -------------------------------------------------------
export const WAVE_LABELS: Record<number, string> = {
  0: 'The First Icy Toast',
  1: 'An Interested Party',
  2: 'The Next Table Notices',
  3: 'Two Tables Over',
};

export const INCIDENT_COPY = {
  feud: (a: string, b: string) => `${a} and ${b} agreed on one thing: the chair between them was missing.`,
  exes: (a: string, b: string) => `${a} and ${b} had moved on. To adjacent seats, as it happens.`,
  owes: (a: string, b: string) => `The favour between ${a} and ${b} has been promoted from “someday” to “between courses.”`,
  adjacent: (a: string, b: string) => `${a} and ${b} have history and, as of tonight, adjacent chairs.`,
  takingSides: (guest: string) => `${guest} has decided this is their business now.`,
  spillover: (guest: string) => `The argument next door picked up ${guest}.`,
  grapevine: (guest: string) => `${guest} was two tables away and minding their own business. That has been corrected.`,
  heated: 'A Hothead has turned this up a notch.',
  dampened: 'A Peacemaker in the next chair took the edge off it.',
} as const;

// --- Panel / heading labels ------------------------------------------------
export const LABELS = {
  roomHeading: 'The seating chart',
  notesHeading: "Planner's notes",
  ribbonKey: 'Read the ribbons',
  traitLegend: 'Guest personalities',
  chooseWedding: 'Choose a wedding',
  behindChart: 'Behind the chart · Cypher & timings',
  dramaMeter: 'Drama',
  goal: 'Goal',
  stars: 'Stars',
  ribbonsAll: 'All ribbons',
  ribbonsSelected: 'Selected only',
  scoreTotal: 'Total',
  soundOn: 'Sound effects on',
  soundOff: 'Sound effects off',
  behindChartIntro: 'The Cypher queries Relate runs for this seating chart.',
  paperTrail: 'The paper trail',
  receptionBrief: 'Reception brief',
} as const;

// --- Controls (wit in observations, not buttons) --------------------------
export const CONTROLS = {
  start: 'Begin the reception',
  play: 'Play',
  pause: 'Pause',
  next: 'Next incident ›',
  skip: 'Read the morning after ››',
  why: 'Trace this incident',
  back: '← Adjust the place cards',
} as const;

// --- Score & results -------------------------------------------------------
export const SCORE_LABEL = 'Seating score';
export const DRAMA_LABEL = 'Reception drama';

export const RESULTS = {
  masthead: 'THE PLACE CARD POST',
  edition: 'THE MORNING AFTER · FINAL EDITION',
  deck: 'All the seating that’s fit to print.',
  incidents: 'Incidents reported',
  drama: DRAMA_LABEL,
  seatingScore: SCORE_LABEL,
  help: 'Seating score is signed and evaluates the arrangement. Reception drama starts at zero and counts what happened after the reception began.',
} as const;

// --- Goal modes ------------------------------------------------------------
export const MODES = {
  calm: { name: 'Happily Ever After', goal: (n: number) => `Goal: ${n} drama or less.`, blurb: 'Keep reception drama low. A little space can do wonders.' },
  burn: { name: 'Let It Burn', goal: (n: number) => `Goal: at least ${n} drama.`, blurb: 'Seat for more drama. Give tomorrow’s column something to print.' },
} as const;

// --- Hint ("Who should swap?") -----------------------------------------------
// The hint ranks by SEATING SCORE only. It never promises less reception
// drama: the cascade is not evaluated. The copy must not imply otherwise.
export const HINT = {
  ask: 'Who should swap?',
  asking: 'Consulting the seating chart…',
  /** "Ada and Cleo should swap seats." */
  propose: (x: string, y: string) => `${x} and ${y} should trade seats.`,
  /** Join clauses as one sentence: "a", "a and b", "a, b and c". */
  list: (clauses: string[]) => (clauses.length <= 1 ? clauses.join('')
    : clauses.length === 2 ? `${clauses[0]} and ${clauses[1]}`
    : `${clauses.slice(0, -1).join(', ')} and ${clauses[clauses.length - 1]}`),
  /** One clause per thing the swap does for the current goal:
   *  "It reunites partners Cleo and Fred and keeps feuding Ada and Cleo apart." */
  gains: (clauses: string[]) => (clauses.length ? `It ${HINT.list(clauses)}.` : ''),
  /** A trade the player should know about: "It does sit Bea with her ex." */
  tradeoff: (clauses: string[]) => (clauses.length ? `It does ${HINT.list(clauses)}.` : ''),
  /** What the swap does for the goal, in "Let It Burn": what it BREAKS.
   *  "It seats exes Bea and Dan together and splits partners Cleo and Fred." */
  breaks: (clauses: string[]) => (clauses.length ? `It ${HINT.list(clauses)}.` : ''),
  /** How many more things the swap changes than the card spells out. */
  more: (n: number) => (n > 0 ? ` (and ${n} more)` : ''),
  /** How to apply it: the hint never moves anyone itself. */
  apply: (x: string, y: string) => `Drag ${x} onto ${y}’s seat, or tap each one.`,
  /** Where to see the engine's own account: the drawer below the board. */
  proof: 'The Cypher is under “Behind the chart”.',
  /** Honest dead end: no single swap improves the score. Not an error. */
  stuckCalm: 'No single swap helps. Every trade would break as much as it mends. Try moving two guests.',
  stuckBurn: 'No single swap makes it worse. The room is already as awkward as one trade can make it. Try moving two guests.',
  dismiss: 'Never mind',
  // The wording of each thing a swap can change. Each takes the guest NAMES.
  clauses: {
    'friends-together': (a: string, b: string) => `seats friends ${a} and ${b} together`,
    'family-together': (a: string, b: string) => `seats family ${a} and ${b} together`,
    'partners-together': (a: string, b: string) => `reunites partners ${a} and ${b}`,
    'has-company': (a: string) => `gives ${a} some company`,
    'feud-apart': (a: string, b: string) => `keeps feuding ${a} and ${b} apart`,
    'ex-apart': (a: string, b: string) => `keeps exes ${a} and ${b} apart`,
    'good-company': (a: string, b: string) => `puts friends ${a} and ${b} side by side`,
  },
  /** The same changes, phrased as the cost when they are LOST. */
  losses: {
    'friends-together': (a: string, b: string) => `parts friends ${a} and ${b}`,
    'family-together': (a: string, b: string) => `parts family ${a} and ${b}`,
    'partners-together': (a: string, b: string) => `splits partners ${a} and ${b}`,
    'has-company': (a: string) => `leaves ${a} without company`,
    'feud-apart': (a: string, b: string) => `seats feuding ${a} and ${b} together`,
    'ex-apart': (a: string, b: string) => `seats exes ${a} and ${b} together`,
    'good-company': (a: string, b: string) => `puts a chair between friends ${a} and ${b}`,
  },
  /** Results screen. Shown only when a hint was used. */
  used: 'Hint used',
  /** The query drawer's entry. */
  drawerTitle: 'The last hint',
  drawerIntro: 'The hint ranks every possible swap of two guests by the seating score, using the same rules as the chart. This is the engine confirming, in Cypher, the relationships the proposed swap touches.',
} as const;

// --- Status / empty / error states ----------------------------------------
export const STATUS = {
  seating: (name: string) => `Seating ${name}. Choose a seat.`,
  loading: 'Unfolding the seating chart…',
  layingPlaces: 'Laying the place cards…',
  consulting: 'Consulting the guest list…',
  gathering: 'Gathering the reception notes…',
  everyoneSeated: 'Everyone has a seat.',
  noNotes: 'No seating notes yet. Notes appear when a seating rule applies.',
  noRibbons: 'No ribbons to show between seated guests yet.',
  idleReception: 'Once the guests are seated, begin the reception to see what your seating sets in motion.',
  receptionUnderway: 'The reception is underway…',
  afterReplay: 'Scroll up to see who sat where, or adjust the place cards.',
  noIncidents: 'Not a single incident. The seating held.',
  engineError: 'The graph engine could not open the venue. Reload the page to try again.',
  genericError: 'The seating chart hit a snag. Try this wedding again.',
} as const;

/** In-voice one-line caption for a rule match, from stored evidence. */
export function ruleCaption(kind: string, a: string, b: string, table: string): string {
  const rel = relationshipLabel(kind);
  switch (kind) {
    case 'FEUDS_WITH':
    case 'EX_OF':
      return `${rel} — ${a} and ${b} are side by side at ${table}.`;
    case 'FRIENDS_WITH':
    case 'PARTNER_OF':
      return `${rel} — ${a} and ${b} are seated together at ${table}.`;
    case 'OWES':
      return `${rel} — ${a} owes ${b} at ${table}.`;
    default:
      return `${a} and ${b}: ${rel.toLowerCase()} at ${table}.`;
  }
}
