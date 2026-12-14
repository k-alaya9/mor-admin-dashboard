"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  App,
  Avatar,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography,
  Upload,
} from "antd";
import type { TableColumnsType } from "antd";
import {
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  RobotOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { useT } from "@i18n";
import { useLocale } from "@contexts/locale";
import type { BotPersona, BotPersonaGender, BotPersonasResponse } from "@/types/admin";
import { PageHeader, personaName } from "@components/admin-ui";
import { AvatarCropper, type AvatarCropHandle } from "@components/avatar-cropper";
import { USER_KEY } from "@/lib/storage-keys";

const { Text } = Typography;

const ENDPOINT = "/api/v1/admin/bot-personas";
/** The backend's limits (`BotPersonaDto` validation and the avatar upload). */
const NAME_MAX = 40;
const WEIGHT_MAX = 1000;
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** The backend lets both admin roles manage personas. Other roles only read the list. */
const MANAGER_ROLES = ["ADMIN", "SUPER_ADMIN"];

type PersonaFormValues = {
  nameAr: string;
  nameEn: string;
  gender: BotPersonaGender;
  weight: number;
  enabled: boolean;
};

/** The signed-in admin's role, from the same localStorage entry the rest of the dashboard reads. */
function readRole(): string | null {
  try {
    const stored = localStorage.getItem(USER_KEY);
    if (!stored) return null;
    const user = JSON.parse(stored);
    return user.role ?? user.user?.role ?? null;
  } catch {
    return null;
  }
}

type ApiError = {
  response?: {
    status?: number;
    data?: { code?: string; details?: { usageCount?: unknown } };
  };
};

export default function BotPersonasPage() {
  const t = useT();
  const { locale } = useLocale();
  const { message, modal } = App.useApp();
  const [form] = Form.useForm<PersonaFormValues>();
  const cropperRef = useRef<AvatarCropHandle>(null);

  const [role, setRole] = useState<string | null>(null);
  const [items, setItems] = useState<BotPersona[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [togglingIds, setTogglingIds] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BotPersona | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingAvatar, setPendingAvatar] = useState<File | null>(null);

  const canManage = role !== null && MANAGER_ROLES.includes(role);
  const isReadOnly = role !== null && !canManage;

  useEffect(() => {
    setRole(readRole());
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data } = await api.get<BotPersonasResponse>(ENDPOINT);
      const rows = data.items ?? [];
      setItems(rows);
      // Drop selected rows that no longer exist (deleted in another tab, say).
      setSelected((previous) => previous.filter((id) => rows.some((row) => row.id === id)));
    } catch (error) {
      setLoadError(getErrorMessage(error, t("Something went wrong.")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const replaceRows = (rows: BotPersona[]) => {
    const byId = new Map(rows.map((row) => [row.id, row]));
    setItems((previous) => previous.map((row) => byId.get(row.id) ?? row));
  };

  const setEnabledOne = async (persona: BotPersona, enabled: boolean) => {
    // Optimistic: the switch moves at once and goes back if the server refuses.
    setItems((previous) => previous.map((row) => (row.id === persona.id ? { ...row, enabled } : row)));
    setTogglingIds((ids) => [...ids, persona.id]);
    try {
      const { data } = await api.patch<BotPersona>(`${ENDPOINT}/${encodeURIComponent(persona.id)}`, { enabled });
      replaceRows([data]);
      message.success(
        enabled
          ? t("{name} is enabled.", { name: personaName(persona, locale) })
          : t("{name} is disabled.", { name: personaName(persona, locale) }),
      );
    } catch (error) {
      setItems((previous) =>
        previous.map((row) => (row.id === persona.id ? { ...row, enabled: persona.enabled } : row)),
      );
      message.error(getErrorMessage(error, t("Something went wrong.")));
    } finally {
      setTogglingIds((ids) => ids.filter((id) => id !== persona.id));
    }
  };

  const setEnabledSelected = async (enabled: boolean) => {
    if (selected.length === 0) return;
    setBulkBusy(true);
    try {
      const { data } = await api.patch<BotPersonasResponse>(`${ENDPOINT}/bulk/enabled`, {
        ids: selected,
        enabled,
      });
      replaceRows(data.items ?? []);
      setSelected([]);
      message.success(
        enabled
          ? t("{count} characters enabled.", { count: data.items?.length ?? 0 })
          : t("{count} characters disabled.", { count: data.items?.length ?? 0 }),
      );
    } catch (error) {
      message.error(getErrorMessage(error, t("Something went wrong.")));
      // A refused bulk change may have left part of the list out of date; reload it.
      void load();
    } finally {
      setBulkBusy(false);
    }
  };

  const deletePersona = async (persona: BotPersona) => {
    setDeletingId(persona.id);
    try {
      await api.delete(`${ENDPOINT}/${encodeURIComponent(persona.id)}`);
      message.success(t("Character deleted."));
      setSelected((previous) => previous.filter((id) => id !== persona.id));
      await load();
    } catch (error) {
      const usageCount = (error as ApiError).response?.data?.details?.usageCount;
      if (typeof usageCount === "number" && usageCount > 0) {
        modal.warning({
          title: t("This character is already in match history"),
          content: t("{count} match seats used {name}, so it cannot be deleted. Disable it instead.", {
            count: usageCount,
            name: personaName(persona, locale),
          }),
          okText: t("Got it"),
        });
      } else {
        message.error(getErrorMessage(error, t("Something went wrong.")));
      }
    } finally {
      setDeletingId(null);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setPendingAvatar(null);
    form.resetFields();
    form.setFieldsValue({ enabled: true, weight: 1 });
    setModalOpen(true);
  };

  const openEdit = (persona: BotPersona) => {
    setEditing(persona);
    setPendingAvatar(null);
    form.setFieldsValue({
      nameAr: persona.nameAr,
      nameEn: persona.nameEn,
      gender: persona.gender,
      weight: persona.weight,
      enabled: persona.enabled,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setPendingAvatar(null);
  };

  /** Uploads the cropped picture. Throws with the server's error so the caller can say why. */
  const uploadAvatar = async (persona: BotPersona) => {
    const crop = cropperRef.current;
    if (!crop) throw new Error(t("Choose a picture to crop first."));
    const blob = await crop.toBlob();
    const body = new FormData();
    body.append("avatar", blob, "avatar.png");
    // A null Content-Type lets the browser add the multipart boundary; the instance default is JSON.
    await api.post<BotPersona>(`${ENDPOINT}/${encodeURIComponent(persona.id)}/avatar`, body, {
      headers: { "Content-Type": undefined },
    });
  };

  const avatarErrorMessage = (error: unknown) => {
    const { response } = error as ApiError;
    const code = response?.data?.code;
    if (response?.status === 413 || code === "PAYLOAD_TOO_LARGE") return t("Avatar images may not exceed 2 MB.");
    if (response?.status === 415 || code === "UNSUPPORTED_MEDIA_TYPE") {
      return t("Only JPEG, PNG and WebP images are accepted.");
    }
    if (response?.status === 429) return t("Too many uploads. Wait a minute and try again.");
    if (code === "AVATAR_INVALID") return t("The file is not a valid image.");
    return getErrorMessage(error, t("Something went wrong."));
  };

  const handleSave = async () => {
    let values: PersonaFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return; // antd shows the field messages.
    }

    const body = {
      nameAr: values.nameAr.trim(),
      nameEn: values.nameEn.trim(),
      gender: values.gender,
      weight: values.weight,
      enabled: values.enabled,
    };

    setSaving(true);
    let persona: BotPersona;
    try {
      const { data } = editing
        ? await api.patch<BotPersona>(`${ENDPOINT}/${encodeURIComponent(editing.id)}`, body)
        : await api.post<BotPersona>(ENDPOINT, body);
      persona = data;
    } catch (error) {
      if ((error as ApiError).response?.status === 409) {
        form.setFields([{ name: "nameEn", errors: [t("A character with this English name already exists.")] }]);
      } else {
        message.error(getErrorMessage(error, t("Something went wrong.")));
      }
      setSaving(false);
      return;
    }

    if (pendingAvatar) {
      try {
        await uploadAvatar(persona);
      } catch (error) {
        // The character is saved. Stay open on it, so the picture can be retried by saving again.
        setEditing(persona);
        message.error(
          t("The character was saved, but the picture was not uploaded: {reason}", {
            reason: avatarErrorMessage(error),
          }),
        );
        await load();
        setSaving(false);
        return;
      }
    }

    message.success(editing ? t("Character updated.") : t("Character created."));
    setModalOpen(false);
    setPendingAvatar(null);
    setSaving(false);
    await load();
  };

  const selectedCount = selected.length;
  const enabledCount = items.filter((item) => item.enabled).length;

  const columns: TableColumnsType<BotPersona> = [
    {
      title: t("Picture"),
      key: "avatar",
      width: 84,
      render: (_, persona) => (
        <Avatar size={44} src={persona.avatarUrl ?? undefined} icon={<RobotOutlined />} alt="" />
      ),
    },
    {
      title: t("Arabic Name"),
      dataIndex: "nameAr",
      key: "nameAr",
      render: (value: string) => (
        <Text strong dir="rtl" lang="ar" style={{ display: "inline-block" }}>
          {value}
        </Text>
      ),
    },
    {
      title: t("English Name"),
      dataIndex: "nameEn",
      key: "nameEn",
      sorter: (a, b) => a.nameEn.localeCompare(b.nameEn),
      render: (value: string) => <Text>{value}</Text>,
    },
    {
      title: t("Gender"),
      dataIndex: "gender",
      key: "gender",
      width: 120,
      render: (gender: BotPersonaGender) => (
        <Tag color={gender === "MALE" ? "blue" : "magenta"} style={{ marginInlineEnd: 0 }}>
          {gender === "MALE" ? t("Male") : t("Female")}
        </Tag>
      ),
    },
    {
      title: t("Enabled"),
      dataIndex: "enabled",
      key: "enabled",
      width: 150,
      render: (enabled: boolean, persona) => (
        <Switch
          checked={enabled}
          checkedChildren={t("Enabled")}
          unCheckedChildren={t("Disabled")}
          disabled={!canManage}
          loading={togglingIds.includes(persona.id)}
          onChange={(value) => void setEnabledOne(persona, value)}
          aria-label={t("Enabled")}
        />
      ),
    },
    {
      title: t("Weight"),
      dataIndex: "weight",
      key: "weight",
      width: 110,
      sorter: (a, b) => a.weight - b.weight,
      render: (value: number) => <Text style={{ fontVariantNumeric: "tabular-nums" }}>{value}</Text>,
    },
    {
      title: (
        <Tooltip title={t("Match seats that used this character, including past matches.")}>
          <span>{t("Usage")}</span>
        </Tooltip>
      ),
      dataIndex: "usageCount",
      key: "usageCount",
      width: 110,
      sorter: (a, b) => a.usageCount - b.usageCount,
      render: (value: number) => <Text style={{ fontVariantNumeric: "tabular-nums" }}>{value}</Text>,
    },
    {
      title: t("Actions"),
      key: "actions",
      align: "end",
      width: 160,
      render: (_, persona) => (
        <Space>
          <Button icon={<EditOutlined />} disabled={!canManage} onClick={() => openEdit(persona)} aria-label={t("Edit")} />
          <Popconfirm
            title={t("Delete this bot character?")}
            description={t("A character already used in a match cannot be deleted. Disable it instead.")}
            okText={t("Delete")}
            cancelText={t("Cancel")}
            okButtonProps={{ danger: true }}
            disabled={!canManage}
            onConfirm={() => void deletePersona(persona)}
          >
            <Button danger icon={<DeleteOutlined />} disabled={!canManage} loading={deletingId === persona.id} aria-label={t("Delete")} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      {/* {modal} */}
      <PageHeader
        icon={<RobotOutlined />}
        title={t("Bot Characters")}
        subtitle={t("The names and pictures bot players use in matches.")}
        extra={
          <Space wrap>
            <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>
              {t("Refresh")}
            </Button>
            {canManage && (
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                {t("Add Character")}
              </Button>
            )}
          </Space>
        }
      />

      {isReadOnly && (
        <Alert
          type="info"
          showIcon
          message={t("Read-only")}
          description={t("Only administrators can change bot characters.")}
          style={{ marginBottom: 16 }}
        />
      )}

      <Alert
        type="info"
        showIcon
        message={t("Only enabled characters with a weight above 0 are given to bot seats.")}
        description={t("The switch that turns characters off for all bots is in Settings.")}
        style={{ marginBottom: 20 }}
      />

      {loadError && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load bot characters.")}
          description={loadError}
          action={
            <Button size="small" onClick={() => void load()}>
              {t("Try again")}
            </Button>
          }
          style={{ marginBottom: 20 }}
        />
      )}

      <Space size="middle" wrap style={{ marginBottom: 20 }}>
        <Card size="small" style={{ minWidth: 160 }}>
          <Text type="secondary">{t("Total Characters")}</Text>
          <div style={{ fontSize: 24, fontWeight: 600, marginTop: 4 }}>{items.length}</div>
        </Card>
        <Card size="small" style={{ minWidth: 160 }}>
          <Text type="secondary">{t("Enabled Characters")}</Text>
          <div style={{ fontSize: 24, fontWeight: 600, marginTop: 4 }}>{enabledCount}</div>
        </Card>
        <Card size="small" style={{ minWidth: 160 }}>
          <Text type="secondary">{t("Disabled Characters")}</Text>
          <div style={{ fontSize: 24, fontWeight: 600, marginTop: 4 }}>{items.length - enabledCount}</div>
        </Card>
      </Space>

      <Card>
        {canManage && (
          <Space wrap style={{ width: "100%", justifyContent: "space-between", marginBottom: 16 }}>
            <Text type="secondary">
              {selectedCount > 0
                ? t("{count} selected", { count: selectedCount })
                : t("Select characters to enable or disable them together.")}
            </Text>
            <Space wrap>
              <Button
                icon={<CheckCircleOutlined />}
                disabled={selectedCount === 0}
                loading={bulkBusy}
                onClick={() => void setEnabledSelected(true)}
              >
                {t("Enable selected")}
              </Button>
              <Button
                disabled={selectedCount === 0}
                loading={bulkBusy}
                onClick={() => void setEnabledSelected(false)}
              >
                {t("Disable selected")}
              </Button>
              <Button type="link" disabled={selectedCount === 0} onClick={() => setSelected([])}>
                {t("Clear selection")}
              </Button>
            </Space>
          </Space>
        )}

        <Table<BotPersona>
          rowKey="id"
          columns={columns}
          dataSource={items}
          loading={loading}
          scroll={{ x: 960 }}
          rowSelection={
            canManage
              ? {
                  selectedRowKeys: selected,
                  onChange: (keys) => setSelected(keys.map(String)),
                }
              : undefined
          }
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            showTotal: (total) => t("{count} characters", { count: total }),
          }}
          locale={{
            emptyText: loadError
              ? t("Could not load bot characters.")
              : t("No bot characters yet. Add one to give bot seats a name and a picture."),
          }}
        />
      </Card>

      <Modal
        title={editing ? t("Edit Bot Character") : t("Add Bot Character")}
        open={modalOpen}
        onCancel={closeModal}
        onOk={() => void handleSave()}
        confirmLoading={saving}
        okText={editing ? t("Save Changes") : t("Create Character")}
        cancelText={t("Cancel")}
        destroyOnHidden
        width={760}
      >
        <Row gutter={[32, 16]} style={{ marginTop: 24 }}>
          <Col xs={24} md={13}>
            <Form<PersonaFormValues> form={form} layout="vertical" requiredMark>
              <Form.Item
                name="nameAr"
                label={t("Arabic Name")}
                rules={[
                  { required: true, whitespace: true, message: t("Enter the Arabic name.") },
                  { max: NAME_MAX, message: t("Maximum {count} characters.", { count: NAME_MAX }) },
                ]}
              >
                <Input dir="rtl" lang="ar" maxLength={NAME_MAX} placeholder="يوسف" />
              </Form.Item>

              <Form.Item
                name="nameEn"
                label={t("English Name")}
                rules={[
                  { required: true, whitespace: true, message: t("Enter the English name.") },
                  { max: NAME_MAX, message: t("Maximum {count} characters.", { count: NAME_MAX }) },
                  {
                    validator: (_, value?: string) => {
                      const name = value?.trim();
                      if (!name) return Promise.resolve();
                      const taken = items.some((item) => item.nameEn === name && item.id !== editing?.id);
                      return taken
                        ? Promise.reject(new Error(t("A character with this English name already exists.")))
                        : Promise.resolve();
                    },
                  },
                ]}
              >
                <Input maxLength={NAME_MAX} placeholder="Yousuf" />
              </Form.Item>

              <Form.Item name="gender" label={t("Gender")} rules={[{ required: true, message: t("Choose a gender.") }]}>
                <Select
                  placeholder={t("Choose a gender")}
                  options={[
                    { label: t("Male"), value: "MALE" },
                    { label: t("Female"), value: "FEMALE" },
                  ]}
                />
              </Form.Item>

              <Form.Item
                name="weight"
                label={t("Weight")}
                extra={t("A higher weight is picked more often. 0 is never picked.")}
                rules={[
                  { required: true, message: t("Enter a weight.") },
                  {
                    type: "number",
                    min: 0,
                    max: WEIGHT_MAX,
                    message: t("Weight must be between 0 and {max}.", { max: WEIGHT_MAX }),
                  },
                ]}
              >
                <InputNumber min={0} max={WEIGHT_MAX} precision={0} style={{ width: "100%" }} />
              </Form.Item>

              <Form.Item name="enabled" label={t("Enabled")} valuePropName="checked">
                <Switch checkedChildren={t("Enabled")} unCheckedChildren={t("Disabled")} />
              </Form.Item>
            </Form>
          </Col>

          <Col xs={24} md={11}>
            <Space direction="vertical" size={12} style={{ width: "100%" }}>
              <Text strong>{t("Picture")}</Text>

              {editing?.avatarUrl && !pendingAvatar && (
                <Space size={12} align="center">
                  <Avatar size={64} src={editing.avatarUrl} icon={<RobotOutlined />} alt="" />
                  <Text type="secondary">{t("Current picture")}</Text>
                </Space>
              )}

              <Upload
                accept={AVATAR_TYPES.join(",")}
                showUploadList={false}
                beforeUpload={(file) => {
                  if (!AVATAR_TYPES.includes(file.type)) {
                    message.error(t("Only JPEG, PNG and WebP images are accepted."));
                    return Upload.LIST_IGNORE;
                  }
                  if (file.size > AVATAR_MAX_BYTES) {
                    message.error(t("Avatar images may not exceed 2 MB."));
                    return Upload.LIST_IGNORE;
                  }
                  setPendingAvatar(file);
                  return false; // Nothing is sent until the crop is saved.
                }}
              >
                <Button icon={<UploadOutlined />} disabled={saving}>
                  {pendingAvatar ? t("Choose another image") : t("Choose image")}
                </Button>
              </Upload>

              {pendingAvatar ? (
                <AvatarCropper ref={cropperRef} file={pendingAvatar} />
              ) : (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("JPEG, PNG or WebP, up to 2 MB. Saved as a 256 × 256 picture.")}
                </Text>
              )}

              {pendingAvatar && (
                <Button type="link" size="small" style={{ padding: 0, alignSelf: "flex-start" }} onClick={() => setPendingAvatar(null)} disabled={saving}>
                  {t("Remove picture")}
                </Button>
              )}

              {!editing && pendingAvatar && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {t("The picture is uploaded when the character is saved.")}
                </Text>
              )}
            </Space>
          </Col>
        </Row>
      </Modal>
    </div>
  );
}
