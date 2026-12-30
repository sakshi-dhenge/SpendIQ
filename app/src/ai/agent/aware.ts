import { insightsOf } from '../../brain/insights/index.ts';
import { isOneOff, middleOf } from '../../brain/habits.ts';
import { nextMonth } from '../../brain/nextMonth.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { goalState } from '../../core/goal.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { categoryState, hasGoal, monthState } from '../../core/money.ts';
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
export const monthSoFar = ({ l, now }: ToolCtx) => (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now);

export const UNNOTICED = /\b(?:something|anything|one thing|what)\b.{0,40}\b(?:don['’]?t (?:know|notice|see)|didn['’]?t (?:know|notice)|not (?:notice|know|aware)\w*|surpris\w*|interesting|unusual pattern|hidden)\b|\bsurprise me\b|\bleak\w*|\b(?:any|some|interesting) (?:insights?|patterns?)\b|\bkuch (?:naya|interesting|aisa)\b.*\b(?:bata|nahi)\w*|कुछ (?:नया|ऐसा).*(?:बता|नहीं)|काहीतरी (?:नवीन|वेगळं)/i;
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
    small.length >= 6 && `${small.length} of the ${rows.length} payments this month were under ${rupees(SMALL)}, and together they took ${rupees(smalls)}, ${Math.round((100 * smalls) / all)}% of all spending. Each one is too small to notice. To try: the small things on two days of the week.`,
    ends?.text.startsWith('Say first: yes') && ends.text.split('\n')[0].replace(/^Say first: yes, more at weekends\. /, ''),
    top && g && g.checked === 'now' && g.left > 0 && top.amount < g.left && `${top.what} took ${rupees(top.amount)} this month, which is ${Math.round((100 * top.amount) / g.left)}% of all that is still to save for ${l.goal.name}.`,
    ...seen.map((x) => [x.title, x.note].filter(Boolean).join('. ')),
  ].filter((x) => !!x);
  if (!lines.length) return undefined;
  return {
    text: joined([
      'They want to hear what they haven\'t noticed. Where most of it went is no news, so leave that out. Choose the one below that surprises the most and say it first with all its figures, as it stands there. Then in a sentence why it matters, and one small thing to try:',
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

/** Who they are with money, out of when, where and how often they pay. */
export function personText(ctx: ToolCtx): Told | undefined {
  const [when, unseen] = [whenText(ctx), unnoticedText(ctx)];
  const good = signsOf(ctx).find((x) => x.good);
  if (!when) return undefined;
  return {
    text: joined([
      'They want to know what kind of spender they are. Give it a short, kind and true name from what is below, such as "the evening orderer", then two or three sentences that show why, with two of these figures. End with the one thing that this person does well.',
      when.text.replace(/^Say first: /, 'When: '), unseen?.text, good && `What they do well: ${good.text}.`,
    ]),
    facts: [...when.facts, ...(unseen?.facts ?? [])],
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

export const MONTH_GOES = /^\s*am i on track(?: this month)?\s*\??\s*$|\bhow(?:['’]s| is| has) (?:my|our|this|the) month\b|\bhow(?:['’]s| is| has) (?:my|our|this|the) .{0,12}month (?:been |look\w*|go\w*|do\w*|so far)|\bhow am i doing(?: (?:this month|so far|now))?\s*[?.]*\s*$|\b(?:main|mai|mein|mi) (?:is mahine |abhi )?kais[ae] kar rah\w*|(?:मैं|मी) .{0,14}(?:कैसा|कैसी|कसा|कशी) कर\S* (?:रह|आह)|\b(?:mera|hamara|apna|yeh?|maza|majha|aamcha) ?(?:ye |is )?(?:mahin\w*) kais[ae]\b|\bmahin[ae] kas[ae]\b|महीना कैसा|महिना कसा/i;
/** Whether the month goes well, said first, with what stands behind it. The budgets are on the card already. */
export function monthGoesText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const { free } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const rooms = l.categories.filter((c) => c.limit > 0).map((c) => { const { left } = categoryState(c, l.spends, now); return { name: partOf(c.id, ctx), left, share: left / c.limit }; }).sort((x, y) => x.share - y.share);
  if (!rooms.length || !l.spends.length) return undefined;
  const [over, inside] = [rooms.filter((x) => x.left < 0), rooms.filter((x) => x.left >= 0)];
  const missing = !!free && free.free < 0;
  return {
    text: joined([
      `Say this first: ${missing ? `it is tight, because ${rupees(-free.free)} is missing for what is due` : over.length > inside.length ? 'more went than planned' : over.length ? `good on the whole, with ${over.length === 1 ? 'one budget' : `${over.length} budgets`} over` : 'it goes well, every budget holds'}.`,
      over.length > 0 && `Over: ${listed(over.map((x) => `${x.name} by ${rupees(-x.left)}`))}.`,
      inside.length > 0 && `The one to watch until the month ends: ${inside[0].name}, with ${rupees(inside[0].left)} left.`,
      free ? free.free >= 0 && `${rupees(free.free)} is free in the bank after the bills and the budgets.` : 'What the bank has isn\'t known. Don\'t bring it up.',
      'Two or three sentences and no list, because the card shows the budgets.',
    ]),
    facts: [],
  };
}

export const GETS_BETTER = /\b(?:better|good|smarter|wiser|responsible|disciplined)\b.{0,20}\b(?:with|at|about) (?:my )?(?:money|finances?|spending|saving)\b|\b(?:manage|handle) (?:my )?(?:money|finances) (?:better|well|properly)\b|\bimprove (?:my )?(?:finances?|financial \w+|money \w+)\b|\bspend smarter\b|\bpais[ae] (?:\w+ )?(?:sambhal|manage kar)\w*|पैसे? (?:कैसे )?(?:संभाल|सँभाल|मैनेज)|पैसे कसे सांभाळ/i;
/** Three things for them in the order that matters, each from their own month. */
export const WHERE_START = /\bwhere (?:do|should|can|would) i (?:even |really |actually )?(?:start|begin)\b|\bkah(?:a|aa)n? se (?:shuru|start)\w*|कहाँ से शुरू|कहां से शुरू|कुठून (?:सुरू|सुरुवात)/i;
/** Somebody who doesn't know where to begin gets one thing, and the smallest that counts. */
export function startText(ctx: ToolCtx): Told {
  const made = betterText(ctx);
  const [, first] = made.text.split('\n');
  return { ...made, text: `They don't know where to begin, so give one thing only, for today, with its figure and its reason, in two or three warm sentences and no list:\n${first.replace(/^1\. /, '')}\nSay that this is enough for today, and that you look at the next one together after it.` };
}
export function betterText(ctx: ToolCtx, asMe = false): Told {
  const { l, now } = ctx;
  const weak = signsOf(ctx).filter((x) => !x.good && x.step)[0];
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const lines = [
    weak && `${weak.step}, because ${weak.text}`,
    top && `loosen one habit, the one that keeps the most. ${top.text}`,
    g && g.checked === 'now' && g.left > 0 ? `on payday, move ${rupees(g.monthly)} for ${l.goal.name} before spending anything. What is moved first isn't missed` : 'on payday, move a fixed sum away before spending anything. What is moved first isn\'t missed',
  ].filter((x) => !!x);
  return { text: joined([asMe ? 'They ask what you would do in their place. Say it as "I would", the first one in a sentence with its reason, then the others as short rows, each with its figure:' : 'They want to get better with money. Give these as short rows, in this order, each one a thing to do with its figure. Then ask which one they want to begin with:', ...lines.map((x, i) => `${i + 1}. ${x}.`)]), facts: [] };
}

const CANT_SAVE = /\b(?:why )?(?:can['’]?t|cannot|am i not able to|am i unable to|never|don['’]?t) (?:i )?(?:ever |seem to )?save\b|\bnot able to save\b|\b(?:saving|savings|bachat) (?:hi )?nah?i\w* (?:ho|kar)\w*|\bnah?i\w* bacha (?:paa?t|sak)\w*|\bpais[ae] nah?i\w* bach\w*|नहीं (?:बचा|बच) (?:पात|सकत)|(?:बचत|सेविंग) नहीं हो|(?:बचत|सेव्हिंग) होत नाही|वाचव(?:ता|ू) (?:येत नाही|शकत नाही)/i;
const NOTHING_LEFT = /\b(?:never|hardly|barely) (?:have|has|got) (?:any\w*|much|money)\b.*\bleft\b|\bnothing (?:is )?(?:ever )?left\b.*\b(?:every|each|month|pay|salary)\b|\b(?:salary|pay|earn\w*|kama\w*)\b.*\b(?:nothing|kuch nah?i|kuchh? nah?i)\b.*\b(?:left|bach\w*)\b|\bwhere am i going wrong\b|(?:कमात|सैलरी|पगार).*(?:कुछ नहीं बच|काही उरत नाही)/i;
export const cantSave = (heard: string) => CANT_SAVE.test(heard) || NOTHING_LEFT.test(heard);
/** The pay they name is no price. */
export const NAMES_PAY = /\b(?:earn\w*|salary|income|paid|kama\w*|pagaa?r|tankhwah)\b|सैलरी|कमात|पगार|तनख़?्वाह/i;
/** "I can never save": whether that is so, why it feels so, and the one thing that changes it. */
export function cantSaveText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const n = nextMonth(l, now);
  const { free } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  if (!n && !free) return undefined;
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const move = g && g.checked === 'now' && g.left > 0 ? g.monthly : n?.over && n.over > 0 ? Math.floor(n.over / 200) * 100 : undefined;
  const leaves = n?.over !== undefined && n.over > 0;
  return {
    text: joined([
      leaves ? `Say this first, kindly: they can, and the money is there. A usual month leaves ${rupees(n!.over!)} of their pay. It only stays in the same account as the spending money, so it gets spent without a decision.`
        : n?.over !== undefined ? `Say this first, kindly: it isn't their will. A usual month costs ${rupees(-n.over)} more than the pay, so something has to go out of it before anything can be saved.`
          : 'What comes in each month isn\'t known, so say why it usually happens: saving is left for the end of the month, when nothing is there.',
      leaves && !!move && `The one change: move ${rupees(move)} away on payday${g ? `, for ${l.goal.name}` : ''}, before spending anything, and live on the rest.`,
      top && `The habit that would help the most: ${top.text}.`,
      free && free.free > 0 && `${rupees(free.free)} is free right now, once. A part of it can be moved today.`,
      'No list, and nothing that sounds like a lecture.',
    ]),
    facts: [...(move ? [{ amount: move, is: 'monthly', of: 'move' } as Fact, { amount: move, is: 'suggested', of: 'move' } as Fact] : []), ...(n?.over ? [{ amount: Math.abs(n.over), is: n.over < 0 ? 'short' : 'stays' } as Fact] : [])],
  };
}

export const NICE = /\b(?:something|anything) (?:nice|good|positive|kind)\b|\bcompliment\b|\bcheer me up\b|\bgood news\b|\bwhat (?:am i|do i|did i) do(?:ing)? (?:well|right|good)\b|\bpraise me\b|\b(?:kuch|koi) (?:achh?[aei]|acch?[aei])\b.*\b(?:bata|bol|baat)\w*|\btaa?reef\b|कुछ अच्छा|तारीफ|काहीतरी (?:छान|चांगलं)|कौतुक/i;
/** What they really do well, so that praise is about them. */
export function niceText(ctx: ToolCtx): Told | undefined {
  const good = signsOf(ctx).filter((x) => x.good).slice(0, 4);
  const { l, now } = ctx;
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const lines = [...good.map((x) => x.text), g && g.checked === 'now' && g.saved > 0 && `${rupees(g.saved)} is there for ${l.goal.name} already`].filter((x) => !!x);
  return lines.length ? { text: joined(['They want to hear something good. Two or three warm sentences about what they really do well, the best of these with its figure. No step, no budget list and no "but":', ...lines.map((x) => `- ${x}`)]), facts: [] } : undefined;
}

const WRONG = /\b(?:wrong|incorrect|not (?:right|correct|true)|galat)\b|गलत|ग़लत|चुकीच/i;
const I_HAVE = /\b(?:i (?:only )?have|i['’]?ve|there(?:['’]s| is| are)|only|mere paas|sirf|account (?:mein|me))\b|सिर्फ|मेरे पास|फक्त|माझ्याकडे/i;
/** "That is wrong, I have only 5,000", after what the bank has was told. */
export const correctsBank = (heard: string, last: { say: string } | undefined, amounts: number[]) => WRONG.test(heard) && I_HAVE.test(heard) && amounts.length === 1 && !!last && /\bbank\b|\baccount\b|बैंक|खात|बँक/i.test(last.say);
/** Their word may be the right one: the app counts on from what the bank last told. */
export function correctedText(amount: number, ctx: ToolCtx): string {
  const { accounts: a } = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices);
  const [bank] = a.banks;
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  return joined([
    `They say the bank has ${rupees(amount)}. Don't argue, because they can see their account and you can't. Say first that you may be behind: ${bank ? `the ${rupees(bank.amount)} is counted on from what the bank told on ${shortDate(new Date(bank.at), EN)}` : 'the bank told no balance'}, and cash taken out or a payment the bank sent no message for is missing in it.`,
    'Then how to put it right: they can type the right balance once on Accounts, and everything is counted from that.',
    bill && amount < bill.left && `With ${rupees(amount)} the card bill of ${rupees(bill.left)} has to wait for pay, so that matters most.`,
  ]);
}
