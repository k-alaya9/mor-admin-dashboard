# Store admin, phase 3: settings, Arabic, final checks and closing report

Phase 3 of 3 of the dashboard part of the store task. Phase 1 is in [store-admin-phase-1.md](store-admin-phase-1.md) and phase 2 in [store-admin-phase-2.md](store-admin-phase-2.md).

**In one sentence:** every store and billing screen the brief asks for is built and passes the type check, lint and production build; the browser walkthrough has run for most of the three phases (results below). Three things were not covered: a real purchase row and its user link (the mock store is off on this server), the animated WebP emote path, and real Apple or Google purchases. Nothing here was run against Apple or Google, and no real money appears anywhere.

## What phase 3 added

- **Settings page** (`src/app/settings/page.tsx`):
  - a `Store` group for the `store.*` settings (it was missing from the group map);
  - `store.currencyName` is edited as two fields, Arabic and English, each 1–30 characters, instead of a raw JSON editor. Saving it clears the cached currency name, so the labels update;
  - Arabic labels for the six `store.*` settings (`setting.store.*` in `src/i18n/ar/store.ts`), and the `Billing` group heading (`src/i18n/ar/billing.ts`).
- **Arabic:** every `t("…")` key in the store, wallet, subscription and settings files has an Arabic entry. The check is a script over the source (the count is in the checks table below). Test-only English (the fixtures) is not in the app.
- **Error messages:** the store and billing codes the admin screens can receive now have translated messages (`src/lib/store-errors.ts`): `STORE_ASSET_REQUIRED`, `STORE_ITEM_SKU_TAKEN`, `STORE_ITEM_NOT_FOUND`, `STORE_ASSET_INVALID` (with its reason), `TOKEN_PACK_PRODUCT_TAKEN`, `TOKEN_PACK_NOT_FOUND`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `INSUFFICIENT_ROLE`, `INSUFFICIENT_TOKENS`, `IDEMPOTENCY_CONFLICT`, `USER_NOT_FOUND`, `SUBSCRIPTION_ALREADY_ACTIVE`, `SUBSCRIPTION_NOT_REVOCABLE`, `SUBSCRIPTION_NOT_FOUND`, `BILLING_STORE_NOT_CONFIGURED`, and HTTP 413, 415, 429 and 403. Any other code shows the backend's message.
- **Permissions:** every store, wallet and subscription route in the backend allows `ADMIN` and `SUPER_ADMIN` only, the same roles the dashboard's sign-in already admits. Nothing is gated more finely, so no role check was added to the pages. A 403 (`INSUFFICIENT_ROLE`) shows its own message, and a 401 is handled by the existing interceptor in `src/lib/api.ts`.
- **States:** every list and panel has a loading state, an empty state with a sentence that says what to do, and an error state with a retry. The forms show the server's field messages next to the field.

## Checks

| Check | Command | Result |
| --- | --- | --- |
| Types | `npx tsc --noEmit --incremental false` | exit 0 |
| Lint | `npx next lint` | no new warnings; the existing `users/page.tsx` `exhaustive-deps` warning remains |
| Build | `npm run build` | exit 0 (run twice: after phase 2, and after the lazy users panel). Google Fonts timed out in the sandbox and the fallback font was used, as in phase 1. |
| Arabic coverage | script over `src/app/store`, `src/app/subscriptions`, `src/app/settings`, `src/components/{store,wallet,inventory,subscription,users}`, `src/lib/*` (the new files) | 345 keys in the phase 2 set plus the settings additions; 0 missing |
| Duplicate keys | script over `src/i18n/ar/store.ts`, `billing.ts`, `admin.ts` | none |
| Backend contract | SHA-256 of `trix-back-end/docs/openapi.json` against `docs/openapi.json` | the same (`4660f5e8…`); the file is in backend commit `e170efd` |

## Browser results (phase 3)

Run on `localhost:3000` with the signed-in admin, against the dev API:

| Check | Result |
| --- | --- |
| Settings: the `store` group and its settings | The "Store" heading appears, and the currency card has two fields (Arabic and English). |
| Currency name saved | "store.currencyName updated successfully.", then restored to "Tokens". |
| Currency name with an empty English field | "Enter the currency name in both languages." Nothing saved. |
| Arabic mode on the statistics page | The labels and figures are in Arabic. The one English word left is inside the Arabic "Sandbox" label. |
| Dark and light modes | The page background and table header change as the theme does (light `#F3F5F2`, dark `#0A1310`). |
| 375 px width | No horizontal page scroll on the statistics and items pages. Wide tables scroll inside their own container. |

The pane's width would not stay at 375 px for every page, so that check is a sample, not a full pass.

## Not verified in this run

- **The purchase-row link** to the user, and a real purchase in the purchases and statistics pages. Both need a mock or store purchase, and the mock store is off on this server.
- **Arabic on every page.** Only the statistics page and the items list were checked in Arabic.
- **Real Apple or Google purchases, real refunds, real revenue.** These need the store credentials. The purchases and statistics screens are checked against mock data only.
- **Mock purchases** appear only if the dev server has `STORE_MOCK_ENABLED` on. The mock route answers on the running API (401 without a token, so the route exists).
- **Animated WebP emotes** are not in the generated fixtures; only a Lottie emote is. The WebP path is checked by code reading and by the server.

## Commands run

- `npx tsc --noEmit --incremental false`
- `npx next lint`
- `npm run build` (twice)
- `npm install lottie-web@^5.13.0` (the one new dependency, approved)
- `npm run api:types` (after pointing the script at `docs/openapi.json`)
- Scripts in the session's scratchpad (not in the repository): the translation-key extractor, the missing-key check, the duplicate-key check, and the fixture generator for the test assets
- `preview_start` for the `dev` server (`npm run dev` on port 3000), used for a first look at `/store/items`; the page was then signed out

## Changes outside the new store screens

- `package.json`: the `api:types` script points at `docs/openapi.json`; `lottie-web` is added. `package-lock.json` changed with it.
- `docs/swagger.json` is removed (stale); `docs/openapi.json` is added (copied from the backend).
- `src/types/api.ts` is regenerated from the backend's document (not imported by any page).
- `src/app/RefineClient.tsx`: the store and subscription navigation entries, and their icons.
- `src/app/users/page.tsx`: the `?q=` start, and the lazy "Tokens and store" section in the details drawer.
- `src/app/settings/page.tsx`: the store group, the currency name editor, and the currency save path.
- `src/i18n/ar/admin.ts` and `src/i18n/ar/index.ts`: the audit labels and the new dictionaries.

## Open product decisions (for the owner)

These are shown in the screens as they are; the dashboard does not decide them.

1. **A refund below zero.** A refund can take a wallet below zero, and spending then waits. The dashboard shows "spending waits" with the reason. The backend's proposal is approved for phase A; a different rule would change the wallet screen's wording.
2. **A pack's numbers change.** The dashboard warns that new numbers apply to purchases reported from now on. Whether a changed pack should get a new product ID instead is still open (store-phase-5's question).
3. **Player names.** The purchases, subscriptions and ledger show IDs. Names would need a backend change (a Part A follow-up).
4. **Sale status by the requesting account.** `forSale` depends on the admin's own account, so the items list does not use it. A product decision would be needed to show a sale status from the server.

## Test data

Nothing has been created in the local dev database yet. The browser walkthrough will create items, packs, grants and mock purchases there, with SKUs and names that start with `test.`, and this report will list them afterwards. Nothing is committed and nothing is pushed.
