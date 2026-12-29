import { minimumAdds } from '../../core/accounts.ts';
import { chosenIn } from '../../brain/habits.ts';
import { repeatIs } from '../../brain/nextMonth.ts';
import { brandIn } from '../../core/where.ts';
import { rupees } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { running } from '../../core/repeats.ts';
import { spelled } from '../../core/when.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import type { Talk, ToolCtx, World } from './context.ts';
import { changesOf, day, joined, listed, payee } from './facts.ts';
import type { Fact } from './meaning.ts';
import { monthKey } from './reader.ts';
import type { WhatIfArgs } from './tools/whatIf.ts';
import { HALF, IF } from './whatIf.ts';
import { plainOf } from './words.ts';

/** Short questions that go on from the last answer, and questions that want a way to do it and no list of payments. */

type Told = { text: string; facts: Fact[] };
const sum = (all: number[]) => Math.round(all.reduce((n, x) => n + x, 0));
const wordsIn = (x: string) => x.trim().split(/\s+/).length;

const PAYS = /\bpay\w*\b|\bbhar\w*\b|\bbill\b|भर|बिल/i;
/** "Aadha kar du toh?" says nothing of what, so it is about what the chat was about last. */
export function halfOfIt(heard: string, talk: Talk | undefined, l: Pick<World, 'categories'>): WhatIfArgs | undefined {
  const t = spelled(heard);
  if (!talk || !HALF.test(t) || !IF.test(t) || PAYS.test(t) || wordsIn(heard) > 7 || saidPrices(heard).length || brandIn(heard) || guessCategory(heard, l.categories)) return undefined;
  for (const turn of talk.turns.slice(-4).reverse()) {
    const of = turn.cards.flatMap((c) => (c.is === 'look' && 'of' in c.look && c.look.of ? [c.look.of] : []))[0];
    if (of?.names?.length) return { names: of.names, keep: 'half' };
    const budget = of?.budget ?? guessCategory(turn.heard, l.categories);
    if (budget) return { budget, keep: 'half' };
  }
  return undefined;
}

const INTEREST = /\binterest\b|\bbyaa?j\b|\bvyaa?j\b|ब्याज|व्याज/i;
const ELSEWHERE = /\b(?:fd|rd|deposits?|savings?|sip|loans?|emis?|ppf|epf)\b|एफडी|लोन|कर्ज|ईएमआई|ठेव|बचत/i;
const ON_CARD = /\bcards?\b|\bminimum\b|कार्ड|मिनिमम|न्यूनतम|किमान/i;
/** "How much interest is that?", right after the card or its minimum was the subject. */
export const asksItsInterest = (heard: string, last?: { heard: string; say: string }) => INTEREST.test(heard) && !ELSEWHERE.test(heard) && !saidPrices(heard).length && wordsIn(heard) <= 9 && !!last && ON_CARD.test(`${last.heard} ${plainOf(last.say)}`);
export function interestText({ l, now }: ToolCtx): Told | undefined {
  const bill = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).accounts.cards.flatMap((k) => (k.bill?.least ? [k.bill] : []))[0];
  const more = bill && minimumAdds(bill);
  if (!bill || !more) return undefined;
  const open = bill.left - bill.least!;
  return {
    text: joined([
      `They ask what that interest comes to. Say this first: about ${rupees(more)} a month, on the ${rupees(open)} that stays open when only the minimum of ${rupees(bill.least!)} is paid, and again every month until it is paid.`,
      `It is worked out at what cards usually take, so call it about. Their own rate is printed on the card's statement.`,
      `Paying all ${rupees(bill.left)} by ${day(new Date(`${bill.due}T00:00:00`))} costs no interest.`,
    ]),
    facts: [{ amount: more, is: 'bill', of: 'interest' }, { amount: open, is: 'owed', of: 'card' }],
  };
}

/** The same for less: a way to buy, and not only an amount to leave out. */
export function smarterText(ctx: ToolCtx, about: string): Told | undefined {
  const { l, now } = ctx;
  const c = l.categories.find((x) => x.id === about);
  const [quick, shops] = (['quick', 'grocery'] as const).map((kind) => chosenIn(l, now, kind));
  if (about === 'groceries' && quick.length > 1) {
    const [q, s] = [quick, shops].map((all) => sum(all.map((e) => e.s.amount)));
    const month = monthKey(now);
    return {
      text: joined([
        'They want to spend smarter on groceries, and not go without. Say one way and why, in two or three sentences:',
        `Quick deliveries took ${rupees(q)} in ${quick.length} orders this month${s ? `, and shop visits ${rupees(s)} in ${shops.length}` : ''}. The way: gather what is needed on a list, and order it in one or two larger ones a week, or fetch it in one shop visit. Every small order carries its own fee, and something extra.`,
        'What that keeps is in no payment, so promise no amount and no "one order less keeps". The groceries are needed anyway.',
      ]),
      facts: [{ amount: q, is: 'spent', of: 'quick', month }, ...(s ? [{ amount: s, is: 'spent', of: 'grocery', month } as Fact] : [])],
    };
  }
  const change = changesOf(ctx).find((x) => x.budget === about && x.keeps);
  return change && c ? { text: joined(['They want to spend smarter on it, and not simply less. Say the one way that keeps the most, with its figure, in two or three sentences and without a lecture:', change.text]), facts: [{ amount: change.amount, is: 'spent', of: change.kind, month: monthKey(now) }] } : undefined;
}

/** "How much do I owe?" is everything of theirs that is still to be paid back, and not only the next bill. */
export const OWES = /\b(?:how much|what|kitn[aei]) (?:do|is|does|all)? ?(?:i|we)? ?(?:owe|(?:my |mera |meri )?(?:total )?(?:debts?|dues|udhaar|karz\w*|karj\w*))\b|\b(?:my|mera|meri|total) (?:total )?(?:debts?|dues|karz\w*|karj\w*)\b|(?:मुझ पर|मुझपर|मेरा|माझ\S*) (?:कुल |एकूण )?(?:कितन\S* |किती )?(?:कर्ज|क़र्ज़|उधार|देणं)/i;
export function owesText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const { accounts: a } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const loans = running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'loan');
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  const under = a.inBank !== undefined && a.inBank < 0 ? -a.inBank : 0;
  if (!a.cards.length && !loans.length && !under) return undefined;
  return {
    text: joined([
      `They ask what they owe in all. Say this first: ${a.onCards > 0 ? `${rupees(a.onCards)} on cards` : 'nothing on cards'}${under ? `, and the bank is overdrawn by ${rupees(under)}` : ''}.`,
      !!bill && a.onCards > 0 && `Of that, ${bill.left < a.onCards ? `${rupees(bill.left)} is the bill due on ${day(new Date(`${bill.due}T00:00:00`))}. The other ${rupees(a.onCards - bill.left)} was bought after that bill and comes in the next one` : `all of it is due on ${day(new Date(`${bill.due}T00:00:00`))}`}.`,
      loans.length > 0 && `Then the loans: ${listed(loans.map((u) => `${payee(u, ctx)}, ${rupees(u.amount)} a month`))}. What is left of a loan is in no payment, so say that you can't see it and that the lender's app has it.`,
      a.inBank !== undefined && a.onCards > 0 && (a.inBank >= a.onCards ? `The bank has ${rupees(a.inBank)}, so the cards are covered.` : `The bank has ${rupees(Math.max(0, a.inBank))}, which doesn't cover the cards yet.`),
    ]),
    facts: [{ amount: Math.round(a.onCards), is: 'owed' }, ...(bill && a.onCards > bill.left ? [{ amount: Math.round(a.onCards - bill.left), is: 'owed', of: 'next bill' } as Fact] : []), ...(under ? [{ amount: under, is: 'short' } as Fact] : []), ...loans.map((u): Fact => ({ amount: Math.round(u.amount), is: 'bill', of: 'loan' }))],
  };
}

/** "Give me a new year resolution for my money" */
export const RESOLVES = /\bresolutions?\b|\bnew year\b.{0,30}\b(?:promise|habit|start|plan|better|save|saving)\b|\b(?:naye|naya|nav\w*) (?:saal|varsh\w*)\b.{0,40}\b(?:kya|sankalp|bach\w*|vacha\w*|paise|money)\b|(?:नए|नये|नया|नवीन|नव्या) (?:साल|वर्ष)\S*.{0,40}(?:संकल्प|बच|वाच|पैस)|संकल्प/i;
export function resolvesText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const move = g && g.checked === 'now' && g.left > 0 && g.monthly > 0 ? g.monthly : undefined;
  if (!top && !move) return undefined;
  return {
    text: joined([
      'They want a resolution for the new year. Give one that can be kept, small and exact, made of their own month, in two or three warm sentences:',
      top ? `The resolution: ${top.text}.` : `The resolution: on every payday, ${rupees(move!)} goes to ${l.goal.name} before anything is spent.`,
      !!top && !!move && `If they want a second one: on every payday, ${rupees(move)} goes to ${l.goal.name} before anything is spent.`,
      !!top && `Over a year the first keeps about ${rupees(top.keeps * 12)}.`,
      'Say why this one: it is the habit that keeps the most, and one slip doesn\'t break it.',
    ]),
    facts: top ? [{ amount: top.keeps * 12, is: 'keeps', of: `habit:${top.kind}`, year: true }] : [],
  };
}
