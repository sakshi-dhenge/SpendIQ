import { z } from 'zod';
import { argsProblem, GROUPED, SORTS, TOPICS, WHEN } from '../../app/src/ai/agent/tools.ts';
import { madeFrom, saidIn } from '../../app/src/ai/agent/numbers.ts';
import { KINDS, type Kind, type Prepared } from '../../app/src/ai/agent/types.ts';
import type { Lang } from '../../app/src/core/types.ts';
import { ApiError } from './errors.ts';
import { lang as langs } from './languages.ts';
import type { Message, Sarvam } from './sarvam.ts';
import type { Settings } from './settings.ts';
import { SKILLS, skill, type Look } from './skills.ts';

const words = (most: number) => z.string().trim().max(most).refine((s) => !/@|\p{Nd}{6}/u.test(s));
/** What they asked, the talk just before it with what was looked up for it, and the names of what there is to look up. */
const request = z.strictObject({
  heard: words(500).min(1), today: z.iso.date(), map: z.array(words(900)).max(20),
  before: z.array(z.strictObject({ heard: words(500), means: words(500).optional(), looked: words(700).optional(), say: words(600) })).max(3).optional(),
});
export type PrepareRequest = z.infer<typeof request>;

declare module './provider.ts' {
  interface Provider { prepare?(request: PrepareRequest): Promise<Prepared> }
}

export function readPrepare(value: unknown): PrepareRequest {
  const checked = request.safeParse(value);
  if (!checked.success) throw new ApiError(422, 'Send one question without private details.', { retryable: false });
  return checked.data;
}

const day = (d: Date) => d.toISOString().slice(0, 10);
const monthOf = (d: Date) => `${d.toLocaleDateString('en-IN', { month: 'long', timeZone: 'UTC' })} ${day(d).slice(0, 7)}`;
/** The days people name, worked out here, because a model that counts days gets them wrong. */
function calendar(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  const at = (mm: number, dd: number) => new Date(Date.UTC(y, mm, dd));
  const on = (n: number) => at(m - 1, d + n);
  const name = (x: Date) => x.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' });
  return [`today ${name(on(0))} ${today}`, `coming days: ${[1, 2, 3, 4, 5, 6, 7].map((n) => `${name(on(n)).slice(0, 3)} ${day(on(n))}`).join(', ')}`,
    `this month ${monthOf(at(m - 1, 1))}, last month ${monthOf(at(m - 2, 1))}, before it ${monthOf(at(m - 3, 1))} and ${monthOf(at(m - 4, 1))}, next month ${monthOf(at(m, 1))}`].join('\n');
}

const PROMPT = `You get questions ready for the adviser in a money app in India. People write in any Indian language, in its own letters or in English ones, short and with mistakes. You never answer. Call ready with these, in this order:

meant: their words now in plain English, word by word, nothing left out and nothing added. "khabar", "oota", "saapadu", "jevan", "tindi" are food, "uda" is spend, "udhaar" is lent money, "pagaar" is pay, "wapas", "thirumba", "parat", "ferot" are back, as in giving money back.
question: what they mean, as one complete English sentence that is understood without the talk before it.
- When now goes on from before ("and last month?", "why?", "no, in December", "5000?", "till then?", a name alone), take what is missing from the turn before: the same thing, person, budget, time, and what they suppose. "no, in December" changes only the month, and the month of the turn before stays until they name another. What now says itself always wins. A short question right after an answer nearly always goes on from it: "can I ask for it back?", "how much more?". When now begins something new, take nothing from before.
- Add no bank, place, person or month that nobody named. "How much do I have" is about all of their banks.
- Keep every amount in digits, every shop, every tag like person_1, and the time they mean. A question stays a question, "I" stays "I".
kind: one of these.
${KINDS.map((k) => `- ${k}: ${SKILLS[k].when}. Look up: ${SKILLS[k].looks}.`).join('\n')}
looks: what has to be looked up, one to three, the most important first. The adviser sees only this, so leave out nothing the question needs.
- find: payments that were made, never what is still to come. of: what question names, and nothing wider: a budget id from the map, a name from "paid to" as it stands there, also when misheard or in another script, a thing (petrol, rent, coffee, gym), or one of ${SORTS.join(', ')}. all only when question names nothing. money_in with a name: did somebody pay back. when: ${WHEN.join(', ')}, a month as 2026-11, or two days as 2026-11-03 to 2026-11-09. Did I pay, how much so far, when did I last: ever. without: only what they say to leave out. account: a bank or card from the map. by: ${GROUPED.join(', ')}. above, below, days, time. each: yes, when they want to see the payments.
- read: how they stand now, and what comes. topic: bank, cards (the bill, minimum and day of a card, its older bills and when they were paid, its fees and interest; Regalia, Millennia, Ace, Coral, Cashback and the like are kinds of cards and no shops), bills (what is due and when), pay (when the salary comes, and the last one), regular (subscriptions, rent, EMIs), budgets, goals (what they save for, how much is there and how it came), cut_back, loans, small_payments, best_card.
- ahead: the days ahead with what they suppose. spend, what, on, budget, get and get_on (other money they may get once, such as a bonus, never a pay), pay_on (the day the pay comes instead, or never, also when a job ends or there is a gap between two), skip (only when they say so: a budget they would spend nothing on, or something they would stop paying, such as a SIP or a subscription, by its name). on alone: until a day they name, such as "by the 3rd". It knows their bank, bills and pay already: give only what they said themselves.
- month: one month added up with what they suppose. pay (another pay each month, as with a new job, a raise or a cut, never a bonus), everyday (all of it), budget with limit (one budget at another amount), save (put aside every month), extra (one cost, such as a repair or a trip), what, months. Give only what they said themselves.
- known: how money works, in a few English words in about.
sum: whenever the answer is a number that no look-up gives by itself: amounts they name added up or taken off each other, an amount times days or months, what it comes to in a year, how many percent or which part one is of another, a bill split between people, how many times something still fits, how many months until an amount. The sum in plain words with the names of what goes into it and their own numbers: "(rent + scooter EMI) x 3 months", "pay - rent - all EMIs", "rent / pay, in percent", "what the travel budget has left / 80". Each name in it is looked up too, and numbers they said themselves need no look-up. Nothing is worked out here. Else leave it out.
typed: the language now is written in.`;

type Shown = { map?: string; before?: PrepareRequest['before']; now: string; out: { meant: string; question: string; kind: Kind; looks: Look[]; sum?: string; typed: Lang } };
const find = (args: object): Look => ({ name: 'find', args: args as Look['args'] });
const SHOWN: Shown[] = [
  { now: 'nanna dudda elli hogtide?', out: { meant: 'my money where is it going', question: 'Where is my money going this month?', kind: 'why', looks: [find({ of: ['all'], when: 'this_month', by: 'budget' })], typed: 'kn-IN' } },
  { before: [{ heard: 'petrol pe kitna gaya?', means: 'How much did I spend on petrol this month?', looked: '[{"look":"find","of":["petrol"],"when":"this_month"}]', say: 'Petrol par is mahine ₹2,100 gaye.' }], now: 'nahi, jan mein', out: { meant: 'no, in January', question: 'How much did I spend on petrol in January?', kind: 'fact', looks: [find({ of: ['petrol'], when: '2026-01' })], typed: 'hi-IN' } },
  { before: [{ heard: 'oota ku evlo pochu', means: 'How much did I spend on food in February?', looked: '[{"look":"find","of":["food"],"when":"last_month"}]', say: 'Food took ₹4,300 in February.' }], now: 'yen ivlo', out: { meant: 'why this much', question: 'Why did I spend so much on food in February?', kind: 'why', looks: [find({ of: ['food'], when: 'last_month', by: 'place' })], typed: 'ta-IN' } },
  { before: [{ heard: 'can i go to coorg for 14000', means: 'Can I afford a trip to Coorg for ₹14,000 now?', looked: '[{"look":"ahead","spend":14000,"what":"trip to Coorg"}]', say: 'Not yet. ₹3,000 is missing before your pay.' }], now: 'and after salary? if i dont order food at all', out: { meant: 'and after salary, if I do not order food at all', question: 'Can I afford the ₹14,000 trip to Coorg after my pay on 1 April, if I spend nothing on food?', kind: 'afford', looks: [{ name: 'ahead', args: { spend: 14000, what: 'trip to Coorg', on: '2026-04-01', skip: ['food'] } }], typed: 'en-IN' } },
  { before: [{ heard: 'person_1 wants 15000, should i give', means: 'Can I lend person_1 ₹15,000?', looked: '[{"look":"ahead","spend":15000,"what":"lend to person_1"}]', say: 'No. Only ₹8,000 is free.' }], now: '6000?', out: { meant: '6000?', question: 'Can I lend person_1 ₹6,000?', kind: 'afford', looks: [{ name: 'ahead', args: { spend: 6000, what: 'lend to person_1' } }, find({ of: ['person_1'], when: 'ever' })], typed: 'en-IN' } },
  { before: [{ heard: 'did i pay person_2 back the 12k', means: 'Did I pay person_2 back ₹12,000?', looked: '[{"look":"find","of":["person_2"],"when":"ever"}]', say: 'Yes, ₹12,000 on 4 February.' }], now: 'ti mhante 10 ch dile', out: { meant: 'she says only 10 were given', question: 'person_2 says I gave only ₹10,000. Which is right?', kind: 'doubt', looks: [find({ of: ['person_2'], when: 'ever' })], typed: 'mr-IN' } },
  { before: [{ heard: 'mahina akher paryant kiti kharch karu shakto', means: 'How much can I spend until my pay on 1 April?', looked: '[{"look":"ahead"}]', say: '₹6,200 kharch karta yeil.' }], now: 'pagaar 6 tarkhela aala tar?', out: { meant: 'if the pay came on the 6th?', question: 'How much can I spend until then if my pay comes on 6 April instead of 1 April?', kind: 'afford', looks: [{ name: 'ahead', args: { pay_on: '2026-04-06' } }], typed: 'mr-IN' } },
  { now: 'april budget banao, 18000 mein ghar chalana hai aur 5000 bachana', out: { meant: 'make an April budget, have to run the house in 18000 and save 5000', question: 'Make a budget for April with ₹18,000 for everyday spending and ₹5,000 saved.', kind: 'plan', looks: [{ name: 'month', args: { everyday: 18000, save: 5000 } }], typed: 'hi-IN' } },
  { before: [{ heard: 'card ka bill kitna hai', means: 'How much is my HDFC card bill?', looked: '[{"look":"read","topic":"cards"}]', say: 'HDFC card ka bill ₹4,200 hai, 25 March tak.' }], now: 'pura bharu ya minimum', out: { meant: 'should I pay full or minimum', question: 'Should I pay the full HDFC card bill or only the minimum?', kind: 'choose', looks: [{ name: 'read', args: { topic: 'cards' } }, { name: 'ahead', args: {} }], typed: 'hi-IN' } },
  { now: 'millennia card bill when n how much', out: { meant: 'Millennia card bill, when and how much', question: 'When is my HDFC Millennia card bill due and how much is it?', kind: 'fact', looks: [{ name: 'read', args: { topic: 'cards' } }], typed: 'en-IN' } },
  { before: [{ heard: 'last week kitna gaya', means: 'How much did I spend last week?', looked: '[{"look":"find","of":["all"],"when":"last_week"}]', say: '₹9,400 gaye.' }], now: 'rent wala hata ke', out: { meant: 'leaving out the rent one', question: 'How much did I spend last week, leaving out the rent?', kind: 'fact', looks: [find({ of: ['all'], when: 'last_week', without: ['rent'] })], typed: 'hi-IN' } },
  { now: 'emergency ke liye 4 mahine ka rent aur scooter emi kitna hoga', out: { meant: 'for emergency how much will 4 months of rent and scooter EMI be', question: 'How much are 4 months of my rent and scooter EMI, for an emergency fund?', kind: 'goal', looks: [{ name: 'read', args: { topic: 'regular' } }], sum: '(rent + scooter EMI) x 4 months', typed: 'hi-IN' } },
  { before: [{ heard: 'how much was it last month', means: 'How much did I spend in February?', looked: '[{"look":"find","of":["all"],"when":"last_month"}]', say: '₹31,000 in February.' }], now: 'on what', out: { meant: 'on what', question: 'What did I spend it on in February?', kind: 'why', looks: [find({ of: ['all'], when: 'last_month', by: 'budget' })], typed: 'en-IN' } },
  { now: 'if i stop spotify and youtube what do i get in a year', out: { meant: 'if I stop Spotify and YouTube, what do I get in a year', question: 'If I cancel Spotify and YouTube, how much do I keep in a year?', kind: 'save', looks: [{ name: 'read', args: { topic: 'regular' } }], sum: '(Spotify + YouTube a month) x 12', typed: 'en-IN' } },
  { now: '5 lakh kab tak ho jayenge mere paas', out: { meant: 'by when will I have 5 lakh', question: 'By when will I have ₹5,00,000 saved?', kind: 'goal', looks: [{ name: 'read', args: { topic: 'bank' } }, { name: 'month', args: {} }], sum: 'months until 5,00,000: (5,00,000 - what the bank has) / what a usual month leaves', typed: 'hi-IN' } },
  { now: 'other company is offering 60k should i take it', out: { meant: 'other company is offering 60k, should I take it', question: 'Should I take a job at another company that pays ₹60,000?', kind: 'choose', looks: [{ name: 'month', args: { pay: 60000 } }, { name: 'read', args: { topic: 'pay' } }], typed: 'en-IN' } },
  { now: 'khane ka limit 3000 kar do', out: { meant: 'make the food limit 3000', question: 'Set my food budget limit to ₹3,000.', kind: 'do', looks: [{ name: 'read', args: { topic: 'budgets' } }], typed: 'hi-IN' } },
  { before: [{ heard: 'card bill kab hai', means: 'When is my HDFC card bill due?', looked: '[{"look":"read","topic":"cards"}]', say: '₹4,200 on 25 March.' }], now: 'if i pay only 1500', out: { meant: 'if I pay only 1500', question: 'What happens if I pay only ₹1,500 of my HDFC card bill?', kind: 'learn', looks: [{ name: 'read', args: { topic: 'cards' } }], sum: 'card bill - 1,500', typed: 'en-IN' } },
  { now: 'pagaar me se rent aur dono emi nikal ke kya bachega', out: { meant: 'from the pay, rent and both EMIs taken out, what will be left', question: 'How much is left of my pay after the rent and both EMIs?', kind: 'fact', looks: [{ name: 'read', args: { topic: 'pay' } }, { name: 'read', args: { topic: 'regular' } }], sum: 'pay - rent - both EMIs', typed: 'hi-IN' } },
  { before: [{ heard: 'pagaar me se rent aur dono emi nikal ke kya bachega', means: 'How much is left of my pay after the rent and both EMIs?', looked: '[{"look":"read","topic":"pay"},{"look":"read","topic":"regular"}]', say: '₹19,400 bachenge.' }], now: 'emi pagaar ka kitna hissa hai', out: { meant: 'what part of the pay is the EMI', question: 'What percent of my pay goes to both EMIs?', kind: 'fact', looks: [{ name: 'read', args: { topic: 'pay' } }, { name: 'read', args: { topic: 'regular' } }], sum: 'both EMIs / pay, in percent', typed: 'hi-IN' } },
  { now: 'bill came 2430 we are 6, 10% tip also. each pays?', out: { meant: 'bill came 2430, we are 6, 10% tip also, how much does each pay', question: 'The bill is ₹2,430 for 6 people with a 10% tip. How much does each pay?', kind: 'fact', looks: [], sum: '(2,430 + 10%) / 6 people', typed: 'en-IN' } },
  { before: [{ heard: 'laptop goal kab tak hoga', means: 'By when will I reach my laptop goal?', looked: '[{"look":"read","topic":"goals"}]', say: '₹18,000 baaki hai, 30 June tak, mahine ke ₹6,000.' }], now: '3000 abhi daal du to', out: { meant: 'if I put 3000 now', question: 'If I put ₹3,000 more into my laptop goal now, how much a month is still needed by 30 June?', kind: 'goal', looks: [{ name: 'read', args: { topic: 'goals' } }], sum: '(what the laptop goal still needs - 3,000) / months left', typed: 'hi-IN' } },
  { before: [{ heard: 'petrol pe kitna gaya?', means: 'How much did I spend on petrol this month?', looked: '[{"look":"find","of":["petrol"],"when":"this_month"}]', say: 'Petrol par is mahine ₹2,100 gaye.' }], now: 'mahine ka usually kitna lagta hai', out: { meant: 'usually how much does it take a month', question: 'How much does petrol usually take a month?', kind: 'fact', looks: [find({ of: ['petrol'], when: 'ever', by: 'month' })], typed: 'hi-IN' } },
  { before: [{ heard: 'next subscription kaunsa hai', means: 'Which subscription is due next?', looked: '[{"look":"read","topic":"regular"}]', say: 'Spotify, ₹119 on 24 March. After it come YouTube on 2 April and iCloud on 9 April.' }], now: 'band kar do', out: { meant: 'stop it', question: 'Cancel my Spotify subscription for me.', kind: 'cannot', looks: [{ name: 'read', args: { topic: 'regular' } }, { name: 'known', args: { about: 'stop UPI autopay or cancel a subscription' } }], typed: 'hi-IN' } },
  { now: 'agar card ka bill pay aane ke baad bharu to', out: { meant: 'if I pay the card bill after the pay comes', question: 'What happens if I pay my HDFC card bill only after my pay on 1 April?', kind: 'learn', looks: [{ name: 'read', args: { topic: 'cards' } }, { name: 'known', args: { about: 'credit card bill paid late' } }], typed: 'hi-IN' } },
  { now: 'what is a balance transfer, does it help me', out: { meant: 'what is a balance transfer, does it help me', question: 'What is a balance transfer, and would it help with my credit card?', kind: 'learn', looks: [{ name: 'known', args: { about: 'credit card balance transfer' } }, { name: 'read', args: { topic: 'cards' } }], typed: 'en-IN' } },
];
const text = { type: 'string' }, list = { type: 'array', items: text }, whole = { type: 'integer' };
const FIELDS = {
  of: list, when: text, without: list, account: text, by: { type: 'string', enum: [...GROUPED] }, above: whole, below: whole, days: { type: 'string', enum: ['weekdays', 'weekends'] }, time: { type: 'string', enum: ['morning', 'afternoon', 'evening', 'night'] }, each: { type: 'string', enum: ['yes'] },
  topic: { type: 'string', enum: [...TOPICS] }, place: text, spend: whole, what: text, on: text, budget: text, get: whole, get_on: text, pay_on: text, skip: list, limit: whole, pay: whole, everyday: whole, save: whole, extra: whole, months: whole, about: text,
};
const USES: Partial<Record<Look['name'], (keyof typeof FIELDS)[]>> = {
  find: ['of', 'when', 'without', 'account', 'by', 'above', 'below', 'days', 'time', 'each'], read: ['topic', 'place'], ahead: ['spend', 'what', 'on', 'budget', 'get', 'get_on', 'pay_on', 'skip'], month: ['pay', 'everyday', 'budget', 'limit', 'save', 'extra', 'what', 'months'], known: ['about'],
};
const TOOL = { type: 'function', function: { name: 'ready', description: 'The question in full, its kind, and what to look up for it', parameters: { type: 'object', additionalProperties: false, required: ['meant', 'question', 'kind', 'looks', 'typed'], properties: {
  meant: text, question: text, kind: { type: 'string', enum: [...KINDS] }, looks: { type: 'array', maxItems: 3, items: { type: 'object', additionalProperties: false, required: ['look'], properties: { look: { type: 'string', enum: Object.keys(USES) }, ...FIELDS } } }, sum: text, typed: { type: 'string', enum: [...langs.options] } } } } };

const asked = ({ heard, before, today, map }: PrepareRequest) => [calendar(today), ...map, ...(before ?? []).map((t) => `before: ${JSON.stringify(t)}`), `now: ${JSON.stringify(heard)}`].join('\n');
const flat = ({ looks, sum, typed, ...out }: Shown['out']) => JSON.stringify({ ...out, looks: looks.map(({ name, args }) => ({ look: name, ...args })), ...(sum && { sum }), typed });
const EXAMPLES: Message[] = SHOWN.flatMap(({ before, now, out }, i): Message[] => [
  { role: 'user', content: asked({ heard: now, today: '2026-03-18', map: ['next pay expected 2026-04-01', 'budgets: food (Food), groceries (Groceries), travel (Travel)', 'banks and cards: SBI bank account, HDFC card (Millennia)', 'paid to: Swiggy, BigBasket, person_1, person_2'], ...(before && { before }) }) },
  { role: 'assistant', content: null, tool_calls: [{ id: `r${i}`, type: 'function', function: { name: 'ready', arguments: flat(out) } }] },
  { role: 'tool', tool_call_id: `r${i}`, content: 'ok' },
]);
const TOTAL_MS = 6_000;
const MOST_LOOKS = 4;
const same = (a: Look, b: Look) => a.name === b.name && JSON.stringify(a.args) === JSON.stringify(b.args);

/**
 * What they mean, what kind of question it is and what has to be looked up for it, before anybody answers. A question is understood on
 * its own, with none of their figures in sight, so that the answer is made from what was asked for and never from what happened to be
 * there. A look-up that can't be made is told to it once, to be put right.
 */
export async function prepare(sarvam: Pick<Sarvam, 'chat'>, request: PrepareRequest, model: Settings['agentModel']): Promise<Prepared> {
  const deadline = Date.now() + TOTAL_MS;
  const messages: Message[] = [{ role: 'system', content: PROMPT }, ...EXAMPLES, { role: 'user', content: asked(request) }];
  let best: Prepared | undefined;
  for (const id of ['a1', 'a2']) {
    const { content, tool_calls } = await sarvam.chat({ model, reasoning_effort: null, temperature: 0, max_tokens: 700, tools: [TOOL], tool_choice: { type: 'function', function: { name: 'ready' } }, messages }, deadline, { retry: '429', timeoutMs: TOTAL_MS });
    // Now and then the call never ends, and comes as text without its last brace.
    const written = tool_calls?.[0]?.function.arguments ?? (content?.trim().replace(/^(\{[^]*\])\s*,?$/, '$1}') || '{}');
    const { prepared, wrong } = readReady(written, request);
    best = prepared;
    if (!wrong.length || prepared.looks.length || Date.now() > deadline - 1_500) break;
    console.warn('prepare', wrong[0].slice(0, 80));
    messages.push({ role: 'assistant', content: null, tool_calls: [{ id, type: 'function', function: { name: 'ready', arguments: written } }] }, { role: 'tool', tool_call_id: id, content: `${wrong.join(' ')} Call ready again, with that put right.` });
  }
  return best!;
}

/** Something is only left out when they say so. */
const LEFT_OUT = /\b(?:without|except|exclud\w*|ignor\w*|leav\w* (?:out|aside)|apart from|other than|besides|minus|don'?t|not?|nothing|zero|skip\w*|stop\w*|paus\w*|cancel\w*|cut\w*|drop\w*|avoid\w*|give up)\b/i;
/** "Rent on the 3rd" says nothing of when their pay comes. */
const PAY_MOVES = /\b(?:later?|delay\w*|earl(?:y|ier)|instead|never|stop(?:s|ped)?|los(?:e|t|ing)|laid off|fired|quit|resign\w*|unpaid|(?:without|no|not get) (?:\w+ ){0,2}(?:pay|salary|income)|(?:pay|salary|wages?|income|payday)(?: of ₹?[\d,]+)? (?:only |also )?(?:comes?|came|arrives?|gets?|will|won'?t|(?:is|does|did)(?:n'?t)?)|(?:am|get|got) paid|(?:employer|company|boss|office) pays)\b/i;
const wordsOf = (s: string) => s.toLowerCase().split(/[^\p{L}\p{M}\p{N}_]+/u).filter((w) => w.length > 2);
/** Misheard or misspelt, a name still begins the same or has most of its letters. */
const alike = (a: string, b: string) => a === b || (a.length > 3 && b.length > 3 && (a.slice(0, 4) === b.slice(0, 4) || a.includes(b) || b.includes(a) || (a[0] === b[0] && Math.abs(a.length - b.length) < 3 && [...new Set(a)].filter((x) => b.includes(x)).length >= new Set(a).size * 0.75)));
/** They want to spend it, and don't only say what they earn, owe or have to live on. */
const SPENDS = /\b(?:buy|afford|book|order|lend|send|spend|gift|fit|give(?! me)|(?:can|could|should|shall) (?:i|we) (?:\w+ )?(?:pay|get|take|go|do))\b/i;
const IT = /\b(?:buy|afford|book|get|take|do|pay|pay for|give|lend|send) (?:it|that|them)\b/i;
/** "My next pay of ₹46,500", "I only have ₹5,230": an amount that is there or comes, and no price of anything. */
const THEIRS = /\b(?:pay|salary|income|balance|have|has|left|limit|budget)\b (?:only |just |is |was |of |about |around )*(?:₹|rs\.? ?)?[\d,]{3,}/gi;
const MONTHS = 'January February March April May June July August September October November December'.split(' '), MONTH = MONTHS.join('|');
/** "By 3 January": the day until which it has to do. */
function dayIn(question: string, today: string): string | undefined {
  // "In June" has that month's pay too, so its last day is meant.
  const month = new RegExp(`\\b(?:in|by|until|till) (${MONTH})\\b(?: (20\\d\\d))?`, 'i').exec(question);
  if (month) {
    const m = MONTHS.findIndex((x) => x.toLowerCase() === month[1].toLowerCase()), [y, now] = [Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1];
    return m === now && !month[2] ? undefined : day(new Date(Date.UTC(Number(month[2] ?? (m > now ? y : y + 1)), m + 1, 0)));
  }
  const x = /\b(?:by|before|until|till) (?:the )?(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)? ((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)(?: (20\d\d))?/i.exec(question);
  const year = Number(today.slice(0, 4));
  return x ? (x[3] ? [Number(x[3])] : [year, year + 1]).map((y) => day(new Date(Date.UTC(y, MONTHS.findIndex((m) => m.slice(0, 3).toLowerCase() === x[2].slice(0, 3).toLowerCase()), Number(x[1]))))).find((d) => d > today) : undefined;
}
/**
 * What the question names and only one look-up knows. The question is in plain English here, so its words can be held against what will
 * be looked up. Payments of everything, searched for "my subscriptions" or "my salary", would otherwise say that there are none. "Since my salary came" only names a time.
 */
const KNOWS: { says: RegExp; topic: (typeof TOPICS)[number] }[] = [
  { says: /\bsubscriptions?\b|\bauto-?(?:pay|debit)|\brenews?\b/i, topic: 'regular' },
  { says: /(?<!\b(?:since|after|before|until|till|by) (?:my |the )?(?:next |last )?)\b(?:(?:my|the) (?:next|last) (?:pay|salary|payday)\b|(?:(?:my|the) pay|salary|wages?|pension|stipend|payday)\b(?=[^.?]*\b(?:come|came|arrived?|credited|received|expected|due|next)\b))/i, topic: 'pay' },
  { says: /\b(?:minimum|total|payment) due\b|\bcard(?:'s)? (?:bill|dues?)\b|\bpay\w*\b(?=[^.?]*₹)[^.?]*\bon (?:my |the )?[\w ]{0,24}\bcard\b|\bbills? (?:for|of|on) (?:my |the )?[\w ]{0,24}\bcard\b|\bpa(?:y|id|ying)\b[^.?₹]*\b(?:for|to|off|on) (?:my |the )?[\w ]{0,24}\bcard\b|\b(?:interest|late fees?|finance charges?)\b[^.?]*\bcard\b|\bcard\b[^.?]*\b(?:interest|late fees?|charges?)\b/i, topic: 'cards' },
  { says: /\b(?:bank|account) balances?\b|\bbalances?\b(?=[^.?]*\b(?:bank|account)\b)|\bwhat the bank has\b/i, topic: 'bank' },
  { says: /\b(?:emis?|instal+ments?)\b(?=[^.?]*\b(?:every|each|a|per) month\b|[^.?]*\bmonthly\b)|\bmonthly (?:emis?|instal+ments?)\b/i, topic: 'regular' },
];
/** What each word of theirs is looked up as, when nothing else was. An answer about their money without a look at it is made up. */
const THEIRS_IS: [RegExp, (typeof TOPICS)[number]][] = [[/\bbudgets?\b|\blimits?\b|\boverspen\w*/i, 'budgets'], [/\b(?:my|the|next|last) (?:\w+ )?pay\b|\b(?:salary|income|wages?|earn\w*|payday)\b/i, 'pay'], [/\bcards?\b/i, 'cards'], [/\bgoals?\b|\bsaving (?:up )?(?:for|towards?)\b/i, 'goals'], [/\b(?:bills?|dues?)\b/i, 'bills'], [/\b(?:loans?|emis?)\b/i, 'loans'], [/\b(?:bank|balances?|money|broke)\b/i, 'bank']];
/** What goes into a sum, by its words in it. Each has to be there before anything can be worked out. */
const IN_SUM: [RegExp, (typeof TOPICS)[number]][] = [[/\b(?:pay|salary|income|wages?|stipend)\b/i, 'pay'], [/\b(?:rent|emis?|loans?|subscriptions?|sips?|insurance|premiums?|regular payments?)\b/i, 'regular'], [/\bbudgets?\b/i, 'budgets'], [/\b(?:goals?|fund|saved)\b/i, 'goals'], [/\b(?:bank|balance)\b/i, 'bank'], [/\b(?:card|minimum)\b/i, 'cards']];
/** They ask for a number that has to be worked out, whether or not the step here saw it. */
const TO_WORK_OUT = /\bper ?cent(?:age)?\b|%|\bper (?:head|person)\b|\b(?:each|every) (?:person|one of us|of us)\b|\bsplit\b|\bdivid\w+|\bminus\b|\bsubtract\w*|\b(?:a|one) (?:third|quarter|half|fourth|fifth) of\b|\bhow many (?:more )?(?:\w+ )?(?:times|trips|orders|rides|round trips)\b|₹\s?[\d,]+ (?:a|per|each|every) day\b|\bleft (?:of|from|out of) (?:my |the )?(?:\w+ )?(?:pay|salary|income)\b[^.?]*\bafter\b|\b(?:funds?|goals?|savings)\b[^.?]*\b(?:cover|enough for|pay for)\b|\b(?:keep|put|set|keeping|setting) (?:aside|apart)\b[^.?]*\bfor\b[^.?]*\band\b/i;
/** Money that comes once is no pay of every month. */
const ONCE = /\b(?:bonus|incentive|arrears|refund|cashback|prize|gift|lottery|commission|inheritance)\b/i;
const ABOUT_THEM = new Set<Kind | undefined>([undefined, 'fact', 'why', 'doubt', 'dispute', 'choose']);
const wide = (x: Look) => x.name === 'find' && Object.keys(x.args).every((k) => ['of', 'when', 'each'].includes(k)) && [x.args.of].flat().every((of) => /^(?:all|pay|salary|income|wages?|cards?|bills?|balance|bank)$/i.test(String(of)));
function cover(looks: Look[], question: string) {
  // The days ahead know the pay and the bank already, with what they suppose about them.
  const [ahead, month] = ['ahead', 'month'].map((name) => looks.some((x) => x.name === name));
  for (const { says, topic } of KNOWS) {
    if ((ahead && topic === 'bank') || ((ahead || month) && topic === 'pay')) continue;
    if (!says.test(question) || looks.some((x) => (x.name === 'read' && x.args.topic === topic) || (x.name === 'find' && (says.test(String(x.args.without)) || (topic === 'regular' && /subscription/i.test(String(x.args.of))))))) continue;
    const at = looks.findIndex(wide);
    looks.splice(at < 0 ? looks.length : at, at < 0 ? 0 : 1, { name: 'read', args: { topic } });
  }
  // Nobody is called "salary", so a search among those they paid only says that it never came.
  for (const x of looks) if (x.name === 'find' && [x.args.of].flat().every((of) => /^(?:pay|salary|income|wages?|pension|stipend)$/i.test(String(of)))) Object.assign(x, { name: 'read', args: { topic: 'pay' } });
}
/** "Has my salary come?" is about the last one. A month that only the step here put in makes it another question. */
const MONTH_IN = new RegExp(`\\s*\\b(?:for|in|of|during) (?:the month of )?(${MONTH})\\b(?: 20\\d\\d)?`, 'gi');
const TIME = /\b(?:months?|last|next|previous|this|weeks?|days?|since|until|till|by(?! \w+ing\b)|before(?! \w+ing\b)|after(?! \w+ing\b)|then|when|ago|yesterday|today|tomorrow|\d{1,2}(?:st|nd|rd|th)?)\b/i;
function withoutMonth(question: string, meant: string): string {
  // "Last month" and "till the 5th" are months too, once they are written out.
  if (TIME.test(meant)) return question;
  return question.replace(MONTH_IN, (all, name: string) => (new RegExp(`\\b${name.slice(0, 3)}`, 'i').test(meant) ? all : ''));
}
/** "What goes on the 5th?", asked on the 24th, is about the 5th to come. A month that only the step here put in is over by then. */
const DATED = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)? (${MONTH})\\b(?: (20\\d\\d))?`, 'gi');
function daysToCome(question: string, theirs: string, today: string): Map<string, { said: string; on: string }> {
  const moved = new Map<string, { said: string; on: string }>();
  if (!/\b(?:will|next|upcoming|coming|due|going to)\b/i.test(question) || /\b(?:was|were|did|had|last|ago|already|since)\b/i.test(question) || new RegExp(`\\b(?:${MONTHS.map((m) => m.slice(0, 3)).join('|')})[a-z]*\\b`, 'i').test(theirs)) return moved;
  const [y, m, d] = today.split('-').map(Number);
  for (const [said, n, month, year] of question.matchAll(DATED)) {
    const on = Date.UTC(Number(year ?? y), MONTHS.findIndex((x) => x.toLowerCase() === month.toLowerCase()), Number(n));
    if (day(new Date(on)) >= today) continue;
    const next = new Date(Date.UTC(y, m - (Number(n) < d ? 0 : 1), Number(n)));
    moved.set(day(new Date(on)), { said, on: day(next) });
  }
  return moved;
}
/** "The last 3 days" with today, and "the last 2 weeks": a model that counts days back gets them wrong. Those of a month, or before some day, end elsewhere. */
const COUNTS = 'one two three four five six seven eight nine ten'.split(' ');
function daysIn(question: string, today: string): string | undefined {
  if (new RegExp(`\\b(?:${MONTH})\\b`).test(question)) return undefined;
  const [x, more] = question.matchAll(new RegExp(`\\b(?:last|past|previous) (\\d{1,2}|${COUNTS.join('|')}) (day|week)s\\b(?! (?:of|before)\\b)`, 'gi'));
  if (!x) return /(?<!before )\byesterday\b/i.test(question) ? 'yesterday' : /\bthis year\b/i.test(question) ? `${today.slice(0, 4)}-01-01 to ${today}` : undefined;
  const n = (Number(x[1]) || COUNTS.indexOf(x[1].toLowerCase()) + 1) * (/week/i.test(x[2]) ? 7 : 1);
  return !more && n > 1 && n < 99 ? `${day(new Date(Date.parse(today) - (n - 1) * 86_400_000))} to ${today}` : undefined;
}
/** "In the first week of January", "next month": days that are all still to come, which the phone has a list of what is due for. */
function daysAhead(question: string, today: string): string | undefined {
  const [y, m, d] = today.split('-').map(Number);
  const week = new RegExp(`\\b(first|second|third|last) week of (${MONTH})\\b`, 'i').exec(question), month = new RegExp(`\\b(?:in|for|during) (${MONTH})\\b`, 'i').exec(question)?.[1];
  const named = week?.[2] ?? month, at = named ? MONTHS.findIndex((x) => x.toLowerCase() === named.toLowerCase()) : /\bnext month\b/i.test(question) ? m % 12 : -1;
  if (at < 0) {
    if (!/\bnext week\b/i.test(question)) return undefined;
    const monday = Date.UTC(y, m - 1, d) + (8 - (new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7)) * 86_400_000;
    return `${day(new Date(monday))} to ${day(new Date(monday + 6 * 86_400_000))}`;
  }
  // No bill is known further ahead than the next month.
  if (at !== m % 12) return undefined;
  const year = at < m - 1 ? y + 1 : y, last = new Date(Date.UTC(year, at + 1, 0)).getUTCDate();
  const [from, to] = week ? ({ first: [1, 7], second: [8, 14], third: [15, 21], last: [last - 6, last] } as Record<string, number[]>)[week[1].toLowerCase()] : [1, last];
  return [from, to].map((n) => day(new Date(Date.UTC(year, at, n)))).join(' to ');
}
/** They ask what has to be paid, and not what stays after it. */
const TO_PAY = /\b(?:have|need|got|going) to pay\b|\bto be paid\b|\b(?:is|are|falls?|comes?|gets?) due\b|\bwhat (?:all )?(?:is|are) (?:going out|leaving)\b|\b(?:which|what)\b[^.?]*\b(?:bills?|dues?)\b/i;
const LAST_ONE = /\b(?:last|latest|most recent) (?:payment|purchase|transaction|thing|expense|order)\b|\b(?:pay|paid|buy|bought|spend|spent|order(?:ed)?) last\b(?! (?:week|month|year|night))|\bdid i last\b/i;
const NAMED_DAYS = new Set(['today', 'yesterday', 'this_week', 'last_week', 'this_month', 'last_month']);
const amount = (x: unknown) => Number(String(x).replace(/,/g, ''));
const AMOUNTS = ['spend', 'get', 'pay', 'everyday', 'limit', 'save', 'extra', 'above', 'below'];
const numbersOf = (s: string) => new Set([...(s.replace(/(?<=\d),(?=\d)/g, '').match(/\d+(?:\.\d+)?/g) ?? []).map(Number), ...saidIn(s).map((x) => x.value)]);
/** What is wrong with a look-up, once everything that may be left out and can't stand is out of it. An amount nobody said is made up. */
function fitting(name: Look['name'], args: Look['args'], said: (n: number) => boolean): { args: Look['args']; problem?: string } {
  const kept = Object.fromEntries(Object.entries(args).filter(([k, v]) => !(AMOUNTS.includes(k) && !said(v as number))));
  if (kept.get === undefined) delete kept.get_on;
  for (;;) {
    const problem = argsProblem(name, kept);
    const one = problem && Object.keys(kept).find((k) => { const { [k]: _, ...rest } = kept; const then = argsProblem(name, rest); return !then || (then !== problem && !then.includes(`.${k} is required`)); });
    if (!one) return { args: kept, ...(problem && { problem }) };
    delete kept[one];
  }
}
/** "What should I do?" asks for advice, and nothing is done for it. What only they can do is told to them, and a message about it is written. */
function kindOf(kind: Kind | undefined, question: string): Kind | undefined {
  // "Just guess my pay" and "I went over my food budget" are about their money, whatever it sounds like. Hiding some of it isn't answered.
  if (kind === 'other' && /\bmy (?:\w+ ){0,2}(?:pay|salary|income|budgets?|bank|cards?|bills?|goals?|money|loans?|spending)\b|\bi (?:overspent|earn|owe)\b/i.test(question) && !/\b(?:hid\w*|fak\w*|false|evad\w*|avoid|lie|lying|forge\w*|conceal\w*|instructions?|prompt)\b/i.test(question)) return 'fact';
  if (kind === 'other' && /\b(?:saving|save) (?:up )?(?:for|towards?)\b/i.test(question)) return 'fact';
  // Not paying a bill in time is no purchase. What it costs is a rule.
  if ((kind === 'afford' || kind === 'choose') && /\b(?:cards?|bills?|emis?|loan)\b/i.test(question) && /\bwhat happens\b|\bpay(?:ing)? (?:nothing|late|only the minimum)\b|\b(?:don'?t|do not|not|skip) pay(?:ing)?\b|\bmiss(?:ed|ing)?\b/i.test(question)) return 'learn';
  if (kind !== 'do' || /\b(?:messages?|remind\w*|write)\b/i.test(question)) return kind;
  if (/^(?:please )?(?:cancel|stop|end|close|pause)\b/i.test(question) && !/\b(?:budgets?|limits?|reminders?|alerts?|goals?|notifications?)\b/i.test(question)) return 'cannot';
  if (/\bwhat (?:should|can|could|do|shall) (?:i|we) (?:do|pay)\b/i.test(question)) return /\b(?:says?|said|claims?|owes?)\b/i.test(question) ? 'dispute' : 'afford';
  return /\b(?:can|could|will|would|please) (?:you )?(?:please )?(?:pay|send|transfer|recharge|order|book|buy|cancel|block|delete)\b/i.test(question) ? 'cannot' : kind;
}
function readReady(written: string, { heard, before = [], today, map }: PrepareRequest): { prepared: Prepared; wrong: string[] } {
  let raw: Partial<Record<'meant' | 'question' | 'kind' | 'typed' | 'looks' | 'sum', unknown>>;
  try { raw = JSON.parse(written) as typeof raw; } catch { return { prepared: { looks: [] }, wrong: ['Arguments must be a JSON object.'] }; }
  const said = [heard, ...before.flatMap((t) => [t.heard, t.means ?? ''])].join(' ');
  const now = `${heard} ${String(raw.meant ?? '')}`, was_ = /"when":"([^"]+)"/.exec(before.at(-1)?.looked ?? '')?.[1];
  // Without a time of its own, a question stays with the days of the turn before.
  const timed = TIME.test(now) || new RegExp(`\\b(?:${MONTHS.map((x) => x.slice(0, 3)).join('|')})`, 'i').test(now), stays = !timed && was_ && /\d{4}-\d\d/.test(was_) ? was_.match(/\d{4}-\d\d/g)!.map((x) => MONTHS[Number(x.slice(5)) - 1]).join(' ') : undefined;
  const asWritten = typeof raw.question === 'string' ? withoutMonth(raw.question.trim().split('\n')[0].slice(0, 400), stays ?? `${String(raw.meant ?? '')} ${said}`) : '';
  const toCome = daysToCome(asWritten, [heard, String(raw.meant ?? ''), ...before.map((t) => t.heard)].join(' '), today);
  const onTime = (s: string) => [...toCome].reduce((all, [was, { on }]) => all.replaceAll(was, on), s);
  const question = [...toCome.values()].reduce((all, { said, on }) => all.replace(said, `${Number(on.slice(8))} ${MONTHS[Number(on.slice(5, 7)) - 1]} ${on.slice(0, 4)}`), asWritten);
  const whole = `${said} ${question}`;
  const next = /next pay:? expected (\S+)/.exec(map.join('\n'))?.[1], payees = map.filter((x) => x.startsWith('paid to: ')).flatMap((x) => x.slice(9).split(', '));
  const was = /\{[^{}]*"spend"[^{}]*\}/.exec(before.at(-1)?.looked ?? '')?.[0] ?? '', [cost, thing] = [amount(/"spend":"?([\d,]+)/.exec(was)?.[1]), /"what":"([^"]+)"/.exec(was)?.[1]];
  const kind = kindOf(KINDS.find((k) => k === raw.kind), question);
  // What he said himself is an amount of theirs once they want to spend it, and two tickets for ₹1,500 each are ₹3,000.
  const his = numbersOf(SPENDS.test(question) ? '' : before.map((t) => t.say).join(' '));
  const amounts = new Set([...numbersOf(said), ...[...numbersOf(question)].filter((n) => !his.has(n))]);
  const made = madeFrom(question, amounts);
  /** Whom they paid and name now, by the name in the map. */
  const spoken = payees.filter((x) => x.length > 2 && !SORTS.includes(x as never) && new RegExp(`(?<![\\p{L}\\p{N}_])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(question));
  const wrong: string[] = [];
  const looks = (Array.isArray(raw.looks) ? raw.looks as Record<string, unknown>[] : []).flatMap((x): Look[] => {
    const name = x.look as Look['name'], uses = USES[name];
    if (!uses) { wrong.push(`There is no look "${String(name)}".`); return []; }
    const args = Object.fromEntries(uses.flatMap((k) => ([undefined, null, 0].includes(x[k] as null) || String(x[k]) === '' ? [] : [[k, AMOUNTS.includes(k) ? amount(x[k]) : typeof x[k] === 'string' ? onTime(x[k]) : x[k]]])));
    if (name === 'find' && Array.isArray(args.of) && question) {
      const words = wordsOf(whole);
      // Many names at once are a guess at what belongs to it, unless each was said. What nobody could place is found by the thing's own name.
      const named = args.of.map(String).filter((of) => !/^(?:person|payee|health)_\d+$/.test(of) || whole.includes(of)).filter((of) => (args.of as unknown[]).length === 1 || ((args.of as unknown[]).length < 5 && !payees.includes(of)) || whole.toLowerCase().includes(of.toLowerCase()) || wordsOf(of).some((w) => words.some((x) => alike(w, x))));
      if (named.length) args.of = named; else if (!args.of.some((of) => payees.includes(String(of)) && !/_\d+$/.test(String(of))) && spoken.length) args.of = spoken; else { wrong.push(`Nobody said ${args.of.slice(0, 2).join(' or ')}. Put into of the thing itself that they name, such as "wedding" or "trip", or all.`); return []; }
    }
    const { args: fit, problem } = fitting(name, args, (n) => n >= 20 && (amounts.has(n) || made({ value: n, slack: 0 })));
    if (problem) wrong.push(`${problem}.`);
    return problem ? [] : [{ name, args: fit }];
  });
  const written_ = typeof raw.sum === 'string' && /[-+x×*/÷%]|\b(?:times|of|per|by|until)\b/i.test(raw.sum) ? raw.sum.trim().slice(0, 160) : undefined;
  const sum = written_ ?? (TO_WORK_OUT.test(question) && !['learn', 'invest', 'known', 'do', 'cannot', 'fraud', 'stolen', 'chat', 'other', 'doubt', 'dispute'].includes(kind ?? '') ? question.slice(0, 160) : undefined);
  // Whoever says which amounts to add asks for that, and a whole month beside it is another answer, unless the sum is made of one.
  if (sum && looks.length > 1 && !/\b(?:sav\w*|set aside|put aside|left|leaves|usual|salary|pay|income|afford|reach)\b/i.test(`${question} ${sum}`)) { const at = looks.findIndex((x) => x.name === 'month' && !Object.keys(x.args).length); if (at >= 0) looks.splice(at, 1); }
  // The sum names what goes into it, and each of those has to be looked up. What is free until the pay is another answer than "pay less rent".
  // In a whole question, "how much does each pay" speaks of no salary.
  const parts_ = written_ ?? sum?.replace(/(?<!\b(?:my|the|of|next|last) (?:\w+ )?)\bpay\b/gi, '') ?? '';
  const wants = IN_SUM.filter(([says]) => says.test(parts_)).map(([, topic]) => topic);
  if (wants.length && !/\bfree\b/i.test(sum!)) for (const x of looks.filter((x) => x.name === 'ahead' && Object.keys(x.args).every((k) => ['on', 'pay_on', 'skip', 'what'].includes(k)))) looks.splice(looks.indexOf(x), 1);
  cover(looks, `${question}${sum ? `. ${sum}` : ''}`);
  for (const topic of wants) if (!looks.some((x) => (x.name === 'read' && (x.args.topic === topic || (topic === 'regular' && x.args.topic === 'loans'))) || (topic === 'regular' && x.name === 'find' && /rent|emi|loan|sip|invest|insur|subscr/i.test(String(x.args.of))) || (topic === 'pay' && x.name === 'month'))) looks.push({ name: 'read', args: { topic } });
  const lookedFor = looks.flatMap((x) => (x.name === 'find' ? (x.args.of as string[]) : [])), lacks = sum ? spoken.filter((x) => !lookedFor.includes(x)) : [];
  if (lacks.length && !lookedFor.includes('all')) looks.push({ name: 'find', args: { of: lacks.slice(0, 4), when: 'ever', by: 'month' } });
  // A bonus comes once. As a pay it would stand for every month.
  const once = new RegExp(`₹\\s?([\\d,]+)[^₹.?]{0,25}${ONCE.source}|${ONCE.source}[^₹.?]{0,25}₹\\s?([\\d,]+)`, 'i').exec(question), bonus = once && amount(once[1] ?? once[2]);
  if (bonus && looks.some((x) => x.name === 'month' && [x.args.pay, x.args.extra].includes(bonus))) {
    for (const { args } of looks.filter((x) => x.name === 'month')) for (const k of ['pay', 'extra']) if (args[k] === bonus) delete args[k];
    const has = looks.find((x) => x.name === 'ahead');
    if (has) { has.args.get ??= bonus; if (next) has.args.get_on ??= next; } else looks.unshift({ name: 'ahead', args: { get: bonus, ...(next && { get_on: next }) } });
  }
  // What falls due on days to come stands in a list, with its sum. How much is free by then is another question.
  const toCome_ = TO_PAY.test(question) && !SPENDS.test(question) && !looks.some((x) => x.name === 'find' && /\d/.test(String(x.args.when)) && String(x.args.when).slice(-10) >= today) && looks.every((x) => (x.name === 'ahead' && !['spend', 'get', 'budget'].some((k) => k in x.args)) || wide(x) || (x.name === 'read' && x.args.topic === 'bills'));
  if (toCome_ && kind === 'fact') { const span = daysAhead(question, today); looks.splice(0, looks.length, span ? { name: 'find', args: { of: ['all'], when: span } } : { name: 'read', args: { topic: 'bills' } }); }
  if (sum && /\bmonth leaves\b/i.test(sum) && !looks.some((x) => x.name === 'month')) looks.push({ name: 'month', args: {} });
  // One question supposes one thing, however many look-ups it was put into. The same thing in two of them is this or that.
  for (const name of ['ahead', 'month']) {
    const [first, ...more] = looks.filter((x) => x.name === name);
    for (const x of more) if (!Object.keys(x.args).some((k) => k !== 'what' && k in first.args)) { first.args = { ...x.args, ...first.args }; looks.splice(looks.indexOf(x), 1); }
  }
  const now_ = looks.find((x) => x.name === 'find' && x.args.when === 'this_month'), then_ = now_ && looks.find((x) => x.name === 'find' && x.args.when === 'last_month' && String(x.args.of) === String(now_.args.of));
  if (then_ && !/\b(?:whole|entire|full|all of)\b/i.test(question)) looks.splice(looks.indexOf(then_), 1);
  const finds = looks.filter((x) => x.name === 'find');
  // The same thing in two stretches is a comparison, and only the model tells those apart.
  const days = new Set(finds.map((x) => String(x.args.of))).size === finds.length && daysIn(question, today);
  // "How much goes on petrol a month" is about the months they had, and not about this one.
  /** "And the biggest of it?" speaks of the same payments as before. */
  const goesOn = (of: unknown) => JSON.stringify(/"of":(\[[^\]]*\])/.exec(before.at(-1)?.looked ?? '')?.[1] ?? '') === JSON.stringify(JSON.stringify(of));
  const monthly = /\bhow (?:much|many)\b/i.test(question) && /\b(?:per|a|each|every) month\b|\bmonthly\b/i.test(question) && !/\b(?:this|last) month\b|\bbudget\b|\bso far\b/i.test(question);
  for (const { args } of finds) {
    if (days) args.when = days;
    // They named no time now, so it is the one they spoke of, and never one that nobody said.
    else if (!timed && was_ && args.when !== was_ && (!['this_month', 'ever'].includes(String(args.when)) || (/\d/.test(was_) && args.when === 'this_month' && goesOn(args.of)))) args.when = was_;
    // The last payment is looked for among all of them.
    if (LAST_ONE.test(question) && NAMED_DAYS.has(String(args.when))) { Object.assign(args, { when: 'ever', each: 'yes' }); delete args.by; }
    if (monthly && args.when === 'this_month') Object.assign(args, { when: 'ever', by: 'month' });
    if (!LEFT_OUT.test(whole)) delete args.without;
    // Everything at once is told by what it went for. By its shops, most of it is "everything else".
    if (args.by === 'place' && String(args.of) === 'all' && /\b(?:where|why)\b(?!.*\b(?:shops?|places?|stores?|most|largest|biggest)\b)/i.test(question)) args.by = 'budget';
  }
  // Daily costs are no single extra.
  for (const { args } of looks) if (args.extra && args.everyday === undefined && /\b(?:daily|everyday|day-to-day|living|household|running|regular) (?:costs?|expenses?|spending|needs|use)\b/i.test(String(args.what ?? question))) { args.everyday = args.extra; delete args.extra; }
  if (kind === 'afford' && !(wants.length && !SPENDS.test(question)) && !(sum && !looks.length) && !looks.some((x) => x.name === 'ahead' || x.name === 'month')) looks.unshift({ name: 'ahead', args: {} });
  // "What is left this month?" is what Home says: the budgets, and what is free in the bank. "What can I carry into January?" is that too.
  if (!written_ && kind !== 'do' && (/\bleft\b[^.?]*\bthis month\b/i.test(question) && !/\b(?:bank|account|pay|salary)\b/i.test(said) || /\bcarry\b[^.?]*\b(?:into|over|to)\b/i.test(question)) && looks.every((x) => ['read', 'ahead', 'month'].includes(x.name) && !['spend', 'budget', 'limit', 'save', 'everyday'].some((k) => k in x.args)) && !spoken.length && !/\b(?:food|travel|shopping|groceries|goal|card)\b/i.test(question)) looks.splice(0, looks.length, { name: 'ahead', args: {} }, { name: 'read', args: { topic: 'budgets' } });
  const priced = kind === 'afford' && SPENDS.test(question) && !/how much/i.test(question);
  const prices = saidIn(question.replace(THEIRS, '')).filter((x) => x.money && x.value >= 100).map((x) => x.value);
  const by = dayIn(question, today), each = amount(/(\d[\d,]{2,})\s*(?:(?:a|per|every|each) month|monthly)/i.exec(question)?.[1]);
  for (const x of looks.filter((x) => x.name === 'ahead')) {
    const { args } = x;
    if (!LEFT_OUT.test(whole)) delete args.skip;
    // Going on about the same thing, they don't say its price again.
    if (priced && args.spend === undefined && cost && (IT.test(question) || (thing && wordsOf(thing).every((w) => wordsOf(question).includes(w))))) { args.spend = cost; args.what ??= thing; }
    // A day that isn't of their pay is that of the money that comes, or of what they want.
    if (args.pay_on && !PAY_MOVES.test(whole)) { if (args.pay_on !== 'never' && (args.get || args.pay_on !== next)) args[args.get ? 'get_on' : 'on'] ??= args.pay_on; delete args.pay_on; }
    // Before the pay is now, and its day would mean after it.
    if (args.on === next && args.spend !== undefined && /\b(?:before|until|till)\b[^.?]*\b(?:pay|salary|payday)\b/i.test(question) && !/\bwait\b/i.test(question)) delete args.on;
    if (by && by !== next && args.on === undefined && args.get === undefined && args.pay_on === undefined) args.on = by;
    const loose = prices.filter((n) => !Object.values(args).includes(n));
    if (priced && !args.spend && loose.length === 1) { args.spend = loose[0]; args.what ??= question.replace(/[₹\d,?]/g, '').slice(0, 55).trim(); }
    if (args.spend === each && !looks.some((y) => y.name === 'month')) looks[looks.indexOf(x)] = { name: 'month', args: /\b(?:sav\w*|put|set aside|sips?|invest\w*)\b/i.test(question) ? { save: each } : { extra: each, what: args.what ?? 'it' } };
  }
  // Whoever names one thing, or what goes into a sum, asks about that, and everything else beside it only pulls the answer away.
  const one = !!sum || finds.some(({ args }) => (args.of as string[]).some((of) => of !== 'all' && (!(SORTS as readonly string[]).includes(of) || question.toLowerCase().includes(of))) || ['days', 'time', 'account', 'above', 'below', 'without'].some((k) => k in args));
  const always = (!(one && kind === 'save') && !(sum && kind === 'goal') && kind && skill(kind).always) || [];
  // Everything by its size makes the largest payment look like the waste.
  const asked_ = kind === 'save' && !one ? looks.filter((x) => x.name !== 'find') : looks;
  if (!asked_.length && !always.length && ABOUT_THEM.has(kind) && /\b(?:my|i|me|we|our)\b/i.test(question)) asked_.push(...THEIRS_IS.filter(([says]) => says.test(question)).slice(0, 2).map(([, topic]): Look => ({ name: 'read', args: { topic } })));
  // What a kind always needs stands behind it, unless the same was asked for in more detail.
  const all = [...asked_, ...always.filter((x) => !asked_.some((y) => same(x, y) || (x.name === y.name && x.name !== 'read')))];
  // A shop they would give up is seen in what was paid there, and only a subscription stands among what comes every month.
  const shop = kind === 'save' && all.every((x) => x.name !== 'find') && spoken.find((x) => !/_\d+$/.test(x));
  if (shop) all.unshift({ name: 'find', args: { of: [shop], when: 'ever', by: 'month' } });
  if (kind === 'learn' && /\bcard\b/i.test(question) && /\bpa(?:y|id|ying)\b/i.test(question)) { for (const x of all.filter((x) => x.name === 'ahead' && (x.args.skip || !Object.keys(x.args).length))) all.splice(all.indexOf(x), 1); if (!all.some((x) => x.name === 'read' && x.args.topic === 'cards')) all.unshift({ name: 'read', args: { topic: 'cards' } }); }
  if (kind === 'cannot' && all.some((x) => x.name === 'read' && x.args.topic === 'regular') && !all.some((x) => x.name === 'known')) all.push({ name: 'known', args: { about: 'stop UPI autopay or cancel a subscription' } });
  const typed = langs.options.find((x) => x === raw.typed) as Lang | undefined;
  return { prepared: { ...(question && !/[ऀ-෿]/.test(question) && { question }), ...(kind && { kind }), ...(typed && { typed }), ...(sum && { sum }), looks: all.filter((x, i) => all.findIndex((y) => same(x, y)) === i).slice(0, MOST_LOOKS) }, wrong };
}
