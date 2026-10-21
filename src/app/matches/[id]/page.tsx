"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  App,
  Badge,
  Button,
  Card,
  Col,
  Collapse,
  Descriptions,
  Empty,
  Row,
  Skeleton,
  Space,
  Table,
  Tag,
  Typography,
  theme,
} from "antd";
import type { TableColumnsType } from "antd";
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  DownloadOutlined,
  HistoryOutlined,
  ReloadOutlined,
  StopOutlined,
  EyeInvisibleOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { useFormat, useT } from "@i18n";
import { useLocale } from "@contexts/locale";
import type { AdminMatchDetail, AdminMatchReplay, AdminMatchSeat } from "@/types/admin";
import {
  ContextTag,
  MatchStatusTag,
  ModeTags,
  SeatLine,
  canCancelMatch,
  seatName,
  useReasonPrompt,
} from "@components/admin-ui";

const { Title, Text } = Typography;
const ENDPOINT = "/api/v1/admin/matches";

const SUIT_SYMBOL: Record<string, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };

function CardChip({ card }: { card: string }) {
  const suit = card.slice(-1);
  const rank = card.slice(0, -1);
  const red = suit === "H" || suit === "D";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        padding: "1px 6px",
        borderRadius: 6,
        background: "#FBF7EE",
        color: red ? "#C2332C" : "#1C1C1C",
        border: "1px solid #E2D8C3",
        fontWeight: 700,
        fontSize: 13,
        lineHeight: "20px",
        direction: "ltr",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {rank}
      {SUIT_SYMBOL[suit] ?? suit}
      {"︎"}
    </span>
  );
}

function Hand({ cards }: { cards: string[] }) {
  const t = useT();
  if (!cards?.length) return <Text type="secondary">{t("No cards")}</Text>;
  return (
    <span style={{ display: "flex", flexWrap: "wrap", gap: 4, direction: "ltr" }}>
      {cards.map((c) => (
        <CardChip key={c} card={c} />
      ))}
    </span>
  );
}

type DealSummary = {
  index: number;
  kingdom: number;
  owner: number;
  contract: string;
  scores: number[];
  doubled?: { card: string; seat: number }[];
};

type GameView = {
  phase?: string;
  currentSeat?: number | null;
  totals?: number[];
  kingdomOwners?: number[];
  completedDeals?: DealSummary[];
  deal?: {
    index: number;
    kingdom: number;
    owner: number;
    contract: string | null;
    hands: string[][];
    doubled: { card: string; seat: number }[];
  } | null;
};

type ReplayDeal = { index: number; startingHands: string[][]; kingdom?: number; owner?: number; contract?: string; scores?: number[] };

export default function MatchDetailPage() {
  const t = useT();
  const { locale } = useLocale();
  const { dateTime } = useFormat();
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { ask, modal } = useReasonPrompt();

  const [match, setMatch] = useState<AdminMatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [replay, setReplay] = useState<AdminMatchReplay | null>(null);
  const [replayLoading, setReplayLoading] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<AdminMatchDetail>(`${ENDPOINT}/${id}`);
      setMatch(data);
    } catch (e) {
      setError(getErrorMessage(e, t("Something went wrong.")));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadReplay = async () => {
    if (!id) return;
    setReplayLoading(true);
    try {
      const { data } = await api.get<AdminMatchReplay>(`${ENDPOINT}/${id}/replay`);
      setReplay(data);
    } catch (e) {
      message.error(getErrorMessage(e));
    } finally {
      setReplayLoading(false);
    }
  };

  const downloadReplay = () => {
    if (!replay) return;
    const blob = new Blob([JSON.stringify(replay, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `match-${replay.matchId}-replay.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cancelMatch = async () => {
    if (!match) return;
    const reason = await ask(
      t("Cancel this match?"),
      t("Cancel match"),
      <Text type="secondary">{t("The players are told, nobody is placed and no rating changes.")}</Text>,
    );
    if (!reason) return;
    try {
      await api.post(`${ENDPOINT}/${match.id}/cancel`, { reason });
      message.success(t("Match cancelled."));
      void load();
    } catch (e) {
      message.error(getErrorMessage(e));
    }
  };

  const BackIcon = locale === "ar" ? ArrowRightOutlined : ArrowLeftOutlined;

  if (loading && !match) {
    return (
      <div style={{ padding: 24 }}>
        <Skeleton active paragraph={{ rows: 10 }} />
      </div>
    );
  }

  if (error || !match) {
    return (
      <div style={{ padding: 24 }}>
        <Button icon={<BackIcon />} onClick={() => router.push("/matches")} style={{ marginBottom: 16 }}>
          {t("Back")}
        </Button>
        <Alert type="error" showIcon message={error || t("Match not found.")} />
      </div>
    );
  }

  const game = (match.game ?? null) as GameView | null;
  const seats = [...match.seats].sort((a, b) => a.seat - b.seat);
  const bySeat = (n: number) => seats.find((s) => s.seat === n);
  const nameOf = (n: number | null | undefined) => {
    if (n === null || n === undefined) return "—";
    const s = bySeat(n);
    return s ? seatName(s, t, locale) : t("Seat {n}", { n: n + 1 });
  };
  const partnership = match.teamMode === "PARTNERSHIP";

  const seatColumns: TableColumnsType<AdminMatchSeat> = [
    { title: t("Seat"), dataIndex: "seat", width: 70, render: (v: number) => v + 1 },
    { title: t("Player"), key: "player", render: (_, s) => <SeatLine seat={s} showScore={false} /> },
    ...(partnership
      ? [
          {
            title: t("Team"),
            key: "team",
            width: 90,
            render: (_: unknown, s: AdminMatchSeat) => (s.team === null ? "—" : <Tag>{t("Team {n}", { n: s.team + 1 })}</Tag>),
          },
        ]
      : []),
    {
      title: t("Score"),
      key: "score",
      width: 100,
      render: (_, s) => (
        <Text strong style={{ fontVariantNumeric: "tabular-nums" }}>
          {s.finalScore ?? game?.totals?.[s.seat] ?? "—"}
        </Text>
      ),
    },
    { title: t("Place"), dataIndex: "placement", width: 80, render: (v: number | null) => v ?? "—" },
    ...(match.live
      ? [
          {
            title: t("Connection"),
            key: "conn",
            width: 170,
            render: (_: unknown, s: AdminMatchSeat) => {
              if (s.isBot) return <Text type="secondary">{t("Bot")}</Text>;
              const ls = match.liveSeats?.find((x) => x.seat === s.seat);
              if (!ls) return "—";
              if (ls.forfeited) return <Badge status="error" text={t("Forfeited")} />;
              if (ls.controlledByBot) return <Badge status="warning" text={t("Bot is playing")} />;
              return ls.connected ? <Badge status="success" text={t("Connected")} /> : <Badge status="default" text={t("Disconnected")} />;
            },
          },
        ]
      : []),
  ];

  const dealColumns: TableColumnsType<DealSummary> = [
    { title: "#", dataIndex: "index", width: 50, render: (v: number) => v + 1 },
    { title: t("Kingdom"), dataIndex: "kingdom", width: 90, render: (v: number) => v + 1 },
    { title: t("Owner"), dataIndex: "owner", render: (v: number) => nameOf(v) },
    { title: t("Contract"), dataIndex: "contract", render: (v: string) => <Tag>{t(v)}</Tag> },
    ...[0, 1, 2, 3].map((n) => ({
      title: nameOf(n),
      key: `s${n}`,
      align: "end" as const,
      render: (_: unknown, d: DealSummary) => (
        <Text style={{ fontVariantNumeric: "tabular-nums", color: d.scores[n] < 0 ? token.colorError : undefined }}>
          {d.scores[n]}
        </Text>
      ),
    })),
  ];

  return (
    <div style={{ padding: 24 }}>
      {modal}
      <Space style={{ width: "100%", justifyContent: "space-between", marginBottom: 20 }} wrap>
        <Space align="center" size={12} wrap>
          <Button icon={<BackIcon />} onClick={() => router.push("/matches")} aria-label={t("Back")} />
          <Title level={3} style={{ margin: 0 }}>
            {t("Match")} <Text type="secondary" style={{ fontFamily: "ui-monospace, monospace", fontSize: 18 }}>{match.id.slice(0, 8)}</Text>
          </Title>
          <MatchStatusTag status={match.status} endReason={match.endReason} />
          {match.live && <Badge status="processing" text={t("Live")} />}
        </Space>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
            {t("Refresh")}
          </Button>
          {canCancelMatch(match) && (
            <Button danger icon={<StopOutlined />} onClick={() => void cancelMatch()}>
              {t("Cancel match")}
            </Button>
          )}
        </Space>
      </Space>

      <Alert
        type="info"
        showIcon
        icon={<EyeInvisibleOutlined />}
        message={t("Opening a match shows every hand, so each view is written to the audit log.")}
        style={{ marginBottom: 16 }}
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={9}>
          <Card title={t("Overview")} style={{ height: "100%" }}>
            <Descriptions column={1} size="small" colon={false} labelStyle={{ width: 130 }}>
              <Descriptions.Item label={t("Type")}>
                <ContextTag value={match.contextType} />
              </Descriptions.Item>
              <Descriptions.Item label={t("Mode")}>
                <ModeTags mode={match.mode} teamMode={match.teamMode} />
              </Descriptions.Item>
              {match.contextRefId && (
                <Descriptions.Item label={match.contextType === "TOURNAMENT" ? t("Tournament") : t("Reference")}>
                  {match.contextType === "TOURNAMENT" ? (
                    <a onClick={() => router.push(`/tournaments/${match.contextRefId}`)}>{match.contextRefId.slice(0, 8)}</a>
                  ) : (
                    <Text copyable style={{ fontSize: 12 }}>{match.contextRefId.slice(0, 8)}</Text>
                  )}
                </Descriptions.Item>
              )}
              <Descriptions.Item label={t("Created")}>{dateTime(match.createdAt)}</Descriptions.Item>
              <Descriptions.Item label={t("Started")}>{dateTime(match.startedAt)}</Descriptions.Item>
              <Descriptions.Item label={t("Ended")}>{dateTime(match.endedAt)}</Descriptions.Item>
              {game?.phase && (
                <Descriptions.Item label={t("Phase")}>
                  <Tag>{t(game.phase)}</Tag>
                </Descriptions.Item>
              )}
              {game?.currentSeat !== undefined && game?.currentSeat !== null && (
                <Descriptions.Item label={t("Turn")}>{nameOf(game.currentSeat)}</Descriptions.Item>
              )}
            </Descriptions>
          </Card>
        </Col>
        <Col xs={24} xl={15}>
          <Card title={t("Seats")} style={{ height: "100%" }} styles={{ body: { paddingTop: 8 } }}>
            <Table<AdminMatchSeat> rowKey="seat" columns={seatColumns} dataSource={seats} pagination={false} size="middle" scroll={{ x: 520 }} />
          </Card>
        </Col>

        {game?.deal && (
          <Col xs={24}>
            <Card
              title={t("Current deal")}
              extra={
                <Space wrap>
                  <Tag>{t("Kingdom {n}", { n: game.deal.kingdom + 1 })}</Tag>
                  <Tag>{t("Owner: {name}", { name: nameOf(game.deal.owner) })}</Tag>
                  {game.deal.contract && <Tag color="gold">{t(game.deal.contract)}</Tag>}
                </Space>
              }
            >
              <Space direction="vertical" size={12} style={{ width: "100%" }}>
                {[0, 1, 2, 3].map((n) => (
                  <div key={n} style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 12, alignItems: "center" }}>
                    <Text strong={!bySeat(n)?.isBot}>{nameOf(n)}</Text>
                    <Hand cards={game.deal?.hands?.[n] ?? []} />
                  </div>
                ))}
                {game.deal.doubled?.length > 0 && (
                  <Space wrap>
                    <Text type="secondary">{t("Doubled")}:</Text>
                    {game.deal.doubled.map((d) => (
                      <Space key={d.card} size={4}>
                        <CardChip card={d.card} />
                        <Text type="secondary">{nameOf(d.seat)}</Text>
                      </Space>
                    ))}
                  </Space>
                )}
              </Space>
            </Card>
          </Col>
        )}

        <Col xs={24}>
          <Card title={t("Deals played")} styles={{ body: { paddingTop: 8 } }}>
            {game?.completedDeals?.length ? (
              <Table<DealSummary>
                rowKey="index"
                columns={dealColumns}
                dataSource={game.completedDeals}
                pagination={false}
                size="small"
                scroll={{ x: 760 }}
                summary={() =>
                  game.totals ? (
                    <Table.Summary.Row>
                      <Table.Summary.Cell index={0} colSpan={4}>
                        <Text strong>{t("Total")}</Text>
                      </Table.Summary.Cell>
                      {[0, 1, 2, 3].map((n) => (
                        <Table.Summary.Cell key={n} index={4 + n} align="end">
                          <Text strong style={{ fontVariantNumeric: "tabular-nums" }}>{game.totals?.[n]}</Text>
                        </Table.Summary.Cell>
                      ))}
                    </Table.Summary.Row>
                  ) : null
                }
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("No deal finished yet.")} />
            )}
          </Card>
        </Col>

        <Col xs={24}>
          <Card
            title={
              <Space>
                <HistoryOutlined />
                {t("Replay")}
              </Space>
            }
            extra={
              replay ? (
                <Button icon={<DownloadOutlined />} onClick={downloadReplay}>
                  {t("Download JSON")}
                </Button>
              ) : null
            }
          >
            {!replay ? (
              <Space direction="vertical">
                <Text type="secondary">
                  {t("Every move and the hands of each deal as dealt. Use it to settle a claim that a deal was unfair.")}
                </Text>
                <Button type="primary" icon={<HistoryOutlined />} loading={replayLoading} onClick={() => void loadReplay()}>
                  {t("Load replay")}
                </Button>
              </Space>
            ) : (
              <Space direction="vertical" size={16} style={{ width: "100%" }}>
                <Space size={24} wrap>
                  <Text>
                    {t("Moves")}: <Text strong>{replay.actions?.length ?? 0}</Text>
                  </Text>
                  <Text>
                    {t("Deals")}: <Text strong>{replay.deals?.length ?? 0}</Text>
                  </Text>
                  {replay.live && <Tag color="processing">{t("Only the deals dealt so far are shown.")}</Tag>}
                </Space>
                <Collapse
                  items={(replay.deals as ReplayDeal[]).map((d) => ({
                    key: String(d.index),
                    label: (
                      <Space wrap>
                        <Text strong>{t("Deal {n}", { n: d.index + 1 })}</Text>
                        {d.contract && <Tag>{t(d.contract)}</Tag>}
                        {d.owner !== undefined && <Text type="secondary">{t("Owner: {name}", { name: nameOf(d.owner) })}</Text>}
                      </Space>
                    ),
                    children: (
                      <Space direction="vertical" size={10} style={{ width: "100%" }}>
                        {d.startingHands.map((hand, n) => (
                          <div key={n} style={{ display: "grid", gridTemplateColumns: "160px 1fr 70px", gap: 12, alignItems: "center" }}>
                            <Text>{nameOf(n)}</Text>
                            <Hand cards={hand} />
                            <Text style={{ textAlign: "end", fontVariantNumeric: "tabular-nums" }}>{d.scores?.[n] ?? ""}</Text>
                          </div>
                        ))}
                      </Space>
                    ),
                  }))}
                />
              </Space>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
