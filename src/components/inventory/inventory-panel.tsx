"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Descriptions, Select, Space, Table, Tag, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";
import { STORE_TYPE_COLOR, storeTypeLabel } from "@/lib/store-labels";
import { storeErrorMessage } from "@/lib/store-errors";
import { useLocale } from "@contexts/locale";
import { useT } from "@i18n";
import { ItemPreview, type PreviewAsset } from "@components/store/item-preview";
import { STORE_ITEM_TYPES, type StoreItemType } from "@/types/store";
import type { AdminInventory, InventoryItem } from "@/types/wallet";

const { Text, Title } = Typography;

function previewAssetOf(item: InventoryItem): PreviewAsset | null {
  if (!item.assetUrl || item.assetMeta?.format === "lottie") return null;
  return {
    url: item.assetUrl,
    kind: item.type === "EMOTE" || item.type === "WIN_ANIMATION" ? "animated" : "image",
    cell: item.assetMeta?.cell ?? null,
  };
}

/**
 * What a player owns and wears: the equipment in each slot, the emote wheel, and every item they have (defaults
 * included). Read-only: an admin looks at the inventory here, the player changes it in the app.
 */
export function InventoryPanel({ userId }: { userId: string }) {
  const t = useT();
  const { locale } = useLocale();

  const [inventory, setInventory] = useState<AdminInventory | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<StoreItemType | "ALL">("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<AdminInventory>(`/api/v1/admin/users/${encodeURIComponent(userId)}/items`);
      setInventory(data);
    } catch (err) {
      setError(storeErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [userId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const nameOf = (sku: string | null): string | null => {
    if (!sku) return null;
    const item = inventory?.items.find((candidate) => candidate.sku === sku);
    if (!item) return sku;
    return locale === "ar" ? item.nameAr : item.nameEn;
  };

  const worn = (sku: string | null) => (sku ? <Text code>{nameOf(sku)}</Text> : <Text type="secondary">{t("Default look")}</Text>);

  const rows = (inventory?.items ?? []).filter((item) => type === "ALL" || item.type === type);

  const columns: TableColumnsType<InventoryItem> = [
    {
      title: t("Preview"),
      key: "preview",
      width: 110,
      render: (_, item) => (
        <div style={{ width: 96 }}>
          <ItemPreview size="small" input={{ type: item.type, data: item.data ?? {}, asset: previewAssetOf(item), previewUrl: item.previewUrl }} />
        </div>
      ),
    },
    {
      title: t("Item"),
      key: "item",
      render: (_, item) => (
        <Space direction="vertical" size={2}>
          <Space size={4} wrap>
            <Text strong>{locale === "ar" ? item.nameAr : item.nameEn}</Text>
          </Space>
          <Space size={4} wrap>
            <Text code style={{ fontSize: 12 }}>
              {item.sku}
            </Text>
            <Tag color={STORE_TYPE_COLOR[item.type]} style={{ marginInlineEnd: 0 }}>
              {storeTypeLabel(item.type, t)}
            </Tag>
          </Space>
        </Space>
      ),
    },
    {
      title: t("Status"),
      key: "status",
      render: (_, item) => (
        <Space size={4} wrap>
          {item.isDefault ? (
            <Tag bordered={false} style={{ marginInlineEnd: 0 }}>
              {t("Default")}
            </Tag>
          ) : item.owned ? (
            <Tag color="success" style={{ marginInlineEnd: 0 }}>
              {t("Owned")}
            </Tag>
          ) : (
            <Tag style={{ marginInlineEnd: 0 }}>{t("Not owned")}</Tag>
          )}
          {item.equipped && (
            <Tag color="gold" style={{ marginInlineEnd: 0 }}>
              {t("Worn")}
            </Tag>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      {error && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load the inventory.")}
          description={error}
          action={
            <Button size="small" onClick={() => void load()}>
              {t("Try again")}
            </Button>
          }
        />
      )}

      {inventory && (
        <>
          <Title level={5} style={{ margin: 0 }}>
            {t("Worn now")}
          </Title>
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label={t("Table theme")}>{worn(inventory.equipment.tableTheme)}</Descriptions.Item>
            <Descriptions.Item label={t("Card back")}>{worn(inventory.equipment.cardBack)}</Descriptions.Item>
            <Descriptions.Item label={t("Card face set")}>{worn(inventory.equipment.cardFace)}</Descriptions.Item>
            <Descriptions.Item label={t("Avatar frame")}>{worn(inventory.equipment.frame)}</Descriptions.Item>
            <Descriptions.Item label={t("Win animation")}>{worn(inventory.equipment.winAnimation ?? null)}</Descriptions.Item>
            <Descriptions.Item label={t("Name colour")}>{worn(inventory.equipment.nameColor ?? null)}</Descriptions.Item>
            <Descriptions.Item label={t("Emote wheel")}>
              {inventory.equipment.emotes.length > 0 ? (
                <Space size={4} wrap>
                  {inventory.equipment.emotes.map((sku) => (
                    <Text code key={sku}>
                      {nameOf(sku)}
                    </Text>
                  ))}
                </Space>
              ) : (
                <Text type="secondary">{t("No emotes on the wheel")}</Text>
              )}
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("{count} of {max} emotes on the wheel", {
                    count: inventory.equipment.emotes.length,
                    max: inventory.emoteWheelSize,
                  })}
                </Text>
              </div>
            </Descriptions.Item>
          </Descriptions>
        </>
      )}

      <Space wrap style={{ justifyContent: "space-between", width: "100%" }}>
        <Title level={5} style={{ margin: 0 }}>
          {t("Items")}
        </Title>
        <Space>
          <Select
            value={type}
            style={{ width: 180 }}
            onChange={(value) => setType(value)}
            options={[
              { value: "ALL", label: t("All types") },
              ...STORE_ITEM_TYPES.map((value) => ({ value, label: storeTypeLabel(value, t) })),
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
            {t("Refresh")}
          </Button>
        </Space>
      </Space>

      <Table<InventoryItem>
        rowKey="id"
        size="small"
        columns={columns}
        dataSource={rows}
        loading={loading}
        pagination={{ pageSize: 8, hideOnSinglePage: true }}
        scroll={{ x: 520 }}
        locale={{ emptyText: t("No items for this player.") }}
      />
    </Space>
  );
}
