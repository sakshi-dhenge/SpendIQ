import { rupees, shortRupees } from '../core/format.ts';
import type { BudgetState, Today } from '../core/money.ts';
import type { Category, Lang } from '../core/types.ts';
import type { Pill } from '../guard/types.ts';
import { momentCopy } from '../i18n/moment.ts';
import { categoryWords } from '../i18n/words.ts';

/** What this budget has left for the month. With `day`, the opened alert also names the date it has to last till. */
export function pillFor(c: Category, s: BudgetState, today: Today, lang: Lang, day?: Date): Pill {
  const t = momentCopy[lang];
  const w = categoryWords(lang, c);
  // Money they set aside for today is theirs to enjoy, however the rest of the budget is doing.
  const plan = today.plan;
  const over = s.left < 0 && !plan;
  const left = plan ? `${rupees(plan.amount)} ${t.aside}` : over ? `${rupees(-s.left)} ${t.over}` : t.left(s.left);
  const plain = !plan && !over;
  const budget = t.budget(w.owner);
  return {
    text: plain ? t.leftFor(s.left, w) : left,
    label: `${budget}, ${left}`,
    budget,
    left,
    short: over ? `−${shortRupees(-s.left)}` : shortRupees(plan ? plan.amount : s.left),
    title: plain ? t.monthTitle(s.left, w) : `${budget}: ${left}`,
    detail: plan ? t.enjoyPlan : over || !day ? t.daysToGo(s.daysToGo) : s.daysToGo === 1 ? t.lastDay : t.till(new Date(day.getFullYear(), day.getMonth() + 1, 0)),
    action: t.buying,
    fraction: s.fraction,
    tone: plan ? 'ok' : s.tone,
    icon: c.icon,
  };
}
