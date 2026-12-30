import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
const { moneyNow } = await import('../../core/moneyNow.ts');
console.warn = () => {};

/** A month of the live demo, as the page opens it. */
const monthOf = (who: string) => {
  const file = JSON.parse(readFileSync(new URL(`../../../public/people/${who}.json`, import.meta.url), 'utf8')) as Record<string, string>;
  return { skips: [], wishes: [], otherGoals: [], told: [], watches: [], choices: {}, ...JSON.parse(file.spendiq).state } as unknown as World;
};
const ASKED = [
  'What is the smartest thing I can do with my money today?', 'What would you do if you were me?', 'How do I manage till my salary comes?', 'What EMI would be safe for me?', 'Can I afford a car?',
  'I got a bonus of 25000, what should I do?|What if I just finish the goal with it?', 'How long will my money last?', 'Can I retire early?|At 45. I am 28 now', 'Give me one challenge for this week|Too easy, make it harder',
  'What is my net worth?', 'What happens if I skip my credit card payment?', 'Plan my weekend under 1000|Will that fit in my budget?', 'Tell me my spending personality', 'Can I send 5000 to my parents every month?',
  'I want to start investing. How do I begin?', 'Why can\'t I save any money?', 'Tell me something nice about my money', 'What is my worst spending habit?', 'Tell me something about my spending that I don\'t know',
  'When do I usually spend the most?', 'Explain my month to me like I am five', 'How can I become better with money?', 'Should I buy a bike for 90000?|What if I take a loan for it?', 'I want to save 50000 by June. Is that possible?|How much a month then?',
  'How do I save tax?', 'Is it wise to start a small business now?', 'How healthy are my finances?', 'my friend wants to borrow 20000, should I give it?', 'How much money do people my age save?', 'Is my rent too high?',
];
for (const who of ['student', 'emis', 'family']) test(`advice for ${who} says no amount of nothing, and nothing that isn't a figure`, async () => {
  const l = monthOf(who);
  for (const line of ASKED) {
    const talk = newTalk();
    for (const q of line.split('|')) {
      Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Okay.'), says('Okay.'), says('Okay.')], found: [], shop: undefined });
      const { turn } = await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(q, on, s));
      const told = server.asked[0]?.steps.flatMap((s) => s.results.map((r) => r.text)).join('\n') ?? turn.say;
      assert.ok(told, `${who}: ${q}`);
      assert.doesNotMatch(told, /NaN|undefined|Infinity|₹-|(?:up to about|takes?|leaves?|in all|just|another) ₹0(?![\d,])|\b0 days\b/, `${who}: ${q}`);
    }
  }
});
test('a card bill that is skipped is no change of a habit, whatever the lender is called', async () => {
  Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('A late fee and interest.')], found: [], shop: undefined });
  await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => monthOf('emis'), now: () => new Date(DEMO_NOW) })('What happens if I skip my credit card payment?', on, s));
  const told = server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
  assert.match(told, /₹12,258, due on 30 Dec/); assert.doesNotMatch(told, /Stopping Home Credit/);
});

const asks = async (l: World, line: string) => {
  const talk = newTalk();
  let told = '';
  for (const q of line.split('|')) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Okay.'), says('Okay.')], found: [], shop: undefined });
    await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(q, on, s));
    told = server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
  }
  return told;
};
test('a month with nothing in it gets no verdict', async () => {
  const none = { ...monthOf('student'), spends: [], accounts: undefined, cards: [], income: [], regulars: [] } as unknown as World;
  assert.doesNotMatch(await asks(none, 'How healthy are my finances?'), /very good shape/);
  assert.match(await asks(none, 'What is my worst spending habit?'), /No payment is known here yet/);
  assert.doesNotMatch(await asks(none, 'Plan my weekend under 1000|Will that fit in my budget?'), /not all of it/);
});
const seeded = (amount?: number) => ({ categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, choices: {}, watches: [],
  told: seedTold.flatMap((t) => (t.kind === 'balance' && amount !== undefined ? [{ ...t, amount }] : [t])) }) as unknown as World;
test('where to begin, what to do today and until when are one thing each, and an overdrawn bank never has ₹0', async () => {
  assert.match(await asks(seeded(), 'I feel like I am terrible with money|Where do I even start?'), /one thing only\.\nSay this first: move the ₹13,731/);
  assert.match(await asks(seeded(3100), 'yaar bahut tension ho rahi hai paise ko lekar|kuch samajh nahi aa raha kahan se shuru karun'), /one thing only.*pay the bills first/s);
  assert.match(await asks(seeded(3100), 'theek hai, aaj kya karun?'), /hold back today.*₹8,720 aside/s);
  assert.match(await asks(seeded(), 'मतलब कितने बचे हैं?|और कब तक चलेंगे?'), /it lasts till pay comes on 1 Jan/);
  assert.match(await asks(seeded(3100), 'कार्ड का बिल और EMI दोनों कैसे भरूँ?'), /the SBI card bill first, ₹6,320 on 5 Jan, then the Bajaj Finance EMI, ₹2,400 on 7 Jan\. Their pay, usually ₹40,000, comes before all of these, on 1 Jan/);
  assert.match(await asks(seeded(-4500), 'How do I get back above zero?'), /₹4,500 is what is missing to zero, and their pay on 1 Jan brings it back the same day: ₹35,500/);
  assert.match(await asks(seeded(-4500), 'Is it wise to start a small business now?'), /The bank is overdrawn by ₹4,500/);
  assert.match(await asks(seeded(), 'Does my SIP save tax?'), /an ordinary SIP saves no tax\. Only one in an ELSS fund does, and only in the old regime: up to ₹1,50,000/);
});
test('good habits don\'t hide that money is missing today, and an unknown bank is said', async () => {
  const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, choices: {}, watches: [] };
  const bank = (amount?: number) => ({ ...l, told: seedTold.flatMap((t) => (t.kind !== 'balance' ? [t] : amount === undefined ? [] : [{ ...t, amount }])) }) as unknown as World;
  assert.match(await asks(bank(3100), 'How healthy are my finances?'), /Say first: the months are sound, but right now it is tight/);
  assert.match(await asks(bank(), 'How healthy are my finances?'), /good, as far as it can be seen/);
  assert.match(await asks(bank(-4500), 'What is my net worth?'), /the bank is overdrawn by ₹4,500, and ₹8,460 is owed on cards/);
  assert.match(await asks(bank(-4500), 'I got a bonus of 25000, what should I do?|What if I just finish the goal with it?'), /not yet\. ₹10,820 of it goes to what the bank can't pay now/);
});
test('a card that falls two days before the pay gets the minimum now and the rest on payday, and nobody is told to put aside what the bank doesn\'t have', async () => {
  const l = monthOf('emis');
  assert.match(await asks(l, 'salary tak kaise chalega?'), /by 30 Dec at least the minimum, ₹613 of the Yes Bank card bill.*on 1 Jan the rest of it, ₹11,645.*2 days after its day.*Never tell them to put ₹12,258 aside now/s);
  assert.match(await asks(l, 'How long will my money last?'), /it reaches pay on 1 Jan if no more than ₹5,912 goes out until then/);
  assert.match(await asks(l, 'What is the smartest thing I can do with my money today?|And after my salary comes?'), /1\. ₹22,525 aside first.*2\. ₹9,148 is still missing/s);
  assert.match(await asks(l, 'How do I get out of my loans?'), /one loan at a time.*1\. Now: by 30 Dec the minimum/s);
  assert.match(await asks(l, 'How do I get out of my loans?|Which one should I close first?'), /the loan with the highest rate.*Never name one of them as the first yourself/s);
  assert.match(await asks(l, 'What happens if I skip my credit card payment?'), /Their pay comes on 1 Jan, 2 days after that/);
  assert.match(await asks(l, 'yaar har mahine paise khatam ho jaate hain, kya karun?'), /A usual month costs ₹120 more than the pay/);
  assert.match(await asks(l, 'I got a bonus of 25000, what should I do?|Can I buy a phone with it?'), /up to about ₹1,900 without touching what lasts, after ₹5,584 of it went to what is owed/);
});
test('who has no salary still hears what a month carries, and a plan says what stays free after it', async () => {
  const l = monthOf('student');
  assert.match(await asks(l, 'Can I afford a bike?'), /not yet\. Their month carries an EMI of up to about ₹400, and that is a two-wheeler loan of only about ₹10,000/);
  assert.match(await asks(l, 'Plan my weekend under 500'), /₹3,040 that is free, and ₹2,640 of that stays/);
});
test('how the month goes is a verdict first, and their month is never called his', async () => {
  assert.match(await asks(monthOf('family'), 'How is our month going?'), /good on the whole, with one budget over.*Groceries by ₹573.*Food, with ₹369.*₹14,783 is free/s);
  assert.match(await asks(monthOf('family'), 'आमचा महिना कसा चालला आहे?'), /good on the whole/);
  assert.match(await asks(monthOf('emis'), 'how is my month going'), /it is tight, because ₹9,148 is missing/);
  Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('आमचा महिना ठीक चालला आहे. किराणा ₹573 ने जास्त आहे.')], found: [], shop: undefined });
  const { turn } = await watch((on, s) => agentFor({ talk: newTalk(), lang: 'mr-IN', ai: true, ledger: () => monthOf('family'), now: () => new Date(DEMO_NOW) })('आमचा महिना कसा चालला आहे?', on, s));
  assert.match(turn.say, /तुमचा महिना/); assert.doesNotMatch(turn.say, /आमच/);
});
test('money that comes every month from home counts as what comes in, and plain words of a bank are nobody\'s name', async () => {
  const l = monthOf('student');
  assert.match(await asks(l, 'Can I send 5000 to my parents every month?'), /no, not every month\. A usual month leaves ₹841, so ₹4,159 would be missing/);
  assert.match(await asks(l, 'How do I save tax?'), /₹14,000 a month reaches their bank/);
  assert.match(await asks(l, 'How healthy are my finances?'), /nothing is missing today|mostly healthy/);
  assert.match(await asks(monthOf('emis'), 'Tell me something about my spending that I don\'t know'), /2 charges lately/);
});
test('with no pay, what stops first and what stays paid are two different answers', async () => {
  const lost = 'If I lose my job in January, how long will my money last?';
  assert.match(await asks(seeded(), `${lost}|What should I stop first?`), /1\. the subscriptions: .*₹1,748 a month.*2\. investing.*₹3,000 a month/s);
  assert.match(await asks(seeded(), `${lost}|And what must I keep paying no matter what?`), /1\. food and home.*the EMI: Bajaj Finance, ₹2,400 a month.*₹6,320 by 5 Jan.*insurance.*₹850 a month/s);
});
test('what a stranger asks next: a house in some years, a gift, a savings rate, a lesson, weekends without rent', async () => {
  assert.match(await asks(seeded(), 'Will I be able to buy a house in 5 years?'), /not yet.*home loan of only about ₹10,40,000.*They speak of 5 years: the same ₹9,100 put aside every month until then is about ₹5,40,000/s);
  assert.match(await asks(seeded(), 'How much should I spend on a wedding gift?'), /₹501 to ₹1,100/);
  assert.match(await asks(seeded(), 'What is a good savings rate for me?'), /₹8,000 for them\. They can do more: a usual month leaves ₹18,398, 46% of it\.\nThe sum to set: ₹9,100/);
  assert.match(await asks(monthOf('emis'), 'How much should I save every month?'), /today their month has no room for it/);
  assert.match(await asks(monthOf('family'), 'What is a good savings rate for us?'), /₹12,800 for them\. A usual month leaves ₹5,111, so begin below it\.\nThe sum to set: ₹2,500 on payday/);
  assert.match(await asks(seeded(), 'Teach me one thing about money today'), /The idea that fits them now is behind this: without pay the bank would last about 33 days/);
  assert.match(await asks(seeded(), 'How can I spend smarter on groceries?'), /₹2,150 in 6 orders this month, and shop visits ₹1,950 in 4\. The way: gather what is needed.*promise no amount/s);
  assert.match(await asks(seeded(), 'How can I spend smarter on food?'), /the one way that keeps the most.*One fewer food order a week keeps about ₹1,040/s);
  assert.match(await asks(seeded(), 'When will I run out of money?'), /it lasts till pay comes on 1 Jan/);
  assert.match(await asks(monthOf('emis'), 'I spend too much on weekends, help me'), /without money to people, such as rent/);
  assert.match(await asks(seeded(), 'kya main weekend pe zyada kharch karta hoon?'), /Weekends took ₹12,850 of ₹30,039 in the last 8 weeks\. That is 43%/);
});
test('a short question goes on from the last one: half of what, and which interest', async () => {
  assert.match(await asks(seeded(), 'food pe is mahine kitna kharch hua?|kyun badha?|aadha kar du toh?'), /₹2,080 kept a month: Spending half as much on food/);
  assert.match(await asks(seeded(), 'food pe is mahine kitna kharch hua?|What if I halve it?'), /kept a month/);
  assert.match(await asks(seeded(), 'Should I pay just the minimum on my card this time?|How much interest is that?'), /about ₹250 a month, on the ₹6,000 that stays open/);
  assert.match(await asks(seeded(), 'Kya sirf minimum bhar du?|Kitna byaj lagega?'), /about ₹250 a month/);
});
test('a month that brings less says what is paid first and what gives way, and never how few days are left', async () => {
  for (const heard of ['इस महीने कमाई कम हुई तो क्या करूँ?', 'Is mahine kamai kam hui toh kya karun?', 'What should I do if I earn less this month?', 'या महिन्यात पगार कमी आला तर काय करू?']) assert.match(await asks(seeded(11400), heard), /1\. Paid first, whatever comes in: food and home.*2\. What gives way first: the subscriptions.*3\. The reserve/s, heard);
  assert.doesNotMatch(await asks(seeded(), 'How much less did I pay Swiggy this month?'), /brings less/);
});
test('a week, a year, the largest and the odd ones are read however they are asked', async () => {
  assert.match(await asks(seeded(), 'summarise my week'), /₹2,520: All spending, 21 to 26 Dec/);
  assert.match(await asks(seeded(), 'how was last week?'), /₹3,490: All spending, 14 to 20 Dec/);
  assert.match(await asks(seeded(), 'how much did I spend in 2026?'), /₹41,468: All spending, 1 Jan to 26 Dec.*only known from October/s);
  assert.match(await asks(seeded(), 'what is the most expensive thing I bought?'), /AJIO, ₹951/);
  for (const odd of ['do I have any hidden charges?', 'is there anything unusual in my spending?']) assert.match(await asks(seeded(), odd), /Nothing looks odd/, odd);
  assert.match(await asks(monthOf('emis'), 'mera total karz kitna hai?'), /₹14,797 on cards.*The other ₹2,539 was bought after that bill.*doesn't cover the cards yet/s);
});

test('money a friend wants back is only given back where it is there', async () => {
  for (const who of ['emis', 'family', 'student']) {
    const l = monthOf(who);
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Okay.')], found: [], shop: undefined });
    await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })('I borrowed 10000 from my friend, should I give it back now?', on, s));
    const text = server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
    const free = moneyNow({ ...l, told: l.told ?? [] }, new Date(DEMO_NOW), l.choices).free?.free;
    console.log(who, free, text.slice(0, 400));
    assert.match(text, free === undefined ? /it depends on what is in the bank/ : free >= 10_000 ? /yes, give it back now/ : free >= 100 ? /a part of it now, and not all/ : /not today/, who);
  }
});
