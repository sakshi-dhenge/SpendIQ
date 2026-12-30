import { chosenIn, CHOSEN } from '../../brain/habits.ts';
import { nextMonth, type NextMonth } from '../../brain/nextMonth.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { hasGoal, monthState } from '../../core/money.ts';
import { goalState } from '../../core/goal.ts';
import { longDate, rupees } from '../../core/format.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { reachedOn, withMore } from '../../core/whatIf.ts';
import type { ToolCtx } from './context.ts';
import { joined, listed, partOf } from './facts.ts';
import { ALL, placeKey, type Fact } from './meaning.ts';
import { monthKey } from './reader.ts';

/**
 * What a good adviser would look at before answering "how healthy are my finances?", "is that normal for me?" or "my pay goes up,
 * what now?". Each is worked out here from their own payments with its verdict in words, because a model given only a balance and
 * a budget talks about whichever of the two it saw first.
 */

const EN = 'en-IN';
const sum = (all: number[]) => all.reduce((n, x) => n + x, 0);
const percent = (n: number, of: number) => Math.round((100 * n) / of);
const moneyOf = ({ l, now }: ToolCtx) => moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
type Told = { text: string; facts: Fact[] };

const RESERVE_DAYS = 90;
const EMI_SHARE = 40;
/** The signs of a healthy month, each good or not, with the weakest first among those that aren't. */
export function signsOf(ctx: ToolCtx): { good: boolean; weight: number; text: string; step?: string }[] {
  const { l, now } = ctx;
  const { accounts: a, free } = moneyOf(ctx);
  const n = nextMonth(l, now);
  const m = monthState(l.categories, l.spends, now);
  const bills = sum(a.cards.flatMap((k) => (k.bill ? [k.bill.left] : [])));
  const known = a.inBank !== undefined && !a.reading && !a.uncertainCard;
  const usual = n && n.usual + n.apart;
  const loan = n?.apartOf.find((x) => x.is === 'loan')?.amount ?? 0;
  const days = known && free && usual ? Math.max(0, Math.floor(((a.inBank! - free.card - free.coming) / usual) * 30)) : undefined;
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  return [
    free && { good: free.free >= 0, weight: 9, text: free.free >= 0 ? `everything due is covered, and ${rupees(free.free)} is free in the bank after it` : `${rupees(-free.free)} is missing for what is due and the budgets`, step: 'pay the bills first and hold back on what they choose themselves until pay comes' },
    n?.over !== undefined && n.pay && { good: n.over >= n.pay * 0.2, weight: n.over < 0 ? 8 : 4, text: n.over < 0 ? `a usual month costs ${rupees(-n.over)} more than the pay` : `a usual month leaves ${rupees(n.over)} of ${rupees(n.pay)} pay, ${percent(n.over, n.pay)}%`, step: 'cut the one change that keeps the most' },
    known && bills > 0 && { good: a.inBank! >= bills, weight: 7, text: a.inBank! >= bills ? `the card bill of ${rupees(bills)} can be paid in full` : `the card bill of ${rupees(bills)} is more than the bank has now`, step: 'pay the whole card bill as soon as pay comes' },
    days !== undefined && { good: days >= RESERVE_DAYS, weight: 6, text: days < 1 ? 'without pay nothing in the bank would be left after what is due, and three months is a safe reserve' : `without pay the bank would last about ${days >= 60 ? `${Math.floor(days / 30)} months` : `${days} day${days === 1 ? '' : 's'}`}, and three months is a safe reserve`, step: 'put a fixed sum aside on every payday until three months are there, in the bank or an FD' },
    loan > 0 && n?.pay && { good: percent(loan, n.pay) <= EMI_SHARE, weight: 5, text: `EMIs take ${rupees(loan)} a month, ${percent(loan, n.pay)}% of pay, and under ${EMI_SHARE}% is comfortable`, step: 'take no new EMI until one is over' },
    m.limit > 0 && { good: m.left >= 0, weight: 3, text: m.left >= 0 ? `the budgets have ${rupees(m.left)} left together` : `the budgets are ${rupees(-m.left)} over together`, step: 'choose the one budget that is over and slow it down' },
    g && g.checked === 'now' && g.left > 0 && { good: !!g.fits, weight: 2, text: g.fits ? `${l.goal.name} is on time at ${rupees(g.monthly)} a month` : `${l.goal.name} will be late at what a month leaves`, step: 'add a little more to the goal on payday, or move its day' },
  ].filter((x) => !!x).sort((x, y) => y.weight - x.weight);
}
export const HEALTH = /\bam i (?:(?:very|too|really|so) )?(?:rich|poor|broke|well off|wealthy|(?:doing )?(?:ok|okay|well|fine|good) (?:financially|with money))\b|\bkya (?:main|mai|mein|hum) (?:ameer|amir|gar[ie]+b)\b|क्या (?:मैं|हम) (?:अमीर|ग़?रीब)|\b(?:health\w*|shape|condition|doing)\b.*\b(?:financ\w*|money)\b|\b(?:financ\w*|money)\b.*\b(?:health\w*|shape|condition|doing|check-?up)\b|\bhow (?:are|is) my (?:finances|money|financial \w+)\b|\b(?:financial(?:ly)?|finance) (?:okay|ok|stable|secure|health\w*|condition|haa?la?t)\b|\b(?:meri|mere|mazi|majhi) (?:financial|paise|paiso?n|arthik)\w* .*(?:haa?lat|kais[aei]|kashi)\b|(?:आर्थिक|पैसों की|पैशांची) (?:हालत|स्थिति|स्थिती|सेहत)/i;
export const WORRY = /\b(?:worr(?:y|ies|ying|ied)|concerns?|concerned|bother\w*|problem|mistake|risk|red flag|weak\w*)\b.*\b(?:you|most|biggest|about my|in my)\b|\b(?:biggest|main|worst|one) (?:\w+ )?(?:worry|concern|problem|mistake|risk|red flag|weak\w*)\b|\bsabse badi (?:dikkat|problem|galti|chinta)\b|सबसे बड़ी (?:दिक्कत|समस्या|गलती|चिंता)|सर्वात मोठी (?:अडचण|चूक|काळजी)/i;
export function healthText(ctx: ToolCtx, onlyWorst = false): Told {
  const signs = signsOf(ctx);
  const [weak, strong] = [signs.filter((x) => !x.good), signs.filter((x) => x.good)];
  const facts = signFacts(ctx);
  if (signs.length < 2) return { text: 'Too little is known yet to say how healthy their money is: no bank balance and no whole month.', facts };
  if (onlyWorst) return { facts, text: weak.length ? `Say this one first, and only this one: ${weak[0].text}. The step: ${weak[0].step}. Then one good thing, so it doesn't sound worse than it is: ${strong[0]?.text ?? 'they are looking at it now'}.` : `Nothing worries: ${signs.slice(0, 3).map((x) => x.text).join('; ')}. Say so, then the smallest thing to improve.` };
  // Missing money today outweighs any number of good habits.
  const short = weak[0]?.weight === 9;
  const blind = moneyOf(ctx).free === undefined;
  const verdict = short ? strong.length > weak.length ? 'the months are sound, but right now it is tight' : 'under strain right now' : !weak.length ? blind ? 'good, as far as it can be seen' : 'in very good shape' : strong.length > weak.length ? 'mostly healthy' : signs.some((x) => x.weight === 9 && x.good) ? 'half and half: nothing is missing today, and little is put by' : 'under strain right now';
  return { facts, text: joined([
    `Say first: ${verdict}, ${strong.length} of ${signs.length} signs are good.`,
    blind && 'What the bank has isn\'t known, so say that in the same breath: it is a view of the months, not of today.',
    strong.length > 0 && `Good: ${strong.map((x) => x.text).join('; ')}.`,
    weak.length > 0 && `To work on, the most important first: ${weak.map((x) => x.text).join('; ')}. The one step to give: ${weak[0].step}.`,
    'Say the verdict, two of the good ones, then the first to work on with its step.',
  ]) };
}
function signFacts(ctx: ToolCtx): Fact[] {
  const { l, now } = ctx;
  const n = nextMonth(l, now);
  const bills = sum(moneyOf(ctx).accounts.cards.flatMap((k) => (k.bill ? [k.bill.left] : [])));
  return [...(bills ? [{ amount: bills, is: 'bill' } as Fact] : []), ...(n?.over !== undefined ? [{ amount: Math.abs(n.over), is: n.over < 0 ? 'short' : 'stays' } as Fact] : []), ...(n?.apartOf ?? []).map((x): Fact => ({ amount: x.amount, is: 'bill', of: x.is }))];
}

export const NORMAL = /\b(?:is|was|isn['’]?t) (?:that|this|it|this much)(?: \w+)? (?:normal|usual|typical|too much|a lot|high|okay|ok)\b(?! to\b)|\b(?:normal|usual|typical) for me\b|\b(?:kya )?(?:yeh?|ye|itna) (?:normal|zyada|jyada|theek|sahi) (?:hai|he)\b|(?:यह|ये|इतना) (?:सामान्य|नॉर्मल|ज़्यादा|ज्यादा|ठीक) है|हे (?:नॉर्मल|जास्त|नेहमीचं|ठीक) (?:आहे|का)/i;
/** This month beside their own usual one, budget by budget. A month that isn't over is held against a whole one, and that is said. */
export function normalText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const n = nextMonth(l, now);
  if (!n) return undefined;
  const month = monthKey(now);
  const spent = new Map<string, number>();
  for (const c of l.categories) spent.set(c.id, sum((bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now && e.s.categoryId === c.id).map((e) => e.s.amount)));
  const rows = l.categories.flatMap((c) => { const usual = n.parts.find((x) => x.id === c.id)?.usual; const now_ = Math.round(spent.get(c.id) ?? 0); return usual && now_ ? [{ id: c.id, now: now_, usual, more: now_ - usual }] : []; }).sort((a, b) => b.more - a.more);
  if (!rows.length) return undefined;
  const [above, below] = [rows.filter((x) => x.more > 0), rows.filter((x) => x.more <= 0)];
  const name = (id: string) => partOf(id, ctx);
  return {
    text: joined([
      'Normal for them means beside their own usual whole month, and never beside other people.',
      above.length ? `Above their usual already, with the month not over: ${above.map((x) => `${name(x.id)} ${rupees(x.now)}, where a usual whole month takes ${rupees(x.usual)}, so ${rupees(x.more)} more`).join('; ')}.` : 'Nothing is above their usual whole month.',
      below.length > 0 && `Within their usual: ${below.map((x) => `${name(x.id)} ${rupees(x.now)} of a usual ${rupees(x.usual)}`).join('; ')}.`,
      `Say first whether it is normal for them, naming ${above.length ? name(above[0].id) : 'the largest'}.`,
    ]),
    facts: rows.flatMap((x): Fact[] => [{ amount: x.now, is: 'spent', of: x.id, month }, { amount: x.usual, is: 'usual', of: x.id }, { amount: Math.abs(x.more), is: 'diff', of: x.id }]),
  };
}

/** Two days of seven, in percent. */
const EVEN = 29;
/** "What if I cook on weekdays and order only at weekends?" is a change to work out, and not this. */
export const WEEKENDS = /^(?!.*(?:\bif\b|\bagar\b|\bcook\w*|\bonly\b|\bsirf\b|अगर|जर |सिर्फ|फक्त|खाना बना|स्वयंपाक))(?=.*(?:\bweek ?ends?\b|वीकेंड|वीकएंड|शनिवार|रविवार))(?=.*(?:\bmore\b|\bless\b|\btoo much\b|\ba lot\b|\bcompar\w*|\bvs\b|\bversus\b|\bweek ?days?\b|\bzyada\b|\bjyada\b|\bjast\b|ज़्यादा|ज्यादा|जास्त))(?=.*(?:\bspen[dt]\w*|\bkharch\w*|\border\w*|खर्च))/i;
/** What the weekends of the last weeks took of all of it. A day has no amount of its own here, so it is a share. */
export function weekendText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const back = 8 * 7;
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
  const seen = bookOf(l.spends).rows.filter((e) => isSpent(e) && e.ts >= +from && e.ts < +new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  // Rent and money for home go out on their own day, whatever day of the week that is.
  const rows = seen.filter((e) => e.kind !== 'person');
  if (rows.length < 14) return undefined;
  const isEnd = (t: number) => new Date(t).getDay() % 6 === 0;
  const [ends, week] = [rows.filter((e) => isEnd(e.ts)), rows.filter((e) => !isEnd(e.ts))];
  const [end, day] = [ends, week].map((all) => Math.round(sum(all.map((e) => e.s.amount))));
  const share = percent(end, end + day);
  const kinds = new Map<string, number>();
  for (const e of ends) kinds.set(e.name, (kinds.get(e.name) ?? 0) + e.s.amount);
  const [top] = [...kinds].sort((a, b) => b[1] - a[1]);
  return {
    text: joined([
      `Say first: ${share > EVEN + 3 ? 'yes, more at weekends' : share < EVEN - 3 ? 'no, less at weekends' : 'about the same'}. Weekends took ${rupees(end)} of ${rupees(end + day)} in the last 8 weeks${rows.length < seen.length ? ', without money to people, such as rent' : ''}. That is ${share}% of the spending in ${EVEN}% of the days.`,
      top && `The largest place at weekends in those weeks: ${top[0]}, ${rupees(top[1])}.`,
      'Say that these are the last 8 weeks, and give no amount for a day.',
      'If they want help with it, one step: decide on Friday which one thing this weekend is for, and what it may cost. Moving an order to a weekday keeps nothing, so promise no amount for it.',
    ]),
    facts: [{ amount: end, is: 'spent', of: 'weekend', names: ['weekends', 'weekend'] }, { amount: day, is: 'spent', of: 'weekday', names: ['weekdays', 'weekday'] }, { amount: end + day, is: 'spent', of: 'eight weeks' }, ...(top ? [{ amount: Math.round(top[1]), is: 'spent', of: placeKey(top[0]), names: [top[0]] } as Fact] : [])],
  };
}

export const RULE = /\b50\s*[/:, -]+\s*30\s*[/:, -]+\s*20\b/;
const EXPLAINS = /\bwhat(?:['’]?s| is| are| does)\b|\bexplain\b|\bmeans?\b|\bkya (?:hai|hota)\b|\bmatlab\b|क्या (?:है|होता)|मतलब|म्हणजे|काय (?:आहे|असत)/i;
const NEEDS = new Set(['loan', 'insurance', 'bills', 'rent', 'groceries', 'travel', 'health']);
/** The rule on their own pay: what it gives each part, beside what a usual month really puts there. */
export function ruleText(ctx: ToolCtx): Told | undefined {
  const n: NextMonth | undefined = nextMonth(ctx.l, ctx.now);
  if (!n?.pay || n.over === undefined) return undefined;
  const parts = [...n.apartOf.map((x) => ({ id: x.is as string, amount: x.amount })), ...n.parts.map((x) => ({ id: x.id, amount: x.usual }))];
  const invest = sum(parts.filter((x) => x.id === 'invest').map((x) => x.amount));
  const needs = sum(parts.filter((x) => NEEDS.has(x.id)).map((x) => x.amount));
  const wants = sum(parts.map((x) => x.amount)) - needs - invest;
  const kept = n.pay - needs - wants;
  const want = [0.5, 0.3, 0.2].map((x) => Math.round(n.pay! * x));
  const line = (what: string, has: number, rule: number) => `${what}: the rule gives ${rupees(rule)}, a usual month of theirs ${rupees(has)}, ${percent(has, n.pay!)}%`;
  return {
    text: joined([
      EXPLAINS.test(ctx.heard) ? 'They ask what the rule is, so explain it first, in one sentence: half of the pay for what is needed, 30% for what is wanted, and 20% for saving and paying back. Then theirs beside it, in one or two sentences.' : '',
      `Say ${EXPLAINS.test(ctx.heard) ? 'then' : 'first'} whether it works for them: ${kept >= want[2] ? 'yes, and they already keep more than it asks' : 'not yet, because less than 20% stays'}.`,
      // To learn the rule, shares are enough: six amounts beside three shares are hard to follow.
      EXPLAINS.test(ctx.heard) || !RULE.test(ctx.heard) ? `Of their pay, a usual month puts ${percent(needs, n.pay)}% into needs, ${percent(wants, n.pay)}% into wants and ${percent(Math.max(0, kept), n.pay)}% stays. Say it in these shares, without amounts.`
        : `${[line('Needs, 50%', needs, want[0]), line('Wants, 30%', wants, want[1]), line('Savings, 20%', kept, want[2])].join('. ')}.`,
      `Needs here are EMIs, insurance, bills, rent, groceries and travel. Savings are what stays, with ${rupees(invest)} of investing in it. It is a rough guide and not a law.`,
      kept >= want[2] ? 'The step: move that part out on payday, because money that only stays over gets spent.' : 'The step: begin with 10% on payday and go up with the next raise.',
    ]),
    facts: [...want.flatMap((amount, i): Fact[] => [{ amount, is: 'suggested', of: ['needs', 'wants', 'rule'][i] }, { amount, is: 'suggested' }]), { amount: Math.max(0, kept), is: 'keeps' }, { amount: needs, is: 'usual', of: 'needs', names: ['needs'] }, { amount: wants, is: 'usual', of: 'wants', names: ['wants'] }, ...(['keeps', 'usual', 'saved', 'stays'] as const).map((is): Fact => ({ amount: Math.max(0, kept), is, of: 'rule', names: ['savings', 'saving', 'saving and paying back'] })), { amount: invest, is: 'bill', of: 'invest' }],
  };
}

const RISE = /(?=.*(?:\bsalary\b|\bpay\b|\bincome\b|\bpagaa?r\b|\btankhwah\b|सैलरी|तनख़?्वाह|पगार))(?=.*(?:\bgo(?:es|ing)? up\b|\bwent up\b|\bincreas\w*|\bhike\b|\braised?\b|\bbadh\w*|\bvadh\w*|\bmore\b|बढ़|बढ|वाढ))/i;
const WHAT_NOW = /\bwhat (?:should|do|can) i do\b|\bhow (?:should|do|can) i (?:use|split|spend|save)\b|\bwhere should\b|\bkya kar\w*|\bkaise use\b|क्या करूँ|क्या करूं|क्या करना|काय करू|कसे वापर/i;
export const asksRaise = (heard: string) => RISE.test(heard) && WHAT_NOW.test(heard);
/** More pay every month: what it does for the goal and for a reserve, before it becomes a habit to spend it. */
export function raiseText(more: number, ctx: ToolCtx): Told {
  const { l, now } = ctx;
  const n = nextMonth(l, now);
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const half = Math.round(more / 2);
  const on = g && g.checked === 'now' && g.left > 0 ? reachedOn(g.left, withMore(g.perDay, half), now) : undefined;
  const reserve = n && Math.round(((n.usual + n.apart) * 3) / 100) * 100;
  const date = (d: Date) => `${longDate(d, EN)}${d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`}`;
  return {
    text: joined([
      `${rupees(more)} more every month. Say first: decide where it goes before the first one comes, or it is spent without being noticed.`,
      `A simple split: half, ${rupees(half)}, moved away on payday, and the other half for the month. No new EMI on the strength of it.`,
      on && g!.arrivesOn && +on < +g!.arrivesOn && `What that half does: ${l.goal.name} is reached on ${date(on)} instead of ${date(g!.arrivesOn)}, ${Math.round((+g!.arrivesOn - +on) / 86_400_000)} days sooner.`,
      !!reserve && `${on ? 'After that the same half' : 'That half'} builds a reserve of three usual months, ${rupees(reserve)}, which takes ${Math.ceil(reserve / half)} months.`,
    ]),
    facts: [{ amount: more, is: 'pay', of: 'more' }, { amount: half, is: 'suggested', of: 'raise' }, ...(reserve ? [{ amount: reserve, is: 'suggested', of: 'fund' } as Fact] : [])],
  };
}

export const ROAST = /\broast\b|\bmake fun of\b|\btease me\b|\bbe (?:brutal\w*|savage|mean|harsh)\b|\bmaz[ae]a?k uda\w*|\bbezzati\b|मज़ाक उड़ा|बेइज़्ज़ती|रोस्ट|टिंगल/i;
/** The habits that make a good joke: how often, and where. */
export function roastText(ctx: ToolCtx): Told {
  const { l, now } = ctx;
  const month = monthKey(now);
  const rows = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now);
  const places = new Map<string, { name: string; count: number; amount: number }>();
  for (const e of rows.filter((x) => x.kind && CHOSEN.includes(x.kind))) { const p = places.get(e.key) ?? { name: e.name, count: 0, amount: 0 }; p.count++; p.amount += e.s.amount; places.set(e.key, p); }
  const top = [...places.values()].sort((a, b) => b.count - a.count || b.amount - a.amount).slice(0, 4);
  const orders = chosenIn(l, now, 'food_app');
  return {
    text: joined([
      'They ask to be teased. Two or three short, warm, funny lines about what they really did, each with its own count or amount, such as how well the delivery rider must know the door. Laugh with them: nothing about their body, family, job or worth. Then one kind line with one small step.',
      orders.length > 0 && `Food orders this month: ${orders.length}, ${rupees(sum(orders.map((e) => e.s.amount)))}.`,
      top.length > 0 && `Where they went most often: ${listed(top.map((p) => `${p.name} ${p.count} times, ${rupees(p.amount)}`))}.`,
      `${rows.length} payments in ${now.getDate()} days.`,
    ]),
    facts: [{ amount: sum(orders.map((e) => e.s.amount)), is: 'spent', of: 'kind food_app', month }, ...top.map((p): Fact => ({ amount: Math.round(p.amount), is: 'spent', of: p.name.toLowerCase(), names: [p.name], month })), { amount: Math.round(sum(rows.map((e) => e.s.amount))), is: 'spent', of: ALL, month }],
  };
}
