import { rupees, shortRupees } from '../core/format.ts';
import type { BudgetState } from '../core/money.ts';
import type { Category, Lang } from '../core/types.ts';
import type { Pill } from '../guard/types.ts';
import { momentCopy, nameIn } from '../i18n/moment.ts';

export function pillFor(c: Category, s: BudgetState, lang: Lang): Pill {
  const t = momentCopy[lang];
  const text = `${rupees(Math.abs(s.left))} ${s.left < 0 ? t.over : t.left}`;
  const budget = t.budget(nameIn(lang, c));
  return {
    text,
    label: `${budget}, ${text}`,
    budget,
    short: `${s.left < 0 ? '−' : ''}${shortRupees(Math.abs(s.left))}`,
    title: `${budget}: ${text}`,
    detail: s.perDay > 0 ? `${t.aDay(s.perDay)}, ${t.daysToGo(s.daysToGo)}` : t.daysToGo(s.daysToGo),
    action: t.buying,
    fraction: s.fraction,
    tone: s.tone,
    icon: c.icon,
  };
}
