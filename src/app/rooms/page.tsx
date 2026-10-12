"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { App, Button, Card, Col, Row, Select, Space, Switch, Table, Tag, Tooltip, Typography, theme } from "antd";
import type { TableColumnsType } from "antd";
import {
  AppstoreOutlined,
  CloseCircleOutlined,
  CrownFilled,
  EyeOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { useFormat, useT } from "@i18n";
import type { AdminRoom, Paged, RoomStatus } from "@/types/admin";
import { ModeTags, PageHeader, ShortId, useReasonPrompt } from "@components/admin-ui";

const { Text, Title } = Typography;
const ENDPOINT = "/api/v1/admin/rooms";
const AUTO_REFRESH_MS = 15_000;

function timeAgo(value: string, t: (k: string, v?: Record<string, number>) => string) {
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return t("just now");
  if (minutes < 60) return t("{n} min ago", { n: minutes });
  return t("{n} h ago", { n: Math.floor(minutes / 60) });
}

export default function RoomsPage() {
  const t = useT();
  const { dateTime } = useFormat();
  const { token } = theme.useToken();
  const { message } = App.useApp();
  const router = useRouter();
  const { ask, modal } = useReasonPrompt();

  const [items, setItems] = useState<AdminRoom[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>("ALL");
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [auto, setAuto] = useState(true);

  const load = useCallback(
    async (append?: string | null) => {
      setLoading(true);
      try {
        const params: Record<string, string | number> = { limit: 50 };
        if (status !== "ALL") params.status = status;
        if (append) params.cursor = append;
        const { data } = await api.get<Paged<AdminRoom>>(ENDPOINT, { params });
        setItems((prev) => (append ? [...prev, ...(data.items ?? [])] : data.items ?? []));
        setNextCursor(data.nextCursor ?? null);
      } catch (error) {
        message.error(getErrorMessage(error, t("Something went wrong.")));
      } finally {
        setLoading(false);
      }
    },
    [status, message, t],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => void load(), AUTO_REFRESH_MS);
    return () => clearInterval(timer);
  }, [auto, load]);

  const closeRoom = async (room: AdminRoom) => {
    const reason = await ask(
      t("Close room {code}?", { code: room.code }),
      t("Close room"),
      <Text type="secondary">
        {room.status === "PLAYING"
          ? t("Everyone is sent out of the room. The match being played is not stopped; cancel it from its page if needed.")
          : t("Everyone is sent out of the room and the code becomes free.")}
      </Text>,
    );
    if (!reason) return;
    try {
      await api.post(`${ENDPOINT}/${room.id}/close`, { reason });
      message.success(t("Room closed."));
      void load();
    } catch (error) {
      message.error(getErrorMessage(error));
    }
  };

  const playing = items.filter((r) => r.status === "PLAYING").length;
  const humans = items.reduce((n, r) => n + r.members.length, 0);

  const columns: TableColumnsType<AdminRoom> = [
    {
      title: t("Room"),
      key: "code",
      width: 170,
      render: (_, r) => (
        <Space direction="vertical" size={2}>
          <Text strong copyable={{ text: r.code }} style={{ fontFamily: "ui-monospace, monospace", direction: "ltr" }}>
            {r.code}
          </Text>
          <ShortId id={r.id} />
        </Space>
      ),
    },
    {
      title: t("Mode"),
      key: "mode",
      width: 170,
      render: (_, r) => <ModeTags mode={r.mode} teamMode={r.teamMode} />,
    },
    {
      title: t("Status"),
      dataIndex: "status",
      width: 140,
      render: (v: RoomStatus) => <Tag color={v === "PLAYING" ? "processing" : "default"}>{t(v)}</Tag>,
    },
    {
      title: t("Players"),
      key: "members",
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          {[...r.members]
            .sort((a, b) => a.seat - b.seat)
            .map((m) => (
              <Space key={m.userId} size={6}>
                <Text type="secondary" style={{ fontSize: 12, width: 18, display: "inline-block" }}>
                  {m.seat + 1}
                </Text>
                <Text>{m.displayName || m.username || t("Player")}</Text>
                {m.isHost && (
                  <Tooltip title={t("Host")}>
                    <CrownFilled style={{ color: token.colorPrimary }} />
                  </Tooltip>
                )}
              </Space>
            ))}
          {r.members.length < 4 && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t("{n} empty seats (bots fill them)", { n: 4 - r.members.length })}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: t("Matches"),
      dataIndex: "matchesStarted",
      width: 100,
      align: "center",
    },
    {
      title: t("Activity"),
      key: "activity",
      width: 170,
      render: (_, r) => (
        <Space direction="vertical" size={2}>
          <Tooltip title={dateTime(r.lastActivityAt)}>
            <Text>{timeAgo(r.lastActivityAt, t)}</Text>
          </Tooltip>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t("Opened {time}", { time: dateTime(r.createdAt) })}
          </Text>
        </Space>
      ),
    },
    {
      title: t("Actions"),
      key: "actions",
      align: "end",
      width: 230,
      render: (_, r) => (
        <Space>
          {r.matchId && (
            <Button icon={<EyeOutlined />} onClick={() => router.push(`/matches/${r.matchId}`)}>
              {t("Match")}
            </Button>
          )}
          <Button danger icon={<CloseCircleOutlined />} onClick={() => void closeRoom(r)}>
            {t("Close")}
          </Button>
        </Space>
      ),
    },
  ];

  const stat = (label: string, value: number, color?: string) => (
    <Card size="small" styles={{ body: { padding: "14px 18px" } }}>
      <Text type="secondary" style={{ fontSize: 13 }}>
        {label}
      </Text>
      <Title level={3} style={{ margin: 0, color, fontVariantNumeric: "tabular-nums" }}>
        {value}
      </Title>
    </Card>
  );

  return (
    <div style={{ padding: 24 }}>
      {modal}
      <PageHeader
        icon={<AppstoreOutlined />}
        title={t("Private rooms")}
        subtitle={t("Rooms open right now. A room that closes while you look simply disappears.")}
        extra={
          <Space size={16} wrap>
            <Space size={8}>
              <Switch size="small" checked={auto} onChange={setAuto} />
              <Text type="secondary">{t("Auto refresh")}</Text>
            </Space>
            <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
              {t("Refresh")}
            </Button>
          </Space>
        }
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} md={6}>{stat(t("Open rooms"), items.length)}</Col>
        <Col xs={12} md={6}>{stat(t("Playing now"), playing, playing ? "#4CC38A" : undefined)}</Col>
        <Col xs={12} md={6}>{stat(t("In lobby"), items.length - playing)}</Col>
        <Col xs={12} md={6}>{stat(t("Players in rooms"), humans)}</Col>
      </Row>

      <Card>
        <Space style={{ width: "100%", marginBottom: 20 }} wrap>
          <Select
            value={status}
            onChange={setStatus}
            options={[
              { label: t("All statuses"), value: "ALL" },
              { label: t("LOBBY"), value: "LOBBY" },
              { label: t("PLAYING"), value: "PLAYING" },
            ]}
            style={{ width: 200 }}
            aria-label={t("Status")}
          />
        </Space>

        <Table<AdminRoom>
          rowKey="id"
          columns={columns}
          dataSource={items}
          loading={loading && items.length === 0}
          pagination={false}
          scroll={{ x: 1100 }}
          locale={{ emptyText: t("No open rooms right now.") }}
        />

        {nextCursor && (
          <div style={{ textAlign: "center", marginTop: 16 }}>
            <Button onClick={() => void load(nextCursor)} loading={loading}>
              {t("Load more")}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
