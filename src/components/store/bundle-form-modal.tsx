"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  App,
  Button,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  List,
  Modal,
  Row,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
  Upload,
} from "antd";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, UploadOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { api } from "@/lib/api";
import { storeErrorMessage } from "@/lib/store-errors";
import { STORE_TYPE_COLOR, storeTypeLabel } from "@/lib/store-labels";
import { checkPreviewPicture, DESCRIPTION_MAX, NAME_MAX, needsAsset, PRICE_MAX, SKU_PATTERN } from "@/lib/store-limits";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useT } from "@i18n";
import {
  BUNDLE_MAX_ITEMS,
  BUNDLE_MIN_ITEMS,
  type AdminStoreBundle,
  type AdminStoreItem,
  type AdminStoreItemPage,
  type CreateStoreBundleBody,
  type UpdateStoreBundleBody,
} from "@/types/store";

const { Text } = Typography;

const ENDPOINT = "/api/v1/admin/store/bundles";
const ITEMS_ENDPOINT = "/api/v1/admin/store/items";
/** A multipart upload sends its own Content-Type (with the boundary); the instance default is JSON. */
const MULTIPART = { headers: { "Content-Type": undefined } };
const PREVIEW_ACCEPT = "image/png,image/webp,image/jpeg";
/** The catalog is small; this many pages of 100 is far more than it holds. */
const MAX_ITEM_PAGES = 20;

type BundleFormValues = {
  sku: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  priceTokens?: number;
  sortOrder: number;
  saleWindow?: [Dayjs | null, Dayjs | null];
  enabled: boolean;
};

/** Every item an admin can put in a bundle: all but the defaults, which everybody owns already. */
async function loadBundleableItems(): Promise<AdminStoreItem[]> {
  const all: AdminStoreItem[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_ITEM_PAGES; page++) {
    const params: Record<string, string | number> = { limit: 100 };
    if (cursor) params.cursor = cursor;
    const response: { data: AdminStoreItemPage } = await api.get<AdminStoreItemPage>(ITEMS_ENDPOINT, { params });
    all.push(...(response.data.items ?? []));
    cursor = response.data.nextCursor ?? null;
    if (!cursor) break;
  }
  // Defaults and free items are everybody's already: the server refuses them in a bundle.
  return all.filter((item) => !item.isDefault && item.priceTokens > 0);
}

type BundleFormModalProps = {
  open: boolean;
  /** Null for a new bundle. */
  editing: AdminStoreBundle | null;
  onClose: () => void;
  /** Called after a save that went through; the list reloads. */
  onSaved: () => void;
};

/**
 * Creates or changes a bundle: its names, its price, its items in the order the store shows them, its sale window and
 * its picture. The sum of the items' own prices is shown beside the price, so the saving is clear before it is saved.
 */
export function BundleFormModal({ open, editing, onClose, onSaved }: BundleFormModalProps) {
  const t = useT();
  const { message } = App.useApp();
  const currencyName = useCurrencyName();
  const [form] = Form.useForm<BundleFormValues>();

  const [catalog, setCatalog] = useState<AdminStoreItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [skus, setSkus] = useState<string[]>([]);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [pendingPreview, setPendingPreview] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const priceTokens: number | undefined = Form.useWatch("priceTokens", form);

  useEffect(() => {
    if (!open) return;
    setPendingPreview(null);
    setItemsError(null);
    setSkus(editing ? editing.items.map((item) => item.sku) : []);
    const hasWindow = editing !== null && (editing.availableFrom !== null || editing.availableUntil !== null);
    form.setFieldsValue(
      editing
        ? {
            sku: editing.sku,
            nameAr: editing.nameAr,
            nameEn: editing.nameEn,
            descriptionAr: editing.descriptionAr ?? "",
            descriptionEn: editing.descriptionEn ?? "",
            priceTokens: editing.priceTokens,
            sortOrder: editing.sortOrder,
            saleWindow: hasWindow
              ? [
                  editing.availableFrom ? dayjs(editing.availableFrom) : null,
                  editing.availableUntil ? dayjs(editing.availableUntil) : null,
                ]
              : undefined,
            enabled: editing.enabled,
          }
        : { sku: "", nameAr: "", nameEn: "", descriptionAr: "", descriptionEn: "", sortOrder: 0, enabled: false },
    );

    let cancelled = false;
    setCatalogLoading(true);
    setCatalogError(null);
    loadBundleableItems()
      .then((items) => {
        if (!cancelled) setCatalog(items);
      })
      .catch((error: unknown) => {
        if (!cancelled) setCatalogError(storeErrorMessage(error, t));
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, editing, form, t]);

  const bySku = useMemo(() => {
    const map = new Map<string, AdminStoreItem>();
    // The bundle's own copies first, so an item that is no longer listed still shows its name.
    for (const item of editing?.items ?? []) map.set(item.sku, item);
    for (const item of catalog) map.set(item.sku, item);
    return map;
  }, [catalog, editing]);

  const chosen = skus.map((sku) => bySku.get(sku)).filter((item): item is AdminStoreItem => item !== undefined);
  const itemsPrice = chosen.reduce((sum, item) => sum + item.priceTokens, 0);
  const missingFile = chosen.filter((item) => needsAsset(item.type, item.isDefault) && !item.assetUrl);
  const savingPercent = priceTokens && itemsPrice > 0 ? Math.round((1 - priceTokens / itemsPrice) * 100) : null;

  const options = catalog
    .filter((item) => !skus.includes(item.sku))
    .map((item) => ({
      value: item.sku,
      label: `${item.nameEn} · ${item.nameAr} (${item.sku})`,
      searchText: `${item.sku} ${item.nameEn} ${item.nameAr}`.toLowerCase(),
    }));

  const move = (index: number, by: number) => {
    setSkus((list) => {
      const next = [...list];
      const [moved] = next.splice(index, 1);
      next.splice(index + by, 0, moved);
      return next;
    });
  };

  const pickPreview = async (file: File) => {
    const problem = await checkPreviewPicture(file, t);
    if (problem) {
      message.error(problem);
      return;
    }
    setPendingPreview(file);
  };

  const handleSave = async () => {
    let values: BundleFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return; // antd shows the field messages.
    }
    if (skus.length < BUNDLE_MIN_ITEMS || skus.length > BUNDLE_MAX_ITEMS) {
      setItemsError(t("A bundle has {min} to {max} items.", { min: BUNDLE_MIN_ITEMS, max: BUNDLE_MAX_ITEMS }));
      return;
    }
    if (values.enabled && missingFile.length > 0) {
      message.warning(
        t("These items need their file before the bundle can be switched on: {skus}", {
          skus: missingFile.map((item) => item.sku).join(", "),
        }),
      );
      return;
    }

    setSaving(true);
    const [from, until] = values.saleWindow ?? [null, null];
    const common: UpdateStoreBundleBody = {
      nameAr: values.nameAr.trim(),
      nameEn: values.nameEn.trim(),
      descriptionAr: values.descriptionAr?.trim() ? values.descriptionAr.trim() : null,
      descriptionEn: values.descriptionEn?.trim() ? values.descriptionEn.trim() : null,
      priceTokens: values.priceTokens ?? 1,
      items: skus,
      enabled: values.enabled,
      sortOrder: values.sortOrder,
      availableFrom: from ? from.toISOString() : null,
      availableUntil: until ? until.toISOString() : null,
    };

    let bundle: AdminStoreBundle;
    try {
      if (editing) {
        const { data } = await api.patch<AdminStoreBundle>(`${ENDPOINT}/${encodeURIComponent(editing.id)}`, common);
        bundle = data;
      } else {
        const body: CreateStoreBundleBody = { ...common, sku: values.sku.trim() };
        const { data } = await api.post<AdminStoreBundle>(ENDPOINT, body);
        bundle = data;
      }
    } catch (error) {
      if ((error as { response?: { data?: { code?: string } } }).response?.data?.code === "STORE_BUNDLE_SKU_TAKEN") {
        form.setFields([{ name: "sku", errors: [t("Another bundle already uses this SKU.")] }]);
      } else {
        message.error(storeErrorMessage(error, t));
      }
      setSaving(false);
      return;
    }

    if (pendingPreview) {
      try {
        const body = new FormData();
        body.append("file", pendingPreview);
        await api.post(`${ENDPOINT}/${encodeURIComponent(bundle.id)}/preview`, body, MULTIPART);
      } catch (error) {
        // The bundle is saved; only its picture is not. The admin can pick it again.
        message.warning(
          t("The bundle was saved, but its picture was not uploaded: {reason}", { reason: storeErrorMessage(error, t) }),
        );
        setSaving(false);
        onSaved();
        onClose();
        return;
      }
    }

    message.success(editing ? t("Bundle updated.") : t("Bundle created."));
    setSaving(false);
    onSaved();
    onClose();
  };

  return (
    <Modal
      title={editing ? t("Edit bundle") : t("Add bundle")}
      open={open}
      onCancel={() => {
        if (!saving) onClose();
      }}
      onOk={() => void handleSave()}
      confirmLoading={saving}
      okText={editing ? t("Save changes") : t("Create bundle")}
      cancelText={t("Cancel")}
      destroyOnHidden
      width={920}
    >
      <Form form={form} layout="vertical" requiredMark="optional" style={{ marginTop: 24 }}>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="sku"
              label={t("SKU")}
              extra={t("Lowercase letters, digits, dots, dashes and underscores. It cannot change later.")}
              rules={
                editing
                  ? []
                  : [
                      { required: true, message: t("Enter a SKU.") },
                      { pattern: SKU_PATTERN, message: t("3 to 64 characters: a to z, 0 to 9, dot, dash, underscore.") },
                    ]
              }
            >
              <Input disabled={editing !== null} placeholder="bundle.emotes" maxLength={64} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="priceTokens"
              label={t("Price ({currency})", { currency: currencyName })}
              extra={t("The same whatever the player owns of it already.")}
              rules={[
                { required: true, message: t("Enter a price.") },
                { type: "number", min: 1, max: PRICE_MAX, message: t("At least 1.") },
              ]}
            >
              <InputNumber min={1} max={PRICE_MAX} precision={0} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="nameAr" label={t("Name in Arabic")} rules={[{ required: true, whitespace: true, message: t("Enter a name.") }]}>
              <Input dir="rtl" lang="ar" maxLength={NAME_MAX} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="nameEn" label={t("Name in English")} rules={[{ required: true, whitespace: true, message: t("Enter a name.") }]}>
              <Input maxLength={NAME_MAX} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="descriptionAr" label={t("Description in Arabic")}>
              <Input.TextArea dir="rtl" lang="ar" rows={2} maxLength={DESCRIPTION_MAX} showCount />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="descriptionEn" label={t("Description in English")}>
              <Input.TextArea rows={2} maxLength={DESCRIPTION_MAX} showCount />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label={t("Items")}
          required
          validateStatus={itemsError ? "error" : undefined}
          help={itemsError ?? t("{min} to {max} items of any type, each once. In the order the store shows them.", { min: BUNDLE_MIN_ITEMS, max: BUNDLE_MAX_ITEMS })}
        >
          {catalogError && <Alert type="error" showIcon message={catalogError} style={{ marginBottom: 8 }} />}
          <Select
            showSearch
            value={null}
            loading={catalogLoading}
            disabled={skus.length >= BUNDLE_MAX_ITEMS}
            placeholder={t("Add an item")}
            options={options}
            filterOption={(input, option) => (option?.searchText ?? "").includes(input.toLowerCase())}
            onChange={(sku: string | null) => {
              if (!sku) return;
              setSkus((list) => [...list, sku]);
              setItemsError(null);
            }}
            style={{ width: "100%" }}
          />
          <List
            size="small"
            style={{ marginTop: 8 }}
            bordered
            dataSource={skus}
            locale={{ emptyText: t("No items yet.") }}
            renderItem={(sku, index) => {
              const item = bySku.get(sku);
              return (
                <List.Item
                  actions={[
                    <Button key="up" size="small" icon={<ArrowUpOutlined />} disabled={index === 0} onClick={() => move(index, -1)} aria-label={t("Move up")} />,
                    <Button key="down" size="small" icon={<ArrowDownOutlined />} disabled={index === skus.length - 1} onClick={() => move(index, 1)} aria-label={t("Move down")} />,
                    <Button
                      key="remove"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => setSkus((list) => list.filter((entry) => entry !== sku))}
                      aria-label={t("Remove")}
                    />,
                  ]}
                >
                  <Space size={6} wrap>
                    <Text type="secondary">{index + 1}.</Text>
                    {item && (
                      <Tag color={STORE_TYPE_COLOR[item.type]} style={{ marginInlineEnd: 0 }}>
                        {storeTypeLabel(item.type, t)}
                      </Tag>
                    )}
                    <Text>{item ? item.nameEn : sku}</Text>
                    <Text code>{sku}</Text>
                    {item && (
                      <Text type="secondary">
                        {item.priceTokens} {currencyName}
                      </Text>
                    )}
                    {item && needsAsset(item.type, item.isDefault) && !item.assetUrl && (
                      <Tag color="warning" style={{ marginInlineEnd: 0 }}>
                        {t("No asset yet")}
                      </Tag>
                    )}
                  </Space>
                </List.Item>
              );
            }}
          />
          {chosen.length > 0 && (
            <Text type="secondary" style={{ display: "block", marginTop: 8 }}>
              {t("Bought one by one: {total} {currency}.", { total: itemsPrice, currency: currencyName })}{" "}
              {savingPercent !== null &&
                (savingPercent > 0
                  ? t("The bundle saves {percent}%.", { percent: savingPercent })
                  : t("The bundle costs as much as its items, or more."))}
            </Text>
          )}
        </Form.Item>

        <Row gutter={12}>
          <Col xs={24} sm={16}>
            <Form.Item
              name="saleWindow"
              label={t("On sale between")}
              extra={t("Leave both empty to keep it on sale while it is enabled.")}
              rules={[
                {
                  validator: (_, value?: [Dayjs | null, Dayjs | null]) => {
                    const [from, until] = value ?? [null, null];
                    if (from && until && !until.isAfter(from)) {
                      return Promise.reject(new Error(t("The end must be after the start.")));
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <DatePicker.RangePicker showTime={{ format: "HH:mm" }} format="YYYY-MM-DD HH:mm" allowClear style={{ width: "100%" }} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item name="sortOrder" label={t("Sort order")} extra={t("Lower comes first.")} rules={[{ required: true, message: t("Enter a number.") }]}>
              <InputNumber precision={0} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="enabled"
              label={t("Enabled")}
              valuePropName="checked"
              extra={
                missingFile.length > 0
                  ? t("Every item that takes a file needs it before the bundle can be switched on.")
                  : t("Off bundles are hidden from players. Earlier buyers keep their items.")
              }
            >
              <Switch checkedChildren={t("On")} unCheckedChildren={t("Off")} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item label={t("Preview picture (optional)")} extra={t("PNG, WebP or JPEG, at least 64 pixels on each side, up to 2 MB.")}>
              <Space wrap>
                <Upload
                  accept={PREVIEW_ACCEPT}
                  showUploadList={false}
                  beforeUpload={(file) => {
                    void pickPreview(file);
                    return Upload.LIST_IGNORE;
                  }}
                >
                  <Button icon={<UploadOutlined />} disabled={saving}>
                    {pendingPreview || editing?.previewUrl ? t("Replace picture") : t("Choose picture")}
                  </Button>
                </Upload>
                {pendingPreview && <Text>{pendingPreview.name}</Text>}
              </Space>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}
