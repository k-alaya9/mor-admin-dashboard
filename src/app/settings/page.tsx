
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  App,
  Button,
  Card,
  Col,
  Divider,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Spin,
  Switch,
  Tag,
  Typography,
} from "antd";
import {
  DeleteOutlined,
  PlusOutlined,
  ReloadOutlined,
  SaveOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import { api } from "@/lib/api";

const { Title, Text } = Typography;
const { TextArea } = Input;

type RatingTier = {
  min: number;
  suit: "DIAMONDS" | "CLUBS" | "HEARTS" | "SPADES";
  titleAr: string;
  titleEn: string;
};

type SettingSchema = {
  type?: string;
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
  properties?: Record<string, SettingSchema>;
  required?: string[];
  items?: {
    type?: string;
    properties?: Record<string, SettingSchema>;
  };
};

type Setting = {
  key: string;
  value: unknown;
  default: unknown;
  description?: string;
  schema?: SettingSchema;
  isDefault: boolean;
  updatedAt?: string | null;
  updatedById?: string | null;
};

type SettingsResponse = {
  items: Setting[];
};

const GROUPS: Record<string, string> = {
  general: "General",
  game: "Game",
  social: "Social",
  rooms: "Rooms",
  rating: "Rating",
  king: "King",
  tournament: "Tournament",
  billing: "Billing",
};

const SUITS = [
  { value: "DIAMONDS", label: "Diamonds — ♦" },
  { value: "CLUBS", label: "Clubs — ♣" },
  { value: "HEARTS", label: "Hearts — ♥" },
  { value: "SPADES", label: "Spades — ♠" },
];

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Enabled" : "Disabled";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function getErrorMessage(error: any): string {
  const value = error?.response?.data?.message ?? error?.message;
  return Array.isArray(value)
    ? value.join(", ")
    : value || "Something went wrong.";
}

function getLimits(schema?: SettingSchema) {
  return {
    min: schema?.minimum,
    max: schema?.maximum,
  };
}

function SettingCard({
  setting,
  onSaved,
}: {
  setting: Setting;
  onSaved: () => Promise<void>;
}) {
  const { message } = App.useApp();

  const [value, setValue] = useState<unknown>(setting.value);
  const [jsonText, setJsonText] = useState(
    JSON.stringify(setting.value, null, 2),
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValue(setting.value);
    setJsonText(JSON.stringify(setting.value, null, 2));
  }, [setting.value]);

  const save = async () => {
    let nextValue = value;

    // Generic object/array editor.
    if (
      setting.key !== "game.botMoveDelayMs" &&
      setting.key !== "rating.tiers" &&
      typeof setting.value === "object" &&
      setting.value !== null
    ) {
      try {
        nextValue = JSON.parse(jsonText);
      } catch {
        message.error("Invalid JSON. Please correct it before saving.");
        return;
      }
    }

    setSaving(true);

    try {
      await api.patch(
        `/api/v1/admin/settings/${encodeURIComponent(setting.key)}`,
        { value: nextValue },
      );

      message.success(`${setting.key} updated successfully.`);
      await onSaved();
    } catch (error: any) {
      message.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const limits = getLimits(setting.schema);
  const isBoolean = typeof setting.value === "boolean";
  const isNumber = typeof setting.value === "number";
  const isBotDelay = setting.key === "game.botMoveDelayMs";
  const isTiers = setting.key === "rating.tiers";
  const isGenericObject =
    typeof setting.value === "object" &&
    setting.value !== null &&
    !isBotDelay &&
    !isTiers;

  const tiers = (value as RatingTier[]) || [];

  const updateTier = (
    index: number,
    field: keyof RatingTier,
    nextValue: string | number,
  ) => {
    setValue((previous) => {
      const current = [...((previous as RatingTier[]) || [])];
      current[index] = {
        ...current[index],
        [field]: nextValue,
      };
      return current;
    });
  };

  return (
    <Card
      size="small"
      title={
        <Space wrap>
          <Text strong>{setting.key}</Text>
          {setting.isDefault ? (
            <Tag>Default</Tag>
          ) : (
            <Tag color="blue">Customized</Tag>
          )}
        </Space>
      }
      extra={
        <Button
          type="primary"
          icon={<SaveOutlined />}
          loading={saving}
          onClick={save}
        >
          Save
        </Button>
      }
    >
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        {setting.description && (
          <Text type="secondary">{setting.description}</Text>
        )}

        <div>
          <Text type="secondary">Default value: </Text>
          <Text code>{formatValue(setting.default)}</Text>
        </div>

        {isBoolean && (
          <Space>
            <Switch
              checked={Boolean(value)}
              onChange={setValue}
            />
            <Text>{value ? "Enabled" : "Disabled"}</Text>
          </Space>
        )}

        {isNumber && (
          <InputNumber
            style={{ width: "100%", maxWidth: 320 }}
            value={value as number}
            min={limits.min}
            max={limits.max}
            precision={0}
            onChange={(next) => setValue(next ?? 0)}
          />
        )}

        {isBotDelay && (
          <Row gutter={[16, 12]}>
            <Col xs={24} sm={12}>
              <Text>Minimum delay (ms)</Text>
              <InputNumber
                style={{ width: "100%", marginTop: 6 }}
                min={0}
                max={30000}
                precision={0}
                value={(value as { min: number; max: number })?.min}
                onChange={(next) =>
                  setValue((previous) => ({
                    ...((previous as object) || {}),
                    min: next ?? 0,
                  }))
                }
              />
            </Col>
            <Col xs={24} sm={12}>
              <Text>Maximum delay (ms)</Text>
              <InputNumber
                style={{ width: "100%", marginTop: 6 }}
                min={0}
                max={30000}
                precision={0}
                value={(value as { min: number; max: number })?.max}
                onChange={(next) =>
                  setValue((previous) => ({
                    ...((previous as object) || {}),
                    max: next ?? 0,
                  }))
                }
              />
            </Col>
          </Row>
        )}

        {isTiers && (
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            {tiers.map((tier, index) => (
              <Card
                key={`${tier.suit}-${index}`}
                size="small"
                title={`Tier ${index + 1}`}
                extra={
                  <Button
                    danger
                    type="text"
                    icon={<DeleteOutlined />}
                    disabled={tiers.length <= 1}
                    onClick={() =>
                      setValue((previous) =>
                        ((previous as RatingTier[]) || []).filter(
                          (_, i) => i !== index,
                        ),
                      )
                    }
                  >
                    Remove
                  </Button>
                }
              >
                <Row gutter={[12, 12]}>
                  <Col xs={24} sm={6}>
                    <Text>Minimum rating</Text>
                    <InputNumber
                      style={{ width: "100%", marginTop: 6 }}
                      min={0}
                      max={100000}
                      precision={0}
                      value={tier.min}
                      onChange={(next) =>
                        updateTier(index, "min", next ?? 0)
                      }
                    />
                  </Col>
                  <Col xs={24} sm={6}>
                    <Text>Suit</Text>
                    <Select
                      style={{ width: "100%", marginTop: 6 }}
                      value={tier.suit}
                      options={SUITS}
                      onChange={(next) =>
                        updateTier(index, "suit", next)
                      }
                    />
                  </Col>
                  <Col xs={24} sm={6}>
                    <Text>Arabic title</Text>
                    <Input
                      style={{ marginTop: 6 }}
                      maxLength={40}
                      value={tier.titleAr}
                      onChange={(event) =>
                        updateTier(index, "titleAr", event.target.value)
                      }
                    />
                  </Col>
                  <Col xs={24} sm={6}>
                    <Text>English title</Text>
                    <Input
                      style={{ marginTop: 6 }}
                      maxLength={40}
                      value={tier.titleEn}
                      onChange={(event) =>
                        updateTier(index, "titleEn", event.target.value)
                      }
                    />
                  </Col>
                </Row>
              </Card>
            ))}

            <Button
              icon={<PlusOutlined />}
              disabled={tiers.length >= 8}
              onClick={() =>
                setValue((previous) => [
                  ...((previous as RatingTier[]) || []),
                  {
                    min: 0,
                    suit: "DIAMONDS",
                    titleAr: "",
                    titleEn: "",
                  },
                ])
              }
            >
              Add tier
            </Button>
          </Space>
        )}

        {isGenericObject && (
          <div>
            <Text>Value (JSON)</Text>
            <TextArea
              style={{ marginTop: 6 }}
              rows={5}
              value={jsonText}
              onChange={(event) => setJsonText(event.target.value)}
              spellCheck={false}
            />
            <Text type="secondary">
              Edit valid JSON. The backend validates the setting schema when
              you save.
            </Text>
          </div>
        )}

        {!isBoolean && !isNumber && !isBotDelay && !isTiers && !isGenericObject && (
          <Input
            value={String(value ?? "")}
            onChange={(event) => setValue(event.target.value)}
          />
        )}

        <Divider style={{ margin: "4px 0" }} />

        <Space direction="vertical" size={2}>
          <Text type="secondary">
            Last updated:{" "}
            {setting.updatedAt
              ? new Date(setting.updatedAt).toLocaleString()
              : "Never"}
          </Text>
          {setting.updatedById && (
            <Text type="secondary">
              Updated by: {setting.updatedById}
            </Text>
          )}
        </Space>
      </Space>
    </Card>
  );
}

export default function SettingsPage() {
  const { message } = App.useApp();

  const [items, setItems] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get<SettingsResponse>(
        "/api/v1/admin/settings",
      );

      setItems(response.data.items ?? []);
    } catch (error: any) {
      message.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const groupedSettings = items.reduce<Record<string, Setting[]>>(
    (groups, setting) => {
      const prefix = setting.key.split(".")[0];
      (groups[prefix] ??= []).push(setting);
      return groups;
    },
    {},
  );

  return (
    <div style={{ padding: 24 }}>
      <Space
        align="center"
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
      >
        <Space>
          <SettingOutlined style={{ fontSize: 24 }} />
          <div>
            <Title level={2} style={{ margin: 0 }}>
              Settings
            </Title>
            <Text type="secondary">
              Configure game rules and platform behavior.
            </Text>
          </div>
        </Space>

        <Button
          icon={<ReloadOutlined />}
          onClick={() => void loadSettings()}
          loading={loading}
        >
          Refresh
        </Button>
      </Space>

      {loading && items.length === 0 ? (
        <div style={{ textAlign: "center", padding: 64 }}>
          <Spin size="large" />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <Text type="secondary">No settings were returned by the API.</Text>
        </Card>
      ) : (
        Object.entries(groupedSettings).map(([group, settings]) => (
          <section key={group} style={{ marginBottom: 32 }}>
            <Title level={3}>
              {GROUPS[group] ?? group}
            </Title>

            <Row gutter={[16, 16]}>
              {settings.map((setting) => (
                <Col xs={24} key={setting.key}>
                  <SettingCard
                    setting={setting}
                    onSaved={loadSettings}
                  />
                </Col>
              ))}
            </Row>
          </section>
        ))
      )}
    </div>
  );
}
