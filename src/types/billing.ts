/** Subscriptions as an admin sees them (`AdminSubscriptionDto` and the grant and revoke bodies in `docs/openapi.json`). */

export type SubscriptionPlatform = "APPLE" | "GOOGLE" | "MANUAL";

export type SubscriptionStatus =
  | "ACTIVE"
  | "IN_GRACE"
  | "ON_HOLD"
  | "EXPIRED"
  | "CANCELED_ACTIVE"
  | "REVOKED"
  | "REFUNDED";

export const SUBSCRIPTION_STATUSES: readonly SubscriptionStatus[] = [
  "ACTIVE",
  "IN_GRACE",
  "ON_HOLD",
  "EXPIRED",
  "CANCELED_ACTIVE",
  "REVOKED",
  "REFUNDED",
];

export type AdminSubscription = {
  id: string;
  userId: string;
  platform: SubscriptionPlatform;
  productId: string;
  /** The store's own id for the subscription (Apple original transaction, Google purchase token). Null for a manual one. */
  storeId: string | null;
  status: SubscriptionStatus;
  recordedStatus: SubscriptionStatus;
  currentPeriodEnd: string;
  autoRenew: boolean;
  environment: "SANDBOX" | "PRODUCTION";
  note: string | null;
  /** The admin who granted a manual subscription. An ID: names are not in the list. */
  grantedById: string | null;
  lastVerifiedAt: string | null;
  createdAt: string;
};

export type AdminSubscriptionPage = {
  items: AdminSubscription[];
  nextCursor: string | null;
};

export type AdminUserSubscriptions = {
  current: AdminSubscription | null;
  /** The last 20 subscriptions of the player, newest first. */
  history: AdminSubscription[];
};

export type GrantSubscriptionBody = {
  /** ISO 8601. In the future, at most 1,830 days away. */
  until: string;
  reason: string;
};

export type RevokeSubscriptionBody = {
  reason: string;
};
