import { coachCopy } from '../i18n/coach.ts';
import { homeCopy } from '../i18n/home.ts';
import { mailCopy } from '../i18n/mail.ts';
import { itemWords } from '../i18n/items.ts';
import { productName } from '../i18n/shopping.ts';
import { categoryWords } from '../i18n/words.ts';
import { guessed } from './budgets.ts';
import { stopOf } from './langs.ts';
import type { Category, Goal, Lang, Profile, Skip, Spend, Told } from './types.ts';
import { accountCopy, firstWords } from '../i18n/accounts.ts';
import { accountsNow, cardBills } from './accounts.ts';
import { bankOf } from './banks.ts';
import { comesFirst, moneyNow } from './moneyNow.ts';
import { planCopy, whenWords, type Period } from '../i18n/plan.ts';
import { dayName, dueDay, longDate, monthName, rupees, tillMonthEnd } from './format.ts';
import type { Watch } from './jobs.ts';
import { makeRoom, type Did, type MonthPlan, type Plan, type Step } from './plan.ts';
import { reachedOn, type WhatIf } from './whatIf.ts';
import type { About } from '../i18n/whatIf.ts';
import { countsAsSpent, categoryState, countable, dayKey, goalName, hasGoal, missingStart, monthState } from './money.ts';
import { daysCloser, goalState } from './goal.ts';
import { checkedWords, goalCopy } from '../i18n/goal.ts';
import { canStop, running, type Choices, type Upcoming } from './repeats.ts';
import { isFinance, keptApart, NO_BUDGET, placeFor, placeOf, type Kind } from './merchants.ts';
import { financeWord, matching } from './things.ts';
import { skipsIn, sumOf } from './skips.ts';
import { skipAmount, skipsCopy, withTail } from '../i18n/skips.ts';
import type { Span } from './when.ts';
import { spentWhere, splitOf, topPlaces, type Loose } from './where.ts';
import { plain, serviceFor } from './subscriptions.ts';
import { whereCopy } from '../i18n/where.ts';

/** What the model decides about a question. The app answers from its own ledger. */
export type AskRoute =
  | { kind: 'goal'; /** An amount they would put in once, today. */ put?: number }
  | { kind: 'category_left'; categoryId: string }
  /** "Dinner on the 31st, 1,200." The day is read on the phone, from what they said. */
  | { kind: 'plan'; amount: number; categoryId?: string; item?: string; on?: string }
  /** "Auto ke 60 diye." It has happened, so it is added at once. */
  | { kind: 'log'; amount: number; categoryId?: string; item?: string; yesterday?: true; /** An earlier day than that, as a day key. */ on?: string; /** Money to a person, a bill or a doctor, which no budget covers. */ loose?: Kind }
  | { kind: 'move'; amount: number; from: string; to: string }
  /** The phone adds `span`, a day or stretch that `period` has no name for, and `names`, the shops and things they named. */
  | { kind: 'spent'; period: Period; span?: Span; categoryId?: string; names?: string[] }
  /** These are read on the phone alone: the largest payment, what is left of the month, what was saved, and small talk. */
  | { kind: 'biggest'; period: Period; span?: Span; categoryId?: string }
  | { kind: 'left' }
  | { kind: 'saved' }
  /** What is in the bank, what the card is owed, and what can be put away. */
  | { kind: 'money'; of: 'bank' | 'card' | 'free' }
  | { kind: 'talk'; about: 'hi' | 'thanks' | 'who' | 'joke' | 'okay' | 'save' }
  /** Something to buy without a price, so that is asked. */
  | { kind: 'price'; item: string; categoryId?: string }
  /** "Stop telling me about food." A budget's id, or "goal". */
  | { kind: 'quiet'; about: string }
  /** "What did you do for me this week?" */
  | { kind: 'did' }
  /** "What do you know about me?" */
  | { kind: 'about' }
  /** `all` when they asked where everything went, and not what took the most. */
  | { kind: 'top_category'; all?: true }
  | { kind: 'today' }
  /** Which charge comes next, or the one they named: "Netflix band karna hai". */
  | { kind: 'next_debit'; name?: string }
  /** A job for the shops, which `answer` below knows nothing about. */
  | { kind: 'shop' }
  | { kind: 'unknown' };

export type AskAnswer = { headline: string; after: string; fraction: number; tone: 'saved' | 'low' | 'plain'; text: string;
  /** A plan to say yes to. */
  plan?: Plan;
  /** The month to come, with a limit for each budget. */
  month?: MonthPlan;
  /** A change to one habit, to try out on its card. `label` is what its payments are called. */
  whatIf?: { is: WhatIf; label: string; /** What the change is about, for saying it again after they changed it by hand. */ about?: About };
  /** They asked for this outright, so it is done at once and can be undone. */
  does?: { about: string; steps: Step[] };
  hush?: string;
  /** The page where they can do something about it. */
  open?: '/repeats' | `/repeats?of=${string}` | '/where' | '/ways' | '/money?of=bank' | '/about';
  /** Said by the phone's own voice, so it is never sent to be read aloud. */
  here?: true;
  /** One line for each thing, when the answer is a list. */
  lines?: string[];
  /** What they could change to keep money, each with what it keeps a month and the page its payments are on. */
  ways?: { title: string; why: string; saves: number; to: string }[];
  /** The same answer drawn as one bar, whose parts add up to the whole of it. */
  bar?: BarPart[];
  /** How the amount was worked out. What is taken off comes after what it began with, and the last row is what stays. */
  sum?: { name: string; amount: number }[];
};
/** `gone` is spent, `kept` already has a job, `left` is what stays, and `saved` is theirs to keep. */
export type BarPart = { text: string; size: number; is: 'gone' | 'kept' | 'left' | 'low' | 'over' | 'saved' };

export type Ledger = { categories: Category[]; spends: Spend[]; skips: Skip[]; goal: Goal; otherGoals?: Goal[]; joinedOn?: string; choices?: Choices; watches?: Watch[]; log?: Did[]; profile?: Partial<Profile>; demo?: boolean; told?: Told[]; payday?: number | 'last'; said?: Record<string, string> };

/** From the first moment of a period to the first moment after it. Weeks start on Monday. */
export function range(p: Period, span: Span | undefined, now: Date): [Date, Date] {
  if (span) { const to = new Date(`${span.to}T00:00:00`); return [new Date(`${span.from}T00:00:00`), new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1)]; }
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
  const words = (id: string) => categoryWords(lang, budgetFor(id, categories));
  const day = (key: string) => { const d = new Date(`${key}T00:00:00`); return `${dayName(d, lang)}, ${longDate(d, lang)}`; };
  if (s.do === 'move') return { title: (done ? say.movedOne : say.move)(s.amount, words(s.from)), note: say.moveNote(s.leaves, s.rest && words(s.to)) };
  if (s.do === 'save' || s.do === 'add') return { title: goalCopy[lang].did.add(s.amount, s.goal), note: '' };
  if (s.do === 'take_out') return { title: goalCopy[lang].did.out(s.amount), note: '' };
  if (s.do === 'for_goal') return { title: goalCopy[lang].did.paid(s.amount, s.goal), note: '' };
  if (s.do === 'budgets') return { title: say.month.set(longDate(new Date(`${s.month}-01T00:00:00`), lang)), note: '' };
  if (s.do === 'hold') return { title: say.hold(capital(productName(s.watch.item.query, lang)), longDate(new Date(`${s.until}T00:00:00`), lang)), note: say.holdNote };
  return { title: say.aside(s.amount, s.item ? say.forItem(lang === 'en-IN' ? s.item.charAt(0).toLowerCase() + s.item.slice(1) : itemWords(lang, s.item)) : words(s.categoryId).for), note: day(s.on) };
}

const IN_ENGLISH: [RegExp, string][] = [[/नेटफ्लिक्स/, 'netflix'], [/हॉटस्टार/, 'hotstar'], [/स्पॉटिफ|स्पॉटीफ/, 'spotify'], [/यूट्यूब|युट्युब|यूट्युब/, 'youtube'], [/प्राइम|प्राईम/, 'amazon prime'], [/जिम/, 'gym']];
/** Their name for a charge, "gym", against the bank's: "Gym membership". */
export function isCalled(u: Upcoming, said: string): boolean {
  const name = IN_ENGLISH.find(([r]) => r.test(said))?.[1] ?? said;
  const service = serviceFor(name);
  if (service && u.service) return service === u.service;
  return plain(name).split(' ').some((w) => w.length > 2 && ` ${plain(u.merchant)}`.includes(` ${w}`));
}

/** The month to come as an answer: what stays, or what it takes when their pay isn't known. */
export function monthAnswer(m: MonthPlan, lang: Lang): AskAnswer {
  const say = planCopy[lang].month;
  const month = monthName(new Date(`${m.month}-01T00:00:00`), lang);
  const takes = m.anyway + m.budgets.reduce((n, x) => n + x.limit, 0);
  const headline = m.stays === undefined ? say.takes(month, takes) : m.stays < 0 ? say.short(month, -m.stays) : say.leaves(month, m.stays);
  return { headline, after: '', fraction: 0, tone: 'plain', text: '', month: m };
}

/** The budget something goes in when they didn't name one we know. */
/** Stands in for a budget when they have none, with nothing in it. */
const NONE: Category = { id: 'other', name: 'Other', icon: 'other', limit: 0, goal: { kind: 'limit' } } as Category;
export const budgetFor = (id: string | undefined, categories: Category[]): Category => categories.find((x) => x.id === id) ?? categories.find((x) => x.id === 'shopping') ?? categories[0] ?? NONE;

const LOOSE_NAME: Partial<Record<Kind, Loose>> = { person: 'people', health: 'health', fun: 'fun', cash: 'cash', local: 'local' };
/** What to call a payment no budget covers: their word for it, or its group in "Where it went". */
const looseName = (r: Of<'log'>, lang: Lang) => (r.item ? capital(r.item) : isFinance(r.loose) ? whereCopy[lang].apart[r.loose] : whereCopy[lang].loose[(r.loose && LOOSE_NAME[r.loose]) ?? 'bills']);

/** What they told us they paid, as a row for the ledger. The bank's message for it can still find it there. */
export function paidRow(r: Extract<AskRoute, { kind: 'log' }>, id: string, source: 'voice' | 'manual', categories: Category[], now: Date, lang: Lang): Spend {
  const c = budgetFor(r.categoryId, categories);
  const name = r.loose ? looseName(r, lang) : r.item ? capital(r.item) : categoryWords(lang, c).name;
  const at = r.on ? new Date(`${r.on}T12:00:00`) : r.yesterday ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, now.getHours(), now.getMinutes()) : now;
  return { id, at: at.toISOString(), merchant: name, amount: r.amount, categoryId: r.loose ? NO_BUDGET : c.id, source, ...(r.loose && { place: { name, kind: r.loose, by: 'you' } }) };
}

const PLAIN = { after: '', fraction: 0, tone: 'plain', text: '' } as const;
type Of<K extends AskRoute['kind']> = Extract<AskRoute, { kind: K }>;
const sum = (xs: Spend[]) => xs.reduce((n, x) => n + x.amount, 0);
const largest = (xs: Spend[]) => [...xs].sort((a, b) => b.amount - a.amount)[0];
/** Everything really paid in those days. */
const paidIn = (route: Of<'spent'> | Of<'biggest'>, l: Ledger, now: Date) => {
  const [from, to] = range(route.period, route.span, now);
  return l.spends.filter((x) => x.source !== 'plan' && Date.parse(x.at) <= +now && new Date(x.at) >= from && new Date(x.at) < to);
};

function spentAnswer(route: Of<'spent'>, l: Ledger, now: Date, lang: Lang): AskAnswer {
  const say = planCopy[lang];
  const when = whenWords(route.period, route.span, lang);
  const c = l.categories.find((x) => x.id === route.categoryId);
  const words = c && categoryWords(lang, c);
  const paid = paidIn(route, l, now);
  // Regular charges are kept apart, as in the budgets, on the Calendar and in "Where it went".
  const chosen = paid.filter(countsAsSpent);
  const inBudget = chosen.filter((x) => x.categoryId === c?.id);
  const open = route.period === 'this_month' && !route.span ? { open: '/where' as const } : undefined;
  const focus = route.names?.length === 1 ? financeWord(route.names[0]) : undefined;
  if (focus) {
    const rows = paid.filter((s) => keptApart(s) === focus);
    const total = sum(rows);
    const copy = whereCopy[lang];
    return { ...PLAIN, headline: rupees(total), after: copy.paidFor[focus](when), tone: focus === 'invest' && total > 0 ? 'saved' : 'plain',
      text: copy.apartNote, ...open };
  }
  if (route.names) {
    // Something they named is looked for everywhere, regular charges too: "how much on gym?"
    const found = route.names.map((name) => ({ name, all: matching(name, paid) })).sort((a, b) => sum(b.all) - sum(a.all));
    const all = [...new Set(found.flatMap((x) => x.all))];
    if (!all.length) return { ...PLAIN, headline: say.notSeen.title(route.names.join(say.and), when), text: words && inBudget.length ? `${say.notSeen.all(sum(inBudget), words)} ${say.notSeen.add}` : say.notSeen.add, ...open };
    const top = largest(all);
    return {
      ...PLAIN, headline: rupees(sum(all)), after: whereCopy[lang].at(found.map((x) => x.name).join(say.and), when), ...open,
      ...(found.length > 1 ? { lines: found.map((x) => say.each(x.name, sum(x.all), x.all.length)) } : { text: say.spentText(all.length, `${top.item ?? placeFor(top)?.name ?? top.merchant}, ${rupees(top.amount)}`) }),
    };
  }
  const all = c ? inBudget : chosen;
  const top = largest(all);
  return { ...PLAIN, headline: rupees(sum(all)), after: say.spent(words, when), text: say.spentText(all.length, top && `${top.merchant}, ${rupees(top.amount)}`), ...(all.length > 0 && open) };
}

function biggestAnswer(route: Of<'biggest'>, l: Ledger, now: Date, lang: Lang): AskAnswer {
  const say = planCopy[lang];
  const c = l.categories.find((x) => x.id === route.categoryId);
  const all = paidIn(route, l, now).filter((x) => !c || x.categoryId === c.id);
  const paid = all.filter(countsAsSpent);
  const top = largest(paid);
  const when = whenWords(route.period, route.span, lang);
  if (!top) return { ...PLAIN, headline: rupees(0), after: say.spent(c && categoryWords(lang, c), when), text: say.spentText(0) };
  const nameOf = (x: Spend) => placeFor(x)?.name ?? x.merchant;
  const row = (x: Spend) => [nameOf(x), x.item, longDate(new Date(x.at), lang)].filter(Boolean).join(', ');
  // Rent to a person is their largest payment and no news to them, so the largest they chose is said beside it.
  const monthly = running(l.spends, now, l.choices).filter((u) => u.every === 'month');
  const comesBack = (x: Spend) => monthly.some((u) => u.merchant === nameOf(x) && Math.abs(x.amount - u.amount) < u.amount * 0.1);
  const next = comesBack(top) ? largest(paid.filter((x) => !comesBack(x))) : undefined;
  const more = next ? say.biggest.monthly(rupees(next.amount), row(next)) : largest(all) !== top ? say.biggest.regular : '';
  return { ...PLAIN, headline: rupees(top.amount), after: say.biggest.after(c && categoryWords(lang, c), when), text: `${row(top)}${stopOf(lang)} ${more}`.trim() };
}

/** What skipping kept this month, as on the Calendar. The goal has its own figure. */
function savedAnswer(l: Ledger, now: Date, lang: Lang): AskAnswer {
  const say = planCopy[lang].savedNow;
  const mine = skipsIn(l.skips, now).sort((a, b) => b.amount - a.amount);
  const { count, amount, how } = sumOf(mine);
  const g = hasGoal(l.goal) ? say.goal(l.goal.name, goalState(l, now).saved, l.goal.target) : '';
  if (!mine.length) return { ...PLAIN, headline: say.none, text: g };
  if (!amount) return { ...PLAIN, headline: skipsCopy[lang].inMonth(count, monthName(now, lang)), text: g };
  return { ...PLAIN, tone: 'saved', headline: rupees(amount), after: withTail(lang, how, say.after), text: `${say.text(count, mine[0].item, skipAmount(lang, sumOf([mine[0]])))} ${g}`.trim() };
}

function talkAnswer(about: Of<'talk'>['about'], l: Ledger, now: Date, lang: Lang): AskAnswer {
  const say = coachCopy[lang].answers.talk;
  const known = !guessed(l) && !missingStart(l, now);
  const m = monthState(l.categories, l.spends, now);
  const money = !known ? '' : m.left < 0 ? say.over(-m.left) : say.money(m.left, tillMonthEnd(now, lang));
  if (about === 'save') {
    // Food apps and shopping are chosen each time. The weekly groceries are not where to start.
    const top = topPlaces(spentWhere(l.spends, now)).find((x) => x.count > 1 && !['quick', 'grocery', 'travel', 'fuel', 'health', 'subscription'].includes(x.kind));
    if (!top) return { ...PLAIN, headline: say.saveNone, text: say.saveNoneText };
    const each = Math.round(top.total / top.count);
    const days = hasGoal(l.goal) ? Math.round(daysCloser(each, goalState(l, now))) : 0;
    return { ...PLAIN, headline: say.save(top.name), text: [say.saveText(top.name, top.total, top.count, each), days > 0 && say.sooner(l.goal.name, days)].filter(Boolean).join(' '), open: '/where' };
  }
  if (about === 'okay') return known && m.left < 0 ? { ...PLAIN, tone: 'low', headline: say.over(-m.left), text: say.next } : { ...PLAIN, headline: known ? say.okay : coachCopy[lang].answers.unsure.headline, text: [money, say.next].filter(Boolean).join(' ') };
  return { ...PLAIN, headline: say[about], text: [about === 'who' && say.whoText, money, about !== 'who' && say.next].filter(Boolean).join(' ') };
}

/** The budget to be careful with till the month ends, or that none of them is low. */
function tightest(l: Ledger, now: Date, lang: Lang): string {
  const say = planCopy[lang].left;
  const [first] = l.categories.filter((c) => c.limit > 0).map((c) => ({ w: categoryWords(lang, c), s: categoryState(c, l.spends, now) })).sort((a, b) => a.s.left / a.s.limit - b.s.left / b.s.limit);
  const till = tillMonthEnd(now, lang);
  if (!first || first.s.tone === 'ok') return say.easy(till);
  return first.s.left > 0 ? say.tight(first.w, first.s.left, till) : first.s.left ? say.overOne(first.w, -first.s.left) : say.usedUp(first.w);
}

const extraNow = (l: Ledger, now: Date) => Math.max(0, moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free ?? 0);
/** A month that is over: which budget did it, and whether the bank can carry it. */
function furthest(l: Ledger, now: Date, lang: Lang): string {
  const say = planCopy[lang].left;
  const [worst] = l.categories.map((c) => ({ c, left: categoryState(c, l.spends, now).left })).sort((a, b) => a.left - b.left);
  const extra = extraNow(l, now);
  return [worst && worst.left < 0 && say.most(categoryWords(lang, worst.c), -worst.left), extra > 0 && say.covered(extra)].filter(Boolean).join(' ');
}
/** A budget that is over: its two sums, and the budget that could make up for it. */
function roomFor(id: string, l: Ledger, now: Date, lang: Lang): string {
  const say = planCopy[lang].left;
  const all = l.categories.map((c) => ({ c, ...categoryState(c, l.spends, now) }));
  const own = all.find((x) => x.c.id === id)!;
  const [other] = all.filter((x) => x.left >= -own.left).sort((a, b) => b.left - a.left);
  return [say.of(own.spent, own.c.limit), other && say.spare(categoryWords(lang, other.c), other.left)].filter(Boolean).join(' ');
}

/** The same numbers as Home, and where they come from. */
function moneyAnswer(of: 'bank' | 'card' | 'free', l: Ledger, now: Date, lang: Lang): AskAnswer {
  const { sheet, said: say } = accountCopy[lang];
  const { accounts: a, free: f } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const day = (iso: string) => longDate(new Date(iso.length === 10 ? `${iso}T00:00:00` : iso), lang);
  if (a.reading) return { ...PLAIN, headline: say.noBalance, text: `${mailCopy[lang].reading}.` };
  if (a.uncertainCard && of !== 'bank') return { ...PLAIN, headline: accountCopy[lang].page.noBill };
  if (of === 'card' && !a.cards.length && a.settled?.length) return { ...PLAIN, headline: accountCopy[lang].page.paid };
  if (of === 'card') return a.cards.length
    ? { ...PLAIN, here: true, headline: rupees(a.onCards), after: sheet.card, text: a.next ? (a.next.due < dayKey(now) ? accountCopy[lang].page.was : say.due)(a.next.left, day(a.next.due)) : a.cards.some((k) => !k.billed) ? accountCopy[lang].page.noBill : say.noBill }
    : { ...PLAIN, headline: say.noCard, text: say.noCardText };
  if (of === 'bank' && a.inBank === undefined && a.known) {
    const k = a.known;
    const b = a.banks[0];
    return { ...PLAIN, here: true, headline: rupees(Math.abs(k.amount)), after: k.amount < 0 ? accountCopy[lang].sheet.short : '', text: k.banks > 1 ? accountCopy[lang].banks(k.banks) : (b?.worked ? say.worked : say.told)(bankOf(k.account), day(k.at ?? b.at)) };
  }
  if ((of === 'free' ? !f : a.inBank === undefined)) return { ...PLAIN, headline: say.noBalance, text: a.stale || a.quiet.length ? accountCopy[lang].needs : say.noBalanceText, open: '/money?of=bank' };
  const first = comesFirst(0, l, now);
  if (of === 'free' && f) {
    const short = f.free < 0;
    const kept = ([[sheet.kept.card, f.card], [sheet.kept.coming, f.coming], [sheet.kept.budgets, f.budgets], [goalCopy[lang].holds.cushion, f.cushion], [goalCopy[lang].holds.goal(l.goal.name), f.goal]] as const).filter(([, n]) => n > 0);
    return {
      ...PLAIN, here: true, headline: rupees(Math.abs(f.free)), after: short ? sheet.short : sheet.free, tone: short ? 'low' : 'saved', text: short ? (first ? firstWords(first, lang, now).text : sheet.cut) : say.kept(hasGoal(l.goal) && f.goal ? l.goal.name : undefined),
      ...(!short && { bar: [{ text: say.aside(f.bank - f.free), size: f.bank - f.free, is: 'kept' as const }, { text: say.freeNow(f.free), size: f.free, is: 'saved' as const }] }),
      sum: [{ name: accountCopy[lang].bank, amount: f.bank }, ...kept.map(([name, amount]) => ({ name, amount })), { name: capital(short ? sheet.short : sheet.free), amount: Math.abs(f.free) }],
    };
  }
  const b = a.banks[0];
  return { ...PLAIN, here: true, headline: rupees(a.inBank!), after: sheet.bank, text: a.banks.length > 1 ? accountCopy[lang].banks(a.banks.length) : b.worked ? say.worked(bankOf(b.account), day(b.at)) : say.told(bankOf(b.account), day(b.at)) };
}

/** A budget, or the month: what is spent and what stays, or how far over it is. */
function spentBar(spent: number, left: number, low: boolean, lang: Lang): BarPart[] {
  const say = planCopy[lang].bar;
  return left < 0 ? [{ text: say.budget(spent + left), size: spent + left, is: 'gone' }, { text: say.over(-left), size: -left, is: 'over' }]
    : [{ text: say.spent(spent), size: spent, is: 'gone' }, { text: say.stays(left), size: left, is: low ? 'low' : 'left' }];
}

/** What leaves next, soonest first: the payments that repeat, and each card bill still to be paid. */
export function leavingNext(l: Pick<Ledger, 'spends' | 'told' | 'choices'>, now: Date, lang: Lang): { merchant: string; amount: number; on: Date; inDays: number; bill?: true }[] {
  const bills = cardBills(accountsNow(l.told ?? [], l.spends, now), now).filter((b) => b.inDays >= 0)
    .map(({ name, amount, on, inDays }) => ({ merchant: accountCopy[lang].page.bill(bankOf(name)), amount, on, inDays, bill: true as const }));
  return [...running(l.spends, now, l.choices), ...bills].sort((a, b) => a.inDays - b.inDays);
}

/** Answers from the ledger as it is. A `log` is answered after its row was added. */
export function answer(route: Exclude<AskRoute, { kind: 'shop' }>, l: Ledger, now: Date, lang: Lang = 'en-IN'): AskAnswer {
  const t = coachCopy[lang].answers;
  if (guessed(l) && (route.kind === 'today' || route.kind === 'category_left' || route.kind === 'plan' || route.kind === 'move' || route.kind === 'left' || route.kind === 'price')) return { headline: homeCopy[lang].start.title, after: '', fraction: 0, tone: 'plain', text: homeCopy[lang].start.text };
  if (route.kind === 'goal') {
    if (!hasGoal(l.goal)) return { headline: t.noGoal.headline, after: '', fraction: 0, tone: 'plain', text: t.noGoal.text };
    const g = goalState(l, now);
    if (l.told?.length && g.checked !== 'now') return { ...PLAIN, headline: checkedWords(g, now, lang) };
    if (route.put && route.put < g.left) {
      const [left, say] = [g.left - route.put, planCopy[lang]];
      return {
        headline: rupees(left), after: say.goalPut.after(l.goal.name, route.put), fraction: g.fraction, tone: 'saved',
        text: g.arrivesOn ? say.goalPut.text(longDate(reachedOn(left, g.perDay, now), lang), longDate(g.arrivesOn, lang)) : '',
        bar: [{ text: say.bar.saved(g.saved), size: g.saved, is: 'saved' }, { text: say.goalPut.this(route.put), size: route.put, is: 'kept' }, { text: say.bar.toGo(left), size: left, is: 'left' }],
      };
    }
    return {
      headline: rupees(g.left),
      after: t.goal.after(l.goal.name),
      fraction: g.fraction,
      tone: 'saved',
      text: route.put ? planCopy[lang].goalPut.all(route.put, route.put - g.left) : [g.checked === 'now' || g.checked === 'part' ? '' : checkedWords(g, now, lang), t.goal.text(g.saved, g.each, g.arrivesOn && longDate(g.arrivesOn, lang))].filter(Boolean).join(' '),
      bar: [{ text: planCopy[lang].bar.saved(g.saved), size: g.saved, is: 'saved' }, { text: planCopy[lang].bar.toGo(g.left), size: g.left, is: 'left' }],
    };
  }
  if (route.kind === 'category_left') {
    const c = l.categories.find((x) => x.id === route.categoryId);
    if (!c) return { ...PLAIN, headline: homeCopy[lang].start.title, text: homeCopy[lang].start.text };
    const s = categoryState(c, l.spends, now);
    const w = categoryWords(lang, c);
    return {
      headline: rupees(Math.abs(s.left)),
      after: s.left < 0 ? t.category.over(w) : t.category.left(w, tillMonthEnd(now, lang)),
      fraction: s.fraction,
      tone: s.tone === 'ok' ? 'plain' : 'low',
      text: s.planned ? `${planCopy[lang].left.of(s.spent - s.planned, c.limit)} ${planCopy[lang].aside(s.planned, w.for)}` : s.left < 0 ? roomFor(c.id, l, now, lang) : s.left > 0 ? planCopy[lang].left.of(s.spent, c.limit) : t.category.none,
      ...(!s.planned && !missingStart(l, now) && { bar: spentBar(s.spent, s.left, s.tone !== 'ok', lang) }),
    };
  }
  if (route.kind === 'log') {
    const c = budgetFor(route.categoryId, l.categories);
    const w = categoryWords(lang, c);
    const say = planCopy[lang].log;
    const { left } = categoryState(c, l.spends, now);
    // A shop we know is written the way it writes itself.
    const shop = route.item && placeOf(route.item)?.name;
    const item = shop && shop.toLowerCase() === route.item!.toLowerCase() ? shop : route.item;
    if (route.loose) return { ...PLAIN, headline: say.added(route.amount, planCopy[lang].forItem(route.item ?? looseName(route, lang), route.loose === 'person'), !!route.yesterday), text: planCopy[lang].loose };
    return {
      headline: say.added(route.amount, item ? planCopy[lang].forItem(itemWords(lang, item)) : w.for, !!route.yesterday), after: '', fraction: 0, tone: 'plain',
      // Until the start of the month is known, what is left would be a guess.
      text: missingStart(l, now) ? say.inBudget(w) : left > 0 ? say.left(left, w) : left ? say.over(-left, w) : say.none(w),
    };
  }
  if (route.kind === 'plan') {
    const c = budgetFor(route.categoryId, l.categories);
    const on = route.on ? new Date(`${route.on}T00:00:00`) : now;
    if (dayKey(on).slice(0, 7) === dayKey(now).slice(0, 7) && missingStart(l, now)) return { headline: t.unsure.headline, after: '', fraction: 0, tone: 'plain', text: t.unsure.text };
    const p = makeRoom({ item: route.item ?? '', amount: route.amount, categoryId: c.id, on }, { categories: l.categories, spends: l.spends, watches: l.watches ?? [], told: l.told, choices: l.choices }, now);
    // It names a balance, so it stays on the phone.
    if (p.first) { const { title, text } = firstWords(p.first, lang, now); return { ...PLAIN, here: true, tone: 'low', headline: title, text, plan: p }; }
    const w = categoryWords(lang, c);
    const say = planCopy[lang];
    const stays = hasGoal(l.goal) && p.verdict === 'room' ? goalState(l, now).arrivesOn : undefined;
    const goal = stays ? ` ${say.goalStays(l.goal.name, longDate(stays, lang))}` : '';
    const nextStart = longDate(new Date(now.getFullYear(), now.getMonth() + 1, 1), lang);
    // No budget has the room, and the bank does. Saying only "no" would hide that.
    const extra = p.verdict === 'waits' || p.verdict === 'never' ? extraNow(l, now) : 0;
    if (extra >= route.amount && !p.later) return { ...PLAIN, tone: 'low', plan: p, headline: say.outside, text: say.outsideText(p.short, extra, extra - route.amount, p.verdict === 'waits' ? nextStart : undefined) };
    // One move is all it takes, so the answer names it instead of counting it.
    const moves = p.steps.filter((x) => x.do === 'move');
    const from = p.verdict === 'room' && p.steps.length === 2 && moves.length === 1 ? moves[0] : undefined;
    const has = categoryState(c, l.spends, now).left;
    const gap = from && !p.later && has > 0 && route.amount > has ? ` ${say.gap(route.amount - has)}` : '';
    return {
      headline: from ? say.roomFrom(from.amount, categoryWords(lang, l.categories.find((x) => x.id === from.from)!)) : p.verdict === 'room' ? say.room(p.steps.length - 1) : p.verdict === 'fits' ? say.fits(p.left, w, p.later ? monthName(on, lang) : undefined) : say[p.verdict as 'tight' | 'waits' | 'never'],
      after: '', fraction: 0, tone: p.verdict === 'fits' || p.verdict === 'room' ? 'plain' : 'low', plan: p,
      text: p.verdict === 'waits' ? say.waitsText(p.short, nextStart)
        : p.verdict === 'never' ? say.neverText(c.limit, w)
        // What it leaves is in the first sentence already.
        : p.verdict === 'fits' ? ''
        : say.leaves(p.left, w, p.later ? monthName(on, lang) : undefined) + gap + goal,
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
  if (route.kind === 'spent') return spentAnswer(route, l, now, lang);
  if (route.kind === 'biggest') return biggestAnswer(route, l, now, lang);
  if (route.kind === 'money') return moneyAnswer(route.of, l, now, lang);
  if (route.kind === 'saved') return savedAnswer(l, now, lang);
  if (route.kind === 'talk') return talkAnswer(route.about, l, now, lang);
  // Asked about today, the honest answer is still what the month has left, and which budget to be careful with.
  if (route.kind === 'left' || route.kind === 'today') {
    const m = monthState(l.categories, l.spends, now);
    const say = planCopy[lang].left;
    if (missingStart(l, now)) return { headline: rupees(m.left), after: t.unsure.after, fraction: m.fraction, tone: 'plain', text: t.unsure.text };
    return { headline: rupees(Math.abs(m.left)), after: m.left < 0 ? say.over : say.after, fraction: m.fraction, tone: m.tone === 'ok' ? 'plain' : 'low', text: m.left < 0 ? furthest(l, now, lang) : tightest(l, now, lang), bar: spentBar(m.limit - m.left, m.left, m.tone !== 'ok', lang) };
  }
  if (route.kind === 'price') {
    const c = budgetFor(route.categoryId, l.categories);
    const say = planCopy[lang].price;
    return { ...PLAIN, headline: say.title(route.item), text: say.text(categoryState(c, l.spends, now).left, categoryWords(lang, c)) };
  }
  if (route.kind === 'did') {
    const say = planCopy[lang];
    const week = now.getTime() - 7 * 86_400_000;
    const lines = (l.log ?? []).filter((d) => !d.undone && Date.parse(d.at) > week).flatMap((d) => d.steps.map((x) => stepLine(x, l.categories, lang, true).title)).reverse();
    return lines.length
      ? { headline: say.did.some(lines.length), after: '', fraction: 0, tone: 'plain', text: '', lines: lines.slice(0, 6) }
      : { headline: say.did.none, after: '', fraction: 0, tone: 'plain', text: say.did.noneText };
  }
  if (route.kind === 'about') return { ...PLAIN, headline: t.about, open: '/about' };
  if (route.kind === 'quiet') {
    const c = l.categories.find((x) => x.id === route.about);
    const say = planCopy[lang];
    return { headline: say.hushed(c ? categoryWords(lang, c) : goalName(l.goal) ?? route.about), after: '', fraction: 0, tone: 'plain', text: say.hushedText, hush: route.about };
  }
  if (route.kind === 'next_debit') {
    const all = running(l.spends, now, l.choices);
    if (!route.name) {
      const [n, then] = leavingNext(l, now, lang);
      if (!n) return { headline: t.next.none, after: '', fraction: 0, tone: 'plain', text: t.next.noneText };
      return { headline: rupees(n.amount), after: t.next.after(n.merchant, dueDay(n.inDays, n.on, lang)), fraction: 0, tone: 'plain', text: then ? t.next.then(then.merchant, then.amount, longDate(then.on, lang)) : t.next.only, open: '/repeats' };
    }
    const n = all.find((u) => isCalled(u, route.name!));
    if (all.length && !n) {
      const say = planCopy[lang].noRepeat;
      return { headline: say.title(route.name), after: '', fraction: 0, tone: 'plain', text: '', open: '/repeats', lines: all.slice(0, 6).map((u) => say.line(u.merchant, u.amount, dueDay(u.inDays, u.on, lang))) };
    }
    if (!n) return { headline: t.next.none, after: '', fraction: 0, tone: 'plain', text: t.next.noneText };
    return {
      headline: rupees(n.amount),
      after: t.next.after(n.merchant, dueDay(n.inDays, n.on, lang)),
      fraction: 0,
      tone: 'plain',
      text: canStop(n) ? coachCopy[lang].cards.debit.how : coachCopy[lang].cards.debit.ready,
      open: '/repeats',
    };
  }
  if (route.kind === 'top_category') {
    const all = countable(l.spends, now).filter((s) => countsAsSpent(s) && Date.parse(s.at) <= +now);
    const total = all.reduce((n, s) => n + s.amount, 0);
    const ranked = l.categories
      .map((c) => ({ c, n: all.filter((s) => s.categoryId === c.id).reduce((n, s) => n + s.amount, 0) }))
      .sort((a, b) => b.n - a.n);
    const [first, second] = ranked;
    const splits = splitOf(l.spends, l.categories, now);
    const places = route.all ? topPlaces(spentWhere(l.spends, now)) : splits.find((r) => r.id === first.c.id)?.places ?? [];
    const share = total ? first.n / total : 0;
    const words = categoryWords(lang, first.c);
    return {
      headline: rupees(route.all ? total : first.n),
      after: route.all ? planCopy[lang].spent(undefined, planCopy[lang].periods.this_month) : t.top.after(words),
      fraction: route.all ? 0 : share,
      tone: 'plain',
      text: t.top.text(words, Math.round(share * 100), categoryWords(lang, second.c), second.n),
      lines: places.slice(0, 3).map((x) => whereCopy[lang].line(x.name, x.total, whereCopy[lang].times(x.kind ?? 'local', x.count))),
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
