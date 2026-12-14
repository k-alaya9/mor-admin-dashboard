/**
 * Mor points. The server and the rules count in spoken points (a 3 is 5, a clean run 200, winning is 3510); the
 * players' recorded score is a tenth of that (0.5, 20, 351). Pages show the recorded score.
 */
export function recordedScore(spoken: number): string {
  const tenths = spoken / 10;
  return Number.isInteger(tenths) ? String(tenths) : tenths.toFixed(1);
}

/** `recordedScore`, or a dash for a missing value. */
export function scoreOrDash(spoken: number | null | undefined): string {
  return spoken === null || spoken === undefined ? "—" : recordedScore(spoken);
}
