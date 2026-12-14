"use client";

import { Space, Tag, Tooltip, Typography } from "antd";
import { useT } from "@i18n";
import { parseCard, SUIT_SYMBOL, type CardId, type Meld, type MorRules, meldStatus, sortCards } from "@/lib/mor";
import { recordedScore } from "@/lib/points";

const { Text } = Typography;

/** One card as a small chip: rank and suit, red for hearts and diamonds; a joker is "JK". A wild has a dashed edge. */
export function CardChip({ card, wild = false, title }: { card: CardId; wild?: boolean; title?: string }) {
  const face = parseCard(card);
  const red = face.suit === "H" || face.suit === "D";
  const chip = (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        padding: "1px 6px",
        borderRadius: 6,
        background: face.joker ? "#F3ECFA" : "#FBF7EE",
        color: face.joker ? "#6B3FA0" : red ? "#C2332C" : "#1C1C1C",
        border: wild ? "1px dashed #B8860B" : "1px solid #E2D8C3",
        fontWeight: 700,
        fontSize: 13,
        lineHeight: "20px",
        direction: "ltr",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {face.joker ? "JK" : face.rank}
      {face.suit ? SUIT_SYMBOL[face.suit] : null}
      {face.suit ? "︎" : null}
    </span>
  );
  return title ? <Tooltip title={title}>{chip}</Tooltip> : chip;
}

/** Cards in a row. `sorted` sorts them like a hand; otherwise they keep their order (a pile, a meld). */
export function CardRow({ cards, sorted = false, empty }: { cards: CardId[]; sorted?: boolean; empty?: string }) {
  const t = useT();
  if (!cards?.length) return <Text type="secondary">{empty ?? t("No cards")}</Text>;
  const list = sorted ? sortCards(cards) : cards;
  return (
    <span style={{ display: "flex", flexWrap: "wrap", gap: 4, direction: "ltr" }}>
      {list.map((c, i) => (
        <CardChip key={`${c}-${i}`} card={c} />
      ))}
    </span>
  );
}

const RUN_POSITION_NAMES = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];

/** A meld on the table: what it is, its cards (wilds dashed, with the card they stand for), and whether it is a project. */
export function MeldLine({ meld, rules }: { meld: Meld; rules?: MorRules }) {
  const t = useT();
  const status = meldStatus(meld, rules);
  const label =
    meld.kind === "RUN"
      ? t("Run {suit}", { suit: meld.suit ? SUIT_SYMBOL[meld.suit] : "" })
      : t("Set of {rank}", { rank: meld.rank ?? "" });
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <Tag style={{ marginInlineEnd: 0, minWidth: 74, textAlign: "center" }}>{label}</Tag>
      <span style={{ display: "flex", flexWrap: "wrap", gap: 4, direction: "ltr" }}>
        {meld.cards.map((c) => (
          <CardChip
            key={c.card}
            card={c.card}
            wild={c.wild}
            title={
              c.wild
                ? c.at !== null
                  ? t("Wild, stands for {rank}", { rank: RUN_POSITION_NAMES[c.at] ?? String(c.at) })
                  : t("Wild")
                : undefined
            }
          />
        ))}
      </span>
      <Space size={4} wrap>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {t("{n} cards", { n: meld.cards.length })}
        </Text>
        {status?.burned && (
          <Tag color="volcano" bordered={false} style={{ marginInlineEnd: 0 }}>
            {t("Burned")}
          </Tag>
        )}
        {status?.project && (
          <Tag color={status.cleanProject ? "green" : "gold"} bordered={false} style={{ marginInlineEnd: 0 }}>
            {status.cleanProject ? t("Clean project") : t("Project")} · {recordedScore(status.projectValue)}
          </Tag>
        )}
      </Space>
    </div>
  );
}
