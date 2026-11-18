"use client";

import { Space, Tabs, Typography } from "antd";
import { useT } from "@i18n";
import { InventoryPanel } from "@components/inventory/inventory-panel";
import { SubscriptionPanel } from "@components/subscription/subscription-panel";
import { WalletPanel } from "@components/wallet/wallet-panel";

const { Title } = Typography;

/** The player's tokens, inventory and subscription, for the user details drawer. */
export function UserStorePanel({ userId }: { userId: string }) {
  const t = useT();
  return (
    <Space direction="vertical" size={12} style={{ width: "100%" }}>
      <Title level={5} style={{ margin: 0 }}>
        {t("Tokens and store")}
      </Title>
      <Tabs
        items={[
          { key: "wallet", label: t("Wallet"), children: <WalletPanel key={userId} userId={userId} /> },
          { key: "inventory", label: t("Inventory"), children: <InventoryPanel key={userId} userId={userId} /> },
          { key: "subscription", label: t("Subscription"), children: <SubscriptionPanel key={userId} userId={userId} /> },
        ]}
      />
    </Space>
  );
}
