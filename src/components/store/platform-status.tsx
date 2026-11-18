"use client";

import { Badge, Card, Space, Tag, Typography } from "antd";
import { useT } from "@i18n";
import type { StorePlatforms } from "@/types/store";

const { Text } = Typography;

/**
 * Which stores this server verifies. A store that is not connected cannot report a purchase, so its packs cannot be
 * bought for real money here. The mock store is for development and testing only.
 */
export function PlatformStatus({ platforms }: { platforms: StorePlatforms | null }) {
  const t = useT();
  const rows = [
    {
      key: "apple",
      label: t("App Store"),
      on: platforms?.apple === true,
      onText: t("Connected"),
      offText: t("Not connected"),
    },
    {
      key: "google",
      label: t("Google Play"),
      on: platforms?.google === true,
      onText: t("Connected"),
      offText: t("Not connected"),
    },
    {
      key: "mock",
      label: t("Mock store (testing only)"),
      on: platforms?.mock === true,
      onText: t("Enabled"),
      offText: t("Off"),
    },
  ];

  return (
    <Card size="small" style={{ marginBottom: 20 }}>
      <Space wrap size="large" align="center">
        <Text strong>{t("Stores on this server")}</Text>
        {rows.map((row) => (
          <Space key={row.key} size={6}>
            <Badge status={row.on ? "success" : "default"} />
            <Text>{row.label}</Text>
            <Tag color={row.on ? (row.key === "mock" ? "processing" : "success") : undefined} style={{ marginInlineEnd: 0 }}>
              {platforms ? (row.on ? row.onText : row.offText) : "—"}
            </Tag>
          </Space>
        ))}
      </Space>
    </Card>
  );
}
