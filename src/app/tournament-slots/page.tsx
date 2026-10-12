"use client";

import { useCallback, useEffect, useState } from "react";
import {
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  TimePicker,
  Typography,
} from "antd";
import type { TableColumnsType } from "antd";
import {
  PlusOutlined,
  ReloadOutlined,
  EditOutlined,
  DeleteOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { api } from "@/lib/api";
import { useFormat, useT, type TranslateVars } from "@i18n";

const { Title, Text } = Typography;

type TournamentMode = "TRIX" | "COMPLEX";

type TournamentSlot = {
  id: string;
  nameAr: string;
  nameEn: string;
  mode: TournamentMode;
  registrationOpensAt: string;
  startsAt: string;
  enabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

type SlotListResponse = {
  items: TournamentSlot[];
  nextCursor: string | null;
};

type SlotFormValues = {
  nameAr: string;
  nameEn: string;
  mode: TournamentMode;
  registrationOpensAt: Dayjs;
  startsAt: Dayjs;
  enabled: boolean;
  sortOrder: number;
};

const ENDPOINT = "/api/v1/admin/tournament-slots";

function getErrorMessage(
  error: unknown,
  t: (key: string, vars?: TranslateVars) => string,
): string {
  const e = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };

  const value =
    e?.response?.data?.message ??
    e?.message ??
    t("Something went wrong.");

  return Array.isArray(value) ? value.join(", ") : value;
}

export default function TournamentSlotsPage() {
  const { message, modal } = App.useApp();
  const t = useT();
  const { dateTime } = useFormat();
  const [form] = Form.useForm<SlotFormValues>();

  const [slots, setSlots] = useState<TournamentSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<TournamentSlot | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadSlots = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get<SlotListResponse>(ENDPOINT, {
        params: { limit: 100 },
      });

      setSlots(response.data.items ?? []);
    } catch (error) {
      message.error(getErrorMessage(error, t));
    } finally {
      setLoading(false);
    }
  }, [message, t]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  const openCreateModal = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      mode: "TRIX",
      enabled: true,
      sortOrder: 0,
      registrationOpensAt: dayjs("04:00", "HH:mm"),
      startsAt: dayjs("05:00", "HH:mm"),
    });
    setModalOpen(true);
  };

  const openEditModal = (slot: TournamentSlot) => {
    setEditing(slot);
    form.setFieldsValue({
      nameAr: slot.nameAr,
      nameEn: slot.nameEn,
      mode: slot.mode,
      registrationOpensAt: dayjs(slot.registrationOpensAt, "HH:mm"),
      startsAt: dayjs(slot.startsAt, "HH:mm"),
      enabled: slot.enabled,
      sortOrder: slot.sortOrder,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();

      if (
        !values.registrationOpensAt ||
        !values.startsAt ||
        !values.registrationOpensAt.isValid() ||
        !values.startsAt.isValid()
      ) {
        message.error(t("Please enter valid registration and start times."));
        return;
      }

      if (
        values.startsAt.format("HH:mm") <=
        values.registrationOpensAt.format("HH:mm")
      ) {
        form.setFields([
          {
            name: "startsAt",
            errors: [t("Start time must be after registration opens.")],
          },
        ]);
        return;
      }

      const payload = {
        nameAr: values.nameAr.trim(),
        nameEn: values.nameEn.trim(),
        mode: values.mode,
        registrationOpensAt: values.registrationOpensAt.format("HH:mm"),
        startsAt: values.startsAt.format("HH:mm"),
        enabled: values.enabled,
        sortOrder: values.sortOrder ?? 0,
      };

      setSaving(true);

      if (editing) {
        await api.patch(
          `${ENDPOINT}/${encodeURIComponent(editing.id)}`,
          payload,
        );
        message.success(t("Tournament slot updated successfully."));
      } else {
        await api.post(ENDPOINT, payload);
        message.success(t("Tournament slot created successfully."));
      }

      setModalOpen(false);
      form.resetFields();
      await loadSlots();
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "errorFields" in error
      ) {
        return;
      }

      message.error(getErrorMessage(error, t));
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (
    slot: TournamentSlot,
    enabled: boolean,
  ) => {
    try {
      setSlots((previous) =>
        previous.map((item) =>
          item.id === slot.id ? { ...item, enabled } : item,
        ),
      );

      await api.patch(`${ENDPOINT}/${encodeURIComponent(slot.id)}`, {
        enabled,
      });

      message.success(enabled ? t("Slot enabled.") : t("Slot disabled."));
      await loadSlots();
    } catch (error) {
      setSlots((previous) =>
        previous.map((item) =>
          item.id === slot.id ? { ...item, enabled: slot.enabled } : item,
        ),
      );
      message.error(getErrorMessage(error, t));
    }
  };

  const deleteSlot = async (slot: TournamentSlot) => {
    setDeletingId(slot.id);

    try {
      await api.delete(`${ENDPOINT}/${encodeURIComponent(slot.id)}`);
      message.success(t("Tournament slot deleted."));
      await loadSlots();
    } catch (error) {
      const errorMessage = getErrorMessage(error, t);

      if (errorMessage.includes("TOURNAMENT_SLOT_IN_USE")) {
        modal.warning({
          title: t("This slot is already in use"),
          content: t(
            "It cannot be deleted because a tournament has already been created from it. Disable the slot instead.",
          ),
          okText: t("Got it"),
        });
      } else {
        message.error(errorMessage);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const columns: TableColumnsType<TournamentSlot> = [
    {
      title: t("Order"),
      dataIndex: "sortOrder",
      key: "sortOrder",
      width: 85,
      sorter: (a, b) => a.sortOrder - b.sortOrder,
    },
    {
      title: t("Tournament Slot"),
      key: "name",
      render: (_, slot) => (
        <Space direction="vertical" size={2}>
          <Text strong>{slot.nameAr}</Text>
          <Text type="secondary">{slot.nameEn}</Text>
        </Space>
      ),
    },
    {
      title: t("Mode"),
      dataIndex: "mode",
      key: "mode",
      render: (mode: TournamentMode) => (
        <Tag color={mode === "TRIX" ? "blue" : "purple"}>
          {mode === "TRIX" ? t("Trix") : t("Complex")}
        </Tag>
      ),
    },
    {
      title: t("Registration Opens"),
      dataIndex: "registrationOpensAt",
      key: "registrationOpensAt",
      render: (value: string) => (
        <Space>
          <ClockCircleOutlined />
          {value}
        </Space>
      ),
    },
    {
      title: t("Starts At"),
      dataIndex: "startsAt",
      key: "startsAt",
      render: (value: string) => (
        <Text strong>{value}</Text>
      ),
    },
    {
      title: t("Status"),
      dataIndex: "enabled",
      key: "enabled",
      render: (enabled: boolean, slot) => (
        <Switch
          checked={enabled}
          checkedChildren={t("Enabled")}
          unCheckedChildren={t("Disabled")}
          onChange={(value) => void toggleEnabled(slot, value)}
        />
      ),
    },
    {
      title: t("Last Updated"),
      dataIndex: "updatedAt",
      key: "updatedAt",
      responsive: ["lg"],
      render: (value: string) => dateTime(value),
    },
    {
      title: t("Actions"),
      key: "actions",
      align: "end",
      render: (_, slot) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => openEditModal(slot)}
          >
            {t("Edit")}
          </Button>
          <Popconfirm
            title={t("Delete this tournament slot?")}
            description={t("A slot already used by a tournament cannot be deleted.")}
            okText={t("Delete")}
            cancelText={t("Cancel")}
            okButtonProps={{ danger: true }}
            onConfirm={() => void deleteSlot(slot)}
          >
            <Button
              danger
              icon={<DeleteOutlined />}
              loading={deletingId === slot.id}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const enabledCount = slots.filter((slot) => slot.enabled).length;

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
        <div>
          <Title level={2} style={{ margin: 0 }}>
            {t("Tournament Slots")}
          </Title>
          <Text type="secondary">
            {t("Manage recurring daily tournament schedules. Times use Damascus time.")}
          </Text>
        </div>

        <Space wrap>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => void loadSlots()}
            loading={loading}
          >
            {t("Refresh")}
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreateModal}
          >
            {t("Add Slot")}
          </Button>
        </Space>
      </Space>

      <Space size="middle" wrap style={{ marginBottom: 20 }}>
        <Card size="small" style={{ minWidth: 160 }}>
          <Text type="secondary">{t("Total Slots")}</Text>
          <Title level={3} style={{ margin: "4px 0 0" }}>
            {slots.length}
          </Title>
        </Card>
        <Card size="small" style={{ minWidth: 160 }}>
          <Text type="secondary">{t("Enabled Slots")}</Text>
          <Title level={3} style={{ margin: "4px 0 0" }}>
            {enabledCount}
          </Title>
        </Card>
        <Card size="small" style={{ minWidth: 160 }}>
          <Text type="secondary">{t("Disabled Slots")}</Text>
          <Title level={3} style={{ margin: "4px 0 0" }}>
            {slots.length - enabledCount}
          </Title>
        </Card>
      </Space>

      <Card>
        <Table<TournamentSlot>
          rowKey="id"
          columns={columns}
          dataSource={slots}
          loading={loading}
          scroll={{ x: 1000 }}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50, 100],
            showTotal: (total) => t("{count} slots", { count: total }),
          }}
          locale={{ emptyText: t("No tournament slots found.") }}
        />
      </Card>

      <Modal
        title={editing ? t("Edit Tournament Slot") : t("Add Tournament Slot")}
        open={modalOpen}
        onCancel={() => {
          if (!saving) setModalOpen(false);
        }}
        onOk={() => void handleSave()}
        confirmLoading={saving}
        okText={editing ? t("Save Changes") : t("Create Slot")}
        cancelText={t("Cancel")}
        destroyOnHidden
        width={600}
      >
        <Form<SlotFormValues>
          form={form}
          layout="vertical"
          requiredMark
          style={{ marginTop: 24 }}
        >
          <Form.Item
            name="nameAr"
            label={t("Arabic Name")}
            rules={[
              { required: true, message: t("Enter the Arabic name.") },
              { max: 60, message: t("Maximum {count} characters.", { count: 60 }) },
            ]}
          >
            <Input placeholder="مثلاً: الفجر" maxLength={60} />
          </Form.Item>

          <Form.Item
            name="nameEn"
            label={t("English Name")}
            rules={[
              { required: true, message: t("Enter the English name.") },
              { max: 60, message: t("Maximum {count} characters.", { count: 60 }) },
            ]}
          >
            <Input placeholder={t("e.g. Dawn")} maxLength={60} />
          </Form.Item>

          <Form.Item
            name="mode"
            label={t("Tournament Mode")}
            rules={[{ required: true }]}
          >
            <Select
              options={[
                { label: t("Trix"), value: "TRIX" },
                { label: t("Complex"), value: "COMPLEX" },
              ]}
            />
          </Form.Item>

          <Space style={{ display: "flex" }} align="start" size="middle">
            <Form.Item
              name="registrationOpensAt"
              label={t("Registration Opens (Damascus)")}
              rules={[{ required: true, message: t("Select registration time.") }]}
              style={{ flex: 1, minWidth: 0 }}
            >
              <TimePicker
                format="HH:mm"
                minuteStep={5}
                style={{ width: "100%" }}
                needConfirm={false}
              />
            </Form.Item>

            <Form.Item
              name="startsAt"
              label={t("Tournament Starts (Damascus)")}
              rules={[{ required: true, message: t("Select start time.") }]}
              style={{ flex: 1, minWidth: 0 }}
            >
              <TimePicker
                format="HH:mm"
                minuteStep={5}
                style={{ width: "100%" }}
                needConfirm={false}
              />
            </Form.Item>
          </Space>

          <Form.Item
            name="sortOrder"
            label={t("Display Order")}
            rules={[{ required: true, message: t("Enter display order.") }]}
          >
            <InputNumber min={0} precision={0} style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item
            name="enabled"
            label={t("Enabled")}
            valuePropName="checked"
          >
            <Switch checkedChildren={t("Enabled")} unCheckedChildren={t("Disabled")} />
          </Form.Item>

          <Text type="secondary">
            {t(
              "Changes to a slot affect tournaments created in the future. Existing tournaments keep the schedule and names they were created with.",
            )}
          </Text>
        </Form>
      </Modal>
    </div>
  );
}
