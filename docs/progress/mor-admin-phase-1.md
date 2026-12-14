# Mor dashboard, phase 1: the API and the modes

The dashboard was copied from Trix's. This phase moves it onto the Mor backend's API types and its two modes.
The backend read is `Documents\mor-back-end` (runner phases 1, 2 and 5; phase 5 was uncommitted when it was read).

## What was built

- **API types**: `docs/openapi.json` copied from the backend and `src/types/api.ts` regenerated (`npm run api:types`).
  The paths are the same; the shapes changed: `mode` is `SYRIAN | RUSSIAN`, `teamMode` is gone, every seat has
  `team`, the replay has `rounds`, `firstDealer` and `decks` instead of `deals` and `deckPlan`, and `TRIX_FINISH`
  left `decidedBy`.
- **`src/types/admin.ts`**: `MatchMode` is `SYRIAN | RUSSIAN`, with `MATCH_MODES` and `MATCH_MODE_SEATS` (4 and 2).
  `TeamMode` and `teamMode` are gone, `team` is always a number, and the replay type follows the backend.
- **Modes in the pages**: `ModeTags` shows the mode and its teams ("2 vs 2" or "1 vs 1"). Used by the overview,
  matches, rooms, tournaments (list and detail) and tournament slots. The slot form offers the two modes and starts on
  `SYRIAN`. The rooms page counts empty seats from the mode (2 or 4) instead of 4.
- **Tournaments**: the "Trix Finish" decision is gone, and "Last Deal" reads "Last round".
- **Scores**: the server counts spoken points (winning is 3510); the pages show the recorded score, a tenth (351),
  through `src/lib/points.ts`. Used for a seat's final score and a bracket node's scores.
- **Arabic**: سوري, روسي, ٢ ضد ٢, ١ ضد ١. The Trix mode and team-mode words were removed.

The match detail page only had its compile errors fixed here (`teamMode`, `deals`); it is rewritten for Mor in phase 2.

## Checks

- `npx tsc --noEmit`: clean.
- `npm run lint`: clean except the existing warning in `src/app/users/page.tsx`.
- `npm run build`: passes.
- Not checked against a running backend yet (see the last phase).
