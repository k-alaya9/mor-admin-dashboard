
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
const [authorized, setAuthorized] = useState(false);
const [checkingAccess, setCheckingAccess] = useState(true);

useEffect(() => {
  try {
    const storedUser = localStorage.getItem("trix_user");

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
          "Failed to load administrators",
      );
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("trix_user");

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

      message.success("Administrator created successfully");
      setCreateOpen(false);
      form.resetFields();
      await loadAdmins();
    } catch (error: any) {
      message.error(
        error.response?.data?.message ??
          "Failed to create administrator",
      );
    } finally {
      setCreating(false);
    }
  };

  const changeRole = (admin: AdminUser) => {
    if (admin.id === currentUserId) {
      message.warning("You cannot change your own role");
      return;
    }

    const newRole: AdminRole =
      admin.role === "ADMIN" ? "SUPER_ADMIN" : "ADMIN";

    modal.confirm({
      title: "Change administrator role?",
      content: (
        <>
          Change{" "}
          <strong>
            {admin.displayName || admin.email || admin.id}
          </strong>{" "}
          from <strong>{admin.role}</strong> to{" "}
          <strong>{newRole}</strong>?
        </>
      ),
      okText: "Confirm",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await api.patch(
            `/api/v1/admin/users/${admin.id}/role`,
            { role: newRole },
          );

          message.success(`Role changed to ${newRole}`);
          await loadAdmins();
        } catch (error: any) {
          message.error(
            error.response?.data?.message ??
              "Failed to change administrator role",
          );
          throw error;
        }
      },
    });
  };

  const columns: ColumnsType<AdminUser> = [
    {
      title: "Administrator",
      key: "administrator",
      render: (_, admin) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>
            {admin.displayName || admin.username || "Unnamed"}
          </Typography.Text>
          <Typography.Text type="secondary">
            {admin.email || "No email"}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (role: AdminRole) => (
        <Tag color={role === "SUPER_ADMIN" ? "purple" : "blue"}>
          {role}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: AdminUser["status"]) => (
        <Tag color={status === "ACTIVE" ? "green" : "red"}>
          {status}
        </Tag>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date: string) =>
        date ? new Date(date).toLocaleDateString() : "—",
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, admin) => (
        <Button
          disabled={admin.id === currentUserId}
          onClick={() => changeRole(admin)}
        >
          {admin.role === "ADMIN"
            ? "Promote to Super Admin"
            : "Demote to Admin"}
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
            Administrator Management
          </Typography.Title>
          <Typography.Text type="secondary">
            Create administrators and manage staff roles.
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
          Create Administrator
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        message="Restricted access"
        description="These operations require SUPER_ADMIN privileges. The backend remains responsible for enforcing permissions and preventing invalid role changes."
      />

      <Card>
        <Spin spinning={loading}>
          <Table<AdminUser>
            rowKey="id"
            columns={columns}
            dataSource={admins}
            pagination={{ pageSize: 10, showSizeChanger: true }}
            locale={{
              emptyText: "No administrators found",
            }}
            scroll={{ x: 850 }}
          />
        </Spin>
      </Card>

      <Modal
        title="Create Administrator"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => form.submit()}
        okText="Create"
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
            label="Email"
            rules={[
              { required: true, message: "Email is required" },
              { type: "email", message: "Enter a valid email" },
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
            label="Password"
            rules={[
              { required: true, message: "Password is required" },
              {
                min: 12,
                message: "Password must be at least 12 characters",
              },
              {
                max: 128,
                message: "Password cannot exceed 128 characters",
              },
            ]}
          >
            <Input.Password
              autoComplete="new-password"
              placeholder="At least 12 characters"
            />
          </Form.Item>

          <Form.Item
            name="displayName"
            label="Display Name (optional)"
            rules={[
              {
                min: 2,
                message: "Display name must be at least 2 characters",
              },
              {
                max: 20,
                message: "Display name cannot exceed 20 characters",
              },
              {
                pattern: /^[\p{L}\p{M}\d _]+$/u,
                message:
                  "Use Arabic or English letters, digits, spaces or underscores",
              },
            ]}
          >
            <Input
              maxLength={20}
              placeholder="Display name"
            />
          </Form.Item>

          <Form.Item
            name="role"
            label="Role"
            rules={[{ required: true }]}
          >
            <Select
              options={[
                { label: "Admin", value: "ADMIN" },
                { label: "Super Admin", value: "SUPER_ADMIN" },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}
