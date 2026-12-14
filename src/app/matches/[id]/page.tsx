"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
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
  teamOf,
  type CompletedRound,
  type GamePhase,
  type GameView,
  type ReplayAction,
  type ReplayLogEntry,
  type ReplayRound,
  type RoundEnd,
} from "@/lib/mor";
import { recordedScore, scoreOrDash } from "@/lib/points";
import { CardChip, CardRow, MeldLine } from "@components/mor-cards";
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

const SOURCE_COLOR: Record<ReplayLogEntry["source"], string> = {
  PLAYER: "blue",
  BOT: "default",
  TIMEOUT: "orange",
  DISCONNECTED: "red",
  SERVER: "purple",
};

const SOURCE_LABEL: Record<ReplayLogEntry["source"], string> = {
  PLAYER: "Player",
  BOT: "Bot",
  TIMEOUT: "Time ran out",
  DISCONNECTED: "Disconnected",
  SERVER: "Server",
};

const PHASE_LABEL: Record<GamePhase, string> = {
  FIRST_DRAW: "First draw",
  DRAW: "Draw",
  PLAY: "Meld and discard",
  ROUND_OVER: "Round over",
  GAME_OVER: "Game over",
};

/** The rows of the rounds table: one per round played, with each team's score. */
type RoundRow = CompletedRound & { key: number };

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
  const rules = game?.config?.rules;
  const round = game?.round ?? null;
  const seats = [...match.seats].sort((a, b) => a.seat - b.seat);
  const seatCount = game?.config?.seats ?? seats.length;
  const seatNumbers = Array.from({ length: seatCount }, (_, n) => n);
  const syrian = match.mode === "SYRIAN";
  const bySeat = (n: number) => seats.find((s) => s.seat === n);
  const nameOf = (n: number | null | undefined) => {
    if (n === null || n === undefined) return "—";
    const s = bySeat(n);
    return s ? seatName(s, t, locale) : t("Seat {n}", { n: n + 1 });
  };
  /** A team by its players: "Ali & Sara" in SYRIAN, the one name in RUSSIAN. */
  const teamName = (team: number) =>
    seatNumbers
      .filter((n) => teamOf(n) === team)
      .map(nameOf)
      .join(" & ");
  const teams = [0, 1];
  const endText = (end: RoundEnd | null | undefined) => {
    if (!end) return "—";
    return end.reason === "CLOSED" ? t("Closed by {name}", { name: nameOf(end.closer) }) : t("The stock ran out");
  };

  const seatColumns: TableColumnsType<AdminMatchSeat> = [
    { title: t("Seat"), dataIndex: "seat", width: 70, render: (v: number) => v + 1 },
    { title: t("Player"), key: "player", render: (_, s) => <SeatLine seat={s} showScore={false} /> },
    ...(syrian
      ? [
          {
            title: t("Team"),
            key: "team",
            width: 90,
            render: (_: unknown, s: AdminMatchSeat) => <Tag>{t("Team {n}", { n: s.team + 1 })}</Tag>,
          },
        ]
      : []),
    {
      title: t("Score"),
      key: "score",
      width: 100,
      render: (_, s) => (
        <Text strong style={{ fontVariantNumeric: "tabular-nums" }}>
          {scoreOrDash(s.finalScore ?? game?.totals?.[s.team])}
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

  const scoreCell = (value: number | undefined, strong = false) => (
    <Text strong={strong} style={{ fontVariantNumeric: "tabular-nums", color: value !== undefined && value < 0 ? token.colorError : undefined }}>
      {value === undefined ? "—" : recordedScore(value)}
    </Text>
  );

  const roundColumns: TableColumnsType<RoundRow> = [
    { title: "#", dataIndex: "number", width: 50 },
    { title: t("Dealer"), dataIndex: "dealer", render: (v: number) => nameOf(v) },
    { title: t("Ending"), key: "end", render: (_, r) => endText(r.end) },
    ...teams.map((team) => ({
      title: syrian ? t("Team {n}", { n: team + 1 }) : nameOf(team),
      key: `team${team}`,
      align: "end" as const,
      render: (_: unknown, r: RoundRow) => scoreCell(r.scores[team]),
    })),
  ];

  /** One round's breakdown: how each team made its score. */
  const breakdownOf = (r: RoundRow) => {
    const parts: { key: keyof RoundRow["breakdown"][number]; label: string }[] = [
      { key: "projects", label: t("Projects") },
      { key: "closeBonus", label: t("Closing bonus") },
      { key: "tableCards", label: t("Cards on the table") },
      { key: "handCards", label: t("Cards left in hand") },
      { key: "noMor", label: t("No mor taken") },
      { key: "total", label: t("Total") },
    ];
    return (
      <Table
        size="small"
        pagination={false}
        rowKey="key"
        dataSource={parts}
        columns={[
          { title: "", dataIndex: "label", render: (v: string, p) => <Text strong={p.key === "total"}>{v}</Text> },
          ...teams.map((team) => ({
            title: syrian ? t("Team {n}", { n: team + 1 }) : nameOf(team),
            key: `b${team}`,
            align: "end" as const,
            render: (_: unknown, p: (typeof parts)[number]) => scoreCell(r.breakdown?.[team]?.[p.key], p.key === "total"),
          })),
        ]}
      />
    );
  };

  const actionText = (a: ReplayAction): ReactNode => {
    switch (a.type) {
      case "KEEP_FIRST_DRAW":
        return t("Kept the first card");
      case "REJECT_FIRST_DRAW":
        return t("Turned down the first card");
      case "DRAW_STOCK":
        return t("Drew from the stock");
      case "TAKE_PILE":
        return t("Took the pile");
      case "MELD":
        return (
          <Space size={6} wrap>
            {t("New meld")}
            <CardRow cards={a.cards} />
          </Space>
        );
      case "ADD_TO_MELD":
        return (
          <Space size={6} wrap>
            {t("Added to meld {id}", { id: a.meldId })}
            <CardRow cards={a.cards} />
          </Space>
        );
      case "DISCARD":
        return (
          <Space size={6}>
            {t("Discarded")}
            <CardChip card={a.card} />
          </Space>
        );
      default:
        return JSON.stringify(a);
    }
  };

  const actionColumns: TableColumnsType<ReplayLogEntry> = [
    { title: "#", dataIndex: "seq", width: 60 },
    { title: t("Time"), dataIndex: "at", width: 170, render: (v: number) => dateTime(new Date(v).toISOString()) },
    { title: t("Player"), dataIndex: "seat", width: 160, render: (v: number) => nameOf(v) },
    {
      title: t("By"),
      dataIndex: "source",
      width: 120,
      render: (v: ReplayLogEntry["source"]) => (
        <Tag color={SOURCE_COLOR[v]} bordered={false}>
          {t(SOURCE_LABEL[v] ?? v)}
        </Tag>
      ),
    },
    { title: t("Move"), key: "action", render: (_, e) => actionText(e.action) },
  ];

  // `live` stays true for a moment after the end (the match is still in Redis); the status says whether it is over.
  const replayOngoing = replay !== null && (replay.status === "IN_PROGRESS" || replay.status === "WAITING_FOR_PLAYERS");

  const pileBox = (title: ReactNode, body: ReactNode) => (
    <div style={{ border: `1px solid ${token.colorBorderSecondary}`, borderRadius: 8, padding: 12 }}>
      <div style={{ marginBottom: 8 }}>{title}</div>
      {body}
    </div>
  );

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
                <ModeTags mode={match.mode} />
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
                  <Tag>{t(PHASE_LABEL[game.phase] ?? game.phase)}</Tag>
                </Descriptions.Item>
              )}
              {game?.currentSeat !== undefined && game?.currentSeat !== null && (
                <Descriptions.Item label={t("Turn")}>{nameOf(game.currentSeat)}</Descriptions.Item>
              )}
              {game?.totals && (
                <Descriptions.Item label={t("Totals")}>
                  <Space direction="vertical" size={0}>
                    {teams.map((team) => (
                      <Space key={team} size={6}>
                        <Text type="secondary">{syrian ? t("Team {n}", { n: team + 1 }) : nameOf(team)}:</Text>
                        {scoreCell(game.totals?.[team], true)}
                        {game.winner === team && <Tag color="gold" bordered={false}>{t("Winner")}</Tag>}
                      </Space>
                    ))}
                    {rules && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {t("Wins at {n}", { n: recordedScore(rules.winAt) })}
                      </Text>
                    )}
                  </Space>
                </Descriptions.Item>
              )}
              {(match.spectatorCount ?? 0) > 0 && (
                <Descriptions.Item label={t("Spectators")}>{match.spectatorCount}</Descriptions.Item>
              )}
            </Descriptions>
          </Card>
        </Col>
        <Col xs={24} xl={15}>
          <Card title={t("Seats")} style={{ height: "100%" }} styles={{ body: { paddingTop: 8 } }}>
            <Table<AdminMatchSeat> rowKey="seat" columns={seatColumns} dataSource={seats} pagination={false} size="middle" scroll={{ x: 520 }} />
          </Card>
        </Col>

        {round && (
          <Col xs={24}>
            <Card
              title={t("Round {n}", { n: round.number })}
              extra={
                <Space wrap>
                  <Tag>{t("Dealer: {name}", { name: nameOf(round.dealer) })}</Tag>
                  <Tag>{t("First to play: {name}", { name: nameOf(round.firstPlayer) })}</Tag>
                  {round.mustMeld && <Tag color="orange">{t("Took the pile, must meld")}</Tag>}
                  {round.end && <Tag color="green">{endText(round.end)}</Tag>}
                </Space>
              }
            >
              <Space direction="vertical" size={20} style={{ width: "100%" }}>
                <div>
                  <Text strong>{t("Hands")}</Text>
                  <Space direction="vertical" size={10} style={{ width: "100%", marginTop: 8 }}>
                    {seatNumbers.map((n) => {
                      const hand = round.hands?.[n] ?? [];
                      const inTurn = game?.currentSeat === n;
                      return (
                        <div key={n} style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 12, alignItems: "center" }}>
                          <Space size={6} wrap>
                            <Text strong={!bySeat(n)?.isBot}>{nameOf(n)}</Text>
                            {syrian && <Tag bordered={false} style={{ marginInlineEnd: 0 }}>{t("Team {n}", { n: teamOf(n) + 1 })}</Tag>}
                            <Text type="secondary" style={{ fontSize: 12 }}>({hand.length})</Text>
                            {inTurn && <Badge status="processing" text={t("In turn")} />}
                          </Space>
                          <CardRow cards={hand} sorted />
                        </div>
                      );
                    })}
                  </Space>
                </div>

                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={8}>
                    {pileBox(
                      <Space size={6}>
                        <Text strong>{t("Discard pile")}</Text>
                        <Text type="secondary">({round.discard.length})</Text>
                      </Space>,
                      round.discard.length ? (
                        <Space direction="vertical" size={6} style={{ width: "100%" }}>
                          <Space size={6}>
                            <Text type="secondary">{t("Top")}:</Text>
                            <CardChip card={round.discard[round.discard.length - 1]} />
                          </Space>
                          <CardRow cards={[...round.discard].reverse()} />
                        </Space>
                      ) : (
                        <Text type="secondary">{t("Empty")}</Text>
                      ),
                    )}
                  </Col>
                  <Col xs={24} lg={8}>
                    {pileBox(
                      <Space size={6}>
                        <Text strong>{t("Stock")}</Text>
                        <Text type="secondary">({round.stock.length})</Text>
                      </Space>,
                      round.stock.length ? (
                        <Collapse
                          size="small"
                          ghost
                          items={[
                            {
                              key: "stock",
                              label: t("Show the stock, top first"),
                              children: <CardRow cards={round.stock} />,
                            },
                          ]}
                        />
                      ) : (
                        <Text type="secondary">{t("Empty")}</Text>
                      ),
                    )}
                  </Col>
                  <Col xs={24} lg={8}>
                    {pileBox(
                      <Space size={6} wrap>
                        <Text strong>{t("Mors")}</Text>
                        {teams.map((team) => (
                          <Tag key={team} color={round.morTaken?.[team] ? "green" : "default"} bordered={false} style={{ marginInlineEnd: 0 }}>
                            {syrian ? t("Team {n}", { n: team + 1 }) : nameOf(team)}:{" "}
                            {round.morTaken?.[team] ? t("taken") : t("not taken")}
                          </Tag>
                        ))}
                      </Space>,
                      round.mors.length ? (
                        <Space direction="vertical" size={8} style={{ width: "100%" }}>
                          {round.mors.map((mor, i) => (
                            <div key={i}>
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                {t("Mor {n}", { n: i + 1 })} ({mor.length})
                              </Text>
                              <CardRow cards={mor} sorted />
                            </div>
                          ))}
                        </Space>
                      ) : (
                        <Text type="secondary">{t("Both mors are taken.")}</Text>
                      ),
                    )}
                  </Col>
                </Row>

                <Row gutter={[16, 16]}>
                  {teams.map((team) => {
                    const melds = round.melds.filter((m) => m.team === team);
                    return (
                      <Col xs={24} lg={12} key={team}>
                        {pileBox(
                          <Space size={6} wrap>
                            <Text strong>{t("Melds of {team}", { team: syrian ? t("Team {n}", { n: team + 1 }) : nameOf(team) })}</Text>
                            {syrian && <Text type="secondary" style={{ fontSize: 12 }}>{teamName(team)}</Text>}
                          </Space>,
                          melds.length ? (
                            <Space direction="vertical" size={8} style={{ width: "100%" }}>
                              {melds.map((m) => (
                                <MeldLine key={m.id} meld={m} rules={rules} />
                              ))}
                            </Space>
                          ) : (
                            <Text type="secondary">{t("No melds yet")}</Text>
                          ),
                        )}
                      </Col>
                    );
                  })}
                </Row>
              </Space>
            </Card>
          </Col>
        )}

        <Col xs={24}>
          <Card title={t("Rounds played")} styles={{ body: { paddingTop: 8 } }}>
            {game?.completedRounds?.length ? (
              <Table<RoundRow>
                rowKey="key"
                columns={roundColumns}
                dataSource={game.completedRounds.map((r) => ({ ...r, key: r.number }))}
                expandable={{ expandedRowRender: breakdownOf }}
                pagination={false}
                size="small"
                scroll={{ x: 640 }}
                summary={() =>
                  game.totals ? (
                    <Table.Summary.Row>
                      <Table.Summary.Cell index={0} colSpan={4}>
                        <Text strong>{t("Total")}</Text>
                      </Table.Summary.Cell>
                      {teams.map((team) => (
                        <Table.Summary.Cell key={team} index={4 + team} align="end">
                          {scoreCell(game.totals?.[team], true)}
                        </Table.Summary.Cell>
                      ))}
                    </Table.Summary.Row>
                  ) : null
                }
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("No round finished yet.")} />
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
                  {t("Every move and the hands of each round as dealt. Use it to settle a claim that a deal was unfair.")}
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
                    {t("Rounds")}: <Text strong>{replay.rounds?.length ?? 0}</Text>
                  </Text>
                  {replay.firstDealer !== null && replay.firstDealer !== undefined && (
                    <Text>
                      {t("First dealer")}: <Text strong>{nameOf(replay.firstDealer)}</Text>
                    </Text>
                  )}
                  {replayOngoing && <Tag color="processing">{t("Only the rounds dealt so far are shown.")}</Tag>}
                  {replayOngoing && <Tag>{t("The decks are given once the match has ended.")}</Tag>}
                </Space>
                <Collapse
                  items={[
                    ...(replay.rounds as ReplayRound[]).map((r) => ({
                      key: `r${r.index}`,
                      label: (
                        <Space wrap>
                          <Text strong>{t("Round {n}", { n: r.index + 1 })}</Text>
                          <Text type="secondary">{t("Dealer: {name}", { name: nameOf(r.dealer) })}</Text>
                          {r.end && <Tag bordered={false}>{endText(r.end)}</Tag>}
                          {r.scores &&
                            teams.map((team) => (
                              <Tag key={team} bordered={false}>
                                {syrian ? t("Team {n}", { n: team + 1 }) : nameOf(team)}: {recordedScore(r.scores?.[team] ?? 0)}
                              </Tag>
                            ))}
                        </Space>
                      ),
                      children: (
                        <Space direction="vertical" size={10} style={{ width: "100%" }}>
                          <Text type="secondary">{t("The hands as dealt")}</Text>
                          {r.startingHands.map((hand, n) => (
                            <div key={n} style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 12, alignItems: "center" }}>
                              <Text>{nameOf(n)}</Text>
                              <CardRow cards={hand} sorted />
                            </div>
                          ))}
                        </Space>
                      ),
                    })),
                    {
                      key: "moves",
                      label: <Text strong>{t("Every move")}</Text>,
                      children: (
                        <Table<ReplayLogEntry>
                          rowKey="seq"
                          size="small"
                          columns={actionColumns}
                          dataSource={(replay.actions ?? []) as ReplayLogEntry[]}
                          pagination={{ pageSize: 50, showSizeChanger: false }}
                          scroll={{ x: 760 }}
                        />
                      ),
                    },
                  ]}
                />
              </Space>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
