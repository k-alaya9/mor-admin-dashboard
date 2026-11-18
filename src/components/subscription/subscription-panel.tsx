"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, App, Button, Card, DatePicker, Form, Input, Modal, Space, Table, Tag, Tooltip, Typography } from "antd";
import type { TableColumnsType } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { GiftOutlined, ReloadOutlined, StopOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";
import { PLATFORM_COLOR, SUBSCRIPTION_STATUS_COLOR, subscriptionPlatformLabel, subscriptionStatusLabel } from "@/lib/billing-labels";
import { storeErrorMessage } from "@/lib/store-errors";
import { useFormat, useT } from "@i18n";
import { ShortId } from "@components/admin-ui";
import type { AdminSubscription, AdminUserSubscriptions, GrantSubscriptionBody, RevokeSubscriptionBody, SubscriptionStatus } from "@/types/billing";

const { Text, Title } = Typography;

/** The longest a manual grant may run (the backend's limit). */
const GRANT_MAX_DAYS = 1830;
const REASON_MIN = 3;
const REASON_MAX = 200;

export function SubscriptionStatusTag({ status }: { status: SubscriptionStatus }) {
  const t = useT();
  return (
    <Tag color={SUBSCRIPTION_STATUS_COLOR[status]} style={{ marginInlineEnd: 0 }}>
      {subscriptionStatusLabel(status, t)}
    </Tag>
  );
}

export function SubscriptionPlatformTag({ platform }: { platform: AdminSubscription["platform"] }) {
  const t = useT();
  return (
    <Tag color={PLATFORM_COLOR[platform]} style={{ marginInlineEnd: 0 }}>
      {subscriptionPlatformLabel(platform, t)}
    </Tag>
  );
}

export function EnvironmentTag({ environment }: { environment: AdminSubscription["environment"] }) {
  const t = useT();
  return (
    <Tag color={environment === "PRODUCTION" ? "success" : "warning"} bordered={false} style={{ marginInlineEnd: 0 }}>
      {environment === "PRODUCTION" ? t("Production") : t("Sandbox")}
    </Tag>
  );
}

type GrantFormValues = { until: Dayjs; reason: string };

function GrantModal({ open, userId, onClose, onDone }: { open: boolean; userId: string; onClose: () => void; onDone: () => void }) {
  const t = useT();
  const { message } = App.useApp();
  const [form] = Form.useForm<GrantFormValues>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  const submit = async () => {
    let values: GrantFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const body: GrantSubscriptionBody = { until: values.until.toISOString(), reason: values.reason.trim() };
    setSaving(true);
    try {
      await api.post(`/api/v1/admin/users/${encodeURIComponent(userId)}/subscription/grant`, body);
      message.success(t("Access given until {date}.", { date: values.until.format("YYYY-MM-DD HH:mm") }));
      onDone();
      onClose();
    } catch (error) {
      message.error(storeErrorMessage(error, t));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={t("Give access")}
      open={open}
      onOk={() => void submit()}
      onCancel={() => {
        if (!saving) onClose();
      }}
      confirmLoading={saving}
      okText={t("Give access")}
      cancelText={t("Cancel")}
      destroyOnHidden
      width={520}
    >
      <Text type="secondary" style={{ display: "block", marginTop: 16 }}>
        {t("A manual access. It does not bill anyone and ends on the date you choose.")}
      </Text>
      <Form<GrantFormValues> form={form} layout="vertical" requiredMark disabled={saving} style={{ marginTop: 12 }}>
        <Form.Item
          name="until"
          label={t("Access until")}
          rules={[
            { required: true, message: t("Choose a date and time.") },
            {
              validator: (_, value?: Dayjs) => {
                if (!value) return Promise.resolve();
                if (!value.isAfter(dayjs())) return Promise.reject(new Error(t("The date must be in the future.")));
                if (value.isAfter(dayjs().add(GRANT_MAX_DAYS, "day"))) {
                  return Promise.reject(new Error(t("At most {days} days from now.", { days: GRANT_MAX_DAYS })));
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <DatePicker
            showTime={{ format: "HH:mm" }}
            format="YYYY-MM-DD HH:mm"
            disabledDate={(current) => current.isBefore(dayjs().startOf("day"))}
            style={{ width: "100%" }}
          />
        </Form.Item>
        <Form.Item
          name="reason"
          label={t("Reason")}
          extra={t("Kept on the subscription and in the audit log.")}
          rules={[
            { required: true, whitespace: true, message: t("Enter a reason.") },
            { min: REASON_MIN, message: t("At least {count} characters.", { count: REASON_MIN }) },
            { max: REASON_MAX, message: t("Maximum {count} characters.", { count: REASON_MAX }) },
          ]}
        >
          <Input.TextArea rows={3} maxLength={REASON_MAX} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function RevokeModal({ open, userId, onClose, onDone }: { open: boolean; userId: string; onClose: () => void; onDone: () => void }) {
  const t = useT();
  const { message } = App.useApp();
  const [form] = Form.useForm<{ reason: string }>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  const submit = async () => {
    let values: { reason: string };
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const body: RevokeSubscriptionBody = { reason: values.reason.trim() };
    setSaving(true);
    try {
      await api.post(`/api/v1/admin/users/${encodeURIComponent(userId)}/subscription/revoke`, body);
      message.success(t("The access was taken away."));
      onDone();
      onClose();
    } catch (error) {
      message.error(storeErrorMessage(error, t));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={t("Take away access")}
      open={open}
      onOk={() => void submit()}
      onCancel={() => {
        if (!saving) onClose();
      }}
      confirmLoading={saving}
      okText={t("Take away access")}
      okButtonProps={{ danger: true }}
      cancelText={t("Cancel")}
      destroyOnHidden
      width={520}
    >
      <Text type="secondary" style={{ display: "block", marginTop: 16 }}>
        {t("The access ends now. Only a subscription granted here can be taken away here.")}
      </Text>
      <Form<{ reason: string }> form={form} layout="vertical" requiredMark disabled={saving} style={{ marginTop: 12 }}>
        <Form.Item
          name="reason"
          label={t("Reason")}
          rules={[
            { required: true, whitespace: true, message: t("Enter a reason.") },
            { min: REASON_MIN, message: t("At least {count} characters.", { count: REASON_MIN }) },
            { max: REASON_MAX, message: t("Maximum {count} characters.", { count: REASON_MAX }) },
          ]}
        >
          <Input.TextArea rows={3} maxLength={REASON_MAX} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}

/**
 * A player's subscription: the current one, and the last 20. An admin can give access until a date, and take away a
 * subscription granted here. A store subscription is billed and cancelled by the store, so it is only shown.
 */
export function SubscriptionPanel({ userId, onChanged }: { userId: string; onChanged?: () => void }) {
  const t = useT();
  const { dateTime } = useFormat();
  const [data, setData] = useState<AdminUserSubscriptions | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [granting, setGranting] = useState(false);
  const [revoking, setRevoking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: response } = await api.get<AdminUserSubscriptions>(
        `/api/v1/admin/users/${encodeURIComponent(userId)}/subscription`,
      );
      setData(response);
    } catch (err) {
      setError(storeErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [userId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const current = data?.current ?? null;
  const revocable = current !== null && current.platform === "MANUAL";

  const historyColumns: TableColumnsType<AdminSubscription> = [
    { title: t("Created"), dataIndex: "createdAt", key: "createdAt", render: (value: string) => <Text style={{ fontSize: 12 }}>{dateTime(value)}</Text> },
    { title: t("Source"), key: "platform", render: (_, row) => <SubscriptionPlatformTag platform={row.platform} /> },
    { title: t("Status"), key: "status", render: (_, row) => <SubscriptionStatusTag status={row.status} /> },
    { title: t("Ends"), dataIndex: "currentPeriodEnd", key: "currentPeriodEnd", render: (value: string) => <Text style={{ fontSize: 12 }}>{dateTime(value)}</Text> },
    { title: t("Environment"), key: "environment", render: (_, row) => <EnvironmentTag environment={row.environment} /> },
    { title: t("Note"), dataIndex: "note", key: "note", render: (value: string | null) => value ?? "—" },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      {error && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load the subscription.")}
          description={error}
          action={
            <Button size="small" onClick={() => void load()}>
              {t("Try again")}
            </Button>
          }
        />
      )}

      <Card size="small" loading={loading && !data}>
        {current ? (
          <Space direction="vertical" size={8} style={{ width: "100%" }}>
            <Space wrap size={6}>
              <SubscriptionStatusTag status={current.status} />
              <SubscriptionPlatformTag platform={current.platform} />
              <EnvironmentTag environment={current.environment} />
              <Tag bordered={false} style={{ marginInlineEnd: 0 }}>
                {current.autoRenew ? t("Renews") : t("Does not renew")}
              </Tag>
            </Space>
            <Text>
              {t("Ends")}: <Text strong>{dateTime(current.currentPeriodEnd)}</Text>
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t("Product")}: <Text code>{current.productId}</Text>
            </Text>
            {current.grantedById && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t("Granted by")}: <ShortId id={current.grantedById} />
              </Text>
            )}
            {current.note && <Text type="secondary">{current.note}</Text>}
            {current.platform !== "MANUAL" && (
              <Alert
                type="info"
                showIcon
                message={t("Billed by the store")}
                description={t(
                  "The App Store or Google Play bills and cancels this subscription. The store's notifications keep it up to date here.",
                )}
              />
            )}
          </Space>
        ) : (
          !loading && <Text type="secondary">{t("No subscription.")}</Text>
        )}
      </Card>

      <Space wrap>
        <Button type="primary" icon={<GiftOutlined />} disabled={!data} onClick={() => setGranting(true)}>
          {t("Give access")}
        </Button>
        <Tooltip title={!revocable && current ? t("Cancel it in the store.") : !current ? t("No subscription to take away.") : undefined}>
          <Button danger icon={<StopOutlined />} disabled={!revocable} onClick={() => setRevoking(true)}>
            {t("Take away access")}
          </Button>
        </Tooltip>
        <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
          {t("Refresh")}
        </Button>
      </Space>

      <Title level={5} style={{ margin: 0 }}>
        {t("Subscription history")}
      </Title>
      <Table<AdminSubscription>
        rowKey="id"
        size="small"
        columns={historyColumns}
        dataSource={data?.history ?? []}
        loading={loading}
        pagination={false}
        scroll={{ x: 760 }}
        locale={{ emptyText: t("No subscriptions yet.") }}
      />

      <GrantModal
        open={granting}
        userId={userId}
        onClose={() => setGranting(false)}
        onDone={() => {
          void load();
          onChanged?.();
        }}
      />
      <RevokeModal
        open={revoking}
        userId={userId}
        onClose={() => setRevoking(false)}
        onDone={() => {
          void load();
          onChanged?.();
        }}
      />
    </Space>
  );
}
