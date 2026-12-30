import { chosenIn, middleOf } from '../../brain/habits.ts';
import { nextMonth, repeatIs } from '../../brain/nextMonth.ts';
import { bookOf, monthOf, type Entry } from '../../core/book.ts';
import { monthName, rupees } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { categoryState, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthlyTotal, running } from '../../core/repeats.ts';
import { brandIn } from '../../core/where.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, day, joined, nextPay, partOf } from './facts.ts';
import { placeKey, type Fact } from './meaning.ts';

/** What people try in a new app: something funny, something it can't do, a wish far too large, and "what if" for a week. */

type Told = { text: string; facts: Fact[] };
type Last = { heard: string; say: string } | undefined;
const EN = 'en-IN';
const words = (x: string) => x.trim().split(/\s+/).length;
const tens = (n: number) => Math.round(n / 10) * 10;
const priceOf = (x: string) => { const all = saidPrices(x).filter((n) => n >= 100); return all.length === 1 ? all[0] : undefined; };
const moneyOf = ({ l, now }: ToolCtx) => moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
const goalOf = ({ l, now }: ToolCtx) => { const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined; return g && g.checked === 'now' && g.left > 0 ? g : undefined; };

const FUN = /\b(?:poem|poetry|rhyme|rap|song|joke|jokes|story|limerick|haiku|shayari|shaayari|kavita|sher|gaana|funny|meme)\b|कविता|शायरी|चुटकुला|मज़?ाक|गाना|कहानी|विनोद|गोष्ट/i;
const AGAIN = /\b(?:funnier|again|another|one more|longer|shorter|better|sadder|more)\b|\b(?:aur|ek aur|phir se)\b|और|फिर|अजून|पुन्हा/i;
/** "Write me a poem about my spending", and "make it funnier" after it. */
export const asksFun = (heard: string, last: Last) => !saidPrices(heard).length && ((FUN.test(heard) && words(heard) <= 14 && !/\bfun (?:budget|money)\b/i.test(heard)) || (!!last && FUN.test(last.heard) && AGAIN.test(heard) && words(heard) <= 7));
const VERSE = /\b(?:poem|poetry|rhyme|rap|song|limerick|haiku|shayari|shaayari|kavita|sher|gaana)\b|कविता|शायरी|गाना/i;
/** What a poem is written as, one line under another, whatever the model put between them. */
export const inLines = (say: string, playful: boolean) => { const all = say.replace(/[ \t]*<br\s*\/?>[ \t]*\n?/gi, '\n').replace(/[ \t]+\n/g, '\n'); return playful && !all.includes('\n') ? all.replace(/([,.!?;।]["']?)\s+(?=\S)/g, '$1\n') : all; };
export const inVerse = (heard: string, last: Last) => asksFun(heard, last) && VERSE.test(`${heard} ${last?.heard ?? ''}`);
export function funText(ctx: ToolCtx): Told {
  const { l, now, heard } = ctx;
  const about = guessCategory(heard, l.categories);
  const spent = about ? Math.round(categoryState(l.categories.find((x) => x.id === about)!, l.spends, now).spent) : 0;
  const [top] = about ? [spent > 0 && { what: `the ${partOf(about, ctx)} budget`, amount: spent }] : changesOf(ctx);
  const g = goalOf(ctx);
  return {
    text: joined([
      'They want something playful, and you are good at it. Write exactly what they ask for, about their own month: four to six short lines, warm and funny, in the language they wrote in. The verse or the joke is the whole answer: no line before it, such as "Here is your rap", and no advice after it. Asked for it again, or funnier, write new lines. Laugh with them, never at them, and never say that you can\'t.',
      'A poem, a rap or a song is in verse and not in sentences: at most eight words a line, a new line after each, and every two lines rhyme. The form, with words of your own and never these: "The doorbell rang at half past eight,\\nmy dinner came, my diet can wait.\\nThe pan looked up and softly cried,\\n\'I haven\'t seen an egg be fried.\'"',
      `What to make it of. Use one or two of these figures and no other: ${[top && `${top.what} took ${rupees(top.amount)} this month`, g && `${rupees(g.left)} is still to save for ${ctx.l.goal.name}`].filter(Boolean).join('; ') || 'their month has just begun'}.`,
    ]),
    facts: [],
  };
}

/** "What will my party cost me?" has no figure anywhere, and nothing they paid is one. */
export const WILL_COST = /\bwhat (?:will|would|does|might) .{2,40} cost\b|\bhow much (?:will|would|does|might) .{2,40}\b(?:cost|take)\b|\bkitna (?:kharch|kharcha) (?:hoga|aayega|lagega)\b|कितना (?:खर्च|ख़र्च) (?:होगा|आएगा|लगेगा)|किती खर्च (?:येईल|होईल)/i;
const TO_COME = /\b(?:party|trip|wedding|birthday|holiday|vacation|new year\w*|festival|dinner|function|move|moving|shaa?di|lagna)\b|पार्टी|ट्रिप|शादी|लग्न|जन्मदिन|वाढदिवस/i;
const AFFORDS = /\b(?:can|could|will|would) (?:i|we) (?:be able to )?(?:afford|manage|do)\b.*\b(?:trip|holiday|vacation|wedding|party|honeymoon|festival)\b/i;
export const asksItsCost = (heard: string) => (WILL_COST.test(heard) || AFFORDS.test(heard)) && TO_COME.test(heard) && !saidPrices(heard).length;
export function itsCostText(ctx: ToolCtx): Told {
  const { free } = moneyOf(ctx);
  return {
    text: joined([
      AFFORDS.test(ctx.heard) ? 'They ask whether they can afford something still to come, and name no price. Say first that it depends on what it costs.' : 'They ask what something still to come will cost. Nobody can know that, so say it first, and never call anything they have paid the cost of it.',
      free && (free.free > 0 ? `What is there for it: ${rupees(free.free)} is free now, after the bills, the budgets and the goals.` : 'Nothing is free for it now, so it has to stay very small, or wait for the pay.'),
      'Then ask in one short question how many people, and what they have in mind, so that you can say what it would leave. Two or three sentences, and no plan.',
    ]),
    facts: [],
  };
}
/** "4000 for 3 friends", said to that, is the price of it and no payment. */
export const answersCost = (heard: string, last: Last) => (last && asksItsCost(last.heard) && !/\b(?:paid|spent|gave|bought|diya|diye)\b|दिय|दिल/i.test(heard) ? priceOf(heard) : undefined);

/** Whether a price they name for something to come fits, from what is free and not from a budget. */
export function costFitsText(price: number, ctx: ToolCtx): Told {
  const free = moneyOf(ctx).free?.free;
  const stays = free === undefined ? undefined : free - price;
  return {
    text: joined([
      `They name ${rupees(price)} as the cost of what they asked about just before. Nothing is paid and nothing is added.`,
      stays === undefined ? 'What is free isn\'t known, so say that it depends on that, and ask what the bank has.' : stays >= 0 ? `Say this first: yes, it fits. It comes out of the ${rupees(free!)} that is free now, and ${rupees(stays)} of that stays.` : `Say this first: not all of it now. ${free! > 0 ? `${rupees(free!)} is free, so ${rupees(-stays)} is missing` : 'Nothing is free now'}. A smaller one, or shared by all who come, fits better.`,
      'If others share it, their part comes off, so ask that in one short question. Two or three sentences.',
    ]),
    facts: [{ amount: price, is: 'target', of: 'wish' }, ...(stays === undefined ? [] : [{ amount: Math.abs(stays), is: stays >= 0 ? 'free' : 'to_go', of: 'coming' } as Fact, { amount: Math.abs(stays), is: stays >= 0 ? 'stays' : 'short', of: 'coming' } as Fact])],
  };
}

const WEEK = /\b(?:for|only|just)? ?(?:a|one|this|next|1|ek|is|agle) (?:whole |full )?(?:week|haf?te?|hafta|aathavd\w*)\b|(?:एक|इस|अगले|या) (?:हफ़?्त|सप्ताह|आठवड)/i;
const NONE = /\b(?:skip\w*|stop\w*|no|without|avoid\w*|don['’]?t|band|chh?od\w*|na)\b|बंद|छोड|नहीं|नको|शिवाय|बिना/i;
const FOOD = /\b(?:food|order\w*|swiggy|zomato|deliver\w*|khana)\b|खाना|ऑर्डर|जेवण/i;
/** "What if I skip food orders for a week?" is one week of them, once, and not every month. */
export const skipsWeek = (heard: string) => WEEK.test(heard) && NONE.test(heard) && FOOD.test(heard) && !saidPrices(heard).length && !/\b(?:per|every|each|har) (?:week|haf?t\w*)\b|हर (?:हफ़?्त|सप्ताह)|दर आठवड/i.test(heard);
const ordersOf = ({ l, now }: ToolCtx, brand?: string) => {
  const of = (all: Entry[]) => all.filter((e) => e.kind === 'food_app' && (!brand || placeKey(e.name).includes(placeKey(brand))));
  const months = [...bookOf(l.spends).months].filter(([m]) => m < monthOf(now)).sort(([a], [b]) => a - b).slice(-2);
  const orders = months.map(([, rows]) => of(rows).filter((e) => e.paid).reduce((n, e) => n + e.s.amount, 0)).filter((n) => n > 0);
  return orders.length ? orders.reduce((n, x) => n + x, 0) / orders.length : of(chosenIn(l, now, 'food_app')).reduce((n, e) => n + e.s.amount, 0);
};
/** What the delivery apps take in a usual month. */
export const usualOrders = (ctx: ToolCtx) => tens(ordersOf(ctx));
export function weekText(ctx: ToolCtx): Told | undefined {
  const { l, now, heard } = ctx;
  const brand = brandIn(heard);
  const month = ordersOf(ctx, brand);
  const once = tens((month * 7) / 30);
  if (!once) return undefined;
  const g = goalOf(ctx);
  const [top] = changesOf(ctx).filter((x) => x.kind === 'food_app' && x.keeps);
  return {
    text: joined([
      `They ask about one week without ${brand ? `${brand} orders` : 'food orders'}. Say this first: it keeps about ${rupees(once)}, once, because a usual month has about ${rupees(tens(month))} of them. It is not every month, so never say "a month" of it.`,
      g && `Put into ${l.goal.name}, ${rupees(once)} is a small part of the ${rupees(g.left)} still to save.`,
      top && `For something that lasts, a smaller change: one order less in each week, and not none, keeps about ${rupees(top.keeps)} a month.`,
      'Cooking or eating at home costs something too, so call it before that.',
    ]),
    facts: [{ amount: once, is: 'keeps', of: 'week' }, { amount: once, is: 'suggested', of: 'week' }, { amount: tens(month), is: 'usual', of: 'orders' }],
  };
}

const WHEN = /^\s*(?:(?:so|then|ok(?:ay)?|and|but|toh?|phir)[\s,]+)*(?:by )?(?:when|how soon|how long)\b|\bkab (?:tak|le|kharid|khareed|sak|hoga|milega)?\w*|(?<![\p{L}\p{M}])(?:कब|कधी)(?![\p{L}\p{M}])/iu;
const BUYS = /\b(?:buy|afford|get|purchase|order)\b|\b(?:kharid|khareed|le (?:lu|loo|sak)|lena|lu|loon)\w*|ख़?रीद|ले (?:लूँ|लूं|सक)|घेऊ|परवड/i;
const LARGE = /\b(?:car|bike|scooter|house|home|flat|loan|emi|rent)\b|कार|बाइक|घर|लोन|ईएमआई/i;
/** What they keep up every month without a lean one undoing it, as `savingsRateText` says it. */
export function monthlyMove({ l, now }: ToolCtx): number | undefined {
  const n = nextMonth(l, now);
  if (!n?.pay || n.over === undefined || n.over <= 0) return undefined;
  const [fifth, half] = [Math.round((n.pay * 0.2) / 100) * 100, Math.floor(n.over / 200) * 100];
  return fifth <= n.over * 0.7 ? Math.max(fifth, half) : half;
}
/** "When can I then?", right after something was too much. */
export const thenWhen = (heard: string, last: Last) => (last && WHEN.test(heard) && words(heard) <= 8 && !saidPrices(heard).length && (BUYS.test(last.heard) || words(last.heard) <= 5) && !LARGE.test(last.heard) ? priceOf(last.heard) : undefined);
export function byWhenText(price: number, ctx: ToolCtx): Told | undefined {
  const { now } = ctx;
  const free = Math.max(0, moneyOf(ctx).free?.free ?? 0);
  const move = monthlyMove(ctx);
  const pay = nextPay(ctx);
  if (!move || !pay) return { text: `They ask when they can buy it, at ${rupees(price)}. A usual month leaves nothing for it now, so say that there is no honest date yet, and what would make one: a cheaper one, or a change that keeps something every month.`, facts: [] };
  const short = moneyOf(ctx).free?.free ?? 0;
  // A pizza needs no plan of months. It waits for the pay, and for what is due first.
  if (short < 0 && price <= move / 4) return {
    text: joined([
      `They ask when they can have ${rupees(price)} for it. Say this first: after ${day(pay.on)}, when the pay comes. Until then ${rupees(-short)} is missing for what is due.`,
      `That day what is due goes first, and then ${rupees(price)} fits in the month.`,
      'Two short sentences.',
    ]),
    facts: [{ amount: price, is: 'target', of: 'wish' }],
  };
  const on = (left: number) => { const n = Math.ceil(left / move); return { n, at: new Date(pay.on.getFullYear(), pay.on.getMonth() + n - 1, 1) }; };
  const [all, with_] = [on(price), on(Math.max(0, price - free))];
  const said = (x: { n: number; at: Date }) => `${monthName(x.at, EN)} ${x.at.getFullYear()}`;
  const g = goalOf(ctx);
  return {
    text: joined([
      `They ask when they can have ${rupees(price)} for it. Say this first: in about ${all.n} month${all.n === 1 ? '' : 's'}, by ${said(all)}, with ${rupees(move)} put aside on every payday and no loan.`,
      free > 0 && with_.n < all.n && (with_.n <= 0 ? `Or now, out of the ${rupees(free)} that is free.` : `Then the quicker one in its own sentence: by ${said(with_)}, when the ${rupees(free)} that is free now goes in once at the start. That empties what is extra in the bank.`),
      g && `${ctx.l.goal.name} needs ${rupees(g.monthly)} a month until ${day(g.by)}, from what a month leaves too. If both don't fit, this one waits.`,
      'A cheaper one comes sooner by the same sum. Two or three sentences.',
    ]),
    facts: [{ amount: move, is: 'suggested', of: 'move' }, { amount: move, is: 'monthly', of: 'move' }, { amount: price, is: 'target', of: 'wish' }],
  };
}

const SIP = /\bsips?\b|\bmutual funds?\b|\binvest(?:ment|ing)\w*\b|एसआईपी|एसआयपी|निवेश|गुंतवणूक/i;
const ENDS = /\b(?:close|stop|pause|skip|break|withdraw|cancel|sell|redeem|tod\w*|band|rok\w*|nikal\w*)\b|बंद|रोक|तोड़|तोड|निकाल|थांबव/i;
const FOR_GOAL = /\b(?:for|to|go|goa|trip|goal|ke liye|sathi|saathi)\b|के लिए|साठी|गोवा|ट्रिप/i;
/** "Should I close my SIP to go to Goa?" */
export const endsSip = (heard: string) => SIP.test(heard) && ENDS.test(heard) && FOR_GOAL.test(heard) && !saidPrices(heard).length && !/\bif i lose\b|\bno (?:job|salary|pay)\b/i.test(heard);
export function endsSipText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const invests = running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'invest');
  const g = goalOf(ctx);
  const over = nextMonth(l, now)?.over;
  if (!invests.length || !g || over === undefined) return undefined;
  const sip = Math.round(monthlyTotal(invests));
  const fits = over >= g.monthly;
  return {
    text: joined([
      `They ask whether to end their investing for ${l.goal.name}. Say this first: ${fits ? 'no, there is no need to' : 'pausing it for some months is fine, ending it isn\'t needed'}.`,
      `Why: ${l.goal.name} needs ${rupees(g.monthly)} a month, and a usual month leaves ${over > 0 ? rupees(over) : 'nothing'} after the ${rupees(sip)} of investing has already gone. ${g.fed ? '' : `The two are separate: nothing of the investing is counted in ${l.goal.name}.`}`,
      fits ? `Ending it would only add ${rupees(sip)} a month, and it is their own money growing for later.` : 'What is in it stays theirs and keeps growing while it is paused. Start it again when the goal is there.',
      'Two or three sentences. Advise neither to buy nor to sell any fund.',
    ]),
    facts: [{ amount: sip, is: 'monthly', of: 'invest' }, { amount: sip, is: 'bill', of: 'invest' }, { amount: sip, is: 'keeps', of: 'invest' }, { amount: Math.abs(over), is: over >= 0 ? 'stays' : 'short' }],
  };
}
const FROM_WHERE = /\bwhere (?:does|do|will|would|can|should) .{0,20}(?:money|it|that)\b.{0,12}\bcome from\b|\b(?:paisa|paise|pais[ae]) kaha\w* se\b|(?:पैसा|पैसे) कहाँ? से|पैसे कुठून/i;
export const fromWhere = (heard: string, last: Last) => FROM_WHERE.test(heard) && !!last;
export function fromWhereText(ctx: ToolCtx): Told | undefined {
  const g = goalOf(ctx);
  const { free } = moneyOf(ctx);
  const over = nextMonth(ctx.l, ctx.now)?.over;
  if (!g || over === undefined) return undefined;
  return {
    text: joined([
      `They ask where the money for ${ctx.l.goal.name} comes from. Say this first: ${over >= g.monthly ? `out of the pay. A usual month leaves ${rupees(over)}, and ${ctx.l.goal.name} needs ${rupees(g.monthly)} of it` : `not from a usual month alone, because it leaves ${over > 0 ? rupees(over) : 'nothing'} and ${rupees(g.monthly)} a month is needed`}.`,
      free && free.free > 0 && (free.free >= g.left ? `Or at once: ${rupees(free.free)} is free now, and ${rupees(g.left)} is all that is still to save.` : `${rupees(free.free)} that is free now can go in as well.`),
    ]),
    facts: [{ amount: Math.abs(over), is: over >= 0 ? 'stays' : 'short' }],
  };
}

const RICH = /\b(?:rich|wealthy|crorepati|lakhpati|millionaire|financial(?:ly)? (?:free|freedom|independen\w*))\b|\b(?:ameer|amir)\b|अमीर|करोड़पति|श्रीमंत|कोट्याधीश/i;
/** "How do I get rich?", and "how do I get there?" after "am I rich?". */
export const getsRich = (heard: string, last: Last) => !saidPrices(heard).length && ((RICH.test(heard) && /\b(?:how|become|kais[ea]|ban\w*|get)\b|कैसे|कस[ंा]|बन/i.test(heard) && !/^\s*(?:how rich )?am i\b/i.test(heard)) || (!!last && RICH.test(last.heard) && /\bhow (?:do|can|will) i\b|\bkaise\b|कैसे|कस[ंा]/i.test(heard) && words(heard) <= 8));
export function getsRichText(ctx: ToolCtx): Told {
  const move = monthlyMove(ctx);
  const YEARS = 10;
  const put = move && Math.floor((move * 12 * YEARS) / 10_000) * 10_000;
  const takes = nextMonth(ctx.l, ctx.now);
  const usual = takes?.pay && takes.over !== undefined ? Math.round((takes.pay - takes.over) / 100) * 100 : undefined;
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  return {
    text: joined([
      'They ask how to become rich. Say first that it comes from keeping a part of every pay for many years, and from no trick or tip.',
      move ? `Theirs: ${rupees(move)} put away on every payday is ${rupees(put!)} in ${YEARS} years, before anything it earns.` : `A month of theirs leaves nothing for it yet, so it begins with one change${top ? `: ${top.text}` : ''}.`,
      `The order: a reserve of three usual months first${usual ? `, about ${rupees(usual * 3)}` : ''}, then money for the long run, such as a low-cost index fund, which can also fall in some years. Say that this is general and no advice to buy.`,
      'Three or four sentences.',
    ]),
    facts: move ? [{ amount: move, is: 'suggested', of: 'move' }, { amount: move, is: 'monthly', of: 'move' }, { amount: put!, is: 'suggested', of: 'rich' }, { amount: put!, is: 'saved', of: 'rich' }, ...(usual ? [{ amount: usual * 3, is: 'suggested', of: 'fund' } as Fact] : [])] : [],
  };
}

const TRUST = /\bwhy (?:should|would|must) i (?:trust|believe|rely on)\b|\b(?:have|were|are|can|could|do) you (?:ever |sometimes |always |often )?(?:been |be |get |make )?(?:wrong|mistakes?|errors?|mistaken|right|correct)\b|\b(?:tum|aap)\w* (?:kabhi )?galat\b|\bhow (?:do|can|would|will) i (?:know|trust|be sure)\b.*\b(?:you|right|correct|true|sure|numbers?|figures?|amounts?)\b|\b(?:can|should) i (?:trust|believe|rely on) (?:you|this|these)\b|\bhow (?:accurate|reliable|sure) are you\b|\b(?:tum|aap|tu)\w* (?:par|pe) (?:bharosa|vishwas|yakeen)\w*|भरोसा|विश्वास/i;
const ADVISES = /\b(?:is|are|was) (?:this|you|that|it)\b.*\b(?:financial|investment|legal|tax|professional) (?:advice|advisor|adviser)\b|\bare you (?:a |an )?(?:sebi|registered|licensed|certified|qualified)\b|\b(?:sebi|registered) (?:advisor|adviser)\b/i;
export const asksTrust = (heard: string) => (saidPrices(heard).length ? undefined : ADVISES.test(heard) ? 'advice' as const : TRUST.test(heard) ? 'trust' as const : undefined);
export function trustText(ctx: ToolCtx, is: 'advice' | 'trust'): Told {
  const { accounts: a } = moneyOf(ctx);
  return {
    text: is === 'advice' ? joined([
      'Say first: no, this is general guidance made from their own payments, and you are no registered investment adviser.',
      'Then what you do: show what a purchase or a change does to their month, and explain how things such as an FD, a SIP or a card work. For a large decision about investing, a SEBI-registered adviser. Two or three sentences, no figures.',
    ]) : joined([
      'They ask whether they can rely on you. Say it plainly in three short sentences: every amount is worked out on their phone from their own payments and checked before you say it; they can check any of it, because the card under an answer opens the payments behind it; and what you can\'t see is cash, and a payment that came with no message.',
      a.inBank !== undefined && a.inBank > 0 && `One they can compare right now: ${rupees(a.inBank)} in the bank.`,
      'Say too that you can be wrong, and that they should tell you when something doesn\'t match. Never say that you have not been wrong.',
    ]),
    facts: [],
  };
}

const EAT = /\bwhat (?:should|can|do|could) i (?:eat|have|order|get)\b.*\b(?:tonight|today|now|dinner|lunch|breakfast|under|within|below)\b|\b(?:dinner|lunch|breakfast) (?:ideas?|under|within)\b|\bkya (?:kha(?:u|oo|un|oon)|mangwa\w*|manga\w*)\b|क्या (?:खाऊ|मँगवा|मंगवा)\S*|काय खाऊ/i;
export const asksMeal = (heard: string) => EAT.test(heard) && saidPrices(heard).length <= 1;
/** "I don't want to cook", after a meal was asked for. */
export const wontCook = (heard: string, last: Last) => !!last && asksMeal(last.heard) && words(heard) <= 9 && /\b(?:don['’]?t|do not|not|no|can['’]?t|too (?:tired|lazy)|nahi|nahin|mat)\b.*\b(?:cook\w*|kitchen|bana\w*)\b|\b(?:cook\w*|bana\w*)\b.*\b(?:nahi|nahin|mood)\b|(?:बना|पका|स्वयंपाक)\S* .*(?:नहीं|नाही|नको)|नहीं (?:बना|पका)/i.test(heard);
/** Places they already like, by what one visit there usually costs, and no dish nobody can see the price of. */
export function mealText(ctx: ToolCtx, out?: Last): Told | undefined {
  const { l, now, heard } = ctx;
  const most = saidPrices(out?.heard ?? heard)[0] ?? 200;
  const rows = [...bookOf(l.spends).months.values()].flat().filter((e) => e.paid && e.ts <= +now && (e.kind === 'eating_out' || e.kind === 'food_app'));
  const by = new Map<string, number[]>();
  for (const e of rows) by.set(e.name, [...(by.get(e.name) ?? []), e.s.amount]);
  const fits = [...by].map(([name, all]) => ({ name, n: all.length, each: Math.round(middleOf(all)) })).filter((x) => x.each <= most).sort((a, b) => b.n - a.n || b.each - a.each).slice(0, 3);
  const food = l.categories.find((c) => c.id === 'food');
  if (!food) return undefined;
  const order = tens(middleOf(chosenIn(l, now, 'food_app').map((e) => e.s.amount)));
  return {
    text: joined([
      out ? `They don't want to cook, so say nothing of cooking or of home. Choose one place for up to ${rupees(most)} and say it first.` : `They ask what to eat for up to ${rupees(most)}. Choose one and say it first.`,
      fits.length ? `Places of theirs where a visit usually costs less: ${fits.map((x) => `${x.name}, about ${rupees(x.each)}`).join('; ')}. The menu and today's price are in nothing you see, so name no dish as theirs.` : out ? 'None of their places usually costs that little. A plain thali or dosa place near them is the likeliest, and the price is on its board.' : 'None of their places usually costs that little, so something simple at home, such as dal and rice or eggs and toast.',
      !!out && fits.length > 0 && order > fits[0].each && `Beside it, for them to compare: one food order usually costs them about ${rupees(order)}.`,
      fits.length > 0 && !out && 'The cheapest is something simple at home, such as dal and rice or eggs and toast. Say that in half a sentence.',
      'Friendly, one or two sentences, and nothing about habits or what it keeps.',
    ]),
    facts: [...fits.map((x): Fact => ({ amount: x.each, is: 'each', of: placeKey(x.name), names: [x.name] })), ...(fits.length ? [{ amount: fits[0].each, is: 'each' } as Fact] : []), ...(out && order ? [{ amount: order, is: 'each', of: 'orders' } as Fact] : [])],
  };
}

const ENOUGH = /\b(?:is|will|would) (?:that|this|it)\b.{0,12}\b(?:enough|all|it)\b|\b(?:only|just) (?:that|this)\b|\b(?:bas )?itna (?:hi|kaafi|se)\b|\bkaafi hai\b|(?:इतना|यह|इससे) (?:ही )?(?:काफ़?ी|बस)|एवढ(?:ं|ेच) (?:पुरे|पुरेसं)/i;
const GAVE_STEP = /\bone (?:fewer|less) .{0,30}\ba week\b|\bek (?:food )?order kam\b|एक .{0,12}ऑर्डर कम|एक .{0,12}ऑर्डर कमी/i;
/** "Is that really enough?", after one small step. */
export const asksEnough = (heard: string, last: Last) => ENOUGH.test(heard) && words(heard) <= 8 && !!last && GAVE_STEP.test(last.say.replace(/\*/g, '')) && !saidPrices(heard).length;
export function enoughText(ctx: ToolCtx): Told | undefined {
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  const move = goalOf(ctx)?.monthly ?? monthlyMove(ctx);
  if (!top) return undefined;
  return {
    text: joined([
      `They ask whether that one step is enough. Say it honestly and first: as a beginning yes, by itself no. It keeps about ${rupees(top.keeps)} a month, about ${rupees(top.keeps * 12)} in a year.`,
      !!move && `What does most of the work: ${rupees(move)} moved away on every payday, before anything is spent. The small step makes that easier to keep up.`,
      'Two or three sentences.',
    ]),
    facts: [{ amount: top.keeps * 12, is: 'keeps', of: `habit:${top.kind}`, year: true }, ...(move ? [{ amount: move, is: 'monthly', of: 'move' } as Fact] : [])],
  };
}

const WAYS = /\btoo (?:long|hard|far|late|slow|crowded|boring|difficult|tiring|expensive|much work)\b|\bno time\b|\b(?:won['’]?t|doesn['’]?t|can['’]?t|not) work\b|\bbahut (?:time|der|mushkil|door)\b|\bmushkil\b|\bnahi ho (?:pa|sak)\w*|\btime nahi\b|मुश्किल|टाइम नहीं|समय नहीं|कठीण|जमणार नाही/i;
/** "Metro takes too long" says no to a way, and not to the change. */
export const saysNoToWay = (heard: string, last: Last) => !!last && WAYS.test(heard) && words(heard) <= 9 && !/[?？]/.test(heard) && !saidPrices(heard).length && /\b(?:how|stop|reduce|cut|less|kam|kaise|save)\b|कम|कैसे|कमी/i.test(last.heard);
export function anotherWayText(ctx: ToolCtx, last: Last): Told | undefined {
  const { l, now } = ctx;
  const cabs = /\b(?:cabs?|taxis?|uber|ola|rapido|autos?)\b|कैब|कॅब|टैक्सी/i.test(`${last?.heard} ${last?.say}`);
  const change = changesOf(ctx, undefined, cabs ? 9 : 4).find((x) => (cabs ? x.kind === 'cab' : x.keeps > 0));
  const rides = cabs ? [...bookOf(l.spends).months.values()].flat().filter((e) => e.paid && e.kind === 'cab' && e.ts <= +now) : [];
  const by = new Map<string, number[]>();
  for (const e of rides) by.set(e.name, [...(by.get(e.name) ?? []), e.s.amount]);
  const each = [...by].map(([name, all]) => ({ name, each: Math.round(middleOf(all)) })).sort((a, b) => a.each - b.each);
  const [low, high] = [each[0], each.at(-1)];
  if (!change && !low) return undefined;
  return {
    text: joined([
      'They say that this way doesn\'t suit them. Agree in half a sentence, don\'t defend it and don\'t repeat it. Then one other way for the same thing:',
      low && high && low.each < high.each && `one ride usually costs them: ${each.map((x) => `${x.name} about ${rupees(x.each)}`).join(', ')}. So the cheapest one when they must ride, and the other way only on days without hurry.`,
      change && `The habit: ${change.text}. Half of it changed is still worth it.`,
    ]),
    facts: each.map((x) => ({ amount: x.each, is: 'each', of: placeKey(x.name), names: [x.name] })),
  };
}
/** "Transfer 500 to mom": he never sends anything, whether or not the AI is on. */
export const sendsMoney = (heard: string) => /^\s*(?:(?:please|can you|could you|hey|ok)[\s,]+)*(?:send|transfer|bhej\w*)\b.*(?:₹|\d)|\b(?:ko|को)\b.*(?:₹|\d).*\b(?:bhej\w*|transfer kar\w*)\b|(?:₹|\d).*\b(?:bhej (?:do|de|dijiye)|transfer kar(?:o| do| de))\b|(?:को|ला) ₹?\d[\d,]*.*(?:भेज|पाठव|ट्रांसफर)/i.test(heard) && !/\b(?:how|what|when|if|every|can i|should i|har|kya)\b|[?？]/i.test(heard);
export const whoTheyPay = (heard: string) => /\b(?:who|whom|names?|list|people)\b.*\b(?:i|we)(?:['’]ve| have)? (?:pay|paid|send|sent|transfer\w*)\b|\bkis(?:ko|e|-kis ko) (?:pais\w*|pay)\b|किस(?:को|े) (?:पैसे|पेमेंट)|कोणाला (?:पैसे|दिले)/i.test(heard) && !saidPrices(heard).length;
/** "I am broke lol": a feeling said lightly, beside what is really there. */
export const saysBroke = (heard: string) => /\b(?:i['’]?m|i am|we are|main|mai|mein)\b.{0,14}\b(?:broke|poor|penniless|out of money|kangal|kangaal|garib|gareeb)\b|\bpaise khatam\b|मैं .{0,10}(?:कंगाल|ग़?रीब)/i.test(heard) && words(heard) <= 8 && !/[?？]|\bam i\b/i.test(heard) && !saidPrices(heard).length;
export function brokeText(ctx: ToolCtx): Told | undefined {
  const { accounts: a, free } = moneyOf(ctx);
  if (!free) return undefined;
  const pay = nextPay(ctx);
  return {
    text: joined([
      `They say it lightly, so answer lightly, in two short sentences. ${free.free > 0 ? `Say this first: not broke at all. ${rupees(free.free)} is free now, after every bill, budget and goal.` : `Say this first: tight, yes, and not for ever. ${rupees(-free.free)} is missing for what is due.`}`,
      pay && `Their pay comes on ${day(pay.on)}.`,
      a.inBank !== undefined && free.free <= 0 && 'Until then only food and what can\'t wait.',
      'No list and no plan. Offer in a few words to find one thing to change.',
    ]),
    facts: [],
  };
}
const WHAT_THEN = /^\s*(?:(?:seriously|really|honestly|ok(?:ay)?|so|but|no|fine|haha|lol|sach mein|theek hai)[\s,]+)*(?:though[\s,]+)?(?:what (?:do|should|can) i (?:really |actually )?do(?: now| then| about it)?|(?:(?:to|toh|ab) )?(?:main |mai )?kya kar(?:u|un|oon|na chahiye))\s*(?:though|now|then)?\s*[?.]*\s*$/i;
export const asksWhatThen = (heard: string) => WHAT_THEN.test(heard);
/** "Seriously though, what do I do?" */
export const wantsOneStep = (heard: string, last: Last) => !!last && saysBroke(last.heard) && WHAT_THEN.test(heard);
/** "Why not?", right after he said that he sends no money. */
export const asksWhyNot = (heard: string, last: Last, refused: string) => !!last && last.say === refused && /^\s*(?:but |ok |and )?(?:why(?: not| can['’]?t you)?|kyu?n?(?: nahi)?|क्यों(?: नहीं)?|का(?: नाही)?)\s*[?.]*\s*$/i.test(heard);
export const whyNotText = (): Told => ({ text: 'They ask why you don\'t send money. Say why in two sentences: SpendIQ only reads the payments that were made, and it has no key to their bank, on purpose, so nothing can ever be moved by mistake or by somebody else. Sending stays in their own UPI app, with their own PIN. No figures.', facts: [] });
