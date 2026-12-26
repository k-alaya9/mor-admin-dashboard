"use client";

import { useState, type ReactNode } from "react";
import { Avatar, Form, Input, Modal, Space, Tag, Tooltip, Typography } from "antd";
import { brand } from "@theme";
import { RobotOutlined, CrownFilled } from "@ant-design/icons";
import { useT } from "@i18n";
import { useLocale, type Locale } from "@contexts/locale";
import type {
  AdminMatchSeat,
  MatchContextType,
  MatchEndReason,
  MatchMode,
  MatchPersona,
  MatchStatus,
} from "@/types/admin";
import { MATCH_MODE_SEATS } from "@/types/admin";
import { recordedScore } from "@/lib/points";

const { Text } = Typography;

type Translate = (key: string, vars?: Record<string, string | number>) => string;

const MATCH_STATUS_COLOR: Record<MatchStatus, string> = {
  WAITING_FOR_PLAYERS: "gold",
  IN_PROGRESS: "processing",
  FINISHED: "success",
  CANCELLED: "error",
};

const CONTEXT_COLOR: Record<MatchContextType, string> = {
  UNRANKED_BOTS: "default",
  PRIVATE_ROOM: "cyan",
  TOURNAMENT: "gold",
  QUICK_MATCH: "geekblue",
};

export function MatchStatusTag({ status, endReason }: { status: MatchStatus; endReason?: MatchEndReason | null }) {
  const t = useT();
  return (
    <Space size={4} wrap>
      <Tag color={MATCH_STATUS_COLOR[status]} style={{ marginInlineEnd: 0 }}>
        {t(status)}
      </Tag>
      {endReason && endReason !== "COMPLETED" && endReason !== status && (
        <Tag bordered={false} style={{ marginInlineEnd: 0 }}>
          {t(endReason)}
        </Tag>
      )}
    </Space>
  );
}

export function ContextTag({ value }: { value: MatchContextType }) {
  const t = useT();
  return (
    <Tag color={CONTEXT_COLOR[value]} style={{ marginInlineEnd: 0 }}>
      {t(value)}
    </Tag>
  );
}

/** The mode and the teams it implies: SYRIAN is two against two, RUSSIAN one against one. */
export function ModeTags({ mode }: { mode: MatchMode }) {
  const t = useT();
  return (
    <Space size={4} wrap>
      <Tag color={mode === "SYRIAN" ? "blue" : "purple"} style={{ marginInlineEnd: 0 }}>
        {t(mode)}
      </Tag>
      <Tag bordered={false} style={{ marginInlineEnd: 0 }}>
        {MATCH_MODE_SEATS[mode] === 4 ? t("2 vs 2") : t("1 vs 1")}
      </Tag>
    </Space>
  );
}

/** A bot character's name in the dashboard language. */
export function personaName(persona: Pick<MatchPersona, "nameAr" | "nameEn">, locale: Locale) {
  return locale === "ar" ? persona.nameAr : persona.nameEn;
}

/**
 * The name shown for a seat. `isBot` decides whether it is a bot. A bot gets its persona's name when it has one,
 * else the generic "Bot n". A human keeps their own name even while a bot plays for them.
 */
export function seatName(
  seat: Pick<AdminMatchSeat, "displayName" | "username" | "isBot" | "seat" | "persona">,
  t: Translate,
  locale: Locale = "en",
) {
  if (seat.isBot) {
    return seat.persona ? personaName(seat.persona, locale) : t("Bot {n}", { n: seat.seat + 1 });
  }
  return seat.displayName || seat.username || t("Player");
}

/** A bot character as a line: robot icon, avatar and name. `fallback` is shown when there is no persona. */
export function BotIdentity({ persona, fallback }: { persona: MatchPersona | null; fallback: string }) {
  const { locale } = useLocale();
  return (
    <Space size={6} style={{ lineHeight: 1.5 }}>
      <RobotOutlined style={{ opacity: 0.55 }} />
      {persona ? <Avatar size={22} src={persona.avatarUrl ?? undefined} icon={<RobotOutlined />} /> : null}
      <Text type="secondary">{persona ? personaName(persona, locale) : fallback}</Text>
    </Space>
  );
}

/** One seat as a compact line: robot icon and persona, abandoned mark, score and the winner crown. */
export function SeatLine({ seat, showScore = true }: { seat: AdminMatchSeat; showScore?: boolean }) {
  const t = useT();
  const { locale } = useLocale();
  const winner = seat.placement === 1;
  // Only a true bot seat shows a persona; `persona` may be absent in responses from before personas existed.
  const persona = seat.isBot ? (seat.persona ?? null) : null;
  return (
    <Space size={6} style={{ lineHeight: 1.5 }}>
      {seat.isBot ? <RobotOutlined style={{ opacity: 0.55 }} /> : null}
      {persona ? <Avatar size={22} src={persona.avatarUrl ?? undefined} icon={<RobotOutlined />} /> : null}
      <Text strong={!seat.isBot} type={seat.isBot ? "secondary" : undefined} delete={seat.abandoned}>
        {seatName(seat, t, locale)}
      </Text>
      {seat.abandoned && (
        <Tooltip title={t("Left the match")}>
          <Tag color="warning" bordered={false} style={{ marginInlineEnd: 0, fontSize: 11 }}>
            {t("Left")}
          </Tag>
        </Tooltip>
      )}
      {showScore && seat.finalScore !== null && (
        <Text type="secondary" style={{ fontVariantNumeric: "tabular-nums" }}>
          {recordedScore(seat.finalScore)}
        </Text>
      )}
      {winner && <CrownFilled style={{ color: brand.orange }} />}
    </Space>
  );
}

/** A confirm dialog that asks for a reason (required by the backend for audited actions). */
export function useReasonPrompt() {
  const t = useT();
  const [state, setState] = useState<{
    title: string;
    description?: ReactNode;
    okText: string;
    resolve: (reason: string | null) => void;
  } | null>(null);
  const [form] = Form.useForm<{ reason: string }>();

  const ask = (title: string, okText: string, description?: ReactNode) =>
    new Promise<string | null>((resolve) => {
      form.resetFields();
      setState({ title, okText, description, resolve });
    });

  const modal = (
    <Modal
      open={!!state}
      title={state?.title}
      okText={state?.okText}
      cancelText={t("Cancel")}
      okButtonProps={{ danger: true }}
      destroyOnHidden
      onCancel={() => {
        state?.resolve(null);
        setState(null);
      }}
      onOk={async () => {
        const values = await form.validateFields();
        state?.resolve(values.reason.trim());
        setState(null);
      }}
    >
      {state?.description && <div style={{ marginBottom: 16 }}>{state.description}</div>}
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="reason"
          label={t("Reason")}
          rules={[
            { required: true, whitespace: true, message: t("Enter a reason") },
            { max: 500, message: t("At most 500 characters") },
          ]}
        >
          <Input.TextArea rows={3} maxLength={500} showCount placeholder={t("Written to the audit log")} />
        </Form.Item>
      </Form>
    </Modal>
  );

  return { ask, modal };
}

export function PageHeader({ icon, title, subtitle, extra }: { icon: ReactNode; title: string; subtitle?: string; extra?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 24 }}>
      <Space align="start" size={12}>
        <span style={{ fontSize: 24, marginTop: 4, display: "inline-flex" }}>{icon}</span>
        <div>
          <Typography.Title level={2} style={{ margin: 0 }}>
            {title}
          </Typography.Title>
          {subtitle && <Text type="secondary">{subtitle}</Text>}
        </div>
      </Space>
      {extra}
    </div>
  );
}

export function ShortId({ id }: { id: string }) {
  const t = useT();
  return (
    <Text type="secondary" copyable={{ text: id, tooltips: [t("Copy ID"), t("Copied")] }} style={{ fontSize: 12, fontFamily: "ui-monospace, monospace" }}>
      {id.slice(0, 8)}
    </Text>
  );
}

export function canCancelMatch(match: { status: MatchStatus }) {
  return match.status === "WAITING_FOR_PLAYERS" || match.status === "IN_PROGRESS";
}
