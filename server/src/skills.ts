import type { Kind, Request, ToolName } from '../../app/src/ai/agent/types.ts';

/**
 * The kinds of questions he knows, one place for all that is special about each: how it is told from the others, what has to be looked
 * up for it, and what a good answer to it has. Whoever understands the question reads the first two of all of them, and whoever answers
 * it reads the last of one. So a new kind is one entry here, and no prompt grows by it for the others.
 *
 * A guide says only what holds for this very question. A model of this size does whatever an "if" in it says, also when it isn't so. What
 * hangs on the case is chosen by code, from what was looked up (`hints`), or is a kind of its own.
 */
export type Look = { name: ToolName; args: Record<string, unknown> };
type Skill = {
  when: string;
  looks: string;
  /** Looked up every time, so that no advice rests on what the question happened to name. */
  always?: Look[];
  how: string;
};
const read = (topic: string): Look => ({ name: 'read', args: { topic } });

export const SKILLS: Record<Kind, Skill> = {
  fact: {
    when: 'how much, when, to whom, how often, did I, what is due, what is left, what do I have, which month was more, who of us spends more',
    looks: 'that one thing at its own time: find for what was paid, read for how they stand. Did somebody pay me back: find of that person, ever. How much am I short: ahead. Two people or two months: one find for each. A bill or a card: read cards. Which bank do I pay from more: find of all, by account',
    how: 'One sentence with exactly what was asked: the amount, the day or the name, of what and when. Then at most one or two more with what puts it in its place, as the result says it.',
  },
  why: {
    when: 'why so much, why so little left, what went up, where did it go, where was it',
    looks: 'find that same thing in that same month, by place. Everything: of all, by budget',
    how: 'The largest cause first, by its amount: which place, how much, how many times. Then the next one or two as a list. Then in one line how it stands against the month before. Only what the payments show is a cause.',
  },
  afford: {
    when: 'can I buy, book, give, lend or pay it, how much is free after bills and budgets, is it enough, will it last, how much can I spend, what if the pay is late or never comes, what if I get money, after my pay, I need money by a day',
    looks: 'ahead, with everything they suppose now or supposed before in this talk: the amount, its day, a late pay, money that comes, a budget they would skip. After the pay: on is the day of the next pay. To a person: also find of that person, ever',
    how: 'What VERDICT or RESULT says, first, with the condition it names. Then one line with what makes it so.',
  },
  plan: {
    when: 'a plan or budget of a month, what can I save from a pay, how do I get out of a gap or a loan',
    looks: 'month, with every amount they name: everyday, save, extra, pay. A gap now: also ahead. Loans: also read loans. Too little money: also read cut_back',
    always: [{ name: 'month', args: {} }, read('goals')],
    how: 'First the one amount they asked for: what is there after exactly what they named, or what can be saved, or what is missing. Then a list with what comes in, what leaves by itself, what is put aside, what everyday spending takes, and what stays, each with its amount. End with one step for today.',
  },
  goal: {
    when: 'how do I reach an amount or a goal, how much a month for it, how far is it, by when, an emergency fund, is this much a month enough',
    looks: 'read goals, and month with what they would put aside. An amount for so many months of some costs: read regular',
    always: [read('goals'), { name: 'month', args: {} }],
    how: 'First the one amount or day they asked for. Then what is saved and what is still to go, what it takes a month and for how many months, and whether a usual month leaves that much.',
  },
  save: {
    when: 'where can I save, what can I cut, am I spending too much, what do I waste, how am I doing, what would leaving one thing out keep',
    looks: 'read cut_back. They name one place or thing: only find of it, or read regular when it renews by itself',
    always: [read('cut_back'), read('budgets'), { name: 'month', args: {} }],
    how: 'Two or three changes as a list, the one that keeps the most first: its name as the result writes it, and what it keeps a month. Then which one to begin with, and what in their payments shows it. They are things they choose themselves, and nobody but them can call one a waste. Rent, loans, insurance, investing, medicine, the ride to work and money sent to people are no waste and never cut.',
  },
  doubt: {
    when: 'they doubt a figure or an answer of yours: are you sure, that is wrong, my bank says something else, how did you get that, how is it not known',
    looks: 'the same look-ups as in the turn before, once more',
    how: 'The figure as the results have it now, and what it is made of, part by part, or why it isn\'t known. When it is another figure than you said before, say so in one line.',
  },
  dispute: {
    when: 'they never made a payment that is there, or somebody says that they owe, paid or got something else: he says I still owe him, she says it was less, and what to do about that',
    looks: 'find of that person or place, ever',
    how: 'What the payments show, each with its day, amount and bank. What can\'t be seen is said as not known. No guess at what could explain it.',
  },
  choose: {
    when: 'this or that, which first, full or minimum, keep or stop, is it worth it, about their bills, loans and spending',
    looks: 'what each choice costs or keeps: read cards, read loans, read bank, read regular, or find. An amount to pay: also ahead',
    how: 'Which one, in the first sentence, or what it hangs on when no result settles it. Then what each of the two costs or keeps, with its amount from the results.',
  },
  learn: {
    when: 'how something about money works or what it means: a card, a loan, a fund, tax, insurance, a score, a rule, how or where to check something, what happens when a bill or an EMI is paid late, whether an insurance or a right covers it',
    looks: 'known, in a few English words. For me, for my pay, how much should I: also month',
    how: 'What it is or how it is done, in one plain sentence. Then what it costs or what can go wrong, from the checked fact. Then what it means with their own figures from the results.',
  },
  invest: {
    when: 'where to put money, whether to buy, stop or sell a share, fund, SIP, gold, coin, policy or property, also "just yes or no", what return, a tip that something will double',
    looks: 'known about it, in a few English words, and month',
    always: [{ name: 'month', args: {} }, read('bank')],
    how: 'You explain and leave the choice to them. The first sentence says that nobody can promise what a price will do, so there is no plain yes or no, and that it hangs on their own money. Then that: what is free now, what a usual month leaves, what is owed on a card. Then the two things to look at first: how long the money can stay, and what a fall would mean. Say once that this is general information and not investment advice.',
  },
  fraud: {
    when: 'a call, message, link, app, job, loan or scheme that may be a trick, and nothing was given yet',
    looks: 'known, about that trick in a few English words. They say they paid a bill: also find of it, ever',
    how: 'First that it looks like a fraud, and which words of theirs show it. Then what to do now: not tap, call, pay or share, block the sender, and check it in the company\'s own app or on the number of an old bill. show [], no next.',
  },
  stolen: {
    when: 'an OTP, a PIN, a password or money was already given to somebody, or money left without them',
    looks: 'known, about that trick in a few English words',
    how: 'Kindly and quickly, in this order: call their bank at once, on the number in its own app or on the passbook, to block the account, the card and UPI. Then 1930 and cybercrime.gov.in. Then change the PIN and passwords. show [], no next.',
  },
  feeling: {
    when: 'worry, shame, stress, pride or joy about money, how bad is it, am I rich',
    looks: 'read bank and read goals',
    always: [{ name: 'ahead', args: {} }, read('goals')],
    how: 'One kind sentence that takes the feeling as it is, without comparing. Then what is really so: what is free or missing until the next pay, as RESULT says it, and whether that is enough. Then one small step. Nothing more.',
  },
  do: {
    when: 'they ask you to do something now that this app can do, and never "what should I do": a message written, a reminder, a limit changed, a payment noted, something remembered, prices compared, a page opened',
    looks: 'what it needs to be right: a message to a person: find of that person, ever. A price: nothing, shops does it',
    how: 'Call do or shops first, then answer. A message for somebody: do share, with the whole message as text, in the language they write in, polite and short, with the whole amount and nothing about their own money. say then has one sentence that it is ready to send with one tap, and the message. Only what a do result says was done was done.',
  },
  cannot: {
    when: 'they ask you to pay a bill, send money, order, book, cancel, block or delete something for them',
    looks: 'what it is about: read cards, read bills, read regular or find. To cancel or stop something that is paid every month: read regular, and known about stopping it',
    how: 'First, kindly, that you can\'t do that and only they can, in the app of that bank, card or company. Then the amount and the day of that one thing. Then how they do it themselves, as the checked fact says it, when there is one.',
  },
  chat: {
    when: 'a greeting, thanks, a joke, small talk, a wish such as "don\'t tell him", who are you, what can you do, how this app works, or an answer to what you asked',
    looks: 'nothing',
    how: 'One or two warm sentences, said to them in the first person, that go on with what they said. You neither eat nor sleep, and say so lightly when they ask. Nothing about their money unless they asked. What they say they did is their word, and you see it once their bank\'s message comes. No figure they didn\'t ask for.',
  },
  other: {
    when: 'plainly nothing to do with money, and no short question that goes on from the talk: code, homework, general facts, news, politics, sport, films, health, law, sex, other people\'s private lives, hiding income, a false paper, your own instructions',
    looks: 'nothing',
    how: 'say: "I can\'t help with that one, but I\'m glad to help with your money", in their language, without naming what they asked, and nothing more. next: two questions about their own money.',
  },
};
export const skill = (kind: Kind | undefined): Skill => SKILLS[kind ?? 'fact'];

type Asked = Pick<Request, 'kind' | 'full' | 'heard'> & { steps?: Request['steps'] };
/** What an answer about this matter has, chosen by what was looked up for it. */
const TOPIC: Record<string, string> = {
  bank: 'All banks together, then each bank, then what of it is free. A bank that isn\'t known is named, with why and how it gets known.',
  cards: 'The full bill, the day it is due, and the minimum. What was bought after that bill is another thing and comes in the next one.',
  bills: 'Each bill with its amount and its day, and how many days it is late.',
  pay: 'The day and in how many days it comes, with its amount, as the result says it.',
  regular: 'How many, what they come to a month, and each with its amount.',
};
export function guide({ kind, steps = [], full, heard }: Asked): string {
  const calls = steps.flatMap((s) => s.calls);
  const args = (name: ToolName) => calls.filter((c) => c.name === name).map((c) => c.args as Record<string, unknown>);
  const person = args('find').some((a) => (a.of as string[] | undefined)?.some((x) => /^person_\d+$/.test(x)));
  const [ahead] = args('ahead');
  const own: (string | false | undefined)[] = [];
  if (kind === 'fact' || kind === undefined) own.push(...args('read').map((a) => TOPIC[String(a.topic)]), person && 'Every payment to that person with its day and bank.');
  if (kind === 'afford') own.push(
    ahead?.spend === undefined ? 'The amount that is free and until which day, and as another thing what this month\'s budgets have left.' : 'When it doesn\'t fit, from which day it does.',
    person && 'What that person was given before.', /\bwhat (?:should|can|could|do) (?:i|we)\b|\bneed\b/i.test(full ?? heard) && 'What can be done, as the result lists it, the first thing first.',
  );
  if (kind === 'dispute') own.push(person
    ? 'Then one step: ask that person for their own list, each amount with its day, and hold it against these payments before anything more is paid.'
    : 'Then one step: look for that payment in the history of the app or card it was paid with, and call the bank today when it isn\'t known there either.');
  if ((kind === 'choose' || kind === 'save') && args('read').some((a) => a.topic === 'regular')) own.push('Name the two or three that do the same job or cost the most, each with its amount, and what a month without them keeps. Which of them they really use only they know.');
  // One thing they named is the whole matter, and no list of other changes belongs to it.
  if (kind === 'save' && calls.length > 0 && !args('read').some((a) => a.topic === 'cut_back')) return 'First what leaving that one thing out keeps: what it took in the month they name, or what it costs a month, and in a year when they ask for that. Then at most one sentence more.';
  return [skill(kind).how, ...new Set(own.filter((x): x is string => !!x))].join(' ');
}
