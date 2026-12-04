"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, App, Button, Card, Input, Select, Space, Switch, Table, Tag, Tooltip, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { EditOutlined, GiftOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";
import { storeErrorMessage } from "@/lib/store-errors";
import { STORE_TYPE_COLOR, storeTypeLabel } from "@/lib/store-labels";
import { needsAsset } from "@/lib/store-limits";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useFormat, useT } from "@i18n";
import { PageHeader } from "@components/admin-ui";
import { BundleFormModal } from "@components/store/bundle-form-modal";
import type { AdminStoreBundle, AdminStoreBundlePage } from "@/types/store";

const { Text } = Typography;

const ENDPOINT = "/api/v1/admin/store/bundles";
const PAGE_SIZE = 20;

type EnabledFilter = "ALL" | "true" | "false";

/** The items of a bundle that still need their file: the bundle cannot be switched on until they have it. */
function missingFiles(bundle: AdminStoreBundle) {
  return bundle.items.filter((item) => needsAsset(item.type, item.isDefault) && !item.assetUrl);
}

/** Store bundles: several items sold together for one price. Bundles are switched off, never deleted. */
export default function StoreBundlesPage() {
  const t = useT();
  const { dateTime } = useFormat();
  const { message } = App.useApp();
  const currencyName = useCurrencyName();

  const [bundles, setBundles] = useState<AdminStoreBundle[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [enabledFilter, setEnabledFilter] = useState<EnabledFilter>("ALL");
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [previousCursors, setPreviousCursors] = useState<(string | null)[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [togglingIds, setTogglingIds] = useState<string[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminStoreBundle | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params: Record<string, string | number> = { limit: PAGE_SIZE };
      if (cursor) params.cursor = cursor;
      if (enabledFilter !== "ALL") params.enabled = enabledFilter;
      if (query) params.q = query;
      const { data } = await api.get<AdminStoreBundlePage>(ENDPOINT, { params });
      setBundles(data.items ?? []);
      setNextCursor(data.nextCursor ?? null);
    } catch (error) {
      setLoadError(storeErrorMessage(error, t));
    } finally {
      setLoading(false);
    }
  }, [cursor, enabledFilter, query, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetPagination = () => {
    setCursor(null);
    setPreviousCursors([]);
    setNextCursor(null);
  };

  const setEnabled = async (bundle: AdminStoreBundle, value: boolean) => {
    const missing = missingFiles(bundle);
    if (value && missing.length > 0) {
      message.warning(
        t("These items need their file before the bundle can be switched on: {skus}", {
          skus: missing.map((item) => item.sku).join(", "),
        }),
      );
      return;
    }
    // Optimistic: the switch moves at once and goes back if the server refuses.
    setBundles((list) => list.map((row) => (row.id === bundle.id ? { ...row, enabled: value } : row)));
    setTogglingIds((ids) => [...ids, bundle.id]);
    try {
      const { data } = await api.patch<AdminStoreBundle>(`${ENDPOINT}/${encodeURIComponent(bundle.id)}`, { enabled: value });
      setBundles((list) => list.map((row) => (row.id === bundle.id ? data : row)));
      message.success(
        value ? t("{name} is switched on.", { name: bundle.nameEn }) : t("{name} is switched off.", { name: bundle.nameEn }),
      );
    } catch (error) {
      setBundles((list) => list.map((row) => (row.id === bundle.id ? { ...row, enabled: bundle.enabled } : row)));
      message.error(storeErrorMessage(error, t));
    } finally {
      setTogglingIds((ids) => ids.filter((id) => id !== bundle.id));
    }
  };

  const saleText = (bundle: AdminStoreBundle) => {
    if (!bundle.enabled) return t("Switched off");
    if (!bundle.availableFrom && !bundle.availableUntil) return t("While switched on");
    const from = bundle.availableFrom ? dateTime(bundle.availableFrom) : t("No start");
    const until = bundle.availableUntil ? dateTime(bundle.availableUntil) : t("No end");
    return `${from} → ${until}`;
  };

  const columns: TableColumnsType<AdminStoreBundle> = [
    {
      title: t("Preview"),
      key: "preview",
      width: 96,
      render: (_, bundle) =>
        bundle.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bundle.previewUrl} alt="" style={{ width: 72, height: 72, objectFit: "contain", borderRadius: 8 }} />
        ) : (
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(128, 128, 128, 0.12)",
              fontSize: 26,
            }}
          >
            <GiftOutlined />
          </div>
        ),
    },
    {
      title: t("Bundle"),
      key: "name",
      render: (_, bundle) => (
        <Space direction="vertical" size={2}>
          <Text strong dir="rtl" lang="ar">
            {bundle.nameAr}
          </Text>
          <Text type="secondary">{bundle.nameEn}</Text>
          <Text code>{bundle.sku}</Text>
        </Space>
      ),
    },
    {
      title: t("Items"),
      key: "items",
      width: 300,
      render: (_, bundle) => {
        const missing = new Set(missingFiles(bundle).map((item) => item.id));
        return (
          <Space size={[4, 4]} wrap>
            {bundle.items.map((item) => (
              <Tooltip key={item.id} title={`${storeTypeLabel(item.type, t)} · ${item.sku}`}>
                <Tag color={missing.has(item.id) ? "warning" : STORE_TYPE_COLOR[item.type]} style={{ marginInlineEnd: 0 }}>
                  {item.nameEn}
                </Tag>
              </Tooltip>
            ))}
          </Space>
        );
      },
    },
    {
      title: t("Price"),
      key: "price",
      width: 170,
      render: (_, bundle) => {
        const percent =
          bundle.itemsPriceTokens > 0 ? Math.round((1 - bundle.priceTokens / bundle.itemsPriceTokens) * 100) : 0;
        return (
          <Space direction="vertical" size={0}>
            <Text strong style={{ fontVariantNumeric: "tabular-nums" }}>
              {bundle.priceTokens} {currencyName}
            </Text>
            <Text type="secondary" delete style={{ fontSize: 12, fontVariantNumeric: "tabular-nums" }}>
              {bundle.itemsPriceTokens} {currencyName}
            </Text>
            {percent > 0 && (
              <Tag color="success" style={{ marginInlineEnd: 0, width: "fit-content" }}>
                {t("Saves {percent}%", { percent })}
              </Tag>
            )}
          </Space>
        );
      },
    },
    {
      title: t("Sale"),
      key: "sale",
      width: 220,
      render: (_, bundle) => (
        <Text type="secondary" style={{ fontSize: 12 }}>
          {saleText(bundle)}
        </Text>
      ),
    },
    {
      title: t("Order"),
      dataIndex: "sortOrder",
      key: "sortOrder",
      width: 80,
      render: (value: number) => <Text style={{ fontVariantNumeric: "tabular-nums" }}>{value}</Text>,
    },
    {
      title: t("On"),
      dataIndex: "enabled",
      key: "enabled",
      width: 110,
      render: (enabled: boolean, bundle) => {
        const blocked = !enabled && missingFiles(bundle).length > 0;
        return (
          <Tooltip title={blocked ? t("Every item that takes a file needs it before the bundle can be switched on.") : undefined}>
            <Switch
              checked={enabled}
              checkedChildren={t("On")}
              unCheckedChildren={t("Off")}
              loading={togglingIds.includes(bundle.id)}
              onChange={(value) => void setEnabled(bundle, value)}
              aria-label={t("On")}
            />
          </Tooltip>
        );
      },
    },
    {
      title: t("Actions"),
      key: "actions",
      align: "end",
      width: 90,
      render: (_, bundle) => (
        <Button
          icon={<EditOutlined />}
          onClick={() => {
            setEditing(bundle);
            setFormOpen(true);
          }}
          aria-label={t("Edit")}
        />
      ),
    },
  ];

  const enabledOptions = [
    { value: "ALL", label: t("All bundles") },
    { value: "true", label: t("Switched on") },
    { value: "false", label: t("Switched off") },
  ];

  return (
    <div style={{ padding: 24 }}>
      <PageHeader
        icon={<GiftOutlined />}
        title={t("Store Bundles")}
        subtitle={t("Several items for one price in tokens. Bundles are switched off, never deleted.")}
        extra={
          <Space wrap>
            <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
              {t("Refresh")}
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              {t("Add bundle")}
            </Button>
          </Space>
        }
      />

      {loadError && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load the bundles.")}
          description={loadError}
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
            value={enabledFilter}
            style={{ width: 180 }}
            options={enabledOptions}
            onChange={(value: EnabledFilter) => {
              setEnabledFilter(value);
              resetPagination();
            }}
            aria-label={t("On")}
          />
          <Input.Search
            allowClear
            placeholder={t("Search by SKU or name")}
            style={{ width: 280 }}
            onSearch={(value) => {
              setQuery(value.trim());
              resetPagination();
            }}
          />
        </Space>
      </Card>

      <Card>
        <Table<AdminStoreBundle>
          rowKey="id"
          columns={columns}
          dataSource={bundles}
          loading={loading}
          pagination={false}
          scroll={{ x: 1100 }}
          locale={{
            emptyText: loadError
              ? t("Could not load the bundles.")
              : query || enabledFilter !== "ALL"
                ? t("No bundles match these filters.")
                : t("No bundles yet. Add the first one."),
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

      <BundleFormModal open={formOpen} editing={editing} onClose={() => setFormOpen(false)} onSaved={() => void load()} />
    </div>
  );
}
