# Mor dashboard, phase 4: no phone

Players sign in by email only. The backend session (mor-game) answered on 2026-12-14: phone OTP is to be removed, with
no phase set yet, and then `phone` leaves the admin API entirely (`AdminUserDto`, the search by phone, SMS OTP). Until
then the field is still sent, null for email-only players. Hiding it in the dashboard now is safe.

## What was built

- **Users page** (`src/app/users/page.tsx`): the "Email / Phone" column is "Email"; the details drawer has no Phone
  row; the search hint is "Search username, email or ID"; the page's `User` type has no `phone`.
- **Arabic** (`src/i18n/ar/users.ts`): the phone entries removed, the new search hint added.
- `src/types/api.ts` still has `phone`, since it is generated from the backend's OpenAPI. It goes on the next
  `npm run api:types` after the backend drops it; no page reads it.

## Also answered by the backend

- **Room codes** are now `MOR-1234`. The dashboard shows the code the API sends and checks no pattern, so nothing
  changed here.
- **Card faces**: no sheet change is decided. In Mor every joker has one face, so one more face is needed (53). The
  layout is the user's question to answer; the 13 x 4 form stays until then.
- **The 401 in the check** (`mor-admin-check-1.md`): the backend renamed its defaults at 533dd42 (Redis prefix `mor`,
  JWT issuer `mor-api`). The check ran an older `dist` with the load script from newer source, so they disagreed.

## Checks

- `npx tsc --noEmit`: clean. `npm run lint`: clean except the existing users-page warning. `npm run build`: passes.
- Not seen in the browser: the change only removes a column, a row and a hint.
