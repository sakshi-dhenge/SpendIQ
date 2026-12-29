/** Turns Document AI's answer into spends. Nothing here calls Sarvam. */

import type { DocumentKind, NewSpend } from './provider.ts';

/** Below this, Document AI's own score sends the row to the user. */
const MIN_CONFIDENCE = 0.7;
const MAX_AMOUNT = 1_000_000_000;

/** One spend before it has a category. */
export type Row = {
  at: string;
  merchant: string;
  amount: number;
  ref?: string;
  review?: boolean;
  /** Keep exact printed units for the phone's balance check, before the ledger rounds to whole rupees. */
  check?: { debit: number; balance: number | null; dated: boolean };
  /** What the category question sees. Never returned to the app. */
  hint: string;
};

type Json = Record<string, unknown>;
const isJson = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** A non-negative whole amount, or 0 for anything that isn't one. */
export function wholeRupees(value: unknown): number {
  const text = typeof value === 'string' ? value.replace(/₹|,|\s|rs\.?|inr/gi, '') : value;
  if (typeof text !== 'number' && (typeof text !== 'string' || text === '')) return 0;
  const n = Math.round(Number(text));
  return n > 0 && n <= MAX_AMOUNT ? n : 0;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH = MONTHS.join('|');
const pad = (n: number) => String(n).padStart(2, '0');

/** The calendar day in India, whatever clock the server runs on. */
export const indiaDay = (now: Date) => new Date(now.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);

function isoDay(year: number, month: number, day: number): string | undefined {
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? `${year}-${pad(month)}-${pad(day)}` : undefined;
}

export type ReadDay = { day: string; certain: boolean };

/** Indian documents print the day first. A date without a year is the latest one that isn't in the future. */
export function readDay(printed: unknown, today: string): ReadDay | undefined {
  const text = str(printed).toLowerCase();
  const build = (year: string | undefined, month: number, day: string): ReadDay | undefined => {
    if (year) {
      const found = isoDay(Number(year) + (year.length === 2 ? 2000 : 0), month, Number(day));
      return found ? { day: found, certain: found <= today } : undefined;
    }
    const thisYear = Number(today.slice(0, 4));
    const found = [thisYear, thisYear - 1].map((y) => isoDay(y, month, Number(day))).find((d) => d !== undefined && d <= today);
    return found ? { day: found, certain: false } : undefined;
  };
  if (/\btoday\b|आज/.test(text)) return { day: today, certain: false };
  if (/\byesterday\b/.test(text)) return { day: indiaDay(new Date(Date.parse(`${today}T00:00:00+05:30`) - 86_400_000)), certain: false };

  let m = text.match(/(?<!\d)(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/);
  if (m) return build(m[1], Number(m[2]), m[3]);
  m = text.match(/(?<!\d)(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?!\d)/);
  if (m) {
    const dayFirst = build(m[3], Number(m[2]), m[1]);
    const monthFirst = build(m[3], Number(m[1]), m[2]);
    return dayFirst ?? (monthFirst && { ...monthFirst, certain: false });
  }
  m = text.match(new RegExp(`(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?[-/., ]*(${MONTH})[a-z]*(?:[-/., ']*(\\d{4}|\\d{2})(?![\\d:]))?`));
  if (m) return build(m[3], MONTHS.indexOf(m[2]) + 1, m[1]);
  m = text.match(new RegExp(`\\b(${MONTH})[a-z]*[-/., ]*(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?(?:[-/., ']*(\\d{4}))?`));
  if (m) return build(m[3], MONTHS.indexOf(m[1]) + 1, m[2]);
  return undefined;
}

export function readTime(printed: unknown): string | undefined {
  const m = str(printed).toLowerCase().match(/(?<!\d)(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*([ap])?/);
  if (!m) return undefined;
  const hour = m[3] && Number(m[1]) <= 12 ? (Number(m[1]) % 12) + (m[3] === 'p' ? 12 : 0) : Number(m[1]);
  return hour < 24 && Number(m[2]) < 60 ? `${pad(hour)}:${m[2]}:00` : undefined;
}

const tidyName = (text: string) =>
  text
    .replace(/(?<![\p{L}\p{N}])[x*•]{2,}[\s-]*\d*(?![\p{L}\p{N}])/giu, ' ')
    .replace(/[\p{L}\p{N}]*\p{Nd}(?:[\s-]?\p{Nd}){3,}[\p{L}\p{N}]*/gu, ' ')
    .replace(/[\s/|]+/g, ' ')
    .replace(/^[\s:,.*#-]+|[\s:,.*#-]+$/g, '')
    .slice(0, 60)
    .trim();

/** The payee without phone, account and card numbers. A UPI handle is used only when there is no other name. */
export function cleanMerchant(value: unknown): string {
  const text = str(value);
  return tidyName(text.replace(/\S+@\S+/g, ' ')) || tidyName(text.match(/([\p{L}\p{M}.]{3,})@\S+/u)?.[1] ?? '');
}

/** Only a 12-digit UPI or IMPS reference, or a bank UTR, so an account or card number can't pass as one. */
export function cleanRef(value: unknown): string | undefined {
  const ref = str(value).replace(/\s/g, '').toUpperCase();
  return /^(\d{12}|[A-Z]{4}(?=.*\d{6})[A-Z0-9]{8,18})$/.test(ref) ? ref : undefined;
}

/** Follows Extract's annotations, which mirror its result. */
const noteAt = (notes: unknown, path: (string | number)[]): Json =>
  path.reduce<unknown>((at, key) => (at as Json | undefined)?.[key], notes) as Json | undefined ?? {};

/** Debits only. A row we can't fully trust is kept and marked for review, never dropped or guessed. */
export function rowsFromExtract(kind: DocumentKind, result: unknown, annotations: unknown, now: Date): Row[] {
  if (!isJson(result)) return [];
  const today = indiaDay(now);
  const listed: unknown[] = Array.isArray(result.rows) ? result.rows : [];
  const raw: [(string | number)[], unknown][] = kind === 'receipt' ? [[[], result]] : listed.map((r, i) => [['rows', i], r]);
  const rows: Row[] = [];
  let previous: string | undefined;

  for (const [path, r] of raw) {
    if (!isJson(r)) continue;
    const dateNote = noteAt(annotations, [...path, 'date']);
    const amountNote = noteAt(annotations, [...path, 'debit']);
    // Some statements print a date once for several rows.
    const read = readDay(r.date, today) ?? readDay(dateNote.normalized_value, today) ?? { day: previous ?? today, certain: false };
    previous = read.day;

    const amount = wholeRupees(r.debit);
    if (amount === 0 || /fail|declin|cancel|revers|विफल/i.test(str(r.status))) continue;

    const merchant = cleanMerchant(r.payee);
    const time = readTime(r.time);
    // Topping up UPI Lite only moves money. Its own history counts it when it is spent.
    const isTopUp = /upi\s*lite/i.test(merchant);
    const scores = [dateNote.confidence, amountNote.confidence].filter((s) => typeof s === 'number');
    const check = kind === 'statement' && typeof r.debit === 'number' && (r.balance === null || (typeof r.balance === 'number' && Number.isFinite(r.balance)))
      && (r.credit == null || r.credit === 0)
      ? { debit: Math.round(r.debit * 100), balance: r.balance === null ? null : Math.round(r.balance * 100), dated: !!readDay(r.date, today)?.certain } : undefined;
    rows.push({
      ...(check && { check }),
      at: time ? `${read.day}T${time}` : read.day,
      merchant: merchant || 'Unknown payee',
      amount,
      ref: cleanRef(r.reference),
      review: !read.certain || !merchant || isTopUp || wholeRupees(r.credit) > 0 || scores.some((s) => s < MIN_CONFIDENCE),
      hint: [merchant, cleanMerchant(r.items)].filter(Boolean).join(': '),
    });
  }

  // A payment reference is unique. A repeated one is an account number, and the app would merge those spends into one.
  const uses = new Map<string, number>();
  for (const { ref } of rows) if (ref) uses.set(ref, (uses.get(ref) ?? 0) + 1);
  return rows.map((row) => (row.ref && uses.get(row.ref)! > 1 ? { ...row, ref: undefined } : row));
}

export const toSpend = (row: Row, source: DocumentKind, categoryId: string, sure: boolean): NewSpend => ({
  at: row.at,
  merchant: row.merchant,
  amount: row.amount,
  categoryId,
  source,
  ...(row.ref && { ref: row.ref }),
  ...(row.check && { check: row.check }),
  ...((row.review || !sure) && { needsReview: true }),
});
