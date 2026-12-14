/**
 * The Mor game as the admin match endpoints return it (`GET /admin/matches/:id` → `game`, and the replay). These
 * mirror the backend engine's types (`libs/mor-engine/src/types`); points are spoken points (see `points.ts`).
 */

export type Suit = "S" | "H" | "D" | "C";
export type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";

export const SUITS: readonly Suit[] = ["S", "H", "D", "C"];
/** Ranks in their natural order, ace low. */
export const RANKS: readonly Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
export const SUIT_SYMBOL: Record<Suit, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };

/** `"7H.1"`, `"10D.2"`, `"JK.1"`: the face, then the copy (the game has two decks). */
export type CardId = string;

export type CardFace = { rank: Rank | null; suit: Suit | null; joker: boolean };

export function parseCard(id: CardId): CardFace {
  const face = id.split(".")[0] ?? id;
  if (face === "JK") return { rank: null, suit: null, joker: true };
  const suit = face.slice(-1) as Suit;
  const rank = face.slice(0, -1) as Rank;
  return { rank, suit, joker: false };
}

/** Jokers last; then by suit (♠ ♥ ♦ ♣) and rank, ace low. Like the server's `sortCards`. */
export function sortCards(cards: readonly CardId[]): CardId[] {
  const key = (id: CardId) => {
    const face = parseCard(id);
    if (face.joker) return 1000;
    return SUITS.indexOf(face.suit as Suit) * 100 + RANKS.indexOf(face.rank as Rank);
  };
  return [...cards].sort((a, b) => key(a) - key(b) || a.localeCompare(b));
}

export type MorMode = "SYRIAN" | "RUSSIAN";

export type MorRules = {
  handSize: number;
  morCount: number;
  morSize: number;
  decks: number;
  jokers: number;
  winAt: number;
  winMargin: number;
  closingCleanProjects: number;
  projectsNeedClosingCondition: boolean;
  minMeld: number;
  minProject: number;
  setRanks: Rank[];
  maxWildsUnburned: number;
  projectValues: {
    aceToAceClean: number;
    cleanSet: number;
    cleanRun: number;
    setOneWild: number;
    runOneWild: number;
  };
  closeBonus: number;
  noMorPenalty: number;
  cardValues: { low: number; high: number; wild: number; ace: number };
  firstTurnDraws: number;
};

export type MeldCard = { card: CardId; at: number | null; wild: boolean };

export type Meld = {
  id: string;
  team: 0 | 1;
  kind: "RUN" | "SET";
  suit: Suit | null;
  rank: Rank | null;
  cards: MeldCard[];
};

export type RoundEnd = { reason: "CLOSED" | "STOCK_EMPTY"; closer: number | null };

export type TeamRoundScore = {
  projects: number;
  closeBonus: number;
  tableCards: number;
  handCards: number;
  noMor: number;
  total: number;
};

export type GamePhase = "FIRST_DRAW" | "DRAW" | "PLAY" | "ROUND_OVER" | "GAME_OVER";

/** `game.round`: the round being played (or the last one, between rounds and at the end). No deck. */
export type RoundState = {
  number: number;
  dealer: number;
  firstPlayer: number;
  hands: CardId[][];
  /** The mors not taken yet. */
  mors: CardId[][];
  /** Index 0 is the top. */
  stock: CardId[];
  /** The last card is the top. */
  discard: CardId[];
  /** Per team. */
  morTaken: boolean[];
  melds: Meld[];
  firstDrawsLeft: number;
  mustMeld: boolean;
  end: RoundEnd | null;
};

export type CompletedRound = {
  number: number;
  dealer: number;
  firstPlayer: number;
  end: RoundEnd;
  /** Per team. */
  scores: number[];
  breakdown: TeamRoundScore[];
};

export type GameView = {
  config?: { mode: MorMode; seats: number; rules: MorRules };
  phase?: GamePhase;
  currentSeat?: number | null;
  /** Per team. */
  totals?: number[];
  winner?: 0 | 1 | null;
  completedRounds?: CompletedRound[];
  round?: RoundState;
};

/** One entry of `replay.rounds`. */
export type ReplayRound = {
  index: number;
  dealer: number;
  startingHands: CardId[][];
  end?: RoundEnd;
  scores?: number[];
};

export type ReplayAction =
  | { type: "KEEP_FIRST_DRAW" }
  | { type: "REJECT_FIRST_DRAW" }
  | { type: "DRAW_STOCK" }
  | { type: "TAKE_PILE" }
  | { type: "MELD"; cards: CardId[]; kind?: "RUN" | "SET" }
  | { type: "ADD_TO_MELD"; meldId: string; cards: CardId[] }
  | { type: "DISCARD"; card: CardId };

/** One entry of `replay.actions`. */
export type ReplayLogEntry = {
  seq: number;
  seat: number;
  action: ReplayAction;
  source: "PLAYER" | "BOT" | "TIMEOUT" | "DISCONNECTED" | "SERVER";
  /** ms since the epoch */
  at: number;
};

/** A seat's team: seats 0 and 2 against 1 and 3, or seat 0 against seat 1. */
export const teamOf = (seat: number) => seat % 2;

export type MeldStatus = {
  wilds: number;
  /** More wilds than the rules allow: no project. */
  burned: boolean;
  project: boolean;
  cleanProject: boolean;
  projectValue: number;
};

/** The engine's `meldStatus`, so the page can say which melds are projects and what they are worth. */
export function meldStatus(meld: Meld, rules: MorRules | undefined): MeldStatus | null {
  if (!rules) return null;
  const wilds = meld.cards.filter((c) => c.wild).length;
  const burned = wilds > rules.maxWildsUnburned;
  const project = !burned && meld.cards.length >= rules.minProject;
  const values = rules.projectValues;
  let projectValue = 0;
  if (project) {
    if (meld.kind === "SET") projectValue = wilds === 0 ? values.cleanSet : values.setOneWild;
    else if (wilds > 0) projectValue = values.runOneWild;
    else {
      const first = meld.cards[0]?.at;
      const last = meld.cards[meld.cards.length - 1]?.at;
      projectValue = first === 1 && last === 14 ? values.aceToAceClean : values.cleanRun;
    }
  }
  return { wilds, burned, project, cleanProject: project && wilds === 0, projectValue };
}
