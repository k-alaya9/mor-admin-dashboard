/** Shapes of the admin endpoints used by the matches and rooms pages (mirrors the backend DTOs). */

export type MatchStatus = "WAITING_FOR_PLAYERS" | "IN_PROGRESS" | "FINISHED" | "CANCELLED";
export type MatchContextType = "UNRANKED_BOTS" | "PRIVATE_ROOM" | "TOURNAMENT" | "QUICK_MATCH";
export type MatchEndReason = "COMPLETED" | "CANCELLED" | "FORFEIT";
/** `SYRIAN`: four seats, 0 + 2 against 1 + 3. `RUSSIAN`: two seats, one against one. The mode says the teams. */
export type MatchMode = "SYRIAN" | "RUSSIAN";
export const MATCH_MODES: readonly MatchMode[] = ["SYRIAN", "RUSSIAN"];
export const MATCH_MODE_SEATS: Readonly<Record<MatchMode, number>> = { SYRIAN: 4, RUSSIAN: 2 };

/** A bot character (`MatchPersona` on the backend). Attached only to a true bot seat. */
export type MatchPersona = {
  id: string;
  nameAr: string;
  nameEn: string;
  avatarUrl: string | null;
};

export type AdminMatchSeat = {
  seat: number;
  userId: string | null;
  username: string | null;
  displayName: string | null;
  /** The authoritative bot flag. */
  isBot: boolean;
  /** Set only for a bot seat. Missing in responses from before personas existed, so treat `undefined` as `null`. */
  persona?: MatchPersona | null;
  finalScore: number | null;
  placement: number | null;
  abandoned: boolean;
  /** `seat % 2`: in SYRIAN 0 for seats 0 and 2, 1 for seats 1 and 3; in RUSSIAN the seat. */
  team: number;
};

export type BotPersonaGender = "MALE" | "FEMALE";

/** One row of `GET /admin/bot-personas` (`BotPersonaDto` on the backend). */
export type BotPersona = {
  id: string;
  nameAr: string;
  nameEn: string;
  avatarUrl: string | null;
  gender: BotPersonaGender;
  enabled: boolean;
  /** Selection weight, 0 to 1000. A weight of 0 is never picked. */
  weight: number;
  /** Match seats that used this persona, history included. */
  usageCount: number;
  createdAt: string;
  updatedAt: string;
};

export type BotPersonasResponse = { items: BotPersona[] };

export type AdminMatch = {
  id: string;
  mode: MatchMode;
  contextType: MatchContextType;
  contextRefId: string | null;
  status: MatchStatus;
  endReason: MatchEndReason | null;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
  /** Connected spectators, non-zero only while the match is watched live. */
  spectatorCount?: number;
  seats: AdminMatchSeat[];
};

export type AdminMatchLiveSeat = {
  seat: number;
  connected: boolean;
  controlledByBot: boolean;
  forfeited: boolean;
};

export type AdminMatchDetail = AdminMatch & {
  live: boolean;
  liveSeats: AdminMatchLiveSeat[] | null;
  game: Record<string, unknown> | null;
};

export type AdminMatchReplay = {
  matchId: string;
  mode: MatchMode;
  status: MatchStatus;
  endReason: MatchEndReason | null;
  live: boolean;
  actions: unknown[];
  /** Each round dealt so far: `index`, `dealer`, `startingHands` and, once over, `end` and `scores`. */
  rounds: unknown[];
  result: unknown;
  config: unknown;
  /** Who dealt the first round. Only once the match has ended. */
  firstDealer: number | null;
  /** The shuffled deck of every round. Only once the match has ended. */
  decks: unknown;
};

export type RoomStatus = "LOBBY" | "PLAYING";
/** `PRIVATE`: opened by a host, with a code. `PUBLIC`: quick match, no code and no host. */
export type RoomVisibility = "PRIVATE" | "PUBLIC";
/** A public room's phase; `null` on a private room. */
export type RoomPhase = "WAITING" | "READY_CHECK" | "PLAYING";

export type AdminRoomMember = {
  userId: string;
  username: string | null;
  displayName: string | null;
  seat: number;
  isHost: boolean;
  /** Pressed ready in a public room's ready check. */
  ready: boolean;
  joinedAt: string;
};

export type AdminRoom = {
  id: string;
  /** Null in a public room. */
  code: string | null;
  mode: MatchMode;
  visibility: RoomVisibility;
  status: RoomStatus;
  phase: RoomPhase | null;
  /** Public, `WAITING`: when the empty seats get bots (epoch ms, server time). */
  fillDeadline: number | null;
  /** Public, `READY_CHECK`: when the match starts whatever the ready marks say (epoch ms, server time). */
  readyDeadline: number | null;
  matchId: string | null;
  /** Null in a public room. */
  hostId: string | null;
  members: AdminRoomMember[];
  matchesStarted: number;
  createdAt: string;
  lastActivityAt: string;
};

export type Paged<T> = { items: T[]; nextCursor: string | null };
