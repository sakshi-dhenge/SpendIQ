/** Money over time. `rate` is percent a year, and time is in months. Checked against bank calculators in `sums.test.ts`. */

const monthly = (rate: number) => rate / 1200;

export function emiFor(principal: number, rate: number, months: number): number {
  const i = monthly(rate);
  const grown = (1 + i) ** months;
  return i ? (principal * i * grown) / (grown - 1) : principal / months;
}
/** What is owed today on a loan with this many EMIs to go. */
export function owedOn(emi: number, rate: number, months: number): number {
  const i = monthly(rate);
  return i ? (emi * (1 - (1 + i) ** -months)) / i : emi * months;
}
/** Paying `extra` now and the same EMI after it: how many are left, and the interest that is never charged. */
export function payEarly(emi: number, rate: number, months: number, extra: number): { months: number; saved: number } | undefined {
  const owed = owedOn(emi, rate, months);
  if (extra >= owed) return { months: 0, saved: emi * months - owed };
  let left = owed - extra;
  let [n, paid] = [0, extra];
  while (left > 0.5 && n < 1200) {
    left *= 1 + monthly(rate);
    const now = Math.min(emi, left);
    left -= now;
    paid += now;
    n++;
  }
  return n < 1200 ? { months: n, saved: emi * months - paid } : undefined;
}
/** A bank adds interest to a fixed deposit every quarter. */
export const depositAfter = (principal: number, rate: number, months: number) => principal * (1 + rate / 400) ** (months / 3);
/** The same sum put in every month, at its end, and whatever was there before. */
export function savedAfter(each: number, months: number, rate = 0, already = 0): number {
  const i = monthly(rate);
  return (i ? (each * ((1 + i) ** months - 1)) / i : each * months) + already * (1 + i) ** months;
}
export function monthsFor(needed: number, each: number, rate = 0): number {
  const i = monthly(rate);
  // A hair under a whole month is that month, not the next one.
  return Math.ceil((i ? Math.log(1 + (needed * i) / each) / Math.log(1 + i) : needed / each) - 1e-9);
}
export const priceAfter = (price: number, rate: number, months: number) => price * (1 + rate / 100) ** (months / 12);
