
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { api } from "@lib/api";
import { useRouter } from "next/navigation";
import { useFormat, useT } from "@i18n";
import { useLocale } from "@contexts/locale";
import { USER_KEY } from "@/lib/storage-keys";

type AdminRole = "ADMIN" | "SUPER_ADMIN";

type AdminUser = {
  id: string;
  email?: string | null;
  username?: string | null;
  displayName?: string | null;
  role: AdminRole;
  status: "ACTIVE" | "BANNED";
  createdAt: string;
};

type AdminListResponse = {
  items: AdminUser[];
  nextCursor?: string | null;
};

type CreateAdminValues = {
  email: string;
  password: string;
  displayName?: string;
  role: AdminRole;
};

async function fetchAllAdmins(role: AdminRole) {
  const users: AdminUser[] = [];
  let cursor: string | undefined;

  do {
    const response = await api.get<AdminListResponse>(
      "/api/v1/admin/users",
      {
        params: {
          role,
          limit: 100,
          ...(cursor ? { cursor } : {}),
        },
      },
    );

    const result = response.data;
    users.push(...(result.items ?? []));
    cursor = result.nextCursor ?? undefined;
  } while (cursor);

  return users;
}

export default function AdminsPage() {
    const router = useRouter();
  const t = useT();
  const { locale } = useLocale();
  const { date: formatDay } = useFormat();
  const roleLabel = (role: AdminRole) =>
    locale === "ar" ? t(`role.${role}`) : role;
const [authorized, setAuthorized] = useState(false);
const [checkingAccess, setCheckingAccess] = useState(true);

useEffect(() => {
  try {
    const storedUser = localStorage.getItem(USER_KEY);

    if (!storedUser) {
      router.replace("/login");
      return;
    }

    const user = JSON.parse(storedUser);
    const role = user.role ?? user.user?.role;

    if (role !== "SUPER_ADMIN") {
      router.replace("/dashboard");
      return;
    }

    setAuthorized(true);
  } catch {
    router.replace("/login");
  } finally {
    setCheckingAccess(false);
  }
}, [router]);

  const { message, modal } = App.useApp();
  const [form] = Form.useForm<CreateAdminValues>();

  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const loadAdmins = useCallback(async () => {
    setLoading(true);

    try {
      const [regularAdmins, superAdmins] = await Promise.all([
        fetchAllAdmins("ADMIN"),
        fetchAllAdmins("SUPER_ADMIN"),
      ]);

      const uniqueAdmins = new Map<string, AdminUser>();

      [...regularAdmins, ...superAdmins].forEach((admin) => {
        uniqueAdmins.set(admin.id, admin);
      });

      setAdmins(
        [...uniqueAdmins.values()].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime(),
        ),
      );
    } catch (error: any) {
      message.error(
        error.response?.data?.message ??
          t("Failed to load administrators"),
      );
    } finally {
      setLoading(false);
    }
  }, [message, t]);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(USER_KEY);

      if (storedUser) {
        const user = JSON.parse(storedUser);
        setCurrentUserId(user.id ?? user.user?.id ?? null);
      }
    } catch {
      setCurrentUserId(null);
    }

    void loadAdmins();
  }, [loadAdmins]);

  const createAdmin = async (values: CreateAdminValues) => {
    setCreating(true);

    try {
      await api.post("/api/v1/admin/admins", {
        email: values.email.trim(),
        password: values.password,
        ...(values.displayName?.trim()
          ? { displayName: values.displayName.trim() }
          : {}),
        role: values.role,
      });

      message.success(t("Administrator created successfully"));
      setCreateOpen(false);
      form.resetFields();
      await loadAdmins();
    } catch (error: any) {
      message.error(
        error.response?.data?.message ??
          t("Failed to create administrator"),
      );
    } finally {
      setCreating(false);
    }
  };

  const changeRole = (admin: AdminUser) => {
    if (admin.id === currentUserId) {
      message.warning(t("You cannot change your own role"));
      return;
    }

    const newRole: AdminRole =
      admin.role === "ADMIN" ? "SUPER_ADMIN" : "ADMIN";

    modal.confirm({
      title: t("Change administrator role?"),
      content: (
        <>
          {t("Change {name} from {from} to {to}?")
            .split(/(\{\w+\})/)
            .map((part, index) => {
              const values: Record<string, string> = {
                "{name}": admin.displayName || admin.email || admin.id,
                "{from}": roleLabel(admin.role),
                "{to}": roleLabel(newRole),
              };
              const value = values[part];

              return value !== undefined ? (
                <strong key={index}>{value}</strong>
              ) : (
                part
              );
            })}
        </>
      ),
      okText: t("Confirm"),
      cancelText: t("Cancel"),
      onOk: async () => {
        try {
          await api.patch(
            `/api/v1/admin/users/${admin.id}/role`,
            { role: newRole },
          );

          message.success(t("Role changed to {role}", { role: roleLabel(newRole) }));
          await loadAdmins();
        } catch (error: any) {
          message.error(
            error.response?.data?.message ??
              t("Failed to change administrator role"),
          );
          throw error;
        }
      },
    });
  };

  const columns: ColumnsType<AdminUser> = [
    {
      title: t("Administrator"),
      key: "administrator",
      render: (_, admin) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>
            {admin.displayName || admin.username || t("Unnamed")}
          </Typography.Text>
          <Typography.Text type="secondary">
            {admin.email || t("No email")}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: t("Role"),
      dataIndex: "role",
      key: "role",
      render: (role: AdminRole) => (
        <Tag color={role === "SUPER_ADMIN" ? "purple" : "blue"}>
          {roleLabel(role)}
        </Tag>
      ),
    },
    {
      title: t("Status"),
      dataIndex: "status",
      key: "status",
      render: (status: AdminUser["status"]) => (
        <Tag color={status === "ACTIVE" ? "green" : "red"}>
          {t(status)}
        </Tag>
      ),
    },
    {
      title: t("Created"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) => formatDay(date),
    },
    {
      title: t("Actions"),
      key: "actions",
      render: (_, admin) => (
        <Button
          disabled={admin.id === currentUserId}
          onClick={() => changeRole(admin)}
        >
          {admin.role === "ADMIN"
            ? t("Promote to Super Admin")
            : t("Demote to Admin")}
        </Button>
      ),
    },
  ];
if (checkingAccess) {
  return <Spin fullscreen />;
}

if (!authorized) {
  return null;
}
  return (
    
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <Typography.Title level={2} style={{ margin: 0 }}>
            {t("Administrator Management")}
          </Typography.Title>
          <Typography.Text type="secondary">
            {t("Create administrators and manage staff roles.")}
          </Typography.Text>
        </div>

        <Button
          type="primary"
          onClick={() => {
            form.resetFields();
            form.setFieldValue("role", "ADMIN");
            setCreateOpen(true);
          }}
        >
          {t("Create Administrator")}
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        message={t("Restricted access")}
        description={t("These operations require SUPER_ADMIN privileges. The backend remains responsible for enforcing permissions and preventing invalid role changes.")}
      />

      <Card>
        <Spin spinning={loading}>
          <Table<AdminUser>
            rowKey="id"
            columns={columns}
            dataSource={admins}
            pagination={{ pageSize: 10, showSizeChanger: true }}
            locale={{
              emptyText: t("No administrators found"),
            }}
            scroll={{ x: 850 }}
          />
        </Spin>
      </Card>

      <Modal
        title={t("Create Administrator")}
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => form.submit()}
        okText={t("Create")}
        confirmLoading={creating}
        destroyOnHidden
      >
        <Form<CreateAdminValues>
          form={form}
          layout="vertical"
          initialValues={{ role: "ADMIN" }}
          onFinish={createAdmin}
        >
          <Form.Item
            name="email"
            label={t("Email")}
            rules={[
              { required: true, message: t("Email is required") },
              { type: "email", message: t("Enter a valid email") },
            ]}
          >
            <Input
              type="email"
              autoComplete="email"
              placeholder="admin@example.com"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label={t("Password")}
            rules={[
              { required: true, message: t("Password is required") },
              {
                min: 12,
                message: t("Password must be at least 12 characters"),
              },
              {
                max: 128,
                message: t("Password cannot exceed 128 characters"),
              },
            ]}
          >
            <Input.Password
              autoComplete="new-password"
              placeholder={t("At least 12 characters")}
            />
          </Form.Item>

          <Form.Item
            name="displayName"
            label={t("Display Name (optional)")}
            rules={[
              {
                min: 2,
                message: t("Display name must be at least 2 characters"),
              },
              {
                max: 20,
                message: t("Display name cannot exceed 20 characters"),
              },
              {
                pattern: /^[\p{L}\p{M}\d _]+$/u,
                message:
                  t("Use Arabic or English letters, digits, spaces or underscores"),
              },
            ]}
          >
            <Input
              maxLength={20}
              placeholder={t("Display name")}
            />
          </Form.Item>

          <Form.Item
            name="role"
            label={t("Role")}
            rules={[{ required: true }]}
          >
            <Select
              options={[
                { label: locale === "ar" ? t("role.ADMIN") : "Admin", value: "ADMIN" },
                { label: locale === "ar" ? t("role.SUPER_ADMIN") : "Super Admin", value: "SUPER_ADMIN" },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}
