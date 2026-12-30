import { nextMonth, repeatIs } from '../../brain/nextMonth.ts';
import { waysOf } from '../../brain/ways.ts';
import { rupees } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { categoryState, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { running } from '../../core/repeats.ts';
import { brandIn } from '../../core/where.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import { safeEmi } from './advice.ts';
import { monthSoFar, unnoticedText } from './aware.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, day, joined, listed, nextPay, partOf, payee, repeatsText } from './facts.ts';
import { saved } from './likely.ts';
import type { Fact } from './meaning.ts';
import { monthKey } from './reader.ts';

/** What people say right after an answer, and what would otherwise be answered with the whole month: "prove it", "is 2,000 ok?", "my rent goes up", "which is the easiest?". */

type Told = { text: string; facts: Fact[] };
type Last = { heard: string; say: string } | undefined;
const words = (x: string) => x.trim().split(/\s+/).length;
const freeOf = ({ l, now }: ToolCtx) => { const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free; return free === undefined ? undefined : Math.round(free); };
const byKeeps = (ctx: ToolCtx) => changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
const goalOf = ({ l, now }: ToolCtx) => { const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined; return g && g.checked === 'now' && g.left > 0 ? g : undefined; };
const sum = (all: number[]) => all.reduce((n, x) => n + x, 0);

const OTHER_AI = /\b(?:chat ?gpt|gpt|gemini|claude|alexa|siri|copilot|meta ai)\b|चैट ?जीपीटी|चॅट ?जीपीटी/i;
const PROVE = /^\s*(?:(?:ok(?:ay)?|really|so|then|and|well|acha|accha)[\s,?!.]+)*(?:prove (?:it|that)|show me(?: how)?|how so|like what|for example|give me an example|sabit kar\w*|dikha\w*|kaise|साबित कर\S*|दिखा\S*|कैसे|दाखव\S*|कसं)\s*[?.!]*\s*$/i;
/** "Prove it", after he said what other assistants can't know. */
export const asksProof = (heard: string, last: Last) => !!last && PROVE.test(heard) && (OTHER_AI.test(last.heard) || /\bwhy (?:should|would) (?:i|we) (?:use|trust)\b|\bwhat makes you\b|\bcan i trust\b|\bhow (?:accurate|right|good) are you\b/i.test(last.heard));
export function proofText(ctx: ToolCtx): Told | undefined {
  const made = unnoticedText(ctx);
  return made && { ...made, text: `They want to see what he knows that a general assistant can't. Prove it with one thing from their own month, and don't speak about himself, a model or other assistants.\n${made.text}` };
}

const TREAT = /\b(?:treat|spoil|reward) (?:my ?self|me)\b|\bsplurge\b|\b(?:something|anything) (?:nice |fun )?for (?:my ?self|me)\b|\bfun money\b|\bhave (?:some|a little) fun\b|\bapne (?:liye|upar|pe)\b|(?:अपने|ख़?ुद के) (?:लिए|ऊपर|पर)|स्वतः(?:साठी|वर)/i;
/** "Can I treat myself a little?" */
export const asksTreat = (heard: string) => TREAT.test(heard) && !saidPrices(heard).length && !brandIn(heard);
export function treatText(ctx: ToolCtx, came?: number): Told | undefined {
  const free = freeOf(ctx);
  if (came && free !== undefined && free < 0) {
    const stays = came + free;
    const small = stays >= 1000 ? Math.round(stays / 1000) * 100 : 0;
    return { text: `Say this first, kindly: first the ${rupees(-free)} that is missing for what is due. ${small ? `${rupees(stays)} of the ${rupees(came)} stays after it, so up to about ${rupees(small)} of that is fine for them` : `It takes all of the ${rupees(came)}, so the treat is something free this time`}.\nTwo sentences.`, facts: stays > 0 ? [{ amount: stays, is: 'stays', of: 'once' }, ...(small ? [{ amount: small, is: 'suggested', of: 'once' } as Fact] : [])] : [] };
  }
  if (came && came >= 1000) {
    const tenth = Math.round(came / 1000) * 100;
    return { text: `Say this first: yes, up to about ${rupees(tenth)}, a tenth of the ${rupees(came)}. The other ${rupees(came - tenth)} goes aside first, as said before. They move it themselves. Something they will remember beats something that comes with a bill every month.\nOne or two warm sentences.`, facts: [{ amount: tenth, is: 'suggested', of: 'once' }, { amount: came - tenth, is: 'stays', of: 'once' }] };
  }
  const rooms = ['shopping', 'food'].flatMap((id) => { const c = ctx.l.categories.find((x) => x.id === id && x.limit > 0); const left = c ? categoryState(c, ctx.l.spends, ctx.now).left : 0; return left >= 100 ? [{ name: partOf(id, ctx), left }] : []; });
  if (free !== undefined && free < 0) return { text: `Say this first, kindly: something small and free now, and the rest after the pay, because ${rupees(-free)} is missing for what is due.\nTwo sentences.`, facts: [] };
  if (!rooms.length) return undefined;
  return { text: `Say this first: yes. ${listed(rooms.map((x) => `${x.name} still has ${rupees(x.left)}`))} until the month ends, and a treat inside one of them changes nothing else.${free ? ` The ${rupees(free)} that is free in the bank isn't needed for it.` : ''}\nOne or two warm sentences.`, facts: [] };
}

const RISES = /\b(?:going up|goes up|go up|went up|increas\w*|rais\w*|hik\w*|more expensive|badh\w*|badha\w*|vadh\w*|costs? \S+ more)\b|बढ़|बढ|वाढ/i;
const A_COST = /\b(rent|kiraya|bhada|emi|fees?|school fees|maintenance|electricity|insurance|premium|bill|petrol|tuition)\b|(किराया|किराए|भाड|फ़?ीस|बिल|ईएमआई)/i;
/** "My rent is going up by 2,000": a cost of every month that grows by so much. */
export function risesBy(heard: string): { amount: number; what: string } | undefined {
  const all = saidPrices(heard).filter((n) => n >= 100);
  const what = A_COST.exec(heard);
  return RISES.test(heard) && what && all.length === 1 && !/\bif\b.*\bpay\b|\b(?:from|to) ₹?\d/i.test(heard) ? { amount: all[0], what: (what[1] ?? what[2]).toLowerCase() } : undefined;
}
export function risesText({ amount, what }: { amount: number; what: string }, ctx: ToolCtx, goal = false): Told | undefined {
  const over = nextMonth(ctx.l, ctx.now)?.over;
  if (over === undefined) return undefined;
  const [stays, g] = [Math.round(over - amount), goalOf(ctx)];
  const name = ctx.l.goal.name;
  const [one, two] = byKeeps(ctx);
  const covers = [one, two].filter((x) => !!x).slice(0, one && one.keeps >= amount ? 1 : 2);
  const kept = sum(covers.map((x) => x!.keeps));
  const onTime = g && stays >= g.monthly;
  const facts: Fact[] = [{ amount, is: 'suggested', of: 'rise' }, { amount: Math.abs(stays), is: stays >= 0 ? 'stays' : 'short', of: 'coming' }, ...(covers.length > 1 ? [{ amount: kept, is: 'keeps', of: 'all' } as Fact] : [])];
  const goalLine = g && `${name} ${onTime ? `is still on time: it takes ${rupees(g.monthly)} a month, and ${rupees(stays)} stays` : `gets tight: it takes ${rupees(g.monthly)} a month, and only ${rupees(Math.max(0, stays))} stays`}`;
  if (goal && g) return { text: joined([`They ask whether ${name} holds with the ${what} ${rupees(amount)} higher. Say this first: ${onTime ? `yes, still on time. It takes ${rupees(g.monthly)} a month, and ${rupees(stays)} of a usual month stays after the higher ${what}` : `not at this pace. ${goalLine}`}.`, 'One or two sentences.']), facts };
  const cover = covers.length > 0 && `${covers.map((x) => x!.step).join('. ')}.${covers.length > 1 ? ` The two together keep about ${rupees(kept)} a month, which is ${kept >= amount ? 'all' : kept >= amount * 0.9 ? 'nearly all' : 'a part'} of it.` : ' That covers it.'}`;
  if (cover && stays >= 0 && /\b(?:what|how|where|which)\b|क्या|कैसे|काय|कसं/i.test(ctx.heard)) return { text: joined([`The ${what} goes up by ${rupees(amount)} a month, and they ask what to change. Say this first: ${covers.length > 1 ? 'two small changes' : 'one small change'}. ${cover}`, `Then that nothing is in danger: a usual month still leaves ${rupees(stays)} after the higher ${what}${goalLine && onTime ? `, and ${name} stays on time` : ''}.`, 'Two or three sentences.']), facts };
  return {
    text: joined([
      `The ${what} goes up by ${rupees(amount)} a month. Say this first: ${stays >= 0 ? `their month carries it. A usual month leaves ${rupees(over)} now, and ${rupees(stays)} after it` : `a usual month doesn't carry it, because ${rupees(-stays)} would be missing`}.`,
      goalLine && `${goalLine}.`,
      covers.length > 0 && `What covers ${kept >= amount * 0.95 ? 'it' : 'a part of it'} without touching their savings: ${cover}`,
      'Two or three sentences: that it fits, the goal, and the change that covers it.',
    ]), facts,
  };
}

const SAVED_MONTH = /\bhow much am i saving\b|\bkitna bacha rah[aeiy]\w*\b|कितन[ाेी] बचा रह[ाेी]|\bhow much (?:(?:money )?(?:did|have) i|i)(?: \w+)? (?:sav\w*|put (?:away|aside)|set aside)\b|\bkitn[aei] (?:pais\w* )?(?:bacha(?:y\w*|e|i)|save (?:kiy\w*|hu\w*|kar\w*))\b|\bwhat (?:did|have) i saved?\b|कितन[ाेी] (?:पैस\S* )?(?:बचाय\S*|बचाए\S*|बचाई|बचत)|किती (?:पैसे )?(?:वाचवल\S*|बचत)/i;
const LONGER = /\b(?:year|so far|all|total|till now|until now|ever|altogether|abhi tak|saal)\b|साल|अब तक|वर्ष|आतापर्यंत/i;
/** "How much did I save this month?", and "and this year?" after it. */
export const asksSaved = (heard: string, last: Last): 'month' | 'all' | undefined => (saidPrices(heard).length || brandIn(heard) || /\bskip\w*|\bavoid\w*|\bnot buying\b|\bchho?d\w*|छोड़|टाळ/i.test(heard) ? undefined : SAVED_MONTH.test(heard) ? (LONGER.test(heard) ? 'all' : /\b(?:last|previous|pichl\w*|today|week|january|february|march|april|may|june|july|august|september|october|november)\b|पिछल|मागच|हफ़्त/i.test(heard) ? undefined : 'month') : last && SAVED_MONTH.test(last.heard) && LONGER.test(heard) && words(heard) <= 6 ? 'all' : undefined);
export function savedText(ctx: ToolCtx, how: 'month' | 'all'): Told | undefined {
  const { l, now } = ctx;
  const goals = [l.goal, ...(l.otherGoals ?? [])].filter((g) => hasGoal(g));
  const here = goals.flatMap((g) => (g.wallet ?? []).filter((x) => monthKey(new Date(x.at)) === monthKey(now) && x.amount > 0));
  const [pays, skips] = [sum(here.filter((x) => x.by !== 'skip').map((x) => x.amount)), sum(here.filter((x) => x.by === 'skip').map((x) => x.amount))];
  const free = freeOf(ctx);
  const taken = goals.map((g) => goalState({ ...l, goal: g }, now)).reduce((n, s) => n + Math.max(0, s.promised - s.wallet), 0);
  const invested = running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'invest' && l.spends.some((s) => s.merchant === u.merchant && monthKey(new Date(s.at)) === monthKey(now)));
  if (how === 'month') {
    const all = pays + skips;
    if (!all) return undefined;
    return {
      text: joined([
        `They ask what they saved this month. Say this first: ${rupees(all)} put aside for ${listed(goals.filter((g) => (g.wallet ?? []).some((x) => here.includes(x))).map((g) => g.name))}${pays && skips ? `, ${rupees(pays)} of it on payday and ${rupees(skips)} from what they skipped` : skips ? ', all of it from what they skipped' : ', on payday'}.`,
        taken > 0 && `Say with it: ${rupees(taken)} of what the wallets counted is needed now for what is due, so it isn't there today. It fills again when the pay comes.`,
        invested.length > 0 && `Beside it ${listed(invested.map((u) => `${rupees(u.amount)} went into ${payee(u, ctx)}`))}, which is their own money growing.`,
        free !== undefined && free > 0 && `One thing more: ${rupees(free)} is still free in the bank, and it counts as saved once it is moved away.`,
        'Two or three warm sentences, and no list.',
      ]),
      facts: [...goals.flatMap((g): Fact[] => { const own = sum((g.wallet ?? []).filter((x) => here.includes(x)).map((x) => x.amount)); return own ? [{ amount: own, is: 'saved', of: g.id, names: [g.name] }] : []; }), { amount: all, is: 'saved', of: 'month' }, { amount: pays, is: 'saved', of: l.goal.id }, { amount: skips, is: 'saved', of: l.goal.id }, ...(taken ? [{ amount: taken, is: 'short', of: l.goal.id } as Fact] : [])],
    };
  }
  const states = goals.map((g) => ({ g, s: goalState({ ...l, goal: g }, now) })).filter((x) => x.s.saved > 0);
  if (!states.length) return undefined;
  const all = sum(states.map((x) => x.s.saved));
  const first = l.spends.reduce((a, s) => (+new Date(s.at) < a ? +new Date(s.at) : a), +now);
  return {
    text: joined([
      `They ask what is saved in all. Say this first: ${states.length > 1 ? `${rupees(all)} so far, ${listed(states.map((x) => `${rupees(x.s.saved)} for ${x.g.name}`))}` : `${rupees(all)} for ${states[0].g.name} so far`}.`,
      `The payments here begin in ${new Date(first).toLocaleString('en-IN', { month: 'long' })}, so what was saved earlier in the year isn't known. Say that in half a sentence.`,
      'Two sentences, and no list.',
    ]),
    facts: [{ amount: all, is: 'saved', of: 'all' }],
  };
}

const USE_CARD = /\b(?:use|using|manage|handle)\b.{0,24}\b(?:well|better|best|wisely|smart\w*|properly|right|responsibl\w*)\b|\b(?:sahi|acch?e|theek) (?:se )?(?:use|istemal)\b|(?:सही|अच्छे) से इस्तेमाल|नीट वापर/i;
/** "How do I use my card well?" */
export const usesCard = (heard: string, last: Last) => USE_CARD.test(heard) && words(heard) <= 12 && !saidPrices(heard).length && (/\bcards?\b|कार्ड/i.test(heard) || (!!last && /\bcards?\b|कार्ड/i.test(last.heard) && /\b(?:it|mine|them|one|that)\b/i.test(heard)));
export function useCardText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const { accounts: a } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const bill = a.cards.flatMap((k) => (k.bill && k.bill.left > 0 ? [k.bill] : []))[0];
  const card = waysOf(l, now).find((w) => w.kind === 'card');
  if (!a.cards.length) return undefined;
  const lacks = bill && a.inBank !== undefined && a.inBank < bill.left;
  const by = bill && day(new Date(`${bill.due}T12:00`));
  const pay = nextPay(ctx);
  const inTime = !!bill && !!pay && pay.on <= new Date(`${bill.due}T23:00`);
  const back = card && 'name' in card.facts ? { name: String(card.facts.name), keeps: card.saves } : undefined;
  return {
    text: joined([
      'They ask how to use a card well. Three short rows, in this order, each a thing to do:',
      `1. ${bill ? lacks && inTime ? `The bank doesn't have the ${rupees(bill.left)} of the bill now, and the pay comes on ${day(pay.on)}, before it is due on ${by}. So pay the whole bill that day, before anything else, and it costs no interest` : lacks ? `The bill of ${rupees(bill.left)} is due by ${by}, and the bank doesn't have it now. Pay at least the minimum${bill.least ? ` of ${rupees(bill.least)}` : ''} by then, and the rest the day the pay comes, so that the interest stays small` : `Pay the whole bill, ${rupees(bill.left)} by ${by}, and never only the minimum. Then a card costs no interest at all` : 'Pay the whole bill every month, and never only the minimum. Then a card costs no interest at all'}.`,
      back ? `2. Use ${back.name} for what they buy online. It gives back about ${rupees(back.keeps)} a month on what they buy now.` : '2. Use it for what they would buy anyway, so that what it gives back is really kept.',
      '3. Treat it like money that is gone already: no EMI on small things, and no cash from it, because that costs interest from the first day.',
      'No other amounts.',
    ]),
    facts: back ? [{ amount: back.keeps, is: 'keeps', of: 'card' }] : [],
  };
}

const WHEN = /\bwhen\b|\bhow (?:long|soon|many months)\b|\bkab\b|\bkitne (?:time|mahin\w*|din)\b|\bkadhi\b|कब|कधी|कितने (?:दिन|महीन)|किती (?:दिवस|महिन)/i;
/** "When can I get it?", after a bike or a car with its price. */
export const whenVehicle = (heard: string) => WHEN.test(heard) && words(heard) <= 8 && !saidPrices(heard).length;
export function vehicleWhenText(price: number, emi: number, ctx: ToolCtx): Told | undefined {
  const [safe, wait] = [safeEmi(ctx), saved(price, ctx)];
  if (!safe || !wait) return undefined;
  const fits = emi <= safe.most;
  const missing = -Math.min(0, freeOf(ctx) ?? 0);
  return {
    text: joined([
      `They ask when they can have it, at ${rupees(price)}. Say this first: ${missing ? `not before what is due is paid, because ${rupees(missing)} is missing for that now. After it, about ${rupees(emi)} a month on a loan ${fits ? 'fits' : 'is above what is safe'}` : fits ? `on a loan, now, because about ${rupees(emi)} a month fits` : 'not on a loan now, because the EMI is above what is safe'}. Without a loan: ${wait.text}.`,
      'Two sentences, and let them choose.',
    ]),
    facts: [...wait.facts, { amount: emi, is: 'monthly', of: 'loan:new' }, { amount: emi, is: 'bill', of: 'loan:new' }],
  };
}

const LARGEST = /\b(?:biggest|largest|highest|most expensive|costliest|top)\b.{0,30}\b(?:expense|spend\w*|payment|purchase|thing|kharch\w*)\b|\bsabse (?:bad\w*|mehnga) (?:kharch\w*|payment)\b|सबसे (?:बड़[ाी]|महंग\S*) (?:ख़?र्च|पेमेंट)|सर्वात (?:मोठ\S*|महाग) (?:खर्च|पेमेंट)/i;
const WORTH = /\bworth (?:it|that|the money)\b|\b(?:good|right|smart) (?:buy|decision|purchase)\b|\bsahi tha\b|सही था|फ़?ायदे का/i;
/** "Was it worth it?", after the largest payment. */
export const asksWorth = (heard: string, last: Last) => !!last && WORTH.test(heard) && words(heard) <= 8 && (LARGEST.test(last.heard) || /\bwas it\b|\bwere they\b/i.test(heard)) && !saidPrices(heard).length;
export const worthItText = (last: Last): Told => ({
  text: joined([
    `They ask whether it was worth it. No payment shows that, so say it kindly in half a sentence: only they can tell. Then one question that settles it: would they pay the same for it again today? If yes, it was. If not, waiting a day before the next one of that size is the lesson, and nothing to feel bad about.`,
    `What was named before: "${(last?.say ?? '').replace(/\*/g, '').split('\n')[0].slice(0, 160)}". Name that thing, and no other.`,
    'Two or three sentences, with no other amounts.',
  ]), facts: [],
});

const REFUSES = /\b(?:say|saying|tell (?:him|her|them)) no\b|\b(?:refuse|decline|turn (?:him|her|them|it) down)\b|\bma?na (?:kaise )?kar\w*|(?:मना|ना) (?:कैसे )?(?:कर|कह|बोल)|नाही (?:कसं|कसे) (?:सांग|म्हण)|नकार/i;
/** "How do I say no nicely?" */
export const asksRefusal = (heard: string, last: Last) => REFUSES.test(heard) && words(heard) <= 14 && (/\b(?:friend|cousin|brother|sister|uncle|colleague|relative|dost|bhai|lend\w*|loan|udha?ar?|borrow\w*|money)\b|दोस्त|भाई|मित्र|उधार|उसन/i.test(`${heard} ${last?.heard ?? ''}`));
export const refusalText = (): Told => ({
  text: joined([
    'They want words to say no to somebody who asked for money. Give them this message to send, in the language they speak, in full and between quotes:',
    '"Thank you for trusting me with this. Lending money is not possible for me right now, so it has to be a no. But I do want to help. Shall we sit together this week and look for another way?"',
    'One short sentence before it, such as that a clear no said early is kinder than a maybe. Nothing after it, no amounts and no names.',
  ]), facts: [],
});

const EASIEST = /\b(?:easiest|simplest|quickest|least effort|most easy|sabse (?:aa?sa+n|simple|easy))\b|\bwhich (?:one )?(?:is|would be) (?:the )?eas(?:y|ier)\b|सबसे आसान|सर्वात सोप/i;
/** "Which one is the easiest?", after tips or a plan. */
export const asksEasiest = (heard: string, last: Last) => !!last && EASIEST.test(heard) && words(heard) <= 10 && !/\binvest\w*|\bfund\b|\bloan\b/i.test(`${heard} ${last.heard}`);
export function easiestText(ctx: ToolCtx, last: Last): Told | undefined {
  const { l, now } = ctx;
  const all = waysOf(l, now);
  const [card, plan] = [all.find((w) => w.kind === 'card'), running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'plan').sort((a, b) => +a.on - +b.on)[0]];
  const [move, pay] = [goalOf(ctx)?.monthly, nextPay(ctx)];
  const said = (last?.say ?? '').replace(/\*/g, '');
  const ways = [
    plan && { at: said.includes(rupees(plan.amount)), text: `stopping ${payee(plan, ctx)}, if they no longer open it. It is done once, in two minutes, and keeps ${rupees(plan.amount)} a month without giving up anything they use. It renews on ${day(plan.on)}`, facts: [{ amount: plan.amount, is: 'keeps', of: 'plan' } as Fact] },
    move && pay && { at: said.includes(rupees(move)), text: `the transfer on payday. It is set up once: ${rupees(move)} to ${l.goal.name} on ${day(pay.on)}, before anything is spent, and it needs no will afterwards`, facts: [{ amount: move, is: 'monthly', of: 'move' } as Fact] },
    card && 'name' in card.facts && { at: said.includes(rupees(card.saves)), text: `paying with ${card.facts.name} online. Nothing changes in what they buy, and it gives back about ${rupees(card.saves)} a month`, facts: [{ amount: card.saves, is: 'keeps', of: 'card' } as Fact] },
  ].filter((x): x is { at: boolean; text: string; facts: Fact[] } => !!x);
  const one = ways.find((x) => x.at) ?? ways[0];
  return one && { text: `They ask which is the easiest. One only, said first: ${one.text}.\nTwo sentences.`, facts: one.facts };
}

const TIP = /\b(?:tips?|advice|suggestions?|things to do|ideas)\b|टिप्स|सुझाव|सल्ल/i;
const SOME = /\b(?:[2-5]|two|three|four|five|some|few|any|do|teen|chaa?r|paanch)\b|दो|तीन|चार|पांच|पाँच|कुछ|दोन|पाच|काही/i;
const OF_ELSE = /\b(?:invest\w*|tax|loan|interview|stock\w*|sip|mutual|business|credit|card|cook\w*|travel|trip|food|shop\w*|groc\w*|negotiat\w*)\b/i;
/** "Give me 3 tips for January", with nothing said of what they are for. */
export const wantsTips = (heard: string) => TIP.test(heard) && SOME.test(heard) && words(heard) <= 9 && !OF_ELSE.test(heard) && !brandIn(heard);

export const AM_I_GOOD = /\bam i (?:(?:any|really|too|very|doing|so) )*(?:good|bad|terrible|smart|careless|responsible|okay|ok|wasteful)\b.{0,14}\b(?:money|finances?|spending|saving|spender)\b|\b(?:kya )?(?:main|mai|mein) .{0,20}\b(?:pais\w*) (?:me|mein|ke saath) (?:accha|achha|bura|kharab|theek)\b|\bhow good am i\b.*\b(?:money|saving)\b/i;

const PAY_WENT = /\bwhere (?:did|does|do|is|has|have)\b.{0,16}\b(?:salary|pay|paycheck|income)\b.{0,12}\b(?:go|gone|goes|went|vanish\w*|disappear\w*)\b|\b(?:salary|pagaa?r|tankhwah)\b.{0,16}\b(?:kaha+n?|kuthe)\b.{0,12}\b(?:gay\w*|jaa?t\w*|chal\w*|gel\w*)\b|(?:सैलरी|तनख़?्वाह|पगार).{0,10}(?:कहाँ|कहां|कुठे).{0,12}(?:गई|गय|जात|चली|गेल)/i;
export const asksPayWent = (heard: string) => PAY_WENT.test(heard) && !saidPrices(heard).length;
export function payWentText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const n = nextMonth(l, now);
  if (!n?.pay || !n.apart) return undefined;
  const parts = l.categories.map((c) => ({ name: partOf(c.id, ctx), spent: Math.round(categoryState(c, l.spends, now).spent) })).filter((x) => x.spent > 0).sort((a, b) => b.spent - a.spent);
  const all = Math.round(sum(monthSoFar(ctx).map((e) => e.s.amount)));
  const rest = n.pay - all - n.apart;
  // With money missing, what isn't in the payments is no money that is still there.
  const there = rest > 0 && (freeOf(ctx) ?? -1) >= 0;
  const IS: Record<string, string> = { invest: 'investing', loan: 'the EMI', plan: 'subscriptions', insurance: 'insurance', home: 'home', rent: 'rent', bill: 'bills' };
  return {
    text: joined([
      `They ask where the pay went. Of ${rupees(n.pay)}, say this first: ${rest > 0 && !there ? `about ${rupees(all + n.apart)} shows in the payments here. The other ${rupees(rest)} is in none of them, so it can be cash or a transfer, and only they know` : rest > 0 ? `about ${rupees(rest)} of it is not spent at all` : `all of it is spent, and ${rupees(-rest)} more`}. The rest, as short rows:`,
      `- Everyday spending: ${rupees(all)} so far this month. ${listed(parts.slice(0, 4).map((x) => `${x.name} ${rupees(x.spent)}`))} are the largest parts.`,
      `- What leaves by itself in a usual month: ${rupees(n.apart)}. ${listed(n.apartOf.map((x) => `${IS[x.is] ?? x.is} ${rupees(x.amount)}`))}.`,
      'Then one sentence: which of these is theirs to change.',
    ]),
    facts: [{ amount: Math.abs(rest), is: rest > 0 ? 'stays' : 'short', of: 'pay' }, { amount: all + n.apart, is: 'spent' }, { amount: all, is: 'spent' }, ...(['bill', 'monthly', 'usual', 'spent'] as const).map((is): Fact => ({ amount: n.apart, is, of: 'regular' })), ...n.apartOf.flatMap((x): Fact[] => [{ amount: x.amount, is: 'bill', of: 'regular' }, { amount: x.amount, is: 'monthly', of: 'regular' }])],
  };
}

const THEN = /\b(?:then|that way|in that case|with that|now|phir|fir|tab|toh?|mag)\b|फिर|तब|तो|मग/i;
/** "When would I reach Goa then?", after a change was worked out. */
export const reachesThen = (heard: string) => WHEN.test(heard) && THEN.test(heard) && words(heard) <= 10 && !saidPrices(heard).length;

const OK_PRICE = /\b(?:ok(?:ay)?|fine|alright|all right|too much|possible|doable|reasonable|theek|thik|chalega|sahi)\b|ठीक|चलेगा|चालेल|ज़्यादा/i;
/** "Is a 2,000 party ok?": one price for one thing, asked for a yes or no. */
export const isPriceOk = (heard: string) => { const all = saidPrices(heard); return all.length === 1 && all[0] >= 100 && /^\s*(?:(?:and|so|ok|then|what about|kya)[\s,]+)*(?:is|are|would|will|what about|kya|₹|\d)|\bchalega\b|ठीक|चलेगा|चालेल/i.test(heard) && OK_PRICE.test(heard) && !/\bemi\b|\brent\b|\bsalary\b|\bpay\b|\bbill\b|\bbudget\b|\blimit\b|\breserve\b|\bfund\b|\ba month\b|\bper month\b|\bevery month\b|\bsav\w*|\bmahin\w*|महीन|महिन|बजट|बजेट/i.test(heard) && !brandIn(heard) && words(heard) <= 10 ? all[0] : undefined; };
export function priceOkText(price: number, ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const free = freeOf(ctx);
  const rooms = Math.round(sum(l.categories.filter((c) => c.limit > 0).map((c) => Math.max(0, categoryState(c, l.spends, now).left))));
  const pay = nextPay(ctx);
  if (free === undefined && !rooms) return undefined;
  const id = guessCategory(ctx.heard, l.categories);
  const own = l.categories.find((c) => c.id === id && c.limit > 0);
  const left = own ? Math.round(categoryState(own, l.spends, now).left) : undefined;
  const lacks = left !== undefined && left < price ? price - Math.max(0, left) : 0;
  const wait = saved(price, ctx);
  // What one budget lacks comes out of one other, or it is better named as over.
  const helps = lacks ? l.categories.filter((c) => c !== own && c.limit > 0).map((c) => ({ c, left: Math.round(categoryState(c, l.spends, now).left) })).filter((x) => x.left >= lacks).sort((a, b) => b.left - a.left)[0] : undefined;
  const missing = free !== undefined && free < 0;
  const fits = !missing && price <= rooms;
  const paid = !missing && free !== undefined && price <= free;
  const facts: Fact[] = [{ amount: price, is: 'suggested', of: 'wish' }, ...(!fits && !paid && wait ? wait.facts : []), ...(lacks ? [{ amount: lacks, is: 'short', of: own!.id } as Fact, { amount: lacks, is: 'over', of: own!.id } as Fact, { amount: own!.limit, is: 'limit', of: own!.id } as Fact, { amount: lacks, is: 'suggested', of: 'move' } as Fact] : []), ...(fits ? [{ amount: rooms - price, is: 'left', of: 'wish' } as Fact, { amount: rooms - price, is: 'stays', of: 'wish' } as Fact] : []), ...(!fits && paid ? [{ amount: free! - price, is: 'stays', of: 'coming' } as Fact] : [])];
  return {
    text: joined([
      `They ask whether ${rupees(price)} for it is fine. Say this first: ${missing ? `not now, because ${rupees(-free!)} is missing for what is due already` : lacks && helps ? `yes, if ${rupees(lacks)} of it comes from ${partOf(helps.c.id, ctx)}, because ${partOf(own!.id, ctx)} has ${rupees(Math.max(0, left!))} left` : lacks && paid ? `the bank has it, and ${partOf(own!.id, ctx)} doesn't. ${rupees(free!)} is free in the bank, and ${partOf(own!.id, ctx)} has ${rupees(Math.max(0, left!))} left, so it would go ${rupees(lacks)} over${pay && price <= own!.limit ? `. If it can wait until ${day(pay.on)}, it fits in the new month's ${rupees(own!.limit)}` : ''}` : fits ? `yes. All the budgets together have ${rupees(rooms)} left, and ${rupees(rooms - price)} of that stays after it` : paid ? `it can be paid, but not from the budgets: they have ${rupees(rooms)} left together. ${rupees(free!)} is free in the bank, and ${rupees(free! - price)} of it stays` : `it is more than what is there: the budgets have ${rupees(rooms)} left together${free !== undefined ? `, and ${rupees(free)} is free in the bank` : ''}`}.`,
      !fits && !paid && !missing && wait && `When it is: ${wait.text}.`,
      pay && fits && !lacks && `That has to last until ${day(pay.on)}, when the pay comes.`,
      'One or two sentences, warm, and no list.',
    ]), facts,
  };
}

const LEAST = /\b(?:more|less|higher|lower|better|worse|zyada|jyada|kam|jast|kami|compared?|versus|vs|than|difference)\b|ज़?्यादा|ज़्यादा|ज्यादा|कम|जास्त|कमी|तुलना/i;
const LAST_WEEK = /\b(?:last|previous|past) week\b|\bthe week before\b|\bpichh?l\w* haf?t\w*|\bmagc?h\w* aathavd\w*|पिछल\S* (?:हफ़?्त\S*|सप्ताह)|(?:मागच|गेल)\S* आठवड/i;
/** "Is that more than last week?" */
export const againstLastWeek = (heard: string) => LEAST.test(heard) && LAST_WEEK.test(heard) && !saidPrices(heard).length && words(heard) <= 14;

const NEEDS_IT = /(?=.*\b(?:need|use|using|want|keep\w*|cancel|stop|worth)\b)(?=.*\b(?:do|does|should|is|still|am)\b)/i;
const STREAMS = /\b(?:netflix|prime(?: video)?|hotstar|jio ?hotstar|sony ?liv|zee ?5|spotify|youtube(?: premium)?|gaana|jio ?cinema)\b/i;
/** "Do I still need Netflix?" */
export const needsPlan = (heard: string) => { const named = STREAMS.exec(heard)?.[0]; return named && NEEDS_IT.test(heard) && words(heard) <= 9 && !/\bboth\b|\bor\b|\bhow\b|\bkaise\b/i.test(heard) ? named : undefined; };
export function needsPlanText(named: string, ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const plans = running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'plan').map((u) => ({ u, name: payee(u, ctx) }));
  const music = /spotify|gaana|music/i.test(named);
  const mine = plans.find((x) => x.name.toLowerCase().includes(named.toLowerCase())) ?? plans.find((x) => (music ? /music/i : /video|stream|ott/i).test(x.name));
  if (!mine) return { text: joined([`They ask whether to keep ${named}. Say first that no payment by that name is here. Then the one test for it: opened in most of the last few weeks, or not.`, repeatsText(ctx), 'Two sentences, and at most one of theirs named.']), facts: [] };
  const same = mine.name.toLowerCase().includes(named.toLowerCase());
  return {
    text: joined([
      `They ask whether they still need ${named}. ${same ? '' : `No payment is called ${named}, but there is "${mine.name}", which may be it, so say that in half a sentence. `}Say this first: keep it only if it was opened in most of the last few weeks, and only they know that.`,
      `It takes ${rupees(mine.u.amount)} a month, which is ${rupees(mine.u.amount * 12)} a year, and renews on ${day(mine.u.on)}. If it wasn't opened, stop it before that day. It can be started again whenever they want.`,
      'Two or three sentences, and no other subscriptions.',
    ]),
    facts: [{ amount: mine.u.amount * 12, is: 'bill', of: 'plan' }, { amount: mine.u.amount * 12, is: 'keeps', of: 'plan' }, { amount: mine.u.amount, is: 'keeps', of: 'plan' }],
  };
}
