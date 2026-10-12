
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
  ReloadOutlined,
  StopOutlined,
  TrophyOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";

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
  winnerId: string | null;
  decidedBy:
    | "SCORE"
    | "LAST_DEAL"
    | "TRIX_FINISH"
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
  mode: "TRIX" | "COMPLEX";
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
  LAST_DEAL: "Last Deal",
  TRIX_FINISH: "Trix Finish",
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

function errorMessage(error: unknown): string {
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

  return err.message || "An unexpected error occurred.";
}

function displayName(player: PublicProfile | null): string {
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

  return player.username || "Unknown Player";
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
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
      const text = errorMessage(error);
      setPageError(text);
      message.error(text);
    } finally {
      setLoading(false);
    }
  }, [tournamentId, message]);

  useEffect(() => {
    void loadTournament();
  }, [loadTournament]);

  const cancelTournament = async () => {
    if (!tournament) return;

    if (cancelReason.length > 200) {
      message.error("Cancellation reason cannot exceed 200 characters.");
      return;
    }

    setActionLoading(true);

    try {
      await api.post(
        `/api/v1/admin/tournaments/${encodeURIComponent(tournament.id)}/cancel`,
        cancelReason.trim() ? { reason: cancelReason.trim() } : {},
      );

      message.success("Tournament cancelled successfully.");
      setCancelOpen(false);
      setCancelReason("");
      await loadTournament();
    } catch (error) {
      message.error(errorMessage(error));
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
      message.error("Please provide a reason of at least 3 characters.");
      return;
    }

    if (advanceReason.trim().length > 200) {
      message.error("Reason cannot exceed 200 characters.");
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

      message.success("Pairing decided successfully.");
      setAdvanceNode(null);
      setAdvanceReason("");
      await loadTournament();
    } catch (error) {
      message.error(errorMessage(error));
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
          icon={<ArrowLeftOutlined />}
          onClick={() => router.push("/tournaments")}
        >
          Back to Tournaments
        </Button>

        <Alert
          type="error"
          showIcon
          message="Unable to load tournament"
          description={pageError || "Tournament data was not returned by the API."}
          action={
            <Button onClick={() => void loadTournament()} icon={<ReloadOutlined />}>
              Retry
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
              icon={<ArrowLeftOutlined />}
              onClick={() => router.push("/tournaments")}
            >
              Back
            </Button>

            <div>
              <Title level={3} style={{ margin: 0 }}>
                {tournament.nameEn || tournament.nameAr || "Tournament Details"}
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
              Refresh
            </Button>

            {canCancel && (
              <Button
                danger
                icon={<StopOutlined />}
                onClick={() => setCancelOpen(true)}
              >
                Cancel Tournament
              </Button>
            )}
          </Space>
        </Col>
      </Row>

      {pageError && (
        <Alert
          type="warning"
          showIcon
          message="Refresh warning"
          description={pageError}
          closable
          onClose={() => setPageError("")}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Registered Players"
              value={tournament.registeredCount}
              suffix={`/ ${tournament.minPlayers} minimum`}
              prefix={<TrophyOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Rounds" value={tournament.rounds ?? 0} />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Text type="secondary">Tournament Status</Text>
            <div style={{ marginTop: 12 }}>
              <Tag color={statusColor(tournament.status)}>
                {STATUS_LABELS[tournament.status] ?? tournament.status}
              </Tag>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Text type="secondary">Mode</Text>
            <div style={{ marginTop: 12 }}>
              <Tag color="blue">{tournament.mode}</Tag>
            </div>
          </Card>
        </Col>
      </Row>

      <Card title="Tournament Information">
        <Descriptions bordered column={{ xs: 1, sm: 2, lg: 3 }}>
          <Descriptions.Item label="Tournament ID">
            <Text copyable>{tournament.id}</Text>
          </Descriptions.Item>

          <Descriptions.Item label="Slot ID">
            <Text copyable>{tournament.slotId}</Text>
          </Descriptions.Item>

          <Descriptions.Item label="Date">
            {tournament.slotDate || "—"}
          </Descriptions.Item>

          <Descriptions.Item label="Registration Opens">
            {formatDate(tournament.registrationOpensAt)}
          </Descriptions.Item>

          <Descriptions.Item label="Registration Closes">
            {formatDate(tournament.registrationClosesAt)}
          </Descriptions.Item>

          <Descriptions.Item label="Starts At">
            {formatDate(tournament.startsAt)}
          </Descriptions.Item>

          <Descriptions.Item label="Expected End">
            {formatDate(tournament.expectedEndsAt)}
          </Descriptions.Item>

          <Descriptions.Item label="Started At">
            {formatDate(tournament.startedAt)}
          </Descriptions.Item>

          <Descriptions.Item label="Finished At">
            {formatDate(tournament.finishedAt)}
          </Descriptions.Item>

          <Descriptions.Item label="Cancelled At">
            {formatDate(tournament.cancelledAt)}
          </Descriptions.Item>

          <Descriptions.Item label="Winner ID">
            {tournament.winnerId ? (
              <Text copyable>{tournament.winnerId}</Text>
            ) : (
              "—"
            )}
          </Descriptions.Item>

          <Descriptions.Item label="Cancellation Reason">
            {tournament.cancelReason || "—"}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title={`Tournament Bracket (${tournament.bracket?.length ?? 0} pairings)`}>
        {!tournament.bracket?.length ? (
          <Empty description="No bracket pairings available for this tournament." />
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
                  <Title level={5}>Round {round}</Title>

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
                            title={`Pairing ${node.position + 1}`}
                            extra={
                              <Tag color={statusColor(node.status)}>
                                {NODE_STATUS_LABELS[node.status]}
                              </Tag>
                            }
                          >
                            <Space direction="vertical" style={{ width: "100%" }}>
                              <Row justify="space-between" align="middle">
                                <Col flex="auto">
                                  <Text strong>
                                    {displayName(node.playerA)}
                                  </Text>
                                  {node.playerA && (
                                    <div>
                                      <Text type="secondary" style={{ fontSize: 12 }}>
                                        @{node.playerA.username} · Rating{" "}
                                        {node.playerA.rating}
                                      </Text>
                                    </div>
                                  )}
                                </Col>
                                <Col>
                                  <Text strong>{node.scoreA ?? "—"}</Text>
                                </Col>
                              </Row>

                              <Divider style={{ margin: "4px 0" }} />

                              <Row justify="space-between" align="middle">
                                <Col flex="auto">
                                  <Text strong>
                                    {displayName(node.playerB)}
                                  </Text>
                                  {node.playerB && (
                                    <div>
                                      <Text type="secondary" style={{ fontSize: 12 }}>
                                        @{node.playerB.username} · Rating{" "}
                                        {node.playerB.rating}
                                      </Text>
                                    </div>
                                  )}
                                </Col>
                                <Col>
                                  <Text strong>{node.scoreB ?? "—"}</Text>
                                </Col>
                              </Row>

                              {node.winnerId && (
                                <Alert
                                  type="success"
                                  showIcon
                                  message="Winner decided"
                                  description={
                                    node.winnerId === node.playerA?.id
                                      ? displayName(node.playerA)
                                      : node.winnerId === node.playerB?.id
                                        ? displayName(node.playerB)
                                        : node.winnerId
                                  }
                                />
                              )}

                              {node.decidedBy && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                  Decided by:{" "}
                                  {DECISION_LABELS[node.decidedBy] ??
                                    node.decidedBy}
                                </Text>
                              )}

                              {node.startsAt && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                  Starts: {formatDate(node.startsAt)}
                                </Text>
                              )}

                              <Text type="secondary" style={{ fontSize: 11 }}>
                                ID: {node.id}
                              </Text>

                              {canDecide && (
                                <Button
                                  block
                                  danger
                                  icon={<WarningOutlined />}
                                  onClick={() => openAdvanceModal(node)}
                                >
                                  Force Advance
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

      <Card title="Tournament Administration">
        <Paragraph type="secondary">
          Administrative actions are recorded in the audit log. Use them only
          when necessary.
        </Paragraph>

        <Space wrap>
          <Button
            danger
            icon={<StopOutlined />}
            disabled={!canCancel}
            onClick={() => setCancelOpen(true)}
          >
            Cancel Tournament
          </Button>

          <Button
            icon={<ReloadOutlined />}
            onClick={() => void loadTournament()}
            loading={loading}
          >
            Reload Details
          </Button>
        </Space>

        {!canCancel && (
          <div style={{ marginTop: 12 }}>
            <Text type="secondary">
              Cancellation is unavailable for tournaments in this state.
            </Text>
          </div>
        )}
      </Card>

      <Modal
        title="Cancel Tournament"
        open={cancelOpen}
        onCancel={() => {
          if (!actionLoading) setCancelOpen(false);
        }}
        onOk={() => void cancelTournament()}
        okText="Confirm Cancellation"
        okButtonProps={{ danger: true, loading: actionLoading }}
        cancelButtonProps={{ disabled: actionLoading }}
        destroyOnHidden
      >
        <Alert
          type="warning"
          showIcon
          message="This action cannot be undone."
          description="Registered players will be notified. Existing ratings for already-decided matches will remain unchanged."
          style={{ marginBottom: 16 }}
        />

        <Text>Reason (optional, maximum 200 characters)</Text>
        <TextArea
          value={cancelReason}
          onChange={(event) => setCancelReason(event.target.value)}
          maxLength={200}
          showCount
          rows={3}
          placeholder="Enter the cancellation reason..."
          style={{ marginTop: 8 }}
        />
      </Modal>

      <Modal
        title="Force Advance Pairing"
        open={advanceNode !== null}
        onCancel={() => {
          if (!actionLoading) setAdvanceNode(null);
        }}
        onOk={() => void forceAdvance()}
        okText="Confirm Decision"
        okButtonProps={{ danger: true, loading: actionLoading }}
        cancelButtonProps={{ disabled: actionLoading }}
        destroyOnHidden
      >
        {advanceNode && (
          <Space direction="vertical" size="middle" style={{ width: "100%" }}>
            <Alert
              type="warning"
              showIcon
              message="Emergency administrative action"
              description="This can cancel a match currently being played and advance the bracket. The pairing decision itself does not adjust player ratings."
            />

            <div>
              <Text type="secondary">Pairing</Text>
              <Paragraph style={{ marginBottom: 0 }}>
                {displayName(advanceNode.playerA)} vs{" "}
                {displayName(advanceNode.playerB)}
              </Paragraph>
            </div>

            <div>
              <Text strong>Winner</Text>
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
                          label: displayName(advanceNode.playerA),
                          value: advanceNode.playerA.id,
                        },
                      ]
                    : []),
                  ...(advanceNode.playerB
                    ? [
                        {
                          label: displayName(advanceNode.playerB),
                          value: advanceNode.playerB.id,
                        },
                      ]
                    : []),
                  {
                    label: "No winner (null)",
                    value: "__NULL__",
                  },
                ]}
              />
            </div>

            <div>
              <Text strong>Reason (required)</Text>
              <TextArea
                value={advanceReason}
                onChange={(event) => setAdvanceReason(event.target.value)}
                minLength={3}
                maxLength={200}
                showCount
                rows={3}
                placeholder="Explain why this pairing must be decided manually..."
                style={{ marginTop: 8 }}
              />
            </div>
          </Space>
        )}
      </Modal>
    </Space>
  );
}
