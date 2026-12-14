# Mor dashboard, phase 3: the rules form

Builds on phases 1 and 2. The client wants every rule value easy to change from the dashboard. The backend keeps each
mode's rules in one setting, `game.rulesSyrian` and `game.rulesRussian`, an object that mirrors the engine's
`MorRules`. The settings page edited any object as raw JSON; these two now have a form.

## What was built

- **`src/components/rules-form`**: `RulesForm`, every rule as a labelled field in five groups (cards and the deal,
  winning, melds and closing, project values, scoring a round). Each field has a help line, its bounds, and a "Default"
  tag when it differs from the backend's default. Point values also show the recorded score (a tenth: 3510 is 351).
  Set ranks are a multi-select (every rank but 2); "projects need the closing condition" is a switch.
- **The deal line**: the deck size, the cards the deal takes and what is left in the stock, in red when the stock is
  smaller than the first player's draws.
- **Validation** (`rulesProblems`) mirrors the backend: the settings schema's bounds narrowed by the engine's
  `assertValidRules` (for example `minMeld` 3 to 14, `minProject` from `minMeld`), the set ranks, and the deal check.
  Problems are listed under the form, and Save refuses while there are any. The backend checks again on save.
- **Reset to defaults** fills the form with the backend's default (from `GET /admin/settings`); it is saved only on Save.
- **Advanced**: the rules as JSON, editable, with "Apply JSON to the form".
- **Arabic and English**: the English labels are the i18n keys, with Arabic in `src/i18n/ar/settings.ts`. The labels
  of `game.roundEndPauseMs`, `game.rulesSyrian` and `game.rulesRussian` were added; the Trix `game.trickPauseMs` and
  `game.dealEndPauseMs` were removed.

## Checks

- `npx tsc --noEmit`: clean. `npm run lint`: clean except the existing users-page warning. `npm run build`: passes.
- Not yet seen against a running backend (see the last phase).
