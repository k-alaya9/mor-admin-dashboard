# Mor dashboard: the check of a match in progress

Follows `mor-admin-check-1.md`, which could not see a match in progress.

## Setup

- The backend at `533dd42` ("rename the project from Trix to Mor"), exported with `git archive` into a scratch folder
  and built there (`prisma generate`, `npm run build`), so the backend's own folder was not written. Same test
  containers and env as the first check (`mor-admin-check-pg`, `mor-admin-check-redis`).
- The load script of the same commit, `--matches 2 --mode MIX --real-timers` (bots wait 0.7 to 1.5 s a move), so the
  matches stay in progress long enough to look at.
- **The 401 of the first check is gone.** As the backend session explained, it came from an older `dist` (Trix
  defaults: Redis prefix, JWT issuer) running against the load script from newer source.

## Seen working (Arabic)

- **SYRIAN, in progress**, round 1: phase "التنزيل والرمي", whose turn, totals 0 / 0, "wins at 351", the seats with
  their connection (the human connected, bots), the "took the pile, must meld" tag, four hands with their counts and
  the seat in turn marked, the empty pile (just taken), the stock (22 cards, shown on demand), both mors with 11 cards
  each and neither taken, both teams' melds with a clean project (20) and a joker in a run, "no round finished yet".
- **Replay while it is played**: 104 moves, one round, the notes "only the rounds dealt so far" and "the order of the
  cards shows once the match has ended", no first dealer (the backend sends it only at the end).
- **RUSSIAN, in progress**: two hands, the stock (12), both mors taken, the melds of each player with a project.
- **Signing in again** after the phase 5 storage-key rename worked (the old session was not read, as expected).

## Found and fixed

- In Arabic, "Mode" and "Type" were both "النوع", so the overview showed the word twice. "Mode" is now "النمط".

## Rooms, a tournament with a bracket, the overview counters

Same build of the backend (`533dd42`, still its HEAD), same containers. Four players signed in by email (the code
printed by the console email provider), all test accounts on this local database.

| Item | Result |
| --- | --- |
| `npm run lint` after `2533242` | **Ran**: clean except the existing `react-hooks/exhaustive-deps` warning in `src/app/users/page.tsx`. |
| `npm run build` after `2533242` | **Ran**: passes. |
| A private room with players | **Ran.** `MOR-5163`, SYRIAN, three players: the rooms page shows the code, سوري ٢ ضد ٢, the players by seat, "1 empty seat" and the counters (1 open, 3 players). A second room, `MOR-5187`, RUSSIAN with one player, shows "1 empty seat", so the count follows the mode. |
| A tournament with a bracket | **Ran.** A slot made through the admin API (RUSSIAN, registration at 16:29, start at 16:34 Damascus), four players registered (4 of minimum 4). The list showed it with registration open; at 16:34 the scheduler drew two semi-finals and a final, and the detail page showed them in progress with "open match" and "force advance", the final waiting. Nobody joined the matches, so after the join window the backend decided both semi-finals as no-shows and the final as a walkover; the page showed the tournament finished, the ratings after the penalty (1490) and each pairing's decision in Arabic. |
| Bracket scores of played matches | **Not run.** No player was connected to play the tournament matches (the load script plays only unranked matches), so no pairing ended on scores. The page shows `scoreA` / `scoreB` through `scoreOrDash` (phase 1). |
| The overview's live counters | **Ran.** With the two rooms open: players 10, matches in progress 0 (6 today), today's tournaments 4, open rooms 2, searching 0 (0 in public rooms), and today's tournaments listed with mode, registered count and status. Cross-checked against the API: 0 matches in progress, 4 tournaments today. A match in progress was seen on the counters only indirectly (the earlier part of this check). |

### Found, not fixed (not part of the Mor change)

- **The dashboard signs out after 15 minutes.** `src/lib/api.ts` (from the Trix copy) clears the session on any 401
  and never uses the refresh token, and the backend's access token lasts 900 s (`JWT_ACCESS_TTL_SECONDS`). Seen during
  this check. A refresh on 401 would keep an admin signed in; left as a follow-up.

### Not run

- Public (quick match) rooms in their waiting and ready-check phases: they need players searching over the socket.
