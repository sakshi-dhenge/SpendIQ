import { AXES, FORM_NAMES, readSpec } from './charts.ts';
import { asksMoney, NOT_MONEY } from './scope.ts';
import type { ToolName } from './types.ts';

type Schema = (
  | { type: 'object'; properties: Record<string, Schema>; required: string[]; additionalProperties: false }
  | { type: 'array'; items: Schema; minItems: number; maxItems: number }
  | { type: 'string'; enum?: string[]; maxLength?: number; format?: 'date' }
  | { type: 'number' | 'integer'; minimum: number; maximum: number }
  | { anyOf: Schema[] }
) & { description?: string };

const object = (properties: Record<string, Schema>, required = Object.keys(properties)): Schema =>
  ({ type: 'object', properties, required, additionalProperties: false });
const list = (items: Schema, maxItems: number, minItems = 1): Schema => ({ type: 'array', items, minItems, maxItems });
const words = (maxLength: number, description?: string): Schema => ({ type: 'string', maxLength, description });
const one = (...values: string[]): Schema => ({ type: 'string', enum: values });
const whole = (maximum: number, minimum = 1): Schema => ({ type: 'integer', minimum, maximum });
const date: Schema = { type: 'string', format: 'date' };
const period = one('today', 'yesterday', 'this_week', 'last_week', 'this_month', 'last_month', 'custom');
const budget = words(100, 'Budget id from the b line');
const names = list(words(100), 12);
const theirs: Schema = { ...names, description: 'Only the places they named. Leave out for everything, or for a whole budget' };
const money = whole(1_000_000_000);
const day = whole(31);
const title = words(60, 'One to five words in their language, no digits');
const chart: Schema = { ...object({
  as: one(...FORM_NAMES), by: one(...AXES), split: one(...AXES), against: one('last_month'), top: whole(12, 2), measure: one('count', 'average'), mark: words(40),
}, ['as']), description: 'How to draw the first result in show. The app fills in every number' };
const fact: Schema = { anyOf: [
  object({ key: one('worth'), subject: words(60), value: one('yes', 'no') }),
  object({ key: one('splits'), subject: budget, value: whole(100) }),
  object({ key: one('goal'), value: object({ name: words(60), amount: money, by: date }, ['name']) }),
  object({ key: one('payday'), value: { anyOf: [day, one('last')] } }),
  object({ key: one('bill'), subject: one('rent', 'emi', 'family', 'sip', 'insurance'), value: object({ amount: money, day }, ['amount']) }),
] };

const tool = (name: ToolName | 'answer', description: string, parameters: Schema) =>
  ({ type: 'function', function: { name, description, parameters } });

export const GROUPED = ['month', 'place', 'budget', 'day', 'weekday', 'account'] as const;
export const TOPICS = ['bank', 'cards', 'bills', 'pay', 'regular', 'budgets', 'goals', 'cut_back', 'loans', 'small_payments', 'best_card'] as const;
/** Stretches with a name. Any other is a month, "2026-11", or two days, "2026-11-03 to 2026-11-09". */
export const WHEN = ['today', 'yesterday', 'this_week', 'last_week', 'this_month', 'last_month', 'ever'] as const;
/** What a payment can be for when it is neither a budget nor somebody. */
export const SORTS = ['all', 'loans', 'investing', 'insurance', 'subscriptions', 'cash', 'refunds', 'money_in'] as const;

export const tools = [
  tool('find', 'Payments that were made: whose, when, how grouped. The result has the total, the count, the average, the largest, the month before beside it, each month or part, and the payments. One call for each person, place or stretch.\nEverything ever paid to Rohit: {"of":["Rohit"],"when":"ever"}. Why food went up: {"of":["food"],"when":"this_month","by":"place"}. Petrol month on month: {"of":["petrol"],"when":"ever","by":"month"}. Everything paid with a card in November: {"of":["all"],"when":"2026-11","account":"SBI card"}', object({
    of: { ...names, description: `A budget id, the name of a shop or person, a thing such as petrol, rent or coffee, or one of ${SORTS.join(', ')}. all is everything that was spent` },
    when: words(30, `${WHEN.join(', ')}, a month as 2026-11, or two days as 2026-11-03 to 2026-11-09`),
    without: { ...names, description: 'What to leave out, named as in of' },
    by: one(...GROUPED), account: words(40, 'Only what was paid from this bank or card'), above: money, below: money,
    days: one('weekdays', 'weekends'), time: one('morning', 'afternoon', 'evening', 'night'), each: { ...one('yes'), description: 'List every payment, when they ask for the payments themselves' },
  }, ['of', 'when'])),
  tool('read', 'How they stand now, one topic. bank: what is in it and what is free of it. cards: owed, bill, minimum, day. bills: late, due before the pay, due after. pay: the last and the next. regular: subscriptions, EMIs, rent, insurance, investing. budgets: each limit, spent and left. goals: saved, to go, pace. cut_back: what they could spend less on and what it keeps. loans: in what order to pay. small_payments. best_card: for a place.\n{"topic":"bank"}', object({ topic: one(...TOPICS), place: words(60, 'Only for best_card') }, ['topic'])),
  tool('ahead', 'Walks the days ahead with what they suppose: what is free, what is due and when, what the pay changes. For "can I buy, give or lend it", "will it last", "what if the pay is late", "after my salary", "what if I get 40,000". Give only what they said.\n{"spend":8000,"what":"trip","on":"2027-01-26"}. Pay late: {"pay_on":"2027-01-10"}. No pay at all: {"pay_on":"never"}', object({
    spend: { ...money, description: 'An amount they want to spend, give, lend or put in' }, what: words(60), on: { ...date, description: 'The day of it, when they named one' }, budget: words(100, 'The budget it clearly comes out of'),
    get: { ...money, description: 'Money they may get besides the pay' }, get_on: date, pay_on: words(10, 'Only when they suppose it: the day the pay comes instead, or never'), skip: { ...list(words(100), 6), description: 'What they say they would leave out: a budget by its id, or a SIP, a subscription or another monthly payment by its name' },
  }, [])),
  tool('month', 'Adds up one month with what they suppose: the pay, less what leaves by itself, less everyday spending, less anything else, and what stays. For a plan or a budget of a month, "how much can I save", "what if my rent goes up". Give only what they said, the rest is theirs as it is.\n{"everyday":20000}. {"pay":18000,"save":3000}. Food at 4,000 only: {"budget":"food","limit":4000}', object({
    pay: { ...money, description: 'Another pay than theirs' }, everyday: { ...money, description: 'What they want to live on instead of what is usual' }, save: { ...money, description: 'What they want to put aside' },
    extra: { ...money, description: 'One more cost in that month' }, what: words(60, 'What the extra is'), budget: words(100, 'A budget by its id, with limit: what it should be instead'), limit: money, months: { ...whole(60, 2), description: 'To see it over this many months' },
  }, [])),
  tool('calc', 'Your calculator, for every number that no result has. Write the steps of the sum as formulas, and each comes back worked out. In a formula: amounts from a result or from their words, + - * / ( ), s1 for what step one gave, min, max, round, ceil, floor, months_for(needed, monthly), and with a yearly rate they or a page gave: emi(amount, rate, months), sip(monthly, rate, months), grow(amount, rate, months), loan_left(emi, rate, months).\n{"steps":[{"what":"still to save","sum":"62000-20000"},{"what":"needed a month until March","sum":"s1/3"},{"what":"missing each month","sum":"s2-9800"}]}', object({
    steps: list(object({ what: words(80, 'What this number is, in a few words'), sum: words(200), unit: one('rupees', 'number', 'percent') }, ['what', 'sum']), 6),
  }, ['steps'])),
  tool('look', 'Read past payments, including what changed. Use status for what is left, shops for new prices.\nWhere did it go? {"as":"split","period":"this_month","by":"budget"}. Month on month on food? {"as":"months","period":"this_month","budget":"food"}. Typical ride? {"as":"total","names":["Rapido"],"period":"this_month","show":"average"}', object({
    as: one('total', 'split', 'versus', 'list', 'rows', 'months', 'repeats', 'odd', 'forecast'),
    period, from: date, to: date, budget, names: theirs, without: names, above: money, below: money, days: one('weekdays', 'weekends'),
    time: one('morning', 'afternoon', 'evening', 'night'), by: one('budget', 'place', 'day', 'weekday', 'hour', 'month'),
    than_period: { ...period, description: 'For versus. Omit comparison fields for the previous month up to the same day.' },
    than_from: date, than_to: date, than_names: names, than_budget: budget, order: one('largest', 'latest'),
    show: { ...one('count', 'average'), description: 'Omit to show total rupees' }, top: whole(10),
  }, ['as', 'period'])),
  tool('work_out', 'Calculate every derived number. Skip for a number already shown. Use only known inputs.\nSplit with three friends: {"what":"sum","sum":"{c1}/4","title":"Each share","unit":"rupees"}. What if I order half as much? {"what":"what_if","names":["Swiggy","Zomato"],"keep":"half","title":"Kept a month","unit":"rupees"}. ₹500 a month at 8% for a year? {"what":"sip","amount":500,"rate":8,"months":12,"title":"Projected value","unit":"rupees"}', object({
    what: one('sum', 'emi', 'loan_left', 'deposit', 'monthly_saving', 'months_to_goal', 'sip', 'inflation', 'what_if'),
    sum: words(120, 'Numbers, + - * / ( ) and {c1} for the first amount of result c1. Commas in long numbers: 5,00,000'),
    amount: { ...money, description: 'Principal for emi, deposit or inflation, EMI for loan_left, monthly contribution for sip, savings or goal, rupees more put by a month for what_if' },
    rate: { type: 'number', minimum: 0, maximum: 100, description: 'Yearly percent. Optional for savings or goal. For sip only use a rate they give' },
    months: { ...whole(1200), description: 'Term, or remaining EMIs for loan_left' },
    extra: { ...whole(1_000_000_000, 0), description: 'Prepayment for loan_left, already saved for monthly_saving, still needed for months_to_goal' },
    names: { ...names, description: 'For what_if: the shops or things it is about' }, budget,
    keep: { ...one('half', 'none'), description: 'For what_if: half as much of it, or none' },
    fewer: { ...whole(30), description: 'For what_if: this many fewer in a month' },
    title, unit: one('rupees', 'number', 'percent'),
  }, ['what', 'title', 'unit'])),
  tool('status', 'Read their money now. left: every budget. free: bank, what is extra, will it last till payday. next_month: pay against spending, part by part, for a plan. ways: what they could spend less on. small: what all their small payments add up to. loans: every EMI, the card and what is free, in the order to pay. goal: pace and what more would change. bills: regular payments to come. card: the bill. which_card: which of their cards gives most back at a place. Use look for past payments.\nFood left? {"of":"budget","budget":"food"}', object({
    of: one('left', 'budget', 'goal', 'bills', 'bank', 'card', 'free', 'next_month', 'which_card', 'saved', 'ways', 'small', 'loans', 'knows', 'did'), budget, place: words(60, 'For which_card: a shop, or groceries, food, shopping'),
  }, ['of'])),
  tool('known', 'Checked facts on cards, loans, UPI, fraud, saving, insurance, tax, refunds and rights, in plain English words. A head start: when nothing fits, answer in general or call web.\n{"about":"credit card minimum due"}', object({ about: words(120) })),
  tool('shops', 'Compare prices for a purchase they want. Never order or use for their past payments.\n{"kind":"groceries","items":[{"query":"milk","amount":500,"unit":"ml"},{"query":"eggs"}]}', object({
    kind: one('groceries', 'product', 'food'),
    items: list(object({ query: words(80, 'Product in lowercase English, no personal details'), size: words(12), colour: words(30),
      amount: whole(100_000), unit: one('g', 'ml', 'pc') }, ['query']), 5),
    limit: { ...money, description: 'Maximum rupees they specified' },
  }, ['kind', 'items'])),
  tool('web', 'Check a public money fact that can change: a rate, price, tax, offer, fund, rule or scam, and nothing else. Never send personal details, amounts, payees or their history.\n{"query":"RBI current repo rate India"}', object({ query: words(120) })),
  tool('do', 'Act in the app only on explicit intent. Never pay, order or send. Share, open and remind just prepare a tap.\n{"what":"plan","amount":800,"item":"shoes","budget":"shopping"}', object({
    what: one('log', 'plan', 'move', 'limit', 'goal', 'remember', 'quiet', 'remind', 'share', 'open', 'tell_me'),
    amount: money, item: words(100), budget, to_budget: budget, on: date, time: words(5, '24 hour time of a reminder, 18:00, only when they said one'), text: words(500), url: words(2048), fact,
  }, ['what'])),
  tool('answer', 'Finish alone once you can answer or need clarification. Never combine with another call.\n{"say":"Food has taken **₹2,400** so far, ₹800 more than by this day last month.\n\nMost of the rise is Swiggy.","show":["c1"],"draw":{"as":"steps"},"next":["Show my Swiggy orders"]}', object({
    say: words(1200, 'The whole answer, in short paragraphs. The first sentence is the answer. 20 to 60 words for a fact, at most 100'),
    show: { ...list(words(6), 3, 0), description: 'Result to draw as a chart under the words. One at most two, or [] when words are enough' },
    draw: chart,
    pick: object({ id: words(6), rows: list(whole(149, 0), 150), title }),
    next: { ...list(words(120), 3, 0), description: 'What they may tap to ask next, in their own words and language, short' }, told: list(fact, 8, 0),
  }, ['say', 'show'])),
];

// Walk only the shapes used above. The phone and server must agree even on a field buried in a basket or a remembered fact.
function problem(s: Schema, value: unknown, path: string): string | undefined {
  if ('anyOf' in s) return s.anyOf.some(x => !problem(x, value, path)) ? undefined : path + ' does not match an allowed value';
  if (s.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return path + ' must be an object';
    for (const k of s.required) if (!Object.hasOwn(value, k)) return path + '.' + k + ' is required';
    for (const [k, v] of Object.entries(value)) {
      if (!Object.hasOwn(s.properties, k)) return path + ' has an unexpected field. Allowed: ' + Object.keys(s.properties).join(', ');
      const error = problem(s.properties[k], v, path + '.' + k);
      if (error) return error;
    }
  } else if (s.type === 'array') {
    if (!Array.isArray(value) || value.length < s.minItems || value.length > s.maxItems) return path + ' needs ' + s.minItems + ' to ' + s.maxItems + ' items';
    for (let i = 0; i < value.length; i++) {
      const error = problem(s.items, value[i], path + '[' + i + ']');
      if (error) return error;
    }
  } else if (s.type === 'string') {
    if (typeof value !== 'string' || !value.trim() || value.length > (s.maxLength ?? 100)) return path + ' must be short, non-empty text';
    if (/@|\p{Nd}{6}/u.test(value)) return path + ' contains private details';
    if (s.enum && !s.enum.includes(value)) return path + ' must be ' + s.enum.join(' or ');
    if (s.format === 'date' && (!/^\d{4}-\d\d-\d\d$/.test(value) || !Number.isFinite(Date.parse(value))
      || new Date(value).toISOString().slice(0, 10) !== value)) return path + ' must be a real YYYY-MM-DD date';
  } else if (typeof value !== 'number' || !Number.isFinite(value) || (s.type === 'integer' && !Number.isInteger(value))
    || value < s.minimum || value > s.maximum) return path + ' must be a ' + s.type + ' from ' + s.minimum + ' to ' + s.maximum;
}

function validSum(expression: string) {
  const parts = expression.replace(/(?<=\d),(?=\d)/g, '').match(/\{c[1-9]\d*\}|\d+(?:\.\d+)?|[-+*/()]/g) ?? [];
  if (parts.length < 3 || parts.join('') !== expression.replace(/\s|(?<=\d),(?=\d)/g, '')) return false;
  let depth = 0;
  let operand = true;
  for (const part of parts) {
    if (operand && part === '(') depth++;
    else if (!operand && part === ')') { if (--depth < 0) return false; }
    else if (operand && /^[{\d]/.test(part)) operand = false;
    else if (!operand && /^[-+*/]$/.test(part)) operand = true;
    else return false;
  }
  return !operand && depth === 0;
}

/** Puts right what a model gets nearly right, so that a round isn't spent on it. The phone and the server both use it, and so agree on what was asked. */
/** Now and then the model ends a good answer and goes on with "।  ।  ।" until its room is used up. What came before that is the answer, when it ends a sentence. */
export const unlooped = (say: string) => say.replace(/([\s\S]{1,24}?)\1{5,}/gu, (all, unit: string, at: number, whole: string) => (/[।.!?]\**$/.test(`${whole.slice(0, at)}${unit}`.trimEnd()) ? unit : all)).replace(/([।.!?])(?:\s*[।.])+\s*$/u, '$1').trimEnd();
const grouped = (sum: string) => sum.replace(/(?<![\d,.])\d{6,8}(?!\d)/g, (n) => Number(n).toLocaleString('en-IN'));
export function mended(name: string, args: unknown): unknown {
  if (!args || typeof args !== 'object' || Array.isArray(args)) return args;
  const a = { ...args } as Record<string, unknown>;
  for (const k of Object.keys(a)) if (a[k] === null || a[k] === '' || (Array.isArray(a[k]) && !(a[k] as unknown[]).length && k !== 'show')) delete a[k];
  if (name === 'look') {
    if (!a.period && !(a.from && a.to)) a.period = 'this_month';
    else if (a.from && a.to) a.period = 'custom';
    if (typeof a.from === 'string' && typeof a.to === 'string' && a.from > a.to) [a.from, a.to] = [a.to, a.from];
    if (a.period !== 'custom') { delete a.from; delete a.to; }
    if (a.as !== 'versus') for (const k of Object.keys(a)) if (k.startsWith('than_')) delete a[k];
    if (a.as !== 'split') delete a.by;
    if (a.as !== 'list' && a.as !== 'rows') delete a.order;
  }
  if (name === 'status') {
    if (a.of === 'left' && a.budget) a.of = 'budget';
    if (a.of !== 'budget') delete a.budget;
    if (a.of !== 'which_card') delete a.place;
  }
  if (name === 'answer') { const draw = readSpec(a.draw); if (draw) a.draw = draw; else delete a.draw; }
  if (name === 'answer' && typeof a.say === 'string') a.say = unlooped(a.say);
  // "540000/12" is a year's pay by the month. With its commas it can't be taken for an account number, which is never let through.
  if (name === 'work_out' && typeof a.sum === 'string') a.sum = grouped(a.sum);
  if (name === 'calc' && Array.isArray(a.steps)) a.steps = a.steps.map((x: { sum?: unknown }) => (typeof x?.sum === 'string' ? { ...x, sum: grouped(x.sum) } : x));
  if (name === 'work_out' && a.what !== 'what_if') for (const k of ['names', 'budget', 'keep', 'fewer']) delete a[k];
  if (typeof a.title === 'string') a.title = a.title.replace(/[\p{N}₹{}]+/gu, '').trim().split(/\s+/).slice(0, 5).join(' ') || 'Result';
  return a;
}

/** The model is asked for 110. A little over is no reason to ask again. */
const MOST_WORDS = 130;
export function argsProblem(name: string, args: unknown): string | undefined {
  const spec = tools.find(t => t.function.name === name);
  if (!spec) return 'Unknown tool. Choose ' + tools.map(t => t.function.name).join(', ');
  const error = problem(spec.function.parameters, args, name);
  if (error) return error;
  const a = args as Record<string, unknown>;
  if (name === 'look') {
    for (const prefix of ['', 'than_']) {
      const [from, to] = [a[prefix + 'from'], a[prefix + 'to']];
      if (a[prefix + 'period'] === 'custom') {
        if (!from || !to || from > to) return prefix + 'period custom needs both dates, from through to';
      } else if (from || to) return 'Only a custom period takes dates';
    }
    if (a.as !== 'versus' && Object.keys(a).some(k => k.startsWith('than_'))) return 'Only versus takes comparison fields';
    if (a.as !== 'split' && a.by) return 'Only split takes by';
    if (a.as !== 'list' && a.as !== 'rows' && a.order) return 'Only list and rows take order';
  }
  if (name === 'work_out') {
    if (a.what !== 'what_if' && (a.names || a.budget || a.keep || a.fewer)) return 'Only what_if takes names, budget, keep and fewer';
    if (a.what === 'sum') {
      if (!a.sum || !validSum(a.sum as string)) return 'Use a sum like {c1}/4';
    } else if (a.what === 'what_if') {
      if ([a.keep, a.fewer, a.amount].filter((x) => x !== undefined).length !== 1) return 'Supply one of keep, fewer, or amount for rupees more a month';
      if (a.amount === undefined && !a.names && !a.budget) return 'Supply names or a budget id';
    } else {
      if (!a.amount || (a.what !== 'months_to_goal' && !a.months)) return 'Supply amount and term in months, except months_to_goal needs only amount';
      if (a.rate === undefined && ['emi', 'loan_left', 'deposit', 'sip', 'inflation'].includes(String(a.what))) return 'Supply the yearly rate';
    }
  }
  if (name === 'ahead' && a.pay_on && !/^(?:never|\d{4}-\d\d-\d\d)$/.test(String(a.pay_on))) return 'ahead.pay_on must be a date like 2027-01-10, or never';
  if (name === 'web' && /(?:person|payee|health)_\d+/i.test(String(a.query))) return 'Remove private tags from the search';
  if (name === 'web' && !asksMoney(String(a.query))) return NOT_MONEY;
  if (name === 'status' && a.of === 'budget' && !a.budget) return 'Supply the budget id';
  if (name === 'shops' && (a.items as object[]).some(i => ('amount' in i) !== ('unit' in i))) return 'Supply amount and unit together';
  if (name === 'do') {
    if (['log', 'plan', 'move', 'limit', 'tell_me'].includes(String(a.what)) && !a.amount) return 'Supply the amount';
    if ((a.what === 'tell_me' || a.what === 'limit') && !a.budget) return 'Supply the budget id';
    if (a.what === 'move' && (!a.budget || !a.to_budget || a.budget === a.to_budget)) return 'Supply different budget and to_budget ids';
    if (a.what === 'remember' && !a.fact) return 'Supply a fact';
    if (a.time && (a.what !== 'remind' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(a.time)))) return 'Give time only for remind, like 18:00';
    if (a.what === 'open' && !a.url) return 'Supply a page URL';
    if (a.url && !/^https:\/\/[^/\s]+/i.test(a.url as string)) return 'Use an HTTPS page';
  }
  const pick = a.pick as { id: string; title: string; rows: number[] } | undefined;
  const label = (a.title ?? pick?.title) as string | undefined;
  if (label && (/\p{N}|[₹{}]/u.test(label) || label.trim().split(/\s+/).length > 5)) return 'Use a title of one to five words without digits';
  if (pick && new Set(pick.rows).size !== pick.rows.length) return 'Pick each row once';
  if (name === 'answer') {
    const ids = a.show as string[];
    if ((a.say as string).trim().split(/\s+/).length > MOST_WORDS) return 'Shorten say to at most 110 words';
    if (new Set(ids).size !== ids.length || [...ids, ...(pick ? [pick.id] : [])].some(id => !/^c[1-9]\d*$/.test(id))) return 'Use distinct result ids like c1';
  }
}

export const checkArgs = (name: string, args: unknown) => !argsProblem(name, args);
