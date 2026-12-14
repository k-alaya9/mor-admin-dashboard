
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Tag,
  Typography,
} from "antd";
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  ExportOutlined,
  ReloadOutlined,
  StopOutlined,
  TrophyOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";
import { intlLocale, useFormat, useT } from "@i18n";
import type { MatchMode, MatchPersona } from "@/types/admin";
import { BotIdentity, ModeTags } from "@components/admin-ui";
import { scoreOrDash } from "@/lib/points";

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

type TournamentStatus =
  | "SCHEDULED"
  | "REGISTRATION_OPEN"
  | "REGISTRATION_CLOSED"
  | "IN_PROGRESS"
  | "FINISHED"
  | "CANCELLED";

type PublicProfile = {
  id: string;
  username: string;
  displayName: unknown;
  avatarUrl: unknown;
  rating: number;
};

type BracketNode = {
  id: string;
  round: number;
  position: number;
  kind: "HUMAN" | "COMPUTER";
  status: "PENDING" | "READY" | "IN_PROGRESS" | "DONE";
  playerA: PublicProfile | null;
  playerB: PublicProfile | null;
  /** The computer opponent of a COMPUTER node (`BracketNodeDto.botPersona`). Null for a human node or an older response. */
  botPersona?: MatchPersona | null;
  winnerId: string | null;
  decidedBy:
    | "SCORE"
    | "LAST_DEAL"
    | "COIN_FLIP"
    | "NO_SHOW"
    | "WALKOVER"
    | "COMPUTER_AUTO"
    | "ABANDON"
    | "ADMIN"
    | null;
  scoreA: number | null;
  scoreB: number | null;
  startsAt: string | null;
  matchId: string | null;
  nextNodeId: string | null;
  nextSide: "A" | "B" | null;
};

type Tournament = {
  id: string;
  slotId: string;
  nameAr: string;
  nameEn: string;
  mode: MatchMode;
  status: TournamentStatus;
  slotDate: string;
  registrationOpensAt: string;
  registrationClosesAt: string;
  startsAt: string;
  expectedEndsAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  winnerId: string | null;
  registeredCount: number;
  minPlayers: number;
  registered: boolean;
  rounds: number;
  bracket: BracketNode[];
};

const STATUS_LABELS: Record<TournamentStatus, string> = {
  SCHEDULED: "Scheduled",
  REGISTRATION_OPEN: "Registration Open",
  REGISTRATION_CLOSED: "Registration Closed",
  IN_PROGRESS: "In Progress",
  FINISHED: "Finished",
  CANCELLED: "Cancelled",
};

const NODE_STATUS_LABELS: Record<BracketNode["status"], string> = {
  PENDING: "Pending",
  READY: "Ready",
  IN_PROGRESS: "In Progress",
  DONE: "Done",
};

const DECISION_LABELS: Record<string, string> = {
  SCORE: "Score",
  LAST_DEAL: "Last round",
  COIN_FLIP: "Coin Flip",
  NO_SHOW: "No Show",
  WALKOVER: "Walkover",
  COMPUTER_AUTO: "Computer Auto",
  ABANDON: "Abandoned",
  ADMIN: "Admin Decision",
};

const CANCELLABLE_STATUSES: TournamentStatus[] = [
  "SCHEDULED",
  "REGISTRATION_OPEN",
  "REGISTRATION_CLOSED",
  "IN_PROGRESS",
];

function errorMessage(error: unknown, fallback = "An unexpected error occurred."): string {
  const err = error as {
    response?: {
      data?: { message?: string | string[]; error?: string };
    };
    message?: string;
  };

  const message = err.response?.data?.message;

  if (Array.isArray(message)) return message.join(", ");
  if (message) return message;
  if (err.response?.data?.error) return err.response.data.error;

  return err.message || fallback;
}

function displayName(player: PublicProfile | null, t: ReturnType<typeof useT>): string {
  if (!player) return "—";

  if (typeof player.displayName === "string" && player.displayName.trim()) {
    return player.displayName;
  }

  if (
    player.displayName &&
    typeof player.displayName === "object"
  ) {
    const value = player.displayName as Record<string, unknown>;
    for (const key of ["value", "name", "text"]) {
      if (typeof value[key] === "string" && value[key]) {
        return value[key] as string;
      }
    }
  }

  return player.username || t("Unknown Player");
}

function formatDate(value: string | null | undefined, localeTag = "en-GB"): string {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(localeTag, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Damascus",
  }).format(date);
}

function statusColor(status: string): string {
  switch (status) {
    case "FINISHED":
    case "DONE":
      return "success";
    case "REGISTRATION_OPEN":
    case "READY":
      return "green";
    case "IN_PROGRESS":
      return "processing";
    case "CANCELLED":
      return "error";
    case "REGISTRATION_CLOSED":
      return "warning";
    case "SCHEDULED":
      return "blue";
    default:
      return "default";
  }
}

export default function TournamentDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { message } = App.useApp();
  const t = useT();
  const { locale } = useFormat();
  const localeTag = intlLocale(locale);
  const BackIcon = locale === "ar" ? ArrowRightOutlined : ArrowLeftOutlined;

  const tournamentId = params.id;

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [pageError, setPageError] = useState("");

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const [advanceNode, setAdvanceNode] = useState<BracketNode | null>(null);
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [advanceReason, setAdvanceReason] = useState("");

  const loadTournament = useCallback(async () => {
    if (!tournamentId) return;

    setLoading(true);
    setPageError("");

    try {
      const response = await api.get<Tournament>(
        `/api/v1/admin/tournaments/${encodeURIComponent(tournamentId)}`,
      );

      setTournament(response.data);
    } catch (error) {
      const text = errorMessage(error, t("An unexpected error occurred."));
      setPageError(text);
      message.error(text);
    } finally {
      setLoading(false);
    }
  }, [tournamentId, message, t]);

  useEffect(() => {
    void loadTournament();
  }, [loadTournament]);

  const cancelTournament = async () => {
    if (!tournament) return;

    if (cancelReason.length > 200) {
      message.error(t("Cancellation reason cannot exceed 200 characters."));
      return;
    }

    setActionLoading(true);

    try {
      await api.post(
        `/api/v1/admin/tournaments/${encodeURIComponent(tournament.id)}/cancel`,
        cancelReason.trim() ? { reason: cancelReason.trim() } : {},
      );

      message.success(t("Tournament cancelled successfully."));
      setCancelOpen(false);
      setCancelReason("");
      await loadTournament();
    } catch (error) {
      message.error(errorMessage(error, t("An unexpected error occurred.")));
    } finally {
      setActionLoading(false);
    }
  };

  const openAdvanceModal = (node: BracketNode) => {
    setAdvanceNode(node);
    setWinnerId(node.playerA?.id ?? node.playerB?.id ?? null);
    setAdvanceReason("");
  };

  const forceAdvance = async () => {
    if (!tournament || !advanceNode) return;

    if (advanceReason.trim().length < 3) {
      message.error(t("Please provide a reason of at least 3 characters."));
      return;
    }

    if (advanceReason.trim().length > 200) {
      message.error(t("Reason cannot exceed 200 characters."));
      return;
    }

    setActionLoading(true);

    try {
      await api.post(
        `/api/v1/admin/tournaments/${encodeURIComponent(tournament.id)}/matches/${encodeURIComponent(advanceNode.id)}/force-advance`,
        {
          winnerId,
          reason: advanceReason.trim(),
        },
      );

      message.success(t("Pairing decided successfully."));
      setAdvanceNode(null);
      setAdvanceReason("");
      await loadTournament();
    } catch (error) {
      message.error(errorMessage(error, t("An unexpected error occurred.")));
    } finally {
      setActionLoading(false);
    }
  };

  const groupedRounds = (tournament?.bracket ?? []).reduce<
    Record<number, BracketNode[]>
  >((groups, node) => {
    (groups[node.round] ??= []).push(node);
    return groups;
  }, {});

  const roundNumbers = Object.keys(groupedRounds)
    .map(Number)
    .sort((a, b) => a - b);

  if (loading && !tournament) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!tournament) {
    return (
      <Space direction="vertical" size="large" style={{ width: "100%" }}>
        <Button
          icon={<BackIcon />}
          onClick={() => router.push("/tournaments")}
        >
          {t("Back to Tournaments")}
        </Button>

        <Alert
          type="error"
          showIcon
          message={t("Unable to load tournament")}
          description={pageError || t("Tournament data was not returned by the API.")}
          action={
            <Button onClick={() => void loadTournament()} icon={<ReloadOutlined />}>
              {t("Retry")}
            </Button>
          }
        />
      </Space>
    );
  }

  const canCancel = CANCELLABLE_STATUSES.includes(tournament.status);

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <Row align="middle" justify="space-between" gutter={[12, 12]}>
        <Col>
          <Space wrap>
            <Button
              icon={<BackIcon />}
              onClick={() => router.push("/tournaments")}
            >
              {t("Back")}
            </Button>

            <div>
              <Title level={3} style={{ margin: 0 }}>
                {tournament.nameEn || tournament.nameAr || t("Tournament Details")}
              </Title>
              {tournament.nameAr && (
                <Text type="secondary" dir="rtl">
                  {tournament.nameAr}
                </Text>
              )}
            </div>
          </Space>
        </Col>

        <Col>
          <Space wrap>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => void loadTournament()}
              loading={loading}
            >
              {t("Refresh")}
            </Button>

            {canCancel && (
              <Button
                danger
                icon={<StopOutlined />}
                onClick={() => setCancelOpen(true)}
              >
                {t("Cancel Tournament")}
              </Button>
            )}
          </Space>
        </Col>
      </Row>

      {pageError && (
        <Alert
          type="warning"
          showIcon
          message={t("Refresh warning")}
          description={pageError}
          closable
          onClose={() => setPageError("")}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title={t("Registered Players")}
              value={tournament.registeredCount}
              suffix={t("/ {count} minimum", { count: tournament.minPlayers })}
              prefix={<TrophyOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title={t("Rounds")} value={tournament.rounds ?? 0} />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Text type="secondary">{t("Tournament Status")}</Text>
            <div style={{ marginTop: 12 }}>
              <Tag color={statusColor(tournament.status)}>
                {t(STATUS_LABELS[tournament.status] ?? tournament.status)}
              </Tag>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Text type="secondary">{t("Mode")}</Text>
            <div style={{ marginTop: 12 }}>
              <ModeTags mode={tournament.mode} />
            </div>
          </Card>
        </Col>
      </Row>

      <Card title={t("Tournament Information")}>
        <Descriptions bordered column={{ xs: 1, sm: 2, lg: 3 }}>
          <Descriptions.Item label={t("Tournament ID")}>
            <Text copyable>{tournament.id}</Text>
          </Descriptions.Item>

          <Descriptions.Item label={t("Slot ID")}>
            <Text copyable>{tournament.slotId}</Text>
          </Descriptions.Item>

          <Descriptions.Item label={t("Date")}>
            {tournament.slotDate || "—"}
          </Descriptions.Item>

          <Descriptions.Item label={t("Registration Opens")}>
            {formatDate(tournament.registrationOpensAt, localeTag)}
          </Descriptions.Item>

          <Descriptions.Item label={t("Registration Closes")}>
            {formatDate(tournament.registrationClosesAt, localeTag)}
          </Descriptions.Item>

          <Descriptions.Item label={t("Starts At")}>
            {formatDate(tournament.startsAt, localeTag)}
          </Descriptions.Item>

          <Descriptions.Item label={t("Expected End")}>
            {formatDate(tournament.expectedEndsAt, localeTag)}
          </Descriptions.Item>

          <Descriptions.Item label={t("Started At")}>
            {formatDate(tournament.startedAt, localeTag)}
          </Descriptions.Item>

          <Descriptions.Item label={t("Finished At")}>
            {formatDate(tournament.finishedAt, localeTag)}
          </Descriptions.Item>

          <Descriptions.Item label={t("Cancelled At")}>
            {formatDate(tournament.cancelledAt, localeTag)}
          </Descriptions.Item>

          <Descriptions.Item label={t("Winner ID")}>
            {tournament.winnerId ? (
              <Text copyable>{tournament.winnerId}</Text>
            ) : (
              "—"
            )}
          </Descriptions.Item>

          <Descriptions.Item label={t("Cancellation Reason")}>
            {tournament.cancelReason || "—"}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title={t("Tournament Bracket ({count} pairings)", { count: tournament.bracket?.length ?? 0 })}>
        {!tournament.bracket?.length ? (
          <Empty description={t("No bracket pairings available for this tournament.")} />
        ) : (
          <div style={{ overflowX: "auto", paddingBottom: 8 }}>
            <Row
              gutter={[16, 16]}
              wrap={false}
              align="top"
              style={{ minWidth: Math.max(roundNumbers.length * 300, 300) }}
            >
              {roundNumbers.map((round) => (
                <Col
                  key={round}
                  flex="300px"
                  style={{ minWidth: 300, maxWidth: 360 }}
                >
                  <Title level={5}>{t("Round {n}", { n: round })}</Title>

                  <Space direction="vertical" size="middle" style={{ width: "100%" }}>
                    {[...groupedRounds[round]]
                      .sort((a, b) => a.position - b.position)
                      .map((node) => {
                        const canDecide =
                          node.kind === "HUMAN" &&
                          (node.status === "READY" ||
                            node.status === "IN_PROGRESS");

                        return (
                          <Card
                            key={node.id}
                            size="small"
                            title={t("Pairing {n}", { n: node.position + 1 })}
                            extra={
                              <Tag color={statusColor(node.status)}>
                                {t(NODE_STATUS_LABELS[node.status])}
                              </Tag>
                            }
                          >
                            <Space direction="vertical" style={{ width: "100%" }}>
                              <Row justify="space-between" align="middle">
                                <Col flex="auto">
                                  <Text strong>
                                    {displayName(node.playerA, t)}
                                  </Text>
                                  {node.playerA && (
                                    <div>
                                      <Text type="secondary" style={{ fontSize: 12 }}>
                                        @{node.playerA.username} · {t("Rating")}{" "}
                                        {node.playerA.rating}
                                      </Text>
                                    </div>
                                  )}
                                </Col>
                                <Col>
                                  <Text strong>{scoreOrDash(node.scoreA)}</Text>
                                </Col>
                              </Row>

                              <Divider style={{ margin: "4px 0" }} />

                              <Row justify="space-between" align="middle">
                                <Col flex="auto">
                                  {node.kind === "COMPUTER" && !node.playerB ? (
                                    <BotIdentity
                                      persona={node.botPersona ?? null}
                                      fallback={t("Bot")}
                                    />
                                  ) : (
                                    <Text strong>
                                      {displayName(node.playerB, t)}
                                    </Text>
                                  )}
                                  {node.playerB && (
                                    <div>
                                      <Text type="secondary" style={{ fontSize: 12 }}>
                                        @{node.playerB.username} · {t("Rating")}{" "}
                                        {node.playerB.rating}
                                      </Text>
                                    </div>
                                  )}
                                </Col>
                                <Col>
                                  <Text strong>{scoreOrDash(node.scoreB)}</Text>
                                </Col>
                              </Row>

                              {node.winnerId && (
                                <Alert
                                  type="success"
                                  showIcon
                                  message={t("Winner decided")}
                                  description={
                                    node.winnerId === node.playerA?.id
                                      ? displayName(node.playerA, t)
                                      : node.winnerId === node.playerB?.id
                                        ? displayName(node.playerB, t)
                                        : node.winnerId
                                  }
                                />
                              )}

                              {node.decidedBy && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                  {t("Decided by:")}{" "}
                                  {t(DECISION_LABELS[node.decidedBy] ??
                                    node.decidedBy)}
                                </Text>
                              )}

                              {node.startsAt && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                  {t("Starts: {time}", { time: formatDate(node.startsAt, localeTag) })}
                                </Text>
                              )}

                              <Text type="secondary" style={{ fontSize: 11 }}>
                                {t("ID")}: {node.id}
                              </Text>

                              {node.matchId && (
                                <Button
                                  size="small"
                                  icon={<ExportOutlined />}
                                  onClick={() => router.push(`/matches/${node.matchId}`)}
                                >
                                  {t("Open match")}
                                </Button>
                              )}

                              {canDecide && (
                                <Button
                                  block
                                  danger
                                  icon={<WarningOutlined />}
                                  onClick={() => openAdvanceModal(node)}
                                >
                                  {t("Force Advance")}
                                </Button>
                              )}
                            </Space>
                          </Card>
                        );
                      })}
                  </Space>
                </Col>
              ))}
            </Row>
          </div>
        )}
      </Card>

      <Card title={t("Tournament Administration")}>
        <Paragraph type="secondary">
          {t("Administrative actions are recorded in the audit log. Use them only when necessary.")}
        </Paragraph>

        <Space wrap>
          <Button
            danger
            icon={<StopOutlined />}
            disabled={!canCancel}
            onClick={() => setCancelOpen(true)}
          >
            {t("Cancel Tournament")}
          </Button>

          <Button
            icon={<ReloadOutlined />}
            onClick={() => void loadTournament()}
            loading={loading}
          >
            {t("Reload Details")}
          </Button>
        </Space>

        {!canCancel && (
          <div style={{ marginTop: 12 }}>
            <Text type="secondary">
              {t("Cancellation is unavailable for tournaments in this state.")}
            </Text>
          </div>
        )}
      </Card>

      <Modal
        title={t("Cancel Tournament")}
        open={cancelOpen}
        onCancel={() => {
          if (!actionLoading) setCancelOpen(false);
        }}
        onOk={() => void cancelTournament()}
        okText={t("Confirm Cancellation")}
        cancelText={t("Cancel")}
        okButtonProps={{ danger: true, loading: actionLoading }}
        cancelButtonProps={{ disabled: actionLoading }}
        destroyOnHidden
      >
        <Alert
          type="warning"
          showIcon
          message={t("This action cannot be undone.")}
          description={t("Registered players will be notified. Existing ratings for already-decided matches will remain unchanged.")}
          style={{ marginBottom: 16 }}
        />

        <Text>{t("Reason (optional, maximum 200 characters)")}</Text>
        <TextArea
          value={cancelReason}
          onChange={(event) => setCancelReason(event.target.value)}
          maxLength={200}
          showCount
          rows={3}
          placeholder={t("Enter the cancellation reason...")}
          style={{ marginTop: 8 }}
        />
      </Modal>

      <Modal
        title={t("Force Advance Pairing")}
        open={advanceNode !== null}
        onCancel={() => {
          if (!actionLoading) setAdvanceNode(null);
        }}
        onOk={() => void forceAdvance()}
        okText={t("Confirm Decision")}
        cancelText={t("Cancel")}
        okButtonProps={{ danger: true, loading: actionLoading }}
        cancelButtonProps={{ disabled: actionLoading }}
        destroyOnHidden
      >
        {advanceNode && (
          <Space direction="vertical" size="middle" style={{ width: "100%" }}>
            <Alert
              type="warning"
              showIcon
              message={t("Emergency administrative action")}
              description={t("This can cancel a match currently being played and advance the bracket. The pairing decision itself does not adjust player ratings.")}
            />

            <div>
              <Text type="secondary">{t("Pairing")}</Text>
              <Paragraph style={{ marginBottom: 0 }}>
                {t("{a} vs {b}", {
                  a: displayName(advanceNode.playerA, t),
                  b: displayName(advanceNode.playerB, t),
                })}
              </Paragraph>
            </div>

            <div>
              <Text strong>{t("Winner")}</Text>
              <Select
                value={winnerId ?? "__NULL__"}
                onChange={(value: string) =>
                  setWinnerId(value === "__NULL__" ? null : value)
                }
                style={{ width: "100%", marginTop: 8 }}
                options={[
                  ...(advanceNode.playerA
                    ? [
                        {
                          label: displayName(advanceNode.playerA, t),
                          value: advanceNode.playerA.id,
                        },
                      ]
                    : []),
                  ...(advanceNode.playerB
                    ? [
                        {
                          label: displayName(advanceNode.playerB, t),
                          value: advanceNode.playerB.id,
                        },
                      ]
                    : []),
                  {
                    label: t("No winner (null)"),
                    value: "__NULL__",
                  },
                ]}
              />
            </div>

            <div>
              <Text strong>{t("Reason (required)")}</Text>
              <TextArea
                value={advanceReason}
                onChange={(event) => setAdvanceReason(event.target.value)}
                minLength={3}
                maxLength={200}
                showCount
                rows={3}
                placeholder={t("Explain why this pairing must be decided manually...")}
                style={{ marginTop: 8 }}
              />
            </div>
          </Space>
        )}
      </Modal>
    </Space>
  );
}
