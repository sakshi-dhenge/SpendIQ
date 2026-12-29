import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleWatches } from '../core/jobsSample.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../core/seed.ts';
import { planNudges } from '../nudges/plan.ts';
import { goalKnown, knownOf } from './know.ts';
import { homeCards, nowCards, upcoming, type Ledger } from './now.ts';
import type { Skip, Spend } from '../core/types.ts';
import { learn } from './traits.ts';

const l: Ledger = { categories: seedCategories, spends: seedSpends, skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile };
const at = (t: string) => new Date(`2026-12-26T${t}:00`);

test('what costs money by tomorrow leads at any hour', () => {
  assert.equal(homeCards(l, new Date('2026-12-23T08:30:00')).lead, undefined);
  assert.equal(homeCards(l, at('14:00')).lead?.kind, 'debit');
  assert.equal(homeCards(l, new Date(DEMO_NOW)).lead?.kind, 'debit');
});

test('a trait the person removed does not come back as a card', () => {
  const now = new Date(DEMO_NOW);
  const forgotten = learn(l.spends, l.skips, l.categories, l.profile.lang).map((x) => x.id);
  assert.ok(forgotten.length > 0);
  assert.ok(nowCards({ ...l, forgotten }, now).every((c) => c.kind !== 'risk_hour'));
});

test('tomorrow’s repeat charge is found from last month', () => {
  const [u] = upcoming(seedSpends, new Date(DEMO_NOW));
  assert.deepEqual([u.merchant, u.amount, u.inDays], ['Video streaming', 299, 1]);
});

test('a charge on the 31st lands on the last day of a shorter month', () => {
  const s = [{ id: 'a', at: '2027-01-31T08:00:00', merchant: 'Rent app', amount: 10, categoryId: 'other', source: 'sms' as const, repeats: true }];
  assert.equal(upcoming(s, new Date('2027-02-10T10:00:00'))[0].on.getDate(), 28);
});

test('a wish is raised only after its 24 hours', () => {
  const wish = { id: 'w', addedAt: '', item: 'Jacket', amount: 2000, categoryId: 'shopping', readyAt: '2026-12-26T20:00:00' };
  const kinds = (time: string) => nowCards({ ...l, wishes: [wish] }, at(time)).map((k) => k.kind);
  assert.ok(!kinds('19:00').includes('wish'));
  // It is there, and something to buy never leads over what is about this hour.
  assert.ok(kinds('21:00').indexOf('wish') > kinds('21:00').indexOf('risk_hour') && kinds('21:00').includes('risk_hour'));
});

test('an empty ledger gives calm cards and no invented traits', () => {
  const empty = { ...l, spends: [], skips: [] };
  assert.deepEqual(learn([], [], seedCategories), []);
  assert.ok(nowCards(empty, at('22:00')).every((c) => !['over', 'risk_hour', 'debit', 'review'].includes(c.kind)));
});

test('traits quote real evidence', () => {
  const late = learn(seedSpends, seedSkips, seedCategories).find((t) => t.id === 'late_orders');
  const food = seedSpends.filter((s) => s.categoryId === 'food');
  const n = food.filter((s) => new Date(s.at).getHours() >= 20).length;
  assert.ok(late?.evidence.endsWith(`${n} of ${food.length} food spends.`));
});

test('going over offers a budget that can cover it, and the month total holds', () => {
  const spend = { id: 'x', at: '2026-12-26T22:00:00', merchant: 'Party platter', amount: 1200, categoryId: 'food', source: 'moment' as const };
  const [card] = nowCards({ ...l, spends: [...seedSpends, spend] }, new Date(DEMO_NOW));
  assert.equal(card.id, 'over-food');
  assert.deepEqual(card.action?.do, { kind: 'do', about: 'food', steps: [{ do: 'move', from: 'shopping', to: 'food', amount: 360, leaves: 1290 }] });
});

test('a budget that is over is covered as far as another can, the largest first, and says only what is true', () => {
  const buy = (categoryId: string, amount: number) => ({ id: categoryId, at: '2026-12-26T22:00:00', merchant: 'Big buy', amount, categoryId, source: 'moment' as const });
  const over = (...spends: Spend[]) => nowCards({ ...l, spends: [...seedSpends, ...spends] }, new Date(DEMO_NOW)).filter((k) => k.kind === 'over');
  // Shopping has 1,650 free, which covers part of 4,160.
  const both = over(buy('food', 5000), buy('travel', 1500));
  const [part] = both;
  // Food takes all that Shopping has, so the same rupees are not offered to Travel as well.
  assert.deepEqual([both.map((k) => k.id), part.fraction], [['over-food'], undefined]);
  assert.equal(part.action?.label, 'Cover ₹1,650 of it from Shopping');
  assert.ok(!part.body!.includes('stays on plan'));
  assert.ok(over(buy('food', 1200))[0].body!.includes('stays on plan'));
  // Nothing left to lend.
  assert.deepEqual(over(buy('food', 5000), buy('shopping', 1650), buy('groceries', 5000), buy('travel', 5000)), []);
});

test('one thing leads and at most two others follow', () => {
  const wishes = ['a', 'b', 'c', 'd'].map((id) => ({ id, addedAt: '', item: id, amount: 200, categoryId: 'shopping', readyAt: '2026-12-26T10:00:00' }));
  const { lead, also } = homeCards({ ...l, wishes }, new Date(DEMO_NOW));
  assert.deepEqual([lead?.kind, also.map((k) => k.id)], ['debit', ['wish-a', 'wish-b']]);
});

test('a used-up budget never offers zero rupees', () => {
  // Bought at lunch: something bought in the evening would settle the evening.
  const spend = { id: 'x', at: '2026-12-26T13:00:00', merchant: 'Lunch', amount: 840, categoryId: 'food', source: 'moment' as const };
  const card = nowCards({ ...l, spends: [...seedSpends, spend] }, new Date(DEMO_NOW)).find((k) => k.kind === 'risk_hour')!;
  assert.equal(card.title, 'Food is used up for this month');
  assert.ok(!`${card.title} ${card.body}`.includes('₹0'));
});

test('a low budget is said as what is left and till when, never as a guess about what they are about to do', () => {
  const said = (time: string) => { const k = nowCards(l, new Date(time)).find((x) => x.kind === 'risk_hour')!; return [k.why, k.title, k.body]; };
  assert.deepEqual(said(DEMO_NOW), ['This month', '₹840 left for food', 'Till 31 December. Tell me a price and I’ll show what it leaves.']);
  assert.deepEqual(said('2026-12-31T21:00:00'), ['This month', '₹840 left for food', 'The month ends tonight.']);
});

test('with nothing to do, Home is quiet at every hour, and a reached goal only asks what comes next', () => {
  const calm = { ...l, spends: [], skips: [] };
  for (let h = 0; h < 24; h++) assert.deepEqual(homeCards(calm, new Date(2026, 11, 26, h)), { lead: undefined, also: [] }, `${h}`);
  assert.equal(homeCards({ ...calm, skips: seedSkips, told: seedTold, goal: { ...seedGoal, target: 3000 } }, at('23:30')).lead?.id, 'reached');
});

test('an overspent budget is raised before one that is exactly used up', () => {
  const spend = (id: string, categoryId: string, amount: number) => ({ id, at: '2026-12-20T12:00:00', merchant: id, amount, categoryId, source: 'manual' as const });
  const [card] = nowCards({ ...l, spends: [spend('a', 'food', 6000), spend('b', 'shopping', 4200)] }, new Date(DEMO_NOW));
  assert.deepEqual(card.action?.do, { kind: 'do', about: 'shopping', steps: [{ do: 'move', from: 'travel', to: 'shopping', amount: 200, leaves: 2300 }] });
});

test('someone who joins partway through a month is asked for the start of it, and no budget is called low before that', () => {
  const fresh = { ...l, spends: [], skips: [], goal: { ...seedGoal, startedOn: '2026-12-26' } };
  assert.deepEqual(nowCards(fresh, at('08:30')).map((k) => k.kind), ['learn']);
  const some = { ...fresh, joinedOn: '2026-12-26', spends: seedSpends.map((s) => ({ ...s, at: s.at.replace(/-\d\dT/, '-26T') })) };
  assert.ok(nowCards(some, at('23:00')).every((k) => k.kind !== 'risk_hour'));
  assert.deepEqual(nowCards(fresh, new Date('2027-01-01T08:30:00')), []);
});

test('the day before a charge, the card names it, says when it was last opened if known, and offers both choices', () => {
  const lead = (x: Partial<Ledger>) => nowCards({ ...l, ...x }, at('08:30'))[0];
  const card = lead({ opened: { videostreaming: new Date('2026-11-21T21:00:00') } });
  assert.deepEqual([card.why, card.title, card.body, card.charge?.asking], ['₹299 will likely leave your bank', 'Video streaming renews tomorrow', 'You last opened it on this phone 5 weeks ago.', false]);
  assert.doesNotMatch(lead({}).body, /opened/);
  assert.ok(nowCards(l, new Date('2026-12-25T08:30:00')).every((k) => k.kind !== 'debit'));
});

test('keeping or cancelling a plan silences it, and coming back from cancelling asks once', () => {
  const kinds = (choices: Ledger['choices']) => nowCards({ ...l, choices }, at('08:30')).map((k) => k.id);
  assert.ok(!kinds({ videostreaming: { kept: '2026-12-27' } }).includes('debit-videostreaming'));
  assert.ok(!kinds({ videostreaming: { cancelled: '2026-12-26' } }).includes('debit-videostreaming'));
  assert.equal(kinds({ videostreaming: { went: '2026-12-27' } })[0], 'asked-videostreaming');
  assert.equal(kinds({ videostreaming: {} })[0], 'debit-videostreaming');
});

test('rent and loans are announced without a way to cancel them', () => {
  const rent = { id: 'r', at: '2026-11-27T08:00:00', merchant: 'Asha Rao', amount: 14000, categoryId: 'other', source: 'sms' as const, repeats: true };
  const card = nowCards({ ...l, spends: [rent], profile: { ...seedProfile, rent: 14000 } }, at('08:30')).find((k) => k.kind === 'debit');
  assert.deepEqual([card?.title, card?.charge], ['Asha Rao goes out tomorrow', undefined]);
  // It is told, and never put among the things to do.
  const both = { ...l, spends: [rent], profile: { ...seedProfile, rent: 14000 } };
  assert.ok(![homeCards(both, at('08:30'))].flatMap((h) => [h.lead, ...h.also]).some((k) => k?.kind === 'debit'));
  assert.deepEqual(knownOf(both, at('08:30')).map((k) => [k.title, k.soon]), [['Asha Rao goes out tomorrow', true]]);
});

const skip = (time: string, x: Partial<Skip> = {}): Skip => ({ id: time, at: `${time}:00`, item: 'Biryani', amount: 500, categoryId: 'food', goal: 0, ...x });
const spent = (time: string, amount: number, x: Partial<Spend> = {}): Spend => ({ id: `s${time}`, at: `${time}:00`, merchant: 'Dinner', amount, categoryId: 'food', source: 'moment', ...x });
const kept = (x: Partial<Ledger>, time: string) => { const k = nowCards({ ...l, ...x }, new Date(`${time}:00`)).find((c) => c.kind === 'kept'); return k && `${k.why}: ${k.title} ${k.body}`; };

test('what was kept is told that evening and the next morning, and says where the money really is', () => {
  const inBudget = { skips: [...seedSkips, skip('2026-12-26T21:00')] };
  assert.equal(kept(inBudget, '2026-12-26T23:30'), 'Today: You kept ₹500. It’s still in your food budget for the days ahead.');
  assert.equal(kept(inBudget, '2026-12-27T08:00'), 'Last night: You kept ₹500. It’s still in your food budget for the days ahead.');
  for (const later of ['2026-12-27T11:00', '2026-12-27T19:00']) assert.equal(kept(inBudget, later), undefined);
  const lunch = { skips: [...seedSkips, skip('2026-12-26T13:00')] };
  assert.equal(kept(lunch, '2026-12-26T14:00'), undefined, 'they have only just done it');
  assert.match(kept(lunch, '2026-12-27T08:00')!, /^Yesterday/);
  // The same row the wallet gets when the money goes there.
  const sent = (goal: number) => { const k = skip('2026-12-26T21:00', { goal }); return { skips: [k], goal: { ...l.goal, wallet: [...l.goal.wallet!, { id: k.id, at: k.at, amount: goal, by: 'skip' as const }] } }; };
  assert.equal(kept(sent(500), '2026-12-26T23:30'), 'Today: You kept ₹500. ₹500 is in your virtual wallet for Goa trip.');
  assert.equal(kept(sent(200), '2026-12-26T23:30'), 'Today: You kept ₹500. ₹200 is in your virtual wallet for Goa trip. ₹300 is still in your budget.');
});

test('a budget is credited only with what it still has, and never for a month that is over', () => {
  const skips = [...seedSkips, skip('2026-12-26T21:00')];
  assert.match(kept({ skips, spends: [...seedSpends, spent('2026-12-26T22:00', 700)] }, '2026-12-26T23:30')!, /You kept ₹140/);
  assert.equal(kept({ skips, spends: [...seedSpends, spent('2026-12-26T22:00', 900)] }, '2026-12-26T23:30'), undefined);
  const late = [...seedSkips, skip('2026-12-31T21:00')];
  assert.match(kept({ skips: late }, '2026-12-31T22:00')!, /It’s still in your food budget\.$/);
  assert.equal(kept({ skips: late }, '2027-01-01T08:00'), undefined);
});

test('a budget is left alone on a day they skipped something in it, and once it is bought or planned for', () => {
  const asks = (x: Partial<Ledger>, day = '2026-12-26') => nowCards({ ...l, ...x }, new Date(`${day}T20:30:00`)).some((k) => k.kind === 'risk_hour');
  assert.equal(asks({}), true);
  assert.equal(asks({ skips: [...seedSkips, skip('2026-12-26T13:00')] }), false);
  assert.equal(asks({ skips: [...seedSkips, skip('2026-12-26T13:00')] }, '2026-12-27'), true);
  assert.equal(asks({ spends: [...seedSpends, spent('2026-12-26T19:00', 100)] }), false);
  assert.equal(asks({ spends: [...seedSpends, spent('2026-12-26T18:00', 300, { source: 'plan' })] }), false);
  const over = { spends: [...seedSpends, spent('2026-12-26T13:00', 1000)], skips: [...seedSkips, skip('2026-12-26T19:00')] };
  assert.ok(nowCards({ ...l, ...over }, at('20:30')).every((k) => k.kind !== 'over'));
});

test('what they silenced is not raised, and what they set up themselves still is', () => {
  const plan = spent('2026-12-26T18:00', 300, { source: 'plan' });
  const wish = { id: 'w', addedAt: '', item: 'Cake', amount: 200, categoryId: 'food', readyAt: '2026-12-26T20:00:00' };
  const kinds = nowCards({ ...l, spends: [...seedSpends, plan], wishes: [wish], skips: [...seedSkips, skip('2026-12-26T19:00')], quiet: ['food', 'goal'] }, at('21:00')).map((k) => k.kind);
  assert.deepEqual(kinds, ['plan_day', 'debit', 'wish']);
});

const january = (x: Partial<Ledger> = {}, time = '2027-01-01T09:00') => nowCards({ ...l, told: seedTold, ...x }, new Date(`${time}:00`)).find((k) => k.kind === 'left');

test('a finished month offers what it really had left, once', () => {
  assert.equal(january()?.title, 'December finished with ₹4,190 left');
  assert.deepEqual(january()?.choices?.map((c) => c.label), ['Leave it', 'Add ₹4,190']);
  const did = (steps: NonNullable<Ledger['log']>[number]['steps'], x = {}) => [{ id: 'd', at: '2026-12-28T10:00:00', about: 'goal', steps, ...x }];
  const saved = did([{ do: 'save', skipId: 's', from: 'food', amount: 500, goal: 'Goa trip' }], { settled: true });
  assert.equal(january({ log: saved })?.title, 'December finished with ₹3,690 left', 'the wallet already has the other 500');
  assert.equal(january({ log: did([{ do: 'add', id: 'left-2026-12', by: 'left', amount: 4190, goal: 'Goa trip' }]) }), undefined);
  assert.equal(january({ said: { 'left-2026-12': '2027-01-01' } }), undefined);
  assert.equal(january({}, '2027-01-05T09:00')?.title, 'December finished with ₹4,190 left');
  assert.equal(january({}, '2027-01-06T09:00'), undefined);
  assert.equal(january({}, '2026-12-31T23:00'), undefined);
  // The budgets can have room while the bank doesn't: only what is really there is offered.
  assert.equal(january({ told: seedTold.map((r) => (r.kind === 'balance' ? { ...r, amount: 14_000 } : r)) }), undefined);
  assert.equal(january({ told: [] }), undefined, 'and nothing while the bank’s number is unknown');
});

test('nothing is offered from a month that is unknown, still open, overspent, or has no goal to go to', () => {
  assert.equal(january({ joinedOn: '2026-12-15', spends: seedSpends.filter((s) => s.at > '2026-12-15') }), undefined);
  assert.equal(january({ joinedOn: '2027-01-01' }), undefined);
  assert.equal(january({ spends: [...seedSpends, spent('2026-12-31T18:00', 1200, { source: 'plan' })] }), undefined);
  assert.equal(january({ spends: [...seedSpends, spent('2026-12-30T18:00', 4100)] }), undefined, 'too little to ask about');
  assert.equal(january({ goal: { ...seedGoal, target: 0 } }), undefined);
  assert.equal(january({ quiet: ['goal'] }), undefined);
});

test('a goal that needs less than the month left takes only that much', () => {
  const card = january({ goal: { ...seedGoal, target: 9750 } })!;
  assert.deepEqual([card.body, card.choices?.at(-1)?.label], ['Add ₹500 to your virtual wallet for Goa trip?', 'Add ₹500']);
});

test('whether two rows are one payment is asked before anything that counts both', () => {
  const [a, b] = [spent('2026-12-26T23:00', 500), spent('2026-12-26T23:04', 500, { merchant: 'Swiggy', source: 'sms' })];
  const kinds = nowCards({ ...l, spends: [...seedSpends, a, b], same: [a, b] }, new Date(DEMO_NOW)).map((k) => k.kind);
  assert.deepEqual(kinds.slice(0, 2), ['same', 'over']);
});

test('two rows that may be one payment are asked about in one tap', () => {
  const [a, b] = [spent('2026-12-26T20:00', 500), spent('2026-12-26T20:04', 500, { merchant: 'Pharmacy', source: 'sms' })];
  const card = nowCards({ ...l, same: [a, b] }, at('21:00')).find((k) => k.kind === 'same')!;
  assert.equal(card.body, 'Dinner and Pharmacy, ₹500 each, on 26 December.');
  assert.deepEqual(card.choices?.map((c) => c.do), [false, true].map((same) => ({ kind: 'same', first: a.id, second: b.id, same })));
});

test('the question about one payment names both, and is not asked about one long past or one nobody could tell apart', () => {
  const ask = (day: string, x: Partial<Spend>, y: Partial<Spend>) => nowCards({ ...l, same: [spent(`${day}T20:00`, 500, x), spent(`${day}T20:04`, 500, y)] }, at('21:00')).find((k) => k.kind === 'same')?.body;
  const text = { id: 'sms-1', source: 'sms', merchant: 'Unknown payee', account: 'HDFC' } as const, mail = { ...text, id: 'mail-1' };
  assert.equal(ask('2026-12-18', text, mail), 'HDFC’s text and HDFC’s email, ₹500 each, on 18 December.');
  assert.equal(ask('2026-12-18', text, { ...text, id: 'sms-2' }), undefined);
  assert.equal(ask('2026-07-18', text, mail), undefined);
  assert.equal(ask('2026-12-18', { merchant: 'Swiggy' }, { id: 'b', merchant: 'Swiggy' }), 'Swiggy and Swiggy, ₹500 each, on 18 December.');
});

test('Home tells of a refund, the next renewal and the goal, and asks nothing about them', () => {
  const back = at('09:00').getTime() - 86_400_000;
  const paid: Spend = { id: 'a', at: '2026-12-20T12:00:00', merchant: 'Nykaa', amount: 0, categoryId: 'shopping', source: 'sms', refunded: { amount: 349, ids: [`${back}-349`] } };
  const said = (x: Partial<Ledger> = {}) => knownOf({ ...l, spends: [...seedSpends, paid], ...x }, at('14:00')).map((k) => k.title);
  assert.deepEqual(said(), ['₹349 came back from Nykaa', '10 food orders this month', '5 cab rides, ₹1,100', 'Music plan renews']);
  // What has been at the top for some days makes room.
  assert.deepEqual(said({ said: { 'seen-orders-2026-12': '2026-12-22' } }).slice(1), ['5 cab rides, ₹1,100', 'Music plan renews', '10 food orders this month']);
  assert.equal(goalKnown(l, at('14:00'))?.note, '₹13,250 to go by 26 February');
  assert.equal(goalKnown({ ...l, goal: { ...seedGoal, wallet: [] }, spends: seedSpends }, at('14:00'))?.note, '₹22,500 to go by 26 February');
  assert.equal(goalKnown({ ...l, goal: { ...seedGoal, target: 0 } }, at('14:00')), undefined);
});

test('a card bill is a thing to do two days before, or a week before when the bank is short', () => {
  const told = (bank: number) => [{ kind: 'balance' as const, account: 'IDFC First', at: '2026-12-26T09:00:00', amount: bank }, { kind: 'bill' as const, account: 'SBI 82', at: '2026-12-20T09:00:00', amount: 6320, due: '2027-01-05', least: 316 }];
  const bill = (bank: number, day: string) => { const k = nowCards({ ...l, spends: [], told: told(bank) }, new Date(`${day}T10:00:00`)).find((x) => x.kind === 'bill'); return k && `${k.title}: ${k.body}`; };
  assert.equal(bill(9000, '2027-01-02'), undefined);
  assert.equal(bill(9000, '2027-01-04'), 'SBI card bill is due tomorrow: ₹6,320, and your bank covers it.');
  assert.equal(bill(5000, '2026-12-30'), 'SBI card bill is due on 5 January: ₹6,320, and your bank has ₹5,000.');
  assert.equal(bill(9000, '2027-01-06'), undefined);
});

test('money that is lost by waiting is a thing to do, and is not said twice about one bill', () => {
  const twin = (id: string, minute: string): Spend => ({ id, at: `2026-12-26T13:0${minute}:10`, merchant: 'Croma', amount: 1499, categoryId: 'shopping', source: 'sms', ref: id });
  const { lead } = homeCards({ ...l, spends: [...seedSpends, twin('r1', '1'), twin('r2', '3')] }, at('14:00'));
  assert.deepEqual([lead?.title, lead?.action?.do], ['Paid twice at Croma?', { kind: 'open', route: '/payment?id=r2' }]);
  const told = [{ kind: 'balance' as const, account: 'IDFC First', at: '2027-01-03T09:00:00', amount: 5000 }, { kind: 'bill' as const, account: 'SBI 82', at: '2026-12-20T09:00:00', amount: 6320, due: '2027-01-05', least: 316 }];
  const kinds = (day: string) => nowCards({ ...l, spends: [], told }, new Date(day)).map((k) => k.kind).filter((k) => k === 'bill' || k === 'costs');
  assert.deepEqual([kinds('2027-01-02T10:00:00'), kinds('2027-01-04T10:00:00')], [['bill'], ['bill']]);
});

/** ₹5,990 in the bank, and a card bill of ₹28,845 due in two weeks. */
const owing: Ledger['told'] = [{ kind: 'balance', account: 'IDFC First', at: '2026-12-26T09:00:00', amount: 5990 }, { kind: 'bill', account: 'SBI 82', at: '2026-12-20T09:00:00', amount: 28_845, due: '2027-01-09', least: 1442 }];

test('while a bill needs the bank’s money, that leads Home and nothing is offered to buy', () => {
  const jobs = { watches: sampleWatches };
  const kinds = (told: Ledger['told'], x: Partial<Ledger> = {}) => nowCards({ ...l, jobs, demo: true, told, ...x }, at('21:00')).map((k) => k.kind);
  assert.ok(kinds(undefined).includes('watch'), 'with no balance it is as before');
  const { lead } = homeCards({ ...l, jobs, demo: true, told: owing }, at('21:00'));
  assert.deepEqual([lead?.title, lead?.body], ['Your card bill comes first.', '₹28,845 is due on 9 January, and your bank has ₹5,990.']);
  assert.equal(kinds(owing).includes('watch'), false);
  // They went to buy it already, so how it went is still asked.
  assert.ok(kinds(owing, { jobs: { ...jobs, opened: { what: 'sample-headphones', day: '2026-12-26' } } }).includes('went'));
  const shops = (told: Ledger['told']) => planNudges({ ...l, jobs, demo: true, told }, at('09:00')).some((n) => n.about.startsWith('watch-'));
  assert.deepEqual([shops(undefined), shops(owing)], [true, false]);
});

test('while the month is short, a goal says how much is missing now, as its own page does', () => {
  assert.equal(goalKnown({ ...l, told: owing }, at('14:00'))?.note, '₹22,500 to go by 26 February');
});
