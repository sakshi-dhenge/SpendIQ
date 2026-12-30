import { formula, type Functions } from '../../core/formula.ts';
import { isThing, kindsSaid } from '../../core/things.ts';
import { saidIn } from './numbers.ts';
import type { Kind } from './types.ts';
import type { Lang } from '../../core/types.ts';

/**
 * A question as a form: which figures it takes, by the names in the catalogue, and what is done with them. Both sides read it by the
 * rules here. What can be put right without a guess is put right, and what can't is told in one line, so that it is written again.
 */
export type Get = 'spent' | 'received' | 'due' | 'regular' | 'bank' | 'free' | 'card_bill' | 'card_minimum' | 'card_paid' | 'card_new' | 'card_owed' | 'card_fees' | 'budget_limit' | 'budget_left' | 'goal_saved' | 'goal_target' | 'goal_left' | 'pay' | 'usual_month' | 'cut_back' | 'best_card' | 'rule' | 'web' | 'days' | 'months' | 'unknown';
export type Part = { id: string; get: Get; of?: string[]; without?: string[]; account?: string; when?: string; only?: 'everyday' | 'by_itself'; above?: number; below?: number; days?: 'weekdays' | 'weekends';
  give?: 'total' | 'count' | 'average' | 'largest' | 'smallest' | 'last' | 'first' | 'each' | 'a_month'; by?: 'budget' | 'place' | 'day' | 'month' | 'account' | 'weekday'; about?: string };
export type Supposed = { spend?: number; what?: string; on?: string; get?: number; get_on?: string; pay?: number; pay_on?: string; skip?: string[]; budget?: string; limit?: number; save?: number; everyday?: number };
export type Form = { meant: string; goes_on: boolean; kind: Kind; how: string; parts: Part[]; sum?: string; suppose?: Supposed; until?: string };
/** What is sent to have a question put into a form, and what comes back. */
export type FormAsk = { heard: string; today: string; list: string[]; before?: Told[] };
export type Formed = { form?: Form; /** Another way to read the question, when the second try came out differently. */ other?: Form; /** The language of words in English letters. */ typed?: Lang; /** What they said that isn't in the form, told so that he says it isn't counted. */ left?: string[] };
export type Told = { heard: string; form?: Partial<Form>; say: string };

const CARD: Get[] = ['card_bill', 'card_minimum', 'card_paid', 'card_new', 'card_owed', 'card_fees'], BUDGET: Get[] = ['budget_limit', 'budget_left'], GOAL: Get[] = ['goal_saved', 'goal_target', 'goal_left'], TOLD: Get[] = ['rule', 'web', 'unknown'];
/** The fields that say something in each kind of part. Any other was filled in because it was there. */
const FIELDS = (get: Get): (keyof Part)[] => get === 'spent' || get === 'received' ? ['of', 'without', 'account', 'when', 'only', 'above', 'below', 'days', 'give', 'by'] : get === 'due' ? ['of', 'when', 'without', 'give'] : get === 'regular' ? ['of', 'without', 'give']
  : TOLD.includes(get) ? ['about'] : CARD.includes(get) || get === 'bank' ? ['account', ...(get === 'card_fees' ? ['when' as const] : [])] : BUDGET.includes(get) || GOAL.includes(get) || get === 'best_card' || get === 'cut_back' ? ['of', ...(get === 'budget_left' ? ['when' as const] : [])] : get === 'pay' || get === 'days' || get === 'months' ? ['when'] : [];
const NAMED = ['all', 'rent', 'loans', 'subscriptions', 'investing', 'insurance', 'bills', 'people', 'fees', 'cash', 'pay', 'cabs', 'refunds'];
const DAYS = ['today', 'yesterday', 'this_week', 'last_week', 'this_month', 'last_month', 'ever', 'until_pay', 'next_month'];
const DAY = '\\d{4}-\\d\\d(?:-\\d\\d)?';
const WHEN = new RegExp(`^(?:${DAYS.join('|')}|${DAY}|${DAY} to (?:${DAY}|until_pay|today))$`);

/** What a sum may use besides ids and numbers. */
const DOES: Functions = { min: { takes: [1, 9], run: Math.min }, max: { takes: [1, 9], run: Math.max }, round: { takes: [1, 1], run: Math.round }, ceil: { takes: [1, 1], run: Math.ceil }, floor: { takes: [1, 1], run: Math.floor }, abs: { takes: [1, 1], run: Math.abs } };
export const workOut = (sum: string, values: ReadonlyMap<string, number>): number | undefined => formula(sum, values, DOES)?.value;
/**
 * Rupees and a share of something can't be added. With every amount twice as large, a right sum is twice as large, as large as before, or
 * four times, and the same again when they are doubled once more. "fund + fees / rent" is none of these.
 */
function adds(sum: string, parts: Part[]): boolean {
  const at = (by: number) => workOut(sum.replace(/(?<![\w.*/]\s*)(?<![\w.])\d+(?:\.\d+)?(?![\w.])/g, (n) => (Number(n) > 31 ? String(Number(n) * by) : n)), new Map(parts.map((p, i) => [p.id.toLowerCase(), p.give === 'count' || p.get === 'days' || p.get === 'months' ? 7 + i : (97 + 13 * i) * by])));
  const [one, two, four] = [at(1), at(2), at(4)];
  return !one || !two || !four || Math.abs(two / one - four / two) < 1e-6;
}

const flat = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function near(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 2) return false;
  const most = Math.max(a.length, b.length) > 6 ? 2 : 1, row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let was = row[0]++; for (let j = 1; j <= b.length; j++) { const next = Math.min(row[j] + 1, row[j - 1] + 1, was + Number(a[i - 1] !== b[j - 1])); was = row[j]; row[j] = next; } }
  return row[b.length] <= most;
}
/** Everything in the list that has a name, by what it is. */
export function namesOf(list: string[]) {
  const line = (key: string) => list.find((x) => x.startsWith(`${key}:`))?.slice(key.length + 2) ?? '';
  const names = (s: string) => s.split(/[,;] /).map((x) => x.trim()).filter((x) => x && !/^(?:none|nothing)/.test(x));
  const ids = (s: string) => names(s).map((x) => ({ id: x.replace(/ \(.*/, ''), name: /\((.*)\)/.exec(x)?.[1] ?? x }));
  return {
    banks: names(line('banks')), cards: line('cards').split('; ').filter((x) => x && x !== 'none seen').map((x) => ({ name: x.replace(/(?: \(|, ).*/, ''), kind: /\(([^)]*)\)/.exec(x)?.[1] })),
    budgets: ids(line('budgets')), kinds: ids(line('spent without a budget')),
    regular: line('every month by itself').split('; ').flatMap((g) => g.slice(g.indexOf(':') + 1).split(', ')).map((x) => x.replace(/ next \d.*$/, '').trim()).filter((x) => x && x !== 'nothing seen'),
    goals: line('goals').split('; ').map((x) => x.replace(/, by .*$/, '')).filter((x) => x && x !== 'none'), paid: list.filter((x) => x.startsWith('paid to: ')).flatMap((x) => x.slice(9).split(', ')),
  };
}
type Names = ReturnType<typeof namesOf>;
/** Generic words of a name say nothing about which one it is. */
const PLAIN = new Set('bank card account the credit debit goal money fees fund trip'.split(' '));
const own = (name: string) => flat(name).split(' ').filter((w) => w.length > 1 && !PLAIN.has(w));
const isIn = (name: string, text: string[]) => { const all = own(name); return (all.length ? all : flat(name).split(' ')).some((w) => text.some((t) => near(w, t))); };
const find = (said: string, among: string[]) => among.find((x) => flat(x) === flat(said)) ?? (among.filter((x) => own(said).length && own(said).every((w) => own(x).some((y) => near(w, y))))).sort((a, b) => a.length - b.length)[0];

const PAY = /\b(?:salary|income|stipend|wages?|job|offer|take[- ]?home|in[- ]hand|pay ?check|earn(?:s|ed|ings?)?)\b|\b(?:my|the|a|new|next|monthly) (?:\w+ )?pay\b|\bpay (?:is|of|comes|becomes|was|were)\b/i;
const NUMBER = 'one two three four five six seven eight nine ten'.split(' '), COUNTED = '(orders?|deliver(?:y|ies)|rides?|trips?|cabs?|meals?|visits?|coffees?|dinners?|lunch(?:es)?|times)';
const FEWER = new RegExp(`\\b(?:skip|skipped|skipping|drop|cancel|avoid|miss|cut)\\s+(?:just |only |out )?(\\d+|${NUMBER.join('|')})\\s+((?:[a-z]+\\s+){0,3}?)${COUNTED}\\b`, 'i'), LESS = new RegExp(`\\b(\\d+|${NUMBER.join('|')})\\s+((?:[a-z]+\\s+){0,2}?(?:fewer|less)\\s+(?:[a-z]+\\s+){0,2}?)${COUNTED}\\b`, 'i');
const NEW_GOAL = /\b(?:make|set|create|add|start|open)\b(?!\s+(?:aside|it aside))[^.?!]*\bgoal\b/i;
export type Checked = { form: Form; /** What has to be written again, and why. */ wrong: string[]; /** What the working then leaves out, in plain words. */ left: string[] };
/** `words` is what they said now and before, with what they were told: a bank, a card or an amount in the form comes from there. */
/** Six digits in a row are held back as a phone number may be, so large amounts travel as "1,00,000". */
const num = (x: unknown): number => Number(typeof x === 'string' ? x.replace(/[₹,\s]/g, '') : x);
export function checkForm(raw: Partial<Form>, { heard, list, before = [], today }: { heard: string; list: string[]; before?: Told[]; today: string }): Checked {
  const wrong: string[] = [], left: string[] = [], names: Names = namesOf(list);
  const meant = String(raw.meant ?? heard).trim().slice(0, 400), goes_on = raw.goes_on === true && before.length > 0;
  const earlier = goes_on ? before.flatMap((t) => [t.heard, t.say, JSON.stringify(t.form ?? {})]).join(' ') : '';
  const latin = !/[^\u0000-\u024f\u2000-\u20cf]/.test(heard), text = flat(`${heard} ${earlier}${latin ? '' : ` ${meant}`}`).split(' ');
  const amounts = new Set(saidIn(`${heard} ${latin ? '' : meant} ${earlier}`.replace(/[_"]/g, ' ')).map((x) => x.value));
  const isSaid = (n: number) => amounts.has(n);
  // What they suppose about their pay or their limits is theirs to say. An amount he told them, such as a bill, is none of it.
  const theirs = new Set(saidIn([heard, latin ? '' : meant, ...(goes_on ? before.flatMap((t) => [t.heard, JSON.stringify(t.form?.suppose ?? {})]) : [])].join(' ').replace(/[_"]/g, ' ')).map((x) => x.value));
  const account = (said: string, among: { name: string; kind?: string }[]) => among.find((a) => flat(a.name) === flat(said.replace(/ \(.*/, ''))) ?? among.find((a) => isIn(a.name, flat(said).split(' ')) || (a.kind && isIn(a.kind, flat(said).split(' '))));
  /** What a part is about: the name it has in the list, the word for a thing, or their own word for what nothing here is called. */
  const about = (said: string, get: Get): string | undefined => {
    const s = String(said).trim(); if (!s) return undefined;
    if (GOAL.includes(get)) return find(s, names.goals);
    const budget = [...names.budgets, ...names.kinds].find((b) => flat(b.id) === flat(s) || flat(b.name) === flat(s))?.id;
    if (BUDGET.includes(get)) return budget ?? names.budgets.find((b) => near(flat(b.id), flat(s)) || near(flat(b.name), flat(s)))?.id;
    if (budget || NAMED.includes(flat(s))) return budget ?? flat(s);
    const listed = find(s, [...names.regular, ...names.paid]);
    return listed ?? (isThing(flat(s)) || kindsSaid(flat(s)).length || flat(s).split(' ').some((w) => text.some((t) => near(w, t))) || (!latin && flat(meant).includes(flat(s))) ? s : undefined);
  };
  let coming: Supposed | undefined;
  const parts: Part[] = [], same = new Map<string, string>(), renamed = new Map<string, string>();
  for (const x of Array.isArray(raw.parts) ? raw.parts : []) {
    if (!x?.get) continue;
    const id = String(x.id ?? x.get).replace(/\W+/g, '_').replace(/^(?=\d)/, 'n').replace(/^(?:min|max|round|ceil|floor|abs)$/, '$&_');
    renamed.set(String(x.id), id);
    const p = Object.fromEntries(Object.entries(x).filter(([k, v]) => k === 'get' || (FIELDS(x.get).includes(k as keyof Part) && v !== null && v !== '' && !(Array.isArray(v) && !v.length)))) as Part;
    if (p.account !== undefined) {
      const cards = CARD.includes(p.get), a = account(p.account, cards ? names.cards : p.get === 'bank' ? names.banks.map((name) => ({ name })) : [...names.banks.map((name) => ({ name })), ...names.cards]);
      const said = a && (isIn(a.name, text) || (a.kind && isIn(a.kind, text)));
      // Nobody named it, so it is about all of them.
      if (said) p.account = a.name; else { const theirs = [...names.cards.map((c) => c.name), ...names.banks].filter((n) => own(n).length && isIn(n, text)); if (theirs.length === 1 && cards && names.cards.some((c) => c.name === theirs[0])) p.account = theirs[0]; else delete p.account; }
    }
    for (const k of ['of', 'without'] as const) if (p[k]) {
      if (GOAL.includes(p.get) && !names.goals.length) { delete p[k]; continue; }
      const all = [p[k]].flat().map((s) => ({ s, is: about(s as string, p.get) })), missing = all.filter((y) => !y.is).map((y) => y.s);
      if (missing.length) wrong.push(`${missing.join(', ')}: nobody said that and it isn't in the list${GOAL.includes(p.get) ? `. The goals are ${names.goals.join(', ') || 'none'}` : BUDGET.includes(p.get) ? `. The budgets are ${names.budgets.map((b) => b.id).join(', ') || 'none'}` : ''}.`);
      p[k] = [...new Set(all.flatMap((y) => y.is ?? []))];
      // Without the only name it had, it would be about everything, which nobody asked.
      if (k === 'of' && missing.length && !p.of!.length) { const what = missing.join(', '); for (const f of Object.keys(p)) if (f !== 'id') delete p[f as keyof Part]; Object.assign(p, { get: 'unknown', about: GOAL.includes(x.get) ? `a goal called ${what}` : BUDGET.includes(x.get) ? `a budget for ${what}` : what }); break; }
      // A row of shops that nobody named stands for a kind of spending, and what belongs to it is known here and not to him.
      const own_ = (p.get !== 'spent' ? [] : p[k]!).filter((n) => names.paid.includes(n) && !names.regular.includes(n) && !/^(?:person|payee)_/.test(n) && !isIn(n, text) && !flat(meant).includes(flat(n)));
      if (own_.length > 1) wrong.push(`Nobody named ${own_.join(', ')}. A kind of spending is written in their own word, such as eating out or food delivery, or by its id: ${[...names.budgets, ...names.kinds].map((b) => (flat(b.name) === flat(b.id) ? b.id : `${b.id} (${b.name})`)).join(', ')}.`);
      if (missing.length) left.push(k === 'without' ? `${missing.join(', ')} couldn't be left out, so it is still counted.` : `${missing.join(', ')} isn't counted, because no payment has that name.`);
      if (!p[k]!.length || String(p[k]) === 'all') delete p[k];
    }
    for (const k of ['above', 'below'] as const) if (p[k] !== undefined) { const n = num(p[k]); if (isSaid(n)) p[k] = n; else delete p[k]; }
    if (p.when !== undefined) {
      const w = String(p.when).trim().replace(/\s+(?:to|until|–|-)\s+(?=\d)/, ' to ');
      if (!WHEN.test(w)) { wrong.push(`when "${p.when}" is none of the ways to write it.`); delete p.when; } else p.when = w;
      // A payment they ask about without a day may be from any day, and a day that only the form put in hides it.
      if (p.get === 'spent' && (p.when === 'today' || p.when === today) && !/\b(?:today|tonight|now|so far|this (?:morning|evening|afternoon))\b/i.test(meant)) p.when = p.of ? 'ever' : 'this_month';
      const from = /^\d{4}-\d\d(?:-\d\d)?/.exec(p.when ?? '')?.[0];
      if ((p.get === 'spent' || p.get === 'received') && from && from > today.slice(0, from.length)) {
        const said = p.get === 'received' ? saidIn(heard).map((y) => y.value).find((n) => n >= 100) : undefined;
        if (said) { coming = { get: said, ...(from.length === 10 && { get_on: from }) }; continue; }
        if (p.get === 'spent') { p.get = 'due'; for (const k of Object.keys(p)) if (!['id', 'get', 'of', 'when', 'without'].includes(k)) delete p[k as keyof Part]; } else { p.get = 'pay'; delete p.of; delete p.when; }
      }
    }
    // Some days of one month have no monthly average, and the payments of those days say more.
    if (p.give === 'a_month' && /^(\d{4}-\d\d)(?:-\d\d)?(?: to \1-\d\d)?$/.test(p.when ?? '')) delete p.give;
    // "Where did the most go?" is about a place and all that went there, and not about one payment.
    if (p.get === 'spent' && p.give === 'largest' && !p.by && /\b(?:which|what|where)\b.*\b(?:shops?|stores?|places?|apps?|merchants?|where)\b.*\bmost\b|\bwhere\b.*\bmost\b/i.test(meant)) { delete p.give; p.by = 'place'; }
    // The same for days and months: one large payment isn't the day that cost the most.
    const span = p.get === 'spent' && (p.give === 'largest' || !p.by) ? /\b(?:which|what)\s+(day of the week|weekday|days?|dates?|months?)\b.*\b(?:most|highest|largest|biggest)\b/i.exec(meant)?.[1]?.toLowerCase() : undefined;
    if (span) { delete p.give; p.by = /week/.test(span) ? 'weekday' : span.startsWith('month') ? 'month' : 'day'; }
    // Without a time of theirs, days are the days of this month, as on the calendar.
    if (p.get === 'spent' && p.by === 'day' && !p.of && !goes_on && !/\d|\b(?:ever|since|past|last|all|weeks?|months?|years?|in [a-z]+)\b/i.test(latin ? heard : meant)) p.when = 'this_month';
    // Somebody who is paid every month by name is a regular payment, whoever it is.
    if (p.get === 'spent' && p.only === 'by_itself' && p.of?.length && p.of.every((n) => names.regular.includes(n)) && !(p.when && /\d/.test(p.when))) { p.get = 'regular'; delete p.only; delete p.when; delete p.by; if (p.give !== 'each') delete p.give; }
    if (p.only && p.of?.some((n) => names.paid.includes(n))) delete p.only;
    const key = JSON.stringify(Object.entries(p).filter(([k]) => k !== 'id').sort(([a], [b]) => (a < b ? -1 : 1)));
    const twin = same.get(key);
    if (twin) { renamed.set(String(x.id), twin); continue; }
    same.set(key, id); parts.push({ ...p, id });
  }
  // Who somebody is or what a payment was for isn't known, but what was paid to them is, and that is most of the answer.
  for (const p of parts.filter((x) => x.get === 'unknown')) {
    const about_ = flat(`${p.about} ${heard}`), who = names.paid.filter((n) => own(n).length && about_.includes(flat(n)) && !parts.some((x) => x.of?.includes(n)));
    if (who.length && who.length < 3) parts.push({ id: `paid_${parts.length}`, get: 'spent', of: who, when: 'ever', give: 'last' });
  }
  for (const p of parts) if (p.get === 'spent' && p.of && !parts.some((x) => x.get.startsWith('goal_'))) p.of = p.of.map((x) => (names.goals.includes(x) && !names.paid.includes(x) && own(x).length ? own(x)[0] : x));
  // "How much can I spend on travel?" is about that budget, and not about all that is free.
  const free_ = parts.find((p) => p.get === 'free'), named = free_ && raw.suppose?.spend === undefined ? names.budgets.filter((b) => [b.id, b.name].some((n) => own(n).length && own(n).every((w) => flat(heard).split(' ').includes(w)))) : [];
  if (free_ && named.length && /\bspend\b/i.test(meant) && !parts.some((p) => p !== free_ && p.get !== 'days')) { free_.get = 'budget_left'; free_.of = named.map((b) => b.id); }
  // "Four orders fewer" keeps four times what one of them costs, and not all that goes there in a month.
  const fewer = FEWER.exec(meant) ?? LESS.exec(meant), many = fewer && (/^\d+$/.test(fewer[1]) ? Number(fewer[1]) : NUMBER.indexOf(fewer[1].toLowerCase()) + 1);
  if (many && many <= 31) {
    const budget_ = names.budgets.find((b) => [b.id, b.name].some((n) => flat(fewer[2]).split(' ').includes(flat(n)))), spent_ = parts.filter((p) => p.get === 'spent');
    let of = [...new Set(spent_.flatMap((p) => p.of ?? []))]; if (!of.length && budget_) of = [budget_.id]; if (!of.length) of = (raw.suppose?.skip ?? []).flatMap((x) => about(String(x), 'spent') ?? []);
    if (/^(?:order|deliver)/i.test(fewer[3]) && String(of) === 'food' && names.paid.some((n) => /^(?:swiggy|zomato|eatsure)$/i.test(n))) of = ['food delivery'];
    const weeks = /\b(?:a|per|each|every) week\b|\bweekly\b/i.test(meant) ? /\b(\d+) weeks\b/i.exec(meant)?.[1] ?? '4' : undefined;
    if (of.length) { parts.splice(0, parts.length, { id: 'one_of_them', get: 'spent', of, when: 'ever', give: 'average' }); raw = { ...raw, kind: 'save', sum: ['one_of_them', ...[many, Number(weeks ?? 1)].filter((n) => n !== 1)].join(' * '), suppose: undefined }; }
  }
  let sum = typeof raw.sum === 'string' && raw.sum.trim() ? raw.sum.replace(/[₹{}]/g, '').replace(/[×x](?=\s*[\d(])/g, '*').replace(/÷/g, '/').replace(/(?<=\d),(?=\d)/g, '').replace(/^\s*[\w ]+=(?!=)/, '').trim() : undefined;
  // What is saved for a goal is in the bank already, so the two are never added.
  const [bank_, goal_] = [parts.find((p) => p.get === 'bank'), parts.find((p) => p.get === 'goal_saved')];
  if (sum && bank_ && goal_) sum = sum.replace(new RegExp(`\\b(${bank_.id})\\s*\\+\\s*${goal_.id}\\b|\\b${goal_.id}\\s*\\+\\s*(${bank_.id})\\b`, 'g'), '$1$2').replace(/\((\w+)\)/g, '$1');
  // "All less the rent, by the day" shares out what is left, and not the rent alone.
  const byDay = sum && /\b(?:per|a|each|every) day\b|\bdaily\b/i.test(meant) && /^([^()*/]+[-+][^()*/]+)\/\s*(\w+)$/.exec(sum); if (byDay) sum = `(${byDay[1].trim()}) / ${byDay[2]}`;
  // "60,000 by the end of June, how much a month?" names its own target, and no goal has to be there for it.
  const target = num(raw.suppose?.save ?? NaN), goal_part = parts.find((p) => p.get === 'goal_target' || p.get === 'goal_left');
  if (sum && goal_part && isSaid(target) && target >= 1000 && !parts.some((p) => p.get === 'goal_saved') && new RegExp(`^\\W*${goal_part.id}\\W*/\\W*(\\w+)\\W*$`).test(sum) && parts.some((p) => p.get === 'months' && new RegExp(`/\\W*${p.id}\\b`).test(sum!)) && !names.goals.some((g) => isIn(g, flat(meant).split(' ')))) {
    sum = sum.replace(new RegExp(`\\b${goal_part.id}\\b`), String(target)); parts.splice(parts.indexOf(goal_part), 1); raw = { ...raw, suppose: { ...raw.suppose, save: undefined } };
  }
  // A month that isn't over is shared by the days that are, and nobody said 30.
  const over = sum && /\/\s*(2[89]|3[01])\s*\)?$/.exec(sum); if (over && !isSaid(Number(over[1])) && parts.some((p) => p.get === 'spent' && (!p.when || p.when === 'this_month' || p.when.startsWith(today.slice(0, 7))))) { parts.push({ id: 'days_so_far', get: 'days', when: 'this_month' }); sum = sum!.replace(/(2[89]|3[01])(\s*\)?)$/, 'days_so_far$2'); }
  // All banks together have each of them in it.
  const banks = parts.filter((p) => p.get === 'bank'), whole_ = banks.find((p) => !p.account);
  if (sum && whole_) for (const p of banks) if (p.account) sum = sum.replace(new RegExp(`\\b${p.id}\\s*\\+\\s*(?=${whole_.id}\\b)|(?<=\\b${whole_.id})\\s*\\+\\s*${p.id}\\b`, 'g'), '');
  // What they want to spend is taken from what is left, whichever way it was written.
  const put = sum && /^(\w+)\s*\+\s*(\d+)$/.exec(sum);
  if (put && raw.kind === 'afford' && parts.some((p) => p.id === put[1] && ['budget_left', 'free', 'bank'].includes(p.get)) && !/\b(?:get|gets|receive|bonus|refund|extra|more|raise[ds]?|add|adds|comes?|given|gives?|back)\b/i.test(meant)) sum = `${put[1]} - ${put[2]}`;
  if (sum && (parts.some((p) => p.id === sum) || /^[\d.]+$/.test(sum))) sum = undefined;
  // A bill that was paid is another bill than the one that waits, and what a month leaves is no part of what is free today.
  const pair = sum && /^(\w+)\s*-\s*(\w+)$/.exec(sum)?.slice(1).map((id) => parts.find((p) => p.id === id)?.get).sort().join();
  if (pair && ['card_bill,card_paid', 'free,usual_month'].includes(pair)) sum = undefined;
  // What is free has the bills, the budgets and the goals taken off already.
  const free = parts.find((p) => p.get === 'free'), less = sum && free && new RegExp(`^${free.id}((?:\\s*-\\s*[A-Za-z_]\\w*)+)$`).exec(sum.replace(/[()]/g, ''))?.[1].split('-').map((x) => x.trim()).filter(Boolean);
  if (sum && free && /^\w+\s*-\s*\d+$/.test(sum.trim()) && Number(/\d+$/.exec(sum.trim())![0]) > 31) { const n = Number(/\d+$/.exec(sum.trim())![0]); if ([raw.suppose?.spend, raw.suppose?.limit].some((x) => num(x) === n)) sum = undefined; }
  if (sum && free && less) { const kept = less.filter((id) => !['regular', 'due', 'card_bill', 'card_minimum', 'card_owed', 'budget_left', 'budget_limit'].includes(parts.find((p) => p.id === id)?.get ?? '')); sum = kept.length ? [free.id, ...kept].join(' - ') : undefined; }
  // What is due on some days has the rent, the EMIs and the card bill of those days in it.
  const due = parts.find((p) => p.get === 'due' && !p.of);
  if (sum && due && new RegExp(`-\\s*${due.id}\\b`).test(sum)) for (const p of parts) if (['regular', 'card_bill', 'card_minimum'].includes(p.get)) sum = sum.replace(new RegExp(`\\s*-\\s*${p.id}\\b`), '');
  // "Is the pay enough for the rent and an 8,000 phone?" names all of the sum.
  const cost = num(raw.suppose?.spend), wage = parts.find((p) => p.get === 'pay'), bills_ = parts.filter((p) => ['regular', 'due', 'card_bill'].includes(p.get));
  if (!sum && raw.kind === 'afford' && wage && bills_.length && parts.length === bills_.length + 1 && isSaid(cost)) sum = [wage.id, ...bills_.map((p) => p.id), cost].join(' - ');
  if (sum) {
    const none = parts.filter((p) => TOLD.includes(p.get) && new RegExp(`\\b${p.id}\\b`).test(sum!)).map((p) => p.id);
    if (none.length) wrong.push(`${none.join(', ')} has no figure, so it can't be in sum.`);
    for (const [was, id] of [...renamed].sort((a, b) => b[0].length - a[0].length)) if (was !== id && was) sum = sum.replace(new RegExp(`(?<![\\w])${was.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w])`, 'g'), id);
    // The same figure under two ids was meant once.
    for (const id of new Set(same.values())) if ([...renamed.values()].filter((v) => v === id).length > 1) { let seen = false; sum = sum.replace(new RegExp(`(\\s*[-+]\\s*)?\\b${id}\\b`, 'g'), (all) => (seen ? '' : ((seen = true), all))); }
    const ids = [...sum.matchAll(/[A-Za-z_]\w*/g)].map((m) => m[0]).filter((w) => !['min', 'max', 'round', 'ceil', 'floor', 'abs'].includes(w)), lost = [...new Set(ids.filter((w) => !parts.some((p) => p.id === w)))];
    // A figure that needs no more than its own name was only left out of the parts.
    for (const w of [...lost]) if (['pay', 'bank', 'free', 'days', 'card_bill', 'card_minimum', 'card_owed', 'card_new'].includes(w)) { parts.push({ id: w, get: w as Get }); lost.splice(lost.indexOf(w), 1); }
    if (lost.length) wrong.push(`sum uses ${lost.join(', ')}, and no part has that id.`);
    else if (workOut(sum, new Map(parts.map((p, i) => [p.id.toLowerCase(), 97 + 13 * i]))) === undefined) wrong.push(`sum "${sum}" can't be worked out. Use only ids, numbers, + - * / and brackets.`);
    else if (/[*/]\s*1(?![\d.])/.test(sum)) wrong.push('Dividing by 1 changes nothing. For an amount a day, the days until the pay are a part: get days.');
    else if (!adds(sum, parts)) wrong.push(`sum "${sum}" adds rupees to a number that isn't rupees. Put brackets where they belong.`);
    const made = (sum.replace(/[A-Za-z_]\w*/g, ' ').match(/\d+(?:\.\d+)?/g) ?? []).map(Number).filter((n) => n > 31 && ![100, 365, 360, 52].includes(n) && !isSaid(n));
    if (made.length) wrong.push(`Nobody said ${made.join(' or ')}. A figure of theirs is a part, and not a number in sum.`);
  }
  const given = { ...raw.suppose, ...coming } as Supposed, suppose: Supposed = {};
  for (const k of ['spend', 'get', 'pay', 'limit', 'save', 'everyday'] as const) { const n = num(given[k]); if (given[k] !== undefined && n > 1 && isSaid(n) && (k === 'spend' || k === 'save' || k === 'get' || theirs.has(n))) suppose[k] = n; }
  if (suppose.spend !== undefined && given.what) suppose.what = String(given.what).slice(0, 60);
  for (const [k, needs] of [['on', suppose.spend], ['get_on', suppose.get], ['pay_on', true]] as const) if (needs && given[k] && /^\d{4}-\d\d-\d\d$/.test(String(given[k])) && String(given[k]) >= today) suppose[k] = String(given[k]);
  if (given.pay_on === 'never') suppose.pay_on = 'never';
  // Their pay on the day it is expected anyway supposes nothing.
  if (suppose.pay_on && suppose.pay === undefined && list.some((x) => x.startsWith('pay:') && x.includes(suppose.pay_on!))) delete suppose.pay_on;
  if (suppose.limit !== undefined) { const b = given.budget && about(String(given.budget), 'budget_limit'); if (b) suppose.budget = b; else { if (suppose.pay === undefined && PAY.test(meant)) suppose.pay = suppose.limit; delete suppose.limit; } }
  // What is bought, lent or given is spent. Only what stays theirs is kept aside.
  if (raw.kind === 'afford' && suppose.spend === undefined && suppose.save !== undefined && /\b(?:buy|lend|give|order|book|purchase|gift|treat)\b/i.test(meant) && saidIn(meant).at(-1)?.value === suppose.save) { suppose.spend = suppose.save; delete suppose.save; }
  if (suppose.pay !== undefined && !PAY.test(meant)) delete suppose.pay;
  // Only what they said they would leave out.
  if (Array.isArray(given.skip)) { const mean = flat(`${meant} ${heard}`).split(' '), s = given.skip.map(String).filter((y) => !/\d{4}/.test(y) && ([...own(y), ...flat([...names.budgets, ...names.kinds].find((b) => b.id === y)?.name ?? '').split(' ')].some((w) => w && mean.some((t) => near(w, t)))) ).slice(0, 6).flatMap((y) => about(y, 'spent') ?? []); if (s.length) suppose.skip = [...new Set(s)]; }
  // A thing bought on a day has to be lived with until the pay after it, so that day itself is no end.
  // Left out of payments that were made is another question than leaving it out from now on.
  const past = parts.filter((p) => p.get === 'spent' && p.give !== 'count');
  if (suppose.skip && past.length && !parts.some((p) => ['free', 'usual_month', 'cut_back'].includes(p.get))) { for (const p of past) if (!p.of?.some((x) => suppose.skip!.includes(x))) p.without = [...new Set([...(p.without ?? []), ...suppose.skip])]; delete suppose.skip; }
  // What stands after "without" is left out of every part, when he forgot it.
  const leaves = /\b(?:without|excluding|leaving out|leave out|except(?: for)?|apart from|besides)\s+(?:just |only |the |my |any |an? |extra )*([^,.?]+?)(?=\s+(?:in|from|for|on|this|last|and|of|during)\b|[,.?]|$)/i.exec(meant)?.[1], gone = leaves && about(leaves, 'spent');
  if (gone && gone !== 'all' && past.length && !suppose.skip && parts.every((p) => p.get === 'spent' && !p.without && !p.only && !p.of?.includes(gone))) for (const p of past) p.without = [gone];
  if (/\b(?:without|excluding|leaving out|leave out|except|apart from|besides)\b/i.test(meant) && past.length && !suppose.skip && parts.every((p) => p.get === 'spent' && !p.without && !p.only)) { wrong.push('meant leaves something out, and no part of spent has it in without.'); left.push('What they want left out is still counted.'); }
  // A month they imagine has its own answer, and what is free today is no part of it.
  if (!sum && (suppose.pay || suppose.everyday) && !suppose.spend && ['plan', 'afford', 'goal'].includes(raw.kind ?? '') && parts.every((p) => ['usual_month', 'free', 'budget_left', 'pay', 'regular'].includes(p.get)) && !parts.some((p) => p.get === 'usual_month')) parts.unshift({ id: 'the_month', get: 'usual_month' });
  if (!sum && (suppose.pay || suppose.everyday) && !suppose.spend && parts.some((p) => p.get === 'usual_month')) for (let i = parts.length - 1; i >= 0; i--) if (parts[i].get === 'free' || (parts[i].get === 'budget_left' && !suppose.budget)) parts.splice(i, 1);
  // A goal they want made is something to do, and its amount is no money for a goal they have already.
  if (NEW_GOAL.test(meant) && !names.goals.some((g) => isIn(g, flat(meant).split(' ')))) { raw = { ...raw, kind: 'do' }; sum = undefined; for (const k of Object.keys(suppose)) delete suppose[k as keyof Supposed]; parts.splice(0, parts.length, { id: 'goals', get: 'goal_saved' }); }
  const until = typeof raw.until === 'string' && (raw.until === 'pay' || (/^\d{4}-\d\d-\d\d$/.test(raw.until) && raw.until > today && raw.until !== suppose.on && !list.some((x) => x.startsWith('pay:') && x.includes(raw.until!)))) ? raw.until : undefined;
  if (raw.kind === 'other' && !parts.length && /\b(?:goals?|saving (?:up )?for)\b/i.test(meant)) parts.push({ id: 'goal', get: 'goal_left' });
  // Nothing here can be helped with is no question about a figure of theirs.
  const kind = raw.kind === 'other' && parts.some((p) => !['unknown', 'web', 'rule'].includes(p.get)) ? 'fact' : raw.kind ?? 'fact';
  const form: Form = { meant, goes_on, kind, how: String(raw.how ?? '').slice(0, 200), parts, ...(sum && { sum }), ...(Object.keys(suppose).length && { suppose }), ...(until && { until }) };
  // Whoever names a shop or a card asks about that one, and an amount they say has a place in the working.
  const whole = flat(JSON.stringify([parts, suppose])), wants = !['chat', 'other', 'learn', 'fraud', 'stolen', 'feeling', 'invest', 'do', 'cannot'].includes(kind);
  if (wants) {
    const now = flat(heard).split(' '), lost = [...names.paid, ...names.regular].filter((n) => own(n).length === 1 && own(n)[0].length > 3 && !/^(?:person|payee|health)$/.test(own(n)[0]) && now.includes(own(n)[0]) && !whole.includes(flat(n)));
    // Where they would buy something is no question about that shop.
    if (lost.length && !suppose.spend) for (const n of new Set(lost)) if (parts.length < 6) parts.push({ id: `about_${parts.length}`, get: 'spent', of: [n], when: 'ever', give: 'last' });
    if (lost.length && !suppose.spend) { wrong.push(`They said ${[...new Set(lost)].join(' and ')}, and no part is about it.`); }
    const figures = [...new Set(saidIn(['afford', 'plan', 'goal', 'choose', 'save'].includes(kind) ? `${heard} ; ${meant.replace(/\b20\d\d\b/g, '')}` : heard).map((x) => x.value))].filter(isSaid).filter((n) => n >= 100 && !(n >= 1900 && n < 2100)), used = new Set(JSON.stringify([form.parts, form.sum, form.suppose]).match(/\d+(?:\.\d+)?/g)?.map(Number));
    const loose = figures.filter((n) => !used.has(n));
    // The one amount left over in "can I" is what it costs.
    if (loose.length === 1 && kind === 'afford' && suppose.spend === undefined && !sum && !suppose.limit) form.suppose = { ...suppose, spend: loose[0] };
    else if (loose.length && ['afford', 'plan', 'goal', 'choose', 'save'].includes(kind)) { wrong.push(`They said ${loose.join(' and ')}. It belongs in sum or suppose.`); left.push(`${loose.map((n) => `₹${n.toLocaleString('en-IN')}`).join(' and ')} that they named isn't in the working.`); }
  }
  if (!parts.length && !sum && !coming && !['chat', 'other', 'do', 'feeling'].includes(kind)) wrong.push('There is no part. Which figure is it about?');
  return { form, wrong, left };
}
