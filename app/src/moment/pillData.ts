import { rupees, shortRupees } from '../core/format.ts';
import { countable, type BudgetState, type Today } from '../core/money.ts';
import type { Category, Lang, Spend } from '../core/types.ts';
import type { Pill } from '../guard/types.ts';
import { momentCopy } from '../i18n/moment.ts';
import { categoryWords } from '../i18n/words.ts';

/** What this budget has already paid out this month. Its colour says how the budget is doing, and opened it gives the limit and the difference. */
export function pillFor(c: Category, s: BudgetState, today: Today, lang: Lang): Pill {
  const t = momentCopy[lang];
  const w = categoryWords(lang, c);
  const planned = s.planned ?? 0;
  const paid = s.spent - planned;
  const spent = t.spent(paid);
  // Money they set aside for today is theirs to enjoy, however the rest of the budget is doing.
  const detail = today.plan ? t.enjoyPlan : s.limit <= 0 ? t.noLimit : s.left < 0 ? t.overOf(-s.left, s.limit) : t.leftOf(s.left, s.limit);
  const budget = t.budget(w.owner);
  return {
    text: t.spentOn(paid, w),
    label: `${budget}, ${spent}. ${detail}`,
    budget,
    spent,
    short: shortRupees(paid),
    title: planned ? t.spentAndPlanned(paid, planned, w) : t.monthTitle(paid, w),
    detail,
    action: t.buying,
    fraction: s.limit > 0 ? Math.max(0, Math.min(1, s.spent / s.limit)) : 0,
    tone: today.plan || s.limit <= 0 ? 'ok' : s.tone,
    icon: c.icon,
  };
}

/** The part of it that went to the app now open: "₹2,340 on Swiggy". */
export function partAt(app: { name: string; categoryId: string }, spends: Spend[], now: Date, lang: Lang): string | undefined {
  const named = new RegExp(`\\b${app.name}\\b`, 'i');
  const n = countable(spends, now).reduce((sum, s) => sum + (s.categoryId === app.categoryId && s.source !== 'plan' && named.test(s.merchant) ? s.amount : 0), 0);
  return n > 0 ? momentCopy[lang].partAt(rupees(n), app.name) : undefined;
}
