"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { App, Button, Card, Input, Select, Space, Table, Typography } from "antd";
import type { TableColumnsType } from "antd";
import {
  ReloadOutlined,
  EyeOutlined,
  ThunderboltOutlined,
  LeftOutlined,
  RightOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";
import { useLocale } from "@contexts/locale";
import { getErrorMessage } from "@/lib/errors";
import { useFormat, useT } from "@i18n";
import type { AdminMatch, MatchContextType, MatchStatus, Paged } from "@/types/admin";
import {
  ContextTag,
  MatchStatusTag,
  ModeTags,
  PageHeader,
  SeatLine,
  ShortId,
  canCancelMatch as canCancel,
  useReasonPrompt,
} from "@components/admin-ui";

const { Text } = Typography;
const ENDPOINT = "/api/v1/admin/matches";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUSES: MatchStatus[] = ["WAITING_FOR_PLAYERS", "IN_PROGRESS", "FINISHED", "CANCELLED"];
const CONTEXTS: MatchContextType[] = ["TOURNAMENT", "PRIVATE_ROOM", "UNRANKED_BOTS", "QUICK_MATCH"];

export default function MatchesPage() {
  const t = useT();
  const isRtl = useLocale().locale === "ar";
  const { dateTime } = useFormat();
  const { message } = App.useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { ask, modal } = useReasonPrompt();

  const [items, setItems] = useState<AdminMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>(searchParams.get("status") ?? "ALL");
  const [context, setContext] = useState<string>(searchParams.get("contextType") ?? "ALL");
  const [userId, setUserId] = useState<string>(searchParams.get("userId") ?? "");
  const [userInput, setUserInput] = useState<string>(searchParams.get("userId") ?? "");
  const [cursor, setCursor] = useState<string | null>(null);
  const [previousCursors, setPreviousCursors] = useState<(string | null)[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { limit: 20 };
      if (cursor) params.cursor = cursor;
      if (status !== "ALL") params.status = status;
      if (context !== "ALL") params.contextType = context;
      if (userId) params.userId = userId;
      const { data } = await api.get<Paged<AdminMatch>>(ENDPOINT, { params });
      setItems(data.items ?? []);
      setNextCursor(data.nextCursor ?? null);
    } catch (error) {
      message.error(getErrorMessage(error, t("Something went wrong.")));
    } finally {
      setLoading(false);
    }
  }, [cursor, status, context, userId, message, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetPagination = () => {
    setCursor(null);
    setPreviousCursors([]);
    setNextCursor(null);
  };

  const applyUser = () => {
    const value = userInput.trim();
    if (value && !UUID.test(value)) {
      message.warning(t("Enter a full player ID (UUID)."));
      return;
    }
    setUserId(value);
    resetPagination();
  };

  const cancelMatch = async (match: AdminMatch) => {
    const reason = await ask(
      t("Cancel this match?"),
      t("Cancel match"),
      <Text type="secondary">{t("The players are told, nobody is placed and no rating changes.")}</Text>,
    );
    if (!reason) return;
    try {
      await api.post(`${ENDPOINT}/${match.id}/cancel`, { reason });
      message.success(t("Match cancelled."));
      void load();
    } catch (error) {
      message.error(getErrorMessage(error));
    }
  };

  const columns: TableColumnsType<AdminMatch> = [
      {
        title: t("Match"),
        key: "id",
        width: 190,
        render: (_, m) => (
          <Space direction="vertical" size={2}>
            <ShortId id={m.id} />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {dateTime(m.createdAt)}
            </Text>
          </Space>
        ),
      },
      {
        title: t("Type"),
        key: "type",
        width: 200,
        render: (_, m) => (
          <Space direction="vertical" size={4}>
            <ContextTag value={m.contextType} />
            <ModeTags mode={m.mode} />
          </Space>
        ),
      },
      {
        title: t("Status"),
        key: "status",
        width: 160,
        render: (_, m) => <MatchStatusTag status={m.status} endReason={m.endReason} />,
      },
      {
        title: t("Players"),
        key: "seats",
        render: (_, m) => (
          <Space direction="vertical" size={0}>
            {[...m.seats]
              .sort((a, b) => a.seat - b.seat)
              .map((s) => (
                <SeatLine key={s.seat} seat={s} />
              ))}
          </Space>
        ),
      },
      {
        title: t("Started / Ended"),
        key: "time",
        width: 190,
        render: (_, m) => (
          <Space direction="vertical" size={2}>
            <Text style={{ fontSize: 13 }}>{dateTime(m.startedAt)}</Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {dateTime(m.endedAt)}
            </Text>
          </Space>
        ),
      },
      {
        title: t("Actions"),
        key: "actions",
        align: "end" as const,
        width: 200,
        render: (_, m) => (
          <Space>
            <Button icon={<EyeOutlined />} onClick={() => router.push(`/matches/${m.id}`)}>
              {t("Details")}
            </Button>
            {canCancel(m) && (
              <Button danger icon={<StopOutlined />} onClick={() => void cancelMatch(m)} aria-label={t("Cancel match")} />
            )}
          </Space>
        ),
      },
  ];

  const live = items.filter((m) => m.status === "IN_PROGRESS").length;

  return (
    <div style={{ padding: 24 }}>
      {modal}
      <PageHeader
        icon={<ThunderboltOutlined />}
        title={t("Matches")}
        subtitle={t("Live and finished matches, newest first. Open one to see its hands and replay.")}
        extra={
          <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
            {t("Refresh")}
          </Button>
        }
      />

      <Card>
        <Space style={{ width: "100%", marginBottom: 20 }} wrap size="middle">
          <Select
            value={status}
            onChange={(v) => {
              setStatus(v);
              resetPagination();
            }}
            options={[{ label: t("All statuses"), value: "ALL" }, ...STATUSES.map((s) => ({ label: t(s), value: s }))]}
            style={{ width: 200 }}
            aria-label={t("Status")}
          />
          <Select
            value={context}
            onChange={(v) => {
              setContext(v);
              resetPagination();
            }}
            options={[{ label: t("All types"), value: "ALL" }, ...CONTEXTS.map((c) => ({ label: t(c), value: c }))]}
            style={{ width: 200 }}
            aria-label={t("Type")}
          />
          <Input.Search
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onSearch={applyUser}
            allowClear
            placeholder={t("Player ID")}
            style={{ width: "min(340px, calc(100vw - 100px))" }}
          />
          <Button
            onClick={() => {
              setStatus("ALL");
              setContext("ALL");
              setUserId("");
              setUserInput("");
              resetPagination();
            }}
          >
            {t("Clear Filters")}
          </Button>
        </Space>

        <Table<AdminMatch>
          rowKey="id"
          columns={columns}
          dataSource={items}
          loading={loading}
          pagination={false}
          scroll={{ x: 1150 }}
          locale={{ emptyText: t("No matches found for these filters.") }}
        />

        <Space style={{ width: "100%", justifyContent: "space-between", marginTop: 20 }} wrap>
          <Text type="secondary">
            {t("{count} matches on this page · {live} live", { count: items.length, live })}
          </Text>
          <Space>
            <Button
              icon={isRtl ? <RightOutlined /> : <LeftOutlined />}
              disabled={previousCursors.length === 0 || loading}
              onClick={() => {
                const prev = previousCursors[previousCursors.length - 1];
                setPreviousCursors((p) => p.slice(0, -1));
                setCursor(prev);
              }}
            >
              {t("Previous")}
            </Button>
            <Button
              type="primary"
              icon={isRtl ? <LeftOutlined /> : <RightOutlined />}
              iconPosition="end"
              disabled={!nextCursor || loading}
              onClick={() => {
                setPreviousCursors((p) => [...p, cursor]);
                setCursor(nextCursor);
              }}
            >
              {t("Next")}
            </Button>
          </Space>
        </Space>
      </Card>
    </div>
  );
}
