# Mor dashboard, phase 5: Trix becomes Mor

Builds on phases 1 to 3 and the check (`mor-admin-check-1.md`). Phase 4 (phone) waits on the backend.

## What was built

- **Names**: the package (`mor-admin`, in `package.json` and `package-lock.json`), the page title and description
  ("Mor Admin"), the sidebar name ("Mor" / "مور"), the login page ("Mor Admin", and the Arabic wordmark "مور"), the
  README. The Arabic "تركس" entries became "مور".
- **Browser storage**: the admin's token, refresh token and user are kept under `mor_access_token`,
  `mor_refresh_token` and `mor_user`, and the sessions' device id is `mor-admin-web`. They now live in one module,
  `src/lib/storage-keys.ts`, instead of six files. An admin signed in under the old keys is signed out once.
- **Logo and icon placeholders**: the spade (Trix's) became two fanned cards on the same gold tile, in the sidebar and
  the login page (`BrandMark`), and the tab icon is `src/app/icon.svg` with the same mark; `icon.ico` was removed.
  Both are placeholders until the client sends a Mor logo.
- An internal animation name (`trix-shimmer-sweep`) was renamed too.

## Left as it is

- `docs/progress/*` reports of the Trix work are history and keep their words.
- `docs/openapi.json` and `src/types/api.ts` come from the backend, which keeps some Trix names on purpose (the
  `TRX-` room code prefix, `trix` as a reserved username) until the client's identifiers are decided.

## Checks

- `grep` for trix / تركس outside the history and the generated API files: nothing.
- `npx tsc --noEmit`: clean. `npm run lint`: clean except the existing users-page warning. `npm run build`: passes and
  serves `/icon.svg`.
- In the browser: the login page in Arabic shows "مور", the tab title is "Mor Admin", and `/icon.svg` draws the mark.
