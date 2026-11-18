"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, Col, Row, Space, Statistic, Table, Tag, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { MinusCircleOutlined, PlusCircleOutlined, ReloadOutlined } from "@ant-design/icons";
import { api } from "@/lib/api";
import { LEDGER_REASON_COLOR, ledgerReasonLabel } from "@/lib/store-labels";
import { storeErrorMessage } from "@/lib/store-errors";
import { useCurrencyName } from "@/lib/use-currency-name";
import { useFormat, useT } from "@i18n";
import { ShortId } from "@components/admin-ui";
import type { AdminLedgerEntry, AdminLedgerPage, AdminWallet } from "@/types/wallet";
import { AdjustWalletModal } from "./adjust-wallet-modal";

const { Text, Title } = Typography;

const PAGE_SIZE = 20;

/**
 * A player's tokens: the balance, the admin's grant and deduction, and the ledger, newest first. The ledger shows
 * who made each admin change and the admin's note; the player's own history does not.
 */
export function WalletPanel({ userId }: { userId: string }) {
  const t = useT();
  const { dateTime } = useFormat();
  const currencyName = useCurrencyName();

  const [wallet, setWallet] = useState<AdminWallet | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);

  const [entries, setEntries] = useState<AdminLedgerEntry[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerError, setLedgerError] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [previousCursors, setPreviousCursors] = useState<(string | null)[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const [adjust, setAdjust] = useState<"grant" | "deduct" | null>(null);

  const loadWallet = useCallback(async () => {
    setWalletError(null);
    try {
      const { data } = await api.get<AdminWallet>(`/api/v1/admin/users/${encodeURIComponent(userId)}/wallet`);
      setWallet(data);
    } catch (error) {
      setWalletError(storeErrorMessage(error, t));
    }
  }, [userId, t]);

  const fetchLedger = useCallback(
    async (from: string | null) => {
      setLedgerLoading(true);
      setLedgerError(null);
      try {
        const params: Record<string, string | number> = { limit: PAGE_SIZE };
        if (from) params.cursor = from;
        const { data } = await api.get<AdminLedgerPage>(
          `/api/v1/admin/users/${encodeURIComponent(userId)}/wallet/ledger`,
          { params },
        );
        setEntries(data.items ?? []);
        setNextCursor(data.nextCursor ?? null);
      } catch (error) {
        setLedgerError(storeErrorMessage(error, t));
      } finally {
        setLedgerLoading(false);
      }
    },
    [userId, t],
  );

  useEffect(() => {
    void loadWallet();
  }, [loadWallet]);

  useEffect(() => {
    void fetchLedger(cursor);
  }, [fetchLedger, cursor]);

  /** After a change: the balance again, and the ledger from its newest entry. */
  const refreshAfterChange = () => {
    void loadWallet();
    setPreviousCursors([]);
    if (cursor === null) {
      void fetchLedger(null);
    } else {
      setCursor(null);
    }
  };

  const columns: TableColumnsType<AdminLedgerEntry> = [
    {
      title: t("Date"),
      dataIndex: "createdAt",
      key: "createdAt",
      width: 170,
      render: (value: string) => <Text style={{ fontSize: 12 }}>{dateTime(value)}</Text>,
    },
    {
      title: t("Reason"),
      dataIndex: "reason",
      key: "reason",
      render: (reason: AdminLedgerEntry["reason"]) => (
        <Tag color={LEDGER_REASON_COLOR[reason]} style={{ marginInlineEnd: 0 }}>
          {ledgerReasonLabel(reason, t)}
        </Tag>
      ),
    },
    {
      title: t("Change"),
      dataIndex: "delta",
      key: "delta",
      width: 110,
      render: (value: number) => (
        <Text strong style={{ color: value > 0 ? "#4CC38A" : "#E5675F", fontVariantNumeric: "tabular-nums" }}>
          {value > 0 ? `+${value}` : value}
        </Text>
      ),
    },
    {
      title: t("Balance after"),
      dataIndex: "balanceAfter",
      key: "balanceAfter",
      width: 120,
      render: (value: number) => <Text style={{ fontVariantNumeric: "tabular-nums" }}>{value}</Text>,
    },
    {
      title: t("Reference"),
      key: "reference",
      render: (_, entry) =>
        entry.referenceId ? (
          <Space size={4} wrap>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {entry.referenceType}
            </Text>
            <ShortId id={entry.referenceId} />
          </Space>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: t("Admin"),
      key: "actor",
      width: 110,
      render: (_, entry) => (entry.actorId ? <ShortId id={entry.actorId} /> : <Text type="secondary">{t("System")}</Text>),
    },
    {
      title: t("Note"),
      dataIndex: "note",
      key: "note",
      render: (value: string | null) => (value ? <Text>{value}</Text> : <Text type="secondary">—</Text>),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      {walletError && (
        <Alert
          type="error"
          showIcon
          message={t("Could not load the wallet.")}
          description={walletError}
          action={
            <Button size="small" onClick={() => void loadWallet()}>
              {t("Try again")}
            </Button>
          }
        />
      )}

      <Row gutter={[12, 12]} align="middle">
        <Col xs={24} sm={12}>
          <Card size="small">
            <Statistic
              title={t("Balance")}
              value={wallet?.balance ?? 0}
              suffix={currencyName}
              loading={!wallet && !walletError}
              valueStyle={{ fontVariantNumeric: "tabular-nums" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12}>
          {wallet && (
            <Tag color={wallet.canSpend ? "success" : "warning"} style={{ marginInlineEnd: 0 }}>
              {wallet.canSpend ? t("Can spend") : t("Spending waits")}
            </Tag>
          )}
        </Col>
      </Row>

      {wallet && !wallet.canSpend && (
        <Alert
          type="warning"
          showIcon
          message={t("The balance is below zero, so this player cannot spend tokens.")}
          description={t("A refund can take the balance below zero. Spending is possible again once grants or rewards bring it back to zero.")}
        />
      )}

      <Space wrap>
        <Button type="primary" icon={<PlusCircleOutlined />} disabled={!wallet} onClick={() => setAdjust("grant")}>
          {t("Give tokens")}
        </Button>
        <Button
          danger
          icon={<MinusCircleOutlined />}
          disabled={!wallet || wallet.balance <= 0}
          onClick={() => setAdjust("deduct")}
        >
          {t("Take tokens")}
        </Button>
        <Button icon={<ReloadOutlined />} onClick={refreshAfterChange}>
          {t("Refresh")}
        </Button>
      </Space>

      <Title level={5} style={{ margin: 0 }}>
        {t("Token history")}
      </Title>

      {ledgerError && (
        <Alert type="error" showIcon message={t("Could not load the token history.")} description={ledgerError} />
      )}

      <Table<AdminLedgerEntry>
        rowKey="id"
        size="small"
        columns={columns}
        dataSource={entries}
        loading={ledgerLoading}
        pagination={false}
        scroll={{ x: 900 }}
        locale={{ emptyText: t("No token changes yet.") }}
      />

      <Space style={{ justifyContent: "flex-end", width: "100%" }}>
        <Button
          size="small"
          disabled={previousCursors.length === 0 || ledgerLoading}
          onClick={() => {
            const previous = previousCursors[previousCursors.length - 1];
            setPreviousCursors((list) => list.slice(0, -1));
            setCursor(previous ?? null);
          }}
        >
          {t("Previous")}
        </Button>
        <Button
          size="small"
          type="primary"
          disabled={!nextCursor || ledgerLoading}
          onClick={() => {
            setPreviousCursors((list) => [...list, cursor]);
            setCursor(nextCursor);
          }}
        >
          {t("Next")}
        </Button>
      </Space>

      <AdjustWalletModal
        open={adjust !== null}
        mode={adjust ?? "grant"}
        userId={userId}
        balance={wallet?.balance ?? 0}
        onClose={() => setAdjust(null)}
        onDone={refreshAfterChange}
      />
    </Space>
  );
}
