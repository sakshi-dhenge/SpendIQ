import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { canAdd, goalState, payOffer, type GoalLedger } from '../core/goal.ts';
import { nthPayday, paydays } from '../core/pay.ts';
import type { Goal, Lang, Told } from '../core/types.ts';
import { goalPage, toGoWords } from './goalPage.ts';

type L = GoalLedger & { told: Told[]; demoClock: string };
const person = (id: string): L => JSON.parse(JSON.parse(readFileSync(new URL(`../../public/people/${id}.json`, import.meta.url), 'utf8')).spendiq).state;
const pageOf = (l: L, lang: Lang = 'en-IN') => {
  const now = new Date(l.demoClock);
  const g = goalState(l, now);
  return goalPage(l.goal, g, { now, lang, can: canAdd(l, now), categories: l.categories, offer: payOffer(l, now, g), next: paydays(l.told, now).length ? nthPayday(1, l, now) : undefined });
};
const words = (l: L) => { const p = pageOf(l); return [p.amount, p.label, p.title, p.note, p.press?.do, p.saved, p.safe]; };
const family = person('family');
const goal = (more: Partial<Goal>): L => ({ ...family, goal: { ...family.goal, ...more } });
const adding = (amount: number, more: Partial<Goal> = {}) => goal({ ...more, wallet: [...family.goal.wallet!, { id: 'more', at: '2026-12-20T10:00:00', amount, by: 'free' }] });

test('each demo person reads how far, how, and that the money is safe', () => {
  assert.deepEqual(words(family), [13_201, 'to go by 31 March', 'Put aside ₹4,410 each payday', 'The next one is 1 January. I’ll ask you then.', 'aside', '₹10,799 saved so far', 'Part of it is paid. The rest is still in your bank.']);
  assert.deepEqual(words(person('student')), [4960, 'to go by 2 July', 'Put aside ₹800 each payday', 'You wanted it by 30 May. Money you put aside today brings it closer.', 'aside', '₹1,040 saved so far', 'It’s still in your bank.']);
  assert.deepEqual(words(person('emis')), [3400, 'to go', 'A usual month leaves nothing to put aside', 'Your card bill needs money you had put aside. It counts again when your bank has room.', 'ways', '₹600 saved so far', 'All of it is already paid.']);
});

test('just begun, nearly there, reached and past its day keep the same shape', () => {
  const begun = { ...goal({ wallet: [] }), spends: family.spends.map(({ goal: _, ...s }) => s) };
  assert.deepEqual(words(begun), [24_000, 'to go by 1 October', 'Put aside ₹2,600 each payday', 'You wanted it by 31 March. Money you put aside today brings it closer.', 'aside', 'Nothing saved yet', 'Money you put aside stays in your bank.']);
  const last = adding(9000, { planDays: 65 });
  assert.deepEqual(words(last).slice(0, 5), [4201, 'to go by 4 January', 'Put that aside on your next payday, and you’re there', 'The next one is 1 January. I’ll ask you then.', 'aside']);
  assert.deepEqual(words(adding(13_201)), [24_000, 'saved, all of it', 'It’s ready to use', 'Finishing the goal makes its money free again.', 'finish', 'Where it came from', 'Part of it is paid. The rest is still in your bank.']);
  const passed = goal({ startedOn: '2026-10-01', planDays: 80 });
  assert.equal(pageOf(passed).note, '20 December has passed, so I counted on from today.');
  assert.equal(pageOf(goal({ paused: true })).press?.do, 'again');
});

test('without a balance it asks for one, and never says the money is there', () => {
  const p = pageOf({ ...family, told: family.told.filter((r) => r.kind === 'came') });
  assert.equal(p.press?.do, 'balance');
  assert.equal(p.note, 'I don’t know your bank balance yet, so I can’t check this.');
  assert.equal(p.safe, 'Money you put aside stays in your bank.');
});

test('a payday nobody has seen is not named, and nothing is promised for it', () => {
  const p = pageOf({ ...family, told: family.told.filter((r) => r.kind !== 'came') });
  assert.match(p.title, /each month/);
  assert.doesNotMatch(p.note ?? '', /ask you/);
});

test('no state says an amount twice or shows more than three', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as Lang[]) for (const l of [family, person('student'), person('emis'), adding(9000), adding(9000, { planDays: 65 }), adding(13_201), goal({ startedOn: '2026-10-01', planDays: 80 }), goal({ wallet: [] })]) {
    const p = pageOf(l, lang);
    const said = [`₹${p.amount.toLocaleString('en-IN')}`, ...[p.label, p.title, p.note, p.saved, p.safe].join(' ').match(/₹[\d,]+/g) ?? []];
    assert.ok(said.length <= 3, `${lang}: ${said}`);
    assert.equal(new Set(said).size, said.length, `${lang}: ${said}`);
    assert.ok(toGoWords(goalState(l, new Date(l.demoClock)), new Date(l.demoClock), lang));
  }
});
