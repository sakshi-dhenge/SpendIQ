import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Spend } from '../../core/types.ts';
import type { World } from './context.ts';
import type { AgentCtx } from './run.ts';
import type { Prepared } from './types.ts';
import { calls, formFor, says, server, watch } from './pretend.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { TOOL } = await import('./tools/index.ts');
const { argsProblem } = await import('./tools.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
const { moneyNow } = await import('../../core/moneyNow.ts');
const { rupees } = await import('../../core/format.ts');

const NOW = new Date(DEMO_NOW);
const friend: Spend = { id: 'f1', at: '2026-12-20T19:00:00', merchant: 'Fatima Demowala', amount: 9000, categoryId: 'other', source: 'sms', place: { name: 'Fatima Demowala', kind: 'person', by: 'you' } };
const world = (more = {}) => ({ categories: seedCategories, spends: [...earlierSpends, ...seedSpends, friend], told: seedTold, skips: [], wishes: [], goal: seedGoal, profile: { lang: 'en-IN' }, watches: [], ...more }) as unknown as World;
const l = world();
const ctxOf = (more: Partial<AgentCtx> = {}): AgentCtx => ({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => NOW, ...more });
const ask = (heard: string, ctx = ctxOf()) => watch((on, s) => agentFor(ctx)(heard, on, s));
const ready = (question: string, looks: Prepared['looks'], kind: Prepared['kind'] = 'fact') => { server.form = async (x) => { asks.push(x); return { form: formFor(question, looks, kind) }; }; };
let asks: unknown[] = [];
/** A look-up by itself, for what it says. */
async function look(name: 'find' | 'read' | 'ahead' | 'month' | 'calc', args: object, heard = '', of = l, known: number[] = []) {
  assert.equal(argsProblem(name, args), undefined);
  return TOOL[name].run(args as never, { id: 'c1', l: of, now: NOW, lang: 'en-IN', heard, earlier: '', talk: newTalk(), signal: new AbortController().signal, given: new Set(known), known: new Set(known), done: new Set() } as never);
}
beforeEach(() => { asks = []; Object.assign(server, { mode: 'live', standIn: false, asked: [], replies: [], form: undefined }); console.warn = () => {}; });

test('the question is understood with names only, and he answers with what was looked up for it', async () => {
  ready('How much did I give person_1 this month?', [{ name: 'find', args: { of: ['person_1'], when: 'this_month' } }]);
  server.replies = [says('You gave person_1 ₹9,000 this month, on 20 December.')];
  const { turn } = await ask('hmm so what went to Fatima Demowala, zigzag');
  const sent = JSON.stringify(asks[0]);
  assert.ok(!/Fatima/.test(sent + JSON.stringify(server.asked)), 'no name leaves the phone');
  assert.ok(!/₹/.test(sent), 'and no amount goes to whoever only has to understand the question');
  assert.equal(server.asked[0].brief.money, undefined, 'he isn’t handed a sheet of figures either');
  assert.match(server.asked[0].steps[0].results[0].text, /^RESULT: ₹9,000, person_1, in December/);
  assert.match(server.asked[0].steps[1].results[0].text, /^Paid to person_1 in December, 1 to 26 Dec: ₹9,000 in 1 payment\./);
  assert.equal(turn.say, 'You gave Fatima Demowala ₹9,000 this month, on 20 December.');
});

test('two readings with other figures are both worked out, and the talk goes on from the one he told', async () => {
  const ctx = ctxOf(), [month, ever] = ['this_month', 'ever'].map((when) => formFor('How much went on food?', [{ name: 'find', args: { of: ['food'], when } }]));
  server.form = async (x) => { asks.push(x); return { form: month, other: ever }; };
  const total = /₹[\d,]+/.exec((await look('find', { of: ['food'], when: 'ever' })).text)![0];
  server.replies = [says(`Food took ${total} in all.`)];
  assert.equal((await ask('zigzag food thing', ctx)).turn.by, 'ai');
  const told = server.asked[0].steps.flatMap((s) => s.results.map((x) => x.text));
  assert.ok(told[0].startsWith('READING 1') && told[1].startsWith('READING 2') && told[1].includes(total));
  server.replies = [says('That is all.')];
  await ask('zigzag and then', ctx);
  assert.equal((asks[1] as { before: { form: { parts: { when: string }[] } }[] }).before[0].form.parts[0].when, 'ever');
});

test('a right answer is never thrown away, however long it is or whatever it is called', async () => {
  ready('What would stopping Netflix keep in a year?', [{ name: 'read', args: { topic: 'regular' } }], 'save');
  const long = `Stopping it keeps **₹600** over three months. ${'It is one of the few that renew by themselves. '.repeat(14)}`;
  server.replies = [calls(['calc', { steps: [{ what: 'three months of it', sum: '200 * 3', unit: 'rupees' }] }]), says(long)];
  const { turn } = await ask('zigzag what if 200 a month stops');
  assert.equal(turn.by, 'ai');
  assert.match(turn.say, /^Stopping it keeps \*\*₹600\*\*/);
  assert.ok(turn.say.split(/\s+/).length <= 130, 'only its end is cut');
});

test('an amount that stands nowhere goes back once with every tool still there, and is never said', async () => {
  ready('How much went on food this month?', [{ name: 'find', args: { of: ['food'], when: 'this_month' } }]);
  server.replies = [says('Food took ₹7,777 this month.'), says('Food took ₹5,160 this month.')];
  assert.equal((await ask('zigzag food thing')).turn.say, 'Food took ₹5,160 this month.');
  assert.match(server.asked[1].steps.at(-1)!.results[0].text, /7,777/);
  assert.equal(server.asked[1].last, undefined);

  server.replies = [says('Food took ₹7,777 this month.'), says('Food took ₹8,888 this month.')];
  const { turn } = await ask('zigzag food thing');
  assert.equal(turn.by, 'phone');
  assert.match(turn.say, /5,160/, 'what was asked for first still answers');
});

test('a price of a lakh and more is still known in the next question', async () => {
  const ctx = ctxOf();
  ready('Can I buy a bike for ₹2,10,000?', [{ name: 'ahead', args: { spend: 210000, what: 'bike' } }], 'afford');
  server.replies = [says('Not yet.'), says('Not in June either.')];
  await ask('bike for 2.1 lakh?', ctx);
  await ask('what if i wait till june', ctx);
  assert.equal(asks.length, 2);
  assert.match(JSON.stringify(asks[1]), /2,10,000/);
});

test('without any answer nothing else is told in its place', async () => {
  ready('How much is a three month stash of rent?', [{ name: 'month', args: { months: 3 } }, { name: 'read', args: { topic: 'goals' } }], 'plan');
  server.replies = [new Error('offline')];
  const { turn } = await ask('zigzag stash of three months');
  assert.deepEqual([turn.by, turn.cards.length, /₹/.test(turn.say), turn.next], ['phone', 0, false, ['zigzag stash of three months']]);
});

test('a follow-up says what is new, and speaks of no results', async () => {
  const ctx = ctxOf();
  ready('How much went on food this month?', [{ name: 'find', args: { of: ['food'], when: 'this_month' } }]);
  server.replies = [says('Food took ₹5,160 this month. That is 20 payments.')];
  await ask('zigzag food thing', ctx);
  ready('And how many payments was it?', [{ name: 'find', args: { of: ['food'], when: 'this_month', by: 'place' } }]);
  server.replies = [says('The results show that it was 20 payments. Food took ₹5,160 this month.')];
  assert.equal((await ask('zigzag how many', ctx)).turn.say, 'It was 20 payments.');
  const [before] = (asks[1] as { before: { form: { parts: unknown[] } }[] }).before;
  assert.deepEqual(before.form.parts, [{ id: 'p1', get: 'spent', of: ['food'], when: 'this_month' }], 'the form before goes along, so that only what is new is changed');
  ready('Where was the food money spent?', [{ name: 'find', args: { of: ['food'], when: 'this_month', by: 'place' } }]);
  server.replies = [says('Food took ₹5,160 this month. The largest place is Swiggy with ₹1,831.')];
  await ask('zigzag where', ctx);
  server.replies = [says('Food took ₹5,160 this month. The largest place is Swiggy with ₹1,831.')];
  assert.match((await ask('zigzag where again', ctx)).turn.say, /Swiggy with ₹1,831/, 'the sentence that answers stays, also when it was said before');
});

test('find tells never seen, not then and nothing apart', async () => {
  assert.match((await look('find', { of: ['food'], when: 'this_month' })).text, /^Spent on Food in December, 1 to 26 Dec: ₹5,160 in 20 payments\./);
  assert.match((await look('find', { of: ['zanzibar cruises'], when: 'ever' })).text, /^No payment to "zanzibar cruises" was ever seen/);
  assert.match((await look('find', { of: ['all'], when: '2024-01' })).text, /^Not known: .*Never say that it was ₹0/);
  assert.match((await look('find', { of: ['all'], when: '2027-03-02' })).text, /is still to come/, 'what is to come was never paid');
  assert.match((await look('find', { of: ['Fatima Demowala'], when: 'ever' }, 'Did she pay me back?')).text, /^RESULT: it can't be told whether any of it was given back/);
});

test('find tells what is still to come, and which one was the last', async () => {
  const until = (await look('find', { of: ['all'], when: '2026-12-20 to 2027-01-05' })).text;
  assert.match(until, /\nStill to come from today until 5 Jan, as far as their payments show: .*₹[\d,]+ on \d+ (?:Dec|Jan)/);
  assert.match((await look('find', { of: ['subscriptions'], when: 'ever' }, 'When is my next subscription due?')).text, /^RESULT: the next one is still to come: .+ on \d+ (?:Dec|Jan)/);
  assert.doesNotMatch((await look('find', { of: ['subscriptions'], when: 'ever' }, 'How much went on subscriptions?')).text, /still to come/i);
  assert.match((await look('find', { of: ['food'], when: 'ever' }, 'What was the last thing I ordered?')).text, /^RESULT: the last one: ₹[\d,]+ to .+ on 2\d Dec\./);
});

test('without pay, how long it lasts is told first, also when one bank is not known', async () => {
  assert.match((await look('ahead', { pay_on: 'never' }, 'How long will my money last?')).text, /RESULT: with .+ paid and nothing coming in, the bank reaches until about \d+ \w+/);
  const two = world({ told: [...l.told!, { kind: 'came', account: 'Kotak', at: '2026-12-20T10:00:00', amount: 500 }] });
  assert.match((await look('ahead', { pay_on: 'never' }, 'How long will my money last?', two)).text, /^RESULT: with (?:nothing coming in, the ₹[\d,]+ that is known, less the ₹[\d,]+ owed on cards, lasts for about \d+\.\d months|.+ the bank reaches)/m);
});

test('ahead begins with the same free as Home, and takes off what they suppose', async () => {
  const free = Math.round(moneyNow({ ...l, told: l.told ?? [] }, NOW, l.choices).free!.free);
  assert.match((await look('ahead', {})).text, new RegExp(`^RESULT: ${rupees(free).replace(/[₹,]/g, '.')} is free to spend before the pay`));
  assert.match((await look('ahead', { spend: 1000 })).text, new RegExp(`^VERDICT: yes, ₹1,000 fits now\\. ${rupees(free - 1000).replace(/[₹,]/g, '.')} is still free`));
  assert.match((await look('ahead', { spend: free + 500 })).text, /^VERDICT: no, .* so ₹500 is missing/);
  assert.match((await look('ahead', { spend: 1000 }, '', world({ told: [] }))).text, /^VERDICT: it can't be told, neither yes nor no/, 'an unknown balance is no yes');
});

test('ahead stops what leaves by itself, and says when a name is nothing they pay', async () => {
  const [one, stopped] = [await look('ahead', {}), await look('ahead', { skip: ['Video streaming'] })];
  assert.match(stopped.text, /RESULT: stopping Video streaming leaves ₹299 a month more, and ₹299 of that already before the pay/);
  assert.notEqual(stopped.text, one.text);
  assert.match((await look('ahead', { skip: ['zumba'] })).text, /Nothing was taken off for zumba/);
});

test('until a day months away every pay counts, and every month takes its part', async () => {
  const text = (await look('ahead', { spend: 20000, what: 'trip', on: '2027-04-15' })).text;
  assert.match(text, /VERDICT: yes, ₹20,000 fits on 15 Apr, if every month until then goes as usual\. 4 pays come by then/);
  const [, there, takes] = /comes, so ₹([\d,]+) is there\. A usual month then takes ₹([\d,]+)/.exec(text)!.map((x) => Number(x.replace(/,/g, '')));
  const by = Number(/what they leave comes to ₹([\d,]+)/.exec(text)![1].replace(/,/g, ''));
  // What is free then has every month paid until the pay after that day, as "free" has today.
  assert.equal(by, there + 3 * 40000 - 4 * takes);
});

test('who can’t pay all that is due gets a way through that the bank can pay', async () => {
  const poor = (due: string) => world({ told: l.told!.map((t) => (t.kind === 'balance' ? { ...t, amount: 1200, at: DEMO_NOW } : t.kind === 'bill' ? { ...t, due } : t)) });
  const now = (await look('ahead', {}, '', poor('2026-12-28'))).text;
  assert.match(now, /What can be done with the ₹1,200 in the bank, in this order: 1\. at least the minimum of the .+ bill, ₹320, on 28 Dec/);
  assert.match(now, /the rest of the .+ bill, ₹\S+, on 1 Jan, when the pay comes/);
  assert.match((await look('ahead', {}, 'what should I do first', poor('2027-01-05'))).text, /nothing that can't wait is due before the pay/);
});

test('month adds up a month with what they name', async () => {
  const { text } = await look('month', { pay: 50000, everyday: 10000, save: 5000 });
  assert.match(text, /^₹50,000 a month is ₹10,000 more than their pay now, ₹40,000\.\nRESULT: yes, it fits: ₹50,000 comes in/);
  const [pay, apart, , there] = text.split('\n')[1].match(/₹[\d,]+/g)!.map((x) => Number(x.replace(/\D/g, '')));
  assert.deepEqual([pay, there], [50000, 50000 - apart - 5000]);
  assert.match(text, new RegExp(`With ₹10,000 for everyday spending .${(there - 10000).toLocaleString('en-IN')} stays`));
});

test('calc works out his own formula, and only from amounts that are known', async () => {
  const steps = [{ what: 'still to save', sum: '62000 - 20000', unit: 'rupees' }, { what: 'a month for it', sum: 's1 / 3', unit: 'rupees' }];
  assert.match((await look('calc', { steps }, '', l, [62000, 20000])).text, /₹42,000[^]*₹14,000/);
  assert.equal((await look('calc', { steps }, '', l, [62000])).failed, true, 'an amount nobody gave is made up');
});

test('find tells the whole of a shared bill, a payment by its amount, and everyday spending by itself', async () => {
  const shared = seedSpends.find((s) => s.shared)!;
  const split = await look('find', { of: [shared.merchant], when: 'this_month' }, `why does it show ${shared.amount}?`);
  assert.ok(split.text.includes(`a bill of ${rupees(shared.shared!.paid)}, paid whole and split between ${shared.shared!.people} people`), split.text);
  assert.match((await look('find', { of: ['3499'], when: 'ever' })).text, /₹3,499 in 1 payment\.\nIt was: 6 Nov Croma/);
  assert.match((await look('find', { of: ['all'], when: 'this_month' }, 'just my everyday spending')).text, /^RESULT: everyday spending in December, 1 to 26 Dec: ₹/);
});

test('a card tells what was paid to it before, and what it took in fees', async () => {
  const [account, day] = ['SBI Card 82', (n: number) => `2026-12-${String(n).padStart(2, '0')}T10:00:00`];
  const fee: Spend = { id: 'fee', at: day(3), merchant: 'Bank charges, late payment fee', amount: 500, categoryId: 'other', source: 'sms', account };
  const of = world({ spends: [...seedSpends, fee], told: [...seedTold, { kind: 'paid', account: 'SBI Card card', at: day(4), amount: 5100 }] });
  const { text } = await look('read', { topic: 'cards' }, 'did I pay it already?', of);
  assert.match(text, /Paid to it before, for older bills: ₹5,100 on 4 Dec\./, 'also when that message left the number of the card out');
  assert.match(text, /It took fees and interest: ₹500 in December\./);
  assert.match((await look('find', { of: ['SBI Card'], when: 'ever' }, 'how much did I pay SBI?', of)).text, /₹5,100 was paid to the SBI Card on 4 Dec/);
});

test('a budget at another amount changes the month by that much, and free money is told a day when asked', async () => {
  const groceries = seedCategories.find((c) => c.id === 'groceries')!;
  assert.match((await look('month', { budget: 'groceries', limit: groceries.limit - 1000 })).text, /^RESULT: with Groceries at ₹[\d,]+, its limit is ₹1,000 a month lower/);
  assert.match((await look('ahead', {}, 'how much is that per day?')).text, /Spread evenly that is ₹[\d,]+ a day for the \d days from today/);
  assert.match((await look('calc', { steps: [{ what: 'with the tip', sum: '1860*1.05' }, { what: 'each', sum: 's1/4' }] }, '', l, [1860, 5, 4])).text, /s2, each: s1\/4 = ₹488/);
});

test('an answer that can’t stand gives way to the phone’s own, and never to "I can’t"', async () => {
  const looks: Prepared['looks'] = [{ name: 'read', args: { topic: 'cut_back' } }, { name: 'read', args: { topic: 'budgets' } }];
  const wrong = () => says('The most you can save by choices that are yours alone is **₹7,777 a month**.');
  ready('Where could I save the most this month?', looks, 'save');
  server.replies = [wrong(), wrong()];
  assert.match((await ask('zigzag where to keep more')).turn.say, /₹[\d,]+\*{0,2} you could keep each month/);
  ready('Where could I save the most this month?', looks, 'save');
  const sum = () => calls(['calc', { steps: [{ what: 'all', sum: '3000+2400' }] }]);
  server.replies = [sum(), sum(), wrong(), wrong()];
  assert.match((await ask('zigzag where to keep more')).turn.say, /₹[\d,]+\*{0,2} you could keep each month/);
});
