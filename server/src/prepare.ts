import { z } from 'zod';
import { argsProblem, GROUPED, SORTS, TOPICS, WHEN } from '../../app/src/ai/agent/tools.ts';
import { saidIn } from '../../app/src/ai/agent/numbers.ts';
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
- read: how they stand now, and what comes. topic: bank, cards (the bill, minimum and day of a card; Regalia, Millennia, Ace, Coral, Cashback and the like are kinds of cards and no shops), bills (what is due and when), pay (when the salary comes, and the last one), regular (subscriptions, rent, EMIs), budgets, goals, cut_back, loans, small_payments, best_card.
- ahead: the days ahead with what they suppose. spend, what, on, budget, get and get_on (other money they may get, never their pay), pay_on (the day the pay comes instead, or never), skip (only when they say they would spend nothing on a budget). on alone: until a day they name, such as "by the 3rd". It knows their bank, bills and pay already: give only what they said themselves.
- month: one month added up with what they suppose. pay, everyday, save (put aside every month), extra (one cost, such as a repair or a trip), what, months. Give only what they said themselves.
- known: how money works, in a few English words in about.
typed: the language now is written in.`;

type Shown = { map?: string; before?: PrepareRequest['before']; now: string; out: { meant: string; question: string; kind: Kind; looks: Look[]; typed: Lang } };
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
  { now: 'what is a balance transfer, does it help me', out: { meant: 'what is a balance transfer, does it help me', question: 'What is a balance transfer, and would it help with my credit card?', kind: 'learn', looks: [{ name: 'known', args: { about: 'credit card balance transfer' } }, { name: 'read', args: { topic: 'cards' } }], typed: 'en-IN' } },
];
const text = { type: 'string' }, list = { type: 'array', items: text }, whole = { type: 'integer' };
const FIELDS = {
  of: list, when: text, without: list, account: text, by: { type: 'string', enum: [...GROUPED] }, above: whole, below: whole, days: { type: 'string', enum: ['weekdays', 'weekends'] }, time: { type: 'string', enum: ['morning', 'afternoon', 'evening', 'night'] }, each: { type: 'string', enum: ['yes'] },
  topic: { type: 'string', enum: [...TOPICS] }, place: text, spend: whole, what: text, on: text, budget: text, get: whole, get_on: text, pay_on: text, skip: list, pay: whole, everyday: whole, save: whole, extra: whole, months: whole, about: text,
};
const USES: Partial<Record<Look['name'], (keyof typeof FIELDS)[]>> = {
  find: ['of', 'when', 'without', 'account', 'by', 'above', 'below', 'days', 'time', 'each'], read: ['topic', 'place'], ahead: ['spend', 'what', 'on', 'budget', 'get', 'get_on', 'pay_on', 'skip'], month: ['pay', 'everyday', 'save', 'extra', 'what', 'months'], known: ['about'],
};
const TOOL = { type: 'function', function: { name: 'ready', description: 'The question in full, its kind, and what to look up for it', parameters: { type: 'object', additionalProperties: false, required: ['meant', 'question', 'kind', 'looks', 'typed'], properties: {
  meant: text, question: text, kind: { type: 'string', enum: [...KINDS] }, looks: { type: 'array', maxItems: 3, items: { type: 'object', additionalProperties: false, required: ['look'], properties: { look: { type: 'string', enum: Object.keys(USES) }, ...FIELDS } } }, typed: { type: 'string', enum: [...langs.options] } } } } };

const asked = ({ heard, before, today, map }: PrepareRequest) => [calendar(today), ...map, ...(before ?? []).map((t) => `before: ${JSON.stringify(t)}`), `now: ${JSON.stringify(heard)}`].join('\n');
const flat = ({ looks, typed, ...out }: Shown['out']) => JSON.stringify({ ...out, looks: looks.map(({ name, args }) => ({ look: name, ...args })), typed });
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
  // What he said himself is no amount of theirs.
  const talk = { said: [request.heard, ...(request.before ?? []).flatMap((t) => [t.heard, t.means ?? ''])].join(' '), told: (request.before ?? []).map((t) => t.say).join(' '), next: request.map.join('\n').match(/next pay:? expected (\d{4}-\d\d-\d\d)/)?.[1], today: request.today, payees: request.map.filter((x) => x.startsWith('paid to: ')).flatMap((x) => x.slice(9).split(', ')), was: supposedIn(request.before?.at(-1)?.looked) };
  let best: Prepared | undefined;
  for (const id of ['a1', 'a2']) {
    const { tool_calls } = await sarvam.chat({ model, reasoning_effort: null, temperature: 0, max_tokens: 700, tools: [TOOL], tool_choice: { type: 'function', function: { name: 'ready' } }, messages }, deadline, { retry: '429', timeoutMs: TOTAL_MS });
    const written = tool_calls?.[0]?.function.arguments ?? '{}';
    const { prepared, wrong } = readReady(written, talk);
    best = prepared;
    if (!wrong.length || prepared.looks.length || Date.now() > deadline - 1_500) break;
    console.warn('prepare', wrong[0].slice(0, 80));
    messages.push({ role: 'assistant', content: null, tool_calls: [{ id, type: 'function', function: { name: 'ready', arguments: written } }] }, { role: 'tool', tool_call_id: id, content: `${wrong.join(' ')} Call ready again, with that put right.` });
  }
  return best!;
}

/** Something is only left out when they say so. */
const LEFT_OUT = /\b(?:without|except|exclud\w*|leav\w* (?:out|aside)|apart from|other than|besides|minus|not count\w*|don'?t|do not|no|nothing|zero|skip\w*|stop\w*)\b/i;
/** "Rent on the 3rd" says nothing of when their pay comes. */
const PAY_MOVES = /\b(?:late|later|delay\w*|early|earlier|instead|never|stops?|stopped|lose|losing|lost|without (?:my |any )?(?:next )?(?:pay|salary|income)|no (?:pay|salary|income)|(?:pay|salary|wages?|income|payday) (?:only |also )?(?:comes?|came|is|arrives?|gets?|does|doesn'?t|did|isn'?t|won'?t|will)|(?:get|got) paid)\b/i;
const wordsOf = (s: string) => s.toLowerCase().split(/[^\p{L}\p{M}\p{N}_]+/u).filter((w) => w.length > 2);
/** Misheard or misspelt, a name still begins the same or has most of its letters. */
const alike = (a: string, b: string) => a === b || (a.length > 3 && b.length > 3 && (a.slice(0, 4) === b.slice(0, 4) || a.includes(b) || b.includes(a) || (a[0] === b[0] && Math.abs(a.length - b.length) < 3 && [...new Set(a)].filter((x) => b.includes(x)).length >= new Set(a).size * 0.75)));
const BUYS = /\b(?:buy|afford|go|book|get|give|lend|send|take|pay for|fit|do) (?:it|that|this|the|a|an|on|him|her|them|to|person_\d+|for)\b/i;
/** Daily costs are no single extra. */
const DAILY = /\b(?:daily|everyday|day-to-day|living|household|running|regular) (?:costs?|expenses?|spending|needs|use)\b/i;
const EACH_MONTH = /₹? ?(\d{3,})\s*(?:(?:a|per|every|each) month|monthly)/i;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "By 3 January": the day until which it has to do. */
function dayIn(question: string, today: string): string | undefined {
  const x = /\b(?:by|before|until|till) (?:the )?(\d{1,2})(?:st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: (20\d\d))?/i.exec(question);
  if (!x) return undefined;
  const on = (year: number) => `${year}-${String(MONTHS.indexOf(x[2].toLowerCase()) + 1).padStart(2, '0')}-${x[1].padStart(2, '0')}`;
  const year = Number(x[3] ?? today.slice(0, 4));
  const it = on(year) > today || x[3] ? on(year) : on(year + 1);
  return it > today && !Number.isNaN(Date.parse(it)) ? it : undefined;
}
function supposedIn(looked: string | undefined): { spend?: unknown; what?: unknown } | undefined {
  try { return (JSON.parse(looked ?? '[]') as { look?: string; spend?: unknown; what?: unknown }[]).find((x) => x.look === 'ahead' && x.spend !== undefined); } catch { return undefined; }
}
const AMOUNTS = ['spend', 'get', 'pay', 'everyday', 'save', 'extra', 'above', 'below'];
const numbersOf = (s: string) => new Set([...(s.replace(/(?<=\d),(?=\d)/g, '').match(/\d+(?:\.\d+)?/g) ?? []).map(Number), ...saidIn(s).map((x) => x.value)]);
/** What is wrong with a look-up, once everything that may be left out and can't stand is out of it. An amount nobody said is made up. */
function fitting(name: Look['name'], args: Look['args'], said: ReadonlySet<number>): { args: Look['args']; problem?: string } {
  const kept = Object.fromEntries(Object.entries(args).filter(([k, v]) => !(AMOUNTS.includes(k) && !said.has(Number(v)))));
  if (kept.get === undefined) delete kept.get_on;
  for (;;) {
    const problem = argsProblem(name, kept);
    const one = problem && Object.keys(kept).find((k) => { const { [k]: _, ...rest } = kept; const then = argsProblem(name, rest); return !then || (then !== problem && !then.includes(`.${k} is required`)); });
    if (!one) return { args: kept, ...(problem && { problem }) };
    delete kept[one];
  }
}
function readReady(written: string, { payees, said, told, next, today, was }: { payees: string[]; said: string; told: string; today: string; /** The day their pay is expected. */ next?: string; /** What they supposed in the turn before. */ was?: { spend?: unknown; what?: unknown } }): { prepared: Prepared; wrong: string[] } {
  let raw: { question?: unknown; kind?: unknown; typed?: unknown; looks?: unknown };
  try { raw = JSON.parse(written) as typeof raw; } catch { return { prepared: { looks: [] }, wrong: ['Arguments must be a JSON object.'] }; }
  const question = typeof raw.question === 'string' ? raw.question.trim().split('\n')[0].slice(0, 400) : undefined;
  // "What should I do?" asks for advice, and nothing is done for it.
  const said_ = KINDS.find((k) => k === raw.kind);
  const kind = said_ === 'do' && /\bwhat (?:should|can|could|do|shall) (?:i|we) (?:do|pay)\b/i.test(question ?? '') ? (/\b(?:says?|said|claims?|owes?)\b/i.test(question ?? '') ? 'doubt' : 'afford') : said_;
  const [own, his] = [numbersOf(said), numbersOf(told)];
  const amounts = new Set([...own, ...[...numbersOf(question ?? '')].filter((n) => !his.has(n))]);
  const wrong: string[] = [];
  const looks = (Array.isArray(raw.looks) ? raw.looks as Record<string, unknown>[] : []).flatMap((x): Look[] => {
    const name = x.look as Look['name'];
    const uses = USES[name];
    if (!uses) { wrong.push(`There is no look "${String(name)}".`); return []; }
    // Every payee of the map at once is a guess at what belongs to it. Payments nobody could place are found by the thing's own name.
    if (name === 'find' && Array.isArray(x.of) && x.of.length > 4) { wrong.push('of has too many names. Give only what they said themselves, such as "wedding" or "trip".'); return []; }
    const args = Object.fromEntries(uses.flatMap((k) => (x[k] === undefined || x[k] === null || x[k] === '' || x[k] === 0 || (Array.isArray(x[k]) && !(x[k] as unknown[]).length) ? [] : [[k, x[k]]])));
    if (name === 'find' && Array.isArray(args.of) && question) {
      const words = wordsOf(`${said} ${question}`);
      const named = (args.of as unknown[]).filter((of) => !payees.includes(String(of)) || wordsOf(String(of)).some((w) => words.some((x) => alike(w, x))));
      if (named.length) args.of = named; else { wrong.push(`Nobody said ${(args.of as unknown[]).slice(0, 2).join(' or ')}. Put into of the thing itself that they name, such as "wedding" or "trip", or all.`); return []; }
    }
    const { args: fit, problem } = fitting(name, args, amounts);
    if (problem) wrong.push(`${problem}.`);
    return problem ? [] : [{ name, args: fit }];
  });
  const whole = `${said} ${question ?? ''}`;
  const one = [...saidIn(question ?? '')].filter((x) => x.money && x.value >= 100).map((x) => x.value);
  if (kind === 'afford' && !looks.some((x) => x.name === 'ahead' || x.name === 'month')) looks.unshift({ name: 'ahead', args: one.length === 1 && !/how (?:much|long)/i.test(question ?? '') ? { spend: one[0] } : {} });
  for (const { name, args } of [...looks]) {
    if (name === 'month' && args.extra && args.everyday === undefined && DAILY.test(question ?? '')) { args.everyday = args.extra; delete args.extra; }
    if (name === 'find' && args.without && !LEFT_OUT.test(whole)) delete args.without;
    if (name === 'ahead' && args.skip && !LEFT_OUT.test(whole)) delete args.skip;
    if (name !== 'ahead') continue;
    // Going on about the same thing, they don't say its price again.
    if (kind === 'afford' && args.spend === undefined && was && BUYS.test(question ?? '') && !/how (?:much|long)/i.test(question ?? '')) { args.spend = was.spend; if (was.what) args.what ??= was.what; }
    if (args.pay_on && !args.get && !PAY_MOVES.test(whole)) { if (args.pay_on !== 'never' && !args.on && args.pay_on !== next) args.on = args.pay_on; delete args.pay_on; }
    // Money from somebody else comes on its own day, and their pay stays where it is.
    if (args.get && args.pay_on && !args.get_on && !/\b(?:pay|salary)\b/i.test((question ?? '').replace(/\bpays?\b(?= me)/gi, ''))) { if (args.pay_on !== 'never') args.get_on = args.pay_on; delete args.pay_on; }
    // The price is in the question and in no look-up.
    const by = dayIn(question ?? '', today);
    if (by && by !== next && args.on === undefined && args.get === undefined && args.pay_on === undefined) args.on = by;
    const each = EACH_MONTH.exec((question ?? '').replace(/(?<=\d),(?=\d)/g, ''))?.[1];
    if (each && (args.spend === undefined || args.spend === Number(each)) && !looks.some((x) => x.name === 'month')) { looks.push({ name: 'month', args: /\b(?:rent|emi|fees?|instal\w*|subscription)\b/i.test(question ?? '') ? { extra: Number(each), what: 'it' } : { save: Number(each) } }); looks.splice(looks.findIndex((x) => x.args === args), 1); break; }
    const loose = one.filter((n) => !Object.values(args).includes(n));
    if (kind === 'afford' && !args.spend && loose.length === 1 && !/how much/i.test(question ?? '')) { args.spend = loose[0]; args.what ??= (question ?? '').replace(/[₹\d,?]/g, '').slice(0, 55).trim(); }
  }
  // Whoever names one thing asks about that thing, and everything else beside it only pulls the answer away.
  const names = looks.some((x) => x.name === 'find' && (x.args.of as string[]).some((of) => !(SORTS as readonly string[]).includes(of)));
  const always = (kind && !(names && kind === 'save') && skill(kind).always) || [];
  // One question supposes one thing, however many look-ups it was put into.
  for (const name of ['ahead', 'month'] as const) { const [first, ...more] = looks.filter((x) => x.name === name); for (const x of more) { Object.assign(first.args, x.args); looks.splice(looks.indexOf(x), 1); } }
  // What a kind always needs stands behind what was asked for, unless the same thing was asked for in more detail.
  const all = [...looks, ...always.filter((x) => !looks.some((y) => same(x, y) || (x.name === y.name && x.name !== 'read')))];
  const typed = langs.options.find((x) => x === raw.typed) as Lang | undefined;
  return { prepared: { ...(question && !/[ऀ-෿]/.test(question) && { question }), ...(kind && { kind }), ...(typed && { typed }), looks: all.filter((x, i) => all.findIndex((y) => same(x, y)) === i).slice(0, MOST_LOOKS) }, wrong };
}
