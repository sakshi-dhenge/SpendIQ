import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routeQuestion, routesOffline, settle } from '../services/route.ts';
import { answer, type AskRoute } from './ask.ts';
import { monthState } from './money.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedSkips, seedSpends, seedTold } from './seed.ts';
import type { Spend } from './types.ts';
import { matching } from './things.ts';
import { pastIn } from './when.ts';
import { apartOf, spentWhere, splitOf, topPlaces } from './where.ts';

const NOW = new Date(DEMO_NOW);
const ledger = { categories: seedCategories, spends: seedSpends, skips: seedSkips, goal: seedGoal };
const held = { ...ledger, told: seedTold };
const hear = (said: string, last?: AskRoute) => settle(routeQuestion(said, seedCategories), said, last, NOW, seedCategories);
const reply = (said: string, last?: AskRoute) => answer(hear(said, last) as Exclude<AskRoute, { kind: 'shop' }>, ledger, NOW);

test('where the money went adds up to the month’s total on the calendar', () => {
  const rows = spentWhere(seedSpends, NOW);
  const budgeted = splitOf(seedSpends, seedCategories, NOW).filter((r) => seedCategories.some((c) => c.id === r.id));
  assert.equal(budgeted.reduce((n, r) => n + r.total, 0), monthState(seedCategories, seedSpends, NOW).spent);
  // The two places no budget covers.
  assert.equal(rows.reduce((n, r) => n + r.total, 0), monthState(seedCategories, seedSpends, NOW).spent + 950);
  assert.deepEqual([topPlaces(rows)[0].name, topPlaces(rows)[0].total, topPlaces(rows)[0].count], ['Swiggy', 1831, 6]);
});

test('a question about one brand is answered for that brand, in three languages', () => {
  for (const said of ['How much did I spend on Swiggy this month?', 'Swiggy pe kitna gaya', 'स्विगी पर कितना ख़र्च हुआ?', 'स्विगीवर किती खर्च झाला?']) assert.equal(reply(said).headline, '₹1,831', said);
  for (const said of ['ज़ोमैटो पर कितना खर्च हुआ?', 'जोमैटो पे कितना गया', 'झोमॅटोवर किती खर्च झाला?']) assert.equal(reply(said).headline, '₹900', said);
  assert.equal(reply('अमेज़न पर कितना खर्च किया?').headline, '₹500');
  assert.equal(reply('and Zomato?', hear('How much did I spend on Swiggy?')).headline, '₹900');
  assert.deepEqual(hear('and food?', hear('How much did I spend on Swiggy?')), { kind: 'spent', period: 'this_month', categoryId: 'food' });
});

test('a brand in a sentence about something else changes nothing', () => {
  assert.equal(hear('How much is left for Swiggy?').kind, 'category_left');
  assert.equal(hear('How much did I spend on food this month?').kind, 'spent');
  assert.equal((hear('How much did I spend on food this month?') as { names?: string[] }).names, undefined);
});

test('“where did my money go” names the places that got the most', () => {
  for (const said of ['Where did my money go this month?', 'paisa kahan gaya', 'मेरा पैसा कहाँ गया?', 'माझे पैसे कुठे गेले?']) {
    const a = reply(said);
    assert.equal(a.open, '/where', said);
    assert.match(a.lines![0], /^Swiggy ₹1,831, 6 orders$/);
  }
});

test('any day or stretch is read in three languages, and never lies ahead', () => {
  const days = (said: string) => { const { period, span } = pastIn(said, NOW); return span ? [span.from.slice(5), span.to.slice(5)].join('..') : period; };
  const said: [string, string[]][] = [
    ['12-19..12-19', ['last Saturday', 'on Saturday', 'पिछले शनिवार को', 'मागच्या शनिवारी', '19 december', 'on the 19th', '१९ तारखेला']],
    ['12-24..12-24', ['parso', 'परसों', 'परवा', 'day before yesterday']], ['12-20..12-26', ['last 7 days', 'pichle saat din', 'गेल्या ७ दिवसांत']],
    ['12-19..12-20', ['last weekend']], ['12-26..12-26', ['this weekend']], ['12-01..12-07', ['the first week of December', 'december ke pehle hafte mein']], ['12-05..12-10', ['5 to 10 December', '5 से 10 दिसंबर']],
    ['11-01..11-30', ['in November', 'नोव्हेंबरमध्ये', 'last November']], ['11-30..11-30', ['30 tarikh ko']],
    ['last_week', ['pichhle hafte', 'पिछले हफ़्ते', 'मागच्या आठवड्यात']], ['this_month', ['is mahine', 'या महिन्यात', 'in December']], ['yesterday', ['kal', 'काल', 'last night']],
  ];
  for (const [want, all] of said) for (const x of all) assert.equal(days(x), want, x);
  assert.equal(days('may I ask'), undefined);
});

test('a day, a shop or a thing they name is never answered with the whole month', () => {
  const said: [string, string][] = [
    ['what did I spend last Saturday', '₹1,120'], ['12 december ko kitna gaya', '₹1,310'], ['auto pe kitna gaya', '₹121'], ['how much did I spend on clothes', '₹1,850'], ['पिज़्ज़ा पर कितना ख़र्च हुआ', '₹510'], ['how much for the gym this month did I pay', '₹1,200'],
    ['how much did I spend on uber and ola', '₹979'], ['how much did I spend this month', '₹14,260'],
  ];
  for (const [q, want] of said) assert.equal(reply(q).headline, want, q);
  assert.deepEqual(reply('compare swiggy and zomato').lines, ['Swiggy ₹1,831, 6 payments', 'Zomato ₹900, 4 payments']);
  for (const q of ['how much rent did I pay', 'petrol pe kitna gaya', 'how much did I give to Ramesh', 'movies pe kitna udaya', 'how much did I spend on coffee']) assert.match(reply(q).headline, /^I don’t see any payment for/, q);
});

test('the phone reads the day, the shop and the thing itself, whichever route was picked', () => {
  const picked: AskRoute[] = [{ kind: 'unknown' }, { kind: 'today' }, { kind: 'spent', period: 'this_month' }, { kind: 'category_left', categoryId: 'travel' }];
  for (const [said, want] of [['how much did I spend on 12 december', '₹1,310'], ['uber aur ola pe kitna gaya', '₹979'], ['auto pe kitna gaya', '₹121']]) for (const r of picked) {
    assert.equal(answer(settle(r, said, undefined, NOW, seedCategories) as Exclude<AskRoute, { kind: 'shop' }>, ledger, NOW).headline, want, `${said} as ${r.kind}`);
  }
  const both = 'How much did I spend on food and how far is Goa?';
  assert.deepEqual([{ kind: 'spent', period: 'this_month', categoryId: 'food' } as const, { kind: 'goal' } as const].map((r) => settle(r, both, undefined, NOW, seedCategories).kind), ['spent', 'goal']);
});

test('a budget leaves out its regular charges, and naming the charge finds it', () => {
  const club: Spend = { id: 'club', at: '2026-12-10T08:00:00', merchant: 'Book club', amount: 149, categoryId: 'shopping', source: 'sms', repeats: true };
  const ask = (said: string) => answer(hear(said) as Exclude<AskRoute, { kind: 'shop' }>, { ...ledger, spends: [...seedSpends, club] }, NOW).headline;
  assert.deepEqual([ask('how much did I spend on shopping'), ask('how much did I pay for the book club')], ['₹2,350', '₹149']);
});

test('two places in one question get one answer', () => {
  for (const said of ['how much did I spend on uber and ola', 'uber aur ola pe kitna gaya', 'amazon and myntra pe kitna kharch kiya', 'स्विगी और झोमॅटो पर कितना खर्च हुआ']) assert.equal(routesOffline(said, seedCategories).length, 1, said);
  assert.equal(routesOffline('How much did I spend on food and how far is Goa?', seedCategories).length, 2);
});

test('a doctor is found by the kind of place, and the gym is not one', () => {
  const dental: Spend = { id: 'd', at: '2026-12-05T11:30:00', merchant: 'Smilecraftblr', amount: 600, categoryId: 'other', source: 'sms', place: { name: 'Smilecraft Dental', kind: 'health', by: 'ai' } };
  for (const name of ['dentist', 'doctor', 'डॉक्टर']) assert.deepEqual(matching(name, [...seedSpends, dental]).map((s) => s.id), ['d'], name);
});

test('what is left, what was saved and the largest payment are answered in every language', () => {
  for (const said of ['how much is left this month', 'is mahine kitna bacha hai', 'इस महीने कितना बचा है?', 'या महिन्यात किती उरले?']) assert.equal(reply(said).headline, '₹4,190', said);
  for (const said of ['how much have I saved', 'maine kitna bachaya', 'मैंने कितने पैसे बचाए', 'मी किती वाचवले']) assert.equal(reply(said).headline, '₹2,250', said);
  for (const said of ['how much have I saved for Goa', 'गोव्यासाठी अजून किती पैसे लागतील?', 'गोव्याला कधी जाता येईल']) assert.equal(reply(said).headline, '₹13,250', said);
  assert.match(reply('what was my biggest expense').text, /^AJIO, Kurta, 12 December\./);
});

test('small talk uses their own month, and something to buy without a price asks for it', () => {
  for (const said of ['hi', 'thanks', 'who are you', 'नमस्ते']) assert.match(reply(said).text, /₹4,190/, said);
  assert.match(reply('how can I save more money').text, /Swiggy took ₹1,831/);
  const asked = hear('should I buy airpods');
  assert.deepEqual(asked, { kind: 'price', item: 'airpods' });
  assert.deepEqual(hear('1500', asked), { kind: 'plan', amount: 1500, item: 'airpods', on: '2026-12-26' });
  for (const said of ['Should I buy Reliance shares?', 'Who won the match last night?', 'Set an alarm for 7 tomorrow', 'How much is left for rent?']) assert.equal(hear(said).kind, 'unknown', said);
});

test('the split covers every rupee once: a chosen budget wins, the name comes next, and the rest waits at the end', () => {
  const buy = (merchant: string, amount: number, x: Partial<Spend> = {}): Spend => ({ id: merchant, merchant, amount, at: '2026-12-12T10:00:00', categoryId: 'other', source: 'sms', ...x });
  const more = [buy('Apollo Pharmacy', 400), buy('Swiggy', 250), buy('Qwertyzon', 9000), buy('Nakshatra', 300, { categoryId: 'shopping' }), buy('Asdfghjk', 70, { place: { name: 'Asha Salon', kind: 'local', by: 'ai' } }), buy('Goa trip', 5000, { source: 'plan' })];
  const rows = splitOf([...seedSpends, ...more], seedCategories, NOW);
  const of = (id: string) => rows.find((r) => r.id === id)!;
  assert.equal(rows.reduce((n, r) => n + r.total, 0), 14260 + 400 + 250 + 9000 + 300 + 70);
  assert.deepEqual([of('health').total, of('food').total, of('shopping').total, of('local').places[0].name], [400, 5160 + 250, 2350 + 300, 'Asha Salon']);
  assert.deepEqual([rows.at(-1)!.id, rows.at(-1)!.total], ['unsorted', 9950]);
  // Taken out of every budget by the person, it doesn't come back under Food.
  assert.deepEqual(splitOf([buy('Zomatocybs', 500, { needsReview: false })], seedCategories, NOW).map((r) => r.id), ['local']);
});

test('Ask uses the same month as the four kept-apart rows, even with no connection', () => {
  assert.deepEqual(apartOf(seedSpends, NOW).map((r) => [r.id, r.total]), [['invest', 3000], ['loan', 2400], ['insurance', 850], ['subscription', 1449]]);
  for (const [lang, invested, emi] of [
    ['en-IN', 'How much did I invest this month?', 'How much goes to EMIs?'],
    ['hi-IN', 'इस महीने मैंने कितना निवेश किया?', 'ईएमआई में कितने पैसे जाते हैं?'],
    ['mr-IN', 'या महिन्यात मी किती गुंतवणूक केली?', 'ईएमआयमध्ये किती पैसे जातात?'],
  ] as const) {
    for (const [q, amount] of [[invested, '₹3,000'], [emi, '₹2,400']]) {
      const r = settle(routesOffline(q, seedCategories)[0], q, undefined, NOW, seedCategories);
      assert.ok(r.kind === 'spent', q);
      assert.equal(answer(r, ledger, NOW, lang).headline, amount, q);
    }
  }
  assert.equal(reply('How much did I invest last month?').headline, '₹0');
  assert.equal(reply('How much did I spend this month?').headline, '₹14,260');
  assert.notEqual(hear('How much should I invest?').kind, 'spent');
});

test('the bank, the card and what can be saved are answered as on Home, in three languages', () => {
  const ask = (said: string) => { const a = answer(hear(said) as Exclude<AskRoute, { kind: 'shop' }>, held, NOW); return [a.headline, a.after, a.here]; };
  for (const said of ['How much is in my bank?', 'What is my balance?', 'mere account mein kitna hai', 'bank balance kitna hai', 'मेरे खाते में कितने पैसे हैं?', 'बँकेत किती पैसे आहेत?']) assert.deepEqual(ask(said), ['₹32,730', 'in the bank', true], said);
  for (const said of ['How much is my credit card bill?', 'What do I owe on my card?', 'card ka bill kitna hai', 'क्रेडिट कार्ड का बिल कितना है?', 'कार्डचं बिल किती आहे?']) assert.deepEqual(ask(said), ['₹8,460', 'on your card', true], said);
  for (const said of ['How much can I save this month?', 'kitna bacha sakta hoon', 'मैं कितना बचा सकता हूँ?', 'मी किती वाचवू शकतो?']) assert.deepEqual(ask(said), ['₹10,531', 'free to save', true], said);
  // A question about spending, a budget or a plan is still that.
  assert.deepEqual(['How much did I spend on Swiggy with my card?', 'How much is left for food?', 'How can I save more?', 'How much did I save?', 'How much is left this month?'].map((x) => hear(x).kind), ['spent', 'category_left', 'talk', 'saved', 'left']);
  const none = answer({ kind: 'money', of: 'bank' }, { ...held, told: [] }, NOW);
  assert.deepEqual([none.open, none.here], ['/money?of=bank', undefined]);
});

test('Diwali and Christmas are days people ask about, in their own words', () => {
  for (const said of ['how much did I spend on Diwali', 'दिवाली पर कितना खर्च हुआ', 'दिवाळीत किती खर्च झाला']) assert.deepEqual(pastIn(said, NOW).span, { from: '2026-11-06', to: '2026-11-10' }, said);
  assert.deepEqual(hear('how much did I spend over Christmas'), { kind: 'spent', period: 'this_month', span: { from: '2026-12-25', to: '2026-12-25' } });
});

test('one bill they name is that bill, and not every bill', () => {
  const paid = (merchant: string, amount: number): Spend => ({ id: merchant, merchant, amount, at: '2026-12-10T10:00:00', categoryId: 'other', source: 'sms' });
  const bills = [paid('BESCOM', 1300), paid('MP Paschim Kshetra Vidyut Vitaran', 1700), paid('ACT Fibernet', 900), paid('Airtel', 379)];
  const names = (said: string) => matching(said, bills).map((s) => s.merchant);
  assert.deepEqual(names('electricity bill'), ['BESCOM', 'MP Paschim Kshetra Vidyut Vitaran']);
  assert.deepEqual(names('बिजली'), names('electricity'));
  assert.deepEqual(names('wifi'), ['ACT Fibernet', 'Airtel']);
});
