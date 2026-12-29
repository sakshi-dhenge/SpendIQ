import { count, rupees, shortRupees } from '../core/format.ts';
import { countable, type BudgetState, type Today } from '../core/money.ts';
import type { Category, Spend } from '../core/types.ts';
import type { Pill } from '../guard/types.ts';
import { momentCopy } from '../i18n/moment.ts';
import { categoryWords } from '../i18n/words.ts';

/** Money really paid. `spent` also holds what is only set aside for a plan. */
export const paidIn = (s: BudgetState) => s.spent - (s.planned ?? 0);

/**
 * What this budget has already paid out this month. Its colour says how the budget is doing, and opened it gives the limit and
 * the difference. The alert speaks English in every language of the app: a glance over another app has to look the same each time.
 */
export function pillFor(c: Category, s: BudgetState, today: Today): Pill {
  const t = momentCopy['en-IN'];
  const w = categoryWords('en-IN', c);
  const planned = s.planned ?? 0;
  const paid = paidIn(s);
  const spent = `${rupees(paid)} spent`;
  const text = `${spent} ${w.on}`;
  const none = s.limit <= 0;
  // Money they set aside for today is theirs to enjoy, however the rest of the budget is doing.
  const detail = today.plan ? t.enjoyPlan : none ? 'No budget set for this' : s.left < 0 ? t.overOf(-s.left, s.limit) : t.leftOf(s.left, s.limit);
  return {
    text,
    label: `${w.name} budget, ${spent}. ${detail}`,
    budget: `${w.name} budget`,
    spent,
    short: shortRupees(paid),
    title: `${w.name}: ${spent}${planned ? `, ${rupees(planned)} planned` : ' this month'}`,
    detail,
    paying: `${text}, ${s.left < 0 ? `${rupees(-s.left)} over` : `${rupees(s.left)} left`}`,
    action: t.buying,
    fraction: none ? 0 : Math.max(0, Math.min(1, s.spent / s.limit)),
    tone: today.plan || none ? 'ok' : s.tone,
    icon: c.icon,
  };
}

/** The part of it that went to the app now open: "₹2,340 on Swiggy, 6 orders". */
export function partAt(app: { name: string; categoryId: string }, spends: Spend[], now: Date): string | undefined {
  const named = new RegExp(`\\b${app.name}\\b`, 'i');
  const there = countable(spends, now).filter((s) => s.categoryId === app.categoryId && s.source !== 'plan' && s.amount > 0 && named.test(s.merchant));
  return there.length ? `${rupees(there.reduce((n, s) => n + s.amount, 0))} on ${app.name}, ${count(there.length, app.categoryId === 'travel' ? 'ride' : 'order')}` : undefined;
}
