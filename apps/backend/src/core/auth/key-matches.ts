import { timingSafeEqual } from 'crypto';

/** Constant-time compare, so response timing can't leak a key. */
export function keyMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
