/** 62.5 → "62.5", 60 → "60" (sets/weight cells). */
export function trimNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

/** At most one decimal: 108.94 → "108.9", 110 → "110". */
export function oneDecimal(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** "−0.6 kg", "+1.2 kg", "± 0 kg" — the weight card's change over the range. */
export function formatChange(changeKg: number): string {
  if (Math.abs(changeKg) < 0.05) return '± 0 kg';
  return `${changeKg < 0 ? '−' : '+'}${oneDecimal(Math.abs(changeKg))} kg`;
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export function int(value: number): string {
  return String(Math.round(value));
}
