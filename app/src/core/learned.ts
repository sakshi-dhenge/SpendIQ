import { budgetOfKind, isFinance, possibleLender, NO_BUDGET, placeFor, placeOf, type Kind } from './merchants.ts';
import { countsAsSpent, inMonth } from './money.ts';
import { plain } from './subscriptions.ts';
import type { CategoryIcon, Spend } from './types.ts';

/** What is known about one payee beyond the rules. A budget is there only when the person chose it. */
export type Learned = { name: string; kind?: Kind; categoryId?: string; by: 'ai' | 'you' };
export type LearnedBook = Record<string, Learned>;

/** One payee, however the bank spaced or capitalised it. */
export const payeeKey = (merchant: string) => plain(merchant).replaceAll(' ', '');

/** Payments read from somewhere, so `merchant` is a payee. In what the person told us it is the thing they bought. */
const READ = new Set<Spend['source']>(['sms', 'statement', 'upi_lite', 'receipt']);
export const NOBODY = 'unknownpayee';

/** Two payments to "Unknown payee" can be two shops, and one person can be paid for many things. */
export function isOnePayee(s: Pick<Spend, 'merchant' | 'place' | 'source'>): boolean {
  const kind = placeFor(s)?.kind;
  return READ.has(s.source) && !['', NOBODY].includes(payeeKey(s.merchant)) && kind !== 'person' && kind !== 'cash';
}

/** People are paid by UPI or bank transfer and never by card, so without a card a name with nothing of a shop in it stays on the phone. */
const maybePerson = (s: Spend) => !s.card || /^\d{12}$/.test(s.ref ?? '');

/** The person chose a budget for this one payment. An answer about its shop doesn't change it. */
export const chosenAlone = (s: Spend) => s.needsReview === false && s.place?.by !== 'you';

/** This month's payees that nothing has placed yet, largest first. People, cash and payees without a name aren't asked about. */
export function leftOver(spends: Spend[], now: Date): { merchant: string; total: number; count: number }[] {
  const rows = new Map<string, { merchant: string; total: number; count: number }>();
  for (const s of spends) {
    if (s.place || possibleLender(s.merchant) || !countsAsSpent(s) || !inMonth(s.at, now) || !isOnePayee(s) || (placeFor(s)?.kind ?? 'local') !== 'local' || maybePerson(s)) continue;
    const key = payeeKey(s.merchant);
    const row = rows.get(key) ?? { merchant: s.merchant, total: 0, count: 0 };
    rows.set(key, { ...row, total: row.total + s.amount, count: row.count + 1 });
  }
  return [...rows.values()].sort((a, b) => b.total - a.total);
}

const KIND_OF: Partial<Record<CategoryIcon, Kind>> = { food: 'eating_out', groceries: 'grocery', shopping: 'store', travel: 'travel' };

/** What to remember after the person chose a budget. Their choice changes what a place is only when the two don't agree. */
export function lesson(merchant: string, categoryId: string, icon: CategoryIcon | undefined, kind?: Kind, had?: Learned): Learned {
  const place = placeOf(merchant);
  const known = place?.sure ? place.kind : had?.kind ?? place?.kind;
  // With no budget, a place that is still "food" would be put back under Food.
  const none = categoryId === NO_BUDGET;
  const fits = known && ((place?.sure && !none && !isFinance(known)) || budgetOfKind(known) === categoryId);
  return { name: (!place?.sure && had?.name) || place?.name || merchant, kind: kind ?? (fits ? known : (icon && KIND_OF[icon]) ?? (none ? undefined : known) ?? 'local'), categoryId, by: 'you' };
}

/** Puts what was learned on the payments it is about. The person's word beats everything, and AI only fills what the rules left. */
export function withLearned(rows: Spend[], book: LearnedBook): Spend[] {
  let changed = false;
  const out = rows.map((s) => {
    const known = isOnePayee(s) ? book[payeeKey(s.merchant)] : undefined;
    if (!known?.kind || (known.by === 'you' && chosenAlone(s)) || (known.by === 'ai' && (isFinance(known.kind) || String(known.kind) === 'finance' || s.purpose || s.place?.by === 'you' || placeOf(s.merchant)?.sure || isFinance(placeOf(s.merchant)?.kind)))) return s;
    // AI may choose a budget only while nobody has.
    const open = known.by === 'ai' && s.needsReview && s.categoryId === NO_BUDGET;
    const categoryId = known.by === 'you' ? known.categoryId ?? s.categoryId : open ? budgetOfKind(known.kind) : s.categoryId;
    const needsReview = known.by === 'you' ? false : open ? undefined : s.needsReview;
    if (s.categoryId === categoryId && s.needsReview === needsReview && s.place?.name === known.name && s.place.kind === known.kind && s.place.by === known.by) return s;
    changed = true;
    return { ...s, categoryId, needsReview, place: { name: known.name, kind: known.kind, by: known.by } };
  });
  return changed ? out : rows;
}

/** Puts payments an older version of the rules read into the budget today's rules give. What the person chose stays. */
export function sortedAgain(rows: Spend[]): Spend[] {
  let changed = false;
  const out = rows.map((s) => {
    const byRule = s.needsReview === true || (s.source === 'sms' && s.needsReview === undefined);
    if (!READ.has(s.source) || !byRule || s.place?.by === 'you' || s.planned) return s;
    const place = s.purpose ? placeFor(s) : placeOf(s.merchant);
    if (s.place && !isFinance(place?.kind) && place?.kind !== 'bills') return s;
    if (!place || (!isFinance(place.kind) && s.source !== 'sms' && s.categoryId !== NO_BUDGET)) return s;
    const needsReview = place.sure || isFinance(place.kind) ? undefined : true;
    if (!s.place && s.categoryId === place.categoryId && s.needsReview === needsReview) return s;
    changed = true;
    return { ...s, categoryId: place.categoryId, needsReview, ...(s.place && { place: undefined }) };
  });
  return changed ? out : rows;
}
