import { CHOSEN, chosenIn, middleOf } from '../../../brain/habits.ts';
import { insightsOf } from '../../../brain/insights/index.ts';
import { waysOf, YOUNG } from '../../../brain/ways.ts';
import { bookOf, groupOf, isSpent, monthOf, type Entry } from '../../../core/book.ts';
import { asOf } from '../../../core/days.ts';
import type { MonthPlan } from '../../../core/plan.ts';
import { outcomeOf, type WhatIf } from '../../../core/whatIf.ts';
import { insightWords } from '../../../i18n/insights.ts';
import { partName } from '../../../i18n/screen.ts';
import { wayWords } from '../../../i18n/ways.ts';
import { payeeOf, type ToolCtx } from '../context.ts';
import { ALL, placeKey, type Fact } from '../meaning.ts';
import { amountsOf } from '../proof.ts';
import { claimsIn, monthKey, type Is } from '../reader.ts';

/** The meanings of amounts that only one tool tells: a habit and what less of it keeps, the small payments, a plan, a "what if". */

const EN = 'en-IN';
const AT_ALL_TIMES = new Set<Is>(['bank', 'overdrawn', 'free', 'stays', 'left', 'limit', 'owed', 'minimum', 'pay', 'saved', 'target', 'to_go']);
const sum = (rows: Entry[]) => Math.round(rows.reduce((n, e) => n + e.s.amount, 0));
const by = <K>(rows: Entry[], key: (e: Entry) => K) => { const out = new Map<K, Entry[]>(); for (const e of rows) out.set(key(e), [...(out.get(key(e)) ?? []), e]); return out; };
const thisMonth = ({ l, now }: Pick<ToolCtx, 'l' | 'now'>) => (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now);
type Asked = Pick<ToolCtx, 'l' | 'now' | 'talk'>;
const atPlaces = (rows: Entry[], ctx: Asked, more: Partial<Fact>): Fact[] => [...by(rows, (e) => e.key).values()].map((all) => ({ amount: sum(all), is: 'spent', of: placeKey(all[0].name), names: [...new Set([payeeOf(ctx, all[0].s.id), all[0].name])], ...more }));

/** What they choose, kind by kind, with its places and its usual price. In the first days of a month the last one speaks. */
export function habitFacts(ctx: Asked): Fact[] {
  const { l, now } = ctx;
  const at = now.getDate() <= YOUNG ? asOf(1, now) : now;
  const month = monthKey(at);
  const rows = thisMonth(ctx);
  const unplaced = rows.filter((e) => groupOf(e, l.categories) === 'unsorted');
  return [
    ...CHOSEN.flatMap((kind): Fact[] => {
      const mine = chosenIn(l, at, kind);
      if (mine.length < 2) return [];
      const about = { of: `kind ${kind}`, names: [partName({ key: kind, name: '', kind, amount: 0, count: 0, ids: [] }, 'reason', l, EN)] };
      const each = middleOf(mine.map((e) => e.s.amount));
      return [{ amount: sum(mine), is: 'spent', ...about, month }, { amount: Math.round(each), is: 'each', ...about }, { amount: Math.round((each * Math.floor(mine.length / 2)) / 10) * 10, is: 'keeps', ...about }, ...atPlaces(mine, ctx, { month })];
    }),
    ...(unplaced.length ? [{ amount: sum(unplaced), is: 'spent', of: 'unsorted', month } as Fact, ...unplaced.map((e): Fact => ({ amount: Math.round(e.s.amount), is: 'spent', of: placeKey(e.name), names: [payeeOf(ctx, e.s.id)], month }))] : []),
    // A row gives its reason with a rounded price: "usually about ₹50".
    ...waysOf(l, now).flatMap((w) => amountsOf(wayWords(w, EN).why).map((n): Fact => ({ amount: n.value, is: 'each', of: w.id }))),
    // What the app notices is mostly about something that was paid. What it says is free or left is known from the ledger.
    ...insightsOf(l, now).flatMap((x) => { const { title, note } = insightWords(x, EN); return claimsIn([title, note].filter(Boolean).join('. '), new Map(), now, true).flatMap((c): Fact[] => (c.is.some((is) => AT_ALL_TIMES.has(is)) ? [] : [...new Set<Is>(['spent', ...c.is])].map((is) => ({ amount: c.said.value, is })))); }),
  ];
}
/** The payments under a small amount, and all of them. */
export function smallFacts(ctx: ToolCtx, under: number): Fact[] {
  const rows = thisMonth(ctx);
  const small = rows.filter((e) => e.s.amount < under);
  const month = monthKey(ctx.now);
  return [{ amount: sum(small), is: 'spent', of: 'small', month }, { amount: sum(rows), is: 'spent', of: ALL, month }, { amount: under, is: 'each', of: 'small' }, ...atPlaces(small, ctx, { month }).map((f) => ({ ...f, of: `small ${f.of}` }))];
}
/** `want` is what they said they want to save. */
export function planFacts(plan: MonthPlan, want: number[], { l }: ToolCtx): Fact[] {
  const { month } = plan;
  const about = (id: string) => ({ of: `plan ${id}`, names: [], ...(l.categories.some((c) => c.id === id) && { of: id }) });
  return [
    { amount: plan.anyway, is: 'bill', of: 'anyway', month },
    { amount: plan.anyway + plan.budgets.reduce((n, b) => n + b.limit, 0), is: 'usual', of: 'plan' },
    ...plan.budgets.flatMap((b): Fact[] => [{ amount: b.limit, is: 'limit', ...about(b.id), month }, { amount: b.usual, is: 'usual', ...about(b.id) }, ...(b.usual > b.limit ? (['diff', 'keeps'] as const).map((is): Fact => ({ amount: b.usual - b.limit, is, ...about(b.id), month })) : [])]),
    ...(plan.stays === undefined ? [] : [{ amount: Math.abs(plan.stays), is: plan.stays < 0 ? 'short' : 'stays', of: 'plan', month } as Fact, ...want.filter((n) => n > plan.stays!).map((n): Fact => ({ amount: n - plan.stays!, is: 'diff', of: 'plan' }))]),
  ];
}
/** The most a card gives back, and what it gives on an amount they named. */
export const backFacts = (text: string): Fact[] => amountsOf(text).map((n) => ({ amount: n.value, is: 'keeps', of: 'back' }));
export function whatIfFacts(w: WhatIf): Fact[] {
  const o = outcomeOf(w, w.keeps);
  const of = 'what if';
  return ([[w.keeps, 'keeps'], [w.usual, 'usual'], [w.each, 'each'], [o.short?.was, 'short'], [o.short?.now, 'short']] as const)
    .flatMap(([n, is]): Fact[] => (n ? [{ amount: Math.round(n), is, of }] : []))
    .concat({ amount: Math.round(o.year), is: 'keeps', of, year: true })
    .concat(o.limit && w.budget ? [{ amount: o.limit, is: 'limit', of: w.budget.id, month: w.next }] : [], w.payments.map((p) => ({ amount: Math.round(p.amount), is: 'spent', month: w.month })));
}
