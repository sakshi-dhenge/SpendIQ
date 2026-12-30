import { nextMonth, repeatIs } from '../../brain/nextMonth.ts';
import { longDate, rupees } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { skipsIn } from '../../core/skips.ts';
import { categoryState, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthsOf } from '../../core/months.ts';
import { monthlyCost as costOf, running } from '../../core/repeats.ts';
import { numberWord, saidPrices } from '../../services/parse.ts';
import { monthSoFar } from './aware.ts';
import { payeeOf, type ToolCtx } from './context.ts';
import { paymentFacts } from './evidence.ts';
import { changesOf, day, joined, listed, nextPay, orderText, partOf, payee } from './facts.ts';
import { healthText } from './insight.ts';
import type { Fact } from './meaning.ts';

/** What people ask out of the blue: stop everything, am I in trouble, can I quit, was that too strict, why that day. */

type Told = { text: string; facts: Fact[] };
const monthlyCost = (list: Parameters<typeof costOf>[0]) => Math.round(costOf(list));
const EN = 'en-IN';
const moneyOf = ({ l, now }: ToolCtx) => moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
const goalOf = ({ l, now }: ToolCtx) => { const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined; return g && g.checked === 'now' && g.left > 0 ? g : undefined; };

const PLANS = /\b(?:subscri\w*|memberships?|auto ?pays?)\b|सब्सक्रि|सबस्क्रि|मेंबरशिप/i;
const STOPS = /\b(?:stop\w*|cancel\w*|quit|drop|end|remove|without|cut|band|chhod\w*)\b|बंद|रद्द|कैंसल|कैंसिल|छोड़/i;
const EVERY = /(?<![\p{L}\p{M}])(?:all|every|each|saar[aei]|sabhi|sab|sagl\w*|सभी|सारे|सारी|सब|सगळ\S*)(?![\p{L}\p{M}])/iu;
const KEEPS = /\b(?:how much|save|saving|keep|kitn\w*|bach\w*|kiti|what (?:happens|if))\b|कितन|बच|किती|वाच/i;
/** "If I stop all my subscriptions, how much do I save?" */
export const stopsPlans = (heard: string) => PLANS.test(heard) && STOPS.test(heard) && EVERY.test(heard) && KEEPS.test(heard) && !saidPrices(heard).length;
export function stopsPlansText(ctx: ToolCtx): Told | undefined {
  const plans = running(ctx.l.spends, ctx.now, ctx.l.choices).filter((u) => repeatIs(u, ctx.l) === 'plan').sort((a, b) => monthlyCost([b]) - monthlyCost([a]));
  if (!plans.length) return { text: 'Say this first: no subscription is seen in their payments, so there is nothing to stop. Loans, insurance and investing are no subscriptions. One or two sentences.', facts: [] };
  const month = monthlyCost(plans);
  return {
    text: joined([
      `Say this first: ${rupees(month)} a month, about ${rupees(month * 12)} in a year, if ${plans.length === 1 ? 'the one subscription stops' : `all ${plans.length} subscriptions stop`}.`,
      `Theirs: ${listed(plans.slice(0, 5).map((u) => `${payee(u, ctx)} ${rupees(monthlyCost([u]))}`))}. Loans, insurance and investing aren't in it.`,
      plans.length > 1 && 'Then one sentence: they needn\'t all go. The ones not opened in the last few weeks go first.',
      'Two or three sentences.',
    ]),
    facts: [...(['keeps', 'monthly', 'bill'] as const).map((is): Fact => ({ amount: month, is, of: 'plans' })), ...(['keeps', 'bill', 'spent'] as const).map((is): Fact => ({ amount: month * 12, is, of: 'plans:year', year: true }))],
  };
}

const TROUBLE = /\bam i (?:(?:really|already|now|financially) )*in (?:(?:any|big|financial|money|real|some) )*(?:trouble|danger|a mess)\b|\b(?:should|do) i (?:need to |have to )?(?:be )?(?:worr(?:y|ied)|panic)\b(?!.{0,20}\babout (?:the )?(?:card|emi|loan|bill))|\bis my money (?:ok|okay|fine|safe now|in trouble)\b|\b(?:main|mai|mein) (?:kisi )?(?:musibat|mushkil|pareshani|problem|trouble) (?:me|mein)\b|(?:मुसीबत|मुश्किल|परेशानी) में (?:हूँ|हूं)|अडचणीत आहे/i;
export const asksTrouble = (heard: string) => TROUBLE.test(heard) && !saidPrices(heard).length;
/** The month either covers what is due or it doesn't, and that is said before anything else. */
export function troubleText(ctx: ToolCtx): Told {
  const { free, accounts: a } = moneyOf(ctx);
  if (!free || free.free >= 0) { const told = healthText(ctx); return free ? { ...told, text: `They ask whether they are in trouble. Say this first: no, what is due is covered. Then no more than two of these:\n${told.text.split('\n').filter((x) => !/^Say (?:first|the verdict)/.test(x)).join('\n')}` } : told; }
  const pay = nextPay(ctx);
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : [])).sort((x, y) => x.due.localeCompare(y.due))[0];
  const soon = bill && (!pay || new Date(`${bill.due}T00:00:00`) < pay.on) && a.inBank !== undefined && a.inBank < bill.left;
  const over = nextMonth(ctx.l, ctx.now)?.over;
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((x, y) => y.keeps - x.keeps);
  return {
    text: joined([
      `They ask whether they are in trouble. Say this first, calmly: this month is short, and it can be put right. ${rupees(-free.free)} is missing for what is due.`,
      soon ? `First step: the card bill of ${rupees(bill.left)} is due on ${day(new Date(`${bill.due}T00:00:00`))}, and the bank has ${rupees(a.inBank!)}. ${bill.least && bill.least <= a.inBank! ? `At least the minimum of ${rupees(bill.least)} goes out before that day, so that no late fee comes, and the rest ${pay ? `on ${day(pay.on)}, when the pay comes` : 'as soon as money comes'}, because interest runs on it until then` : 'Call the bank before that day and ask for more time'}.`
        : `First step: ${orderText(ctx)?.short ?? 'what is due comes first, and everything they choose themselves waits until the pay'}.`,
      over !== undefined && over < 0 && `A usual month costs ${rupees(Math.round(-over))} more than the pay, so one regular thing has to get smaller as well.`,
      top && `The change that keeps the most: ${top.text}.`,
      'Three or four short sentences, and nothing that frightens.',
    ]),
    facts: [...(over !== undefined && over < 0 ? [{ amount: Math.round(-over), is: 'short', of: 'usual month' } as Fact] : [])],
  };
}

const QUITS = /\b(?:quit|leave|leaving|quitting|resign\w*|chhod\w*|chhor\w*|sod\w*)\b.{0,24}\b(?:job|work|naukri|nokri|company|corporate)\b|\b(?:job|naukri|nokri)\b.{0,16}\b(?:quit|leave|chhod\w*|chhor\w*|sod\w*)\b|नौकरी छोड़|नौकरी छोड|नोकरी सोड|\btake a (?:career )?break\b|\bsabbatical\b/i;
const IN_MONTHS = /(\S+)[\s-]*(?:months?|mahin\w*|महीन\S*|महिन\S*)/iu;
/** "I want to quit my job in 6 months, am I ready?" It is a plan of their own, and no sudden loss. */
export const quitsIn = (heard: string) => {
  if (!QUITS.test(heard) || saidPrices(heard).some((n) => n >= 1000)) return undefined;
  const word = IN_MONTHS.exec(heard)?.[1]?.toLowerCase() ?? '';
  const n = Number(word) || numberWord(word) || 0;
  return { months: n > 0 && n <= 36 ? n : 0 };
};
export function quitsText(ctx: ToolCtx, months: number, then?: true): Told | undefined {
  const [n, pay, free] = [nextMonth(ctx.l, ctx.now), nextPay(ctx), moneyOf(ctx).free?.free];
  if (!n?.pay || n.over === undefined || free === undefined || !pay) return undefined;
  const takes = Math.round(n.usual + n.apart);
  const g = goalOf(ctx);
  const over = Math.max(0, Math.round(n.over));
  const at = (k: number) => Math.max(0, Math.round(free + over * k - (g?.left ?? 0)));
  const most = Math.floor(over / 100) * 100;
  const need = takes * 3;
  const soonest = over > 0 ? Math.max(0, Math.ceil((need + (g?.left ?? 0) - free) / over)) : undefined;
  const k = months || Math.min(12, soonest ?? 0);
  const [there, lasts] = [at(k), Math.floor(at(k) / takes)];
  const facts: Fact[] = [{ amount: need, is: 'target', of: 'reserve' }, { amount: need, is: 'suggested', of: 'reserve' }, { amount: there, is: 'saved', of: 'then' }, { amount: there, is: 'keeps', of: 'then' }, { amount: there, is: 'stays', of: 'then' }, { amount: most, is: 'monthly', of: 'move' }, { amount: most, is: 'suggested', of: 'move' }];
  if (!over) return { text: joined([`Say this first: not yet. A usual month takes ${rupees(takes)}, all of the pay, so nothing builds up to live on without it.`, 'Before a day is set, a new pay has to be fixed, or the month has to get much smaller. Three sentences, calm and practical.']), facts };
  const plan = `On every payday ${rupees(most)} goes away before anything is spent${g ? `: ${ctx.l.goal.name} first, ${rupees(g.monthly)} a month, and the rest` : ', and all of it'} into a reserve, in the bank or an FD.`;
  if (then) return { text: joined([`They ask what to do until they leave the job. Say this first: ${plan}`, `After ${k} paydays about ${rupees(there)} is there, ${lasts} months of living without pay.`, 'No new EMI until then, and a health cover of their own before the last day, because the one from the company ends with the job. Three sentences.']), facts };
  return {
    text: joined([
      `They think of leaving their job${months ? ` in ${months} months` : ''}. Say this first: not today, because the ${rupees(Math.max(0, free))} that is free ${free >= takes ? `lasts about ${Math.floor(free / takes)} month${Math.floor(free / takes) === 1 ? '' : 's'}` : 'is less than one usual month'} of ${rupees(takes)}. ${months ? (lasts >= 3 ? `In ${months} months, yes, if they save for it` : `In ${months} months it is still too early`) : soonest !== undefined ? `After about ${soonest} paydays, yes, if they save for it` : ''}.`,
      `How: ${plan} After ${k} paydays about ${rupees(there)} is there${g ? `, with ${ctx.l.goal.name} paid,` : ''} and that is ${lasts} months without pay. Three months, ${rupees(need)}, is the least to have, and six is better.`,
      'Three or four sentences. Nothing about autopays or lenders, because nothing is lost yet.',
    ]),
    facts,
  };
}

const STRICT = /\b(?:too |very |zyada |bahut )?(?:strict|tight|harsh|low|little|less|kam|sakht|realistic|possible)\b|बहुत कम|ज़्यादा कम|सख़्त|सख्त|कमी आहे/i;
export const asksStrict = (heard: string) => STRICT.test(heard) && /[?？]|^\s*(?:is|will|kya)\b/i.test(heard) && heard.trim().split(/\s+/).length <= 8 && !saidPrices(heard).length;
/** "Is that too strict?", of a budget that was just set. */
export function strictText(ctx: ToolCtx, id: string, limit: number): Told | undefined {
  const c = ctx.l.categories.find((x) => x.id === id);
  if (!c) return undefined;
  const whole = monthsOf(ctx.l.spends, ctx.now, (s) => s.categoryId === id).filter((m) => m.whole).slice(0, 3);
  if (!whole.length) return undefined;
  const usual = Math.round(whole.reduce((n, m) => n + m.spent, 0) / whole.length);
  const spent = Math.round(categoryState(c, ctx.l.spends, ctx.now).spent);
  const next = longDate(new Date(ctx.now.getFullYear(), ctx.now.getMonth() + 1, 1), EN);
  const [top] = changesOf(ctx).filter((x) => x.budget === id && x.keeps).sort((a, b) => b.keeps - a.keeps);
  const tight = limit < usual;
  return {
    text: joined([
      `They ask whether ${rupees(limit)} a month is too strict for ${partOf(id, ctx)}. Say this first: ${!tight ? `no. A usual whole month takes ${rupees(usual)}, so there is room` : limit >= usual * 0.8 ? `a little, and it can be done. A usual whole month takes ${rupees(usual)}, ${rupees(usual - limit)} more than that` : `yes. A usual whole month takes ${rupees(usual)}, so it would need ${rupees(usual - limit)} less at once`}.`,
      tight && top && `What gets them there: ${top.text}.`,
      spent > limit && `This month ${rupees(spent)} is spent already, so it shows ${rupees(spent - limit)} over until it begins again on ${next}.`,
      'Two sentences.',
    ]),
    facts: [{ amount: limit, is: 'limit', of: id }, { amount: usual, is: 'usual', of: id }, ...(tight ? (['diff', 'over', 'short'] as const).map((is): Fact => ({ amount: usual - limit, is, of: id })) : []), ...(spent > limit ? [{ amount: spent - limit, is: 'over', of: id } as Fact] : [])],
  };
}

const DAY_WHY = /^\s*(?:(?:but|and|so|ok|aur|to)[\s,]+)*(?:why(?: (?:so (?:much|high|many)|that much|is that|was that|that day))?|what (?:did i buy|was it|were they)(?: (?:that day|then))?|kyu+n?(?: itna)?|itna (?:zyada )?kyu+n?|इतना क्यों|क्यों)\s*[?.!]*\s*$/i;
export const asksDayWhy = (heard: string) => DAY_WHY.test(heard);
/** "Why so much?", of one day they just asked about: what was paid on it. */
export function dayWhyText(ctx: ToolCtx, key: string): Told | undefined {
  const rows = monthSoFar(ctx).filter((e) => { const d = new Date(e.ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === key; }).sort((a, b) => b.s.amount - a.s.amount);
  if (!rows.length) return undefined;
  const sum = Math.round(rows.reduce((n, e) => n + e.s.amount, 0));
  const [top] = rows;
  const said = (e: (typeof rows)[number]) => `${payeeOf(ctx, e.s.id)} ${rupees(Math.round(e.s.amount))}`;
  return {
    text: joined([
      `They ask why ${day(new Date(top.ts))} cost ${rupees(sum)}. Say this first: ${top.s.amount >= sum / 2 ? `mostly one payment, ${said(top)}` : `it is ${rows.length} payments, and no large one`}.`,
      rows.length > 1 && `That day: ${rows.slice(0, 5).map(said).join(', ')}.`,
      'What the reason behind it was isn\'t known. One or two sentences, and nothing about the month.',
    ]),
    facts: [{ amount: sum, is: 'spent', of: 'day' }, ...paymentFacts(rows.slice(0, 5).map((e) => e.s.id), ctx.l, ctx.talk)],
  };
}

/** "Does it even matter?", about what they left out: beside what their goal takes in a month. */
export function skipMattersText(ctx: ToolCtx): Told | undefined {
  const all = skipsIn(ctx.l.skips ?? [], ctx.now).filter((x) => x.amount > 0);
  const total = Math.round(all.reduce((n, x) => n + x.amount, 0));
  const g = goalOf(ctx);
  if (!total) return undefined;
  const share = g?.monthly ? Math.round((total / g.monthly) * 100) : 0;
  return {
    text: joined([
      `They ask whether skipping matters. Say this first: yes. ${rupees(total)} was not spent this month, in ${all.length} skip${all.length === 1 ? '' : 's'}${share >= 5 ? `, and that is ${share >= 100 ? 'all' : `about ${share}%`} of the ${rupees(g!.monthly)} a month that ${ctx.l.goal.name} needs` : ''}.`,
      g && 'It only counts once it is moved there, because money that stays beside the spending money is spent on something else.',
      'Two sentences.',
    ]),
    facts: (['keeps', 'saved', 'spent'] as const).map((is): Fact => ({ amount: total, is, of: 'skipped' })),
  };
}
