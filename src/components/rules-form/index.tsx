"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Card, Col, Collapse, Input, InputNumber, Row, Select, Space, Switch, Tag, Typography } from "antd";
import { UndoOutlined } from "@ant-design/icons";
import { useT, type TranslateVars } from "@i18n";
import { RANKS, type MorMode, type MorRules, type Rank } from "@/lib/mor";
import { recordedScore } from "@/lib/points";

const { Text } = Typography;

type Translate = (key: string, vars?: TranslateVars) => string;

/** The settings that hold a mode's rules (`game.rulesSyrian`, `game.rulesRussian`), and the mode of each. */
export const RULES_SETTINGS: Record<string, MorMode> = {
  "game.rulesSyrian": "SYRIAN",
  "game.rulesRussian": "RUSSIAN",
};
const SEATS: Record<MorMode, number> = { SYRIAN: 4, RUSSIAN: 2 };

/** A 2 is a wild wherever it is not at its own spot of a run, so it can never form a set. */
const SET_RANKS: readonly Rank[] = RANKS.filter((r) => r !== "2");

type NumberPath =
  | "handSize"
  | "morCount"
  | "morSize"
  | "decks"
  | "jokers"
  | "winAt"
  | "winMargin"
  | "closingCleanProjects"
  | "minMeld"
  | "minProject"
  | "maxWildsUnburned"
  | "closeBonus"
  | "noMorPenalty"
  | "firstTurnDraws"
  | "projectValues.aceToAceClean"
  | "projectValues.cleanSet"
  | "projectValues.cleanRun"
  | "projectValues.setOneWild"
  | "projectValues.runOneWild"
  | "cardValues.low"
  | "cardValues.high"
  | "cardValues.wild"
  | "cardValues.ace";

type NumberField = {
  path: NumberPath;
  label: string;
  help: string;
  min: number | ((rules: MorRules) => number);
  max: number;
  /** In spoken points: the form also shows the recorded score (a tenth). */
  points?: boolean;
};

/**
 * Every number of `MorRules`, grouped as an admin thinks of them. The bounds are the backend's: the settings schema
 * (`settings.registry.ts`) narrowed by the engine's own check (`assertValidRules`), so a value the form accepts is
 * one the server accepts, except for the deal check below, which the form also runs.
 */
const NUMBER_GROUPS: { title: string; fields: NumberField[] }[] = [
  {
    title: "Cards and the deal",
    fields: [
      { path: "decks", label: "Decks", help: "Standard 52-card decks in the game.", min: 1, max: 4 },
      { path: "jokers", label: "Jokers", help: "Jokers added to the decks.", min: 0, max: 8 },
      { path: "handSize", label: "Cards per hand", help: "Cards dealt to each player.", min: 1, max: 30 },
      { path: "morCount", label: "Number of mors", help: "The side piles. A team takes one at most.", min: 0, max: 2 },
      { path: "morSize", label: "Cards per mor", help: "Cards in each mor.", min: 1, max: 30 },
      {
        path: "firstTurnDraws",
        label: "First player's draws",
        help: "How many stock cards the first player may look at before keeping one.",
        min: 1,
        max: 2,
      },
    ],
  },
  {
    title: "Winning",
    fields: [
      { path: "winAt", label: "Winning score", help: "A team wins once its total reaches this.", min: 10, max: 100_000, points: true },
      {
        path: "winMargin",
        label: "Winning margin",
        help: "…and leads the other team by at least this. A smaller lead is a tie and play goes on.",
        min: 1,
        max: 10_000,
        points: true,
      },
    ],
  },
  {
    title: "Melds and closing",
    fields: [
      { path: "minMeld", label: "Smallest meld", help: "The fewest cards of a meld.", min: 3, max: 14 },
      { path: "minProject", label: "Smallest project", help: "The fewest cards of a project. At least the smallest meld.", min: (r) => r.minMeld, max: 14 },
      {
        path: "maxWildsUnburned",
        label: "Wilds before a meld burns",
        help: "A meld with more wilds than this is burned and scores no project.",
        min: 0,
        max: 10,
      },
      {
        path: "closingCleanProjects",
        label: "Clean projects to close",
        help: "The clean projects (no wild) a team needs before it may close.",
        min: 0,
        max: 10,
      },
    ],
  },
  {
    title: "Project values",
    fields: [
      { path: "projectValues.aceToAceClean", label: "Clean ace to ace", help: "A-2-…-K-A with no wild.", min: 0, max: 10_000, points: true },
      { path: "projectValues.cleanSet", label: "Clean set", help: "A set of a project's size, no wild.", min: 0, max: 10_000, points: true },
      { path: "projectValues.cleanRun", label: "Clean run", help: "A run of a project's size, no wild.", min: 0, max: 10_000, points: true },
      { path: "projectValues.setOneWild", label: "Set with a wild", help: "A set of a project's size with one wild.", min: 0, max: 10_000, points: true },
      { path: "projectValues.runOneWild", label: "Run with a wild", help: "A run of a project's size with one wild, ace to ace included.", min: 0, max: 10_000, points: true },
    ],
  },
  {
    title: "Scoring a round",
    fields: [
      { path: "closeBonus", label: "Closing bonus", help: "Earned by the team that closes.", min: 0, max: 10_000, points: true },
      { path: "noMorPenalty", label: "No-mor penalty", help: "Paid by a team that never took a mor.", min: 0, max: 10_000, points: true },
      { path: "cardValues.low", label: "Card 3 to 7", help: "On the table it counts for the team; left in a hand, against it.", min: 0, max: 1000, points: true },
      { path: "cardValues.high", label: "Card 8 to king", help: "On the table it counts for the team; left in a hand, against it.", min: 0, max: 1000, points: true },
      { path: "cardValues.wild", label: "Wild (2 or joker)", help: "On the table it counts for the team; left in a hand, against it.", min: 0, max: 1000, points: true },
      { path: "cardValues.ace", label: "Ace", help: "On the table it counts for the team; left in a hand, against it.", min: 0, max: 1000, points: true },
    ],
  },
];

function read(rules: MorRules, path: NumberPath): number {
  const [head, tail] = path.split(".") as [keyof MorRules, string | undefined];
  const value = rules[head];
  return tail ? (value as unknown as Record<string, number>)[tail] : (value as number);
}

function write(rules: MorRules, path: NumberPath, value: number): MorRules {
  const [head, tail] = path.split(".") as [keyof MorRules, string | undefined];
  if (!tail) return { ...rules, [head]: value };
  return { ...rules, [head]: { ...(rules[head] as object), [tail]: value } };
}

/** The deck, what the deal takes, and what is left in the stock. */
export function dealOf(rules: MorRules, mode: MorMode) {
  const deck = 52 * rules.decks + rules.jokers;
  const dealt = SEATS[mode] * rules.handSize + rules.morCount * rules.morSize;
  return { deck, dealt, stock: deck - dealt };
}

/**
 * Every problem with these rules, as the backend would find them (settings schema and `assertValidRules`).
 * Empty when they can be saved.
 */
export function rulesProblems(rules: MorRules, mode: MorMode, t: Translate): string[] {
  const problems: string[] = [];
  for (const group of NUMBER_GROUPS) {
    for (const field of group.fields) {
      const value = read(rules, field.path);
      const min = typeof field.min === "function" ? field.min(rules) : field.min;
      if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > field.max) {
        problems.push(t("{field} must be a whole number from {min} to {max}.", { field: t(field.label), min, max: field.max }));
      }
    }
  }
  if (typeof rules.projectsNeedClosingCondition !== "boolean") {
    problems.push(t("Choose whether projects need the closing condition."));
  }
  const ranks = rules.setRanks ?? [];
  if (new Set(ranks).size !== ranks.length || ranks.some((r) => !SET_RANKS.includes(r))) {
    problems.push(t("The set ranks hold an invalid or repeated rank."));
  }
  const deal = dealOf(rules, mode);
  if (problems.length === 0 && deal.stock < rules.firstTurnDraws) {
    problems.push(
      t("The deal needs {need} cards and the deck has {deck}: lower the hand or mor sizes, or add a deck.", {
        need: deal.dealt + rules.firstTurnDraws,
        deck: deal.deck,
      }),
    );
  }
  return problems;
}

/**
 * The form for one mode's rules. Every value is a labelled field with its bounds; points show the recorded score
 * next to them. The JSON stays available under "Advanced" for copying rules between modes.
 */
export function RulesForm({
  mode,
  value,
  defaults,
  onChange,
}: {
  mode: MorMode;
  value: MorRules;
  defaults: MorRules;
  onChange: (next: MorRules) => void;
}) {
  const t = useT();
  const [jsonText, setJsonText] = useState(() => JSON.stringify(value, null, 2));
  const [jsonError, setJsonError] = useState("");

  useEffect(() => {
    setJsonText(JSON.stringify(value, null, 2));
  }, [value]);

  const problems = rulesProblems(value, mode, t);
  const deal = dealOf(value, mode);

  const numberInput = (field: NumberField) => {
    const current = read(value, field.path);
    const fallback = read(defaults, field.path);
    const min = typeof field.min === "function" ? field.min(value) : field.min;
    return (
      <Col xs={24} sm={12} lg={8} key={field.path}>
        <Space direction="vertical" size={2} style={{ width: "100%" }}>
          <Space size={6} wrap>
            <Text strong>{t(field.label)}</Text>
            {current !== fallback && (
              <Tag bordered={false} style={{ marginInlineEnd: 0, fontSize: 11 }}>
                {t("Default: {value}", { value: fallback })}
              </Tag>
            )}
          </Space>
          <InputNumber
            style={{ width: "100%" }}
            value={current}
            min={min}
            max={field.max}
            precision={0}
            status={typeof current !== "number" || current < min || current > field.max ? "error" : undefined}
            onChange={(next) => onChange(write(value, field.path, typeof next === "number" ? next : min))}
            aria-label={t(field.label)}
          />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t(field.help)}
            {field.points && typeof current === "number" && (
              <> {t("({value} in the score)", { value: recordedScore(current) })}</>
            )}
          </Text>
        </Space>
      </Col>
    );
  };

  const applyJson = () => {
    try {
      const parsed = JSON.parse(jsonText) as MorRules;
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("not an object");
      setJsonError("");
      onChange(parsed);
    } catch {
      setJsonError(t("Invalid JSON. Please correct it before saving."));
    }
  };

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      <Space wrap>
        <Text type="secondary">
          {t("Points are spoken points: the score players see is a tenth (3510 is 351).")}
        </Text>
        <Button size="small" icon={<UndoOutlined />} onClick={() => onChange(structuredClone(defaults))}>
          {t("Reset to defaults")}
        </Button>
      </Space>

      {NUMBER_GROUPS.map((group) => (
        <Card key={group.title} size="small" type="inner" title={t(group.title)}>
          <Row gutter={[16, 16]}>
            {group.fields.map(numberInput)}
            {group.title === "Cards and the deal" && (
              <Col xs={24}>
                <Text type={deal.stock < value.firstTurnDraws ? "danger" : "secondary"}>
                  {t("Deck: {deck} cards. Dealt to hands and mors: {dealt}. Left in the stock: {stock}.", deal)}
                </Text>
              </Col>
            )}
            {group.title === "Melds and closing" && (
              <>
                <Col xs={24} sm={12} lg={8}>
                  <Space direction="vertical" size={2} style={{ width: "100%" }}>
                    <Text strong>{t("Ranks that may form sets")}</Text>
                    <Select<Rank[]>
                      mode="multiple"
                      style={{ width: "100%" }}
                      value={value.setRanks}
                      options={SET_RANKS.map((r) => ({ label: r, value: r }))}
                      onChange={(next) => onChange({ ...value, setRanks: RANKS.filter((r) => next.includes(r)) })}
                      aria-label={t("Ranks that may form sets")}
                    />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {t("Cards of one rank. Runs are open to every rank. A 2 cannot form a set.")}
                    </Text>
                  </Space>
                </Col>
                <Col xs={24} sm={12} lg={8}>
                  <Space direction="vertical" size={2} style={{ width: "100%" }}>
                    <Text strong>{t("Projects need the closing condition")}</Text>
                    <Switch
                      checked={value.projectsNeedClosingCondition}
                      onChange={(checked) => onChange({ ...value, projectsNeedClosingCondition: checked })}
                      aria-label={t("Projects need the closing condition")}
                    />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {t("When on, a team scores its projects at the end of a round only if it holds the clean projects needed to close.")}
                    </Text>
                  </Space>
                </Col>
              </>
            )}
          </Row>
        </Card>
      ))}

      {problems.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t("These rules cannot be saved yet")}
          description={
            <ul style={{ margin: 0, paddingInlineStart: 18 }}>
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          }
        />
      )}

      <Collapse
        size="small"
        items={[
          {
            key: "json",
            label: t("Advanced: the rules as JSON"),
            children: (
              <Space direction="vertical" style={{ width: "100%" }}>
                <Input.TextArea
                  rows={10}
                  value={jsonText}
                  onChange={(event) => setJsonText(event.target.value)}
                  spellCheck={false}
                  style={{ fontFamily: "ui-monospace, monospace", direction: "ltr" }}
                />
                {jsonError && <Text type="danger">{jsonError}</Text>}
                <Button onClick={applyJson}>{t("Apply JSON to the form")}</Button>
              </Space>
            ),
          },
        ]}
      />
    </Space>
  );
}
