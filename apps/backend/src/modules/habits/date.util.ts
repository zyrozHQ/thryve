/**
 * Today's date as "YYYY-MM-DD" in the server's own local time zone —
 * deliberately NOT `new Date().toISOString().slice(0, 10)`, which reads UTC
 * and can report the wrong calendar day in any non-UTC zone. Matches the
 * local-time philosophy in `HabitsService.findDue`'s date parsing.
 */
export function todayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
