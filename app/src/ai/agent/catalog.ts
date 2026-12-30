import { bookOf } from '../../core/book.ts';
import { isCard } from '../../core/banks.ts';
import { cardOf } from '../../core/cards.ts';
import { goalsNow } from '../../core/goal.ts';
import { dayKey, hasGoal } from '../../core/money.ts';
import type { RepeatIs } from '../../brain/nextMonth.ts';
import { payeeOf, type ToolCtx } from './context.ts';
import { accountName, cardName, groupsOf, nextPayday, partOf } from './facts.ts';
import { duesOf } from './sheet.ts';

/**
 * What there is about this person and what it is called: the names, the days and how each thing stands, and no amount. Whoever puts a
 * question into a form (`form.ts`) picks from it, and an amount is only ever worked out for a form.
 */
const PLACES = 90, LONG = 860;
const GROUP: Record<RepeatIs, string> = { rent: 'rent', loan: 'loans', plan: 'subscriptions', invest: 'investing', insurance: 'insurance', bills: 'phone, power and other bills', person: 'to people', other: 'other' };
export function catalogOf(ctx: ToolCtx): string[] {
  const { l, now } = ctx;
  const all = bookOf(l.spends).rows.filter((e) => (e.paid || e.s.refunded) && e.ts <= +now).sort((a, b) => b.ts - a.ts);
  const accounts = [...new Set([...all.flatMap((e) => e.s.account ?? []), ...(l.told ?? []).flatMap((t) => t.account ?? [])])];
  const { all: dues, unsure } = duesOf(ctx), pay = nextPayday(ctx);
  const cards = [...new Set(accounts.filter(isCard).map(cardName))].map((name) => {
    const own = accounts.filter((a) => isCard(a) && cardName(a) === name), kind = own.map((a) => cardOf(l, a, now)?.name).find(Boolean);
    const bill = dues.find((d) => d.is === 'card' && d.name === `${name} bill`);
    return `${name}${kind ? ` (${kind})` : ''}, ${bill ? `its bill is due ${dayKey(bill.on)}` : own.some((a) => unsure.includes(a)) ? 'whether a bill waits isn\'t known' : 'no bill waits'}`;
  });
  const regular = Object.entries(GROUP).flatMap(([is, name]) => {
    const mine = dues.filter((d) => d.is === is);
    return mine.length ? [`${name}: ${mine.map((d) => `${d.name.replace(/, [^,]+,$/, '')} next ${dayKey(d.on)}`).join(', ')}`] : [];
  });
  const others = [...groupsOf(ctx)].filter(([id]) => !l.categories.some((c) => c.id === id));
  const lines = [
    all.length ? `payments seen: ${all.at(-1)!.day} to today` : 'payments seen: none yet',
    `pay: ${pay ? `the next is expected ${dayKey(pay)}` : 'its day isn\'t known'}`,
    `banks: ${[...new Set(accounts.filter((a) => !isCard(a)).map(accountName))].join(', ') || 'none seen'}`,
    `cards: ${cards.join('; ') || 'none seen'}`,
    `budgets: ${l.categories.map((c) => (partOf(c.id, ctx).toLowerCase() === c.id ? c.id : `${c.id} (${partOf(c.id, ctx)})`)).join(', ') || 'none'}`,
    `spent without a budget: ${others.map(([id, name]) => (name.toLowerCase() === id ? id : `${id} (${name})`)).join(', ') || 'nothing'}`,
    `every month by itself: ${regular.join('; ') || 'nothing seen'}`,
    `goals: ${hasGoal(l.goal) ? goalsNow(l, now).map((x) => `${x.goal.name}, by ${dayKey(x.g.by)}`).join('; ') : 'none'}`,
  ];
  const names = [...new Map(all.map((e) => [e.key, payeeOf(ctx, e.s.id)])).values()].slice(0, PLACES);
  for (const x of names) { const last = lines.length - 1; if (lines[last].startsWith('paid to') && lines[last].length + x.length + 2 < LONG) lines[last] += `, ${x}`; else lines.push(`paid to: ${x}`); }
  return lines;
}
