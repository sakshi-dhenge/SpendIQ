import { dayName, rupees } from '../core/format.ts';
import { dayKey, goalState, monthState, toGoal } from '../core/money.ts';
import { monthOf, type Month } from '../core/month.ts';
import { noteFor, type Note } from '../core/notes.ts';
import type { Category, Goal, Lang, Skip, Spend } from '../core/types.ts';
import { homeCopy } from '../i18n/home.ts';
import { momentCopy } from '../i18n/moment.ts';
import { fromLine } from '../i18n/notes.ts';
import { widgetCopy } from '../i18n/widget.ts';
import { categoryWords } from '../i18n/words.ts';
import type { WidgetDay, WidgetNote } from './types.ts';

type Ledger = {
  categories: Category[]; spends: Spend[]; skips: Skip[]; goal: Goal;
  profile: { lang: Lang }; demo: boolean;
};

/** Notes count 1 am as hour 25 of the previous evening. Let noteFor decide eligibility on each side of 5 am. */
function windows(n: Note, day: Date, demo: boolean) {
  const fits = (t: Date) => noteFor([n], n.categoryId, t);
  if (demo) return fits(day) ? [{ from: 0, until: 1440 }] : [];
  const at = new Date(n.at);
  const created = dayKey(at) === dayKey(day) ? at.getHours() * 60 + at.getMinutes() : 0;
  return [[24, 29], [5, 24]].flatMap(([start, end]) => {
    const midnight = start === 24 ? 24 : 0;
    const from = Math.max(created, Math.round((Math.max(n.from ?? start, start) - midnight) * 60));
    const until = Math.round((Math.min(n.until ?? end, end) - midnight) * 60);
    const t = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, from, 59, 999);
    return from < until && fits(t) ? [{ from, until }] : [];
  });
}

function message(l: Ledger, month: Month, day: Date) {
  const lang = l.profile.lang;
  const t = widgetCopy[lang];
  const plan = month.days[day.getDate() - 1].planned[0];
  if (plan) return { kind: 'plan', amount: rupees(plan.amount), caption: plan.item ? t.plan(plan.item) : homeCopy[lang].today, detail: t.enjoy } as const;
  const skip = l.skips.findLast((s) => s.amount > 0 && dayKey(new Date(s.at)) === dayKey(day));
  // As on the card: a budget can't keep more than it had.
  const had = skip && (month.today.parts.find((p) => p.id === skip.categoryId)?.monthLeft ?? skip.amount);
  const kept = skip ? toGoal(skip) || Math.min(skip.amount, Math.max(0, had!)) : 0;
  if (skip && kept) {
    const before = goalState(l.goal, l.skips.filter((s) => s !== skip), day);
    const sent = toGoal(skip);
    const closer = before.daysLeft - goalState(l.goal, l.skips, day).daysLeft;
    return {
      kind: 'kept', amount: rupees(kept), headline: t.kept(kept), caption: t.saved,
      detail: sent && before.left && dayKey(day) >= l.goal.startedOn ? t.sooner(l.goal.name, closer) : t.stays,
    } as const;
  }
  const { left, daysToGo } = monthState(l.categories, l.spends, day);
  const home = homeCopy[lang];
  if (left < 0) return { kind: 'over', amount: rupees(-left), caption: home.over(day), detail: momentCopy[lang].daysToGo(daysToGo) } as const;
  return { kind: 'today', amount: rupees(month.today.left), caption: home.today, detail: home.monthLeft(left, daysToGo) } as const;
}

export function widgetOn(l: Ledger, notes: Note[], day: Date): WidgetDay {
  const lang = l.profile.lang;
  const t = widgetCopy[lang];
  const month = monthOf(l, day);
  const timed = [...notes].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).flatMap((n): WidgetNote[] => {
    const category = l.categories.find((c) => c.id === n.categoryId);
    if (!category) return [];
    const part = month.today.parts.find((p) => p.id === category.id)!;
    return windows(n, day, l.demo).map((hours) => ({
      ...hours, categoryId: n.categoryId, quote: `“${n.words}”`, by: dayKey(new Date(n.at)) === dayKey(day) ? fromLine(new Date(n.at), lang, day) : t.by(dayName(new Date(n.at), lang)),
      detail: t.budget(part.today.left, categoryWords(lang, category).for),
    }));
  });
  const heights = month.days.map((d) => Math.max(d.spent, d.has));
  const top = Math.max(1, ...heights);
  return {
    ...message(l, month, day), notes: timed, today: day.getDate(),
    bars: heights.map((h) => Math.round(100 * h / top)),
    kept: month.days.filter((d) => d.kept).map((d) => d.day),
  };
}
