
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  App,
  Button,
  Card,
  DatePicker,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { TableColumnsType } from "antd";
import {
  ReloadOutlined,
  EyeOutlined,
  TrophyOutlined,
  LeftOutlined,
  RightOutlined,
} from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { api } from "@/lib/api";
import { useLocale } from "@contexts/locale";
import { useFormat, useT } from "@i18n";

const { Title, Text } = Typography;

type TournamentStatus =
  | "SCHEDULED"
  | "REGISTRATION_OPEN"
  | "REGISTRATION_CLOSED"
  | "IN_PROGRESS"
  | "FINISHED"
  | "CANCELLED";

type Tournament = {
  id: string;
  slotId: string;
  nameAr: string;
  nameEn: string;
  mode: "TRIX" | "COMPLEX";
  status: TournamentStatus;
  slotDate: string;
  registrationOpensAt: string;
  registrationClosesAt: string;
  startsAt: string;
  expectedEndsAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  winnerId: string | null;
  registeredCount: number;
  minPlayers: number;
  registered: boolean;
};

type TournamentListResponse = {
  items: Tournament[];
  nextCursor: string | null;
};

const ENDPOINT = "/api/v1/admin/tournaments";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "ALL" },
  { label: "Scheduled", value: "SCHEDULED" },
  { label: "Registration Open", value: "REGISTRATION_OPEN" },
  { label: "Registration Closed", value: "REGISTRATION_CLOSED" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "Finished", value: "FINISHED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const STATUS_COLORS: Record<TournamentStatus, string> = {
  SCHEDULED: "blue",
  REGISTRATION_OPEN: "green",
  REGISTRATION_CLOSED: "orange",
  IN_PROGRESS: "processing",
  FINISHED: "default",
  CANCELLED: "red",
};

function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  const e = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };

  const value =
    e?.response?.data?.message ??
    e?.message ??
    fallback;

  return Array.isArray(value) ? value.join(", ") : value;
}

function formatStatus(status: TournamentStatus, t: ReturnType<typeof useT>) {
  const label = t(status);
  return label === status ? status.replaceAll("_", " ") : label;
}

export default function TournamentsPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const t = useT();
  const isRtl = useLocale().locale === "ar";
  const { dateTime, locale } = useFormat();

  const [items, setItems] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>("ALL");
  const [date, setDate] = useState<Dayjs | null>(dayjs());
  const [cursor, setCursor] = useState<string | null>(null);
  const [previousCursors, setPreviousCursors] = useState<
    (string | null)[]
  >([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const loadTournaments = useCallback(async () => {
    setLoading(true);

    try {
      const params: Record<string, string | number> = {
        limit: 20,
      };

      if (cursor) params.cursor = cursor;
      if (status !== "ALL") params.status = status;
      if (date) params.date = date.format("YYYY-MM-DD");

      const response = await api.get<TournamentListResponse>(
        ENDPOINT,
        { params },
      );

      setItems(response.data.items ?? []);
      setNextCursor(response.data.nextCursor ?? null);
    } catch (error) {
      message.error(getErrorMessage(error, t("Something went wrong.")));
    } finally {
      setLoading(false);
    }
  }, [cursor, status, date, message, t]);

  useEffect(() => {
    void loadTournaments();
  }, [loadTournaments]);

  const resetPagination = () => {
    setCursor(null);
    setPreviousCursors([]);
    setNextCursor(null);
  };

  const handleStatusChange = (value: string) => {
    setStatus(value);
    resetPagination();
  };

  const handleDateChange = (value: Dayjs | null) => {
    setDate(value);
    resetPagination();
  };

  const goNext = () => {
    if (!nextCursor) return;

    setPreviousCursors((previous) => [...previous, cursor]);
    setCursor(nextCursor);
  };

  const goPrevious = () => {
    if (previousCursors.length === 0) return;

    const previous = previousCursors[previousCursors.length - 1];

    setPreviousCursors((items) => items.slice(0, -1));
    setCursor(previous);
  };

  const columns: TableColumnsType<Tournament> = [
    {
      title: t("Tournament"),
      key: "name",
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Text strong>{locale === "ar" ? record.nameAr : record.nameEn}</Text>
          <Text type="secondary">{locale === "ar" ? record.nameEn : record.nameAr}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t("ID")}: {record.id}
          </Text>
        </Space>
      ),
    },
    {
      title: t("Mode"),
      dataIndex: "mode",
      key: "mode",
      render: (mode: Tournament["mode"]) => (
        <Tag color={mode === "TRIX" ? "blue" : "purple"}>
          {mode === "TRIX" ? t("Trix") : t("Complex")}
        </Tag>
      ),
    },
    {
      title: t("Status"),
      dataIndex: "status",
      key: "status",
      render: (value: TournamentStatus) => (
        <Tag color={STATUS_COLORS[value]}>
          {formatStatus(value, t)}
        </Tag>
      ),
    },
    {
      title: t("Date"),
      dataIndex: "slotDate",
      key: "slotDate",
      render: (value: string) => value,
    },
    {
      title: t("Starts At"),
      dataIndex: "startsAt",
      key: "startsAt",
      render: (value: string) => dateTime(value),
    },
    {
      title: t("Players"),
      key: "players",
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Text strong>{record.registeredCount}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t("Minimum: {count}", { count: record.minPlayers })}
          </Text>
        </Space>
      ),
    },
    {
      title: t("Actions"),
      key: "actions",
      align: "end",
      render: (_, record) => (
        <Button
          icon={<EyeOutlined />}
          onClick={() =>
            router.push(`/tournaments/${encodeURIComponent(record.id)}`)
          }
        >
          {t("Details")}
        </Button>
      ),
    },
  ];

  const statusCounts = items.reduce(
    (counts, item) => {
      counts[item.status] = (counts[item.status] ?? 0) + 1;
      return counts;
    },
    {} as Partial<Record<TournamentStatus, number>>,
  );

  return (
    <div style={{ padding: 24 }}>
      <Space
        align="center"
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
        wrap
      >
        <Space align="start">
          <TrophyOutlined style={{ fontSize: 26, marginTop: 5 }} />
          <div>
            <Title level={2} style={{ margin: 0 }}>
              {t("Tournaments")}
            </Title>
            <Text type="secondary">
              {t("Browse tournaments, monitor registrations, and manage tournament details.")}
            </Text>
          </div>
        </Space>

        <Button
          icon={<ReloadOutlined />}
          onClick={() => void loadTournaments()}
          loading={loading}
        >
          {t("Refresh")}
        </Button>
      </Space>

      <Card style={{ marginBottom: 16 }}>
        <Space size="middle" wrap>
          <div>
            <Text type="secondary">{t("On This Page")}</Text>
            <Title level={3} style={{ margin: 0 }}>
              {items.length}
            </Title>
          </div>

          <div>
            <Text type="secondary">{t("In Progress")}</Text>
            <Title level={3} style={{ margin: 0 }}>
              {statusCounts.IN_PROGRESS ?? 0}
            </Title>
          </div>

          <div>
            <Text type="secondary">{t("Registration Open")}</Text>
            <Title level={3} style={{ margin: 0 }}>
              {statusCounts.REGISTRATION_OPEN ?? 0}
            </Title>
          </div>
        </Space>
      </Card>

      <Card>
        <Space
          style={{ width: "100%", marginBottom: 20 }}
          wrap
          size="middle"
        >
          <Select
            value={status}
            onChange={handleStatusChange}
            options={STATUS_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
            style={{ width: 220 }}
            aria-label={t("Filter by tournament status")}
          />

          <DatePicker
            value={date}
            onChange={handleDateChange}
            allowClear
            format="YYYY-MM-DD"
            placeholder={t("Filter by Damascus date")}
            style={{ width: 220 }}
          />

          <Button
            onClick={() => {
              setStatus("ALL");
              setDate(null);
              resetPagination();
            }}
          >
            {t("Clear Filters")}
          </Button>
        </Space>

        <Table<Tournament>
          rowKey="id"
          columns={columns}
          dataSource={items}
          loading={loading}
          pagination={false}
          scroll={{ x: 1100 }}
          locale={{ emptyText: t("No tournaments found for these filters.") }}
        />

        <Space
          style={{
            width: "100%",
            justifyContent: "space-between",
            marginTop: 20,
          }}
          wrap
        >
          <Text type="secondary">
            {t("{count} tournaments on this page", { count: items.length })}
          </Text>

          <Space>
            <Button
              icon={isRtl ? <RightOutlined /> : <LeftOutlined />}
              disabled={previousCursors.length === 0 || loading}
              onClick={goPrevious}
            >
              {t("Previous")}
            </Button>

            <Button
              type="primary"
              icon={isRtl ? <LeftOutlined /> : <RightOutlined />}
              iconPosition="end"
              disabled={!nextCursor || loading}
              onClick={goNext}
            >
              {t("Next")}
            </Button>
          </Space>
        </Space>
      </Card>
    </div>
  );
}
