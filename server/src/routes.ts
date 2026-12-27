import type { AskRoute } from '../../app/src/core/ask.ts';
import { dayIn } from '../../app/src/core/when.ts';
import type { Period } from '../../app/src/i18n/plan.ts';
import { saysPaid, saysYesterday, setsAside } from '../../app/src/services/paid.ts';
import { guessCategory, itemIn, saidPrices, tokens } from '../../app/src/services/parse.ts';
import { MAX_ASKS, refused, routeOffline } from '../../app/src/services/route.ts';
import { wholeRupees } from './documents.ts';
import type { CategoryHint } from './provider.ts';

export const PERIODS = ['today', 'yesterday', 'this_week', 'last_week', 'this_month', 'last_month'] as const satisfies readonly Period[];
/** What the model answers when they named no budget. */
export const NO_BUDGET = 'none';
export const GOAL = 'goal';
/** The app can add a payment to today or yesterday. Any other day has to be left out, not moved. */
export const DAYS = ['today', 'yesterday', 'another_day'] as const;

export type ToolCall = { function: { name: string; arguments: string } };
type Args = Partial<Record<'amount' | 'category' | 'item' | 'from' | 'to' | 'period' | 'about' | 'day' | 'name', unknown>>;

const PLAIN: Record<string, AskRoute> = {
  show_goal: { kind: 'goal' }, show_today: { kind: 'today' }, show_top_category: { kind: 'top_category' },
  show_what_you_did: { kind: 'did' }, ask_the_shops: { kind: 'shop' }, cannot_answer: { kind: 'unknown' },
};

export const byName = (categories: CategoryHint[], name: unknown) =>
  typeof name === 'string' ? categories.find((c) => c.name.toLowerCase() === name.trim().toLowerCase())?.id : undefined;

/** An amount counts only if it was really said, and "on the 28th" is not an amount. */
function saidAmount(value: unknown, heard: string): number | undefined {
  const amount = wholeRupees(value);
  // Only the words left over are used, so it doesn't matter which day it is here.
  return amount && saidPrices(dayIn(heard, new Date()).rest).includes(amount) ? amount : undefined;
}

const words = (s: string) => ` ${tokens(s.toLowerCase()).join(' ')} `;
/** Their own word for what they want to buy. A budget's name, "food", is not a thing to buy. */
function saidItem(value: unknown, heard: string, amount: number, categories: CategoryHint[]): string | undefined {
  const item = typeof value === 'string' ? value.trim() : '';
  if (!item || item.length > 40 || !words(item).trim() || !words(heard).includes(words(item)) || saidPrices(item).includes(amount)) return undefined;
  return guessCategory(item, categories) && !itemIn(item, categories) ? undefined : item;
}

/** One call, checked against what was heard. Undefined when it can't be trusted. */
function readCall({ function: { name, arguments: json } }: ToolCall, heard: string, categories: CategoryHint[]): AskRoute | undefined {
  if (Object.hasOwn(PLAIN, name)) return PLAIN[name];
  let args: Args | null;
  try {
    args = JSON.parse(json) as Args | null;
  } catch {
    return undefined;
  }
  if (!args || typeof args !== 'object') return undefined;
  if (name === 'show_next_payment') {
    const called = typeof args.name === 'string' ? args.name.trim() : '';
    return { kind: 'next_debit', ...(called.length <= 40 && words(called).trim() && words(heard).includes(words(called)) && { name: called }) };
  }
  const categoryId = byName(categories, args.category);
  if (name === 'show_category_left') return categoryId ? { kind: 'category_left', categoryId } : undefined;
  if (name === 'plan_purchase') {
    const amount = saidAmount(args.amount, heard);
    // Without a real price there is nothing to plan, but what is left still answers them.
    if (!amount) return categoryId ? { kind: 'category_left', categoryId } : undefined;
    const item = saidItem(args.item, heard, amount, categories);
    // "What about 800?" belongs to the question before it, which only the phone remembers.
    if (!categoryId && !item && routeOffline(heard, categories).kind === 'unknown') return { kind: 'unknown' };
    return { kind: 'plan', amount, ...(categoryId && { categoryId }), ...(item && { item }) };
  }
  if (name === 'add_spend') {
    const amount = saidAmount(args.amount, heard);
    if (!amount) return undefined;
    const item = saidItem(args.item, heard, amount, categories);
    const what = { amount, ...(categoryId && { categoryId }), ...(item && { item }) };
    // "Plan dinner for 1200" and "31 ko dinner 1200" are still to come, whatever the model made of them. A plan asks before it does anything.
    if (setsAside(heard) || (dayIn(heard, new Date()).on && !saysPaid(heard) && !saysYesterday(heard) && args.day !== 'today')) return { kind: 'plan', ...what };
    if (args.day === 'today') return { kind: 'log', ...what };
    return args.day === 'yesterday' && saysYesterday(heard) ? { kind: 'log', ...what, yesterday: true } : { kind: 'unknown' };
  }
  if (name === 'move_money') {
    const amount = saidAmount(args.amount, heard);
    const [from, to] = [byName(categories, args.from), byName(categories, args.to)];
    return amount && from && to && from !== to ? { kind: 'move', amount, from, to } : undefined;
  }
  if (name === 'show_spent') {
    const period = PERIODS.find((p) => p === args.period);
    // A budget they don't have must not turn into the total of all the others.
    if (!period || (!categoryId && args.category !== NO_BUDGET)) return undefined;
    return { kind: 'spent', period, ...(categoryId && { categoryId }) };
  }
  if (name === 'stop_mentioning') {
    const about = byName(categories, args.about) ?? (args.about === GOAL ? GOAL : undefined);
    return about ? { kind: 'quiet', about } : undefined;
  }
  return undefined;
}

/** The app acts on the first, and shows the others under it. */
const rank = (r: AskRoute) => (r.kind === 'plan' ? 0 : r.kind === 'log' || r.kind === 'move' || r.kind === 'quiet' ? 1 : 2);

/** Everything the model heard, checked, with the one to act on first. Empty when none of it can be used. */
export function readRoutes(calls: ToolCall[], heard: string, categories: CategoryHint[]): AskRoute[] {
  const all = calls.flatMap((c) => readCall(c, heard, categories) ?? []).map((r): AskRoute => (refused(r, heard) ? { kind: 'unknown' } : r));
  const asks = all.filter((r, i) => r.kind !== 'unknown' && all.findIndex((x) => JSON.stringify(x) === JSON.stringify(r)) === i);
  if (!asks.length) return all.slice(0, 1);
  // A plan says what happens to the goal and to its own budget, so those are not separate questions.
  const plans = asks.filter((r) => r.kind === 'plan');
  const covered = (r: AskRoute) => plans.length > 0 && (r.kind === 'goal' || (r.kind === 'category_left' && plans.some((p) => p.categoryId === r.categoryId)));
  return asks.filter((r) => !covered(r)).sort((a, b) => rank(a) - rank(b)).slice(0, MAX_ASKS);
}
