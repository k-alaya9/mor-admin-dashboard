/** Shapes of the admin endpoints used by the matches and rooms pages (mirrors the backend DTOs). */

export type MatchStatus = "WAITING_FOR_PLAYERS" | "IN_PROGRESS" | "FINISHED" | "CANCELLED";
export type MatchContextType = "UNRANKED_BOTS" | "PRIVATE_ROOM" | "TOURNAMENT" | "QUICK_MATCH";
export type MatchEndReason = "COMPLETED" | "CANCELLED" | "FORFEIT";
export type MatchMode = "TRIX" | "COMPLEX";
export type TeamMode = "SOLO" | "PARTNERSHIP";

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
  team: number | null;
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
  teamMode: TeamMode;
  contextType: MatchContextType;
  contextRefId: string | null;
  status: MatchStatus;
  endReason: MatchEndReason | null;
  createdAt: string;
  startedAt: string | null;
  endedAt: string | null;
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
  deals: unknown[];
  result: unknown;
  config: unknown;
  deckPlan: unknown;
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
  teamMode: TeamMode;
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
