import { nextQuestion, read, type Book } from '../core/about.ts';
import { todayState } from '../core/money.ts';
import { bigOrder, paidOf } from '../core/share.ts';
import type { Category, Spend } from '../core/types.ts';
import { dayPart } from './now.ts';

/** `again` is how many shared the last big order, offered first. */
export type HomeQuestion =
  | { kind: 'splits'; id: string; spendId: string; subject: string; usual: number; again?: number }
  | { kind: 'worth'; id: string; spendId: string; subject: string };
export const askedAt = (q: HomeQuestion) => ({ at: q.kind === 'splits' ? 'shared_spend' : 'morning_after', subject: q.subject }) as const;

/** A night out ends after midnight, so the day turns at 5 am. */
const DAY_TURNS = 5;
const WEEK = 7 * 86_400_000;

/** They were told it was fine for that day, or had planned it. Either way they had thought about it. */
function easy(s: Spend, spends: Spend[], c: Category) {
  const before = spends.filter((x) => x !== s && new Date(x.at) <= new Date(s.at));
  return !!s.planned || s.amount <= todayState(c, before, new Date(s.at)).left;
}

function worthAsking(l: { spends: Spend[]; categories: Category[] }, book: Book, now: Date): Spend | undefined {
  const turn = (back: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, DAY_TURNS);
  const askedThisWeek = book.asked.some((a) => a.id.startsWith('worth:') && now.getTime() - new Date(a.at).getTime() < WEEK);
  return l.spends
    .filter((s) => s.source === 'moment' && new Date(s.at) >= turn(1) && new Date(s.at) < turn(0))
    .flatMap((s) => {
      const c = l.categories.find((k) => k.id === s.categoryId);
      // Nobody needs to defend a bus ticket, milk or medicine.
      if (!c || !(c.icon === 'food' || c.icon === 'shopping')) return [];
      return easy(s, l.spends, c) ? (askedThisWeek ? [] : [{ s, easy: 1 }]) : [{ s, easy: 0 }];
    })
    .sort((a, b) => a.easy - b.easy || paidOf(b.s) - paidOf(a.s))[0]?.s;
}

type CachedQuestion = { categories: Category[]; book: Book; at: number; urgent: boolean; last?: string; result: HomeQuestion | undefined };
const questionCache = new WeakMap<Spend[], CachedQuestion[]>();

/**
 * The one question for Home now, or none. `urgent` means something on Home can't wait: "Worth it?" then stays away.
 * A shared order is still asked about, because the answer may be what brings the budget back. `last` is never raised twice.
 */
export function homeQuestion(l: { spends: Spend[]; categories: Category[] }, book: Book, now: Date, { urgent, last }: { urgent: boolean; last?: string }): HomeQuestion | undefined {
  const at = +now;
  const list = questionCache.get(l.spends);
  const hit = list?.find((c) => c.at === at && c.categories === l.categories && c.book === book && c.urgent === urgent && c.last === last);
  if (hit) return hit.result;

  let result: HomeQuestion | undefined;
  const big = bigOrder(l.spends, l.categories, now);
  if (big && big.spend.id !== last) {
    const subject = big.spend.categoryId;
    const known = read(book, [`splits:${subject}`], now).have[`splits:${subject}`];
    // What they said last time is only a suggestion now, so the picker decides as if it weren't known yet.
    const unknown = { ...book, facts: book.facts.filter((f) => f.key !== 'splits') };
    const q = known === 1 ? undefined : nextQuestion(unknown, { at: 'shared_spend', subject }, now);
    if (q) result = { kind: 'splits', id: q.id, spendId: big.spend.id, subject, usual: big.usual, ...(known && { again: known }) };
  }
  if (!result && !urgent && dayPart(now) === 'morning') {
    const bought = worthAsking(l, book, now);
    const q = bought && bought.id !== last && nextQuestion(book, { at: 'morning_after', subject: bought.merchant }, now);
    if (q) result = { kind: 'worth', id: q.id, spendId: bought.id, subject: bought.merchant };
  }

  const entry: CachedQuestion = { categories: l.categories, book, at, urgent, last, result };
  if (!list) questionCache.set(l.spends, [entry]);
  else {
    if (list.length >= 4) list.shift();
    list.push(entry);
  }
  return result;
}

