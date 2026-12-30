import { dayKey } from '../../core/money.ts';
import type { Lang } from '../../core/types.ts';
import { offeredAs } from '../../i18n/asks.ts';
import { budgetWords } from '../../i18n/words.ts';
import type { Form, Part, Supposed } from './form.ts';
import type { Kind } from './types.ts';

/**
 * The questions the app itself offers carry their form with them. Nothing has to be understood, so a tap is never misread, and the
 * answer is there a third of a second sooner.
 */
type P = Omit<Part, 'id'> & { id?: string };
const form = (meant: string, kind: Kind, how: string, parts: P[], more: { sum?: string; suppose?: Supposed } = {}): Form => ({ meant, goes_on: false, kind, how, parts: parts.map((p, i) => ({ id: `p${i + 1}`, ...p })), ...more });
const budgetOf = (inline: string) => Object.entries(budgetWords['en-IN']).find(([, c]) => c.inline === inline || c.on === `on ${inline}` || c.on === inline)?.[0];
const month = 'this_month';
type Made = (said: string[], today: string) => Form | undefined;
const READY: [RegExp, Made][] = [
  [/^How much is left this month\?$/, () => form('How much is left for me to spend this month?', 'fact', 'what is free until the pay, and what the budgets have left', [{ id: 'free', get: 'free' }, { id: 'budgets', get: 'budget_left' }])],
  [/^What (?:leaves my account|is due) next\?$/, () => form('What is the next payment that leaves my account?', 'fact', 'the first payment that is due', [{ get: 'due', give: 'first' }])],
  [/^(?:Where did I spend the most|Where did my money go)\?$/, () => form('What did most of my money go on this month?', 'why', 'this month\'s spending, by what it went for', [{ get: 'spent', when: month, by: 'budget' }])],
  [/^(?:Where could I save the most|How can (?:I|we) save more)\?$/, () => form('Where could I spend less, and what would that keep?', 'save', 'what they could cut, the largest first', [{ get: 'cut_back' }])],
  [/^How far is my (.+)\?$/, ([goal]) => form(`How far is my goal ${goal}?`, 'goal', 'what is saved for it and what is still to go', [{ id: 'saved', get: 'goal_saved', of: [goal] }, { id: 'to_go', get: 'goal_left', of: [goal] }])],
  [/^What can I carry into (.+)\?$/, ([next]) => form(`What stays free of this month's money for ${next}, with every bill and budget kept aside?`, 'fact', 'what is free until the pay', [{ get: 'free' }])],
  [/^Why is (.+) over\?$/, ([c]) => { const of = budgetOf(c); return of && form(`Why is my ${c} budget over this month?`, 'why', 'what is left of the budget, and what went from it by place', [{ id: 'left', get: 'budget_left', of: [of] }, { id: 'went', get: 'spent', of: [of], when: month, by: 'place' }]) || undefined; }],
  [/^When is my card bill due\?$/, () => form('When is my card bill due, and how much is it?', 'fact', 'the bill that waits and its day', [{ get: 'card_bill' }])],
  [/^Which subscriptions am I paying for\?$/, () => form('Which subscriptions am I paying for?', 'fact', 'every subscription with its amount', [{ get: 'regular', of: ['subscriptions'] }])],
  [/^Where did my (.+) money go this month\?$/, ([c]) => { const of = budgetOf(c); return of && form(`Where did my ${c} money go this month?`, 'why', 'this month by place', [{ get: 'spent', of: [of], when: month, by: 'place' }]) || undefined; }],
  [/^How can I spend less (.+)\?$/, ([c]) => { const of = budgetOf(c); return of && form(`How can I spend less ${c}?`, 'save', 'what they could cut there, and this month by place', [{ id: 'less', get: 'cut_back', of: [of] }, { id: 'went', get: 'spent', of: [of], when: month, by: 'place' }]) || undefined; }],
  [/^How does (.+) compare with last month\?$/, ([c], today) => {
    const of = budgetOf(c), [y, m, d] = today.split('-').map(Number), last = new Date(y, m - 2, 1), end = Math.min(d, new Date(y, m - 1, 0).getDate()), key = dayKey(last).slice(0, 8);
    return of && form(`Did I spend more on ${c} this month than in the same days of last month?`, 'fact', 'this month against the same days of last month', [{ id: 'now', get: 'spent', of: [of], when: month }, { id: 'before', get: 'spent', of: [of], when: `${key}01 to ${key}${String(end).padStart(2, '0')}` }], { sum: 'now - before' }) || undefined;
  }],
  [/^(?:How much did I spend on (.+) this month\?|(.+) पर इस महीने कितना गया\?|या महिन्यात (किराणा)वर किती खर्च झाला\?)$/, ([a, b, c]) => { const x = a ?? b ?? c, of = budgetOf(x) ?? ({ खाने: 'food', किराणा: 'groceries' } as Record<string, string>)[x] ?? x; return form(`How much did I spend on ${of} this month?`, 'fact', 'payments of this month', [{ get: 'spent', of: [of], when: month }]); }],
  [/^Can I order (\w+) for ₹(\d+)\?$/, ([what, n]) => form(`Can I order ${what} for ₹${n} now?`, 'afford', 'what the food budget and the free money have after it', [{ id: 'free', get: 'free' }, { id: 'food', get: 'budget_left', of: ['food'] }], { suppose: { spend: Number(n), what, budget: 'food' } })],
  [/^How much do I pay in EMIs every month\?$/, () => form('How much do I pay in EMIs every month?', 'fact', 'every EMI, and what they come to', [{ get: 'regular', of: ['loans'] }])],
  [/^What if we skipped (.+)\?$/, ([shop]) => form(`How much would we keep in a month and in a year without ${shop}?`, 'save', `an average month at ${shop}, twelve times`, [{ id: 'month', get: 'spent', of: [shop], when: 'ever', give: 'a_month' }], { sum: 'month * 12' })],
];
/** The form of a question the app offered, or nothing for whatever they typed or said themselves. */
export function readyForm(said: string, lang: Lang, now: Date): Form | undefined {
  const english = offeredAs(said.trim(), lang) ?? said.trim();
  for (const [is, made] of READY) { const m = is.exec(english); if (m) return made(m.slice(1), dayKey(now)); }
  return undefined;
}
