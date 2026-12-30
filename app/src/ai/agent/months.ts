import { bookOf, isSpent, monthOf, type Entry } from '../../core/book.ts';
import { monthName, rupees } from '../../core/format.ts';
import { isCard } from '../../core/banks.ts';
import { paidOf } from '../../core/share.ts';
import { apartOf } from '../../core/where.ts';
import { payeeOf, type ToolCtx } from './context.ts';
import { bank, cardName, day } from './facts.ts';
import { ALL, placeKey, type Fact } from './meaning.ts';
import { monthKey } from './reader.ts';
import type { Sheet } from './sheet.ts';

const pays = (n: number) => (n === 1 ? '1 payment' : `${n} payments`);
const sum = (all: Entry[]) => Math.round(all.reduce((n, e) => n + e.s.amount, 0));

const APART: Record<string, string> = { loan: 'loans and EMIs', invest: 'investing', insurance: 'insurance', subscription: 'subscriptions', goal: 'paid for a goal' };
/** What this month and the last took, with what the app keeps apart from spending named beside it, so that "in all" has one meaning. */
export function monthsSheet(ctx: ToolCtx): Sheet {
  const { l, now } = ctx;
  const facts: Fact[] = [];
  const first = bookOf(l.spends).rows.filter((e) => e.paid).map((e) => e.day).sort()[0];
  const lines = [0, 1].flatMap((back) => {
    const at = back ? new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999) : now;
    const month = monthKey(at);
    const rows = (bookOf(l.spends).months.get(monthOf(at)) ?? []).filter((e) => e.ts <= +at && isSpent(e));
    const apart = apartOf(l.spends, at);
    if (!rows.length && !apart.length) return [];
    const spent = sum(rows);
    const besides = Math.round(apart.reduce((n, x) => n + x.total, 0));
    const cash = sum(rows.filter((e) => e.kind === 'cash'));
    facts.push({ amount: spent, is: 'spent', of: ALL, month }, ...(besides ? [{ amount: spent + besides, is: 'spent', of: ALL, month, part: 'everything' } as Fact, { amount: besides, is: 'spent', of: 'regular', month } as Fact] : []), ...(cash ? [{ amount: cash, is: 'spent', of: 'kind cash', month, names: ['cash', 'ATM'] } as Fact, { amount: spent - cash, is: 'spent', of: ALL, month, part: 'cash' } as Fact] : []));
    for (const x of apart) facts.push({ amount: Math.round(x.total), is: 'spent', of: x.id === 'subscription' ? 'plan' : x.id, month, part: 'everything' });
    const starts = first && first.startsWith(month) && Number(first.slice(8)) > 3 ? ` The first payment that was seen is from ${day(first)}, so the month isn't whole.` : '';
    return [`${back ? `last month, all of ${monthName(at, 'en-IN')}` : `this month, 1 to ${day(now)}`}: ${rupees(spent)} in everyday spending, from banks and cards alike, with refunds taken off and without paying a card's bill, which was counted when they bought.${besides ? ` Besides that ${apart.map((x) => `${rupees(x.total)} on ${APART[x.id] ?? x.id}`).join(', ')}, so ${rupees(spent + besides)} with everything.` : ''}${cash ? ` ${rupees(cash)} of everyday spending is cash from an ATM, and ${rupees(spent - cash)} is everyday spending without it.` : ''}${starts}`];
  });
  const back = bookOf(l.spends).rows.filter((e) => e.s.refunded && e.ts <= +now && +now - e.ts < 62 * 86_400_000);
  if (back.length) lines.push(`came back: ${back.slice(-4).map((e) => { const [paid, off] = [Math.round(paidOf(e.s)), Math.round(e.s.refunded!.amount)]; facts.push({ amount: paid, is: 'spent', of: placeKey(e.name), names: [payeeOf(ctx, e.s.id)] }, { amount: off, is: 'diff', of: placeKey(e.name), names: [payeeOf(ctx, e.s.id)] }); return `${rupees(off)} of the ${rupees(paid)} paid to ${payeeOf(ctx, e.s.id)} on ${day(e.day)}`; }).join('; ')}. Every total has it taken off already.`);
  // Which bank or card their payments came from, since the first one that was seen.
  const by = new Map<string, Entry[]>();
  for (const e of bookOf(l.spends).rows) if (e.paid && e.s.account && e.ts <= +now) by.set(e.s.account, [...(by.get(e.s.account) ?? []), e]);
  if (by.size > 1 && first) lines.push(`paid from, since ${day(first)}: ${[...by].map(([account, all]) => ({ account, all, n: sum(all) })).sort((a, b) => b.n - a.n).slice(0, 5).map(({ account, all, n }) => { facts.push({ amount: n, is: 'spent', of: isCard(account) ? `cards:${account}` : account, part: 'account' }); const last = all.sort((a, b) => b.ts - a.ts)[0]; return `${isCard(account) ? cardName(account) : bank(account)} ${rupees(n)} in ${pays(all.length)}, the last ${rupees(last.s.amount)} to ${payeeOf(ctx, last.s.id)} on ${day(last.day)}`; }).join('; ')}.`);
  return { lines, facts };
}

/** The last bill of a card that was paid, and the day. */
export function paidBill({ l, now }: Pick<ToolCtx, 'l' | 'now'>, account: string): { amount: number; on: string } | undefined {
  const told = (l.told ?? []).filter((r) => Date.parse(r.at) <= +now);
  const bill = told.filter((r) => r.kind === 'bill' && r.account === account).sort((a, b) => b.at.localeCompare(a.at))[0];
  const paid = bill && told.filter((r) => r.at > bill.at && ((r.kind === 'paid' && r.account === account) || (r.kind === 'bill paid' && Math.abs(r.amount - bill.amount) <= 1))).sort((a, b) => b.at.localeCompare(a.at))[0];
  return paid && paid.amount >= bill.amount - 1 ? { amount: Math.round(bill.amount), on: paid.at.slice(0, 10) } : undefined;
}
/** Cards they paid with in the last weeks that no line speaks of yet. */
export const usedLately = ({ l, now }: Pick<ToolCtx, 'l' | 'now'>, known: string[]): string[] => [...new Set(bookOf(l.spends).rows.flatMap((e) => (e.paid && e.s.account && isCard(e.s.account) && +now - e.ts < 60 * 86_400_000 && e.ts <= +now && !known.includes(e.s.account) ? [e.s.account] : [])))];
