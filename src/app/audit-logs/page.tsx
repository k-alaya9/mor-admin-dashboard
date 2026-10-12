
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  App,
  Button,
  Card,
  DatePicker,
  Descriptions,
  Drawer,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { TableColumnsType } from "antd";
import type { Dayjs } from "dayjs";
import {
  ReloadOutlined,
  SearchOutlined,
  ClearOutlined,
} from "@ant-design/icons";
import {api} from "@/lib/api";
import { useFormat, useT } from "@i18n";
import { useLocale } from "@contexts/locale";

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const ACTIONS = [
  "ADMIN_CREATE",
  "ADMIN_PASSWORD_CHANGE",
  "USER_BAN",
  "USER_UNBAN",
  "USER_ROLE_CHANGE",
  "SETTING_UPDATE",
  "MATCH_VIEW",
  "MATCH_CANCEL",
  "ROOM_CLOSE",
  "RATING_ADJUST",
];

const TARGET_TYPES = ["User", "AppSetting", "Match", "Room"];

type AuditActor = {
  id?: string;
  email?: string;
  displayName?: string;
  role?: string;
};

type AuditLog = {
  id: string;
  actorId?: string | null;
  actor?: AuditActor | null;
  action: string;
  targetType: string;
  targetId: string;
  payload: Record<string, unknown>;
  ip?: string | null;
  createdAt: string;
};

type AuditResponse = {
  items: AuditLog[];
  nextCursor?: unknown | null;
};

function stringify(value: unknown) {
  if (value === null || value === undefined) return "—";

  if (typeof value === "string") return value;

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export default function AuditLogsPage() {
  const { message } = App.useApp();
  const t = useT();
  const { locale } = useLocale();
  const { dateTime: formatDate } = useFormat();
  const actionLabel = (value: string) =>
    locale === "ar" ? t(`audit.${value}`) : value;
  const targetLabel = (value: string) =>
    locale === "ar" ? t(`target.${value}`) : value;

  const [items, setItems] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [nextCursor, setNextCursor] = useState<unknown | null>(null);
  const [cursorHistory, setCursorHistory] = useState<(string | undefined)[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [selected, setSelected] = useState<AuditLog | null>(null);

  const [actorIdInput, setActorIdInput] = useState("");
  const [targetIdInput, setTargetIdInput] = useState("");
  const [actorId, setActorId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [action, setAction] = useState<string | undefined>();
  const [targetType, setTargetType] = useState<string | undefined>();
  const [dateRange, setDateRange] = useState<
    [Dayjs | null, Dayjs | null] | null
  >(null);

  const loadLogs = useCallback(
    async (cursor?: string) => {
      setLoading(true);

      try {
        const params: Record<string, string | number> = {
          limit: 20,
        };

        if (cursor) params.cursor = cursor;
        if (actorId) params.actorId = actorId;
        if (action) params.action = action;
        if (targetType) params.targetType = targetType;
        if (targetId) params.targetId = targetId;

        if (dateRange?.[0]) {
          params.from = dateRange[0].startOf("day").toISOString();
        }

        if (dateRange?.[1]) {
          params.to = dateRange[1].endOf("day").toISOString();
        }

        const response = await api.get<AuditResponse>(
          "/api/v1/admin/audit-logs",
          { params }
        );

        setItems(response.data.items ?? []);
        setNextCursor(response.data.nextCursor ?? null);
      } catch (error: any) {
  console.error("Audit logs error:", error);
  console.error("Status:", error?.response?.status);
  console.error("Response:", error?.response?.data);

  const status = error?.response?.status;
  const backendMessage = error?.response?.data?.message;

  message.error(
    t("Audit logs failed ({status}): {reason}", {
      status: status ?? t("Network Error"),
      reason: Array.isArray(backendMessage)
        ? backendMessage.join(", ")
        : backendMessage ?? error?.message ?? t("Unknown error"),
    })
  );
} finally {
  setLoading(false);
}
    },
    [actorId, action, targetType, targetId, dateRange, message, t]
  );

  useEffect(() => {
      console.log("[AuditLogs] useEffect triggered");
  console.log("[AuditLogs] loadLogs:", typeof loadLogs);
  console.log("[AuditLogs] cursor:", cursorHistory[pageIndex]);

    void loadLogs(cursorHistory[pageIndex]);
  }, [loadLogs, cursorHistory, pageIndex]);

  const applyFilters = () => {
    setActorId(actorIdInput.trim());
    setTargetId(targetIdInput.trim());
    setCursorHistory([]);
    setPageIndex(0);
  };

  const clearFilters = () => {
    setActorIdInput("");
    setTargetIdInput("");
    setActorId("");
    setTargetId("");
    setAction(undefined);
    setTargetType(undefined);
    setDateRange(null);
    setCursorHistory([]);
    setPageIndex(0);
  };

  const goNext = () => {
    if (
      typeof nextCursor !== "string" ||
      !nextCursor ||
      loading
    ) {
      return;
    }

    const nextPage = pageIndex + 1;

    setCursorHistory((previous) => {
      const updated = previous.slice(0, nextPage);
      updated[nextPage] = nextCursor;
      return updated;
    });

    setPageIndex(nextPage);
  };

  const goPrevious = () => {
    if (pageIndex === 0 || loading) return;
    setPageIndex((previous) => previous - 1);
  };

  const columns: TableColumnsType<AuditLog> = [
    {
      title: t("Date"),
      dataIndex: "createdAt",
      key: "createdAt",
      width: 190,
      render: (value: string) => formatDate(value),
    },
    {
      title: t("Action"),
      dataIndex: "action",
      key: "action",
      width: 230,
      render: (value: string) => <Tag>{actionLabel(value)}</Tag>,
    },
    {
      title: t("Actor"),
      key: "actor",
      render: (_, record) =>
        record.actor?.displayName ??
        record.actor?.email ??
        record.actorId ??
        t("System"),
    },
    {
      title: t("Target"),
      key: "target",
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Text>{targetLabel(record.targetType)}</Text>
          <Text type="secondary" copyable>
            {record.targetId}
          </Text>
        </Space>
      ),
    },
    {
      title: t("Details"),
      key: "details",
      render: (_, record) => (
        <Button type="link" onClick={() => setSelected(record)}>
          {t("View details")}
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Space
        align="start"
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
      >
        <div>
          <Title level={2}>{t("Audit Logs")}</Title>
          <Text type="secondary">
            {t("Review administrative actions and system changes.")}
          </Text>
        </div>

        <Button
          icon={<ReloadOutlined />}
          onClick={() => void loadLogs(cursorHistory[pageIndex])}
          loading={loading}
        >
          {t("Refresh")}
        </Button>
      </Space>

      <Card style={{ marginBottom: 16 }}>
        <Space wrap size="middle">
          <Input
            placeholder={t("Actor ID")}
            value={actorIdInput}
            onChange={(event) => setActorIdInput(event.target.value)}
            style={{ width: 200 }}
            allowClear
          />

          <Select
            placeholder={t("Action")}
            value={action}
            onChange={setAction}
            options={ACTIONS.map((value) => ({
              label: actionLabel(value),
              value,
            }))}
            style={{ width: 240 }}
            allowClear
          />

          <Select
            placeholder={t("Target type")}
            value={targetType}
            onChange={setTargetType}
            options={TARGET_TYPES.map((value) => ({
              label: targetLabel(value),
              value,
            }))}
            style={{ width: 160 }}
            allowClear
          />

          <Input
            placeholder={t("Target ID")}
            value={targetIdInput}
            onChange={(event) => setTargetIdInput(event.target.value)}
            style={{ width: 200 }}
            allowClear
          />

          <RangePicker
            value={dateRange}
            onChange={(value) =>
              setDateRange(
                value as [Dayjs | null, Dayjs | null] | null
              )
            }
            showTime
          />

          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={applyFilters}
          >
            {t("Apply")}
          </Button>

          <Button
            icon={<ClearOutlined />}
            onClick={clearFilters}
          >
            {t("Clear")}
          </Button>
        </Space>
      </Card>

      <Card>
        <Table<AuditLog>
          rowKey="id"
          columns={columns}
          dataSource={items}
          loading={loading}
          pagination={false}
          scroll={{ x: 1000 }}
          locale={{ emptyText: t("No audit logs found.") }}
        />

        <Space
          style={{
            width: "100%",
            justifyContent: "space-between",
            marginTop: 20,
          }}
        >
          <Text type="secondary">
            {t("Page {page} · {count} records", {
              page: pageIndex + 1,
              count: items.length,
            })}
          </Text>

          <Space>
            <Button
              onClick={goPrevious}
              disabled={pageIndex === 0 || loading}
            >
              {t("Previous")}
            </Button>

            <Button
              type="primary"
              onClick={goNext}
              disabled={
                typeof nextCursor !== "string" ||
                !nextCursor ||
                loading
              }
            >
              {t("Next")}
            </Button>
          </Space>
        </Space>
      </Card>

      <Drawer
        title={t("Audit Log Details")}
        open={!!selected}
        onClose={() => setSelected(null)}
        width={560}
      >
        {selected && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label={t("ID")}>
              <Text copyable>{selected.id}</Text>
            </Descriptions.Item>

            <Descriptions.Item label={t("Date")}>
              {formatDate(selected.createdAt)}
            </Descriptions.Item>

            <Descriptions.Item label={t("Action")}>
              <Tag>{actionLabel(selected.action)}</Tag>
            </Descriptions.Item>

            <Descriptions.Item label={t("Actor")}>
              {selected.actor?.displayName ??
                selected.actor?.email ??
                selected.actorId ??
                t("System")}
            </Descriptions.Item>

            <Descriptions.Item label={t("Actor ID")}>
              {selected.actorId ?? t("System")}
            </Descriptions.Item>

            <Descriptions.Item label={t("Target type")}>
              {targetLabel(selected.targetType)}
            </Descriptions.Item>

            <Descriptions.Item label={t("Target ID")}>
              <Text copyable>{selected.targetId}</Text>
            </Descriptions.Item>

            <Descriptions.Item label={t("IP address")}>
              {selected.ip ?? "—"}
            </Descriptions.Item>

            <Descriptions.Item label={t("Payload")}>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                }}
              >
                {stringify(selected.payload)}
              </pre>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
