/** Shapes of the admin endpoints used by the matches and rooms pages (mirrors the backend DTOs). */

export type MatchStatus = "WAITING_FOR_PLAYERS" | "IN_PROGRESS" | "FINISHED" | "CANCELLED";
export type MatchContextType = "UNRANKED_BOTS" | "PRIVATE_ROOM" | "TOURNAMENT";
export type MatchEndReason = "COMPLETED" | "CANCELLED" | "FORFEIT";
export type MatchMode = "TRIX" | "COMPLEX";
export type TeamMode = "SOLO" | "PARTNERSHIP";

export type AdminMatchSeat = {
  seat: number;
  userId: string | null;
  username: string | null;
  displayName: string | null;
  isBot: boolean;
  finalScore: number | null;
  placement: number | null;
  abandoned: boolean;
  team: number | null;
};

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

export type AdminRoomMember = {
  userId: string;
  username: string | null;
  displayName: string | null;
  seat: number;
  isHost: boolean;
  joinedAt: string;
};

export type AdminRoom = {
  id: string;
  code: string;
  mode: MatchMode;
  teamMode: TeamMode;
  status: RoomStatus;
  matchId: string | null;
  hostId: string;
  members: AdminRoomMember[];
  matchesStarted: number;
  createdAt: string;
  lastActivityAt: string;
};

export type Paged<T> = { items: T[]; nextCursor: string | null };
