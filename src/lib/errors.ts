/** The backend's error message (string or class-validator list), else the generic one. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  const e = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const value = e?.response?.data?.message ?? e?.message ?? fallback;
  return Array.isArray(value) ? value.join(", ") : value;
}
