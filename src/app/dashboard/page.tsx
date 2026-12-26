"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Col, Empty, List, Row, Skeleton, Space, Tag, theme, Typography } from "antd";
import { displayFont, tints } from "@theme";
import {
  AppstoreOutlined,
  FireOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";
import { useFormat, useT } from "@i18n";
import type { AdminMatch, AdminRoom, MatchMode, Paged } from "@/types/admin";
import { ModeTags, SeatLine } from "@components/admin-ui";

const { Title, Text } = Typography;

type TournamentRow = {
  id: string;
  nameAr: string;
  nameEn: string;
  mode: MatchMode;
  status: string;
  startsAt: string;
  registeredCount: number;
  minPlayers: number;
};

type Count = { value: number; capped: boolean };

type RoomCounts = {
  open: number;
  playing: number;
  /** Humans seated in a public room that is still waiting for its seats. */
  searching: number;
  /** Humans seated in any public room. */
  inPublic: number;
  capped: boolean;
};

const TOURNAMENT_STATUS_COLOR: Record<string, string> = {
  SCHEDULED: "blue",
  REGISTRATION_OPEN: "green",
  REGISTRATION_CLOSED: "orange",
  IN_PROGRESS: "processing",
  FINISHED: "default",
  CANCELLED: "red",
};

/**
 * The backend has no totals endpoint yet, so counts walk the cursor pages (100 per page) up to a cap.
 * `stop` ends the walk early on a newest-first list (e.g. the first match created before today).
 */
async function countPaged<T>(
  endpoint: string,
  params: Record<string, string | number>,
  { maxPages = 10, stop }: { maxPages?: number; stop?: (item: T) => boolean } = {},
): Promise<Count & { first: T[] }> {
  let cursor: string | null = null;
  let value = 0;
  let first: T[] = [];
  for (let page = 0; page < maxPages; page++) {
    const res: { data: Paged<T> } = await api.get<Paged<T>>(endpoint, {
      params: { ...params, limit: 100, ...(cursor ? { cursor } : {}) },
    });
    const items = res.data.items ?? [];
    if (page === 0) first = items;
    if (stop) {
      const cut = items.findIndex(stop);
      if (cut >= 0) return { value: value + cut, capped: false, first };
    }
    value += items.length;
    cursor = res.data.nextCursor ?? null;
    if (!cursor) return { value, capped: false, first };
  }
  return { value, capped: true, first };
}

/** Every row of a cursor list, up to `maxPages` pages of 100. `capped` says there were more. */
async function fetchPages<T>(
  endpoint: string,
  params: Record<string, string | number>,
  maxPages: number,
): Promise<{ items: T[]; capped: boolean }> {
  const items: T[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < maxPages; page++) {
    const { data }: { data: Paged<T> } = await api.get<Paged<T>>(endpoint, {
      params: { ...params, limit: 100, ...(cursor ? { cursor } : {}) },
    });
    items.push(...(data.items ?? []));
    cursor = data.nextCursor ?? null;
    if (!cursor) return { items, capped: false };
  }
  return { items, capped: true };
}

function damascusToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Damascus" }).format(new Date());
}

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function StatCard({
  title,
  value,
  icon,
  tint,
  loading,
  hint,
  onClick,
}: {
  title: string;
  value: ReactNode;
  icon: ReactNode;
  tint: string;
  loading?: boolean;
  hint?: ReactNode;
  onClick?: () => void;
}) {
  const { token } = theme.useToken();
  return (
    <Card
      hoverable={!!onClick}
      onClick={onClick}
      styles={{ body: { padding: 20 } }}
      style={{ height: "100%", cursor: onClick ? "pointer" : undefined }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
          <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
            {title}
          </Text>
          {loading ? (
            <Skeleton.Input active size="small" style={{ width: 72, minWidth: 72 }} />
          ) : (
            <span style={{ fontFamily: displayFont, fontSize: 32, fontWeight: 800, lineHeight: 1.1, fontVariantNumeric: "tabular-nums", color: token.colorText }}>
              {value}
            </span>
          )}
          {hint && !loading && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {hint}
            </Text>
          )}
        </div>
        <span
          aria-hidden
          style={{
            width: 42,
            height: 42,
            flexShrink: 0,
            borderRadius: 12,
            display: "grid",
            placeItems: "center",
            fontSize: 19,
            color: tint,
            background: `${tint}1F`,
          }}
        >
          {icon}
        </span>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const t = useT();
  const { date, locale } = useFormat();
  const router = useRouter();
  const { token } = theme.useToken();

  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);
  const [players, setPlayers] = useState<Count | null>(null);
  const [live, setLive] = useState<Count | null>(null);
  const [liveMatches, setLiveMatches] = useState<AdminMatch[]>([]);
  const [today, setToday] = useState<Count | null>(null);
  const [rooms, setRooms] = useState<RoomCounts | null>(null);
  const [tournaments, setTournaments] = useState<TournamentRow[]>([]);
  const [tournamentsOk, setTournamentsOk] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const failed: string[] = [];
    const since = startOfToday();

    const tasks: Promise<void>[] = [
      countPaged("/api/v1/admin/users", { role: "PLAYER" })
        .then((c) => setPlayers(c))
        .catch(() => {
          failed.push(t("Players"));
        }),
      countPaged<AdminMatch>("/api/v1/admin/matches", { status: "IN_PROGRESS" }, { maxPages: 5 })
        .then((c) => {
          setLive(c);
          setLiveMatches(c.first.slice(0, 6));
        })
        .catch(() => {
          failed.push(t("Live matches"));
        }),
      countPaged<AdminMatch>("/api/v1/admin/matches", {}, { stop: (m) => new Date(m.createdAt).getTime() < since })
        .then((c) => setToday(c))
        .catch(() => {
          failed.push(t("Matches today"));
        }),
      fetchPages<AdminRoom>("/api/v1/admin/rooms", {}, 5)
        .then(({ items, capped }) => {
          const publicRooms = items.filter((r) => r.visibility === "PUBLIC");
          setRooms({
            open: items.length,
            playing: items.filter((r) => r.status === "PLAYING").length,
            searching: publicRooms
              .filter((r) => r.phase === "WAITING")
              .reduce((n, r) => n + r.members.length, 0),
            inPublic: publicRooms.reduce((n, r) => n + r.members.length, 0),
            capped,
          });
        })
        .catch(() => {
          failed.push(t("Open rooms"));
        }),
      api
        .get<Paged<TournamentRow>>("/api/v1/admin/tournaments", { params: { date: damascusToday(), limit: 50 } })
        .then((r) => {
          setTournamentsOk(true);
          setTournaments([...(r.data.items ?? [])].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()));
        })
        .catch(() => {
          setTournamentsOk(false);
          failed.push(t("Tournaments today"));
        }),
    ];

    await Promise.all(tasks);
    setErrors(failed);
    setLoading(false);
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const fmt = (c: Count | null) => (c ? `${c.value}${c.capped ? "+" : ""}` : "—");
  const roomFmt = (value: number, capped: boolean) => `${value}${capped ? "+" : ""}`;
  const time = (v: string) =>
    new Date(v).toLocaleTimeString(locale === "ar" ? "ar-SY-u-nu-latn" : "en-GB", { hour: "2-digit", minute: "2-digit" });
  const running = tournaments.filter((x) => x.status === "IN_PROGRESS").length;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            {t("Overview")}
          </Title>
          <Text type="secondary">{date(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
          {t("Refresh")}
        </Button>
      </div>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load: {what}", { what: errors.join(locale === "ar" ? "، " : ", ") })}
          style={{ marginBottom: 20 }}
        />
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16,
          marginBottom: 16,
        }}
      >
        <StatCard
          title={t("Players")}
          value={fmt(players)}
          icon={<TeamOutlined />}
          tint={tints.gold}
          loading={loading && !players}
          onClick={() => router.push("/users")}
        />
        <StatCard
          title={t("Live matches")}
          value={fmt(live)}
          icon={<FireOutlined />}
          tint={tints.orange}
          loading={loading && !live}
          hint={today ? t("{n} matches today", { n: fmt(today) }) : undefined}
          onClick={() => router.push("/matches?status=IN_PROGRESS")}
        />
        <StatCard
          title={t("Tournaments today")}
          value={tournamentsOk ? tournaments.length : "—"}
          icon={<TrophyOutlined />}
          tint={tints.blue}
          loading={loading && tournaments.length === 0}
          hint={running ? t("{n} running now", { n: running }) : undefined}
          onClick={() => router.push("/tournaments")}
        />
        <StatCard
          title={t("Open rooms")}
          value={rooms ? roomFmt(rooms.open, rooms.capped) : "—"}
          icon={<AppstoreOutlined />}
          tint={tints.green}
          loading={loading && !rooms}
          hint={rooms && rooms.playing ? t("{n} playing now", { n: rooms.playing }) : undefined}
          onClick={() => router.push("/rooms")}
        />
        <StatCard
          title={t("Searching for a match")}
          value={rooms ? roomFmt(rooms.searching, rooms.capped) : "—"}
          icon={<SearchOutlined />}
          tint={tints.red}
          loading={loading && !rooms}
          hint={rooms ? t("{n} in public rooms", { n: roomFmt(rooms.inPublic, rooms.capped) }) : undefined}
          onClick={() => router.push("/rooms?visibility=PUBLIC")}
        />
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card
            title={
              <Space>
                <TrophyOutlined style={{ color: tints.blue }} />
                {t("Today's tournaments")}
              </Space>
            }
            extra={<a onClick={() => router.push("/tournaments")}>{t("View all")}</a>}
            style={{ height: "100%" }}
            styles={{ body: { paddingTop: 4, paddingBottom: 4 } }}
          >
            {loading && tournaments.length === 0 ? (
              <Skeleton active paragraph={{ rows: 4 }} style={{ padding: "16px 0" }} />
            ) : tournaments.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("No tournaments today.")} />
            ) : (
              <List
                dataSource={tournaments}
                renderItem={(x) => (
                  <List.Item
                    style={{ cursor: "pointer" }}
                    onClick={() => router.push(`/tournaments/${x.id}`)}
                    extra={<Tag color={TOURNAMENT_STATUS_COLOR[x.status]}>{t(x.status)}</Tag>}
                  >
                    <Space size={14}>
                      <Text strong style={{ fontVariantNumeric: "tabular-nums", minWidth: 46, display: "inline-block" }}>
                        {time(x.startsAt)}
                      </Text>
                      <Space direction="vertical" size={0}>
                        <Text strong>{locale === "ar" ? x.nameAr : x.nameEn}</Text>
                        <Space size={6}>
                          <ModeTags mode={x.mode} />
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {t("{n} registered", { n: x.registeredCount })}
                          </Text>
                        </Space>
                      </Space>
                    </Space>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>

        <Col xs={24} xl={12}>
          <Card
            title={
              <Space>
                <ThunderboltOutlined style={{ color: tints.orange }} />
                {t("Live matches")}
              </Space>
            }
            extra={<a onClick={() => router.push("/matches?status=IN_PROGRESS")}>{t("View all")}</a>}
            style={{ height: "100%" }}
            styles={{ body: { paddingTop: 4, paddingBottom: 4 } }}
          >
            {loading && liveMatches.length === 0 ? (
              <Skeleton active paragraph={{ rows: 4 }} style={{ padding: "16px 0" }} />
            ) : liveMatches.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("No match is being played right now.")} />
            ) : (
              <List
                dataSource={liveMatches}
                renderItem={(m) => (
                  <List.Item style={{ cursor: "pointer" }} onClick={() => router.push(`/matches/${m.id}`)} extra={<Tag>{t(m.contextType)}</Tag>}>
                    <Space direction="vertical" size={2}>
                      <ModeTags mode={m.mode} />
                      <Space size={14} wrap>
                        {[...m.seats]
                          .filter((s) => !s.isBot)
                          .map((s) => (
                            <SeatLine key={s.seat} seat={s} showScore={false} />
                          ))}
                      </Space>
                    </Space>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
