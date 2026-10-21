# Quick match (dashboard), phase 1: the rooms page and the overview

Part B of the quick-match brief. Builds on Part A, which is committed in the backend (`docs/progress/quickmatch-phase-1.md` to `quickmatch-phase-3.md` there). The contract used is `GET /admin/rooms` with its `visibility` filter and the public-room fields. Nothing in the backend changed for this part.

## What was built

- **Types** (`src/types/admin.ts`): `RoomVisibility` (`PRIVATE` | `PUBLIC`) and `RoomPhase` (`WAITING` | `READY_CHECK` | `PLAYING`). `AdminRoom` gets `visibility`, `phase`, `fillDeadline` and `readyDeadline` (epoch ms), and `code` and `hostId` are now nullable (no code or host in a public room). `AdminRoomMember` gets `ready`.
- **Rooms page** (`src/app/rooms/page.tsx`):
  - A visibility filter (All rooms / Private / Public), sent as the `visibility` query. It reads `?visibility=` on load, so the overview's card can link to the public rooms.
  - A "Public" tag in place of the code for public rooms. They have no copy button, since they have no code.
  - The status column shows the phase for a public room (Waiting, Ready check, Playing) and the old status tag for a private room.
  - A countdown under the phase: "Bots in m:ss" while waiting (from `fillDeadline`), "Starts in m:ss" in the ready check (from `readyDeadline`). The tooltip gives the absolute time. Each countdown ticks on its own timer, so the table does not re-render each second.
  - In the ready check, each player has a green check when ready and a clock while not, with an "n of m ready" line.
  - Closing a public room: the confirmation says the room leaves quick match and its players can search again. It does not mention a code. A public room that is playing gets the same "match not stopped" text as a private one.
  - The title is now "Rooms" (it was "Private rooms"). The table scroll width grew to fit the phase column.
- **Overview** (`src/app/dashboard/page.tsx`):
  - The rooms count now walks every page (up to 5, with the "+" cap) through a new `fetchPages` helper. Before, it counted only the first page for the playing count.
  - A fifth stat card, "Searching for a match": the humans seated in public rooms that are still waiting. Its hint is the number of humans in any public room. Clicking it opens `/rooms?visibility=PUBLIC`.
  - The stat cards are a CSS grid `repeat(auto-fit, minmax(200px, 1fr))`, because 24-column spans cannot split five cards evenly. The two list cards below keep their two-column layout.

## Decisions

- **"Searching" = humans seated in a WAITING public room.** The backend has no separate searching state: a search seats the player at once or opens a room. "In public rooms" = humans seated in any public room (waiting, ready check, or playing). Both come from the admin list, so no backend change was needed.
- **Countdowns use the admin's clock**, against the server's epoch-ms deadlines. The HTTP `Date` header is not readable cross-origin, so skew is not corrected. A tooltip gives the absolute time. A skewed admin machine shows a skewed countdown.
- **Admin types stay hand-written** in `src/types/admin.ts`. `docs/swagger.json` in this repo is stale (it has no `visibility`), but nothing imports `src/types/api.ts`, so I did not regenerate it.
- **Public rooms are never shown with a "Private" tag.** Private rooms keep their code and status tag as before.

## Checks

- `npx tsc --noEmit`: no errors in the changed files. Two errors remain in `src/app/admins/page.tsx` (`TS2802` on a `MapIterator` loop, `TS1501` on a regex flag), both from the tsconfig target. That file is not changed here.
- `npx next lint` on the three changed files: no warnings or errors.
- Not run in this phase: `npm run build` and the browser check. Both are in phase 2, after the Arabic strings.

## Open points

None for this phase. The Arabic strings and the settings group are phase 2.
