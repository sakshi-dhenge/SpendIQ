import type { Category, Goal, Skip, Spend } from './types.ts';
import { longDate, rupees } from './format.ts';
import { categoryState, countable, goalState, missingStart, monthState } from './money.ts';
import { upcoming } from './repeats.ts';

/** What the model decides about a question. The app answers from its own ledger. */
export type AskRoute =
  | { kind: 'goal' }
  | { kind: 'category_left'; categoryId: string }
  | { kind: 'top_category' }
  | { kind: 'today' }
  | { kind: 'next_debit' }
  | { kind: 'unknown' };

export type AskAnswer = { headline: string; after: string; fraction: number; tone: 'saved' | 'low' | 'plain'; text: string };

export type Ledger = { categories: Category[]; spends: Spend[]; skips: Skip[]; goal: Goal };

export function answer(route: AskRoute, l: Ledger, now: Date): AskAnswer {
  if (route.kind === 'goal') {
    const g = goalState(l.goal, l.skips, now);
    return {
      headline: rupees(g.left),
      after: 'to go',
      fraction: g.fraction,
      tone: 'saved',
      text: `You have saved ${rupees(g.saved)} so far. At ${rupees(l.goal.target / l.goal.planDays)} a day you get there on ${longDate(g.arrivesOn)}.`,
    };
  }
  if (route.kind === 'category_left') {
    const c = l.categories.find((x) => x.id === route.categoryId) ?? l.categories[0];
    const s = categoryState(c, l.spends, now);
    return {
      headline: rupees(Math.abs(s.left)),
      after: s.left < 0 ? `over for ${c.name.toLowerCase()}` : `left for ${c.name.toLowerCase()}, ${s.daysToGo} days to go`,
      fraction: s.fraction,
      tone: s.tone === 'ok' ? 'plain' : 'low',
      text: s.left < 0 ? 'Every rupee you skip now brings next month closer to normal.' : s.perDay > 0 ? `Anything up to ${rupees(s.perDay)} today keeps you on plan.` : 'The rest of the month is already spoken for here.',
    };
  }
  if (route.kind === 'today') {
    const m = monthState(l.categories, l.spends, now);
    if (missingStart(l, now)) return { headline: rupees(m.left), after: 'left, from what I’ve seen', fraction: m.fraction, tone: 'plain', text: 'I don’t know what you spent before you joined. Add this month’s statement and I can give you a daily amount you can trust.' };
    return {
      headline: rupees(m.perDay),
      after: 'comfortable today',
      fraction: m.fraction,
      tone: m.tone === 'ok' ? 'plain' : 'low',
      text: m.left < 0 ? `This month is ${rupees(-m.left)} over, so a quiet day helps most.` : `${rupees(m.left)} is left for ${m.daysToGo} days. What you don’t use rolls into tomorrow.`,
    };
  }
  if (route.kind === 'next_debit') {
    const [n, then] = upcoming(l.spends, now);
    if (!n) return { headline: 'Nothing I know of', after: '', fraction: 0, tone: 'plain', text: 'Add a statement and I’ll look for payments that repeat.' };
    const when = n.inDays === 0 ? 'today' : n.inDays === 1 ? 'tomorrow' : `on ${longDate(n.on)}`;
    return {
      headline: rupees(n.amount),
      after: `for ${n.merchant.toLowerCase()}, likely ${when}`,
      fraction: 0,
      tone: 'plain',
      text: then ? `After that, ${then.merchant.toLowerCase()} takes ${rupees(then.amount)} around ${longDate(then.on)}.` : 'It’s the only repeat payment I can see.',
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
    return {
      headline: rupees(first.n),
      after: `on ${first.c.name.toLowerCase()}`,
      fraction: share,
      tone: 'plain',
      text: `${first.c.name} is ${Math.round(share * 100)}% of this month. ${second.c.name} is next at ${rupees(second.n)}.`,
    };
  }
  return {
    headline: 'I can’t answer that yet',
    after: '',
    fraction: 0,
    tone: 'plain',
    text: 'Try asking what is left for a category, how far your goal is, or where you spent the most.',
  };
}
