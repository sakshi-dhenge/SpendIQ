import { rupees, shortRupees } from '../core/format.ts';
import type { BudgetState, Today } from '../core/money.ts';
import type { Category, Lang } from '../core/types.ts';
import type { Pill } from '../guard/types.ts';
import { momentCopy, nameIn } from '../i18n/moment.ts';

/** Today's amount, not the month's: a large total invites spending, and a small one can be acted on now. */
export function pillFor(c: Category, s: BudgetState, today: Today, lang: Lang): Pill {
  const t = momentCopy[lang];
  // Money they set aside for today is theirs to enjoy, however the rest of the budget is doing.
  const plan = today.plan;
  const over = s.left < 0 && !plan;
  const text = plan ? `${rupees(plan.amount)} ${t.aside}` : over ? `${rupees(-s.left)} ${t.over}` : t.forToday(rupees(today.left));
  const budget = t.budget(nameIn(lang, c));
  return {
    text,
    label: `${budget}, ${text}`,
    budget,
    short: over ? `−${shortRupees(-s.left)}` : shortRupees(today.left),
    title: `${budget}: ${text}`,
    detail: plan ? t.enjoyPlan : over ? t.daysToGo(s.daysToGo) : t.forDays(s.left, s.daysToGo),
    action: t.buying,
    fraction: s.fraction,
    tone: plan ? 'ok' : s.tone,
    icon: c.icon,
  };
}
