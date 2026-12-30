import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { BANK, ready, says, server, SPENT, watch } from './pretend.ts';
import { SAMPLE_NOW, sample } from './people.ts';
import type { World } from './context.ts';
import type { Reply } from './types.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { evidence } = await import('./evidence.ts');
const { judge } = await import('./proof.ts');
const { moneyText, nextMonthText } = await import('./facts.ts');
const { habitFacts } = await import('./tools/meant.ts');
const { orderText } = await import('./facts.ts');
const { numbersOf } = await import('./numbers.ts');

/** Whole answers as a model gave them in practice, about the sample month: a true one is said as it is, and only what is false goes. */

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined, lead: undefined, voiced: [] }); console.warn = () => {}; });
const inBank = (amount: number) => ({ ...sample, told: sample.told!.map((t) => (t.kind === 'balance' ? { ...t, amount } : t)) }) as unknown as World;
const tight = inBank(3100);
function bad(say: string, { l = sample, heard = '', told = '', noPay = 0 }: { l?: World; heard?: string; told?: string; noPay?: number } = {}) {
  const talk = Object.assign(newTalk(), { noPay });
  const given = numbersOf([heard]);
  const proof = evidence({ l, now: SAMPLE_NOW, talk, ran: [], given });
  // What a look at their month finds, as it does for a question about it.
  proof.facts.push(...habitFacts({ l, now: SAMPLE_NOW, talk }));
  proof.facts.push(...(orderText({ l, now: SAMPLE_NOW, talk, heard, lang: 'en-IN' } as never)?.facts ?? []));
  return judge(say, proof, `${say} ${heard}`).bad.map((x) => x.why);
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
test('the bank and a budget hold what they hold before the bills', () => {
  for (const say of [
  ]) assert.notDeepEqual(bad(say), [], say);
  for (const say of [
    'You have ₹32,730 in the bank now. After your bills, budgets and goal wallet are taken out, ₹13,731 is free to save.',
    'You can save ₹13,731 right now. That is what is left in the bank after all bills and budgets are taken out.',
    '₹4,190 is left across your budgets. That is what remains after what you have already spent.',
  ]) assert.deepEqual(bad(say), [], say);
});
test('with no pay supposed, nothing that counts it is said', () => {
  const without = (say: string) => bad(say, { noPay: 3 });
  for (const say of ['A usual month still leaves ₹18,398.', 'Plan ke baad ₹18,398 bachenge.', 'The bank has ₹32,730, and ₹18,398 stays over in January.']) { assert.notDeepEqual(without(say), [], say); }
  for (const say of ['With your usual pay a month leaves ₹18,398.', 'You have ₹32,730 in the bank.', 'A usual month takes ₹21,602.']) assert.deepEqual(without(say), [], say);
  assert.deepEqual(bad('A usual month leaves ₹18,398.'), []);
});
test('how long the bank lasts is worked out here, and never for a bank that is empty or unknown', () => {
  const ctx = (heard: string, l: World = sample) => ({ id: 'c1', l, now: SAMPLE_NOW, lang: 'en-IN', heard, earlier: '', talk: newTalk(), signal: new AbortController().signal, known: new Set(), given: new Set() }) as never;
  // (32,730 − 8,460 − 299) ÷ 21,602 is 1.109 months.
  for (const text of [nextMonthText(ctx('what if I earn nothing next month?')), moneyText('bank', ctx('how long will my money last?')), moneyText('free', ctx('how many months can I manage?'))]) assert.match(text, /lasts without pay: about 1 month and 3 days,/);
  assert.match(nextMonthText(ctx('what if I earn nothing next month?', tight)), /not at all/);
  assert.doesNotMatch(moneyText('bank', ctx('how much is in my bank?')), /lasts/);
  assert.doesNotMatch(nextMonthText(ctx('what if I earn nothing next month?', { ...sample, told: [] } as unknown as World)), /lasts/);
});

test('what is put aside, what is in a wallet and what the bank is for are told as they are', () => {
  const home = inBank(20_730);
  for (const [say, more] of [
    ['Finally, ₹6,050 is in the virtual wallet for the Goa trip goal.', {}],
    ['On 1 January, put ₹8,720 aside first for the card bill and the EMI.', { l: inBank(-4500) }],
    ['On 1 January, put aside ₹8,720 for these before anything else.', { l: tight }],
    ['First set aside ₹8,720 for the SBI card bill on 5 January and the Bajaj Finance EMI on 7 January.', { l: tight }],
    ['The ₹8,720 must be set aside on 1 January for the SBI card bill of ₹6,320 on 5 January and the Bajaj EMI of ₹2,400 on 7 January.', { l: tight }],
    ['The ₹9,570 must be paid no matter what. It is the card bill of ₹6,320, the loan of ₹2,400 and the insurance of ₹850.', {}],
    ['Until then, the ₹3,100 in the bank is for food, travel and what leaves on its own.', { l: tight }],
    ['The ₹3,100 already in the bank is for food, travel and small needs until the pay arrives.', { l: tight }],
    ['Put that ₹3,000 into a bank account or a fixed deposit instead.', {}],
    ['अभी बैंक में ₹1,731 बचा है सब देके।', { l: home }],
    ['You can lend ₹13,731 today. The rest, ₹6,269, would have to come from cutting spending or waiting for pay.', { heard: 'my cousin wants 20,000' }],
  ] as [string, object][]) assert.deepEqual(bad(say, more), [], say);
  for (const [say, more] of [
    ['₹8,720 is saved for the card bill and the EMI.', {}],
    ['₹6,320 is set aside for the SBI Card bill already.', {}],
    ['The ₹10,370 must be paid no matter what. It is the card bill of ₹6,320, the loan of ₹2,400 and the insurance of ₹850.', {}],
    ['The food budget has ₹3,100 in the bank.', { l: tight }],
    ['A usual month takes ₹7,998 in bills and spending.', {}],
    ['Card ka bill ₹1,170 hai, Blinkit ka.', {}],
    ['The card bill is ₹3,499, from Croma.', {}],
    ['A usual month leaves ₹18,398 over. After the EMI of ₹2,400 that leaves ₹15,998 of your pay.', {}],
    ['One small step this week: cut one quick grocery order, about ₹400 to ₹600 a month.', {}],
  ] as [string, object][]) assert.notDeepEqual(bad(say, more), [], say);
  for (const say of ['A usual month takes ₹7,998 in bills and ₹13,604 in everyday spending.', 'A usual month takes ₹21,602, including ₹7,998 of regular payments.', 'Card ka bill ₹6,320 hai, 5 January tak.']) assert.deepEqual(bad(say), [], say);
});
test('enough, a part of it, a day and a year are held to the amounts', () => {
  const phone = { heard: 'क्या मैं नया फ़ोन ले सकता हूँ 20,000 का?' };
  for (const [say, more] of [
    ['In January ₹18,398 stays. A usual month takes ₹21,602, so the plan leaves ₹3,204 more than normal spending.', {}],
    ['Stopping those four subscriptions saves ₹1,748 a year.', {}],
    ['₹13,731 बैंक में है।', {}],
    ['Stopping those four subscriptions saves ₹17,480 a year.', {}],
  ] as [string, object][]) assert.notDeepEqual(bad(say, more), [], say);
  for (const [say, more] of [
    ['You have ₹13,731 free. That is enough for the shoes.', { heard: 'can I buy shoes for 3,000?' }],
    ['You have ₹13,731 free. That is not enough for the phone.', phone],
    ['अभी ₹13,731 बैंक में है, जो इस महीने के बाकी खर्चों के बाद बचा है।', phone],
    ['The one-time saving is ₹13,731 in the bank today after all that is due.', {}],
    ['After the card bill of ₹6,320 due on 5 January and other regular payments, the free amount left to save is about ₹13,731 right now.', {}],
    ['Isse bank mein bache ₹3,100 se 1 January tak khana aur aana-jaana aaram se nikal jayega.', { l: tight }],
    ['Food took ₹5,160 and Groceries ₹4,100, together about two-thirds of all spending so far this month.', {}],
    ['Food aur Groceries milakar aadhe se zyada kharch ho gaya hai.', {}],
    ['Food took ₹5,160, more than a third of your spending this month.', {}],
    ['You owe ₹8,460 on your cards, and ₹6,320 of it is due on 5 January.', {}],
    ['The SBI Card bill is ₹6,320. It is due on 5 January.', {}],
    ['You reach the Goa trip goal in about 2 months, by 26 February.', { heard: 'is it for 26 February?' }],
    ['Paying the full bill of ₹6,320 instead of the minimum means no interest.', {}],
    ['Stopping those four subscriptions saves ₹1,748 a month.', {}],
    ['Stopping those four subscriptions saves ₹20,976 a year.', {}],
    ['The four subscriptions take ₹1,748 a month, which is ₹20,976 a year.', {}],
  ] as [string, object][]) assert.deepEqual(bad(say, more), [], say);
});
test('a price they named is theirs, a turn later too', async () => {
  const talk = newTalk();
  const next = async (heard: string) => (await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => sample, now: () => SAMPLE_NOW })(heard, on, s))).turn;
  for (const [heard, say] of [['Should I buy a 60,000 phone on EMI?', 'A phone of ₹60,000 is a lot for one pay.'], ['What would 12 months cost me a month?', 'The ₹60,000 is split over the months, before any interest or fees.']]) {
    server.asked = []; server.replies = [says(say)];
    assert.equal((await next(heard)).say, say);
  }
});
test('a card that is there may be spoken of, and one that is not goes with all that is said of it', async () => {
  const talk = newTalk();
  const say = 'The message is ready to send to your cousin. One tap on the card will open it. It says you can give ₹5,000 now.';
  const heard = 'write my cousin a message saying I can give 5,000 now';
  const turnOf = async (...replies: Reply[]) => { server.asked = []; server.replies = replies; return (await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => sample, now: () => SAMPLE_NOW })(heard, on, s))).turn; };
  const share = { calls: [{ id: 'm1', name: 'do', args: { what: 'share', item: 'My cousin', text: 'I can give you ₹5,000 now.' } }] } as unknown as Reply;
  const made = await turnOf(share, says(say), says('x'), says('x'));
  assert.deepEqual([made.by, made.say, made.cards.length], ['ai', say, 1]);
  const none = await turnOf(says(say), says(say), says(say), says(say));
  assert.doesNotMatch(none.say, /tap on the card|It says|is ready/);
  assert.equal(talk.turns.length, 0);
});
test('a tool is never named to them', async () => {
  ready('How much did I spend this month?', [SPENT]);
  server.replies = [says('Trust the ₹14,260 from the look. It is what went this month.')];
  assert.equal((await ask('which number is right, how much did I spend this month?')).say, 'Trust the ₹14,260. It is what went this month.');
});
test('one false sentence is taken out, and his answer stays when the first one stands', async () => {
  const say = 'You have ₹32,730 in the bank. Skipping cabs would keep ₹7,777 a month. Cook at home twice this week.';
  ready('How much is in my bank?', [BANK]);
  server.replies = [says(say), says(say)];
  const turn = await ask('how much is in my bank?');
  assert.deepEqual([turn.by, turn.say], ['ai', 'You have ₹32,730 in the bank. Cook at home twice this week.']);
});
