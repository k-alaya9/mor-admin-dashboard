# Bot personas (dashboard), phase 1: inspection and the Bot Characters page

Part B of the bot-personas brief. The backend (`trix-back-end`, branch `feat/bot-personas`) has the persona work **uncommitted in its working tree**. This report records what was read there and what the dashboard was built against.

## Phase 0: what was inspected

**Dashboard (`trix-admin`, branch `quickmatch-dashboard`)**

- `package.json` and `package-lock.json` (npm, lockfile v3). No root `CLAUDE.md`. No test framework (no `test` script, no Jest/Vitest/Playwright). Checks available: `tsc`, `next lint`, `npm run build`.
- Refine wiring in `src/app/RefineClient.tsx`: navigation is the `resources` array (labels via `t()`, icons from `@ant-design/icons`). Routes are `src/app/<name>/page.tsx`.
- HTTP: pages call the shared axios client `api` (`src/lib/api.ts`, base `NEXT_PUBLIC_API_URL`, bearer token from localStorage). The Refine `dataProvider` (simple-rest) is only used by Refine's own hooks; no current page uses it for these admin lists, and its `{ items }` shape is not simple-rest's. The new page follows the custom-page convention (`tournament-slots`, `settings`).
- Errors: `src/lib/errors.ts` `getErrorMessage` (uses `response.data.message`, joins arrays).
- Role gating: `src/app/admins/page.tsx` reads `trix_user` from localStorage and redirects non-`SUPER_ADMIN` users. The backend's persona routes allow `ADMIN` and `SUPER_ADMIN` alike.
- Lists: cursor pages (`Paged<T>` in `src/types/admin.ts`) for matches and rooms. The persona list is not cursor-paged (see gaps).
- i18n: `src/i18n/index.tsx`. **The keys are the English text.** English needs no dictionary; Arabic lives in `src/i18n/ar/*.ts`, merged in `ar/index.ts`. A missing Arabic key shows English. Placeholders are `{name}`.
- Admin UI kit: `src/components/admin-ui/index.tsx` (`SeatLine`, `seatName`, `PageHeader`, `ShortId`, `useReasonPrompt`, status and context tags). `seatName` returns `Bot {n}` for bots today.
- Matches: list `src/app/matches/page.tsx` (cursor paged, uses `SeatLine`); detail `src/app/matches/[id]/page.tsx` (seats table uses `SeatLine`; deal, turn and replay names use `seatName`).
- Tournament bracket: `src/app/tournaments/[id]/page.tsx`. A `COMPUTER` node has `playerB: null`, so the computer opponent shows as "—" today.
- Settings: `src/app/settings/page.tsx` renders every entry of `GET /api/v1/admin/settings` generically. Groups come from the key prefix and their headings from the `GROUPS` map; an unmapped prefix shows raw. Labels: `setting.<key>` in `src/i18n/ar/settings.ts`.
- Audit log labels: `audit.<action>` and `target.<type>` keys in `src/i18n/ar/admin.ts`.
- Avatars: `<Avatar src>` (antd). No image cropper in `package.json` or `package-lock.json`.
- Checks at the start of this work: `npx tsc --noEmit --incremental false` exit 0. `npx next lint` exit 0 with one pre-existing warning (`src/app/users/page.tsx`, `react-hooks/exhaustive-deps`).

**Backend (`trix-back-end`, reference only, branch `feat/bot-personas`, uncommitted)**

- Read: `apps/api/src/game/bot-personas/` (controller, DTOs, service), `apps/api/src/settings/` (registry, admin and client settings controllers), `apps/api/src/game/match.views.ts`, `admin/admin-matches.service.ts`, `admin/dto/admin-matches.dto.ts`, `tournaments/tournament-bracket.service.ts` and its DTO, `libs/common/src/realtime/match.ts`, `docs/progress/personas-phase-1.md` and `personas-phase-2.md`.
- `docs/swagger.json` is **not** in the backend. Swagger is generated at runtime (`app.setup.ts`, `SWAGGER_ENABLED`, JSON at `/api-json`). The backend's own phase reports say its tests were not run in that environment.

## Verified backend contract

All routes are under `/api/v1`. Persona routes need a bearer token with role `ADMIN` or `SUPER_ADMIN`.

| Method and path | Body or form | Response |
| --- | --- | --- |
| `GET /admin/bot-personas` | none | `{ items: BotPersonaDto[] }`, no paging. Sorted enabled first, then `nameEn`. |
| `GET /admin/bot-personas/:id` | none | `BotPersonaDto` |
| `POST /admin/bot-personas` | `{ nameAr, nameEn, gender, enabled?, weight? }` | `BotPersonaDto` |
| `PATCH /admin/bot-personas/:id` | any subset of `{ nameAr, nameEn, gender, enabled, weight }`; at least one field | `BotPersonaDto` |
| `PATCH /admin/bot-personas/bulk/enabled` | `{ ids: uuid[] (min 1), enabled: boolean }` | `{ items: BotPersonaDto[] }`; 404 if any id is unknown |
| `POST /admin/bot-personas/:id/avatar` | multipart, one file in field **`avatar`** | `BotPersonaDto`; jpeg, png or webp, at most 2 MB, throttled 10 per minute |
| `DELETE /admin/bot-personas/:id` | none | `{ deleted: true }`; 409 `CONFLICT` with `details.usageCount` if any match seat uses it |
| `GET /settings/client` (public) | none | `{ bots: { showBadge: boolean } }` |
| `GET /admin/settings`, `PATCH /admin/settings/:key` (existing) | `{ value }` | includes `bots.showBadge` and `bots.personasEnabled`, both default `true` |

`BotPersonaDto`: `id` (uuid), `nameAr`, `nameEn`, `avatarUrl` (`string | null`, absolute), `gender` (`MALE` | `FEMALE`), `enabled`, `weight` (int 0 to 1000; 0 is never selected), `usageCount` (match seats that used it, including history), `createdAt`, `updatedAt`.

Validation (class-validator): names trimmed, non-empty, at most 40 characters; `gender` in the enum; `weight` integer 0 to 1000; `enabled` boolean. Duplicate `nameEn` is 409 `CONFLICT` with the message "A persona with this English name already exists".

Match and tournament shapes:

- Admin match seats (list and detail): `AdminMatchSeatDto.persona: MatchPersona | null` on every seat, set only when `isBot` is true. `MatchPersona` is `{ id, nameAr, nameEn, avatarUrl }`.
- Match results (`MatchSeatResult`, replay log): `isBot` and `persona` per seat.
- Tournament bracket: `BracketNodeDto.botPersona: MatchPersona | null`, set for `COMPUTER` nodes (seat 2 of the match summary).
- Human seat controlled by a bot (away or forfeited): `isBot` stays false and `persona` is null; `userId`, `username` and `displayName` are the human's.

Settings visibility: `bots.showBadge` is public (`/settings/client`). `bots.personasEnabled` is admin-only (no client endpoint).

## Conventions the work follows

- A custom page calls `api` with `ENDPOINT` = `/api/v1/admin/...`, `App.useApp()` for messages, a `Modal` with `Form` (`layout="vertical"`), Popconfirm for deletes, `PageHeader` for the title, and `t()` for every string.
- Types for admin endpoints are hand-written in `src/types/admin.ts` ("mirrors the backend DTOs"). `docs/swagger.json` is stale and nothing imports `src/types/api.ts` (both checked again in this phase).
- Backend messages are English and "not for display" (backend CLAUDE.md), so the page maps known cases to translated text by status and by the `details` field.

## Planned files

- `src/types/admin.ts`: `MatchPersona` shape, `BotPersona` and its gender, the optional `persona` on `AdminMatchSeat`.
- `src/app/bot-personas/page.tsx` (new): the Bot Characters page (list, create, edit, avatar, enable, bulk, delete).
- `src/components/avatar-cropper/index.tsx` (new): canvas crop with zoom, drag and keyboard pan, circular preview. No new dependency.
- `src/components/admin-ui/index.tsx`: persona name helper, `seatName` and `SeatLine` show the persona with the robot icon.
- `src/app/tournaments/[id]/page.tsx`: computer opponent shows the persona.
- `src/app/RefineClient.tsx`: `bot-personas` resource in the existing navigation.
- `src/app/settings/page.tsx`: `bots` group heading.
- `src/i18n/ar/personas.ts` (new), `src/i18n/ar/index.ts`, `src/i18n/ar/settings.ts`, `src/i18n/ar/admin.ts`, `src/i18n/ar/common.ts`.
- `docs/progress/personas-admin-phase-2.md` (new) at the end, with the implementation, checks and open points.

## Backend integration gaps

1. **The persona work is not committed on `feat/bot-personas`** and was never run by the backend's own phase reports. The dashboard is built against the working-tree source above. Any change there could break the contract.
2. **`docs/swagger.json` here is stale** (Oct 12; no `admin/bot-personas`, no `settings/client`, no `persona`, `botPersona` or `bots.*`). Regenerating it needs a running backend (`/api-json`). Committing a new `swagger.json` would also pull in unrelated drift, so the types stay hand-written, as the quick-match work did.
3. **The persona list has no paging.** The dashboard pages client-side over the whole list (the set is small). A large set would need a cursor on the backend.
4. **No dashboard test framework exists**, so no unit tests are added. Verification is `tsc`, lint, build and, if the backend can run here, a live browser pass.
5. **`ADMIN` and `SUPER_ADMIN` have the same persona rights** on the backend, so the dashboard shows the same actions to both. Users with another role get a read-only view.

## Checks at this point

- Baseline (before any edit): `npx tsc --noEmit --incremental false` exit 0; `npx next lint` exit 0 with the pre-existing `users/page.tsx` warning.
