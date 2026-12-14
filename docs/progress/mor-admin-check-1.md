# Mor dashboard: the check against a running backend (after phases 1 to 3)

## Setup

- The backend's built output (`Documents\mor-back-end\dist`, built 2026-12-14 15:26, with runner phase 5) run with
  `node`, nothing in that folder written. Its own PostgreSQL 17 and Redis 7 containers (`mor-admin-check-pg` on
  55432, `mor-admin-check-redis` on 56379), not the `mor-e2e` ones. Migrated with `prisma migrate deploy` and seeded
  (`prisma/seed.ts`: a super admin, 40 personas, 7 tournament slots, 4 store items).
- Four matches played by the backend's load script (2 SYRIAN, 2 RUSSIAN, bots, fast timers), all finished.
- The dashboard's dev server on `localhost:3000`, signed in as the seeded admin, English and Arabic.

## Seen working

- **Match page, SYRIAN** (finished, 7 rounds): overview (mode "2 vs 2", phase, totals 357 / 320, winner, "wins at
  351"), seats with teams and recorded scores, the last round with four hands, the pile with its top, the empty stock,
  both mors taken, each team's melds with runs, sets, wilds and projects (clean set 30, run with a wild 10), the rounds
  table with endings (closed by, stock ran out) and per-team scores (24.5, 84, …) that add up to the totals.
- **Match page, RUSSIAN**, in Arabic: two hands, one mor left with its 11 cards, one team's mor taken, scores per
  player.
- **Replay**: 1,084 moves, 7 rounds with dealer, ending and scores, the first dealer, the moves table (kept the first
  card, drew, took the pile, new meld with its cards, added to meld m1, discarded).
- **Rules form**: both modes, every field, the deal line (106 cards, 66 dealt in SYRIAN, 44 in RUSSIAN). 25 cards a
  hand gives "The deal needs 124 cards and the deck has 106", the engine's own message, and Save refuses. A winning
  score of 3010 saved: the backend holds 3010 and every other value unchanged. Reset to defaults and Save: the backend
  holds the defaults again.
- **Lists**: matches (سوري، ٢ ضد ٢, recorded scores), tournament slots (the seeded slots, سوري and روسي).

## Found and fixed

- The phase and the move source showed raw keys in English (`PHASE_GAME_OVER`). They now have English labels with
  Arabic entries. "Playing" was avoided as a key: the rooms dictionary maps it to a room status.
- A match that has just ended is still `live` (in Redis) for a while, so the replay said "only the rounds dealt so far"
  and "the decks are given once the match has ended". These now follow the match status.

## Not checked

- **A match in progress** (a round mid-play with a full stock and both mors). A second load-script run, to make one,
  was refused by the backend (`ACCESS_TOKEN_INVALID` for the script's player), so no live match was seen. The page
  reads the same `game.round` fields as for a finished match.
- Rooms with members (no room was open), tournaments with a bracket (none had run), and the overview's live counters.
- The pages in the browser pane loaded their data only once the hidden pane got an interaction; this is the pane
  throttling a background page, not the dashboard (the same requests succeed when the page is active).
