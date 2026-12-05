"use client";

import { useEffect, useState } from "react";
import { Alert, App, Button, Col, ColorPicker, type ColorPickerProps, DatePicker, Form, type FormInstance, Input, InputNumber, Modal, Row, Select, Space, Switch, Typography, Upload } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { api } from "@/lib/api";
import { storeErrorMessage } from "@/lib/store-errors";
import {
  assetAccept,
  checkItemAsset,
  checkPreviewPicture,
  COLOUR_PATTERN,
  DESCRIPTION_MAX,
  formatBytes,
  INSET_DEFAULT,
  INSET_MAX,
  INSET_MIN,
  NAME_MAX,
  needsAsset,
  PRICE_MAX,
  SKU_PATTERN,
  takesAsset,
  type AssetKind,
} from "@/lib/store-limits";
import { storeAssetHint, storeTypeLabel } from "@/lib/store-labels";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useT } from "@i18n";
import { STORE_ITEM_TYPES, type AdminStoreItem, type CreateStoreItemBody, type StoreItemType, type UpdateStoreItemBody } from "@/types/store";
import { ItemPreview, type PreviewAsset } from "./item-preview";

const { Text } = Typography;

const ENDPOINT = "/api/v1/admin/store/items";
/** A multipart upload sends its own Content-Type (with the boundary); the instance default is JSON. */
const MULTIPART = { headers: { "Content-Type": undefined } };
const PREVIEW_ACCEPT = "image/png,image/webp,image/jpeg";

type PickedColour = Parameters<NonNullable<ColorPickerProps["onChange"]>>[0];

/**
 * The value a colour field keeps: `#RRGGBB`, or nothing once cleared. antd's ColorPicker reports a change as the colour
 * and its CSS string, and that string is `rgb(...)` whatever `format` says, so the hex is read from the colour itself.
 */
const hexOf = (colour: PickedColour | null | undefined): string | undefined =>
  colour && !colour.cleared ? colour.toHexString().toUpperCase() : undefined;

export type ItemFormValues = {
  sku: string;
  type: StoreItemType;
  isDefault: boolean;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  priceTokens?: number;
  sortOrder: number;
  /** Both ends empty means no sale window. The picker clears it to null, which `handleSave` treats the same way. */
  saleWindow?: [Dayjs | null, Dayjs | null];
  enabled: boolean;
  feltColor?: string;
  rimColor?: string;
  accentColor?: string;
  insetPercent?: number;
  loop?: boolean;
  /** A name colour's colour. */
  nameColor?: string;
  /** A soft light sweeping over a name colour or a frame (the metal ones, gold and titanium). */
  shimmer?: boolean;
};

type PendingAsset = { file: File; kind: AssetKind; cell: { width: number; height: number } | null };

const CREATE_DEFAULTS: Partial<ItemFormValues> = {
  type: "TABLE_THEME",
  isDefault: false,
  enabled: false,
  sortOrder: 0,
  sku: "",
  nameAr: "",
  nameEn: "",
  descriptionAr: "",
  descriptionEn: "",
  saleWindow: undefined,
  feltColor: "#0F3A2B",
  rimColor: "#D4A94E",
  insetPercent: INSET_DEFAULT,
  loop: false,
  nameColor: "#E5344A",
  shimmer: false,
};

/**
 * The name colours the store plans to sell, one click each in the form: seven plain colours, and gold and titanium
 * with their light (sold for more). The admin can still pick any other colour.
 */
const NAME_COLOUR_PRESETS: ReadonlyArray<{ label: string; color: string; shimmer: boolean }> = [
  { label: "Red", color: "#E5344A", shimmer: false },
  { label: "Blue", color: "#2F6FE4", shimmer: false },
  { label: "Yellow", color: "#F5C518", shimmer: false },
  { label: "Green", color: "#2E9E4F", shimmer: false },
  { label: "Sky blue", color: "#38BDF8", shimmer: false },
  { label: "Mauve", color: "#9B5DE5", shimmer: false },
  { label: "Pink", color: "#F472B6", shimmer: false },
  { label: "Gold", color: "#C9A227", shimmer: true },
  { label: "Titanium", color: "#8C99A6", shimmer: true },
];

function valuesFromItem(item: AdminStoreItem): Partial<ItemFormValues> {
  const data = item.data ?? {};
  const hasWindow = item.availableFrom !== null || item.availableUntil !== null;
  return {
    sku: item.sku,
    type: item.type,
    isDefault: item.isDefault,
    nameAr: item.nameAr,
    nameEn: item.nameEn,
    descriptionAr: item.descriptionAr ?? "",
    descriptionEn: item.descriptionEn ?? "",
    priceTokens: item.priceTokens,
    sortOrder: item.sortOrder,
    saleWindow: hasWindow
      ? [item.availableFrom ? dayjs(item.availableFrom) : null, item.availableUntil ? dayjs(item.availableUntil) : null]
      : undefined,
    enabled: item.enabled,
    feltColor: typeof data.feltColor === "string" ? data.feltColor : CREATE_DEFAULTS.feltColor,
    rimColor: typeof data.rimColor === "string" ? data.rimColor : CREATE_DEFAULTS.rimColor,
    accentColor: typeof data.accentColor === "string" ? data.accentColor : undefined,
    insetPercent: typeof data.insetPercent === "number" ? data.insetPercent : INSET_DEFAULT,
    loop: data.loop === true,
    nameColor: typeof data.color === "string" ? data.color : CREATE_DEFAULTS.nameColor,
    shimmer: data.shimmer === true,
  };
}

/** The `data` each type takes, from the form. Only the keys the type knows: the backend refuses any other. */
export function buildItemData(
  type: StoreItemType,
  values: Pick<ItemFormValues, "feltColor" | "rimColor" | "accentColor" | "insetPercent" | "loop" | "nameColor" | "shimmer">,
): Record<string, unknown> {
  switch (type) {
    case "TABLE_THEME":
      return {
        feltColor: values.feltColor,
        rimColor: values.rimColor,
        ...(values.accentColor ? { accentColor: values.accentColor } : {}),
      };
    case "AVATAR_FRAME":
      return { insetPercent: values.insetPercent ?? INSET_DEFAULT, shimmer: values.shimmer === true };
    case "EMOTE":
      return { loop: values.loop === true };
    case "NAME_COLOR":
      return { color: values.nameColor, shimmer: values.shimmer === true };
    case "CARD_BACK":
    case "CARD_FACE":
    case "WIN_ANIMATION":
      return {};
  }
}

/** A blob URL for a file, revoked when the file changes or the dialog closes. */
function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

function kindOf(item: AdminStoreItem): AssetKind {
  if (item.assetMeta?.format === "lottie") return "lottie";
  return item.type === "EMOTE" || item.type === "WIN_ANIMATION" ? "animated" : "image";
}

type ItemFormModalProps = {
  open: boolean;
  /** Null for a new item. */
  editing: AdminStoreItem | null;
  onClose: () => void;
  /** Called after a save that went through completely; the list reloads. */
  onSaved: () => void;
};

export function ItemFormModal({ open, editing, onClose, onSaved }: ItemFormModalProps) {
  const t = useT();
  const { message } = App.useApp();
  const currencyName = useCurrencyName();
  const [form] = Form.useForm<ItemFormValues>();
  const [saving, setSaving] = useState(false);
  const [pendingAsset, setPendingAsset] = useState<PendingAsset | null>(null);
  const [pendingPreview, setPendingPreview] = useState<File | null>(null);
  const pendingAssetUrl = useObjectUrl(pendingAsset?.file ?? null);
  const pendingPreviewUrl = useObjectUrl(pendingPreview);

  useEffect(() => {
    if (!open) return;
    setPendingAsset(null);
    setPendingPreview(null);
    form.resetFields();
    form.setFieldsValue(editing ? valuesFromItem(editing) : CREATE_DEFAULTS);
  }, [open, editing, form]);

  const pickAsset = async (file: File) => {
    const type = (form.getFieldValue("type") as StoreItemType | undefined) ?? "TABLE_THEME";
    const check = await checkItemAsset(type, file, t);
    if (!check.ok) {
      message.error(check.message);
      return;
    }
    setPendingAsset({ file, kind: check.kind, cell: check.cell });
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
    let values: ItemFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return; // antd shows the field messages.
    }

    const itemNeedsAsset = needsAsset(values.type, values.isDefault);
    const hasAsset = Boolean(editing?.assetUrl) || pendingAsset !== null;
    if (values.enabled && itemNeedsAsset && !hasAsset) {
      message.warning(t("Upload the item's asset before switching it on."));
      return;
    }

    // An item that needs an asset is saved off first, then switched on after its asset is in.
    const deferEnable = itemNeedsAsset && (!editing || pendingAsset !== null);
    const [from, until] = values.saleWindow ?? [null, null];
    const common = {
      nameAr: values.nameAr.trim(),
      nameEn: values.nameEn.trim(),
      descriptionAr: values.descriptionAr?.trim() ? values.descriptionAr.trim() : null,
      descriptionEn: values.descriptionEn?.trim() ? values.descriptionEn.trim() : null,
      priceTokens: values.isDefault ? 0 : (values.priceTokens ?? 0),
      data: buildItemData(values.type, values),
      sortOrder: values.sortOrder,
      availableFrom: from ? from.toISOString() : null,
      availableUntil: until ? until.toISOString() : null,
    };

    setSaving(true);
    let item: AdminStoreItem;
    try {
      if (editing) {
        const body: UpdateStoreItemBody = { ...common, enabled: deferEnable ? editing.enabled : values.enabled };
        const { data } = await api.patch<AdminStoreItem>(`${ENDPOINT}/${encodeURIComponent(editing.id)}`, body);
        item = data;
      } else {
        const body: CreateStoreItemBody = {
          ...common,
          sku: values.sku.trim(),
          type: values.type,
          isDefault: values.isDefault,
          enabled: deferEnable ? false : values.enabled,
        };
        const { data } = await api.post<AdminStoreItem>(ENDPOINT, body);
        item = data;
      }
    } catch (error) {
      if ((error as { response?: { data?: { code?: string } } }).response?.data?.code === "STORE_ITEM_SKU_TAKEN") {
        form.setFields([{ name: "sku", errors: [t("Another item already uses this SKU.")] }]);
      } else {
        message.error(storeErrorMessage(error, t));
      }
      setSaving(false);
      return;
    }

    try {
      // A file picked before the type was switched to a name colour is not sent: that type takes none.
      if (pendingAsset && takesAsset(values.type)) {
        const body = new FormData();
        body.append("file", pendingAsset.file);
        const { data } = await api.post<AdminStoreItem>(`${ENDPOINT}/${encodeURIComponent(item.id)}/asset`, body, MULTIPART);
        item = data;
      }
      if (pendingPreview) {
        const body = new FormData();
        body.append("file", pendingPreview);
        const { data } = await api.post<AdminStoreItem>(`${ENDPOINT}/${encodeURIComponent(item.id)}/preview`, body, MULTIPART);
        item = data;
      }
      if (deferEnable && item.enabled !== values.enabled) {
        const { data } = await api.patch<AdminStoreItem>(`${ENDPOINT}/${encodeURIComponent(item.id)}`, { enabled: values.enabled });
        item = data;
      }
    } catch (error) {
      // The item is saved. Its file is not, so the list shows it as it is and the admin can upload again.
      message.warning(
        t("The item was saved, but its file was not uploaded: {reason}", { reason: storeErrorMessage(error, t) }),
      );
      setSaving(false);
      onSaved();
      onClose();
      return;
    }

    message.success(editing ? t("Item updated.") : t("Item created."));
    setSaving(false);
    onSaved();
    onClose();
  };

  return (
    <Modal
      title={editing ? t("Edit item") : t("Add item")}
      open={open}
      onCancel={() => {
        if (!saving) onClose();
      }}
      onOk={() => void handleSave()}
      confirmLoading={saving}
      okText={editing ? t("Save changes") : t("Create item")}
      cancelText={t("Cancel")}
      destroyOnHidden
      width={920}
    >
      <Row gutter={[32, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} md={14}>
          <ItemFormContent
            form={form}
            editing={editing}
            saving={saving}
            currencyName={currencyName}
            pendingAsset={pendingAsset}
            pendingAssetUrl={pendingAssetUrl}
            pendingPreviewUrl={pendingPreviewUrl}
            onPickAsset={(file) => void pickAsset(file)}
            onClearAsset={() => setPendingAsset(null)}
            onPickPreview={(file) => void pickPreview(file)}
            onClearPreview={() => setPendingPreview(null)}
            hasPendingPreview={pendingPreview !== null}
          />
        </Col>
      </Row>
    </Modal>
  );
}

type ItemFormContentProps = {
  form: FormInstance<ItemFormValues>;
  editing: AdminStoreItem | null;
  saving: boolean;
  currencyName: string;
  pendingAsset: PendingAsset | null;
  pendingAssetUrl: string | null;
  pendingPreviewUrl: string | null;
  hasPendingPreview: boolean;
  onPickAsset: (file: File) => void;
  onClearAsset: () => void;
  onPickPreview: (file: File) => void;
  onClearPreview: () => void;
};

/**
 * The form and its preview. It is mounted only while the dialog is open. The watches live in `ItemFormBody`, a child
 * of the `Form`, so they read the connected form.
 */
function ItemFormContent(props: ItemFormContentProps) {
  return (
    <Form<ItemFormValues> form={props.form} layout="vertical" requiredMark disabled={props.saving}>
      <ItemFormBody {...props} />
    </Form>
  );
}

function ItemFormBody({
  form,
  editing,
  saving,
  currencyName,
  pendingAsset,
  pendingAssetUrl,
  pendingPreviewUrl,
  hasPendingPreview,
  onPickAsset,
  onClearAsset,
  onPickPreview,
  onClearPreview,
}: ItemFormContentProps) {
  const t = useT();
  const type: StoreItemType = Form.useWatch("type", form) ?? "TABLE_THEME";
  const isDefault: boolean = Form.useWatch("isDefault", form) ?? false;
  const feltColor: string | undefined = Form.useWatch("feltColor", form);
  const rimColor: string | undefined = Form.useWatch("rimColor", form);
  const accentColor: string | undefined = Form.useWatch("accentColor", form);
  const insetPercent: number | undefined = Form.useWatch("insetPercent", form);
  const loop: boolean | undefined = Form.useWatch("loop", form);
  const nameColor: string | undefined = Form.useWatch("nameColor", form);
  const shimmer: boolean | undefined = Form.useWatch("shimmer", form);

  const isEditing = editing !== null;
  // A free item (not a default, price 0) stays free: the server refuses a price on it.
  const staysFree = editing !== null && !editing.isDefault && editing.priceTokens === 0;
  const itemNeedsAsset = needsAsset(type, isDefault);
  const hasAsset = Boolean(editing?.assetUrl) || pendingAsset !== null;

  const previewAsset: PreviewAsset | null = pendingAsset && pendingAssetUrl
    ? { url: pendingAssetUrl, kind: pendingAsset.kind, cell: pendingAsset.cell }
    : editing?.assetUrl
      ? { url: editing.assetUrl, kind: kindOf(editing), cell: editing.assetMeta?.cell ?? null }
      : null;
  const previewPicture = pendingPreviewUrl ?? (hasPendingPreview ? null : editing?.previewUrl ?? null);

  const typeOptions = STORE_ITEM_TYPES.map((value) => ({ value, label: storeTypeLabel(value, t) }));

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <div>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="sku"
              label={t("SKU")}
              extra={t("Lowercase letters, digits, dots, dashes and underscores. It cannot change later.")}
              rules={
                isEditing
                  ? []
                  : [
                      { required: true, message: t("Enter a SKU.") },
                      { pattern: SKU_PATTERN, message: t("3 to 64 characters: a to z, 0 to 9, dot, dash, underscore.") },
                    ]
              }
            >
              <Input disabled={isEditing} placeholder="cardback.gold" maxLength={64} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="type" label={t("Type")} rules={[{ required: true, message: t("Choose a type.") }]}>
              <Select disabled={isEditing} options={typeOptions} placeholder={t("Choose a type")} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="isDefault"
          label={t("Default item")}
          valuePropName="checked"
          extra={t("Free, owned by everybody and worn when a player chooses nothing. It cannot change later.")}
        >
          <Switch disabled={isEditing} checkedChildren={t("Default")} unCheckedChildren={t("Not default")} />
        </Form.Item>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="nameAr" label={t("Arabic name")} rules={[{ required: true, whitespace: true, message: t("Enter the Arabic name.") }, { max: NAME_MAX, message: t("Maximum {count} characters.", { count: NAME_MAX }) }]}>
              <Input dir="rtl" lang="ar" maxLength={NAME_MAX} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="nameEn" label={t("English name")} rules={[{ required: true, whitespace: true, message: t("Enter the English name.") }, { max: NAME_MAX, message: t("Maximum {count} characters.", { count: NAME_MAX }) }]}>
              <Input maxLength={NAME_MAX} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="descriptionAr" label={t("Arabic description")} rules={[{ max: DESCRIPTION_MAX, message: t("Maximum {count} characters.", { count: DESCRIPTION_MAX }) }]}>
              <Input.TextArea rows={2} dir="rtl" lang="ar" maxLength={DESCRIPTION_MAX} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="descriptionEn" label={t("English description")} rules={[{ max: DESCRIPTION_MAX, message: t("Maximum {count} characters.", { count: DESCRIPTION_MAX }) }]}>
              <Input.TextArea rows={2} maxLength={DESCRIPTION_MAX} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="priceTokens"
              label={`${t("Price")} (${currencyName})`}
              extra={
                isDefault
                  ? t("A default item is free.")
                  : staysFree
                    ? t("A free item stays free: every player owns it.")
                    : t("0 makes it free: every player owns it and can put it on. A free item cannot be priced later.")
              }
              rules={
                isDefault || staysFree
                  ? []
                  : [
                      { required: true, message: t("Enter a price.") },
                      { type: "number", min: 0, max: PRICE_MAX, message: t("Between 0 and {max}.", { max: PRICE_MAX }) },
                    ]
              }
            >
              <InputNumber
                min={0}
                max={PRICE_MAX}
                precision={0}
                disabled={isDefault || staysFree}
                style={{ width: "100%" }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="sortOrder"
              label={t("Sort order")}
              extra={t("Lower comes first within its type.")}
              rules={[{ required: true, message: t("Enter a number.") }]}
            >
              <InputNumber precision={0} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="saleWindow"
          label={t("On sale between")}
          extra={t("Leave both empty to keep it on sale while it is enabled.")}
          dependencies={["saleWindow"]}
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
          <DatePicker.RangePicker
            showTime={{ format: "HH:mm" }}
            format="YYYY-MM-DD HH:mm"
            allowClear
            style={{ width: "100%" }}
          />
        </Form.Item>

        <Form.Item
          name="enabled"
          label={t("Enabled")}
          valuePropName="checked"
          extra={
            itemNeedsAsset && !hasAsset
              ? t("This item needs an asset before it can be switched on.")
              : t("Off items are hidden from players. Owners keep an item that is switched off.")
          }
        >
          <Switch checkedChildren={t("On")} unCheckedChildren={t("Off")} />
        </Form.Item>

        {type === "TABLE_THEME" && (
          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="feltColor"
                label={t("Felt colour")}
                getValueFromEvent={hexOf}
                rules={[{ required: true, message: t("Choose a colour.") }, { pattern: COLOUR_PATTERN, message: t("A colour is #RRGGBB.") }]}
              >
                <ColorPicker format="hex" showText disabledAlpha />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="rimColor"
                label={t("Rim colour")}
                getValueFromEvent={hexOf}
                rules={[{ required: true, message: t("Choose a colour.") }, { pattern: COLOUR_PATTERN, message: t("A colour is #RRGGBB.") }]}
              >
                <ColorPicker format="hex" showText disabledAlpha />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="accentColor"
                label={t("Accent colour")}
                extra={t("Optional.")}
                getValueFromEvent={hexOf}
                rules={[{ pattern: COLOUR_PATTERN, message: t("A colour is #RRGGBB.") }]}
              >
                <ColorPicker format="hex" showText disabledAlpha allowClear />
              </Form.Item>
            </Col>
          </Row>
        )}

        {type === "AVATAR_FRAME" && (
          <Form.Item
            name="insetPercent"
            label={t("Avatar inset (%)")}
            extra={t("How far the avatar sits inside the frame, on each side. {min} to {max}.", { min: INSET_MIN, max: INSET_MAX })}
            rules={[{ required: true, message: t("Enter a number.") }, { type: "number", min: INSET_MIN, max: INSET_MAX, message: t("Between {min} and {max}.", { min: INSET_MIN, max: INSET_MAX }) }]}
          >
            <InputNumber min={INSET_MIN} max={INSET_MAX} precision={0} style={{ width: "100%" }} />
          </Form.Item>
        )}

        {type === "AVATAR_FRAME" && (
          <Form.Item
            name="shimmer"
            label={t("Shimmer")}
            valuePropName="checked"
            extra={t("A soft light sweeps over the frame. For the metal frames, gold and titanium.")}
          >
            <Switch checkedChildren={t("On")} unCheckedChildren={t("Off")} />
          </Form.Item>
        )}

        {type === "NAME_COLOR" && (
          <>
            <Form.Item label={t("Ready colours")} extra={t("One click fills the colour and the shimmer.")}>
              <Space wrap size={6}>
                {NAME_COLOUR_PRESETS.map((preset) => (
                  <Button
                    key={preset.label}
                    size="small"
                    onClick={() => form.setFieldsValue({ nameColor: preset.color, shimmer: preset.shimmer })}
                    icon={
                      <span
                        style={{
                          display: "inline-block",
                          width: 12,
                          height: 12,
                          borderRadius: 3,
                          background: preset.color,
                          border: "1px solid rgba(0, 0, 0, 0.2)",
                        }}
                      />
                    }
                  >
                    {t(preset.label)}
                  </Button>
                ))}
              </Space>
            </Form.Item>
            <Row gutter={12}>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="nameColor"
                  label={t("Name colour")}
                  getValueFromEvent={hexOf}
                  rules={[{ required: true, message: t("Choose a colour.") }, { pattern: COLOUR_PATTERN, message: t("A colour is #RRGGBB.") }]}
                >
                  <ColorPicker format="hex" showText disabledAlpha />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="shimmer"
                  label={t("Shimmer")}
                  valuePropName="checked"
                  extra={t("A soft light sweeps over the name. For the metal colours, gold and titanium.")}
                >
                  <Switch checkedChildren={t("On")} unCheckedChildren={t("Off")} />
                </Form.Item>
              </Col>
            </Row>
          </>
        )}

        {type === "EMOTE" && (
          <Form.Item name="loop" label={t("Loop")} valuePropName="checked" extra={t("Off: the animation plays once.")}>
            <Switch checkedChildren={t("Loop")} unCheckedChildren={t("Once")} />
          </Form.Item>
        )}

        {(type === "CARD_BACK" || type === "CARD_FACE" || type === "WIN_ANIMATION") && (
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t("This type has no settings of its own: its asset is its look.")}
          </Text>
        )}
      </div>

      <Space direction="vertical" size={12} style={{ width: "100%" }}>
        <Text strong>{t("Preview")}</Text>
        <ItemPreview
          input={{
            type,
            data: buildItemData(type, { feltColor, rimColor, accentColor, insetPercent, loop, nameColor, shimmer }),
            asset: previewAsset,
            previewUrl: previewPicture,
          }}
        />
      </Space>

      <Space direction="vertical" size={8} style={{ width: "100%" }}>
        <Text strong>{t("Asset")}</Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {storeAssetHint(type, t)}
        </Text>
        {takesAsset(type) && (
          <>
        {editing?.assetUrl && !pendingAsset && (
          <Text type="secondary">{t("Current asset, version {version}.", { version: editing.assetVersion })}</Text>
        )}
        {pendingAsset && (
          <Text>
            {pendingAsset.file.name} · {formatBytes(pendingAsset.file.size)}
          </Text>
        )}
        {itemNeedsAsset && !hasAsset && (
          <Alert type="warning" showIcon message={t("This item needs an asset before it can be switched on.")} />
        )}
        <Space wrap>
          <Upload
            accept={assetAccept(type)}
            showUploadList={false}
            beforeUpload={(file) => {
              onPickAsset(file);
              return Upload.LIST_IGNORE;
            }}
          >
            <Button icon={<UploadOutlined />} disabled={saving}>
              {pendingAsset || editing?.assetUrl ? t("Replace asset") : t("Choose asset")}
            </Button>
          </Upload>
          {pendingAsset && (
            <Button type="link" onClick={onClearAsset} disabled={saving}>
              {t("Remove file")}
            </Button>
          )}
        </Space>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {t("The file is uploaded when the item is saved.")}
        </Text>
          </>
        )}

        <Text strong style={{ marginTop: 8 }}>
          {t("Preview picture (optional)")}
        </Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {t("PNG, WebP or JPEG, at least 64 pixels on each side, up to 2 MB.")}
        </Text>
        <Space wrap>
          <Upload
            accept={PREVIEW_ACCEPT}
            showUploadList={false}
            beforeUpload={(file) => {
              onPickPreview(file);
              return Upload.LIST_IGNORE;
            }}
          >
            <Button icon={<UploadOutlined />} disabled={saving}>
              {t("Choose picture")}
            </Button>
          </Upload>
          {hasPendingPreview && (
            <Button type="link" onClick={onClearPreview} disabled={saving}>
              {t("Remove file")}
            </Button>
          )}
        </Space>
      </Space>
    </Space>
  );
}
