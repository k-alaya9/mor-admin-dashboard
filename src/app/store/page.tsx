"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, App, Button, Card, Col, DatePicker, Row, Space, Statistic, Table, Tag, Typography } from "antd";
import type { TableColumnsType } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { AreaChartOutlined, ReloadOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";
import { storeErrorMessage } from "@/lib/store-errors";
import { LEDGER_REASON_COLOR, ledgerReasonLabel, PURCHASE_KIND_COLOR, purchaseKindLabel, storeTypeLabel } from "@/lib/store-labels";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useT } from "@i18n";
import { PageHeader } from "@components/admin-ui";
import { PlatformStatus } from "@components/store/platform-status";
import type { AdminTokenPacksResponse, StorePlatforms } from "@/types/store";
import type { ByKind, PackFigures, PurchaseKind, StoreStats } from "@/types/wallet";

const { Text, Title } = Typography;

/** The statistics read at most 366 days, the backend's limit. */
const MAX_RANGE_DAYS = 365;
const KINDS: { key: keyof ByKind; kind: PurchaseKind }[] = [
  { key: "real", kind: "REAL" },
  { key: "sandbox", kind: "SANDBOX" },
  { key: "mock", kind: "MOCK" },
];

type PackRow = StoreStats["packs"][number];

/**
 * The store in figures: tokens bought, refunded, given and spent over a range of the game's days. Real, sandbox and
 * test (mock) figures are shown apart and never added together. There is no money here: the stores hold the prices.
 */
export default function StoreOverviewPage() {
  const t = useT();
  const currencyName = useCurrencyName();
  const { message } = App.useApp();

  const [stats, setStats] = useState<StoreStats | null>(null);
  const [range, setRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [platforms, setPlatforms] = useState<StorePlatforms | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (from?: string, to?: string) => {
      setLoading(true);
      setError(null);
      try {
        const params: Record<string, string> = {};
        if (from) params.from = from;
        if (to) params.to = to;
        const { data } = await api.get<StoreStats>("/api/v1/admin/store/stats", { params });
        setStats(data);
        setRange([dayjs(data.from), dayjs(data.to)]);
      } catch (err) {
        setError(storeErrorMessage(err, t));
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    void load();
    api
      .get<AdminTokenPacksResponse>("/api/v1/admin/store/packs")
      .then(({ data }) => setPlatforms(data.platforms))
      .catch(() => setPlatforms(null));
  }, [load]);

  const onRangeChange = (value: null | [Dayjs | null, Dayjs | null]) => {
    if (!value || !value[0] || !value[1]) return;
    if (value[1].diff(value[0], "day") > MAX_RANGE_DAYS) {
      message.warning(t("A range is at most {days} days.", { days: MAX_RANGE_DAYS + 1 }));
      return;
    }
    void load(value[0].format("YYYY-MM-DD"), value[1].format("YYYY-MM-DD"));
  };

  const todayRows = stats ? stats.packsByDay.filter((row) => row.day === stats.to) : [];
  const todayBy = (kind: PurchaseKind) => todayRows.filter((row) => row.kind === kind).reduce((sum, row) => sum + row.purchases, 0);

  const packGroup = (key: keyof ByKind, kind: PurchaseKind): TableColumnsType<PackRow>[number] => ({
    title: <Tag color={PURCHASE_KIND_COLOR[kind]} style={{ marginInlineEnd: 0 }}>{purchaseKindLabel(kind, t)}</Tag>,
    key: `group-${key}`,
    children: [
      {
        title: t("Purchases"),
        key: `${key}-purchases`,
        render: (_, row) => <Text style={{ fontVariantNumeric: "tabular-nums" }}>{(row[key] as PackFigures).purchases}</Text>,
      },
      {
        title: t("Tokens"),
        key: `${key}-tokens`,
        render: (_, row) => <Text style={{ fontVariantNumeric: "tabular-nums" }}>{(row[key] as PackFigures).tokens}</Text>,
      },
      {
        title: t("Refunds"),
        key: `${key}-refunds`,
        render: (_, row) => <Text style={{ fontVariantNumeric: "tabular-nums" }}>{(row[key] as PackFigures).refunds}</Text>,
      },
    ],
  });

  const packColumns: TableColumnsType<PackRow> = [
    {
      title: t("Pack"),
      key: "pack",
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Text strong>
            {row.tokensPerPack} {currencyName}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {row.appleProductId ?? "—"} · {row.googleProductId ?? "—"}
          </Text>
        </Space>
      ),
    },
    ...KINDS.map(({ key, kind }) => packGroup(key, kind)),
  ];

  const dayColumns: TableColumnsType<StoreStats["packsByDay"][number]> = [
    { title: t("Day"), dataIndex: "day", key: "day", width: 120, render: (value: string) => <Text>{value}</Text> },
    {
      title: t("Kind"),
      dataIndex: "kind",
      key: "kind",
      width: 140,
      render: (value: PurchaseKind) => (
        <Tag color={PURCHASE_KIND_COLOR[value]} style={{ marginInlineEnd: 0 }}>
          {purchaseKindLabel(value, t)}
        </Tag>
      ),
    },
    {
      title: t("Pack"),
      dataIndex: "packId",
      key: "packId",
      render: (value: string) => <Text code style={{ fontSize: 12 }}>{value.slice(0, 8)}</Text>,
    },
    { title: t("Purchases"), dataIndex: "purchases", key: "purchases", width: 110 },
    { title: t("Tokens"), dataIndex: "tokens", key: "tokens", width: 110 },
    { title: t("Refunds"), dataIndex: "refunds", key: "refunds", width: 110 },
    { title: t("Refunded tokens"), dataIndex: "refundedTokens", key: "refundedTokens", width: 150 },
  ];

  return (
    <div style={{ padding: 24 }}>
      <PageHeader
        icon={<AreaChartOutlined />}
        title={t("Store Statistics")}
        subtitle={t("Tokens bought, refunded, given and spent over a range of days, in the game's time zone.")}
        extra={
          <Space wrap>
            <DatePicker.RangePicker
              value={range}
              allowClear={false}
              onChange={(value) => onRangeChange(value)}
              disabled={loading}
            />
            <Button icon={<ReloadOutlined />} onClick={() => void load(range?.[0]?.format("YYYY-MM-DD"), range?.[1]?.format("YYYY-MM-DD"))} loading={loading}>
              {t("Refresh")}
            </Button>
          </Space>
        }
      />

      {error && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load the store statistics.")}
          description={error}
          action={
            <Button size="small" onClick={() => void load()}>
              {t("Try again")}
            </Button>
          }
          style={{ marginBottom: 20 }}
        />
      )}

      <PlatformStatus platforms={platforms} />

      {stats && (
        <Space direction="vertical" size={24} style={{ width: "100%" }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12} xl={8}>
              <Card size="small" title={t("Tokens in circulation")}>
                <Statistic value={stats.circulation.tokens} suffix={currencyName} valueStyle={{ fontVariantNumeric: "tabular-nums" }} />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("{wallets} wallets, {negative} below zero", { wallets: stats.circulation.wallets, negative: stats.circulation.negativeWallets })}
                </Text>
              </Card>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Card size="small" title={t("Bought with real money")}>
                <Statistic value={stats.tokens.bought.real} suffix={currencyName} valueStyle={{ fontVariantNumeric: "tabular-nums" }} />
                <Space size={8} wrap style={{ marginTop: 4 }}>
                  <Tag color={PURCHASE_KIND_COLOR.SANDBOX}>{t("Sandbox")}: {stats.tokens.bought.sandbox}</Tag>
                  <Tag color={PURCHASE_KIND_COLOR.MOCK}>{t("Test (mock)")}: {stats.tokens.bought.mock}</Tag>
                </Space>
              </Card>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Card size="small" title={t("Refunded")}>
                <Statistic value={stats.tokens.refunded.real} suffix={currencyName} valueStyle={{ fontVariantNumeric: "tabular-nums" }} />
                <Space size={8} wrap style={{ marginTop: 4 }}>
                  <Tag color={PURCHASE_KIND_COLOR.SANDBOX}>{t("Sandbox")}: {stats.tokens.refunded.sandbox}</Tag>
                  <Tag color={PURCHASE_KIND_COLOR.MOCK}>{t("Test (mock)")}: {stats.tokens.refunded.mock}</Tag>
                </Space>
              </Card>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Card size="small" title={t("Given and taken by admins")}>
                <Statistic
                  value={stats.tokens.adminGranted - stats.tokens.adminDeducted}
                  suffix={currencyName}
                  valueStyle={{ fontVariantNumeric: "tabular-nums" }}
                />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("+{granted} given, −{deducted} taken", { granted: stats.tokens.adminGranted, deducted: stats.tokens.adminDeducted })}
                </Text>
              </Card>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Card size="small" title={t("Rewards")}>
                <Statistic value={stats.tokens.rewards} suffix={currencyName} valueStyle={{ fontVariantNumeric: "tabular-nums" }} />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("Given by the game, not bought.")}
                </Text>
              </Card>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Card size="small" title={t("Spent on items")}>
                <Statistic value={stats.tokens.spentOnItems} suffix={currencyName} valueStyle={{ fontVariantNumeric: "tabular-nums" }} />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("{count} item purchases in this range", { count: stats.items.reduce((sum, row) => sum + row.purchases, 0) })}
                </Text>
              </Card>
            </Col>
          </Row>

          <Card size="small">
            <Space wrap size={24}>
              <Text strong>{t("Today ({day})", { day: stats.to })}</Text>
              {KINDS.map(({ kind }) => (
                <Space key={kind} size={6}>
                  <Tag color={PURCHASE_KIND_COLOR[kind]} style={{ marginInlineEnd: 0 }}>
                    {purchaseKindLabel(kind, t)}
                  </Tag>
                  <Text style={{ fontVariantNumeric: "tabular-nums" }}>{t("{count} packs", { count: todayBy(kind) })}</Text>
                </Space>
              ))}
            </Space>
          </Card>

          <div>
            <Title level={5}>{t("Packs sold")}</Title>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t("Purchases that gave tokens, by the pack. Refunds are counted on the day they were refunded.")}
            </Text>
            <Table<PackRow>
              rowKey="packId"
              size="small"
              columns={packColumns}
              dataSource={stats.packs}
              loading={loading}
              pagination={false}
              scroll={{ x: 900 }}
              locale={{ emptyText: t("No packs were bought in this range.") }}
              style={{ marginTop: 12 }}
            />
          </div>

          <div>
            <Title level={5}>{t("Most bought items")}</Title>
            <Table<StoreStats["items"][number]>
              rowKey="itemId"
              size="small"
              loading={loading}
              pagination={{ pageSize: 10, hideOnSinglePage: true }}
              dataSource={stats.items}
              scroll={{ x: 560 }}
              locale={{ emptyText: t("No items were bought in this range.") }}
              columns={[
                { title: t("SKU"), dataIndex: "sku", key: "sku", render: (value: string) => <Text code>{value}</Text> },
                {
                  title: t("Type"),
                  dataIndex: "type",
                  key: "type",
                  render: (value: StoreStats["items"][number]["type"]) => storeTypeLabel(value, t),
                },
                { title: t("Purchases"), dataIndex: "purchases", key: "purchases", width: 130 },
                { title: t("Tokens"), dataIndex: "tokens", key: "tokens", width: 130 },
              ]}
            />
          </div>

          <div>
            <Title level={5}>{t("Token history by reason")}</Title>
            <Table<StoreStats["ledger"][number]>
              rowKey="reason"
              size="small"
              loading={loading}
              pagination={false}
              dataSource={stats.ledger}
              scroll={{ x: 520 }}
              locale={{ emptyText: t("No token changes in this range.") }}
              columns={[
                {
                  title: t("Reason"),
                  dataIndex: "reason",
                  key: "reason",
                  render: (value: StoreStats["ledger"][number]["reason"]) => (
                    <Tag color={LEDGER_REASON_COLOR[value]} style={{ marginInlineEnd: 0 }}>
                      {ledgerReasonLabel(value, t)}
                    </Tag>
                  ),
                },
                { title: t("Entries"), dataIndex: "entries", key: "entries", width: 130 },
                {
                  title: t("Net tokens"),
                  dataIndex: "tokens",
                  key: "tokens",
                  width: 150,
                  render: (value: number) => (value > 0 ? `+${value}` : value),
                },
              ]}
            />
          </div>

          <div>
            <Title level={5}>{t("By day")}</Title>
            <Table<StoreStats["packsByDay"][number]>
              rowKey={(row) => `${row.day}-${row.packId}-${row.kind}`}
              size="small"
              loading={loading}
              columns={dayColumns}
              dataSource={stats.packsByDay}
              pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
              scroll={{ x: 800 }}
              locale={{ emptyText: t("No packs were bought in this range.") }}
            />
          </div>

          <Alert
            type="info"
            showIcon
            message={t("These are tokens, not money.")}
            description={t(
              "The stores hold the prices and report the revenue (App Store Connect, Play Console). Sandbox and test purchases are shown apart and are never revenue.",
            )}
          />
        </Space>
      )}
    </div>
  );
}
