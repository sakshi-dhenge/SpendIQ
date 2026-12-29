import { CHOSEN, chosenIn, middleOf } from '../../../brain/habits.ts';
import { insightsOf } from '../../../brain/insights/index.ts';
import { waysOf, YOUNG } from '../../../brain/ways.ts';
import { bookOf, groupOf, isSpent, monthOf, type Entry } from '../../../core/book.ts';
import { asOf } from '../../../core/days.ts';
import type { MonthPlan } from '../../../core/plan.ts';
import { skipsIn } from '../../../core/skips.ts';
import { outcomeOf, type WhatIf } from '../../../core/whatIf.ts';
import { insightWords } from '../../../i18n/insights.ts';
import { partName } from '../../../i18n/screen.ts';
import { wayWords } from '../../../i18n/ways.ts';
import { payeeOf, type ToolCtx } from '../context.ts';
import { ALL, placeKey, type Fact } from '../meaning.ts';
import { amountsOf } from '../proof.ts';
import { monthKey } from '../reader.ts';

/** The meanings of amounts that only one tool tells: a habit and what less of it keeps, the small payments, a plan, a "what if". */

const EN = 'en-IN';
const sum = (rows: Entry[]) => Math.round(rows.reduce((n, e) => n + e.s.amount, 0));
const by = <K>(rows: Entry[], key: (e: Entry) => K) => { const out = new Map<K, Entry[]>(); for (const e of rows) out.set(key(e), [...(out.get(key(e)) ?? []), e]); return out; };
const thisMonth = ({ l, now }: ToolCtx) => (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now);
const atPlaces = (rows: Entry[], ctx: ToolCtx, more: Partial<Fact>): Fact[] => [...by(rows, (e) => e.key).values()].map((all) => ({ amount: sum(all), is: 'spent', of: placeKey(all[0].name), names: [...new Set([payeeOf(ctx, all[0].s.id), all[0].name])], ...more }));

/** What they choose, kind by kind, with its places and its usual price. In the first days of a month the last one speaks. */
export function habitFacts(ctx: ToolCtx): Fact[] {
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
    ...waysOf(l, now).flatMap((w) => amountsOf(wayWords(w, ctx.lang).why).map((n): Fact => ({ amount: n.value, is: 'each', of: w.id }))),
    // Everything the app notices is about something that was paid.
    ...insightsOf(l, now).flatMap((x) => { const { title, note } = insightWords(x, EN); return amountsOf([title, note].filter(Boolean).join('. ')).map((n): Fact => ({ amount: n.value, is: 'spent' })); }),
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
    ...plan.budgets.flatMap((b): Fact[] => [{ amount: b.limit, is: 'limit', ...about(b.id), month }, { amount: b.usual, is: 'usual', ...about(b.id) }]),
    ...(plan.stays === undefined ? [] : [{ amount: Math.abs(plan.stays), is: plan.stays < 0 ? 'short' : 'stays', of: 'plan', month } as Fact, ...want.filter((n) => n > plan.stays!).map((n): Fact => ({ amount: n - plan.stays!, is: 'diff', of: 'plan' }))]),
  ];
}
/** The most a card gives back, and what it gives on an amount they named. */
export const backFacts = (text: string): Fact[] => amountsOf(text).map((n) => ({ amount: n.value, is: 'keeps', of: 'back' }));
export const skipFacts = ({ l, now }: ToolCtx): Fact[] => skipsIn(l.skips, now).map((s) => ({ amount: Math.round(s.amount), is: 'keeps', of: `skip ${s.item}`, names: [s.item] }));
export function whatIfFacts(w: WhatIf): Fact[] {
  const o = outcomeOf(w, w.keeps);
  const of = 'what if';
  return ([[w.keeps, 'keeps'], [w.usual, 'usual'], [w.each, 'each'], [o.year, 'keeps'], [o.short?.was, 'short'], [o.short?.now, 'short']] as const)
    .flatMap(([n, is]): Fact[] => (n ? [{ amount: Math.round(n), is, of }] : []))
    .concat(o.limit && w.budget ? [{ amount: o.limit, is: 'limit', of: w.budget.id, month: w.next }] : [], w.payments.map((p) => ({ amount: Math.round(p.amount), is: 'spent', month: w.month })));
}
