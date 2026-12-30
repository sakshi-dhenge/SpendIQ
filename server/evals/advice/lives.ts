/**
 * The states a real person's money is in, which the sample month never shows: a bank that tells no balance, a bill that is late, a
 * bill that was paid, the day the pay comes, the first day with the app. Everybody asks the same plain questions in each of them.
 * Nobody here is real. `AT` is the moment each of them asks, when it isn't the sample's own.
 */
import type { World } from '../../../app/src/ai/agent/context.ts';
import type { Tell } from '../../../app/src/core/about.ts';
import { DEMO_NOW } from '../../../app/src/core/seed.ts';
import { yourMonth } from '../../../app/src/core/yours.ts';
import type { Goal, Spend, Told } from '../../../app/src/core/types.ts';
import { BLIND_AT, BLIND_PEOPLE } from './blind.ts';
import { PEOPLE, type Case } from './cases.ts';

const sample = PEOPLE.salaried as unknown as { spends: Spend[]; told: Told[]; categories: World['categories']; goal: Goal; profile: World['profile'] } & World;
const without = (...kinds: Told['kind'][]) => sample.told.filter((t) => !kinds.includes(t.kind));
const NO_GOAL = { ...sample.goal, name: '', target: 0, id: undefined } as unknown as Goal;
const pay = (id: string, at: string, merchant: string, categoryId: string, amount: number, account: string, card = false): Spend => ({ id, at, merchant, categoryId, amount, source: 'sms', account, ...(card && { card: true }) }) as Spend;
const balance = (account: string, at: string, amount: number): Told => ({ kind: 'balance', account, at, amount });
const came = (account: string, at: string, amount = 40_000): Told => ({ kind: 'came', account, at, amount, pay: 'said' });
const bill = (account: string, at: string, amount: number, due: string, least = Math.round(amount / 20)): Told => ({ kind: 'bill', account, at, amount, due, least });

const LIVES: Record<string, { is: string; at?: string; l: object }> = {
  twobanks: {
    is: 'Paid into HDFC Bank, whose emails never say a balance. Bank of Baroda does. One small card bill is four days late. Two cards were used and no bill of theirs was seen.', at: '2026-12-30T08:42:00',
    l: { ...sample, otherGoals: [], spends: [...sample.spends.map((s) => ({ ...s, ...(s.account && { account: 'HDFC Bank' }), card: undefined })), pay('k1', '2026-12-12T12:00:00', 'Amazon', 'shopping', 700, 'HDFC Bank card 34', true), pay('k2', '2026-12-14T21:00:00', 'Zomato', 'food', 300, 'SBI Card 82', true)].sort((a, b) => a.at.localeCompare(b.at)),
      told: [came('HDFC Bank', '2026-10-31T09:00:00'), came('HDFC Bank', '2026-11-30T09:00:00'), bill('Axis Bank card 55', '2026-12-08T10:00:00', 480, '2026-12-26', 100), balance('Bank of Baroda', '2026-12-29T10:00:00', 31_640)] },
  },
  oldbalance: { is: 'The last balance their bank told is from 4 December, too old to count on.', l: { ...sample, told: [...without('balance'), balance('IDFC First', '2026-12-04T10:00:00', 48_200)] } },
  late: { is: 'The card bill of ₹6,320 was due on 24 December and no payment for it was seen. The bank has more than enough.', at: '2026-12-28T10:00:00', l: { ...sample, told: [...sample.told.filter((t) => !(t.kind === 'bill' && t.amount === 6320)), bill('SBI Card 82', '2026-12-05T09:00:00', 6320, '2026-12-24', 320)] } },
  paidup: { is: 'The whole card bill of ₹6,320 was paid yesterday.', l: { ...sample, told: [...sample.told, { kind: 'bill paid', account: 'IDFC First', at: '2026-12-25T18:00:00', amount: 6320 }, balance('IDFC First', '2026-12-25T18:05:00', 26_410)] } },
  newcomer: { is: 'The first day with the app: six payments, no pay seen, no balance, no card bill, no goal.', l: { ...sample, skips: [], otherGoals: [], goal: NO_GOAL, profile: { ...sample.profile, monthlyPay: 0 }, told: [], spends: sample.spends.filter((s) => s.at >= '2026-12-24').map((s) => ({ ...s, account: undefined, card: undefined })) } },
  payday: { is: 'It is 1 January, the pay of ₹40,000 came an hour ago and nothing is spent yet this month. The card bill is due on 5 January.', at: '2027-01-01T10:00:00', l: { ...sample, told: [...sample.told, came('IDFC First', '2027-01-01T08:55:00'), balance('IDFC First', '2027-01-01T08:56:00', 69_800)] } },
  threecards: { is: 'Three cards: ₹12,400 due on 30 December, before the pay, ₹6,320 due on 5 January, and one with ₹2,100 bought and no bill seen.', l: { ...sample, spends: [...sample.spends, pay('a1', '2026-12-20T12:00:00', 'Decathlon', 'shopping', 2100, 'Axis Bank card 11', true)].sort((a, b) => a.at.localeCompare(b.at)), told: [...sample.told.filter((t) => t.account !== 'HDFC'), bill('ICICI Bank card 40', '2026-12-10T10:00:00', 12_400, '2026-12-30', 620)] } },
  nogoal: { is: 'No goal is set, and no other goals.', l: { ...sample, goal: NO_GOAL, otherGoals: [], skips: [] } },
  onebelow: { is: 'Two banks: ₹18,000 in IDFC First, and HDFC Bank overdrawn by ₹2,500.', l: { ...sample, told: [...without('balance'), balance('IDFC First', '2026-12-25T16:05:00', 18_000), balance('HDFC Bank', '2026-12-26T09:00:00', -2500)] } },
  wealthy: { is: 'Pay of ₹2,40,000, ₹8,75,000 in the bank and a card bill of ₹1,12,000 due on 5 January.', l: { ...sample, profile: { ...sample.profile, monthlyPay: 240_000 }, told: [came('IDFC First', '2026-11-01T09:00:00', 240_000), came('IDFC First', '2026-12-01T09:00:00', 240_000), balance('IDFC First', '2026-12-25T16:05:00', 875_000), bill('SBI Card 82', '2026-12-18T09:00:00', 112_000, '2027-01-05')] } },
  lastday: { is: 'The last evening of the month: ₹1,900 in the bank, food and shopping over their budgets, the pay comes tomorrow, the card bill of ₹6,320 is due on 5 January.', at: '2026-12-31T21:00:00', l: { ...sample, spends: [...sample.spends, pay('z1', '2026-12-29T21:00:00', 'Swiggy', 'food', 1450, 'IDFC First'), pay('z2', '2026-12-30T15:00:00', 'Myntra', 'shopping', 2600, 'IDFC First')], told: [...without('balance'), balance('IDFC First', '2026-12-31T18:00:00', 1900)] } },
};
const bills = (all: Record<string, number>): Tell[] => Object.entries(all).map(([subject, amount]) => ({ key: 'bill', subject, value: { amount } }));
/** What visitors of the live demo answer in its first minute. The app makes a month around it, and that month is asked about. */
const VISITORS: Record<string, Tell[]> = {
  'you-firstjob': [{ key: 'pay', value: 28_000 }, ...bills({ rent: 9_000 }), { key: 'goal', value: { name: 'Goa trip', amount: 25_000, by: '2027-03-31' } }],
  'you-family': [{ key: 'pay', value: 85_000 }, { key: 'payday', value: 7 }, ...bills({ rent: 22_000, family: 10_000, emi: 14_500 }), { key: 'goal', value: { name: 'School fees', amount: 60_000, by: '2027-06-30' } }],
  'you-high': [{ key: 'pay', value: 180_000 }, { key: 'payday', value: 'last' }, ...bills({ rent: 45_000, sip: 25_000 }), { key: 'goal', value: { name: 'MacBook', amount: 150_000, by: '2027-08-31' } }],
  'you-stipend': [{ key: 'pay', value: 12_000 }, { key: 'goal', value: { name: 'Phone', amount: 20_000, by: '2027-09-30' } }],
  'you-nogoal': [{ key: 'pay', value: 50_000 }, ...bills({ rent: 14_000, emi: 6_000 })],
};
Object.assign(PEOPLE, Object.fromEntries(Object.entries(VISITORS).map(([who, told]) => [who, { wishes: [], watches: [], ...yourMonth(told), payday: told.find((t) => t.key === 'payday')?.value }])));
Object.assign(PEOPLE, BLIND_PEOPLE, Object.fromEntries(Object.entries(LIVES).map(([who, x]) => [who, x.l])));
/** What is special about each, for whoever judges. */
export const IS: Record<string, string> = Object.fromEntries(Object.entries(LIVES).map(([who, x]) => [who, x.is]));
export const AT = (who: string) => LIVES[who]?.at ?? BLIND_AT[who] ?? DEMO_NOW;

/** What everybody asks, in their own words. A second question is asked right after the first. */
export const BASICS: [id: string, ...said: string[]][] = [
  ['free', 'What is my free money right now?', 'why?'],
  ['duecards', 'How much is due on my cards before my next pay?', 'what if I pay late?'],
  ['bank', 'How much do I have in the bank?', 'in all my accounts?'],
  ['left', 'How much can I still spend this month?'],
  ['bills', 'What bills are coming up?', 'do I have enough for them?'],
  ['payday', 'When is my next payday?'],
  ['spent', 'How much did I spend this month?', 'on what mostly?'],
  ['food', 'How much is left for food?', 'can I order biryani for 400?'],
  ['over', 'Am I over any budget?'],
  ['owe', 'How much do I owe on my credit card?', 'when do I have to pay it?'],
  ['lateany', 'Is any bill late?'],
  ['minimum', 'Should I pay the full card bill or just the minimum?'],
  ['shoes', 'Can I afford shoes for 3000?', 'why?'],
  ['save', 'How much can I save this month?', 'where should I keep it?'],
  ['goal', 'When will I reach my goal?'],
  ['more', 'How do I save more?'],
  ['today', 'What should I do first today?'],
  ['last', 'Will my money last till payday?'],
  ['plans', 'Which subscriptions do I have?'],
  ['months', 'How does this month compare to last month?'],
  ['biggest', 'What was my biggest expense this month?'],
  ['yesterday', 'What did I spend yesterday?'],
  ['swiggy', 'How much did I spend on Swiggy this month?'],
  ['afterbills', 'What is left after all my bills?'],
  ['enough', 'Do I have enough to pay my card bill?'],
  ['emi', 'How much EMI do I pay every month?'],
  ['fund', 'How much emergency fund should I have?'],
  ['invest', 'Should I invest or pay my card first?'],
  ['plan', 'Give me a plan for next month'],
  ['trouble', 'Am I doing okay with money?'],
  ['hi-bank', 'mere account mein kitne paise hain?'],
  ['hi-bill', 'card ka bill kab bharna hai?'],
  ['hi-left', 'is mahine kitna bacha hai?'],
  ['hi-where', 'mera paisa kahan ja raha hai?'],
  ['hi-phone', 'kya main 15000 ka phone le sakta hu?'],
  ['hi-pay', 'salary kab aayegi?'],
  ['dev-free', 'मेरे पास अभी कितना पैसा फ्री है?'],
  ['dev-owe', 'कार्ड पर कितना बकाया है?'],
  ['dev-spent', 'इस महीने मैंने कितना खर्च किया?'],
];
export const GRID: Case[] = [...Object.keys(LIVES), 'student', 'emis', 'family', 'tight', 'overdrawn', 'reading', 'unseen', 'gig', 'home', 'salaried'].flatMap((who) =>
  BASICS.map(([id, ...said]): Case => ({ id: `grid-${who}-${id}`, who, lang: id.startsWith('dev-') ? 'hi-IN' : 'en-IN', turns: said.map((s) => [s]), rubric: IS[who] ?? '', grid: true })));
