# Store admin, phase 1: contract, catalogue and token packs

Part B of the store task (the admin dashboard), phase 1 of 3. The plan was approved before any file was changed. Phase 2 (players, statistics, subscriptions) and phase 3 (settings, Arabic, final checks) have their own reports.

**Status:** the code is written and the static checks pass. **The browser walkthrough has not run yet**: the dashboard's session in the built-in browser had expired, so it sits on the sign-in page, and signing in is the user's step. The results will be added to this report after that pass.

## Contract

- The backend's OpenAPI document is copied to `docs/openapi.json` (134 paths, 178 schemas). Its SHA-256 is `4660f5e88c4a58fd556a8bb54ae3adf5e932c73dadb734fb98b0dd30963b2a11`, the same as the backend's working-tree file.
- The backend commit that holds this document is `e170efd` (store phase 5). It was untracked when the inspection started and is committed now. The backend was not changed.
- The stale `docs/swagger.json` (80 paths, no store routes) is removed. `npm run api:types` reads `docs/openapi.json` now, and `src/types/api.ts` was regenerated from it (7,969 lines). Nothing imports that file; the pages use the hand-written types in `src/types/`, as `admin.ts` does.

## What was built

| Area | Files |
| --- | --- |
| Types | `src/types/store.ts` (items, packs, platforms), `src/types/wallet.ts` and `src/types/billing.ts` (phase 2) |
| Limits and rules | `src/lib/store-limits.ts`: the SKU, price and colour rules; the asset rules per type (format, bytes, pixels, card cell, Lottie duration); the preview picture rule. It mirrors `item-rules.ts` and `asset-processor.ts` in the backend. The server still decides. |
| Errors | `src/lib/store-errors.ts`: translated messages for the store codes; any other code falls back to the backend's message |
| Labels | `src/lib/store-labels.ts`, `src/lib/use-currency-name.ts` (the currency name from `store.currencyName`) |
| Item preview | `src/components/store/item-preview.tsx`: a table is its colours and texture; a card back is the picture; a card face is four cards cut from the sprite sheet with the measured cell size; an avatar frame is the frame over a sample avatar with `insetPercent`; an emote is its Lottie animation (`lottie-web`, loaded only for a Lottie emote) or its animated WebP |
| Item form | `src/components/store/item-form-modal.tsx`: SKU and type (fixed after creation), default flag (fixed), names, descriptions, price, sort order, sale window, enabled, the per-type settings, the asset and the preview picture. The preview updates as the form changes. |
| Items page | `src/app/store/items/page.tsx`: type, on/off and search filters, cursor paging, the on/off switch in the table, the edit dialog |
| Packs | `src/components/store/pack-form-modal.tsx`, `src/components/store/platform-status.tsx` (which stores this server verifies), `src/app/store/packs/page.tsx` |
| Navigation | `src/app/RefineClient.tsx`: "Store Items" and "Token Packs" (phase 2 adds the other store entries) |
| Audit labels | `src/i18n/ar/admin.ts`: `STORE_ITEM_CREATE`, `STORE_ITEM_UPDATE`, `STORE_ITEM_ASSET_UPLOAD`, `TOKEN_PACK_CREATE`, `TOKEN_PACK_UPDATE`, and the `StoreItem` and `TokenPack` targets |
| Arabic | `src/i18n/ar/store.ts` (new) and the merge in `src/i18n/ar/index.ts` |

## Decisions in this phase

- **Creating an item that needs an asset** (every type but a table theme, and every default): the item is saved off, the asset and the preview picture are uploaded, and only then is it switched on. The backend refuses to switch an item on without its asset, so the form does the same steps in the same order.
- **Failure after the item is saved:** the dialog closes, the list reloads, and a warning says the file was not uploaded. The admin opens the item again to upload it. A failed file never leaves a half-saved item.
- **Uploads are checked twice:** the dashboard checks the type, bytes, pixels, Lottie fields and duration before sending. The server's answer is shown when it refuses anyway. A transparent avatar frame cannot be proven from the browser, so the server decides on transparency.
- **Sale status** comes from the switch and the sale window, not from `forSale`, which the backend computes for the requesting account.
- **Ordering:** a numeric sort-order field, and the list in server order. There is no reorder endpoint, so there is no drag-and-drop.
- **Pack edits** show a warning: a new token count or product ID applies to purchases reported from now on.
- `lottie-web` 5.13.0 is the one new dependency (approved). It ships its own types.

## Checks

| Check | Command | Result |
| --- | --- | --- |
| Types | `npx tsc --noEmit --incremental false` | exit 0 |
| Lint | `npx next lint` | no new warnings; the existing `react-hooks/exhaustive-deps` warning in `src/app/users/page.tsx` remains |
| Build | `npm run build` | exit 0. The build's fetch of IBM Plex from Google Fonts timed out in this sandbox and used the fallback font. The build itself succeeded. |
| Arabic coverage | a script over the new files (`t("…")` keys against the Arabic dictionaries) | every key has an entry (190 keys at this point, 0 missing) |
| Duplicate keys | the same script over `store.ts` and `admin.ts` | none |

## Browser walkthrough: not run yet

To run, once the user has signed in on `http://localhost:3000` in the built-in browser:

1. Create one item of each type with a valid asset (generated fixtures: a card back, a 13 × 4 card-face sheet, an avatar frame with transparency, a table texture, a Lottie emote) and check the preview of each.
2. Refusals: a text file for a card back, a file over the limit, an enabled item with no asset, a duplicate SKU, a bad colour, a sale window that ends before it starts.
3. Edit a price and a sale window; switch an item off and on in the table; the three filters; paging.
4. Packs: create, edit (the warning shows), switch on and off, the platform status against the server's actual `platforms` answer.
5. English and Arabic, light and dark, and a 375 px width without horizontal page scroll.

The items and packs created for this pass go into the local dev database, with SKUs and names starting `test.`, and are listed in the closing report.

## Browser results so far (partial)

Run on `localhost:3000` against the dev API, with the signed-in admin. The session lasts 15 minutes (the access token), so the walkthrough ran in short sessions.

| Step | Result |
| --- | --- |
| Table theme with felt and rim colours | Created, 50 tokens, preview shows the oval and rim |
| Card back with a generated PNG | Created, asset version 1, preview shows the uploaded picture |
| Card face set from a 13 × 4 sheet | Created, asset version 1, preview shows A, K, Q and J cut from the sheet |
| Avatar frame, transparent PNG, preview picture | Created, asset version 1, enabled, preview shows the ring over the avatar |
| Refusal: JPEG on an avatar frame | Refused with the frame message, nothing saved |
| Table switch on a card back (PATCH) | Switched on, the API reports `enabled: true`, message "Gold card back is switched on." |
| Card back created with its switch on | Created enabled, asset version 1, 90 tokens (`test.cardback.silver`). The earlier "saved as off" came from the switch being turned off again before saving. The create path works. |
| Lottie emote, Lottie JSON with a 2-second loop | Created enabled, `assetMeta.format` is `lottie`, duration 2000 ms. The preview plays it with lottie-web. |

Found in use, to fix:

- The **Sale** column reads "While switched on" for every row, including switched-off items. It should read "Off" when the item is disabled.
- The **Name** column wraps into narrow lines at a 600 px width.
- A **JSON file on an avatar frame** gets the frame's PNG/WebP message. The message is right, but it could name the accepted types.

Later results, same dev API:

| Step | Result |
| --- | --- |
| Lottie emote, 2 s, enabled | Created, `assetMeta.format` `lottie`, 2000 ms |
| Sale column on a switched-off item | Reads "Switched off" while off and "While switched on" when on. The fix is verified. |
| Refusal: 1.5 MB file on a card back | "This item takes files of at most 1 MB." Nothing saved. |
| Refusal: text file on a card back | "Only PNG, WebP and JPEG files are accepted." Nothing saved. |
| Pack created (500 tokens, +50 bonus, both product IDs, shown) | Created, total 550 |
| Pack edit (tokens 500 → 600) | Saved, total 650. The edit warning "Changes apply to purchases reported from now on." appears. |
| Pack with a product ID already in use | "Another pack already uses this store product ID." Nothing saved. |
| Pack switch off, then on (table) | "Pack hidden from players." |

Platform status on this server: App Store off, Google Play off, mock off. The packs page shows "No store is connected on this server." The mock store is off, so no test purchases can be made, and the purchases and statistics pages can only show empty data.

| Filter by type (Emote) | Shows only `test.emote.spin`. |
| Search "frame" | Shows `test.frame.ring` and `default.frame`. |
| Enable an item with no asset (card back, asset not chosen) | Refused in the form: "Upload the item's asset before switching it on." Nothing saved. |
| Duplicate SKU (`test.cardback.gold`) | Refused on the SKU field: "Another item already uses this SKU." Nothing saved. |

| Filter "Switched off" with one item off (`test.table.ocean`) | Shows only that item. Switching it back on works. |
| Edit with the sale dates typed | Not verified. The typed dates did not reach the form in automation, so the save went through with the window unchanged (the item stayed without a window). Its state was restored after the test. |

Not verified in the browser:
- The reversed sale-window refusal. The code has the check, but the date picker's typed input did not commit in this run.
- The bad-colour refusal. The colour picker only produces valid hex values, so the UI may not reach it.

Phase 2 and 3 checks are in their own reports.

## Known limits (phase 1)

- The asset's transparency and an animated WebP's frame timing are checked by the server only.
- The emote animation in a list row is not played (the preview picture or nothing is shown), to keep the table light.
- The backend list has no player names; this phase has no player column.
