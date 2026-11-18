"use client";

import { useEffect, useState } from "react";
import { Alert, App, Col, Form, Input, InputNumber, Modal, Row, Space, Switch, Typography } from "antd";
import { api } from "@/lib/api";
import { storeErrorMessage } from "@/lib/store-errors";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useT } from "@i18n";
import type { AdminTokenPack, TokenPackBody } from "@/types/store";

const { Text } = Typography;

const ENDPOINT = "/api/v1/admin/store/packs";
const TOKENS_MAX = 1_000_000;

type PackFormValues = {
  tokens: number;
  bonusTokens: number;
  appleProductId?: string;
  googleProductId?: string;
  enabled: boolean;
  sortOrder: number;
};

const CREATE_DEFAULTS: PackFormValues = {
  tokens: 100,
  bonusTokens: 0,
  appleProductId: "",
  googleProductId: "",
  enabled: false,
  sortOrder: 0,
};

type PackFormModalProps = {
  open: boolean;
  /** Null for a new pack. */
  editing: AdminTokenPack | null;
  onClose: () => void;
  onSaved: () => void;
};

export function PackFormModal({ open, editing, onClose, onSaved }: PackFormModalProps) {
  const t = useT();
  const { message } = App.useApp();
  const currencyName = useCurrencyName();
  const [form] = Form.useForm<PackFormValues>();
  const [saving, setSaving] = useState(false);
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const values: PackFormValues = editing
      ? {
          tokens: editing.tokens,
          bonusTokens: editing.bonusTokens,
          appleProductId: editing.appleProductId ?? "",
          googleProductId: editing.googleProductId ?? "",
          enabled: editing.enabled,
          sortOrder: editing.sortOrder,
        }
      : CREATE_DEFAULTS;
    form.resetFields();
    form.setFieldsValue(values);
    setTotal(values.tokens + values.bonusTokens);
  }, [open, editing, form]);

  const handleSave = async () => {
    let values: PackFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return; // antd shows the field messages.
    }

    const body: TokenPackBody = {
      tokens: values.tokens,
      bonusTokens: values.bonusTokens ?? 0,
      appleProductId: values.appleProductId?.trim() ? values.appleProductId.trim() : null,
      googleProductId: values.googleProductId?.trim() ? values.googleProductId.trim() : null,
      enabled: values.enabled,
      sortOrder: values.sortOrder,
    };

    setSaving(true);
    try {
      if (editing) {
        await api.patch(`${ENDPOINT}/${encodeURIComponent(editing.id)}`, body);
      } else {
        await api.post(ENDPOINT, body);
      }
      message.success(editing ? t("Pack updated.") : t("Pack created."));
      onSaved();
      onClose();
    } catch (error) {
      message.error(storeErrorMessage(error, t));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? t("Edit token pack") : t("Add token pack")}
      open={open}
      onCancel={() => {
        if (!saving) onClose();
      }}
      onOk={() => void handleSave()}
      confirmLoading={saving}
      okText={editing ? t("Save changes") : t("Create pack")}
      cancelText={t("Cancel")}
      destroyOnHidden
      width={620}
    >
      <Space direction="vertical" size={16} style={{ width: "100%", marginTop: 24 }}>
        {editing && (
          <Alert
            type="warning"
            showIcon
            message={t("Changes apply to purchases reported from now on.")}
            description={t(
              "A new token count changes what the next purchases give. A new product ID changes which store product gives this pack. Purchases already given keep what they gave.",
            )}
          />
        )}

        <Form<PackFormValues>
          form={form}
          layout="vertical"
          requiredMark
          disabled={saving}
          onValuesChange={(_, all: PackFormValues) => setTotal((all.tokens ?? 0) + (all.bonusTokens ?? 0))}
        >
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="tokens"
                label={`${t("Tokens")} (${currencyName})`}
                rules={[
                  { required: true, message: t("Enter the number of tokens.") },
                  { type: "number", min: 1, max: TOKENS_MAX, message: t("Between 1 and {max}.", { max: TOKENS_MAX }) },
                ]}
              >
                <InputNumber min={1} max={TOKENS_MAX} precision={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="bonusTokens"
                label={t("Bonus tokens")}
                rules={[{ type: "number", min: 0, max: TOKENS_MAX, message: t("Between 0 and {max}.", { max: TOKENS_MAX }) }]}
              >
                <InputNumber min={0} max={TOKENS_MAX} precision={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>

          <Text type="secondary">
            {t("A player receives {total} {currency} for one pack.", { total: total ?? 0, currency: currencyName })}
          </Text>

          <Row gutter={12} style={{ marginTop: 16 }}>
            <Col xs={24}>
              <Form.Item
                name="appleProductId"
                label={t("App Store product ID")}
                extra={t("A consumable product in App Store Connect. Leave empty if the pack is not sold on iOS.")}
                rules={[{ max: 200, message: t("Maximum {count} characters.", { count: 200 }) }]}
              >
                <Input placeholder="com.example.tokens.100" maxLength={200} />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item
                name="googleProductId"
                label={t("Google Play product ID")}
                extra={t("A one-time product in the Play Console. Leave empty if the pack is not sold on Android.")}
                rules={[{ max: 200, message: t("Maximum {count} characters.", { count: 200 }) }]}
              >
                <Input placeholder="tokens_100" maxLength={200} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="sortOrder" label={t("Sort order")} extra={t("Lower comes first.")}>
                <InputNumber precision={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="enabled"
                label={t("Shown to players")}
                valuePropName="checked"
                extra={t("A pack that is off is hidden, and still gives what was bought.")}
              >
                <Switch checkedChildren={t("On")} unCheckedChildren={t("Off")} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Space>
    </Modal>
  );
}
