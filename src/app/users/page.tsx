
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Drawer,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import { App } from "antd";
import type { TableColumnsType } from "antd";
import {
  SearchOutlined,
  UserOutlined,
  ReloadOutlined,
  StopOutlined,
  CheckCircleOutlined,
  EyeOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useFormat, useT } from "@i18n";
import { useLocale } from "@contexts/locale";
import dynamic from "next/dynamic";

// The wallet, inventory and subscription panels load when a player's details open (they are not needed for the list).
const UserStorePanel = dynamic(
  () => import("@components/users/user-store-panel").then((module) => module.UserStorePanel),
  { ssr: false, loading: () => <Spin /> },
);

const { Title, Text } = Typography;
const { confirm } = Modal;

type User = {
  id: string;
  username: string;
  displayName?: string | null;
  email?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  role: "PLAYER" | "ADMIN" | "SUPER_ADMIN";
  status: "ACTIVE" | "BANNED";
  language: "ar" | "en";
  isProfileComplete: boolean;
  banReason?: string | null;
  bannedAt?: string | null;
  lastSeenAt?: string | null;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  stats?: Record<string, unknown> | null;
};

type UserDetails = User & {
  recentSessions: Array<{
    id: string;
    platform: string;
    deviceId: string;
    appVersion?: string | null;
    ip?: string | null;
    createdAt: string;
    lastUsedAt: string;
    expiresAt: string;
    revokedAt?: string | null;
    revokeReason?: string | null;
  }>;
  social: {
    friends: number;
    blocksGiven: number;
    blocksReceived: number;
  };
};

type Filters = {
  q: string;
  role?: string;
  status?: string;
  deleted?: string;
};

type RatingReason =
  | "MATCH_WIN"
  | "MATCH_LOSS"
  | "WITHDRAW"
  | "TOURNAMENT_BONUS"
  | "ADMIN_ADJUST";

type RatingChange = {
  id: string;
  userId: string;
  delta: number;
  before: number;
  after: number;
  reason: RatingReason;
  matchId?: string | null;
  tournamentId?: string | null;
  actorId?: string | null;
  note?: string | null;
  createdAt: string;
};

type RatingTier = Record<string, unknown>;

type RatingHistoryResponse = {
  items: RatingChange[];
  nextCursor: string | Record<string, unknown> | null;
};

type RatingAdjustResponse = {
  change: RatingChange;
  tier: RatingTier;
};

export default function UsersPage() {
  const t = useT();
  const { dateTime: formatDate } = useFormat();
  const { locale } = useLocale();
  const router = useRouter();
  // `?q=` opens the list already searched (the token purchases and subscriptions pages link a player ID here).
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

const [ratingHistory, setRatingHistory] = useState<RatingChange[]>([]);
const [ratingCursor, setRatingCursor] = useState<
  RatingHistoryResponse["nextCursor"]
>(null);
const [ratingLoading, setRatingLoading] = useState(false);
const [ratingLoadingMore, setRatingLoadingMore] = useState(false);
const [ratingError, setRatingError] = useState("");

const [ratingModalOpen, setRatingModalOpen] = useState(false);
const [ratingDelta, setRatingDelta] = useState("");
const [ratingReason, setRatingReason] = useState("");
const [ratingSubmitting, setRatingSubmitting] = useState(false);
const [ratingResult, setRatingResult] =
  useState<RatingAdjustResponse | null>(null);

  const { modal, message: messageApi } = App.useApp();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const [filters, setFilters] = useState<Filters>({ q: initialQuery });
  const [searchInput, setSearchInput] = useState(initialQuery);

  const [selectedUser, setSelectedUser] = useState<UserDetails | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [banReason, setBanReason] = useState("");
  const [banModalOpen, setBanModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const requestId = useRef(0);

const loadRatingHistory = async (
  userId: string,
  cursor?: RatingHistoryResponse["nextCursor"],
  append = false,
) => {
  if (append) {
    setRatingLoadingMore(true);
  } else {
    setRatingLoading(true);
    setRatingError("");
  }

  try {
    const params: Record<string, string | number> = { limit: 20 };

    if (cursor) {
      params.cursor =
        typeof cursor === "string" ? cursor : JSON.stringify(cursor);
    }

    const response = await api.get<RatingHistoryResponse>(
      `/api/v1/admin/users/${encodeURIComponent(userId)}/rating-history`,
      { params },
    );

    const result = response.data;

    setRatingHistory((previous) =>
      append ? [...previous, ...result.items] : result.items,
    );
    setRatingCursor(result.nextCursor ?? null);
  } catch (err: any) {
    setRatingError(
      err.response?.data?.message ?? t("Failed to load rating history."),
    );
  } finally {
    setRatingLoading(false);
    setRatingLoadingMore(false);
  }
};

const submitRatingAdjustment = async () => {
  if (!selectedUser) return;

  const delta = Number(ratingDelta);
  const reason = ratingReason.trim();

  if (
    ratingDelta.trim() === "" ||
    !Number.isFinite(delta) ||
    !Number.isInteger(delta) ||
    delta === 0 ||
    delta < -10000 ||
    delta > 10000
  ) {
    messageApi.error(
      t("Enter a non-zero whole number between -10000 and 10000."),
    );
    return;
  }

  if (reason.length < 3 || reason.length > 200) {
    messageApi.error(t("Reason must be between 3 and 200 characters."));
    return;
  }

  setRatingSubmitting(true);

  try {
    const response = await api.post<RatingAdjustResponse>(
      `/api/v1/admin/users/${encodeURIComponent(selectedUser.id)}/rating-adjust`,
      { delta, reason },
    );

    setRatingResult(response.data);
    setRatingModalOpen(false);
    setRatingDelta("");
    setRatingReason("");

    await loadRatingHistory(selectedUser.id);

    messageApi.success(t("Player rating adjusted successfully."));
  } catch (err: any) {
    messageApi.error(
      err.response?.data?.message ?? t("Failed to adjust player rating."),
    );
  } finally {
    setRatingSubmitting(false);
  }
};

  const loadUsers = useCallback(
    async (cursor?: string, append = false, currentFilters = filters) => {
      const id = ++requestId.current;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError("");
      }

      try {
        const params: Record<string, string | number> = {
          limit: 20,
        };

        if (cursor) params.cursor = cursor;
        if (currentFilters.q.trim()) {
          params.q = currentFilters.q.trim();
        }
        if (currentFilters.role) params.role = currentFilters.role;
        if (currentFilters.status) params.status = currentFilters.status;

        if (currentFilters.deleted === "true") params.deleted = "true";
        if (currentFilters.deleted === "false") params.deleted = "false";

        const response = await api.get("/api/v1/admin/users", {
          params,
        });

        if (id !== requestId.current) return;

        const result = response.data;
        const items: User[] = Array.isArray(result.items)
          ? result.items
          : [];

        setUsers((previous) => (append ? [...previous, ...items] : items));
        setNextCursor(result.nextCursor ?? null);
      } catch (err: any) {
        if (id !== requestId.current) return;

        setError(
          err.response?.data?.message ?? t("Failed to load users."),
        );
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [filters],
  );

  useEffect(() => {
    void loadUsers(undefined, false, filters);
  }, [filters, loadUsers]);

  const refreshUsers = () => {
    void loadUsers(undefined, false, filters);
  };

  const applySearch = () => {
    setFilters((previous) => ({ ...previous, q: searchInput }));
  };

  const updateFilter = (key: keyof Filters, value?: string) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value || undefined,
    }));
  };

  const openDetails = async (user: User) => {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setSelectedUser(null);

    try {
      const response = await api.get(
        `/api/v1/admin/users/${encodeURIComponent(user.id)}`,
      );

      setSelectedUser(response.data);
      setRatingHistory([]);
setRatingCursor(null);
setRatingError("");
void loadRatingHistory(user.id);
    } catch (err: any) {
      messageApi.error(
        err.response?.data?.message ?? t("Failed to load user details."),
      );
      setDetailsOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  const submitBan = async () => {
    if (!selectedUser) return;

    setActionLoading(true);

    try {
      await api.post(
        `/api/v1/admin/users/${encodeURIComponent(selectedUser.id)}/ban`,
        { reason: banReason.trim() || undefined },
      );

      messageApi.success(t("User banned successfully."));
      setBanModalOpen(false);
      setBanReason("");
      setDetailsOpen(false);
      setSelectedUser(null);
      await loadUsers();
    } catch (err: any) {
      messageApi.error(
        err.response?.data?.message ?? t("Failed to ban user."),
      );
    } finally {
      setActionLoading(false);
    }
  };




const unbanUser = (user: User) => {
  modal.confirm({
    title: t("Unban this user?"),
    content: t("The account @{username} will be allowed to sign in again.", {
      username: user.username,
    }),
    okText: t("Unban"),
    cancelText: t("Cancel"),
    okButtonProps: { danger: false },
    onOk: async () => {
      try {
        await api.post(`/api/v1/admin/users/${user.id}/unban`);

        message.success(t("User unbanned successfully"));
        await loadUsers();
      } catch (error: any) {
        message.error(
          error.response?.data?.message ??
            t("Failed to unban user"),
        );
        throw error;
      }
    },
  });
};



  const columns: TableColumnsType<User> = [
    {
      title: t("User"),
      key: "user",
      render: (_, user) => (
        <Space>
          <Avatar src={user.avatarUrl} icon={<UserOutlined />} />
          <div>
            <Text strong>{user.displayName || user.username}</Text>
            <br />
            <Text type="secondary">@{user.username}</Text>
          </div>
        </Space>
      ),
    },
    {
      title: t("Email / Phone"),
      key: "contact",
      render: (_, user) => (
        <div>
          <div>{user.email || "—"}</div>
          <Text type="secondary">{user.phone || "—"}</Text>
        </div>
      ),
    },
    {
      title: t("Role"),
      dataIndex: "role",
      render: (role: User["role"]) => {
        const color =
          role === "SUPER_ADMIN"
            ? "purple"
            : role === "ADMIN"
              ? "blue"
              : "default";

        return (
          <Tag color={color}>
            {locale === "ar" ? t(`role.${role}`) : role}
          </Tag>
        );
      },
    },
    {
      title: t("Status"),
      dataIndex: "status",
      render: (status: User["status"]) => (
        <Tag color={status === "ACTIVE" ? "success" : "error"}>
          {t(status)}
        </Tag>
      ),
    },
    {
      title: t("Created"),
      dataIndex: "createdAt",
      render: (value: string) => formatDate(value),
    },
    {
      title: t("Actions"),
      key: "actions",
      render: (_, user) => (
        <Space>
          <Button
            icon={<EyeOutlined />}
            onClick={() => void openDetails(user)}
          >
            {t("Details")}
          </Button>

          {user.status === "BANNED" ? (
            <Button
              type="primary"
              ghost
              icon={<CheckCircleOutlined />}
              onClick={() => unbanUser(user)}
            >
              {t("Unban")}
            </Button>
          ) : (
            <Button
              danger
              icon={<StopOutlined />}
              onClick={() => {
                setSelectedUser(user as UserDetails);
                setBanReason("");
                setBanModalOpen(true);
              }}
            >
              {t("Ban")}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>

      <Space
        align="center"
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
      >
        <div>
          <Title level={2} style={{ marginBottom: 4 }}>
            {t("Users Management")}
          </Title>
          <Text type="secondary">
            {t("Search, filter and manage platform accounts.")}
          </Text>
        </div>

        <Button
          icon={<ReloadOutlined />}
          onClick={refreshUsers}
          loading={loading}
        >
          {t("Refresh")}
        </Button>
      </Space>

      <Card style={{ marginBottom: 20 }}>
        <Row gutter={[12, 12]}>
          <Col xs={24} md={8}>
            <Input
              allowClear
              value={searchInput}
              prefix={<SearchOutlined />}
              placeholder={t("Search username, email, phone or ID")}
              maxLength={60}
              onChange={(event) => setSearchInput(event.target.value)}
              onPressEnter={applySearch}
            />
          </Col>

          <Col xs={12} md={4}>
            <Select
              allowClear
              placeholder={t("All roles")}
              style={{ width: "100%" }}
              value={filters.role}
              onChange={(value) => updateFilter("role", value)}
              options={[
                { label: t("Player"), value: "PLAYER" },
                { label: t("Admin"), value: "ADMIN" },
                { label: t("Super Admin"), value: "SUPER_ADMIN" },
              ]}
            />
          </Col>

          <Col xs={12} md={4}>
            <Select
              allowClear
              placeholder={t("All statuses")}
              style={{ width: "100%" }}
              value={filters.status}
              onChange={(value) => updateFilter("status", value)}
              options={[
                { label: t("Active"), value: "ACTIVE" },
                { label: t("Banned"), value: "BANNED" },
              ]}
            />
          </Col>

          <Col xs={12} md={4}>
            <Select
              style={{ width: "100%" }}
              value={filters.deleted ?? "all"}
              onChange={(value) =>
                updateFilter("deleted", value === "all" ? undefined : value)
              }
              options={[
                { label: t("All accounts"), value: "all" },
                { label: t("Live accounts"), value: "false" },
                { label: t("Deleted accounts"), value: "true" },
              ]}
            />
          </Col>

          <Col xs={12} md={4}>
            <Button
              type="primary"
              block
              icon={<SearchOutlined />}
              onClick={applySearch}
            >
              {t("Search")}
            </Button>
          </Col>
        </Row>
      </Card>

      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          style={{ marginBottom: 16 }}
          action={
            <Button size="small" onClick={refreshUsers}>
              {t("Retry")}
            </Button>
          }
        />
      )}

      <Card>
        <Table<User>
          rowKey="id"
          columns={columns}
          dataSource={users}
          loading={loading}
          pagination={false}
          scroll={{ x: 1050 }}
          locale={{ emptyText: t("No users found") }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginTop: 20,
          }}
        >
          <Button
            disabled={!nextCursor || loading}
            loading={loadingMore}
            onClick={() => {
              if (nextCursor) {
                void loadUsers(nextCursor, true);
              }
            }}
          >
            {t("Load more")}
          </Button>
        </div>
      </Card>

      <Drawer
        title={t("User Details")}
        width={600}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      >
        {detailsLoading ? (
          <Spin />
        ) : selectedUser ? (
          <Space direction="vertical" size="large" style={{ width: "100%" }}>
            <Space
              align="center"
              style={{ width: "100%", justifyContent: "space-between" }}
            >
              <Space>
                <Avatar
                  size={64}
                  src={selectedUser.avatarUrl}
                  icon={<UserOutlined />}
                />
                <div>
                  <Title level={4} style={{ margin: 0 }}>
                    {selectedUser.displayName || selectedUser.username}
                  </Title>
                  <Text type="secondary">@{selectedUser.username}</Text>
                </div>
              </Space>

              <Button
                icon={<ThunderboltOutlined />}
                onClick={() =>
                  router.push(`/matches?userId=${selectedUser.id}`)
                }
              >
                {t("View matches")}
              </Button>
            </Space>

            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label={t("ID")}>
                {selectedUser.id}
              </Descriptions.Item>
              <Descriptions.Item label={t("Email")}>
                {selectedUser.email || "—"}
              </Descriptions.Item>
              <Descriptions.Item label={t("Phone")}>
                {selectedUser.phone || "—"}
              </Descriptions.Item>
              <Descriptions.Item label={t("Role")}>
                {locale === "ar"
                  ? t(`role.${selectedUser.role}`)
                  : selectedUser.role}
              </Descriptions.Item>
              <Descriptions.Item label={t("Status")}>
                {t(selectedUser.status)}
              </Descriptions.Item>
              <Descriptions.Item label={t("Language")}>
                {selectedUser.language === "ar"
                  ? t("Arabic")
                  : selectedUser.language === "en"
                    ? t("English")
                    : selectedUser.language}
              </Descriptions.Item>
              <Descriptions.Item label={t("Profile complete")}>
                {selectedUser.isProfileComplete ? t("Yes") : t("No")}
              </Descriptions.Item>
              <Descriptions.Item label={t("Created")}>
                {formatDate(selectedUser.createdAt)}
              </Descriptions.Item>
              <Descriptions.Item label={t("Last seen")}>
                {formatDate(selectedUser.lastSeenAt)}
              </Descriptions.Item>
              <Descriptions.Item label={t("Ban reason")}>
                {selectedUser.banReason || "—"}
              </Descriptions.Item>
              <Descriptions.Item label={t("Deleted at")}>
                {formatDate(selectedUser.deletedAt)}
              </Descriptions.Item>
            </Descriptions>

            <Title level={5}>{t("Social")}</Title>
            <Row gutter={12}>
              <Col span={8}>
                <Card size="small">
                  <Text type="secondary">{t("Friends")}</Text>
                  <Title level={4}>
                    {selectedUser.social?.friends ?? 0}
                  </Title>
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Text type="secondary">{t("Blocks given")}</Text>
                  <Title level={4}>
                    {selectedUser.social?.blocksGiven ?? 0}
                  </Title>
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Text type="secondary">{t("Blocks received")}</Text>
                  <Title level={4}>
                    {selectedUser.social?.blocksReceived ?? 0}
                  </Title>
                </Card>
              </Col>
            </Row>

<Divider />

<Space
  style={{
    width: "100%",
    justifyContent: "space-between",
  }}
>
  <Title level={5} style={{ margin: 0 }}>
    {t("Rating History")}
  </Title>

  <Button
    type="primary"
    onClick={() => {
      setRatingDelta("");
      setRatingReason("");
      setRatingResult(null);
      setRatingModalOpen(true);
    }}
  >
    {t("Adjust Rating")}
  </Button>
</Space>

{ratingError && (
  <Alert
    type="error"
    showIcon
    message={ratingError}
    action={
      <Button
        size="small"
        onClick={() => void loadRatingHistory(selectedUser.id)}
      >
        {t("Retry")}
      </Button>
    }
  />
)}

<Table<RatingChange>
  rowKey="id"
  size="small"
  loading={ratingLoading}
  pagination={false}
  scroll={{ x: 650 }}
  dataSource={ratingHistory}
  columns={[
    {
      title: t("Date"),
      dataIndex: "createdAt",
      render: (value: string) => formatDate(value),
    },
    {
      title: t("Change"),
      dataIndex: "delta",
      render: (value: number) => (
        <Tag color={value > 0 ? "success" : "error"}>
          {value > 0 ? `+${value}` : value}
        </Tag>
      ),
    },
    {
      title: t("Before"),
      dataIndex: "before",
    },
    {
      title: t("After"),
      dataIndex: "after",
    },
    {
      title: t("Reason"),
      dataIndex: "reason",
      render: (value: RatingReason) => (
        <Tag color={value === "ADMIN_ADJUST" ? "purple" : "default"}>
          {t(value)}
        </Tag>
      ),
    },
    {
      title: t("Note"),
      dataIndex: "note",
      render: (value?: string | null) => value || "—",
    },
  ]}
/>

{ratingCursor && (
  <Button
    block
    loading={ratingLoadingMore}
    disabled={ratingLoading}
    onClick={() =>
      void loadRatingHistory(
        selectedUser.id,
        ratingCursor,
        true,
      )
    }
  >
    {t("Load more rating history")}
  </Button>
)}

            <UserStorePanel userId={selectedUser.id} />

            <Title level={5}>{t("Recent sessions")}</Title>
            {selectedUser.recentSessions?.length ? (
              selectedUser.recentSessions.map((session) => (
                <Card key={session.id} size="small">
                  <Text strong>{session.platform}</Text>
                  <br />
                  <Text type="secondary">
                    {t("Device: {id}", { id: session.deviceId })}
                  </Text>
                  <br />
                  <Text type="secondary">
                    {t("Last used: {date}", {
                      date: formatDate(session.lastUsedAt),
                    })}
                  </Text>
                  <br />
                  <Tag color={session.revokedAt ? "default" : "success"}>
                    {session.revokedAt ? t("Revoked") : t("Not revoked")}
                  </Tag>
                </Card>
              ))
            ) : (
              <Text type="secondary">{t("No sessions found.")}</Text>
            )}
          </Space>
        ) : null}
      </Drawer>

      <Modal
        title={t("Ban user")}
        open={banModalOpen}
        confirmLoading={actionLoading}
        okText={t("Ban user")}
        okButtonProps={{ danger: true }}
        cancelText={t("Cancel")}
        onCancel={() => setBanModalOpen(false)}
        onOk={() => void submitBan()}
      >
        <Text>
          {t("Ban @{username}? This will sign the account out everywhere.", {
            username: selectedUser?.username ?? "",
          })}
        </Text>

        <Input.TextArea
          value={banReason}
          onChange={(event) => setBanReason(event.target.value)}
          maxLength={500}
          showCount
          rows={4}
          placeholder={t("Reason for the ban (optional)")}
          style={{ marginTop: 16 }}
        />
      </Modal>
      <Modal
  title={t("Adjust Rating — @{username}", {
    username: selectedUser?.username ?? "",
  })}
  open={ratingModalOpen}
  confirmLoading={ratingSubmitting}
  okText={t("Apply Adjustment")}
  cancelText={t("Cancel")}
  onCancel={() => setRatingModalOpen(false)}
  onOk={() => void submitRatingAdjustment()}
  destroyOnHidden
>
  <Alert
    type="info"
    showIcon
    message={t("Positive values add points; negative values subtract points.")}
    description={t("The adjustment is recorded in the rating ledger and audit log.")}
    style={{ marginBottom: 16 }}
  />

  <Space direction="vertical" size="middle" style={{ width: "100%" }}>
    <div>
      <Text strong>{t("Points adjustment")}</Text>
      <Input
        type="number"
        value={ratingDelta}
        onChange={(event) => setRatingDelta(event.target.value)}
        placeholder={t("Example: 100 or -50")}
        min={-10000}
        max={10000}
        style={{ marginTop: 8 }}
      />
    </div>

    <div>
      <Text strong>{t("Reason")}</Text>
      <Input.TextArea
        value={ratingReason}
        onChange={(event) => setRatingReason(event.target.value)}
        placeholder={t("Explain why this adjustment is needed")}
        minLength={3}
        maxLength={200}
        showCount
        rows={4}
        style={{ marginTop: 8 }}
      />
    </div>
  </Space>
</Modal>
<Modal
  title={t("Rating Adjustment Result")}
  open={Boolean(ratingResult)}
  footer={[
    <Button
      key="close"
      type="primary"
      onClick={() => setRatingResult(null)}
    >
      {t("Close")}
    </Button>,
  ]}
  onCancel={() => setRatingResult(null)}
>
  {ratingResult && (

<Descriptions bordered column={1} size="middle">
  <Descriptions.Item label={t("Points adjusted")}>
    <Typography.Text
      strong
      type={ratingResult.change.delta > 0 ? "success" : "danger"}
    >
      {ratingResult.change.delta > 0 ? "+" : ""}
      {ratingResult.change.delta}
    </Typography.Text>
  </Descriptions.Item>

  <Descriptions.Item label={t("Rating before")}>
    {ratingResult.change.before}
  </Descriptions.Item>

  <Descriptions.Item label={t("Rating after")}>
    <Typography.Text strong>
      {ratingResult.change.after}
    </Typography.Text>
  </Descriptions.Item>

  <Descriptions.Item label={t("Reason")}>
    {ratingResult.change.note ||
      (ratingResult.change.reason && t(ratingResult.change.reason)) ||
      "—"}
  </Descriptions.Item>

  <Descriptions.Item label={t("Tier")}>
    <Space direction="vertical" size={2}>
      <Typography.Text strong>
        {String(ratingResult.tier.titleAr ?? "—")}
      </Typography.Text>
      <Typography.Text type="secondary">
        {String(ratingResult.tier.titleEn ?? "—")}
      </Typography.Text>
    </Space>
  </Descriptions.Item>

  <Descriptions.Item label={t("Tier minimum")}>
    {String(ratingResult.tier.min ?? "—")}
  </Descriptions.Item>

  <Descriptions.Item label={t("Tier suit")}>
    {String(ratingResult.tier.suit ?? "—")}
  </Descriptions.Item>
</Descriptions>

  )}
</Modal>
    </div>
  );
}
