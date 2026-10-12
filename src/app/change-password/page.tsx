
"use client";

import { useState } from "react";
import {
  App,
  Button,
  Card,
  Form,
  Input,
  Space,
  Typography,
} from "antd";
import {
  LockOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import {api} from "@/lib/api";
import { useT } from "@i18n";

const { Title, Text } = Typography;

type ChangePasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export default function ChangePasswordPage() {
  const { message } = App.useApp();
  const t = useT();
  const [form] = Form.useForm<ChangePasswordValues>();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: ChangePasswordValues) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error(t("New passwords do not match."));
      return;
    }

    setLoading(true);

    try {
      await api.post("/api/v1/auth/admin/change-password", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });

      message.success(
        t("Password changed successfully. Other devices have been signed out.")
      );

      form.resetFields();
    } catch (error: any) {
      const description =
        error?.response?.data?.message ??
        t("Unable to change password. Check your current password and try again.");

      message.error(
        Array.isArray(description)
          ? description.join(", ")
          : description
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: 24 }}>
      <Space direction="vertical" size={4} style={{ marginBottom: 24 }}>
        <Title level={2}>
          <LockOutlined /> {t("Change Password")}
        </Title>
        <Text type="secondary">
          {t("Update your administrator account password.")}
        </Text>
      </Space>

      <Card>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark="optional"
        >
          <Form.Item
            label={t("Current password")}
            name="currentPassword"
            rules={[
              {
                required: true,
                message: t("Enter your current password."),
              },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder={t("Current password")}
              autoComplete="current-password"
              size="large"
            />
          </Form.Item>

          <Form.Item
            label={t("New password")}
            name="newPassword"
            rules={[
              {
                required: true,
                message: t("Enter a new password."),
              },
              {
                min: 12,
                message: t("Password must be at least 12 characters."),
              },
              {
                max: 128,
                message: t("Password must not exceed 128 characters."),
              },
            ]}
            extra={t("Use at least 12 characters.")}
          >
            <Input.Password
              prefix={<SafetyCertificateOutlined />}
              placeholder={t("New password")}
              autoComplete="new-password"
              size="large"
            />
          </Form.Item>

          <Form.Item
            label={t("Confirm new password")}
            name="confirmPassword"
            dependencies={["newPassword"]}
            rules={[
              {
                required: true,
                message: t("Confirm your new password."),
              },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (
                    !value ||
                    getFieldValue("newPassword") === value
                  ) {
                    return Promise.resolve();
                  }

                  return Promise.reject(
                    new Error(t("Passwords do not match."))
                  );
                },
              }),
            ]}
          >
            <Input.Password
              placeholder={t("Confirm new password")}
              autoComplete="new-password"
              size="large"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            size="large"
          >
            {t("Change Password")}
          </Button>
        </Form>
      </Card>
    </div>
  );
}
