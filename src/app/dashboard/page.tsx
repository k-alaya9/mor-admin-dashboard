"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Alert, Card, Col, Row, Skeleton, Tag, theme, Typography } from "antd";
import { TeamOutlined, ThunderboltOutlined, TrophyOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";

const { Title, Text } = Typography;

type StatProps = {
  title: string;
  value: ReactNode;
  icon: ReactNode;
  tint: string;
  loading?: boolean;
  pending?: boolean;
};

function StatCard({ title, value, icon, tint, loading, pending }: StatProps) {
  const { token } = theme.useToken();
  return (
    <Card styles={{ body: { padding: 20 } }} style={{ height: "100%" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
          <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
            {title}
          </Text>
          {loading ? (
            <Skeleton.Input active size="small" style={{ width: 72, minWidth: 72 }} />
          ) : (
            <span
              style={{
                fontSize: 30,
                fontWeight: 700,
                lineHeight: 1.1,
                fontVariantNumeric: "tabular-nums",
                color: pending ? token.colorTextTertiary : token.colorText,
              }}
            >
              {value}
            </span>
          )}
          {pending && (
            <Tag bordered={false} style={{ width: "fit-content", marginTop: 2 }}>
              Coming soon
            </Tag>
          )}
        </div>
        <span
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
            color: tint,
            background: `${tint}1F`,
          }}
        >
          {icon}
        </span>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const { token } = theme.useToken();
  const [usersCount, setUsersCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/api/v1/admin/users")
      .then((response) => {
        const result = response.data;

        const users = Array.isArray(result) ? result : result.data ?? result.items ?? [];

        setUsersCount(
          typeof result.total === "number"
            ? result.total
            : typeof result.meta?.total === "number"
              ? result.meta.total
              : users.length,
        );
      })
      .catch((err) => {
        setError(err.response?.data?.message ?? "Failed to load dashboard statistics.");
      })
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>
          Overview
        </Title>
        <Text type="secondary">{today}</Text>
      </div>

      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 20 }} />}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={8}>
          <StatCard
            title="Players"
            value={usersCount ?? 0}
            icon={<TeamOutlined />}
            tint={token.colorPrimary}
            loading={loading}
          />
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <StatCard title="Matches today" value="—" icon={<ThunderboltOutlined />} tint="#4CC38A" pending />
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <StatCard title="Tournaments today" value="—" icon={<TrophyOutlined />} tint="#6AA9E0" pending />
        </Col>
      </Row>
    </div>
  );
}
