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
export const SUBTITLE = 'You seat them. They take it personally.';
export const HOW_TO_PLAY =
  'Pick a guest, then a seat — or drag their place card. Follow the ribbons to see who has history.';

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
  2: 'By Dessert, Everyone Knows',
  3: 'The Grapevine Works Overtime',
};

export const INCIDENT_COPY = {
  feud: (a: string, b: string) => `${a} and ${b} agreed on one thing: the chair between them was missing.`,
  exes: (a: string, b: string) => `${a} and ${b} shared a table, a bread basket, and absolutely no eye contact.`,
  owes: (a: string, b: string) => `The favor between ${a} and ${b} has been promoted from “someday” to “between courses.”`,
  adjacent: (a: string, b: string, table: string) => `At ${table}, ${a} and ${b} have been seated side by side. A remarkably formal hello follows.`,
  takingSides: (guest: string, table: string) => `At ${table}, ${guest} took a side and turned the argument into a group project.`,
  spillover: (guest: string) => `The argument next door picked up ${guest}.`,
  grapevine: (guest: string) => `Two tables over, ${guest} knew everything third-hand, and in great detail.`,
  heated: 'Add a hothead and watch it fizz.',
  dampened: 'A peacemaker in the next chair kept it from becoming an occasion.',
} as const;

// --- Panel / heading labels ------------------------------------------------
export const LABELS = {
  lobbyHeading: 'Awaiting seats',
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
