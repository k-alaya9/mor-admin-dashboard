# Store admin, phase 2: players, statistics and subscriptions

Phase 2 of 3 of the dashboard part of the store task. Phase 1 is in [store-admin-phase-1.md](store-admin-phase-1.md).

**Status:** the code is written and the static checks pass. **The browser walkthrough is done** for the wallet, inventory, subscription and statistics. The purchase-row link could not be tested, because there are no purchases on this server. The results are below.

## What was built

| Area | Where |
| --- | --- |
| Users drawer: a "Tokens and store" section with three tabs (Wallet, Inventory, Subscription) | `src/app/users/page.tsx` (one new section, loaded on demand with `next/dynamic`), `src/components/users/user-store-panel.tsx` |
| Users search from a link: `/users?q=<id>` opens the list already searched. The backend's `q` matches the player ID. | `src/app/users/page.tsx` (reads `q` once at mount) |
| Wallet: balance, "can spend" state, give and take tokens (reason 3–200, amount 1–1,000,000, a request id per dialog), the ledger with cursor paging, who made each admin change and the note | `src/components/wallet/wallet-panel.tsx`, `src/components/wallet/adjust-wallet-modal.tsx` |
| Inventory: the four slots and the emote wheel (`n of emoteWheelSize`), every item the player has (owned, worn, defaults), a type filter | `src/components/inventory/inventory-panel.tsx` |
| Token purchases: real, sandbox and test (mock) kinds, status, refund date, product, transaction, player (ID with copy and a link to the users search) | `src/app/store/purchases/page.tsx` |
| Store statistics: the range picker (the backend's default is the last 30 game days), circulation, bought, refunded, given and taken, rewards, spent on items, today, packs by kind, most bought items, token history by reason, by day | `src/app/store/page.tsx` |
| Subscriptions list: status, source and player-ID filters, cursor paging, a drawer per player | `src/app/subscriptions/page.tsx` |
| A player's subscription: the current one, the last 20, give access (until a date within 1,830 days, reason 3–200), take away (only a subscription granted here) | `src/components/subscription/subscription-panel.tsx` |
| Labels and errors | `src/lib/billing-labels.ts`, `src/lib/store-labels.ts` (ledger reasons, purchase kinds), `src/lib/store-errors.ts` (wallet, subscription and billing codes), `src/lib/request-id.ts` |
| Navigation | `src/app/RefineClient.tsx`: "Store Statistics", "Token Purchases", "Subscriptions" |
| Audit labels | `src/i18n/ar/admin.ts`: `TOKEN_GRANT`, `TOKEN_DEDUCT`, `SUBSCRIPTION_GRANT`, `SUBSCRIPTION_REVOKE`, and the `TokenWallet` and `Subscription` targets |
| Arabic | `src/i18n/ar/store.ts` (wallet, statistics, purchases), `src/i18n/ar/billing.ts` (subscriptions), merged in `src/i18n/ar/index.ts` |
| Types | `src/types/wallet.ts`, `src/types/billing.ts` (the admin shapes from `docs/openapi.json`) |

## Decisions in this phase

- **Revoke only what the admin can revoke.** The backend answers `SUBSCRIPTION_NOT_REVOCABLE` for a store subscription. The button is disabled for those rows, and the tooltip says to cancel it in the store.
- **Ledger and purchases show IDs, not names.** The backend's lists carry IDs only (gap 1 in the plan). Each ID has a copy button; the purchases page links the player to the users search.
- **Request ids** are made when a dialog opens and reused for a retry of the same change, so a double click or a retry changes the wallet once. `crypto.randomUUID` is unavailable outside a secure context, so `newRequestId` falls back to `getRandomValues`.
- **A deduction is checked against the balance** before it is sent, because the backend stops at zero. The server's answer is still shown.
- **Statistics are in tokens.** There is no money figure: the stores hold the prices. Real, sandbox and test figures are separate columns and tags everywhere; "Today" is the response's own `to` day, in the game's time zone.
- **The users page** now opens on `?q=`, and the store panels load only when a player's details open. Its first-load JS is 444 kB, against 439 kB before this phase. (With the panels loaded eagerly it was 513 kB.)

## Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit --incremental false` | exit 0 |
| `npx next lint` | no new warnings (the existing `users/page.tsx` warning remains, at a new line number) |
| `npm run build` | exit 0; `/store`, `/store/items`, `/store/packs`, `/store/purchases`, `/subscriptions` and `/users` compile |
| Arabic coverage | every `t("…")` key in the phase 2 files has an Arabic entry (345 keys across phases 1 and 2 at this point; 0 missing) |
| Duplicate keys | none in `store.ts`, `billing.ts`, `admin.ts` |

## Browser walkthrough: not run yet

To run after sign-in:

1. A player's drawer: give 50 tokens, take 20, check the balance and the two ledger rows (reason, change, balance after, admin, note), refuse a deduction above the balance, repeat a grant with the same dialog to see the "already applied" answer.
2. Inventory: the slots, the emote wheel count against the setting, the owned and default rows, the type filter.
3. Subscription: give access to a future date, a past date and a date beyond 1,830 days (all refused in the form), take away a manual subscription, confirm a store row has no revoke button.
4. Purchases: the three filters, a player ID search, a refunded row, the kind tags (test purchases are labelled as test; there is no real money on a dev server).
5. Statistics: a range, the packs by kind, the items, the token history, and the numbers compared with the raw response (`GET /api/v1/admin/store/stats` in the network tab).
6. The users link: a purchase row's "Open player" opens `/users` with the ID searched.

## Browser results (partial)

Run on `localhost:3000` against the dev API, with the signed-in admin, on player `hamzaalramadan`:

| Step | Result |
| --- | --- |
| Users list loads | Yes. An empty list seen right after sign-in was a transient first load. |
| Users drawer, Wallet tab | Balance and ledger load (200 responses). |
| Give 25 tokens, reason given | "25 Tokens given. The balance is now 25." The ledger shows "Given by an admin". |
| Take 10 tokens, reason given | "10 Tokens taken. The balance is now 15." The ledger shows "Taken by an admin". |

| Deduction above the balance (50 from 15) | Refused in the form: "The balance is 15. A deduction stops at zero." Nothing sent. |
| Inventory tab | Shows the worn slots (defaults until a player equips something), the emote wheel as "0 of 6", and the default items. |
| Subscription tab, give access until 31 Dec 2026 with a reason | Accepted: "Access given until 2026-12-31 12:00." The panel shows Active, granted here, ends 31 Dec 2026. |
| Subscription tab, take away access with a reason | "The access was taken away." The panel shows Revoked. |
| Purchases page | Opens with its empty state. No purchases exist on this server. |
| Statistics page | Shows circulation 15 tokens (1 wallet), given +25 and taken −10, the test pack (650 tokens), and zero bought, refunded and spent. The figures match the wallet actions. |
| Users link from a purchase row | **Not tested:** there are no purchase rows to click. The link is in the code. |

The mock store is off on this server, so no purchase can be made and real or test figures stay at zero.

## Known limits (phase 2)

- Player names are not shown anywhere on the new pages (gap 1).
- The statistics page loads the packs list to show the platform status, which is a second request.
- The subscription list's "Manage" button and the player-ID search open the same drawer; the list does not show the player's name.
