# Bot personas (dashboard), phase 2: implementation audit and verification

## Completed in the supplied dashboard working tree

The supplied archive already contains the main implementation from phase 1 and the follow-on match/settings integration. This pass completed the missing Arabic dictionary registration for the Bot Characters page and audited the existing integrations without changing unrelated pages.

- Bot Characters page: `src/app/bot-personas/page.tsx` provides listing, client-side pagination, avatar/name/gender/enabled/weight/usage columns, create/edit modal, crop-preview upload, individual enable/disable, bulk enable/disable, delete confirmation, backend validation/error mapping, and role-aware mutation controls.
- Avatar cropper: `src/components/avatar-cropper/index.tsx` uses the browser canvas and existing React/Ant Design dependencies; no dependency was added.
- Match list/detail: both use `SeatLine` / `seatName`. `isBot` is authoritative; persona name/avatar are used only for true bot seats; older missing persona values fall back to the generic bot label. Human identities remain intact when a human seat is controlled by a bot.
- Tournament computer match: `src/app/tournaments/[id]/page.tsx` reads `botPersona` for a `COMPUTER` node and renders `BotIdentity`; this is distinct from ordinary match-seat `persona`.
- Settings: existing generic `GET /api/v1/admin/settings` + `PATCH /api/v1/admin/settings/:key` machinery already handles the `bots` group. Arabic labels for `bots.showBadge` and `bots.personasEnabled` were present in `src/i18n/ar/settings.ts`. The public settings endpoint exposes `bots.showBadge`; `bots.personasEnabled` is admin-managed only. The dashboard does not use the badge setting to infer or alter `isBot`.
- Navigation: the page is registered in the existing Refine `resources` list, not a parallel navigation system.
- Internationalization: added the missing `src/i18n/ar/personas.ts` dictionary and merged it into `src/i18n/ar/index.ts`. English uses the existing English-key fallback in `src/i18n/index.tsx`, so there is no separate English dictionary to edit.

## API mapping (from the phase-1 source inspection report)

The checked-in dashboard `docs/swagger.json` is stale and does not describe these endpoints. The following contract was recorded by inspecting the backend working tree during phase 1; it could not be revalidated against a live `/api-json` schema in this environment.

| Method | Endpoint | Payload / expected response |
|---|---|---|
| GET | `/api/v1/admin/bot-personas` | Returns `{ items: BotPersonaDto[] }`; list is client-paginated because the backend contract has no cursor pagination. |
| GET | `/api/v1/admin/bot-personas/:id` | Returns one `BotPersonaDto`. |
| POST | `/api/v1/admin/bot-personas` | JSON `{ nameAr, nameEn, gender, enabled?, weight? }`; returns one persona. |
| PATCH | `/api/v1/admin/bot-personas/:id` | JSON subset of `{ nameAr, nameEn, gender, enabled, weight }`; returns one persona. |
| PATCH | `/api/v1/admin/bot-personas/bulk/enabled` | JSON `{ ids: string[], enabled: boolean }`; returns `{ items: BotPersonaDto[] }`. |
| POST | `/api/v1/admin/bot-personas/:id/avatar` | `multipart/form-data`, file field `avatar`, JPEG/PNG/WebP, max 2 MB; returns one persona. |
| DELETE | `/api/v1/admin/bot-personas/:id` | Returns `{ deleted: true }`; used personas return 409 and should be disabled instead. |
| GET | `/api/v1/admin/settings` | Existing admin settings list, including `bots.showBadge` and `bots.personasEnabled` when the backend registry includes them. |
| PATCH | `/api/v1/admin/settings/:key` | Existing setting update payload `{ value }`. |
| GET | `/api/v1/settings/client` | Public read of `bots.showBadge`; not used to manage settings in the admin dashboard. |

Match identity fields: ordinary admin match list/detail and match result/replay-derived seat naming use `seats[].isBot` and optional `seats[].persona`; tournament computer nodes use `botPersona`. Older responses without `persona` / `botPersona` safely fall back.

## Files added or modified in this pass

- `src/i18n/ar/personas.ts` — added Arabic translations for Bot Characters labels, validation, actions, upload errors, and empty/loading/error states.
- `src/i18n/ar/index.ts` — merged the new personas dictionary.
- `docs/progress/personas-admin-phase-2.md` — this implementation/API/verification report.

The following feature files were already present in the supplied archive and were audited, not newly changed in this pass: `src/app/bot-personas/page.tsx`, `src/components/avatar-cropper/index.tsx`, `src/types/admin.ts`, `src/components/admin-ui/index.tsx`, `src/app/RefineClient.tsx`, `src/app/matches/page.tsx`, `src/app/matches/[id]/page.tsx`, `src/app/tournaments/[id]/page.tsx`, `src/app/settings/page.tsx`, and `src/i18n/ar/settings.ts`.

## Verification

- `npm ci --ignore-scripts --no-audit --no-fund` — could not complete in the execution environment (transport timeout while resolving/downloading packages).
- `npm ci --ignore-scripts --no-audit --no-fund --offline` — failed because required package tarball `zwitch@1.0.5` is not cached.
- `npm run lint` — could not run; local `next` executable was unavailable because dependencies were not installed.
- `tsc --noEmit --incremental false` — failed with missing-module/type errors across the project (`react`, `antd`, Next.js, Refine, etc.) caused by unavailable dependencies. This is not a successful typecheck and cannot establish whether the project compiles.
- Live browser/API test — not run; no running backend URL or current generated Swagger contract was available in the supplied archive.

## Remaining integration risks

1. Regenerate the backend Swagger JSON from the actual backend (`/api-json`) and verify the persona and settings schema before deployment. The archived `docs/swagger.json` is stale.
2. Confirm the backend persona feature is committed/deployed and that role guards match the recorded source inspection. The phase-1 report noted the backend work was uncommitted and backend tests had not been run.
3. The persona list is not server-paginated; the dashboard paginates client-side. This is acceptable for the current small set but should be revisited if the set grows substantially.
4. Full lint, typecheck, production build, and live integration verification remain unverified because dependencies could not be installed in this environment.

## Readiness

The dashboard implementation is wired to the recorded backend contract, and the existing match/settings integrations are present. It is **not yet verified as deployment-ready**: the local Swagger is stale, backend availability/commit status is unknown from this archive, and build/lint/typecheck could not be completed.
