"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, App, Button, Card, Input, Select, Space, Switch, Table, Tag, Tooltip, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { EditOutlined, PlusOutlined, ReloadOutlined, ShopOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";
import { storeErrorMessage } from "@/lib/store-errors";
import { needsAsset } from "@/lib/store-limits";
import { STORE_TYPE_COLOR, storeTypeLabel } from "@/lib/store-labels";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useFormat, useT } from "@i18n";
import { PageHeader } from "@components/admin-ui";
import { ItemPreview, type PreviewAsset } from "@components/store/item-preview";
import { ItemFormModal } from "@components/store/item-form-modal";
import { STORE_ITEM_TYPES, type AdminStoreItem, type AdminStoreItemPage, type StoreItemType } from "@/types/store";

const { Text } = Typography;

const ENDPOINT = "/api/v1/admin/store/items";
const PAGE_SIZE = 20;

type EnabledFilter = "ALL" | "true" | "false";

/**
 * The asset the list draws as a thumbnail. A Lottie animation is not played in a table: its preview picture is shown
 * instead, or nothing.
 */
function thumbnailAsset(item: AdminStoreItem): PreviewAsset | null {
  if (!item.assetUrl || item.assetMeta?.format === "lottie") return null;
  return {
    url: item.assetUrl,
    kind: item.type === "EMOTE" ? "animated" : "image",
    cell: item.assetMeta?.cell ?? null,
  };
}

export default function StoreItemsPage() {
  const t = useT();
  const { dateTime } = useFormat();
  const { message } = App.useApp();
  const currencyName = useCurrencyName();

  const [items, setItems] = useState<AdminStoreItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [type, setType] = useState<StoreItemType | "ALL">("ALL");
  const [enabledFilter, setEnabledFilter] = useState<EnabledFilter>("ALL");
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [previousCursors, setPreviousCursors] = useState<(string | null)[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [togglingIds, setTogglingIds] = useState<string[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminStoreItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params: Record<string, string | number> = { limit: PAGE_SIZE };
      if (cursor) params.cursor = cursor;
      if (type !== "ALL") params.type = type;
      if (enabledFilter !== "ALL") params.enabled = enabledFilter;
      if (query) params.q = query;
      const { data } = await api.get<AdminStoreItemPage>(ENDPOINT, { params });
      setItems(data.items ?? []);
      setNextCursor(data.nextCursor ?? null);
    } catch (error) {
      setLoadError(storeErrorMessage(error, t));
    } finally {
      setLoading(false);
    }
  }, [cursor, type, enabledFilter, query, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetPagination = () => {
    setCursor(null);
    setPreviousCursors([]);
    setNextCursor(null);
  };

  const setEnabled = async (item: AdminStoreItem, value: boolean) => {
    if (value && needsAsset(item.type, item.isDefault) && !item.assetUrl) {
      message.warning(t("Upload the item's asset before switching it on."));
      return;
    }
    // Optimistic: the switch moves at once and goes back if the server refuses.
    setItems((previous) => previous.map((row) => (row.id === item.id ? { ...row, enabled: value } : row)));
    setTogglingIds((ids) => [...ids, item.id]);
    try {
      const { data } = await api.patch<AdminStoreItem>(`${ENDPOINT}/${encodeURIComponent(item.id)}`, { enabled: value });
      setItems((previous) => previous.map((row) => (row.id === item.id ? data : row)));
      message.success(value ? t("{name} is switched on.", { name: item.nameEn }) : t("{name} is switched off.", { name: item.nameEn }));
    } catch (error) {
      setItems((previous) => previous.map((row) => (row.id === item.id ? { ...row, enabled: item.enabled } : row)));
      message.error(storeErrorMessage(error, t));
    } finally {
      setTogglingIds((ids) => ids.filter((id) => id !== item.id));
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (item: AdminStoreItem) => {
    setEditing(item);
    setFormOpen(true);
  };

  const saleText = (item: AdminStoreItem) => {
    if (!item.enabled) return t("Switched off");
    if (!item.availableFrom && !item.availableUntil) return t("While switched on");
    const from = item.availableFrom ? dateTime(item.availableFrom) : t("No start");
    const until = item.availableUntil ? dateTime(item.availableUntil) : t("No end");
    return `${from} → ${until}`;
  };

  const columns: TableColumnsType<AdminStoreItem> = [
    {
      title: t("Preview"),
      key: "preview",
      width: 120,
      render: (_, item) => (
        <div style={{ width: 104 }}>
          <ItemPreview
            size="small"
            input={{ type: item.type, data: item.data ?? {}, asset: thumbnailAsset(item), previewUrl: item.previewUrl }}
          />
        </div>
      ),
    },
    {
      title: t("SKU"),
      key: "sku",
      width: 200,
      render: (_, item) => (
        <Space direction="vertical" size={2}>
          <Text code>{item.sku}</Text>
          <Space size={4} wrap>
            <Tag color={STORE_TYPE_COLOR[item.type]} style={{ marginInlineEnd: 0 }}>
              {storeTypeLabel(item.type, t)}
            </Tag>
            {item.isDefault && (
              <Tag bordered={false} style={{ marginInlineEnd: 0 }}>
                {t("Default")}
              </Tag>
            )}
            {!item.isDefault && item.priceTokens === 0 && (
              <Tag color="green" bordered={false} style={{ marginInlineEnd: 0 }}>
                {t("Free")}
              </Tag>
            )}
          </Space>
        </Space>
      ),
    },
    {
      title: t("Name"),
      key: "name",
      render: (_, item) => (
        <Space direction="vertical" size={0}>
          <Text strong dir="rtl" lang="ar">
            {item.nameAr}
          </Text>
          <Text type="secondary">{item.nameEn}</Text>
        </Space>
      ),
    },
    {
      title: t("Price"),
      key: "price",
      width: 130,
      render: (_, item) =>
        item.isDefault || item.priceTokens === 0 ? (
          <Text type="secondary">{t("Free")}</Text>
        ) : (
          <Text style={{ fontVariantNumeric: "tabular-nums" }}>
            {item.priceTokens} {currencyName}
          </Text>
        ),
    },
    {
      title: t("Asset"),
      key: "asset",
      width: 150,
      render: (_, item) => {
        if (item.assetUrl) {
          return (
            <Tag color="success" style={{ marginInlineEnd: 0 }}>
              {t("Version {version}", { version: item.assetVersion })}
            </Tag>
          );
        }
        if (needsAsset(item.type, item.isDefault)) {
          return (
            <Tag color="warning" style={{ marginInlineEnd: 0 }}>
              {t("No asset yet")}
            </Tag>
          );
        }
        return (
          <Tag bordered={false} style={{ marginInlineEnd: 0 }}>
            {item.type === "TABLE_THEME" ? t("Drawn from colours") : t("Built into the app")}
          </Tag>
        );
      },
    },
    {
      title: t("Sale"),
      key: "sale",
      width: 240,
      render: (_, item) => <Text type="secondary" style={{ fontSize: 12 }}>{saleText(item)}</Text>,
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
      render: (enabled: boolean, item) => {
        const blocked = !enabled && needsAsset(item.type, item.isDefault) && !item.assetUrl;
        return (
          <Tooltip title={blocked ? t("Upload the item's asset before switching it on.") : undefined}>
            <Switch
              checked={enabled}
              checkedChildren={t("On")}
              unCheckedChildren={t("Off")}
              loading={togglingIds.includes(item.id)}
              onChange={(value) => void setEnabled(item, value)}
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
      render: (_, item) => (
        <Button icon={<EditOutlined />} onClick={() => openEdit(item)} aria-label={t("Edit")} />
      ),
    },
  ];

  const typeOptions = [
    { value: "ALL", label: t("All types") },
    ...STORE_ITEM_TYPES.map((value) => ({ value, label: storeTypeLabel(value, t) })),
  ];
  const enabledOptions = [
    { value: "ALL", label: t("All items") },
    { value: "true", label: t("Switched on") },
    { value: "false", label: t("Switched off") },
  ];

  return (
    <div style={{ padding: 24 }}>
      <PageHeader
        icon={<ShopOutlined />}
        title={t("Store Items")}
        subtitle={t("What players buy with tokens, and what they wear. Items are switched off, never deleted.")}
        extra={
          <Space wrap>
            <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
              {t("Refresh")}
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              {t("Add item")}
            </Button>
          </Space>
        }
      />

      {loadError && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load store items.")}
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
            value={type}
            style={{ width: 200 }}
            options={typeOptions}
            onChange={(value) => {
              setType(value);
              resetPagination();
            }}
            aria-label={t("Type")}
          />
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
        <Table<AdminStoreItem>
          rowKey="id"
          columns={columns}
          dataSource={items}
          loading={loading}
          pagination={false}
          scroll={{ x: 1100 }}
          locale={{
            emptyText: loadError
              ? t("Could not load store items.")
              : query || type !== "ALL" || enabledFilter !== "ALL"
                ? t("No items match these filters.")
                : t("No store items yet. Add the first one."),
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

      <ItemFormModal
        open={formOpen}
        editing={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => void load()}
      />
    </div>
  );
}
