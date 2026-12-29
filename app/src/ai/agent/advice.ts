import { chosenIn } from '../../brain/habits.ts';
import { nextMonth } from '../../brain/nextMonth.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { categoryState, dayKey } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import type { Kind } from '../../core/merchants.ts';
import { running } from '../../core/repeats.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, joined, listed, nextPay, orderText, partOf } from './facts.ts';
import type { Fact } from './meaning.ts';

/**
 * Questions where somebody wants advice more than a figure: how to reach payday, which habit costs the most and how to break it, how
 * large an EMI is safe, whether a car or a house fits, and gold or shares. The sums and the verdict are worked out here from their own
 * month, so that the model has them to explain and nothing to guess.
 */

const EN = 'en-IN';
type Told = { text: string; facts: Fact[] };
const sum = (all: number[]) => all.reduce((n, x) => n + x, 0);
const day = (d: Date) => shortDate(d, EN);
const moneyOf = ({ l, now }: ToolCtx) => moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);

const TILL_PAY = /\bto (?:my |the )?(?:next )?(?:pay ?day|salary|pay(?:che(?:ck|que)))\b|\b(?:till?|until|before|tak)\b.*\b(?:salary|pay ?day|pay(?:che(?:ck|que))?|paid|month ?end|end of (?:the |this )?month)\b|\b(?:salary|pagaa?r|tankhwah|payday|mahin\w* ke (?:aa?khir|end)|month ?end) (?:\w+ )?(?:tak|paryant)\b|(?:सैलरी|तनख़?्वाह|पगार|महीने के (?:आखिर|आख़िर|अंत)|महिन्याच्या (?:शेवट|अखेर))\S* .*(?:तक|पर्यंत)|पगार ?होईपर्यंत/i;
const GONE = /\b(?:money|salary|pay|cash|pais[ae]|pagaa?r|tankhwah)\b.{0,30}\b(?:khatam|khatm|gone|finished|over|ran out|run(?:ning)? out|samp\w*)\b|\b(?:ran|running|run) out of (?:money|cash)\b|(?:पैसे|पैसा|सैलरी|पगार).{0,30}(?:ख़त्म|खत्म|ख़तम|खतम|संप)/i;
const MANAGE = /\bhow\b|\bmanage\b|\bsurvive\b|\bstretch\b|\bget through\b|\bmake it\b|\bwhat (?:do|should|can) i\b|\bkais[ea]\b|\bkas[ae]\b|\bkya kar\w*|कैसे|कस[ंेा]|क्या कर|काय कर/i;
/** "How do I manage till my salary comes?", "my money is gone already, what do I do?" */
export const asksTillPay = (heard: string) => (TILL_PAY.test(heard) || GONE.test(heard)) && MANAGE.test(heard);
/** What is there, what leaves before the next pay, what each budget still allows, and what comes first on payday. */
export function tillPayPlan(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const { accounts: a, free } = moneyOf(ctx);
  const [pay, order] = [nextPay(ctx), orderText(ctx)];
  if (!free || a.inBank === undefined || a.reading) return undefined;
  // Without a payday the month's own end is the one to reach.
  const on = pay?.on ?? new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const before = [
    ...running(l.spends, now, l.choices).filter((u) => u.on < on).map((u) => ({ what: u.merchant, amount: u.amount, on: u.on })),
    ...a.cards.flatMap((k) => (k.bill && k.bill.due < dayKey(on) ? [{ what: 'the card bill', amount: k.bill.left, on: new Date(`${k.bill.due}T00:00:00`) }] : [])),
  ].sort((x, y) => +x.on - +y.on);
  const rooms = l.categories.map((c) => ({ c, left: categoryState(c, l.spends, now).left })).sort((x, y) => x.left - y.left);
  const some = rooms.filter((x) => x.left > 0);
  const days = Math.max(1, Math.round((+on - +new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000));
  const tight = free.free < 0;
  return {
    text: joined([
      `Say this first: ${tight ? 'it is tight but it can be done' : 'it reaches'}. ${pay ? `Pay comes on ${day(on)}, in ${days} day${days === 1 ? '' : 's'},` : `When pay comes isn't known, so this is until the month ends, in ${days} day${days === 1 ? '' : 's'},`} and the bank ${a.inBank < 0 ? `is overdrawn by ${rupees(-a.inBank)}` : `has ${rupees(a.inBank)} now`}.`,
      'Then the plan, as two or three short rows, each with what to do and its amount:',
      before.length > 0 ? `- Leave ${rupees(sum(before.map((x) => x.amount)))} for what goes out before that: ${listed(before.map((x) => `${x.what} ${rupees(x.amount)} on ${day(x.on)}`))}.` : '- Nothing leaves by itself before that day.',
      some.length > 0 ? `- Stay inside what the budgets still allow until the month ends: ${listed(some.map((x) => `${partOf(x.c.id, ctx)} ${rupees(x.left)}`))}. ${partOf(some[0].c.id, ctx)} is the tightest.` : '- Every budget is used up, so only food and what can\'t wait until pay comes.',
      '- Anything they only want, such as clothes or a gadget, waits until pay comes.',
      tight ? order?.text.replace(/^Say this first: /, 'On payday: ') : `${rupees(free.free)} is still free after all of that, so nothing has to be borrowed. Say so, because it calms.`,
      !tight && pay && order?.fits && order.facts[0]?.amount > 0 && `On ${day(pay.on)}, when pay comes: first ${rupees(order.facts[0].amount)} aside for the card bill and the EMIs, then the rest of the month.`,
    ]),
    facts: [{ amount: sum(before.map((x) => x.amount)), is: 'bill', of: 'due' }, ...(order?.facts ?? [])],
  };
}

const WORST = /\b(?:worst|biggest|bad|expensive|costliest|main|top)\b(?: \w+){0,3} habits?\b|\bhabits?\b.*\b(?:worst|bad|costs?|costing|expensive)\b|\b(?:buri|kharab|mehen?gi|mahangi) aadat\w*|(?:बुरी|ख़राब|खराब|महँगी|महंगी|महागडी|वाईट) (?:आदत|सवय)/i;
const BREAKS = /\b(?:break|stop|quit|fix|change|control|get rid of|get out of|kick)\b(?: \w+){0,2} (?:it|this|that|habit)\b|\b(?:aadat|ise|isko|use|isse)\b.*\b(?:chh?o[rd]\w*|chh?u[rd]\w*|kam|control|badl\w*)\b|(?:आदत|इसे|इसको).*(?:छोड|छोड़|छूट|छुड|कम|बदल)|(?:सवय|हे|ही).*(?:सोड|मोड|कमी|बदल)/i;
const ORDERS_LESS = /(?=.*(?:\bhow\b|\bkais[ea]\b|\bkas[ae]\b|कैसे|कस[ंेा]))(?=.*(?:\bstop\b|\bquit\b|\bcontrol\b|\bbreak\b|\bband\b|\bkam kar\w*|\brok\w*|बंद|रोक|थांबव))(?=.*(?:\border\w*|\bimpuls\w*|\bshopping\b|\bswiggy\b|\bzomato\b|\beating out\b|ऑर्डर|शॉपिंग))/i;
export const asksHabit = (heard: string) => WORST.test(heard);
export const breaksHabit = (heard: string, last?: { heard: string }) => ORDERS_LESS.test(heard) || (BREAKS.test(heard) && !!last && asksHabit(last.heard));
const ASK_HOW: Partial<Record<Kind, string>> = {
  food_app: 'Take the saved card out of the app, so that every order needs a moment. Turn off its notifications, because most of them come at mealtimes. Choose the days for ordering beforehand, and one quick dinner for the other days',
  eating_out: 'Decide on Sunday which days are for eating out. On the others, eat before going out',
  online: 'Leave it in the cart for a day, and see whether it is still wanted. Take the saved card out of the shop, and turn off its sale messages',
  store: 'Go with a list and an amount, and leave what isn\'t on it for the next time',
  cab: 'Leave ten minutes earlier on the days when a bus or the metro goes there too',
  fun: 'Choose one or two a month beforehand, and let the rest pass',
};
const KIND: [Kind, RegExp][] = [['food_app', /\border\w*|\bswiggy\b|\bzomato\b|ऑर्डर/i], ['online', /\bshopping\b|\bimpuls\w*|\bamazon\b|\bflipkart\b|\bmyntra\b|शॉपिंग/i], ['eating_out', /\beating out\b/i]];
const PARTS: Record<string, string> = { morning: 'in the morning', afternoon: 'in the afternoon', evening: 'in the evening', night: 'at night' };
/** The habit that takes the most of what they choose themselves: how much, when it happens, what a little less keeps and, when they ask, how to change it. */
export function habitText(ctx: ToolCtx, how: boolean): Told | undefined {
  const { l, now } = ctx;
  const said = KIND.find(([, re]) => re.test(ctx.heard))?.[0];
  const all = changesOf(ctx).filter((x) => x.kind !== 'quick');
  const top = all.find((x) => x.kind === said) ?? all[0];
  if (!top) return undefined;
  const mine = chosenIn(l, now, top.kind);
  const parts = new Map<string, number>();
  for (const e of mine) parts.set(e.part, (parts.get(e.part) ?? 0) + 1);
  const [when] = [...parts].sort((a, b) => b[1] - a[1]);
  const often = when && mine.length > 3 && when[1] * 2 > mine.length && PARTS[when[0]] ? ` ${when[1]} of the ${mine.length} were ${PARTS[when[0]]}, so that is the moment to plan for.` : '';
  const next = all.find((x) => x !== top);
  return {
    text: joined([
      how ? `They ask how to change this habit: ${top.text}.${often}` : `Say first which one, by its name, and that it costs the most of what they choose themselves: ${top.text}.${often}`,
      how ? `What helps people change it: ${ASK_HOW[top.kind] ?? 'Decide beforehand how often, and leave a day between wanting it and paying for it'}. Give two of these as steps for this week, then the amount that one fewer keeps.` : 'Then the one change with what it keeps, by its full name. Speak of it as a habit that costs them, never as a fault of theirs.',
      !how && next && `After it comes: ${next.text}. Leave it out unless they ask for more.`,
    ]),
    facts: [],
  };
}

const EMI = /\bemis?\b|ईएमआई|ईएमआय|किस्त|हप्त/i;
const SAFE = /\bsafe\w*|\bcomfortabl\w*|\bafford\w*|\bmaximum\b|\bmax\b|\bhow (?:big|large|high)\b|\bcan i (?:take|have|manage|carry)\b|\bwhat emi (?:would|should|can|could)\b|\bkitni emi (?:le|theek|sahi|honi|rakh)\w*|सुरक्षित|कितनी (?:ईएमआई|EMI|किस्त) (?:ले|ठीक|सही|होनी|रख)|किती (?:ईएमआय|EMI|हप्ता) (?:घ|ठीक|योग्य|परवड)|परवड/i;
export const asksSafeEmi = (heard: string) => EMI.test(heard) && SAFE.test(heard);
type Big = 'car' | 'bike' | 'home';
const BIG: [Big, RegExp][] = [
  ['car', /\b(?:car|gaa?di|gaadi)\b|कार(?![\p{L}\p{M}])|गाड़ी|गाड़ी|गाडी/iu],
  ['bike', /\b(?:bike|scooter|scooty|motor ?cycle|two ?wheeler)\b|बाइक|बाईक|स्कूट|दुचाकी/i],
  ['home', /\b(?:house|flat|apartment|home|makaa?n|ghar)\b|(?<![\p{L}\p{M}])घर(?![\p{L}\p{M}])|फ़?्लैट|फ्लॅट|मकान/iu],
];
const TO_BUY = /\b(?:buy|afford|own|purchase)\b|\b(?:kharid|khareed)\w*|\b(?:le|lena|leni) (?:sakt[aei]|chahiye|lu|loon|lun)\b|ख़?रीद|(?:ले|लेनी|लेना) (?:सकत|चाहिए|लूँ|लूं)|विकत घ|घेऊ शक|परवड/i;
const NOT_IT = /\b(?:insurance|rental|ride|cab|service|servicing|wash|petrol|fuel|at home|from home|for (?:my |the )?(?:home|house|car|bike)|ghar (?:ka|ke|ki|pe|par|se))\b|घर (?:का|के|की|पर|से)|घरच/i;
/** A car, a bike or a home they think of buying, without a price. */
export const bigThing = (heard: string): Big | undefined => (TO_BUY.test(heard) && !NOT_IT.test(heard) ? BIG.find(([, re]) => re.test(heard))?.[0] : undefined);
const LOAN: Record<Big, { years: number; rate: number; what: string }> = { car: { years: 5, rate: 9.5, what: 'car loan' }, bike: { years: 3, rate: 11, what: 'two-wheeler loan' }, home: { years: 20, rate: 8.5, what: 'home loan' } };
const EMI_SHARE = 0.4;
const hundreds = (n: number) => Math.floor(n / 100) * 100;
/** What an EMI like that borrows. */
const borrows = (emi: number, { years, rate }: { years: number; rate: number }) => { const [r, n] = [rate / 1200, years * 12]; return Math.floor((emi * (1 - (1 + r) ** -n)) / r / 10_000) * 10_000; };
/** The largest EMI their month carries: all EMIs under 40% of pay, and at most half of what a usual month leaves. */
export function safeEmi(ctx: ToolCtx): { most: number; pay: number; over: number; has: number } | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  if (!n?.pay || n.over === undefined) return undefined;
  const has = n.apartOf.find((x) => x.is === 'loan')?.amount ?? 0;
  return { most: Math.max(0, hundreds(Math.min(n.pay * EMI_SHARE - has, n.over / 2))), pay: n.pay, over: n.over, has };
}
export function safeEmiText(ctx: ToolCtx, big?: Big): Told {
  const s = safeEmi(ctx);
  const rent = big === 'home' && /\brent\b|\bkira[ay]\w*|किरा|भाड/i.test(ctx.heard);
  const renting = 'Buying a home makes sense when they stay at least seven or eight years, a fifth of the price is there without touching their reserve, and the EMI isn\'t far above the rent. Otherwise renting and putting the difference aside is better. Ask where they want to live and what the rent is there.';
  if (!s) return { facts: [], text: joined(['What comes in every month isn\'t known here, so no amount can be called safe. Say the rule that works for most people: all EMIs together under 40% of what comes in, and at most half of what a month leaves. Then ask what comes in each month.', rent && renting]) };
  const now = s.has ? ` with the ${rupees(s.has)} of EMI they already pay` : '';
  if (!s.most) return { facts: [{ amount: Math.abs(s.over), is: s.over < 0 ? 'short' : 'stays' }], text: joined([`Say this first: no new EMI now, because ${s.over < 0 ? `a usual month already costs ${rupees(-s.over)} more than the pay` : `a usual month leaves only ${rupees(s.over)}`}. What would change it: one EMI that ends, or the change that keeps the most.`, rent && renting]) };
  const loan = big && LOAN[big];
  const lends = loan && borrows(s.most, loan);
  return {
    text: joined([
      !big ? `Say this first: up to about ${rupees(s.most)} a month, and less is safer.`
        : rent ? `Say this first: rent for now, unless a home there costs about ${rupees(Math.round(lends! / 0.8 / 50_000) * 50_000)} or less.`
        : `Say this first: it depends on the price, and their month carries an EMI of up to about ${rupees(s.most)}.`,
      `Why ${rupees(s.most)}: all EMIs together stay under 40% of the ${rupees(s.pay)} pay${now}, and it takes at most half of the ${rupees(s.over)} that a usual month leaves.`,
      loan && `An EMI of ${rupees(s.most)} carries a ${loan.what} of about ${rupees(lends!)} over ${loan.years} years, at a rate of about ${loan.rate}%. The bank's own rate decides, so call it rough.`,
      big && big !== 'home' && 'Insurance, fuel and service come on top every month, so the EMI should stay well below that. A down payment of a fifth or more makes it smaller.',
      rent ? renting : big ? 'Ask for the price they have in mind, and then it can be worked out.' : 'If they say the price and the years, the EMI can be worked out.',
      'Nothing about this month\'s budgets: they don\'t decide this.',
    ]),
    facts: [
      ...(['suggested', 'bill'] as const).map((is): Fact => ({ amount: s.most, is, of: 'safe emi', names: ['emi'] })), { amount: s.over, is: 'stays' }, { amount: s.pay, is: 'pay' }, ...(s.has ? [{ amount: s.has, is: 'bill', of: 'loan' } as Fact] : []),
      ...(lends ? [{ amount: lends, is: 'suggested', of: 'borrowed' } as Fact, { amount: Math.round(lends / 0.8 / 50_000) * 50_000, is: 'suggested', of: 'price' } as Fact] : []),
    ],
  };
}

const ASSET = /\b(?:gold|silver|shares?|stocks?|stock market|nifty|sensex|crypto\w*|bitcoin|mutual funds?|index funds?|ipos?|sona|chandi)\b|(?<![\p{L}\p{M}])(?:सोना|सोने|सोनं|चाँदी|चांदी|शेयर|शेअर|क्रिप्टो|बिटकॉइन|म्यूचुअल|म्युच्युअल)/iu;
const NOW_OR_NOT = /\b(?:good|right|best) time\b|\bshould (?:i|we)\b|\bshall i\b|\bis it (?:safe|good|wise|worth)\b|\bworth (?:it|buying)\b|\bsahi (?:time|samay|waqt)\b|\b(?:kharid|khareed|le|invest kar)\w* (?:chahiye|lu|loon|lun|sakt[aei])\b|\blena chahiye\b|सही (?:समय|वक़?्त|टाइम)|(?:ख़?रीद|ले|निवेश कर)\S* (?:चाहिए|लूँ|लूं|सकत)|योग्य वेळ|घ्याव|घेऊ का|गुंतवाव/i;
export const asksAsset = (heard: string) => ASSET.test(heard) && NOW_OR_NOT.test(heard);
/** Nobody can say when gold or shares are cheap. What can be said is what of theirs may be locked away, and what comes before it. */
export function assetText(ctx: ToolCtx): Told {
  const { l, now } = ctx;
  const { accounts: a, free } = moneyOf(ctx);
  const n = nextMonth(l, now);
  const usual = n && n.usual + n.apart;
  const days = free && usual && a.inBank !== undefined ? Math.max(0, Math.floor(((a.inBank - free.card - free.coming) / usual) * 30)) : undefined;
  const reserve = usual ? Math.round((usual * 3) / 100) * 100 : undefined;
  const thin = days !== undefined && days < 90;
  return {
    text: joined([
      'Say this first: nobody can tell whether now is the right time, so don\'t wait for one and don\'t rush. Small amounts at regular times take the guess out of it.',
      free && free.free <= 0 ? 'For them: nothing is free now, so not this month.'
        : thin ? `For them a reserve comes before it: without pay the bank would last about ${days >= 60 ? `${Math.floor(days / 30)} months` : `${days} days`}, and three usual months, ${rupees(reserve!)}, is a safe reserve. ${free ? `Of the ${rupees(free.free)} that is free now, most belongs there, and only a small part here.` : ''}`
        : free ? `For them: ${rupees(free.free)} is free now, and a reserve is there, so a part of it can go here.` : 'What is free in their bank isn\'t known, so give no amount as affordable.',
      'It is a small part beside deposits and a broad fund, and never all of it.',
      'Nothing about their budgets, such as food or shopping, because they don\'t decide this.',
    ]),
    facts: reserve ? (['suggested', 'usual'] as const).map((is): Fact => ({ amount: reserve, is, of: 'fund', names: ['reserve', 'three usual months'] })) : [],
  };
}
