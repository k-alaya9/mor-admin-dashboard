"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Alert, App, Button, Card, Input, Select, Space, Table, Tag, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { ReloadOutlined, WalletOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";
import { storeErrorMessage } from "@/lib/store-errors";
import { PURCHASE_KIND_COLOR, purchaseKindLabel } from "@/lib/store-labels";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useFormat, useT } from "@i18n";
import { PageHeader, ShortId } from "@components/admin-ui";
import type { AdminTokenPurchase, AdminTokenPurchasePage, PurchaseKind, PurchasePlatform, PurchaseStatus } from "@/types/wallet";

const { Text } = Typography;

const PAGE_SIZE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function kindOf(row: AdminTokenPurchase): PurchaseKind {
  if (row.real) return "REAL";
  return row.platform === "MOCK" ? "MOCK" : "SANDBOX";
}

const PLATFORM_COLOR: Record<PurchasePlatform, string> = { APPLE: "geekblue", GOOGLE: "green", MOCK: "purple" };

/**
 * Token pack purchases, newest first. Real, sandbox and test (mock) purchases are labelled apart: only a real purchase
 * is money, and the test ones never count as revenue anywhere in the dashboard.
 */
export default function TokenPurchasesPage() {
  const t = useT();
  const { dateTime } = useFormat();
  const currencyName = useCurrencyName();
  const { message } = App.useApp();

  const [rows, setRows] = useState<AdminTokenPurchase[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [platform, setPlatform] = useState<PurchasePlatform | "ALL">("ALL");
  const [status, setStatus] = useState<PurchaseStatus | "ALL">("ALL");
  const [userId, setUserId] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [previousCursors, setPreviousCursors] = useState<(string | null)[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = { limit: PAGE_SIZE };
      if (cursor) params.cursor = cursor;
      if (platform !== "ALL") params.platform = platform;
      if (status !== "ALL") params.status = status;
      if (userId) params.userId = userId;
      const { data } = await api.get<AdminTokenPurchasePage>("/api/v1/admin/store/purchases", { params });
      setRows(data.items ?? []);
      setNextCursor(data.nextCursor ?? null);
    } catch (err) {
      setError(storeErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [cursor, platform, status, userId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetPagination = () => {
    setCursor(null);
    setPreviousCursors([]);
    setNextCursor(null);
  };

  const columns: TableColumnsType<AdminTokenPurchase> = [
    {
      title: t("Purchased"),
      key: "purchasedAt",
      width: 170,
      render: (_, row) => <Text style={{ fontSize: 12 }}>{dateTime(row.purchasedAt ?? row.createdAt)}</Text>,
    },
    {
      title: t("Kind"),
      key: "kind",
      width: 130,
      render: (_, row) => {
        const kind = kindOf(row);
        return (
          <Tag color={PURCHASE_KIND_COLOR[kind]} style={{ marginInlineEnd: 0 }}>
            {purchaseKindLabel(kind, t)}
          </Tag>
        );
      },
    },
    {
      title: t("Store"),
      dataIndex: "platform",
      key: "platform",
      width: 110,
      render: (value: PurchasePlatform) => (
        <Tag color={PLATFORM_COLOR[value]} style={{ marginInlineEnd: 0 }}>
          {value === "APPLE" ? "App Store" : value === "GOOGLE" ? "Google Play" : t("Mock store")}
        </Tag>
      ),
    },
    {
      title: t("Product"),
      dataIndex: "productId",
      key: "productId",
      render: (value: string) => <Text code style={{ fontSize: 12 }}>{value}</Text>,
    },
    {
      title: t("Tokens"),
      key: "tokens",
      width: 150,
      render: (_, row) => (
        <Text style={{ fontVariantNumeric: "tabular-nums" }}>
          {row.tokens} {currencyName}
          {row.quantity > 1 ? <Text type="secondary"> × {row.quantity}</Text> : null}
        </Text>
      ),
    },
    {
      title: t("Status"),
      key: "status",
      width: 170,
      render: (_, row) =>
        row.status === "REFUNDED" ? (
          <Space direction="vertical" size={0}>
            <Tag color="error" style={{ marginInlineEnd: 0 }}>
              {t("Refunded")}
            </Tag>
            {row.refundedAt && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {dateTime(row.refundedAt)}
              </Text>
            )}
          </Space>
        ) : (
          <Tag color="success" style={{ marginInlineEnd: 0 }}>
            {t("Given")}
          </Tag>
        ),
    },
    {
      title: t("Transaction"),
      dataIndex: "transactionId",
      key: "transactionId",
      render: (value: string) => (
        <Text code copyable={{ text: value }} style={{ fontSize: 12 }}>
          {value.length > 14 ? `${value.slice(0, 14)}…` : value}
        </Text>
      ),
    },
    {
      title: t("Player"),
      dataIndex: "userId",
      key: "userId",
      render: (value: string | null) =>
        value ? (
          <Space size={6}>
            <ShortId id={value} />
            <Link href={`/users?q=${encodeURIComponent(value)}`} style={{ fontSize: 12 }}>
              {t("Open player")}
            </Link>
          </Space>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <PageHeader
        icon={<WalletOutlined />}
        title={t("Token Purchases")}
        subtitle={t("Packs bought with real money, from the stores, and the test purchases. Test purchases are never revenue.")}
        extra={
          <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
            {t("Refresh")}
          </Button>
        }
      />

      {error && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load the purchases.")}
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
            value={platform}
            style={{ width: 180 }}
            onChange={(value) => {
              setPlatform(value);
              resetPagination();
            }}
            options={[
              { value: "ALL", label: t("All stores") },
              { value: "APPLE", label: "App Store" },
              { value: "GOOGLE", label: "Google Play" },
              { value: "MOCK", label: t("Mock store") },
            ]}
            aria-label={t("Store")}
          />
          <Select
            value={status}
            style={{ width: 180 }}
            onChange={(value) => {
              setStatus(value);
              resetPagination();
            }}
            options={[
              { value: "ALL", label: t("All statuses") },
              { value: "GRANTED", label: t("Given") },
              { value: "REFUNDED", label: t("Refunded") },
            ]}
            aria-label={t("Status")}
          />
          <Input.Search
            allowClear
            placeholder={t("Player ID (UUID)")}
            style={{ width: "min(340px, calc(100vw - 100px))" }}
            onSearch={(value) => {
              const trimmed = value.trim();
              if (trimmed && !UUID.test(trimmed)) {
                message.warning(t("Enter a full player ID (UUID)."));
                return;
              }
              setUserId(trimmed);
              resetPagination();
            }}
          />
        </Space>
      </Card>

      <Card>
        <Table<AdminTokenPurchase>
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={rows}
          loading={loading}
          pagination={false}
          scroll={{ x: 1100 }}
          locale={{
            emptyText: error
              ? t("Could not load the purchases.")
              : t("No token pack purchases match these filters."),
          }}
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
    </div>
  );
}
