/**
 * The browser storage keys of the signed-in admin. One place, so a rename (Trix → Mor) is one change. Renaming them
 * signs every admin out once: the old keys are no longer read.
 */
export const ACCESS_TOKEN_KEY = "mor_access_token";
export const REFRESH_TOKEN_KEY = "mor_refresh_token";
export const USER_KEY = "mor_user";

/** Sent as the device of the dashboard's admin sessions (8 to 128 letters, digits or . _ : -). */
export const ADMIN_DEVICE_ID = "mor-admin-web";
