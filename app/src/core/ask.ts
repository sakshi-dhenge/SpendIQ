import { coachCopy } from '../i18n/coach.ts';
import { categoryWords } from '../i18n/words.ts';
import type { Category, Goal, Lang, Skip, Spend } from './types.ts';
import { dueDay, longDate, rupees } from './format.ts';
import { categoryState, countable, goalState, hasGoal, missingStart, monthState } from './money.ts';
import { running, type Choices } from './repeats.ts';

/** What the model decides about a question. The app answers from its own ledger. */
export type AskRoute =
  | { kind: 'goal' }
  | { kind: 'category_left'; categoryId: string }
  | { kind: 'top_category' }
  | { kind: 'today' }
  | { kind: 'next_debit' }
  /** A job for the shops, which `answer` below knows nothing about. */
  | { kind: 'shop' }
  | { kind: 'unknown' };

export type AskAnswer = { headline: string; after: string; fraction: number; tone: 'saved' | 'low' | 'plain'; text: string };

export type Ledger = { categories: Category[]; spends: Spend[]; skips: Skip[]; goal: Goal; joinedOn?: string; choices?: Choices };

export function answer(route: Exclude<AskRoute, { kind: 'shop' }>, l: Ledger, now: Date, lang: Lang = 'en-IN'): AskAnswer {
  const t = coachCopy[lang].answers;
  if (route.kind === 'goal') {
    if (!hasGoal(l.goal)) return { headline: t.noGoal.headline, after: '', fraction: 0, tone: 'plain', text: t.noGoal.text };
    const g = goalState(l.goal, l.skips, now);
    return {
      headline: rupees(g.left),
      after: t.goal.after,
      fraction: g.fraction,
      tone: 'saved',
      text: t.goal.text(g.saved, l.goal.target / l.goal.planDays, longDate(g.arrivesOn, lang)),
    };
  }
  if (route.kind === 'category_left') {
    const c = l.categories.find((x) => x.id === route.categoryId) ?? l.categories[0];
    const s = categoryState(c, l.spends, now);
    const w = categoryWords(lang, c);
    return {
      headline: rupees(Math.abs(s.left)),
      after: s.left < 0 ? t.category.over(w) : t.category.left(w, s.daysToGo),
      fraction: s.fraction,
      tone: s.tone === 'ok' ? 'plain' : 'low',
      text: s.left < 0 ? t.category.overText : s.perDay > 0 ? t.category.perDay(s.perDay) : t.category.none,
    };
  }
  if (route.kind === 'today') {
    const m = monthState(l.categories, l.spends, now);
    if (missingStart(l, now)) return { headline: rupees(m.left), after: t.unsure.after, fraction: m.fraction, tone: 'plain', text: t.unsure.text };
    return {
      headline: rupees(m.perDay),
      after: t.today.after,
      fraction: m.fraction,
      tone: m.tone === 'ok' ? 'plain' : 'low',
      text: m.left < 0 ? t.today.over(-m.left) : t.today.left(m.left, m.daysToGo),
    };
  }
  if (route.kind === 'next_debit') {
    const [n, then] = running(l.spends, now, l.choices);
    if (!n) return { headline: t.next.none, after: '', fraction: 0, tone: 'plain', text: t.next.noneText };
    return {
      headline: rupees(n.amount),
      after: t.next.after(n.merchant, dueDay(n.inDays, n.on, lang)),
      fraction: 0,
      tone: 'plain',
      text: then ? t.next.then(then.merchant, then.amount, longDate(then.on, lang)) : t.next.only,
    };
  }
  if (route.kind === 'top_category') {
    const all = countable(l.spends, now);
    const total = all.reduce((n, s) => n + s.amount, 0);
    const ranked = l.categories
      .map((c) => ({ c, n: all.filter((s) => s.categoryId === c.id).reduce((n, s) => n + s.amount, 0) }))
      .sort((a, b) => b.n - a.n);
    const [first, second] = ranked;
    const share = total ? first.n / total : 0;
    const words = categoryWords(lang, first.c);
    return {
      headline: rupees(first.n),
      after: t.top.after(words),
      fraction: share,
      tone: 'plain',
      text: t.top.text(words, Math.round(share * 100), categoryWords(lang, second.c), second.n),
    };
  }
  return {
    headline: t.unknown,
    after: '',
    fraction: 0,
    tone: 'plain',
    text: hasGoal(l.goal) ? t.unknownText : t.noGoal.unknownText,
  };
}
