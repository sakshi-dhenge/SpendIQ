import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rupees } from '../../core/format.ts';
import { categoryState } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import type { ToolCtx } from './context.ts';
import type { Form, Part } from './form.ts';
import './pretend.ts';

const { newTalk } = await import('./run.ts');
const { looksOf, settled, tally } = await import('./lookup.ts');
const { readyForm } = await import('./ready.ts');
const { catalogOf } = await import('./catalog.ts');
const { checkForm } = await import('./form.ts');
const { argsProblem } = await import('./tools.ts');

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
type L = ToolCtx['l'];
const people: [string, L, Date][] = [
  ['sample', { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold } as unknown as L, new Date(DEMO_NOW)],
  ...['student', 'emis', 'family'].map((id): [string, L, Date] => { const l = JSON.parse(read(`../../../public/people/${id}.json`).spendiq).state; return [id, l, new Date(l.demoClock)]; }),
  ...(read('../../../sim/samples.json') as { who: string; saved: { spendiq: string } }[]).map((p): [string, L, Date] => { const l = JSON.parse(p.saved.spendiq).state; return [p.who, l, new Date(l.demoClock)]; }),
];
const [, sample, NOW] = people[0];
const ctxOf = (l: L, now: Date, heard = '') => ({ l, now, lang: 'en-IN', heard, earlier: '', talk: newTalk(), id: 'c1', known: new Set(), given: new Set(), done: new Set() }) as unknown as ToolCtx;
const form = (parts: Part[], more: Partial<Form> = {}): Form => ({ meant: '', goes_on: false, kind: 'fact', how: '', parts, ...more });
const TAPS = (goal?: string) => ['How much is left this month?', 'What leaves my account next?', 'Where did I spend the most?', 'Where could I save the most?', 'What can I carry into January?', 'Where did my money go?', 'How can I save more?', 'What is due next?', 'Why is food over?', 'When is my card bill due?', 'Which subscriptions am I paying for?', 'How much did I spend on Swiggy this month?', 'Where did my food money go this month?', 'How can I spend less on food?', 'How does food compare with last month?', 'Can I order pizza for ₹300?', ...(goal ? [`How far is my ${goal}?`] : [])];

test('every question the app offers has its form, and the form would stand if he had written it', () => {
  for (const [who, l, now] of people) for (const q of TAPS(l.goal?.target ? l.goal.name : undefined)) {
    const f = readyForm(q, 'en-IN', now); assert.ok(f, `${who}: ${q}`);
    const ctx = ctxOf(l, now, f.meant), { form: checked, wrong } = checkForm(f, { heard: `${q} ${f.meant}`, list: catalogOf(ctx), today: '2026-12-26' });
    assert.deepEqual(wrong, [], `${who}: ${q}`); assert.equal(checked.parts.length, f.parts.length, `${who}: ${q}`);
    const looks = looksOf(f, ctx); assert.ok(looks.length, `${who}: ${q}`);
    for (const x of looks) assert.equal(argsProblem(x.name, x.args), undefined, `${who}: ${q}`);
  }
});

test('whatever they type themselves has no ready form', () => {
  for (const q of ['How much did I spend on Swiggy and Zomato last year, by month?', 'can i buy a car', 'How much is left']) assert.equal(readyForm(q, 'en-IN', NOW), undefined);
});

test('what is told of the free money and the budgets is what the app’s own pages show, for everyone', () => {
  for (const [who, l, now] of people) {
    const text = tally(form([{ id: 'free', get: 'free' }, { id: 'budgets', get: 'budget_left' }]), ctxOf(l, now))!.text, told = (n: number) => `${n < 0 ? 'minus ' : ''}${rupees(Math.abs(Math.round(n)))}`;
    const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free, limited = l.categories.filter((c) => c.limit > 0);
    if (free) assert.ok(text.includes(`free: ${told(free.free)},`), who);
    if (limited.length) assert.ok(text.includes(`budgets: ${told(limited.reduce((n, c) => n + categoryState(c, l.spends, now).left, 0))},`), who);
  }
});

test('a sum is done with the exact figures of its parts, and says what it means', () => {
  const [a, b] = ['Swiggy', 'Zomato'].map((x) => tally(form([{ id: 'x', get: 'spent', of: [x], when: 'this_month' }]), ctxOf(sample, NOW))!.value!);
  assert.ok(a > 0);
  const both = tally(form([{ id: 'a', get: 'spent', of: ['Swiggy'], when: 'this_month' }, { id: 'b', get: 'spent', of: ['Zomato'], when: 'this_month' }], { sum: 'a + b' }), ctxOf(sample, NOW))!;
  assert.equal(both.value, a + b); assert.match(both.text, /RESULT/);
  const short = tally(form([{ id: 'free', get: 'free' }], { sum: 'free - 900000', kind: 'afford' }), ctxOf(sample, NOW))!;
  assert.ok(short.value! < 0); assert.match(short.text, /isn't enough: ₹[\d,]+ is missing/);
});

test('a figure that isn’t known is said to be unknown, and no sum is made with it', () => {
  const l = { ...sample, goal: { ...sample.goal, target: 0 }, goals: [] } as unknown as L, t = tally(form([{ id: 'goal', get: 'goal_left' }, { id: 'free', get: 'free' }], { sum: 'goal - free' }), ctxOf(l, NOW))!;
  assert.match(t.text, /there is no goal yet/i); assert.match(t.text, /can't be done/); assert.doesNotMatch(t.text, /RESULT/); assert.equal(t.value, undefined);
});

test('the index names what there is and holds no amount', () => {
  for (const [who, l, now] of people) { const list = catalogOf(ctxOf(l, now)); assert.ok(list.length > 4, who); assert.doesNotMatch(list.join('\n'), /₹/, who); assert.ok(list.join('\n').length < 3500, who); }
});

test('a bill that is kept aside already isn’t taken off what is free a second time', () => {
  const ctx = ctxOf(sample, NOW), ask = form([{ id: 'left', get: 'free' }], { meant: 'What is free if I keep ₹299 for Video streaming?', kind: 'afford', suppose: { spend: 299, what: 'Video streaming' } });
  const free = Math.round(moneyNow({ ...sample, told: sample.told ?? [] }, NOW, sample.choices).free!.free);
  assert.ok(tally(settled(ask, ctx), ctx)!.text.includes(`left: ${rupees(free)},`));
  assert.ok(tally(settled({ ...ask, meant: 'Can I buy a cap for ₹299?', suppose: { spend: 299, what: 'cap' } }, ctx), ctx)!.text.includes(`left: ${rupees(free - 299)},`), 'and a purchase of the same amount is');
});

test('a share says what is missing or left over, and a purchase what it does to the budget', () => {
  const ctx = ctxOf(sample, NOW), free = tally(form([{ id: 'x', get: 'free' }]), ctx)!.value!;
  assert.ok(tally(form([{ id: 'x', get: 'free' }], { sum: `x / ${free + 700}` }), ctx)!.text.endsWith(`₹700 is missing.`));
  assert.ok(tally(form([{ id: 'x', get: 'free' }], { sum: `x / ${free - 700}` }), ctx)!.text.endsWith(`enough for 1, and ₹700 stays over.`));
  assert.match(tally(form([{ id: 'f', get: 'budget_left', of: ['food'] }], { suppose: { spend: 1000 } }), ctx)!.text, /₹1,000 more puts the budget ₹160 over/);
});

test('the days of spending that was done are the days that are over', () => {
  const made = tally(form([{ id: 'all', get: 'spent', when: 'this_month', only: 'everyday' }, { id: 'days', get: 'days', when: 'this_month' }], { sum: 'all / days' }), ctxOf(sample, NOW))!;
  assert.match(made.text, new RegExp(`^days: ${NOW.getDate()}, `, 'm'));
  assert.match(made.text, /^RESULT: .* = ₹[\d,]+ a day\.$/m, 'and he may say it by the day');
});

test('another amount a month says when the goal is reached and what is missing on its day', () => {
  const made = tally(form([{ id: 'goal', get: 'goal_left' }], { kind: 'goal', meant: 'What if I put aside ₹2,000 a month?', suppose: { save: 2000 } }), ctxOf(sample, NOW))!;
  assert.match(made.text, /RESULT: with ₹2,000 a month, Goa trip isn't there by its day.*is missing\. It is reached with the pay/);
  assert.match(tally(form([{ id: 'goal', get: 'goal_left' }], { kind: 'goal', meant: 'What if I put ₹2,000 into it now?', suppose: { save: 2000 } }), ctxOf(sample, NOW))!.text, /RESULT: with ₹2,000 put into Goa trip once/);
});

test('where the most went is a place, and whether money lasts is what is free', () => {
  assert.match(tally(form([{ id: 'p', get: 'spent', when: 'this_month', by: 'place' }], { meant: 'Where did I spend the most?' }), ctxOf(sample, NOW))!.text, /^RESULT: ₹1,831, the most went to Swiggy, /);
  assert.match(tally(form([{ id: 'free', get: 'free' }, { id: 'pay', get: 'pay' }], { kind: 'afford', meant: 'Will my money last until my salary?' }), ctxOf(sample, NOW))!.text, /RESULT: ₹[\d,]+ is free until the pay .* So the money lasts until then\./);
});

test('a payment that two parts of a sum have in them comes off once', () => {
  const both = tally(form([{ id: 'pay', get: 'pay' }, { id: 'all', get: 'regular' }, { id: 'loans', get: 'regular', of: ['loans'] }], { sum: 'pay - all - loans' }), ctxOf(sample, NOW))!, once = tally(form([{ id: 'pay', get: 'pay' }, { id: 'all', get: 'regular' }], { sum: 'pay - all' }), ctxOf(sample, NOW))!;
  assert.equal(both.value, once.value);
});

test('the day that cost the most is told without what leaves by itself', () => {
  const made = tally(form([{ id: 'p', get: 'spent', when: 'this_month', by: 'day' }], { meant: 'Which days did I spend the most?' }), ctxOf(sample, NOW))!;
  assert.match(made.text, /^RESULT: ₹1,840, the most went on 5 Dec, in 4 payments: everyday spending/);
});

test('what the bank has after a bill is never called free', () => {
  const made = tally(form([{ id: 'bank', get: 'bank' }, { id: 'bill', get: 'card_bill' }], { kind: 'afford', sum: 'bank - bill' }), ctxOf(sample, NOW))!;
  assert.match(made.text, /is left in the bank\. That isn't free money: ₹13,731 is free,/);
  assert.ok(!made.facts!.some((f) => f.is === 'free' && f.amount === made.value));
});
