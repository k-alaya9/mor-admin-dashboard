
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  App,
  Button,
  Card,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
  Tooltip,
} from "antd";
import type { TableColumnsType } from "antd";
import {
  ReloadOutlined,
  LogoutOutlined,
  DesktopOutlined,
  MobileOutlined,
  TabletOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

type Platform = "IOS" | "ANDROID" | "WEB";

type Session = {
  id: string;
  deviceId: string;
  platform: Platform;
  appVersion: string | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
};

type SessionListResponse = {
  items: Session[];
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString();
}

function getPlatformLabel(platform: Platform) {
  switch (platform) {
    case "IOS":
      return "iOS";
    case "ANDROID":
      return "Android";
    case "WEB":
      return "Web";
    default:
      return platform;
  }
}

function PlatformIcon({ platform }: { platform: Platform }) {
  if (platform === "IOS") {
    return <MobileOutlined />;
  }

  if (platform === "ANDROID") {
    return <TabletOutlined />;
  }

  return <DesktopOutlined />;
}

function getErrorMessage(error: any) {
  const value =
    error?.response?.data?.message ??
    error?.message ??
    "Something went wrong.";

  return Array.isArray(value) ? value.join(", ") : value;
}

export default function SessionsPage() {
  const { message, modal } = App.useApp();

  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const loadSessions = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get<SessionListResponse>(
        "/api/v1/auth/sessions",
      );

      setSessions(response.data.items ?? []);
    } catch (error: any) {
      message.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const revokeSession = async (session: Session) => {
    setRevokingId(session.id);

    try {
      await api.delete(
        `/api/v1/auth/sessions/${encodeURIComponent(session.id)}`,
      );

      message.success(
        session.current
          ? "Current session revoked. You may need to sign in again."
          : "Device signed out successfully.",
      );

      await loadSessions();
    } catch (error: any) {
      message.error(getErrorMessage(error));
    } finally {
      setRevokingId(null);
    }
  };

  const revokeAllSessions = () => {
    modal.confirm({
      title: "Sign out all devices?",
      content:
        "This will revoke all active sessions, potentially including this device. You may need to sign in again.",
      okText: "Sign out all",
      okButtonProps: { danger: true },
      cancelText: "Cancel",
      onOk: async () => {
        setRevokingAll(true);

        try {
          await api.post("/api/v1/auth/logout-all");

          message.success(
            "All sessions have been revoked. You may need to sign in again.",
          );

          // Avoid another authenticated request here: the current session
          // may already have been revoked.
          setSessions([]);
        } catch (error: any) {
          message.error(getErrorMessage(error));
          throw error;
        } finally {
          setRevokingAll(false);
        }
      },
    });
  };

  const columns: TableColumnsType<Session> = [
    {
      title: "Device",
      key: "device",
      render: (_, record) => (
        <Space align="start">
          <span style={{ fontSize: 20, paddingTop: 2 }}>
            <PlatformIcon platform={record.platform} />
          </span>

          <Space direction="vertical" size={2}>
            <Space wrap>
              <Text strong>{getPlatformLabel(record.platform)}</Text>

              {record.current && (
                <Tag color="success">Current session</Tag>
              )}
            </Space>

            <Text type="secondary" style={{ fontSize: 12 }}>
              Device ID: {record.deviceId}
            </Text>

            {record.appVersion && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                App version: {record.appVersion}
              </Text>
            )}

            {record.userAgent && (
              <Tooltip title={record.userAgent}>
                <Text
                  type="secondary"
                  style={{
                    fontSize: 12,
                    maxWidth: 280,
                    display: "block",
                  }}
                  ellipsis
                >
                  {record.userAgent}
                </Text>
              </Tooltip>
            )}
          </Space>
        </Space>
      ),
    },
    {
      title: "IP Address",
      dataIndex: "ip",
      key: "ip",
      render: (ip: string | null) => ip || "—",
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (value: string) => formatDate(value),
      responsive: ["md"],
    },
    {
      title: "Last Active",
      dataIndex: "lastUsedAt",
      key: "lastUsedAt",
      render: (value: string) => formatDate(value),
    },
    {
      title: "Actions",
      key: "actions",
      align: "right",
      render: (_, record) => (
        <Popconfirm
          title="Sign out this device?"
          description={
            record.current
              ? "You may need to sign in again on this device."
              : "This device will need to sign in again."
          }
          okText="Sign out"
          cancelText="Cancel"
          okButtonProps={{ danger: true }}
          onConfirm={() => revokeSession(record)}
        >
          <Button
            danger
            icon={<LogoutOutlined />}
            loading={revokingId === record.id}
            disabled={revokingAll}
          >
            Sign out
          </Button>
        </Popconfirm>
      ),
    },
  ];

  const currentSessions = sessions.filter(
    (session) => session.current,
  ).length;

  return (
    <div style={{ padding: 24 }}>
      <Space
        align="center"
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
        wrap
      >
        <Space align="start">
          <SafetyCertificateOutlined
            style={{ fontSize: 26, marginTop: 5 }}
          />

          <div>
            <Title level={2} style={{ margin: 0 }}>
              Active Sessions
            </Title>
            <Text type="secondary">
              Review devices signed in to your account and revoke access.
            </Text>
          </div>
        </Space>

        <Space wrap>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => void loadSessions()}
            loading={loading}
            disabled={revokingAll}
          >
            Refresh
          </Button>

          <Button
            danger
            icon={<LogoutOutlined />}
            onClick={revokeAllSessions}
            loading={revokingAll}
            disabled={sessions.length === 0 || !!revokingId}
          >
            Sign out all devices
          </Button>
        </Space>
      </Space>

      <Card style={{ marginBottom: 16 }}>
        <Space size="large" wrap>
          <div>
            <Text type="secondary">Active sessions</Text>
            <Title level={3} style={{ margin: 0 }}>
              {sessions.length}
            </Title>
          </div>

          <div>
            <Text type="secondary">Current session</Text>
            <Title level={3} style={{ margin: 0 }}>
              {currentSessions}
            </Title>
          </div>
        </Space>
      </Card>

      <Card>
        <Table<Session>
          rowKey="id"
          columns={columns}
          dataSource={sessions}
          loading={loading}
          scroll={{ x: 850 }}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            showTotal: (total) => `${total} sessions`,
          }}
          locale={{
            emptyText: "No active sessions found.",
          }}
        />
      </Card>
    </div>
  );
}
