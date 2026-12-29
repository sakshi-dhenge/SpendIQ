import { rupees, shortRupees } from '../core/format.ts';
import type { BudgetState, Today } from '../core/money.ts';
import type { Category } from '../core/types.ts';
import type { Pill } from '../guard/types.ts';
import { momentCopy } from '../i18n/moment.ts';
import { categoryWords } from '../i18n/words.ts';

/** Money really paid. `spent` also holds what is only set aside for a plan. */
export const paidIn = (s: BudgetState) => s.spent - (s.planned ?? 0);

/**
 * What this budget has already paid out this month. Its colour says how the budget is doing, and opened it gives the limit and
 * the difference: two lines, and each must fit on one. The phone sets the first in large type, about 26 letters wide. The alert speaks English in every language of the app: a glance over another app has to look the same each time.
 */
export function pillFor(c: Category, s: BudgetState, today: Today): Pill {
  const t = momentCopy['en-IN'];
  const w = categoryWords('en-IN', c);
  const planned = s.planned ?? 0;
  const paid = paidIn(s);
  const spent = `${rupees(paid)} spent`;
  const text = `${spent} ${w.on}`;
  const none = s.limit <= 0;
  const gap = s.left < 0 ? `${rupees(-s.left)} over` : `${rupees(s.left)} left`;
  // Money they set aside is counted already, and never called spent.
  const detail = planned ? `${rupees(planned)} planned, ${today.plan ? 'already counted' : gap}` : none ? 'No budget set for this' : s.left < 0 ? t.overOf(-s.left, s.limit) : t.leftOf(s.left, s.limit);
  return {
    text,
    label: `${w.name} budget, ${spent}. ${detail}`,
    budget: `${w.name} budget`,
    spent,
    short: shortRupees(paid),
    title: text,
    detail,
    fraction: none ? 0 : Math.max(0, Math.min(1, s.spent / s.limit)),
    over: none || s.left >= 0 ? 0 : -s.left / s.spent,
    tone: today.plan || none ? 'ok' : s.tone,
    icon: c.icon,
  };
}
