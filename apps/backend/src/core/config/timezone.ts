/**
 * Production readiness — every "today" in this app (habits, workouts,
 * weight logs) and the midnight habit sweep use the server's local time.
 * `APP_TIMEZONE` pins that to the user's IANA zone, so a VPS running on
 * UTC doesn't roll the day over at the wrong hour.
 */
export function isValidTimeZone(zone: string): boolean {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** Sets the process timezone (Node applies a `TZ` change immediately).
 * With no zone configured, the machine's own timezone is left as-is. */
export function applyAppTimezone(zone: string | undefined): void {
  if (zone) process.env.TZ = zone;
}
