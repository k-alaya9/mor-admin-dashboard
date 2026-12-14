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

## Not checked

- Rooms with members, tournaments with a bracket, the overview's live counters (none existed in the test data).
