
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  Card,
  Col,
  Descriptions,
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
} from "@ant-design/icons";
import { api } from "@/lib/api";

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

const formatDate = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
};

export default function UsersPage() {
  const { modal, message: messageApi } = App.useApp();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const [filters, setFilters] = useState<Filters>({ q: "" });
  const [searchInput, setSearchInput] = useState("");

  const [selectedUser, setSelectedUser] = useState<UserDetails | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [banReason, setBanReason] = useState("");
  const [banModalOpen, setBanModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const requestId = useRef(0);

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
          err.response?.data?.message ?? "Failed to load users.",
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
    } catch (err: any) {
      messageApi.error(
        err.response?.data?.message ?? "Failed to load user details.",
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

      messageApi.success("User banned successfully.");
      setBanModalOpen(false);
      setBanReason("");
      setDetailsOpen(false);
      setSelectedUser(null);
      await loadUsers();
    } catch (err: any) {
      messageApi.error(
        err.response?.data?.message ?? "Failed to ban user.",
      );
    } finally {
      setActionLoading(false);
    }
  };


const unbanUser = (user: User) => {
  modal.confirm({
    title: "Unban this user?",
    content: `The account @${user.username} will be allowed to sign in again.`,
    okText: "Unban",
    cancelText: "Cancel",
    okButtonProps: { danger: false },
    onOk: async () => {
      try {
        await api.post(`/api/v1/admin/users/${user.id}/unban`);

        message.success("User unbanned successfully");
        await loadUsers();
      } catch (error: any) {
        message.error(
          error.response?.data?.message ??
            "Failed to unban user",
        );
        throw error;
      }
    },
  });
};

  const columns: TableColumnsType<User> = [
    {
      title: "User",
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
      title: "Email / Phone",
      key: "contact",
      render: (_, user) => (
        <div>
          <div>{user.email || "—"}</div>
          <Text type="secondary">{user.phone || "—"}</Text>
        </div>
      ),
    },
    {
      title: "Role",
      dataIndex: "role",
      render: (role: User["role"]) => {
        const color =
          role === "SUPER_ADMIN"
            ? "purple"
            : role === "ADMIN"
              ? "blue"
              : "default";

        return <Tag color={color}>{role}</Tag>;
      },
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status: User["status"]) => (
        <Tag color={status === "ACTIVE" ? "success" : "error"}>
          {status}
        </Tag>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      render: formatDate,
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, user) => (
        <Space>
          <Button
            icon={<EyeOutlined />}
            onClick={() => void openDetails(user)}
          >
            Details
          </Button>

          {user.status === "BANNED" ? (
            <Button
              type="primary"
              ghost
              icon={<CheckCircleOutlined />}
              onClick={() => unbanUser(user)}
            >
              Unban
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
              Ban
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
            Users Management
          </Title>
          <Text type="secondary">
            Search, filter and manage platform accounts.
          </Text>
        </div>

        <Button
          icon={<ReloadOutlined />}
          onClick={refreshUsers}
          loading={loading}
        >
          Refresh
        </Button>
      </Space>

      <Card style={{ marginBottom: 20 }}>
        <Row gutter={[12, 12]}>
          <Col xs={24} md={8}>
            <Input
              allowClear
              value={searchInput}
              prefix={<SearchOutlined />}
              placeholder="Search username, email, phone or ID"
              maxLength={60}
              onChange={(event) => setSearchInput(event.target.value)}
              onPressEnter={applySearch}
            />
          </Col>

          <Col xs={12} md={4}>
            <Select
              allowClear
              placeholder="All roles"
              style={{ width: "100%" }}
              value={filters.role}
              onChange={(value) => updateFilter("role", value)}
              options={[
                { label: "Player", value: "PLAYER" },
                { label: "Admin", value: "ADMIN" },
                { label: "Super Admin", value: "SUPER_ADMIN" },
              ]}
            />
          </Col>

          <Col xs={12} md={4}>
            <Select
              allowClear
              placeholder="All statuses"
              style={{ width: "100%" }}
              value={filters.status}
              onChange={(value) => updateFilter("status", value)}
              options={[
                { label: "Active", value: "ACTIVE" },
                { label: "Banned", value: "BANNED" },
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
                { label: "All accounts", value: "all" },
                { label: "Live accounts", value: "false" },
                { label: "Deleted accounts", value: "true" },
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
              Search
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
              Retry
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
          locale={{ emptyText: "No users found" }}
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
            Load more
          </Button>
        </div>
      </Card>

      <Drawer
        title="User Details"
        width={600}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      >
        {detailsLoading ? (
          <Spin />
        ) : selectedUser ? (
          <Space direction="vertical" size="large" style={{ width: "100%" }}>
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

            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="ID">
                {selectedUser.id}
              </Descriptions.Item>
              <Descriptions.Item label="Email">
                {selectedUser.email || "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Phone">
                {selectedUser.phone || "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Role">
                {selectedUser.role}
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                {selectedUser.status}
              </Descriptions.Item>
              <Descriptions.Item label="Language">
                {selectedUser.language}
              </Descriptions.Item>
              <Descriptions.Item label="Profile complete">
                {selectedUser.isProfileComplete ? "Yes" : "No"}
              </Descriptions.Item>
              <Descriptions.Item label="Created">
                {formatDate(selectedUser.createdAt)}
              </Descriptions.Item>
              <Descriptions.Item label="Last seen">
                {formatDate(selectedUser.lastSeenAt)}
              </Descriptions.Item>
              <Descriptions.Item label="Ban reason">
                {selectedUser.banReason || "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Deleted at">
                {formatDate(selectedUser.deletedAt)}
              </Descriptions.Item>
            </Descriptions>

            <Title level={5}>Social</Title>
            <Row gutter={12}>
              <Col span={8}>
                <Card size="small">
                  <Text type="secondary">Friends</Text>
                  <Title level={4}>
                    {selectedUser.social?.friends ?? 0}
                  </Title>
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Text type="secondary">Blocks given</Text>
                  <Title level={4}>
                    {selectedUser.social?.blocksGiven ?? 0}
                  </Title>
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Text type="secondary">Blocks received</Text>
                  <Title level={4}>
                    {selectedUser.social?.blocksReceived ?? 0}
                  </Title>
                </Card>
              </Col>
            </Row>

            <Title level={5}>Recent sessions</Title>
            {selectedUser.recentSessions?.length ? (
              selectedUser.recentSessions.map((session) => (
                <Card key={session.id} size="small">
                  <Text strong>{session.platform}</Text>
                  <br />
                  <Text type="secondary">
                    Device: {session.deviceId}
                  </Text>
                  <br />
                  <Text type="secondary">
                    Last used: {formatDate(session.lastUsedAt)}
                  </Text>
                  <br />
                  <Tag color={session.revokedAt ? "default" : "success"}>
                    {session.revokedAt ? "Revoked" : "Not revoked"}
                  </Tag>
                </Card>
              ))
            ) : (
              <Text type="secondary">No sessions found.</Text>
            )}
          </Space>
        ) : null}
      </Drawer>

      <Modal
        title="Ban user"
        open={banModalOpen}
        confirmLoading={actionLoading}
        okText="Ban user"
        okButtonProps={{ danger: true }}
        cancelText="Cancel"
        onCancel={() => setBanModalOpen(false)}
        onOk={() => void submitBan()}
      >
        <Text>
          Ban @{selectedUser?.username}? This will sign the account out
          everywhere.
        </Text>

        <Input.TextArea
          value={banReason}
          onChange={(event) => setBanReason(event.target.value)}
          maxLength={500}
          showCount
          rows={4}
          placeholder="Reason for the ban (optional)"
          style={{ marginTop: 16 }}
        />
      </Modal>
    </div>
  );
}
