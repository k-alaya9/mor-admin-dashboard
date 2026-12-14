# Mor dashboard, phase 2: the match page and its replay

Builds on phase 1. The match detail page (`src/app/matches/[id]/page.tsx`) showed Trix: kingdoms, contracts, doubled
cards, four hands, scores per seat. It now shows a Mor match from the backend's admin payload
(`GET /admin/matches/:id` → `game`, `GET /admin/matches/:id/replay`).

## What was built

- **`src/lib/mor.ts`**: the game's types as the admin endpoints return them (the round, melds, completed rounds with
  their breakdown, replay rounds and log entries, `MorRules`), card ids taken apart (`7H.1`, `10D.2`, `JK.1`), a hand
  sort like the server's, and the engine's `meldStatus` (burned, project, clean, value) so the page can label melds.
- **`src/components/mor-cards`**: `CardChip` (a joker is purple, a wild has a dashed edge and says what it stands for),
  `CardRow`, `MeldLine`.
- **The page**:
  - Overview: phase, whose turn, each team's total (recorded score, a tenth of the spoken points), the winner, the
    winning score from the match's rules, spectators while it is watched.
  - Seats: the team column in SYRIAN only; a seat's score is its team's total.
  - The round: dealer, first player, "took the pile, must meld", how it ended; every hand (2 or 4, sorted, the seat in
    turn marked); the discard pile (top shown first), the stock (count, cards on demand, top first), the mors and
    which team took one; each team's melds with their projects.
  - Rounds played: dealer, ending (closed by whom, or the stock ran out), each team's score, and a row that opens to
    the breakdown (projects, closing bonus, table cards, hand cards, the no-mor penalty, total).
  - Replay: the rounds with their dealer, ending, scores and the hands as dealt; every move as a table (time, player,
    source, the move with its cards); the first dealer; the JSON download as before.
- **Arabic**: the words of the page, and the Trix phase and contract words removed.

## Checks

- `npx tsc --noEmit`: clean. `next lint` on the changed files: clean. `npm run build`: passes.
- Not yet seen against a running backend (see the last phase).
