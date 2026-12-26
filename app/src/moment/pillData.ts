import { rupees } from '../core/format.ts';
import type { BudgetState } from '../core/money.ts';
import type { Category, Lang } from '../core/types.ts';
import type { Pill } from '../guard/types.ts';
import { momentCopy, nameIn } from '../i18n/moment.ts';

export function pillFor(c: Category, s: BudgetState, lang: Lang): Pill {
  const t = momentCopy[lang];
  const text = `${rupees(Math.abs(s.left))} ${s.left < 0 ? t.over : t.left}`;
  return { text, label: `${t.budget(nameIn(lang, c))}, ${text}`, fraction: s.fraction, tone: s.tone, icon: c.icon };
}
