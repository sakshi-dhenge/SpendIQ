import { CHOSEN, chosenIn } from '../../brain/habits.ts';
import { nextMonth, repeatIs } from '../../brain/nextMonth.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { categoryState, dayKey, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import type { Kind } from '../../core/merchants.ts';
import { running } from '../../core/repeats.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, joined, listed, nextPay, orderText, partOf, payee } from './facts.ts';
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
const EVERY_MONTH = /\b(?:every|each|har|dar) (?:\w+ )?(?:month|mahin\w*)\b|\bhamesha\b|\balways\b|हर महीने|हमेशा|दर महिन्या|नेहमी/i;
const BROKE = /(?=.*\b(?:always|every|usually|har|keep|hamesha)\b)(?=.*\b(?:broke|empty|penniless|(?:nothing|no money) left|kangaa?l)\b)|\bbroke\b.*\b(?:month|salary|payday)\b.*\bend\b|\bwhy (?:am|do) i\b.*\b(?:broke|(?:have )?no money|nothing left)\b/i;
/** "Every month the money is gone" is about their months, and not about the days to payday. */
export const goneEveryMonth = (heard: string) => (EVERY_MONTH.test(heard) && GONE.test(heard) && !TILL_PAY.test(heard)) || BROKE.test(heard);
/** "How do I manage till my salary comes?", "my money is gone already, what do I do?" */
export const asksTillPay = (heard: string) => (TILL_PAY.test(heard) || GONE.test(heard)) && MANAGE.test(heard);
/** What the bank has to live on until pay, after everything that has to leave before it and no more: of a card that pay covers, the minimum. */
export function toPayday(ctx: ToolCtx): number | undefined {
  const { l, now } = ctx;
  const { accounts: a } = moneyOf(ctx);
  const [pay, order] = [nextPay(ctx), orderText(ctx)];
  if (!pay || !order?.fits || a.inBank === undefined) return undefined;
  return Math.round(a.inBank - order.least - sum(running(l.spends, now, l.choices).filter((u) => u.on < pay.on && repeatIs(u, l) !== 'loan').map((u) => u.amount)));
}
/** What is there, what leaves before the next pay, what each budget still allows, and what comes first on payday. */
export function tillPayPlan(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const { accounts: a, free } = moneyOf(ctx);
  const [pay, order] = [nextPay(ctx), orderText(ctx)];
  if (!free || a.inBank === undefined || a.reading) return undefined;
  // Without a payday the month's own end is the one to reach.
  const on = pay?.on ?? new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const before = [
    ...running(l.spends, now, l.choices).filter((u) => u.on < on).map((u) => ({ what: payee(u, ctx), amount: u.amount, on: u.on })),
    ...a.cards.flatMap((k) => (k.bill && k.bill.due < dayKey(on) ? [{ what: 'the card bill', amount: k.bill.left, on: new Date(`${k.bill.due}T00:00:00`) }] : [])),
  ].sort((x, y) => +x.on - +y.on);
  const rooms = l.categories.map((c) => ({ c, left: categoryState(c, l.spends, now).left })).sort((x, y) => x.left - y.left);
  const some = rooms.filter((x) => x.left > 0);
  const days = Math.max(1, Math.round((+on - +new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000));
  const tight = free.free < 0;
  const goes = sum(before.map((x) => x.amount));
  const short = goes > Math.max(0, a.inBank);
  const there = toPayday(ctx);
  return {
    text: joined([
      `Say this first: ${tight ? 'it is tight but it can be done' : 'it reaches'}. ${pay ? `Pay comes on ${day(on)}, in ${days} day${days === 1 ? '' : 's'},` : `When pay comes isn't known, so this is until the month ends, in ${days} day${days === 1 ? '' : 's'},`} and the bank ${a.inBank < 0 ? `is overdrawn by ${rupees(-a.inBank)}` : `has ${rupees(a.inBank)} now`}.`,
      'Then the plan, as two or three short rows, each with what to do and its amount:',
      short ? `- ${listed(before.map((x) => `${x.what} ${rupees(x.amount)} on ${day(x.on)}`))} fall before that, more than the bank has. What to do about it stands below${there && there > 0 ? `, and then ${rupees(there)} is there to live on until pay comes` : ''}.` : before.length > 0 ? `- Leave ${rupees(goes)} for what goes out before that: ${listed(before.map((x) => `${x.what} ${rupees(x.amount)} on ${day(x.on)}`))}.` : '- Nothing leaves by itself before that day.',
      some.length > 0 ? `- Stay inside what the budgets still allow until the month ends: ${listed(some.map((x) => `${partOf(x.c.id, ctx)} ${rupees(x.left)}`))}. ${partOf(some[0].c.id, ctx)} is the tightest.` : '- Every budget is used up, so only food and what can\'t wait until pay comes.',
      '- Anything they only want, such as clothes or a gadget, waits until pay comes.',
      tight ? order?.text.replace(/^Say this first: their/, short ? 'Their' : 'On payday: their') : `${rupees(free.free)} is still free after all of that, so nothing has to be borrowed. Say so, because it calms.`,
      !tight && pay && order?.fits && order.facts[0]?.amount > 0 && `On ${day(pay.on)}, when pay comes: first ${rupees(order.facts[0].amount)} aside for the card bill and the EMIs, then the rest of the month.`,
    ]),
    facts: [{ amount: goes, is: 'bill', of: 'due' }, ...(there && there > 0 ? (['stays', 'free'] as const).map((is): Fact => ({ amount: there, is, of: 'till:pay' })) : []), ...(order?.facts ?? [])],
  };
}

const WORST = /\b(?:worst|biggest|bad|expensive|costliest|main|top)\b(?: \w+){0,3} habits?\b|\bhabits?\b.*\b(?:worst|bad|costs?|costing|expensive)\b|\b(?:buri|kharab|mehen?gi|mahangi) aadat\w*|(?:बुरी|ख़राब|खराब|महँगी|महंगी|महागडी|वाईट) (?:आदत|सवय)/i;
const BREAKS = /\b(?:break|stop|quit|fix|change|control|cut|reduce|lower|bring down|get rid of|get out of|kick)\b(?: \w+){0,2} (?:it|this|that|habit)\b|\b(?:aadat|ise|isko|use|isse)\b.*\b(?:chh?o[rd]\w*|chh?u[rd]\w*|kam|control|badl\w*)\b|(?:आदत|इसे|इसको).*(?:छोड|छोड़|छूट|छुड|कम|बदल)|(?:सवय|हे|ही).*(?:सोड|मोड|कमी|बदल)/i;
const ORDERS_LESS = /(?=.*(?:\bhow\b|\bkais[ea]\b|\bkas[ae]\b|कैसे|कस[ंेा]))(?=.*(?:\bstop\b|\bquit\b|\bcontrol\b|\bbreak\b|\bband\b|\bkam kar\w*|\brok\w*|बंद|रोक|थांबव))(?=.*(?:\border\w*|\bimpuls\w*|\bshopping\b|\bswiggy\b|\bzomato\b|\beating out\b|\bcabs?\b|\btaxis?\b|\buber\b|\bola\b|\brapido\b|ऑर्डर|शॉपिंग|कैब|कॅब|टैक्सी))/i;
export const asksHabit = (heard: string) => WORST.test(heard);
/** "I keep buying things I don't need, help me stop", "what do I do when I feel like buying something?" */
const URGE = /(?=.*\b(?:keep|always|can['’]?t stop|feel like|tempted|urge|craving)\b)(?=.*\b(?:buy\w*|order\w*|shop\w*|spend\w*)\b)|\b(?:kharid|khareed|order kar)\w* (?:ka|ki|ko) (?:mann?|dil)\b|\bbaar baar (?:order|kharid|khareed)\w*|(?:ख़?रीदने|ऑर्डर करने) का मन|बार-?बार (?:ऑर्डर|ख़?रीद)/i;
/** "If I stop, how much sooner?" asks for the sum. */
const SUPPOSES = /\bif\b|\bagar\b|अगर|(?<![\p{L}\p{M}])जर(?![\p{L}\p{M}])/iu;
/** "Mera sabse bada kharcha kya hai?", "what is eating my money?" */
const LARGEST = /\b(?:biggest|largest|highest|main) (?:\w+ )?(?:expense|spend\w*|cost|payment)\b|\bsabse (?:bada|zyada|jyada)\b|\b(?:eating|draining) (?:up )?(?:all )?my (?:money|salary|pay)\b|\bwhere (?:does|did|is) (?:all )?my money\b|सबसे (?:बड़ा|बडा|ज़्यादा|ज्यादा)|सर्वात (?:मोठा|जास्त)/i;
/** "How do I reduce it?", as it is read with nothing before it. */
const KEEP_MORE = /^(?:how can i save more|aur kaise bachau)$/i;
/** "I order too much food, how do I stop?" */
const TOO_OFTEN = /(?=.*\btoo (?:much|many|often)\b)(?=.*\b(?:order|food|shop|buy|cab|spend|eat)\w*\b)(?=.*\bhow (?:do|can|to|should)\b.*\b(?:stop|less|reduce|cut|control|quit)\b)/i;
export const breaksHabit = (heard: string, last?: { heard: string }) => !SUPPOSES.test(heard) && (TOO_OFTEN.test(heard) || ORDERS_LESS.test(heard) || URGE.test(heard) || (BREAKS.test(heard) && !!last && (asksHabit(last.heard) || URGE.test(last.heard) || LARGEST.test(last.heard))) || (!!last && LARGEST.test(last.heard) && KEEP_MORE.test(heard)));
const ASK_HOW: Partial<Record<Kind, string>> = {
  food_app: 'Take the saved card out of the app, so that every order needs a moment. Turn off its notifications, because most of them come at mealtimes. Choose the days for ordering beforehand, and one quick dinner for the other days',
  eating_out: 'Decide on Sunday which days are for eating out. On the others, eat before going out',
  online: 'Leave it in the cart for a day, and see whether it is still wanted. Take the saved card out of the shop, and turn off its sale messages',
  store: 'Go with a list and an amount, and leave what isn\'t on it for the next time',
  cab: 'Leave ten minutes earlier on the days when a bus or the metro goes there too',
  fun: 'Choose one or two a month beforehand, and let the rest pass',
};
const KIND: [Kind, RegExp][] = [['food_app', /\border\w*|\bswiggy\b|\bzomato\b|ऑर्डर/i], ['online', /\bshopping\b|\bonline\b|\bbuy\w*|\bkharid\w*|\bkhareed\w*|\bimpuls\w*|\bamazon\b|\bflipkart\b|\bmyntra\b|शॉपिंग/i], ['eating_out', /\beating out\b/i], ['cab', /\bcabs?\b|\btaxis?\b|\buber\b|\bola\b|\brapido\b|कैब|कॅब|टैक्सी/i]];
const PARTS: Record<string, string> = { morning: 'in the morning', afternoon: 'in the afternoon', evening: 'in the evening', night: 'at night' };
/** The habit that takes the most of what they choose themselves: how much, when it happens, what a little less keeps and, when they ask, how to change it. */
export function habitText(ctx: ToolCtx, how: boolean): Told | undefined {
  const { l, now } = ctx;
  const said = KIND.find(([, re]) => re.test(ctx.heard))?.[0];
  // The one they name may be a small one of theirs.
  const all = changesOf(ctx, undefined, said ? CHOSEN.length : 4).filter((x) => x.kind !== 'quick');
  const top = all.find((x) => x.kind === said) ?? all[0];
  if (!top) return undefined;
  const one = top.keeps ? '' : ' Fewer of them keep what each one costs, once each, so give no amount for a month.';
  const mine = chosenIn(l, now, top.kind);
  const parts = new Map<string, number>();
  for (const e of mine) parts.set(e.part, (parts.get(e.part) ?? 0) + 1);
  const [when] = [...parts].sort((a, b) => b[1] - a[1]);
  const often = when && mine.length > 3 && when[1] * 2 > mine.length && PARTS[when[0]] ? ` ${when[1]} of the ${mine.length} were ${PARTS[when[0]]}, so that is the moment to plan for.` : '';
  const next = all.find((x) => x !== top);
  return {
    text: joined([
      how ? `They ask how to change this habit: ${top.text}.${one}${often}` : `Say first which one, by its name, and that it costs the most of what they choose themselves: ${top.text}.${often}`,
      how ? `What helps people change it: ${ASK_HOW[top.kind] ?? 'Decide beforehand how often, and leave a day between wanting it and paying for it'}. Give two of these as steps for this week${top.keeps ? ', then the amount that one fewer keeps' : ''}.` : 'Then the one change with what it keeps, by its full name. Speak of it as a habit that costs them, never as a fault of theirs.',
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
export const LOAN: Record<Big, { years: number; rate: number; what: string }> = { car: { years: 5, rate: 9.5, what: 'car loan' }, bike: { years: 3, rate: 11, what: 'two-wheeler loan' }, home: { years: 20, rate: 8.5, what: 'home loan' } };
/** Below this, hardly any can be bought with it. */
const FEW: Record<Big, number> = { car: 2_50_000, bike: 50_000, home: 20_00_000 };
const IN_YEARS = /\b(\d{1,2})\s*(?:years?|yrs?|saal|sal|varsh\w*)\b|(\d{1,2})\s*(?:साल|वर्ष)/i;
const MONTHS = 12;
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
  const [, one, two] = IN_YEARS.exec(ctx.heard) ?? [];
  const years = big && !rent ? Number(one ?? two ?? 0) : 0;
  const put = Math.floor((s.most * MONTHS * years) / 10_000) * 10_000;
  return {
    text: joined([
      !big ? `Say this first: up to about ${rupees(s.most)} a month, and less is safer.`
        : rent ? `Say this first: rent for now, unless a home there costs about ${rupees(Math.round(lends! / 0.8 / 50_000) * 50_000)} or less.`
        : lends! < FEW[big!] ? `Say this first: not yet. Their month carries an EMI of up to about ${rupees(s.most)}, and that is a ${loan!.what} of only about ${rupees(lends!)} over ${loan!.years} years.`
        : `Say this first: yes, one with an EMI of up to about ${rupees(s.most)} a month. That is a ${loan!.what} of about ${rupees(lends!)} over ${loan!.years} years.`,
      `Why ${rupees(s.most)}: all EMIs together stay under 40% of the ${rupees(s.pay)} pay${now}, and it takes at most half of the ${rupees(s.over)} that a usual month leaves without it. With it, about ${rupees(s.over - s.most)} would stay.`,
      loan && `An EMI of ${rupees(s.most)} carries a ${loan.what} of about ${rupees(lends!)} over ${loan.years} years, at a rate of about ${loan.rate}%. The bank's own rate decides, so call it rough.`,
      years > 0 && years <= 20 && `They speak of ${years} years: the same ${rupees(s.most)} put aside every month until then is about ${rupees(put)} for the down payment, before anything it earns.`,
      big && big !== 'home' && 'Insurance, fuel and service come on top every month, so the EMI should stay well below that. A down payment of a fifth or more makes it smaller.',
      rent ? renting : big ? 'Ask for the price they have in mind, and then it can be worked out.' : 'If they say the price and the years, the EMI can be worked out.',
      'Nothing about this month\'s budgets: they don\'t decide this.',
    ]),
    facts: [
      ...(['suggested', 'bill', 'limit'] as const).map((is): Fact => ({ amount: s.most, is, of: 'loan:safe' })), ...(put ? (['suggested', 'saved', 'stays'] as const).map((is): Fact => ({ amount: put, is, of: 'loan:down' })) : []), { amount: s.over, is: 'stays' }, { amount: s.over - s.most, is: 'stays', of: 'loan:after' }, { amount: s.pay, is: 'pay' }, ...(s.has ? [{ amount: s.has, is: 'bill', of: 'loan' } as Fact] : []),
      ...(lends ? [{ amount: lends, is: 'suggested', of: 'loan:borrowed' } as Fact, { amount: Math.round(lends / 0.8 / 50_000) * 50_000, is: 'suggested', of: 'price' } as Fact] : []),
    ],
  };
}

const ASSET = /\b(?:gold|silver|shares?|stocks?|stock market|nifty|sensex|crypto\w*|bitcoin|mutual funds?|index funds?|ipos?|sona|chandi)\b|(?<![\p{L}\p{M}])(?:सोना|सोने|सोनं|चाँदी|चांदी|शेयर|शेअर|क्रिप्टो|बिटकॉइन|म्यूचुअल|म्युच्युअल)/iu;
const NOW_OR_NOT = /\b(?:good|right|best) time\b|\bshould (?:i|we)\b|\bshall i\b|\bis it (?:safe|good|wise|worth)\b|\bworth (?:it|buying)\b|\bsahi (?:time|samay|waqt)\b|\b(?:kharid|khareed|le|invest kar)\w* (?:chahiye|lu|loon|lun|sakt[aei])\b|\blena chahiye\b|सही (?:समय|वक़?्त|टाइम)|(?:ख़?रीद|ले|निवेश कर)\S* (?:चाहिए|लूँ|लूं|सकत)|योग्य वेळ|घ्याव|घेऊ का|गुंतवाव/i;
export const asksAsset = (heard: string) => ASSET.test(heard) && NOW_OR_NOT.test(heard);
/** Nobody can say when gold or shares are cheap. What can be said is what of theirs may be locked away, and what comes before it. */
const ONE_SHARE = /\b(?:shares?|stocks?)\b|शेयर|शेअर/i;
export function assetText(ctx: ToolCtx): Told {
  const { l, now } = ctx;
  const { accounts: a, free } = moneyOf(ctx);
  const n = nextMonth(l, now);
  const usual = n && n.usual + n.apart;
  const days = free && usual && a.inBank !== undefined ? Math.max(0, Math.floor(((a.inBank - free.card - free.coming) / usual) * 30)) : undefined;
  const reserve = usual ? Math.round((usual * 3) / 100) * 100 : undefined;
  const thin = days !== undefined && days < 90;
  const fund: Fact[] = reserve ? (['suggested', 'usual'] as const).map((is): Fact => ({ amount: reserve, is, of: 'fund', names: ['reserve', 'three usual months'] })) : [];
  if (ONE_SHARE.test(ctx.heard) && !/\b(?:mutual|index|gold|sip|funds?)\b/i.test(ctx.heard)) return {
    text: joined([
      'They ask about the shares of a company. Say this first: you don\'t say yes or no to one share, because nobody knows where its price goes, whoever says they do.',
      free && free.free <= 0 ? 'What is sure is their own side: nothing is free now, so there is no money for shares this month.'
        : thin ? `What is sure is their own side: a safe reserve comes before any share, three usual months, ${rupees(reserve!)}, and without pay the bank would last about ${days >= 60 ? `${Math.floor(days / 30)} months` : `${days} days`}.` : 'What is sure is their own side: only money they won\'t need for five years or more, and could see fall.',
      'For one company, a SEBI-registered adviser can look at it with them. A broad fund holds many companies, so one bad one hurts less.',
      'Three or four sentences. Never write buy, sell or hold, and call no part of their money right for this share.',
    ]),
    facts: fund,
  };
  return {
    text: joined([
      'Say this first: nobody can tell whether now is the right time, so don\'t wait for one and don\'t rush. Small amounts at regular times take the guess out of it.',
      free && free.free <= 0 ? 'For them: nothing is free now, so not this month.'
        : thin ? `For them a reserve comes before it: without pay the bank would last about ${days >= 60 ? `${Math.floor(days / 30)} months` : `${days} days`}, and three usual months, ${rupees(reserve!)}, is a safe reserve. ${free ? `Of the ${rupees(free.free)} that is free now, most belongs there, and only a small part here.` : ''}`
        : free ? `For them: ${rupees(free.free)} is free now, and a reserve is there, so a part of it can go here.` : 'What is free in their bank isn\'t known, so give no amount as affordable.',
      'It is a small part beside deposits and a broad fund, and never all of it.',
      'Nothing about their budgets, such as food or shopping, because they don\'t decide this.',
    ]),
    facts: fund,
  };
}

const EACH_MONTH = /\b(?:every|each|per|a) month\b|\bmonthly\b|\b(?:har|dar) mah\w*|\bmahine (?:ka|ke|ki)\b|हर मह|महीने (?:का|के|की)|दर मह|महिन्याला/i;
const CAN_I = /\b(?:can|could|should|may) (?:i|we)\b|\bafford\b|\bis it (?:ok|okay|fine|possible|too much)\b|\b(?:de|bhej|kar|le) (?:sakt[aei]|paa?ung[aei]|paa?ug[aei])\b|\bchalega\b|(?:दे|भेज|कर|ले) (?:सकत|पाऊ)|शकत|परवड|चलेल/i;
const NOT_OUT = /\bsav(?:e|ing)\b|\bbacha\w*|\binvest\w*|\bsip\b|\bearn\w*|\bemi\b|\bgoal\b|\bbudget\b|\blimit\b|\bcut\w*\b|\breduc\w*|\bless\b|\bkam (?:kar|karn)\w*|बचा|बचत|निवेश|ईएमआ|लक्ष्य|वाचव|साठव|कम कर|कमी कर/i;
/** "I want to send 5,000 to my parents every month. Can I?" is held against a usual month, and never against what is free once. */
export const everyMonth = (heard: string, amounts: number[]) => (amounts.length === 1 && amounts[0] >= 100 && EACH_MONTH.test(heard) && CAN_I.test(heard) && !NOT_OUT.test(heard) && !SUPPOSES.test(heard) ? amounts[0] : undefined);
export function everyMonthText(amount: number, ctx: ToolCtx): Told {
  const { l, now } = ctx;
  const n = nextMonth(l, now);
  if (n?.over === undefined) return { facts: [], text: `${rupees(amount)} more would go out every month. ${n ? 'Their pay isn\'t known' : 'No whole month was seen yet'}, so nobody can say whether a month has room for it. Say that first, then ask what comes in each month.` };
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const pace = g && g.checked === 'now' && g.left > 0 ? g.monthly : 0;
  const stays = n.over - amount;
  const fits = stays - pace >= 0;
  return {
    text: joined([
      `Say this first: ${stays < 0 ? `no, not every month. ${n.over < 0 ? `A usual month is already ${rupees(-n.over)} short` : `A usual month leaves ${rupees(n.over)}`}, so ${rupees(-stays)} would be missing each time` : fits ? `yes. A usual month leaves ${rupees(n.over)}, and with ${rupees(amount)} more going out ${rupees(stays)} still stays` : `yes, but ${l.goal.name} would come later. A usual month leaves ${rupees(n.over)}, and with ${rupees(amount)} more going out ${rupees(stays)} stays, less than the ${rupees(pace)} it needs`}.`,
      fits && pace > 0 && `${l.goal.name} needs ${rupees(pace)} a month and still fits.`,
      stays >= 0 ? 'One tip: let it leave on payday, so that the rest of the month is planned without it.' : 'What would make room: the change that keeps the most, or a smaller amount.',
      'Nothing about the budgets of this month or about what is free once: it goes out every month.',
    ]),
    facts: [{ amount: Math.abs(stays), is: stays < 0 ? 'short' : 'stays', of: 'every month' }, ...(n.over > 0 ? [{ amount: n.over, is: 'stays' } as Fact] : []), ...(pace ? [{ amount: pace, is: 'monthly', of: l.goal.name.toLowerCase(), names: [l.goal.name] } as Fact] : [])],
  };
}

const BEGINS = /\b(?:never|haven['’]?t|not) (?:\w+ )?invested\b|\b(?:how|where) (?:do|should|can|to) (?:i |we )?(?:start|begin)\b.*\binvest\w*|\binvest\w*\b.*\bhow (?:do|should|can) (?:i|we) (?:start|begin)\b|\bstart(?:ing)? (?:to )?invest\w*|\bnew to invest\w*|\binvest\w* (?:kaise )?(?:shuru|start)\b|निवेश (?:कैसे )?शुरू|गुंतवणूक (?:कशी )?सुरू/i;
const HOW_MUCH_EACH = /\bhow much\b.*\b(?:every|each|per|a) month\b|\bhow much should i (?:put|invest|start)\b|\b(?:har mahine|mahine ka) kitn\w*|\bkitn\w* .*\bhar mahine\b|हर महीने कितन|दर महिन्याला किती/i;
export const beginsInvesting = (heard: string, last?: { heard: string }) => BEGINS.test(heard) || (HOW_MUCH_EACH.test(heard) && (/\binvest\w*|\bsip\b|निवेश|गुंतव/i.test(heard) || (!!last && BEGINS.test(last.heard))));
/** The order for somebody new to it, and what of a usual month is really there for it once the goal has its part. */
export function investingText(ctx: ToolCtx, last?: { heard: string }): Told {
  const { l, now } = ctx;
  const n = nextMonth(l, now);
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const pace = g && g.checked === 'now' && g.left > 0 ? g.monthly : 0;
  const room = n?.over === undefined ? undefined : n.over - pace;
  const most = room === undefined ? undefined : Math.max(0, hundreds(room / 2));
  const already = n?.apartOf.find((x) => x.is === 'invest')?.amount ?? 0;
  const much = !!last && HOW_MUCH_EACH.test(ctx.heard);
  return {
    text: joined([
      most === undefined ? 'What a month leaves isn\'t known, so give no amount as affordable: begin with the smallest a fund takes, and ask what comes in each month.'
        : most ? `${much ? 'Say this first: up' : 'How much: up'} to about ${rupees(most)} a month${already ? ' more' : ''}. A usual month leaves ${rupees(n!.over!)}${pace ? `, ${l.goal.name} needs ${rupees(pace)} of it until its day` : ''}, and half of the rest is easy to keep up in a lean month too. Beginning with much less is fine.`
          : 'A usual month leaves nothing for it yet, so say that first, then the change that keeps the most.',
      already > 0 && `${rupees(already)} a month goes to investing already, so tell them: they have begun.`,
      !much && 'The order, as three short rows: 1. a reserve of three usual months in a deposit; 2. money needed within three years stays in a deposit too; 3. only what can stay for many years goes to a broad index fund by a monthly SIP, which can fall as well as rise.',
      'It is general information and no advice on one product.',
    ]),
    facts: [...(most ? [{ amount: most, is: 'suggested', of: 'sip' } as Fact, { amount: most, is: 'monthly', of: 'sip' } as Fact] : []), ...(n?.over && n.over > 0 ? [{ amount: n.over, is: 'stays' } as Fact] : []), ...(already ? [{ amount: already, is: 'bill', of: 'invest' } as Fact] : [])],
  };
}
