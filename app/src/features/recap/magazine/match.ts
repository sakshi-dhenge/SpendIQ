/**
 * The place itself when it is Goa, and the goal as they wrote it for any other beach. The recap's own `thing` counts any trip,
 * and a coconut on a page about the mountains would be a wrong picture.
 */
export function beachIn(goal: string): string | undefined {
  if (/\bgoa\b/i.test(goal)) return 'Goa';
  if (/गोवा/.test(goal)) return 'गोवा';
  return /\bbeach\b(?! (?:house|bag|umbrella|towel|chair))/i.test(goal) ? goal : undefined;
}
