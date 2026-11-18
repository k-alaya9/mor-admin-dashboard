"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, App, Button, Card, Col, Row, Space, Statistic, Switch, Table, Tag, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { EditOutlined, GoldOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";
import { storeErrorMessage } from "@/lib/store-errors";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useT } from "@i18n";
import { PageHeader } from "@components/admin-ui";
import { PackFormModal } from "@components/store/pack-form-modal";
import { PlatformStatus } from "@components/store/platform-status";
import type { AdminTokenPack, AdminTokenPacksResponse, StorePlatforms } from "@/types/store";

const { Text } = Typography;

const ENDPOINT = "/api/v1/admin/store/packs";

export default function TokenPacksPage() {
  const t = useT();
  const { message } = App.useApp();
  const currencyName = useCurrencyName();

  const [packs, setPacks] = useState<AdminTokenPack[]>([]);
  const [platforms, setPlatforms] = useState<StorePlatforms | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [togglingIds, setTogglingIds] = useState<string[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTokenPack | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data } = await api.get<AdminTokenPacksResponse>(ENDPOINT);
      setPacks(data.packs ?? []);
      setPlatforms(data.platforms ?? null);
    } catch (error) {
      setLoadError(storeErrorMessage(error, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const setEnabled = async (pack: AdminTokenPack, value: boolean) => {
    setPacks((previous) => previous.map((row) => (row.id === pack.id ? { ...row, enabled: value } : row)));
    setTogglingIds((ids) => [...ids, pack.id]);
    try {
      const body = {
        appleProductId: pack.appleProductId,
        googleProductId: pack.googleProductId,
        tokens: pack.tokens,
        bonusTokens: pack.bonusTokens,
        enabled: value,
        sortOrder: pack.sortOrder,
      };
      const { data } = await api.patch<AdminTokenPack>(`${ENDPOINT}/${encodeURIComponent(pack.id)}`, body);
      setPacks((previous) => previous.map((row) => (row.id === pack.id ? data : row)));
      message.success(value ? t("Pack shown to players.") : t("Pack hidden from players."));
    } catch (error) {
      setPacks((previous) => previous.map((row) => (row.id === pack.id ? { ...row, enabled: pack.enabled } : row)));
      message.error(storeErrorMessage(error, t));
    } finally {
      setTogglingIds((ids) => ids.filter((id) => id !== pack.id));
    }
  };

  const enabledCount = packs.filter((pack) => pack.enabled).length;
  const realStoreConnected = platforms ? platforms.apple || platforms.google : false;

  const columns: TableColumnsType<AdminTokenPack> = [
    {
      title: t("Tokens"),
      dataIndex: "tokens",
      key: "tokens",
      width: 120,
      render: (value: number) => (
        <Text strong style={{ fontVariantNumeric: "tabular-nums" }}>
          {value} {currencyName}
        </Text>
      ),
    },
    {
      title: t("Bonus"),
      dataIndex: "bonusTokens",
      key: "bonusTokens",
      width: 110,
      render: (value: number) =>
        value > 0 ? (
          <Tag color="gold" style={{ marginInlineEnd: 0 }}>
            +{value}
          </Tag>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: t("Total"),
      dataIndex: "totalTokens",
      key: "totalTokens",
      width: 120,
      render: (value: number) => <Text style={{ fontVariantNumeric: "tabular-nums" }}>{value}</Text>,
    },
    {
      title: t("App Store product"),
      dataIndex: "appleProductId",
      key: "appleProductId",
      render: (value: string | null) =>
        value ? (
          <Text code copyable={{ text: value }}>
            {value}
          </Text>
        ) : (
          <Text type="secondary">{t("Not sold on iOS")}</Text>
        ),
    },
    {
      title: t("Google Play product"),
      dataIndex: "googleProductId",
      key: "googleProductId",
      render: (value: string | null) =>
        value ? (
          <Text code copyable={{ text: value }}>
            {value}
          </Text>
        ) : (
          <Text type="secondary">{t("Not sold on Android")}</Text>
        ),
    },
    {
      title: t("Shown"),
      dataIndex: "enabled",
      key: "enabled",
      width: 110,
      render: (enabled: boolean, pack) => (
        <Switch
          checked={enabled}
          checkedChildren={t("On")}
          unCheckedChildren={t("Off")}
          loading={togglingIds.includes(pack.id)}
          onChange={(value) => void setEnabled(pack, value)}
          aria-label={t("Shown")}
        />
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
      title: t("Actions"),
      key: "actions",
      align: "end",
      width: 90,
      render: (_, pack) => (
        <Button
          icon={<EditOutlined />}
          onClick={() => {
            setEditing(pack);
            setFormOpen(true);
          }}
          aria-label={t("Edit")}
        />
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <PageHeader
        icon={<GoldOutlined />}
        title={t("Token Packs")}
        subtitle={t("What each store product gives. The price is the store's own, shown in the app.")}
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
              {t("Add pack")}
            </Button>
          </Space>
        }
      />

      {loadError && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load token packs.")}
          description={loadError}
          action={
            <Button size="small" onClick={() => void load()}>
              {t("Try again")}
            </Button>
          }
          style={{ marginBottom: 20 }}
        />
      )}

      <PlatformStatus platforms={platforms} />

      {platforms && !realStoreConnected && (
        <Alert
          type="warning"
          showIcon
          message={t("No store is connected on this server.")}
          description={t(
            "Packs can be set up here, but no player can buy one for real money until the App Store or Google Play is connected.",
          )}
          style={{ marginBottom: 20 }}
        />
      )}

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic title={t("Packs")} value={packs.length} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic title={t("Shown to players")} value={enabledCount} />
          </Card>
        </Col>
      </Row>

      <Card>
        <Table<AdminTokenPack>
          rowKey="id"
          columns={columns}
          dataSource={packs}
          loading={loading}
          pagination={false}
          scroll={{ x: 1000 }}
          locale={{
            emptyText: loadError ? t("Could not load token packs.") : t("No token packs yet. Add the first one."),
          }}
        />
      </Card>

      <PackFormModal
        open={formOpen}
        editing={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => void load()}
      />
    </div>
  );
}
