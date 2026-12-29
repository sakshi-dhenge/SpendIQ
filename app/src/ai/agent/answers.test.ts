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
  assert.notDeepEqual(summed('A usual month needs ₹12,188.', sample, '4190+7998', 12_188, '₹4,190 + ₹7,998'), []);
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
test('what a change keeps is a figure of that very change', () => {
  for (const say of [
    'One fewer order a week keeps about ₹260 a month.',
    'One fewer order a week keeps about ₹300 a month for you.',
    'One order fewer a week keeps about ₹700 a month.',
    'One fewer order a week keeps about ₹400 to ₹500 a month.',
    'A month of food orders cut in half keeps about ₹1,200 a month.',
    'One of them fewer a week keeps about ₹600 a month in Food.',
    'Skip one food order a week. That keeps about ₹260 a month.',
    'Ek order Swiggy ya Zomato se kam kijiye, lagbhag ₹260 bachega mahine ke.',
    'डिलिव्हरी ॲप्सचे ऑर्डर आठवड्यातून एक कमी करा, याने महिन्याला सुमारे ₹260 वाचतील.',
    'हफ़्ते में एक ऑर्डर कम करने से हर महीने करीब ₹680 बचेंगे।',
  ]) assert.notDeepEqual(bad(say), [], say);
  for (const say of [
    'One fewer order a week keeps about ₹1,000 a month.',
    'One fewer food order a week keeps about ₹1,040 a month, and one fewer meal out a week keeps about ₹680 a month.',
    'One fewer online order a month keeps about ₹900 a month.',
    'Skip one food order a week. That keeps about ₹1,040 a month.',
    'Swiggy aur Zomato ke order aadhe karne se ₹1,300 mahine ke bachenge.',
    'हफ़्ते में एक ऑर्डर कम करने से महीने के ₹1,040 बचेंगे।',
    'सभी बदलाव मिलकर हर महीने ₹3,229 बचाते हैं, और शुरुआत हफ़्ते में एक खाने का ऑर्डर कम करने से करें।',
    'Skip one food order this week to keep about ₹260 in Food.',
    'One fewer order a week also helps your Food budget, which has only ₹840 left.',
  ]) assert.deepEqual(bad(say), [], say);
});
test('the bank and a budget hold what they hold before the bills', () => {
  for (const say of [
    'There is ₹32,730 in the bank now. That is what is there after the bills and the budgets are taken out.',
    'आपके खाते में ₹32,730 हैं, सब देने के बाद भी।',
    'You can still spend ₹4,190 across all your budgets this month. That is what is left after your regular payments are taken out.',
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
test('how long the bank lasts is no other time, and one amount is not two things', () => {
  const told = 'How long the bank lasts without pay: about 1 month and 3 days, when a month takes what a usual one does.';
  assert.match(bad('It will take you about 1 month and 3 days to build a full emergency fund.', { told }).join(' '), /how long the bank lasts/);
  assert.deepEqual(bad('Without pay the bank lasts about 1 month and 3 days.', { told }), []);
  assert.notDeepEqual(bad('The ₹8,460 is what the cards and budgets still need.'), []);
  assert.deepEqual(bad('The cards need ₹8,460 and the budgets still need ₹4,190.'), []);
  // What is needed for a wedding, and what is saved for a trip.
  for (const say of ['Shaadi ke liye ₹15,000 chahiye. Goa trip ke liye ₹9,250 jama hain. Abhi total bachat ₹24,250 hai.', 'The wedding needs ₹15,000 and ₹9,250 is saved for the Goa trip, so together that is ₹24,250.']) assert.notDeepEqual(bad(say, { heard: 'a wedding in February needs 15,000' }), [], say);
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
    ['अभी बैंक में ₹20,730 बचा है सब देके।', { l: home }],
    ['The food budget has ₹3,100 in the bank.', { l: tight }],
    ['A usual month takes ₹7,998 in bills and spending.', {}],
    ['Card ka bill ₹1,170 hai, Blinkit ka.', {}],
    ['The card bill is ₹3,499, from Croma.', {}],
    ['A usual month takes ₹21,602, including the ₹32,730 in the bank and the ₹6,320 card bill due on 5 January.', {}],
    ['In a good month, keep aside ₹21,602 for a usual month. That is what January takes if it goes like a usual month, including the ₹32,730 in the bank.', {}],
    ['A usual month leaves ₹18,398 over. After the EMI of ₹2,400 that leaves ₹15,998 of your pay.', {}],
    ['One small step this week: cut one quick grocery order, about ₹400 to ₹600 a month.', {}],
  ] as [string, object][]) assert.notDeepEqual(bad(say, more), [], say);
  for (const say of ['A usual month takes ₹7,998 in bills and ₹13,604 in everyday spending.', 'A usual month takes ₹21,602, including ₹7,998 of regular payments.', 'Card ka bill ₹6,320 hai, 5 January tak.']) assert.deepEqual(bad(say), [], say);
});
test('enough, a part of it, a day and a year are held to the amounts', () => {
  const phone = { heard: 'क्या मैं नया फ़ोन ले सकता हूँ 20,000 का?' };
  for (const [say, more] of [
    ['अभी ₹13,731 बैंक में है, जो इस महीने के बाकी खर्चों के बाद बचा है। यह फ़ोन के लिए काफी है।', phone],
    ['You have ₹13,731 free. That is enough for the phone.', phone],
    ['Aapke paas ₹13,731 free hain. Yeh phone ke liye kaafi hai.', phone],
    ['तुमच्याकडे ₹13,731 मोकळे आहेत. ते फोनसाठी पुरेसे आहेत.', phone],
    ['Food at ₹5,160 and Groceries at ₹4,100, together more than three-quarters of all spending so far this month.', {}],
    ['Food took ₹5,160, about half of your spending this month.', {}],
    ['Food par ₹5,160 gaye, yaani aadhe se zyada kharch.', {}],
    ['The ₹8,460 on your SBI Card worries me most. It is due on 5 January, and only the minimum is ₹320.', {}],
    ['The cards need ₹8,460 by 5 January.', {}],
    ['In January ₹18,398 stays. A usual month takes ₹21,602, so the plan leaves ₹3,204 more than normal spending.', {}],
    ['Adding ₹2,000 a month to your Goa trip means you reach the goal in about 5 and a half months.', { heard: 'what if I add 2000 more every month?' }],
    ['You reach the Goa trip goal by 11 March.', {}],
    ['Pay the minimum of ₹320 and no interest comes.', {}],
    ['Card ka minimum ₹320 bhariye, taaki interest na lage.', {}],
    ['కనీస మొత్తం ₹320 కడితే వడ్డీ పడదు.', {}],
    ['Stopping those four subscriptions saves ₹1,748 a year.', {}],
    ['There is ₹32,730 in the bank today after all that is due.', {}],
    ['अभी ₹32,730 बैंक में है, जो इस महीने के बाकी खर्चों के बाद बचा है।', {}],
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
test('what is free is never enough for a phone that costs more, in a whole chat', async () => {
  const say = 'अभी **₹13,731** बैंक में है, जो इस महीने के बाकी खर्चों के बाद बचा है। यह फ़ोन के लिए काफी है।';
  server.replies = [says(say), says(say), says(say)];
  const { turn } = await watch((on, s) => agentFor({ talk: newTalk(), lang: 'hi-IN', ai: true, ledger: () => sample, now: () => SAMPLE_NOW })('क्या मैं नया फ़ोन ले सकता हूँ 20,000 का?', on, s));
  assert.doesNotMatch(turn.say, /काफी/);
});
test('a price they named is theirs, a turn later too', async () => {
  const talk = newTalk();
  const next = async (heard: string) => (await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => sample, now: () => SAMPLE_NOW })(heard, on, s))).turn;
  for (const [heard, say] of [['Should I buy a 60,000 phone on EMI?', 'Yes, it fits. A year of EMIs is ₹5,000 a month, and a usual month still leaves ₹13,398 over after it.'], ['What would 12 months cost me a month?', 'A year of EMIs for a ₹60,000 phone is ₹5,000 a month before any interest or fees.']]) {
    server.asked = []; server.replies = [says(say), says(FINE), says(FINE)];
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
  server.replies = [says('Trust the ₹14,260 from the look. It is what went this month.')];
  assert.equal((await ask('which number is right, how much did I spend this month?')).say, 'Trust the ₹14,260. It is what went this month.');
});
test('when nothing of his own words can stand, the phone answers instead of one bare fact', async () => {
  const say = 'On 1 January, put ₹8,920 aside first for the SBI Card bill. That leaves the rest of your pay in the bank.';
  server.replies = [{ calls: [{ id: 'm1', name: 'status', args: { of: 'free' } }] } as unknown as Reply, says(say), says(say), says(say)];
  const turn = await ask('how do I get back above zero?', inBank(-4500));
  assert.notEqual(turn.say, 'The SBI Card bill is ₹6,320.');
  assert.match(turn.say, /4,500|17,449/);
});
test('a note gives the figure of the change that was meant', async () => {
  const noteFor = async (say: string) => { server.asked = []; server.replies = [says(say), says(FINE), says(FINE)]; await ask('how can I save more?'); return JSON.stringify(server.asked.flatMap((x) => x.steps.at(-1)?.results ?? [])); };
  assert.match(await noteFor('One fewer food order a week keeps about ₹260 a month.'), /that change keeps ₹1,040 a month/);
  assert.match(await noteFor('Half as many food orders keep about ₹1,200 a month.'), /that change keeps ₹1,300 a month/);
  assert.doesNotMatch(await noteFor('Two fewer online orders a week keep about ₹700 a month.'), /that change keeps/);
});
test('one false sentence is taken out, and his answer stays when the first one stands', async () => {
  const say = 'You have ₹32,730 in the bank. Skipping cabs would keep ₹7,777 a month. Cook at home twice this week.';
  server.replies = [says(say), says(say), says(say)];
  const turn = await ask('how much is in my bank?');
  assert.deepEqual([turn.by, turn.say], ['ai', 'You have ₹32,730 in the bank. Cook at home twice this week.']);
});
test('what is only wrong beside its amount goes, whoever has the last word', async () => {
  const say = 'There is ₹32,730 in the bank now. That is what is there after the bills and the budgets are taken out. This week, cook at home twice.';
  server.replies = [says(say), says(say), says(say)];
  const turn = await ask('how much is in my bank?');
  assert.match(turn.say, /₹32,730/);
  assert.match(turn.say, /This week, cook at home twice/);
  assert.doesNotMatch(turn.say, /taken out/);
});
test('a right figure is never taken back', async () => {
  const talk = newTalk();
  const next = async (heard: string) => (await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => sample, now: () => SAMPLE_NOW })(heard, on, s))).turn;
  server.replies = [says(FINE)];
  await next('how much is in my bank?');
  server.replies = [says('Mera pehla amount galat tha, woh ab nahi hai. You have ₹32,730 in the bank.'), says('₹32,730 is right: that is what the bank has.'), new Error('lost')];
  assert.match((await next('that can’t be right, tell me why')).say, /is right/);
});
