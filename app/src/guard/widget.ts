import { rupees } from '../core/format.ts';
import { dayKey, goalState, monthState, toGoal } from '../core/money.ts';
import { monthOf, type Month } from '../core/month.ts';
import { sumOf } from '../core/skips.ts';
import type { Category, Goal, Lang, Skip, Spend } from '../core/types.ts';
import { momentCopy } from '../i18n/moment.ts';
import { skipAmount, withTail } from '../i18n/skips.ts';
import { widgetCopy } from '../i18n/widget.ts';
import type { WidgetDay } from './types.ts';

type Ledger = {
  categories: Category[]; spends: Spend[]; skips: Skip[]; goal: Goal;
  profile: { lang: Lang };
};

function message(l: Ledger, month: Month, day: Date) {
  const lang = l.profile.lang;
  const t = widgetCopy[lang];
  const say = momentCopy[lang];
  const plan = month.days[day.getDate() - 1].planned[0];
  if (plan) return { kind: 'plan', amount: rupees(plan.amount), caption: plan.item ? t.plan(plan.item) : say.setAside, detail: t.counted } as const;
  const skip = l.skips.findLast((s) => s.amount > 0 && dayKey(new Date(s.at)) === dayKey(day));
  // As on the card: a budget can't keep more than it had.
  const had = skip && (month.today.parts.find((p) => p.id === skip.categoryId)?.monthLeft ?? skip.amount);
  const kept = skip ? toGoal(skip) || Math.min(skip.amount, Math.max(0, had!)) : 0;
  if (skip && kept) {
    const before = goalState(l.goal, l.skips.filter((s) => s !== skip), day);
    const sent = toGoal(skip);
    const { how } = sumOf([skip]);
    const closer = before.daysLeft - goalState(l.goal, l.skips, day).daysLeft;
    return {
      kind: 'kept', amount: rupees(kept), headline: t.kept(skipAmount(lang, { amount: kept, how })), caption: withTail(lang, how, t.saved),
      detail: sent && before.left && dayKey(day) >= l.goal.startedOn ? t.sooner(l.goal.name, closer) : t.stays,
    } as const;
  }
  const { left, daysToGo } = monthState(l.categories, l.spends, day);
  return { kind: left < 0 ? 'over' : 'left', amount: rupees(Math.abs(left)), caption: left < 0 ? t.over : say.thisMonth, detail: say.daysToGo(daysToGo) } as const;
}

export function widgetOn(l: Ledger, day: Date): WidgetDay {
  const { left, spent, limit, tone } = monthState(l.categories, l.spends, day);
  return { ...message(l, monthOf(l, day), day), tone, share: left < 0 ? -left / spent : limit > 0 ? left / limit : 0 };
}
