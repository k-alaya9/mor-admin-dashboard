"use client";

import { useEffect, useState } from "react";
import { App, Form, Input, InputNumber, Modal, Space, Typography } from "antd";
import { api } from "@/lib/api";
import { newRequestId } from "@/lib/request-id";
import { storeErrorMessage } from "@/lib/store-errors";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useT } from "@i18n";
import type { AdjustWalletBody, AdjustWalletResponse } from "@/types/wallet";

const { Text } = Typography;

const AMOUNT_MAX = 1_000_000;
const REASON_MAX = 200;

type AdjustFormValues = { amount: number; reason: string };

type AdjustWalletModalProps = {
  open: boolean;
  mode: "grant" | "deduct";
  userId: string;
  /** The balance now, for a deduction (it cannot go below zero). */
  balance: number;
  onClose: () => void;
  /** Called after the change, applied or already applied. */
  onDone: () => void;
};

/**
 * Gives or takes tokens. The request id is made once when the dialog opens, so a retry or a double click changes the
 * wallet once (the backend answers the first). The reason is kept on the ledger and in the audit log.
 */
export function AdjustWalletModal({ open, mode, userId, balance, onClose, onDone }: AdjustWalletModalProps) {
  const t = useT();
  const { message } = App.useApp();
  const currencyName = useCurrencyName();
  const [form] = Form.useForm<AdjustFormValues>();
  const [saving, setSaving] = useState(false);
  const [requestId, setRequestId] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    setRequestId(newRequestId());
  }, [open, form]);

  const grant = mode === "grant";

  const submit = async () => {
    let values: AdjustFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    if (!grant && values.amount > balance) {
      form.setFields([{ name: "amount", errors: [t("The balance is {balance}. A deduction stops at zero.", { balance })] }]);
      return;
    }

    const body: AdjustWalletBody = {
      amount: values.amount,
      reason: values.reason.trim(),
      requestId,
    };
    setSaving(true);
    try {
      const { data } = await api.post<AdjustWalletResponse>(
        `/api/v1/admin/users/${encodeURIComponent(userId)}/wallet/${mode}`,
        body,
      );
      if (data.applied) {
        message.success(
          grant
            ? t("{amount} {currency} given. The balance is now {balance}.", { amount: values.amount, currency: currencyName, balance: data.balance })
            : t("{amount} {currency} taken. The balance is now {balance}.", { amount: values.amount, currency: currencyName, balance: data.balance }),
        );
      } else {
        message.info(t("This change was already applied. Nothing changed."));
      }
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
      title={grant ? t("Give tokens") : t("Take tokens")}
      open={open}
      onOk={() => void submit()}
      onCancel={() => {
        if (!saving) onClose();
      }}
      confirmLoading={saving}
      okText={grant ? t("Give tokens") : t("Take tokens")}
      okButtonProps={{ danger: !grant }}
      cancelText={t("Cancel")}
      destroyOnHidden
      width={520}
    >
      <Space direction="vertical" size={4} style={{ width: "100%", marginTop: 16 }}>
        <Text type="secondary">
          {t("Balance now: {balance} {currency}", { balance, currency: currencyName })}
        </Text>
      </Space>
      <Form<AdjustFormValues> form={form} layout="vertical" requiredMark disabled={saving} style={{ marginTop: 12 }}>
        <Form.Item
          name="amount"
          label={`${t("Amount")} (${currencyName})`}
          rules={[
            { required: true, message: t("Enter an amount.") },
            { type: "number", min: 1, max: AMOUNT_MAX, message: t("Between 1 and {max}.", { max: AMOUNT_MAX }) },
          ]}
        >
          <InputNumber min={1} max={AMOUNT_MAX} precision={0} style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item
          name="reason"
          label={t("Reason")}
          extra={t("Kept on the ledger and in the audit log. The player does not see it.")}
          rules={[
            { required: true, whitespace: true, message: t("Enter a reason.") },
            { min: 3, message: t("At least {count} characters.", { count: 3 }) },
            { max: REASON_MAX, message: t("Maximum {count} characters.", { count: REASON_MAX }) },
          ]}
        >
          <Input.TextArea rows={3} maxLength={REASON_MAX} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}
