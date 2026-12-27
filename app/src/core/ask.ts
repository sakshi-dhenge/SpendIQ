import { coachCopy } from '../i18n/coach.ts';
import { homeCopy } from '../i18n/home.ts';
import { productName } from '../i18n/shopping.ts';
import { categoryWords } from '../i18n/words.ts';
import { guessed } from './budgets.ts';
import type { Category, Goal, Lang, Profile, Skip, Spend } from './types.ts';
import { planCopy, type Period } from '../i18n/plan.ts';
import { dayName, dueDay, longDate, monthName, rupees } from './format.ts';
import type { Watch } from './jobs.ts';
import { makeRoom, type Did, type Plan, type Step } from './plan.ts';
import { categoryState, countable, dayKey, goalName, goalState, hasGoal, missingStart, monthState, todayState } from './money.ts';
import { monthOf } from './month.ts';
import { running, type Choices, type Upcoming } from './repeats.ts';
import { placeOf } from './merchants.ts';
import { spentWhere, topPlaces } from './where.ts';
import { plain, serviceFor } from './subscriptions.ts';
import { whereCopy } from '../i18n/where.ts';

/** What the model decides about a question. The app answers from its own ledger. */
export type AskRoute =
  | { kind: 'goal' }
  | { kind: 'category_left'; categoryId: string }
  /** "Dinner on the 31st, 1,200." The day is read on the phone, from what they said. */
  | { kind: 'plan'; amount: number; categoryId?: string; item?: string; on?: string }
  /** "Auto ke 60 diye." It has happened, so it is added at once. */
  | { kind: 'log'; amount: number; categoryId?: string; item?: string; yesterday?: true }
  | { kind: 'move'; amount: number; from: string; to: string }
  /** `place` is a brand they named, which is read on the phone. */
  | { kind: 'spent'; period: Period; categoryId?: string; place?: string }
  /** "Stop telling me about food." A budget's id, or "goal". */
  | { kind: 'quiet'; about: string }
  /** "What did you do for me this week?" */
  | { kind: 'did' }
  | { kind: 'top_category' }
  | { kind: 'today' }
  /** Which charge comes next, or the one they named: "Netflix band karna hai". */
  | { kind: 'next_debit'; name?: string }
  /** A job for the shops, which `answer` below knows nothing about. */
  | { kind: 'shop' }
  | { kind: 'unknown' };

export type AskAnswer = { headline: string; after: string; fraction: number; tone: 'saved' | 'low' | 'plain'; text: string;
  /** A plan to say yes to. */
  plan?: Plan;
  /** They asked for this outright, so it is done at once and can be undone. */
  does?: { about: string; steps: Step[] };
  hush?: string;
  /** The page where they can do something about it. */
  open?: '/repeats' | '/where';
  /** One line for each thing, when the answer is a list. */
  lines?: string[];
};

export type Ledger = { categories: Category[]; spends: Spend[]; skips: Skip[]; goal: Goal; joinedOn?: string; choices?: Choices; watches?: Watch[]; log?: Did[]; profile?: Pick<Profile, 'monthlyPay'>; demo?: boolean };

/** From the first moment of a period to the first moment after it. Weeks start on Monday. */
function span(p: Period, now: Date): [Date, Date] {
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const monday = d - ((now.getDay() + 6) % 7);
  if (p === 'today') return [new Date(y, m, d), new Date(y, m, d + 1)];
  if (p === 'yesterday') return [new Date(y, m, d - 1), new Date(y, m, d)];
  if (p === 'this_week') return [new Date(y, m, monday), new Date(y, m, monday + 7)];
  if (p === 'last_week') return [new Date(y, m, monday - 7), new Date(y, m, monday)];
  return p === 'this_month' ? [new Date(y, m, 1), new Date(y, m + 1, 1)] : [new Date(y, m - 1, 1), new Date(y, m, 1)];
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** One change, in the person's language: what happens, and what it means for the other side. */
export function stepLine(s: Step, categories: Category[], lang: Lang, done = false): { title: string; note: string } {
  const say = planCopy[lang];
  const words = (id: string) => categoryWords(lang, categories.find((c) => c.id === id) ?? categories[0]);
  const day = (key: string) => { const d = new Date(`${key}T00:00:00`); return `${dayName(d, lang)}, ${longDate(d, lang)}`; };
  if (s.do === 'move') return { title: (done ? say.movedOne : say.move)(s.amount, words(s.from)), note: say.moveNote(s.leaves) };
  if (s.do === 'save' || s.do === 'sweep') return { title: say.saved(s.amount, s.goal), note: '' };
  if (s.do === 'hold') return { title: say.hold(capital(productName(s.watch.item.query, lang)), longDate(new Date(`${s.until}T00:00:00`), lang)), note: say.holdNote };
  return { title: say.aside(s.amount, s.item ? say.forItem(lang === 'en-IN' ? s.item.charAt(0).toLowerCase() + s.item.slice(1) : s.item) : words(s.categoryId).for), note: day(s.on) };
}

const IN_ENGLISH: [RegExp, string][] = [[/नेटफ्लिक्स/, 'netflix'], [/हॉटस्टार/, 'hotstar'], [/स्पॉटिफ|स्पॉटीफ/, 'spotify'], [/यूट्यूब|युट्युब|यूट्युब/, 'youtube'], [/प्राइम|प्राईम/, 'amazon prime'], [/जिम/, 'gym']];
/** Their name for a charge, "gym", against the bank's: "Gym membership". */
function isCalled(u: Upcoming, said: string): boolean {
  const name = IN_ENGLISH.find(([r]) => r.test(said))?.[1] ?? said;
  const service = serviceFor(name);
  if (service && u.service) return service === u.service;
  return plain(name).split(' ').some((w) => w.length > 2 && ` ${plain(u.merchant)}`.includes(` ${w}`));
}

/** The budget something goes in when they didn't name one we know. */
export const budgetFor = (id: string | undefined, categories: Category[]) => categories.find((x) => x.id === id) ?? categories.find((x) => x.id === 'shopping') ?? categories[0];

/** What they told us they paid, as a row for the ledger. The bank's message for it can still find it there. */
export function paidRow(r: Extract<AskRoute, { kind: 'log' }>, id: string, source: 'voice' | 'manual', categories: Category[], now: Date, lang: Lang): Spend {
  const c = budgetFor(r.categoryId, categories);
  const at = r.yesterday ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, now.getHours(), now.getMinutes()) : now;
  return { id, at: at.toISOString(), merchant: r.item ? capital(r.item) : categoryWords(lang, c).name, amount: r.amount, categoryId: c.id, source };
}

/** Answers from the ledger as it is. A `log` is answered after its row was added. */
export function answer(route: Exclude<AskRoute, { kind: 'shop' }>, l: Ledger, now: Date, lang: Lang = 'en-IN'): AskAnswer {
  const t = coachCopy[lang].answers;
  if (guessed(l) && (route.kind === 'today' || route.kind === 'category_left' || route.kind === 'plan' || route.kind === 'move')) return { headline: homeCopy[lang].start.title, after: '', fraction: 0, tone: 'plain', text: homeCopy[lang].start.text };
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
  if (route.kind === 'log') {
    const c = budgetFor(route.categoryId, l.categories);
    const w = categoryWords(lang, c);
    const say = planCopy[lang].log;
    const { left } = todayState(c, l.spends, now);
    return {
      headline: say.added(route.amount, route.item ? planCopy[lang].forItem(route.item) : w.for, !!route.yesterday), after: '', fraction: 0, tone: 'plain',
      // Until the start of the month is known, what today has would be a guess.
      text: missingStart(l, now) ? say.inBudget(w) : left > 0 ? say.left(left, w) : say.none(w),
    };
  }
  if (route.kind === 'plan') {
    const c = budgetFor(route.categoryId, l.categories);
    const on = route.on ? new Date(`${route.on}T00:00:00`) : now;
    if (dayKey(on).slice(0, 7) === dayKey(now).slice(0, 7) && missingStart(l, now)) return { headline: t.unsure.headline, after: '', fraction: 0, tone: 'plain', text: t.unsure.text };
    const p = makeRoom({ item: route.item ?? '', amount: route.amount, categoryId: c.id, on }, { categories: l.categories, spends: l.spends, watches: l.watches ?? [] }, now);
    const w = categoryWords(lang, c);
    const say = planCopy[lang];
    const goal = hasGoal(l.goal) && p.verdict === 'room' ? ` ${say.goalStays(l.goal.name, longDate(goalState(l.goal, l.skips, now).arrivesOn, lang))}` : '';
    const nextStart = longDate(new Date(now.getFullYear(), now.getMonth() + 1, 1), lang);
    return {
      headline: p.verdict === 'room' ? say.room(p.steps.length - 1) : say[p.verdict],
      after: '', fraction: 0, tone: p.verdict === 'fits' || p.verdict === 'room' ? 'plain' : 'low', plan: p,
      text: p.verdict === 'room' ? say.keeps(p.perDay, w) + goal
        : p.verdict === 'waits' ? say.waitsText(p.short, nextStart)
        : p.verdict === 'never' ? say.neverText(c.limit, w)
        : say.leaves(p.left, p.perDay, w, p.later ? monthName(on, lang) : undefined),
    };
  }
  if (route.kind === 'move') {
    const [from, to] = [route.from, route.to].map((id) => l.categories.find((x) => x.id === id)!);
    const [v, w] = [from, to].map((x) => categoryWords(lang, x));
    const [has, had] = [from, to].map((x) => categoryState(x, l.spends, now).left);
    const say = planCopy[lang];
    if (has < route.amount) return { headline: say.cantMove(Math.max(0, has), v), after: '', fraction: 0, tone: 'low', text: '' };
    return {
      headline: say.moved(route.amount, v, w), after: '', fraction: 0, tone: 'plain', text: say.movedText(had + route.amount, w, has - route.amount, v),
      does: { about: to.id, steps: [{ do: 'move', from: from.id, to: to.id, amount: route.amount, leaves: has - route.amount }] },
    };
  }
  if (route.kind === 'spent') {
    const say = planCopy[lang];
    const [from, to] = span(route.period, now);
    const c = l.categories.find((x) => x.id === route.categoryId);
    const all = l.spends.filter((x) => x.source !== 'plan' && new Date(x.at) >= from && new Date(x.at) < to && (route.place ? placeOf(x.merchant)?.name === route.place : c ? x.categoryId === c.id : l.categories.some((k) => k.id === x.categoryId) && !x.repeats));
    const top = [...all].sort((x, y) => y.amount - x.amount)[0];
    return {
      headline: rupees(all.reduce((n, x) => n + x.amount, 0)), after: route.place ? whereCopy[lang].at(route.place, say.periods[route.period]) : say.spent(c && categoryWords(lang, c), say.periods[route.period]), fraction: 0, tone: 'plain',
      text: say.spentText(all.length, all.length > 1 ? `${route.place ? top.item ?? longDate(new Date(top.at), lang) : top.merchant}, ${rupees(top.amount)}` : undefined),
      ...(all.length > 0 && route.period === 'this_month' && { open: '/where' as const }),
    };
  }
  if (route.kind === 'did') {
    const say = planCopy[lang];
    const week = now.getTime() - 7 * 86_400_000;
    const lines = (l.log ?? []).filter((d) => !d.undone && Date.parse(d.at) > week).flatMap((d) => d.steps.map((x) => stepLine(x, l.categories, lang, true).title)).reverse();
    return lines.length
      ? { headline: say.did.some(lines.length), after: '', fraction: 0, tone: 'plain', text: '', lines: lines.slice(0, 6) }
      : { headline: say.did.none, after: '', fraction: 0, tone: 'plain', text: say.did.noneText };
  }
  if (route.kind === 'quiet') {
    const c = l.categories.find((x) => x.id === route.about);
    const say = planCopy[lang];
    return { headline: say.hushed(c ? categoryWords(lang, c).inline : goalName(l.goal) ?? route.about), after: '', fraction: 0, tone: 'plain', text: say.hushedText, hush: route.about };
  }
  if (route.kind === 'today') {
    const m = monthState(l.categories, l.spends, now);
    if (missingStart(l, now)) return { headline: rupees(m.left), after: t.unsure.after, fraction: m.fraction, tone: 'plain', text: t.unsure.text };
    return {
      // The number Home shows.
      headline: rupees(m.left < 0 ? 0 : monthOf(l, now).today.left),
      after: t.today.after,
      fraction: m.fraction,
      tone: m.tone === 'ok' ? 'plain' : 'low',
      text: m.left < 0 ? t.today.over(-m.left) : t.today.left(m.left, m.daysToGo),
    };
  }
  if (route.kind === 'next_debit') {
    const all = running(l.spends, now, l.choices);
    const named = route.name ? all.find((u) => isCalled(u, route.name!)) : undefined;
    if (all.length && route.name && !named) {
      const say = planCopy[lang].noRepeat;
      return { headline: say.title(route.name), after: '', fraction: 0, tone: 'plain', text: '', open: '/repeats', lines: all.slice(0, 6).map((u) => say.line(u.merchant, u.amount, dueDay(u.inDays, u.on, lang))) };
    }
    const [n, then] = named ? [named] : all;
    if (!n) return { headline: t.next.none, after: '', fraction: 0, tone: 'plain', text: t.next.noneText };
    return {
      headline: rupees(n.amount),
      after: t.next.after(n.merchant, dueDay(n.inDays, n.on, lang)),
      fraction: 0,
      tone: 'plain',
      text: named ? (n.owed ? coachCopy[lang].cards.debit.ready : coachCopy[lang].cards.debit.how) : then ? t.next.then(then.merchant, then.amount, longDate(then.on, lang)) : t.next.only,
      open: '/repeats',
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
      lines: topPlaces(spentWhere(l.spends, now)).slice(0, 3).map((x) => whereCopy[lang].line(x.name, x.total, whereCopy[lang].times(x.kind, x.count))),
      open: '/where',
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
