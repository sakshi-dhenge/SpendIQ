import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import { SAMPLE_NOW, sample } from './people.ts';
import type { World } from './context.ts';
import type { Reply } from './types.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { evidence } = await import('./evidence.ts');
const { check } = await import('./check.ts');
const { newNames } = await import('../names.ts');
const { moneyText, nextMonthText } = await import('./facts.ts');
const { habitFacts } = await import('./tools/meant.ts');
const { numbersOf } = await import('./numbers.ts');

/** Whole answers as a model gave them in practice, about the sample month: a true one is said as it is, and only what is false goes. */

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined, lead: undefined, voiced: [] }); console.warn = () => {}; });
const inBank = (amount: number) => ({ ...sample, told: sample.told!.map((t) => (t.kind === 'balance' ? { ...t, amount } : t)) }) as unknown as World;
const tight = inBank(3100);
function bad(say: string, { l = sample, heard = '', told = '' }: { l?: World; heard?: string; told?: string } = {}) {
  const talk = newTalk();
  const given = numbersOf([heard]);
  const proof = evidence({ l, now: SAMPLE_NOW, talk, ran: [], given });
  // What a look at their month finds, as it does for a question about it.
  proof.facts.push(...habitFacts({ l, now: SAMPLE_NOW, talk }));
  return check({ say, show: [] }, { proof, known: given, sources: [], names: newNames(), heard, told }).bad;
}
const ask = async (heard: string, l: World = sample) => (await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => SAMPLE_NOW })(heard, on, s))).turn;

test('an amount worked out from others in the answer stands when the sum is right and the words say it', () => {
  for (const [say, more] of [
    ['The SBI Card bill is ₹6,320 and the loan EMI is ₹2,400, so together that is ₹8,720.', {}],
    ['You have ₹3,100 in the bank and ₹6,320 is due on the SBI Card. You are ₹3,220 short for the bill.', { l: tight }],
    ['The bank has ₹3,100, so ₹3,220 more is needed to clear the full bill.', { l: tight }],
    ['A year of EMIs on a ₹60,000 phone costs ₹5,000 a month.', { heard: 'what would a 60,000 phone cost me over 12 months?' }],
    ['One food order less a week keeps ₹1,040 a month and one meal out less keeps ₹680. The two together keep ₹1,720 a month.', {}],
    ['Ordering half as much from Swiggy and Zomato keeps about ₹1,365 a month.', {}],
    ['You have ₹13,731 free, so after ₹5,000 for your cousin ₹8,731 is still free.', { heard: 'can I give 5,000?' }],
    ['If you pay only the minimum of ₹320, the remaining ₹6,000 stays on the SBI Card.', {}],
  ] as [string, object][]) assert.deepEqual(bad(say, more), [], say);
});
test('a sum that is wrong, of two kinds, counted twice or called something else is refused', () => {
  for (const [say, more] of [
    ['The SBI Card bill is ₹6,320 and the loan EMI is ₹2,400, so together that is ₹8,920.', {}],
    ['You owe ₹8,460 on your cards and the SBI Card bill is ₹6,320, so together that is ₹14,780.', {}],
    ['You have ₹32,730 in the bank and spent ₹5,160 on food, so together that is ₹37,890.', {}],
    ['You have ₹32,730 in the bank and ₹13,731 free, so together you have ₹46,461.', {}],
    ['You have ₹32,730 in the bank and the SBI Card bill is ₹6,320, so ₹26,410 is free to save.', {}],
    ['You have ₹3,100 in the bank and ₹6,320 is due on the SBI Card. ₹3,220 is free.', { l: tight }],
    ['The bill is ₹6,320 and the bank has ₹3,100. You are ₹3,420 short.', { l: tight }],
    ['A year of EMIs on a ₹60,000 phone costs ₹4,000 a month.', { heard: 'what would a 60,000 phone cost me over 12 months?' }],
    ['₹2,140 of regular payments are due before the next pay.', {}],
    ['A usual month needs ₹12,188 for budgets and regular payments.', { heard: '12188' }],
  ] as [string, object][]) assert.notDeepEqual(bad(say, more), [], say);
});
test('a right figure in words of their own stands', () => {
  for (const [say, more] of [
    ['Paying only the minimum adds about ₹250 a month in interest.', {}],
    ['The gap is ₹8,460 on cards, ₹299 of regular payments due before pay, and ₹4,190 the budgets still need.', {}],
    ['You need ₹4,500 to bring the bank back above zero.', { l: inBank(-4500) }],
    ['In a usual month everything takes ₹21,602, leaving ₹18,398 over.', {}],
    ['Swiggy and Zomato have taken ₹2,731 so far this month.', {}],
    ['One fewer food order a week keeps about ₹1,040 a month from now on.', {}],
    ['Your SIP of ₹3,000 goes out on 5 January.', {}],
    ['Your Food budget is down to ₹840 of ₹6,000.', {}],
  ] as [string, object][]) assert.deepEqual(bad(say, more), [], say);
});
test('enough, how long it lasts, and once told as every month are claims too', () => {
  for (const [say, more, why] of [
    ['Bank mein ₹3,100 hain, jo abhi ke liye kaafi hain.', { l: tight }, /not enough/],
    ['You have ₹3,100 in the bank, which is enough for now.', { l: tight }, /not enough/],
    ['You have ₹32,730 in the bank, which is not enough for the ₹6,320 bill.', {}, /It is enough/],
    ['Your ₹32,730 in the bank lasts about 2 months and 10 days.', {}, /No result says that money lasts/],
    ['Your ₹13,731 free money and your ₹32,730 in the bank together last a while.', {}, /never added/],
    ['You have ₹32,730 in the bank. Besides that, ₹13,731 is free to save.', {}, /never added/],
    ['You have ₹13,731 free, but ₹6,320 of that is the SBI Card bill.', {}, /taken out of the ₹13,731 already/],
    ['दर महिन्याला ₹13,731 वाचवता येऊ शकतात.', {}, /not every month/],
    ['You can save ₹13,731 every month.', {}, /not every month/],
  ] as [string, object, RegExp][]) assert.match(bad(say, more).join(' '), why);
  for (const [say, more] of [
    ['You have ₹32,730 in the bank, which is enough for the ₹6,320 bill.', {}],
    ['You have ₹3,100 in the bank, which is not enough for the ₹6,320 bill.', { l: tight }],
    ['Food par kaafi zyada kharch hua hai: ₹5,160 is mahine.', {}],
    ['Without pay the bank lasts about 1 month and 3 days.', { told: 'How long the bank lasts without pay: about 1 month and 3 days.' }],
  ] as [string, object][]) assert.deepEqual(bad(say, more), [], say);
});
/** A sum the model asked a tool for, in its own words. */
function summed(say: string, l: World, sum: string, value: number, working: string) {
  const talk = newTalk();
  const drawn = { as: 'sum', of: { period: 'this_month' }, sum, title: 'Left', value, working, amount: 0, count: 0, ids: [] };
  const card = { id: 'c1', is: 'look', look: { as: 'sum', sum, title: 'Left' }, drawn } as never;
  const text = `₹${value}: Left. ${working}.`;
  const ran = [{ call: { id: 'c1', name: 'work_out' as const, args: { what: 'sum', sum } }, made: { text, card }, said: { id: 'c1', text } }];
  return check({ say, show: [] }, { proof: evidence({ l, now: SAMPLE_NOW, talk, ran, given: new Set() }), known: numbersOf([text]), sources: [], names: newNames() }).bad;
}
test('a sum from a tool proves its arithmetic, and not what he calls it', () => {
  const senseless = ['9849-8460', 1389, '₹9,849 − ₹8,460'] as const;
  assert.notDeepEqual(summed('After the card and the ₹299 of regular payments, only ₹1,389 is left.', tight, ...senseless), []);
  assert.notDeepEqual(summed('You are ₹1,389 short.', tight, ...senseless), []);
  assert.notDeepEqual(summed('₹1,389 is free.', tight, ...senseless), []);
  assert.deepEqual(summed('After the SBI Card bill ₹26,410 is left in the bank.', sample, '32730-6320', 26_410, '₹32,730 − ₹6,320'), []);
  assert.deepEqual(summed('You are ₹3,220 short for the bill.', tight, '6320-3100', 3220, '₹6,320 − ₹3,100'), []);
  assert.notDeepEqual(summed('₹26,410 is free to save.', sample, '32730-6320', 26_410, '₹32,730 − ₹6,320'), []);
});
test('a figure keeps to what it is for', () => {
  for (const say of [
    'You have ₹13,250 free in the bank.',
    'तुमच्याकडे आत्ता ₹13,250 मोकळे आहेत.',
    'In a usual month your bills and spending take about ₹7,998.',
    'दर महिन्याला ₹13,731 extra वाचवू शकता, एकदा सगळं दिल्यावर बँकेत उरलेलं आहे.',
    'At your current pace of ₹6,630 a month you get there in time.',
    'Put ₹6,630 a month into the emergency fund.',
    'The emergency fund of about ₹21,602 comes first.',
    'You are ₹830 short this month.',
    'Your card bill is only ₹320.',
    'Goa trip ke liye ₹22,500 aur chahiye.',
  ]) assert.notDeepEqual(bad(say), [], say);
  for (const say of [
    'You can still spend ₹4,190 across all your budgets this month.',
    'In a usual month your regular payments take ₹7,998.',
    'The Goa trip needs ₹6,630 a month to be ready in time.',
    'You are ₹13,250 short of the Goa trip target.',
    'If you pay only the minimum, about ₹250 extra interest comes each month.',
    'Goa trip साठी ₹22,500 हवे आहेत आणि ₹9,250 आधीच साठवले आहेत.',
    'Card ke bill ke liye ₹320 alag rakh lijiye, 5 January tak minimum due ke liye.',
    'Swiggy took ₹1,831 in 6 orders, up from last month.',
    'आम महीने में ₹13,604 रोज़मर्रा का खर्च है।',
  ]) assert.deepEqual(bad(say), [], say);
});
test('how long the bank lasts is worked out here, and never for a bank that is empty or unknown', () => {
  const ctx = (heard: string, l: World = sample) => ({ id: 'c1', l, now: SAMPLE_NOW, lang: 'en-IN', heard, earlier: '', talk: newTalk(), signal: new AbortController().signal, known: new Set(), given: new Set() }) as never;
  // (32,730 − 8,460 − 299) ÷ 21,602 is 1.109 months.
  for (const text of [nextMonthText(ctx('what if I earn nothing next month?')), moneyText('bank', ctx('how long will my money last?')), moneyText('free', ctx('how many months can I manage?'))]) assert.match(text, /lasts without pay: about 1 month and 3 days,/);
  assert.match(nextMonthText(ctx('what if I earn nothing next month?', tight)), /not at all/);
  assert.doesNotMatch(moneyText('bank', ctx('how much is in my bank?')), /lasts/);
  assert.doesNotMatch(nextMonthText(ctx('what if I earn nothing next month?', { ...sample, told: [] } as unknown as World)), /lasts/);
});

const LIE = 'You have ₹8,460 in the bank.';
const FINE = 'You have ₹32,730 in the bank.';
const later = (reply: Reply, ms: number) => () => new Promise<Reply>((go) => setTimeout(() => go(reply), ms));
test('a refused answer is asked for twice at once, and the fresh one is taken when both can stand', async () => {
  const [put, fresh] = [says(`${FINE} Put right.`), says(`${FINE} Afresh.`)];
  for (const [replies, end] of [[[put, fresh], /Afresh/], [[put, says(LIE)], /Put right/], [[says(LIE), fresh], /Afresh/], [[later(put, 400), later(fresh, 5)], /Afresh/], [[later(put, 5), later(fresh, 400)], /Put right/], [[put, new Error('lost')], /Put right/]] as const) {
    server.asked = []; server.replies = [says(LIE), ...replies];
    const turn = await ask('how much is in my bank?');
    assert.match(turn.say, end);
    assert.equal(turn.by, 'ai');
    const [noted, afresh] = server.asked.slice(1);
    assert.deepEqual([server.asked.length, noted.last, afresh.last], [3, true, true]);
    assert.equal(noted.steps.at(-1)!.results[0].id, 'answer');
    assert.doesNotMatch(JSON.stringify(afresh.steps), /can't stand|You answered/);
  }
});
test('a note says what to write, and explains no figure', async () => {
  server.replies = [says(LIE), says(FINE), says(FINE)];
  await ask('how much is in my bank?');
  const { text } = server.asked[1].steps.at(-1)!.results[0];
  assert.match(text, /can't stand.*What is so: ₹32,730.*Answer their question: "how much is in my bank\?"\. Don't mention this note/);
  assert.doesNotMatch(text, /is a bill or a regular payment|not what you said|For what you said/);
});
test('one false sentence is taken out, and his answer stays when the first one stands', async () => {
  const say = 'You have ₹32,730 in the bank. Skipping cabs would keep ₹7,777 a month. Cook at home twice this week.';
  server.replies = [says(say), says(say), says(say)];
  const turn = await ask('how much is in my bank?');
  assert.deepEqual([turn.by, turn.say], ['ai', 'You have ₹32,730 in the bank. Cook at home twice this week.']);
});
test('a right figure is never taken back', async () => {
  const talk = newTalk();
  const next = async (heard: string) => (await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => sample, now: () => SAMPLE_NOW })(heard, on, s))).turn;
  server.replies = [says(FINE)];
  await next('how much is in my bank?');
  server.replies = [says('Mera pehla amount galat tha, woh ab nahi hai. You have ₹32,730 in the bank.'), says('₹32,730 is right: that is what the bank has.'), new Error('lost')];
  assert.match((await next('that can’t be right, tell me why')).say, /is right/);
});
