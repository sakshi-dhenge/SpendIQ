import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { canAdd, cushionHas, goalState, payOffer, type GoalLedger } from '../core/goal.ts';
import { recapOf } from '../brain/recap/index.ts';
import type { Ledger } from '../brain/now.ts';
import { seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { withPicked } from '../core/money.ts';
import { nthPayday, paydays } from '../core/pay.ts';
import type { Goal, Lang, Told } from '../core/types.ts';
import { cushionSaid, goalPage, toGoWords } from './goalPage.ts';

type L = GoalLedger & { told: Told[]; demoClock: string };
const person = (id: string): L => JSON.parse(JSON.parse(readFileSync(new URL(`../../public/people/${id}.json`, import.meta.url), 'utf8')).spendiq).state;
const pageOf = (l: L, lang: Lang = 'en-IN') => {
  const now = new Date(l.demoClock);
  const g = goalState(l, now);
  return goalPage(l.goal, g, { now, lang, can: canAdd(l, now), categories: l.categories, offer: payOffer(l, now, g), next: paydays(l.told, now).length ? nthPayday(1, l, now) : undefined });
};
const words = (l: L) => { const p = pageOf(l); return [p.head, p.title, p.note, p.press?.do, p.row, p.safe]; };
const family = { ...person('family'), otherGoals: [] };
const goal = (more: Partial<Goal>): L => ({ ...family, goal: { ...family.goal, ...more } });
const adding = (amount: number, more: Partial<Goal> = {}) => goal({ ...more, wallet: [...family.goal.wallet!, { id: 'more', at: '2026-12-20T10:00:00', amount, by: 'free' }] });

test('each demo person reads the day, what to do, and that the money is safe', () => {
  assert.deepEqual(words(family), ['There by 31 March', 'Put aside ₹4,410 each payday', 'The next one is 1 January. I’ll ask you then.', 'aside', 'Where it came from', 'Part of it is paid. The rest is still in your bank.']);
  assert.deepEqual(words(person('student')), ['There by 2 July', 'Put aside ₹800 each payday', 'You wanted it by 30 May. Money you put aside today brings it closer.', 'aside', 'Where it came from', 'It’s still in your bank.']);
  assert.deepEqual(words(person('emis')), ['No day for it yet', 'A usual month leaves nothing to put aside', 'Your card bill needs money you had put aside. It counts again when your bank has room.', 'ways', 'Where it came from', 'All of it is already paid.']);
});

test('just begun, nearly there, reached and past its day keep the same shape', () => {
  const begun = { ...goal({ wallet: [] }), spends: family.spends.map(({ goal: _, ...s }) => s) };
  assert.deepEqual(words(begun), ['There by 1 October', 'Put aside ₹2,600 each payday', 'You wanted it by 31 March. Money you put aside today brings it closer.', 'aside', 'Nothing saved yet', 'Money you put aside stays in your bank.']);
  const last = adding(9000, { planDays: 65 });
  assert.deepEqual(words(last).slice(0, 4), ['There by 4 January', 'Put that aside on your next payday, and you’re there', 'The next one is 1 January. I’ll ask you then.', 'aside']);
  assert.deepEqual(words(adding(13_201)), ['All saved', 'It’s ready to use', 'Finishing the goal makes its money free again.', 'finish', 'Where it came from', 'Part of it is paid. The rest is still in your bank.']);
  const passed = goal({ startedOn: '2026-10-01', planDays: 80 });
  assert.equal(pageOf(passed).note, '20 December has passed, so I counted on from today.');
  assert.equal(pageOf(goal({ paused: true })).press?.do, 'again');
});

test('another goal says what goes there by itself, and what the sooner one leaves', () => {
  const both = person('family');
  const l = withPicked(both, 'safety');
  assert.deepEqual(words(l).slice(0, 4), ['There by 31 December 2027', 'Put aside ₹250 each payday', 'Another ₹3,000 goes there every month by itself.', 'aside']);
  const lighter = { ...l, goal: { ...l.goal, target: 40_000 } };
  assert.deepEqual(words(lighter).slice(1, 4), ['₹3,000 goes there every month by itself', 'That is enough, so there is nothing to add.', undefined]);
  const alone = { ...l, goal: { ...l.goal, target: 40_000 }, spends: both.spends.map((s) => (s.goal === 'safety' ? { ...s, goal: undefined } : s)), otherGoals: [{ ...both.goal, planDays: 90 }] };
  assert.equal(pageOf(alone).note, 'The goals you need sooner take all that a month leaves.');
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

test('no state says an amount twice, and the words add one at most', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as Lang[]) for (const l of [family, person('student'), person('emis'), adding(9000), adding(9000, { planDays: 65 }), adding(13_201), goal({ startedOn: '2026-10-01', planDays: 80 }), goal({ wallet: [] })]) {
    const p = pageOf(l, lang);
    const g = goalState(l, new Date(l.demoClock));
    // The picture has what is saved and the goal, and the card above it what is still to go.
    const said = [...new Set([g.left, g.saved, l.goal.target].filter(Boolean))].map((n) => `₹${n.toLocaleString('en-IN')}`).concat([p.head, p.title, p.note, p.row, p.safe].join(' ').match(/₹[\d,]+/g) ?? []);
    assert.ok(said.length <= 4, `${lang}: ${said}`);
    assert.equal(new Set(said).size, said.length, `${lang}: ${said}`);
    assert.ok(toGoWords(goalState(l, new Date(l.demoClock)), new Date(l.demoClock), lang));
  }
});

test('a cushion that takes the wallet’s money is named as the reason, and one number stands everywhere', () => {
  const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, told: seedTold, choices: {}, profile: { ...seedProfile, cushion: 20_000 }, demoClock: '2026-12-26T19:45:00' } as unknown as L & Ledger;
  const now = new Date(l.demoClock);
  const g = goalState(l, now);
  assert.deepEqual([g.saved, g.wallet, g.short, g.took], [3200, 0, 6050, { cushion: 20_000 }]);
  assert.equal(pageOf(l).note, 'What you always keep in the bank comes before the money you put aside. It counts again when your bank has room.');
  assert.equal(recapOf(l, now, 0)?.pages.some((p) => p.is === 'goal' && p.saved !== g.saved), false, 'the story never says another amount');
  const free = { ...l, profile: seedProfile };
  const told = recapOf(free, now, 0)!.pages.find((p) => p.is === 'goal')!;
  assert.equal('saved' in told && told.saved, goalState(free, now).saved);
});

test('what always stays in the bank is said as it is today', () => {
  const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], goal: seedGoal, told: seedTold, choices: {}, profile: { ...seedProfile, cushion: 20_000 } };
  const now = new Date('2026-12-26T19:45:00');
  const has = cushionHas(l, now)!;
  assert.ok(has > 0 && has < 20_000);
  assert.equal(cushionSaid(20_000, has, 'en-IN'), `₹${has.toLocaleString('en-IN')} of the ₹20,000 is covered now`);
  assert.equal(cushionSaid(5000, cushionHas({ ...l, profile: { ...seedProfile, cushion: 5000 } }, now), 'en-IN'), '₹5,000 always stays in the bank');
  assert.equal(cushionSaid(5000, cushionHas({ ...l, told: [] }, now), 'en-IN'), 'You want ₹5,000 to stay in the bank');
});
