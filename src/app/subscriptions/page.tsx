"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, App, Button, Card, Drawer, Input, Select, Space, Table, Tag, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { CrownOutlined, ReloadOutlined, SettingOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";
import { SUBSCRIPTION_STATUSES, type AdminSubscription, type AdminSubscriptionPage, type SubscriptionPlatform, type SubscriptionStatus } from "@/types/billing";
import { storeErrorMessage } from "@/lib/store-errors";
import { useFormat, useT } from "@i18n";
import { PageHeader, ShortId } from "@components/admin-ui";
import { EnvironmentTag, SubscriptionPlatformTag, SubscriptionStatusTag, SubscriptionPanel } from "@components/subscription/subscription-panel";
import { subscriptionStatusLabel } from "@/lib/billing-labels";

const { Text } = Typography;

const PAGE_SIZE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Subscriptions across all players. Store subscriptions are billed and cancelled by the App Store and Google Play;
 * this page only shows them. Access granted here (manual) can be given and taken away from the player's panel.
 */
export default function SubscriptionsPage() {
  const t = useT();
  const { dateTime } = useFormat();
  const { message } = App.useApp();

  const [rows, setRows] = useState<AdminSubscription[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<SubscriptionStatus | "ALL">("ALL");
  const [platform, setPlatform] = useState<SubscriptionPlatform | "ALL">("ALL");
  const [cursor, setCursor] = useState<string | null>(null);
  const [previousCursors, setPreviousCursors] = useState<(string | null)[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [openUserId, setOpenUserId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = { limit: PAGE_SIZE };
      if (cursor) params.cursor = cursor;
      if (status !== "ALL") params.status = status;
      if (platform !== "ALL") params.platform = platform;
      const { data } = await api.get<AdminSubscriptionPage>("/api/v1/admin/subscriptions", { params });
      setRows(data.items ?? []);
      setNextCursor(data.nextCursor ?? null);
    } catch (err) {
      setError(storeErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [cursor, status, platform, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetPagination = () => {
    setCursor(null);
    setPreviousCursors([]);
    setNextCursor(null);
  };

  const columns: TableColumnsType<AdminSubscription> = [
    {
      title: t("Player"),
      dataIndex: "userId",
      key: "userId",
      render: (value: string) => <ShortId id={value} />,
    },
    {
      title: t("Source"),
      key: "platform",
      render: (_, row) => <SubscriptionPlatformTag platform={row.platform} />,
    },
    {
      title: t("Product"),
      dataIndex: "productId",
      key: "productId",
      render: (value: string) => <Text code style={{ fontSize: 12 }}>{value}</Text>,
    },
    {
      title: t("Status"),
      key: "status",
      render: (_, row) => <SubscriptionStatusTag status={row.status} />,
    },
    {
      title: t("Ends"),
      dataIndex: "currentPeriodEnd",
      key: "currentPeriodEnd",
      render: (value: string) => <Text style={{ fontSize: 12 }}>{dateTime(value)}</Text>,
    },
    {
      title: t("Renews"),
      dataIndex: "autoRenew",
      key: "autoRenew",
      width: 110,
      render: (value: boolean) => (
        <Tag color={value ? "success" : "default"} bordered={false} style={{ marginInlineEnd: 0 }}>
          {value ? t("Yes") : t("No")}
        </Tag>
      ),
    },
    {
      title: t("Environment"),
      key: "environment",
      render: (_, row) => <EnvironmentTag environment={row.environment} />,
    },
    {
      title: t("Actions"),
      key: "actions",
      align: "end",
      width: 120,
      render: (_, row) => (
        <Button size="small" icon={<SettingOutlined />} onClick={() => setOpenUserId(row.userId)}>
          {t("Manage")}
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <PageHeader
        icon={<CrownOutlined />}
        title={t("Subscriptions")}
        subtitle={t("Every player's subscription: from the stores, and access given here.")}
        extra={
          <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
            {t("Refresh")}
          </Button>
        }
      />

      <Alert
        type="info"
        showIcon
        message={t("Store subscriptions are billed and cancelled by the App Store and Google Play.")}
        description={t("Access given here is a manual grant. It can be taken away here, from the player's panel. A store subscription is cancelled in the store.")}
        style={{ marginBottom: 20 }}
      />

      {error && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load the subscriptions.")}
          description={error}
          action={
            <Button size="small" onClick={() => void load()}>
              {t("Try again")}
            </Button>
          }
          style={{ marginBottom: 20 }}
        />
      )}

      <Card style={{ marginBottom: 16 }}>
        <Space wrap size="middle">
          <Select
            value={status}
            style={{ width: 220 }}
            onChange={(value) => {
              setStatus(value);
              resetPagination();
            }}
            options={[
              { value: "ALL", label: t("All statuses") },
              ...SUBSCRIPTION_STATUSES.map((value) => ({ value, label: subscriptionStatusLabel(value, t) })),
            ]}
            aria-label={t("Status")}
          />
          <Select
            value={platform}
            style={{ width: 200 }}
            onChange={(value) => {
              setPlatform(value);
              resetPagination();
            }}
            options={[
              { value: "ALL", label: t("All sources") },
              { value: "APPLE", label: "App Store" },
              { value: "GOOGLE", label: "Google Play" },
              { value: "MANUAL", label: t("Granted here") },
            ]}
            aria-label={t("Source")}
          />
          <Input.Search
            allowClear
            placeholder={t("Player ID (UUID)")}
            style={{ width: "min(340px, calc(100vw - 100px))" }}
            onSearch={(value) => {
              const trimmed = value.trim();
              if (!trimmed) return;
              if (!UUID.test(trimmed)) {
                message.warning(t("Enter a full player ID (UUID)."));
                return;
              }
              setOpenUserId(trimmed);
            }}
          />
        </Space>
      </Card>

      <Card>
        <Table<AdminSubscription>
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={rows}
          loading={loading}
          pagination={false}
          scroll={{ x: 1000 }}
          locale={{ emptyText: t("No subscriptions match these filters.") }}
        />
        <Space style={{ marginTop: 16, justifyContent: "flex-end", width: "100%" }}>
          <Button
            disabled={previousCursors.length === 0 || loading}
            onClick={() => {
              const previous = previousCursors[previousCursors.length - 1];
              setPreviousCursors((list) => list.slice(0, -1));
              setCursor(previous ?? null);
            }}
          >
            {t("Previous")}
          </Button>
          <Button
            type="primary"
            disabled={!nextCursor || loading}
            onClick={() => {
              setPreviousCursors((list) => [...list, cursor]);
              setCursor(nextCursor);
            }}
          >
            {t("Next")}
          </Button>
        </Space>
      </Card>

      <Drawer
        title={t("Subscription")}
        width={640}
        open={openUserId !== null}
        onClose={() => setOpenUserId(null)}
        destroyOnHidden
      >
        {openUserId && (
          <Space direction="vertical" size={12} style={{ width: "100%" }}>
            <Text type="secondary">
              {t("Player")}: <ShortId id={openUserId} />
            </Text>
            <SubscriptionPanel key={openUserId} userId={openUserId} onChanged={() => void load()} />
          </Space>
        )}
      </Drawer>
    </div>
  );
}
