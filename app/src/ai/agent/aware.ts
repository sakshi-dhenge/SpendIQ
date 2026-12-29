import { insightsOf } from '../../brain/insights/index.ts';
import { isOneOff, middleOf } from '../../brain/habits.ts';
import { nextMonth } from '../../brain/nextMonth.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { goalState } from '../../core/goal.ts';
import { rupees } from '../../core/format.ts';
import { hasGoal, monthState } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { insightWords } from '../../i18n/insights.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, joined, listed, partOf, SMALL } from './facts.ts';
import { signsOf, weekendText } from './insight.ts';
import { ALL, type Fact } from './meaning.ts';
import { monthKey } from './reader.ts';

/**
 * For somebody who wants to see their own money more clearly: what they haven't noticed, their month told simply, and how to get
 * better with it. What is new to them is worked out here, because a model asked for a surprise repeats the largest budget.
 */

const EN = 'en-IN';
type Told = { text: string; facts: Fact[] };
const sum = (all: number[]) => Math.round(all.reduce((n, x) => n + x, 0));
const monthSoFar = ({ l, now }: ToolCtx) => (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now);

export const UNNOTICED = /\b(?:something|anything|one thing|what)\b.{0,40}\b(?:don['’]?t (?:know|notice|see)|didn['’]?t (?:know|notice)|not (?:notice|know|aware)\w*|surpris\w*|interesting|unusual pattern|hidden)\b|\bsurprise me\b|\b(?:any|some|interesting) (?:insights?|patterns?)\b|\bkuch (?:naya|interesting|aisa)\b.*\b(?:bata|nahi)\w*|कुछ (?:नया|ऐसा).*(?:बता|नहीं)|काहीतरी (?:नवीन|वेगळं)/i;
/** What adds up unseen: small payments, the hour they come at, the weekends, and what the largest habit is beside their goal. */
export function unnoticedText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const rows = monthSoFar(ctx);
  if (rows.length < 8) return undefined;
  const month = monthKey(now);
  const all = sum(rows.map((e) => e.s.amount));
  const small = rows.filter((e) => e.s.amount < SMALL);
  const smalls = sum(small.map((e) => e.s.amount));
  const [top] = changesOf(ctx).filter((x) => x.kind !== 'quick');
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const ends = weekendText(ctx);
  const seen = insightsOf(l, now).filter((x) => ['fees', 'priceUp', 'price_up', 'double', 'baskets'].includes(x.kind)).slice(0, 1).map((x) => insightWords(x, EN));
  const lines = [
    small.length >= 6 && `${small.length} of the ${rows.length} payments this month were under ${rupees(SMALL)}, and together they took ${rupees(smalls)}. Each one is too small to notice.`,
    ends?.text.startsWith('Say first: yes') && ends.text.split('\n')[0].replace(/^Say first: yes, more at weekends\. /, ''),
    top && g && g.checked === 'now' && g.left > 0 && top.amount < g.left && `${top.what} took ${rupees(top.amount)} this month, which is ${Math.round((100 * top.amount) / g.left)}% of all that is still to save for ${l.goal.name}.`,
    ...seen.map((x) => [x.title, x.note].filter(Boolean).join('. ')),
  ].filter((x) => !!x);
  if (!lines.length) return undefined;
  return {
    text: joined([
      'They want to hear what they haven\'t noticed. Where most of it went is no news, so leave that out. Choose the one below that surprises the most, say it with its figure, then in a sentence why it matters, and one small thing to try:',
      ...lines.map((x) => `- ${x}`),
    ]),
    facts: [{ amount: smalls, is: 'spent', of: 'small', month }, { amount: SMALL, is: 'each', of: 'small' }, { amount: all, is: 'spent', of: ALL, month }, ...(ends?.facts ?? [])],
  };
}

export const WHEN_MOST = /\bwhen do i (?:\w+ )?(?:spend|order|shop|buy)\b|\b(?:which|what) (?:day|time)\b.*\b(?:i|do) (?:\w+ )?(?:spend|order|shop)\b.*|\bkab (?:sabse )?(?:zyada|jyada) (?:kharch|order)\w*|कब (?:सबसे )?(?:ज़्यादा|ज्यादा) (?:खर्च|ऑर्डर)|कधी (?:सर्वात |सगळ्यात )?जास्त खर्च/i;
const DAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const PARTS: Record<string, string> = { morning: 'the morning', afternoon: 'the afternoon', evening: 'the evening', night: 'the night' };
const WEEKS = 8;
/** The day of the week and the part of the day that take the most, over enough weeks to be a habit. */
export function whenText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const from = +new Date(now.getFullYear(), now.getMonth(), now.getDate() - WEEKS * 7);
  const seen = bookOf(l.spends).rows.filter((e) => isSpent(e) && e.ts >= from && e.ts <= +now);
  // One mixer says nothing about a day they usually spend on.
  const usual = middleOf(seen.map((e) => e.s.amount));
  const rows = seen.filter((e) => !isOneOff(e, usual));
  if (rows.length < 14) return undefined;
  const all = sum(rows.map((e) => e.s.amount));
  const most = <K extends string | number>(key: (e: (typeof rows)[number]) => K | undefined) => { const by = new Map<K, number>(); for (const e of rows) { const k = key(e); if (k !== undefined) by.set(k, (by.get(k) ?? 0) + e.s.amount); } return [...by].sort((a, b) => b[1] - a[1])[0]; };
  const [day, part] = [most((e) => e.weekday), most((e) => (PARTS[e.part] ? e.part : undefined))];
  return {
    text: joined([
      `Say first: ${DAYS[day[0]]}${part ? `, and ${PARTS[part[0]]}` : ''}. ${DAYS[day[0]]} took ${rupees(Math.round(day[1]))} of ${rupees(all)} in the last ${WEEKS} weeks, ${Math.round((100 * day[1]) / all)}%${seen.length > rows.length ? ', without the single large purchases' : ''}.`,
      part && `By the time of day the most goes in ${PARTS[part[0]]}, ${Math.round((100 * part[1]) / all)}%.`,
      'Then one way to use it: decide before that moment comes, such as a list or a dinner planned for it. Give no amount for a day.',
    ]),
    facts: [{ amount: Math.round(day[1]), is: 'spent', of: 'top day', names: [DAYS[day[0]].toLowerCase(), DAYS[day[0]].slice(0, -1).toLowerCase()] }, { amount: all, is: 'spent', of: 'eight weeks' }],
  };
}

export const MY_MONTH = /\b(?:explain|summar\w*|sum up|story|recap|overview|describe)\b.*\b(?:my )?(?:month|spending|money|finances)\b|\b(?:month|spending|money)\b.*\b(?:summary|recap|story|overview|like i['’]?m (?:five|5)|in simple words?)\b|(?:महीने|महिन्या)\S* (?:का|चा|की|ची) (?:हाल|सार|गोष्ट|कहानी)/i;
/** What came, what went, what is there and what is still due, in the order a story has. */
export function monthText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const rows = monthSoFar(ctx);
  if (!rows.length) return undefined;
  const [n, { accounts: a, free }, m] = [nextMonth(l, now), moneyNow({ ...l, told: l.told ?? [] }, now, l.choices), monthState(l.categories, l.spends, now)];
  const by = new Map<string, number>();
  for (const e of rows) if (e.s.categoryId) by.set(e.s.categoryId, (by.get(e.s.categoryId) ?? 0) + e.s.amount);
  const top = [...by].filter(([id]) => l.categories.some((c) => c.id === id)).sort((x, y) => y[1] - x[1]).slice(0, 2);
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  return {
    text: joined([
      'Tell it as a small story in four or five short sentences, in this order, in the simplest words, with one everyday comparison and no list:',
      !!n?.pay && `1. ${rupees(n.pay)} comes in as pay in a month.`,
      `2. ${rupees(sum(rows.map((e) => e.s.amount)))} was spent so far this month in ${rows.length} payments, the most on ${listed(top.map(([id, x]) => `${partOf(id, ctx)} ${rupees(x)}`))}.`,
      m.limit > 0 && `3. The budgets have ${rupees(Math.abs(m.left))} ${m.left < 0 ? 'less than nothing: they are over' : 'left together'}.`,
      a.inBank !== undefined && `4. The bank has ${a.inBank < 0 ? `nothing, it is overdrawn by ${rupees(-a.inBank)}` : rupees(a.inBank)} now${bill ? `, and a card bill of ${rupees(bill.left)} is still to be paid from what comes` : ''}.`,
      free && `5. ${free.free >= 0 ? `${rupees(free.free)} is really free after everything that has a job` : `${rupees(-free.free)} is missing for what is due`}.`,
      'End with whether it is a good month.',
    ]),
    facts: [],
  };
}

export const GETS_BETTER = /\b(?:better|good|smarter|wiser|responsible|disciplined)\b.{0,20}\b(?:with|at|about) (?:my )?(?:money|finances?|spending|saving)\b|\b(?:manage|handle) (?:my )?(?:money|finances) (?:better|well|properly)\b|\bimprove (?:my )?(?:finances?|financial \w+|money \w+)\b|\bspend smarter\b|\bpais[ae] (?:\w+ )?(?:sambhal|manage kar)\w*|पैसे? (?:कैसे )?(?:संभाल|सँभाल|मैनेज)|पैसे कसे सांभाळ/i;
/** Three things for them in the order that matters, each from their own month. */
export function betterText(ctx: ToolCtx): Told {
  const { l, now } = ctx;
  const weak = signsOf(ctx).filter((x) => !x.good && x.step)[0];
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const lines = [
    weak && `${weak.step}, because ${weak.text}`,
    top && `loosen one habit, the one that keeps the most. ${top.text}`,
    g && g.checked === 'now' && g.left > 0 ? `on payday, move ${rupees(g.monthly)} for ${l.goal.name} before spending anything. What is moved first isn't missed` : 'on payday, move a fixed sum away before spending anything. What is moved first isn\'t missed',
  ].filter((x) => !!x);
  return { text: joined(['They want to get better with money. Give these as short rows, in this order, each one a thing to do with its figure. Then ask which one they want to begin with:', ...lines.map((x, i) => `${i + 1}. ${x}.`)]), facts: [] };
}
