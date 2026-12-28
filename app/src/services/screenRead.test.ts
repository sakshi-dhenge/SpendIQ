import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer } from '../core/ask.ts';
import { rupees } from '../core/format.ts';
import { draw, leading, type By, type Look, type Money, type Screen } from '../core/screen.ts';
import { DEMO_NOW, seedCategories as categories, seedGoal, seedSkips, seedSpends } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { routesOffline, settle } from './route.ts';
import { checkScreen, readScreen } from './screenRead.ts';

const NOW = new Date(DEMO_NOW);
const ledger = { categories, spends: [...earlierSpends, ...seedSpends], goal: seedGoal, skips: seedSkips };

const month = (more: Partial<Money> = {}): Money => ({ period: 'this_month', ...more });
const [food, shopping, travel] = ['food', 'shopping', 'travel'].map((budget) => month({ budget }));
const total = (of = month()): Look => ({ as: 'total', of });
const split = (by: By, of = month()): Look => ({ as: 'split', of, by });
const versus = (of = month(), than: 'last_month' | Money = 'last_month'): Look => ({ as: 'versus', of, than });
const times = (look: Look) => ({ ...look, show: 'times' }) as Look;
const november = { from: '2026-11-01', to: '2026-11-30' };
const list = (order: 'largest' | 'latest', of = month()): Look => ({ as: 'list', of, order });
const route = (r: Extract<Look, { as: 'route' }>['route']): Look => ({ as: 'route', route: r });

/** Each line is said after the one above it. */
const TALKS: [said: string, looks: Look[]][][] = [
  [
    ['Is mahine khaane pe kitna gaya, aur kahan?', [total(food), split('place', food)]],
    ['Aur pichhle mahine se zyada kyun?', [versus(food)]],
    ['aur shopping?', [versus(shopping)]],
    ['sirf weekends?', [versus({ ...shopping, days: 'weekends' })]],
    ['without Myntra', [versus({ ...shopping, days: 'weekends', without: ['Myntra'] })]],
    ['get me the split of food', [split('place', food)]],
  ],
  [['get me the split', [split('budget')]], ['aur khaane ka?', [split('place', food)]], ['Swiggy ke bina', [split('place', { ...food, without: ['Swiggy'] })]], ['and last month?', [split('place', { ...food, period: 'last_month', without: ['Swiggy'] })]]],
  [['इस महीने खाने पर कितना गया, और कहाँ?', [total(food), split('place', food)]], ['और पिछले महीने से ज़्यादा क्यों?', [versus(food)]], ['और शॉपिंग?', [versus(shopping)]], ['किस दिन?', [split('day', shopping)]]],
  [['या महिन्यात खाण्यावर किती खर्च झाला आणि कुठे?', [total(food), split('place', food)]], ['मागच्या महिन्यापेक्षा जास्त का?', [versus(food)]], ['आणि प्रवास?', [versus(travel)]], ['स्विगीशिवाय', [versus({ ...travel, without: ['Swiggy'] })]]],
  [['jevnavar kiti kharch zala', [total(food)]], ['ani kuthe?', [split('place', food)]]],
  [['500 se upar ke payments dikhao', [list('largest', month({ above: 500 }))]], ['aur 1000 se upar?', [list('largest', month({ above: 1000 }))]]],
  [['How much did I spend on Swiggy?', [total(month({ names: ['Swiggy'] }))]], ['and Zomato?', [total(month({ names: ['Zomato'] }))]], ['why?', [versus(month({ names: ['Zomato'] }))]]],
  [['food last week', [total({ period: 'last_week', budget: 'food' })]], ['and yesterday?', [total({ period: 'yesterday', budget: 'food' })]], ['How much did I spend on travel this month?', [total(travel)]]],
  [['november mein khaane pe kitna gaya', [total({ ...food, span: { from: '2026-11-01', to: '2026-11-30' } })]], ['aur october se zyada kyun?', [versus({ ...food, span: { from: '2026-11-01', to: '2026-11-30' } })]]],
  [['is mahine kitna kharch hua', [total()]], ['aur kahan?', [split('budget'), split('place')]], ['aur kitna bacha hai?', [route({ kind: 'left' })]]],
  // A budget that is left, a plan and a payment are not looks at spending, and stay as they are.
  [['khaane pe kitna bacha hai', [route({ kind: 'category_left', categoryId: 'food' })]]],
  [['how much on food this month', [total(food)]]],
  [['food this month', [total(food)]]],
  [['How much is left for food, and where did it go?', [route({ kind: 'category_left', categoryId: 'food' }), split('place', food)]]],
  [['auto ke 60 diye', [route({ kind: 'log', amount: 60, categoryId: 'travel', item: 'auto' })]]],
  [['Can I afford a 1200 dinner on the 31st?', [route({ kind: 'plan', amount: 1200, categoryId: 'food', item: 'dinner', on: '2026-12-31' })]], ['What about 800?', [route({ kind: 'plan', amount: 800, categoryId: 'food', item: 'dinner', on: '2026-12-31' })]]],
  [['Doodh, ande aur bread kahan saste hain?', [route({ kind: 'shop' })]]],
];
// A follow-up says only what changed, and keeps the picture.
TALKS.push(
  [['get me the split of food', [split('place', food)]], ['Swiggy hata ke?', [split('place', { ...food, without: ['Swiggy'] })]], ['aur November mein?', [split('place', { ...food, without: ['Swiggy'], span: november })]], ['sirf raat ko', [split('place', { ...food, without: ['Swiggy'], span: november, time: 'night' })]], ['sab dikhao', [split('place', month({ span: november }))]]],
  [['where did my money go', [split('budget'), split('place')]], ['aur November mein?', [split('budget', month({ span: november })), split('place', month({ span: november }))]]],
  [['Swiggy vs Zomato', [versus(month({ names: ['Swiggy'] }), month({ names: ['Zomato'] }))]], ['and last month?', [versus({ period: 'last_month', names: ['Swiggy'] }, { period: 'last_month', names: ['Zomato'] })]]],
  [['how much on Swiggy', [total(month({ names: ['Swiggy'] }))]], ['kitni baar?', [times(total(month({ names: ['Swiggy'] })))]], ['aur Zomato?', [times(total(month({ names: ['Zomato'] })))]]],
);
const ONCE: [said: string, looks: Look[]][] = [
  ['why did I spend so much this month', [versus()]], ['did I spend more than last month?', [versus()]], ['compare food with last month', [versus(food)]], ['why is food so high', [versus(food)]],
  ['khane mein kam kyun hua', [versus(food)]], ['खाने पर इतना ज़्यादा क्यों गया?', [versus(food)]], ['या महिन्यात एवढा खर्च का झाला?', [versus()]], ['मागच्या महिन्यात प्रवासावर किती खर्च झाला?', [total({ period: 'last_month', budget: 'travel' })]],
  ['mera paisa kahan gaya', [split('budget'), split('place')]], ['khaane ka hisaab dikhao', [split('place', food)]], ['खर्चाची विभागणी दाखवा', [split('budget')]], ['compare swiggy and zomato', [versus(month({ names: ['Swiggy'] }), month({ names: ['Zomato'] }))]],
  ['kis din sabse zyada kharch hua', [split('day')]], ['which days do I spend on food', [split('day', food)]], ['कोणत्या दिवशी जास्त खर्च झाला?', [split('day')]], ['raat ko khaane pe kitna jata hai', [total({ ...food, time: 'night' })]], ['what time do I spend the most', [split('hour')]],
  ['payments above 500', [list('largest', month({ above: 500 }))]], ['पाचशेच्या वरचे पेमेंट दाखव', [list('largest', month({ above: 500 }))]], ['पाँच सौ से ऊपर के पेमेंट दिखाओ', [list('largest', month({ above: 500 }))]], ['show my latest payments', [list('latest')]],
  ['how much did I spend without groceries', [total(month({ without: ['groceries'] }))]], ['How much on food excluding Swiggy and Zomato?', [total({ ...food, without: ['Swiggy', 'Zomato'] })]], ['किराने के बिना कितना खर्च हुआ?', [total(month({ without: ['किराने'] }))]], ['Swiggy hata ke khaane pe kitna gaya', [total({ ...food, without: ['Swiggy'] })]],
  ['ghante ke hisaab se kharch dikhao', [split('hour')]], ['दुकान के हिसाब से शॉपिंग का खर्च', [split('place', shopping)]], ['Swiggy aur Zomato pe total kitna, din ke hisaab se', [total(month({ names: ['Swiggy', 'Zomato'] })), split('day', month({ names: ['Swiggy', 'Zomato'] }))]],
  ['raat ko kitna gaya', [total(month({ time: 'night' }))]], ['रात को कितना गया', [total(month({ time: 'night' }))]], ['रात्री किती खर्च झाला', [total(month({ time: 'night' }))]], ['sirf weekends', [total(month({ days: 'weekends' }))]], ['फक्त वीकेंडला किती गेले', [total(month({ days: 'weekends' }))]],
  ['Friday raat', [total(month({ span: { from: '2026-12-25', to: '2026-12-25' }, time: 'night' }))]], ['weekend pe kitna gaya', [total(month({ span: { from: '2026-12-26', to: '2026-12-26' } }))]],
  ['compare food and shopping', [versus(food, shopping)]], ['weekdays vs weekends', [versus(month({ days: 'weekdays' }), month({ days: 'weekends' }))]], ['December vs October', [versus(month(), month({ span: { from: '2026-10-01', to: '2026-10-31' } }))]],
  ['Swiggy pe zyada gaya ya Zomato pe', [versus(month({ names: ['Swiggy'] }), month({ names: ['Zomato'] }))]], ['स्विगीवर किती वेळा ऑर्डर केली', [times(total(month({ names: ['Swiggy'] })))]], ['how many times did I order food', [times(total(food))]],
  ['did I spend more than 5000 this month?', [total()]], ['is hafte itna zyada kyun', [split('place', { period: 'this_week' })]], ['how much on EMI this month', [route({ kind: 'spent', period: 'this_month', names: ['loan'] })]],
];

test('every question gives the screen it asks for, and "and shopping?" goes on from the last one', () => {
  for (const talk of [...TALKS, ...ONCE.map((x) => [x])]) {
    let last: Screen | undefined;
    for (const [said, looks] of talk) { last = readScreen(said, last, ledger, NOW).screen; assert.deepEqual(last, { looks }, said); }
  }
});

test('what was asked before is still answered with the same amount', () => {
  for (const said of ['How much did I spend on Swiggy this month?', 'स्विगीवर किती खर्च झाला?', 'what did I spend last Saturday', '12 december ko kitna gaya', 'auto pe kitna gaya', 'how much did I spend on clothes', 'पिज़्ज़ा पर कितना ख़र्च हुआ', 'how much for the gym this month did I pay',
    'how much did I spend on uber and ola', 'how much did I spend this month', 'Where did my money go this month?', 'how much is left this month', 'what was my biggest expense', 'how much have I saved', 'How much did I invest this month?', 'Pichhle hafte khane pe kitna kharch hua?']) {
    const [look] = readScreen(said, undefined, ledger, NOW).screen.looks;
    const [old] = routesOffline(said, categories).map((r) => settle(r, said, undefined, NOW, categories));
    const was = answer(old as Parameters<typeof answer>[0], ledger, NOW).headline;
    assert.equal(look.as === 'route' ? answer(look.route as Parameters<typeof answer>[0], ledger, NOW).headline : rupees(leading(draw(look, ledger, NOW)!)), was, said);
  }
});

test('it is sure only when it used every word that means something', () => {
  const sure = (said: string, last?: Screen) => readScreen(said, last, ledger, NOW).sure;
  for (const talk of TALKS) { let last: Screen | undefined; for (const [said, looks] of talk) { if (looks[0].as !== 'route' || looks[0].route.kind !== 'shop') assert.ok(sure(said, last), said); last = { looks }; } }
  for (const said of ['why is food so high', 'खर्चाची विभागणी दाखवा', 'payments above 500', 'Swiggy vs Zomato', 'December vs October', 'raat ko kitna gaya', 'gym pe kitna gaya', 'auto ke 60 diye', 'kitna bacha hai']) assert.ok(sure(said), said);
  for (const said of ['how much did I spend late', 'how much late fees did I pay', 'why do I always overspend on food', 'why did I spend on Swiggy last week', 'which shops are new this month?', 'kuch ajeeb laga kya is mahine?', 'how much on food, and is that normal?',
    'how much on food and how much on travel', 'how much on food on average', 'top 5 payments', 'how much did I give Ramesh', 'और खाने का?', 'move 500 from food to travel']) assert.ok(!sure(said), said);
  assert.ok(!sure('aur kahan?', { looks: [versus(month({ names: ['Swiggy'] }), month({ names: ['Zomato'] }))] }), 'one of the two would be lost');
  assert.ok(!sure('sirf raat ko', { looks: [{ as: 'picked', title: 'Late rides', ids: [] }] }));
});

test('"payments above 500" is a question and not a payment', () => {
  for (const said of ['payments above 500', '500 se upar ke payments dikhao', 'पाचशेच्या वरचे पेमेंट दाखव', 'food payments above 500']) assert.deepEqual(routesOffline(said, categories), [{ kind: 'unknown' }], said);
  assert.equal(routesOffline('auto ke 60 diye', categories)[0].kind, 'log');
});

test('a budget said with a long vowel is that budget, whatever the server picked', () => {
  for (const said of ['khaane pe kitna gaya', 'khaana pe kitna gaya', 'khane pe kitna gaya', 'jevnavar kiti gele', 'jewan pe kitna gaya', 'खाने पर कितना गया', 'जेवणावर किती गेले'])
    for (const picked of [{ kind: 'spent', period: 'this_month', categoryId: 'food' }, { kind: 'unknown' }] as const) assert.deepEqual(settle(picked, said, undefined, NOW, categories), { kind: 'spent', period: 'this_month', categoryId: 'food' }, said);
});

test('a plan from the server is used only when it is known and was said', () => {
  const said = 'khaane pe Swiggy ke bina 500 se upar kitna gaya';
  const good = { looks: [total({ ...food, without: ['Swiggy'], above: 500 })] };
  const check = (looks: unknown, heard = said, last?: Screen) => checkScreen({ looks }, heard, categories, last, NOW);
  assert.deepEqual(check(good.looks), good);
  const no: [string, unknown][] = [
    ['no look', []], ['four looks', Array(4).fill(total())], ['a look nobody draws', [{ as: 'pie', of: food }]], ['a budget they don’t have', [total(month({ budget: 'rent' }))]], ['a period with no name', [total({ period: 'ever' as 'today' })]],
    ['a shop they didn’t name', [total(month({ names: ['Zomato'] }))]], ['one left out that they didn’t name', [total({ ...food, without: ['Zomato'] })]], ['an amount they didn’t say', [total({ ...food, above: 700 })]], ['a budget as a shop', [total(month({ names: ['khaane'] }))]],
    ['a way to split we don’t have', [split('month' as By)]], ['a field nobody knows', [{ ...total(), amount: 5160 }]], ['a day beside a month', [versus({ period: 'today' })]], ['days they didn’t say', [total(month({ span: { from: '2026-12-01', to: '2026-12-03' } }))]],
    ['an action without its amount', [{ as: 'route', route: { kind: 'plan' } }]], ['a route that isn’t one', [{ as: 'route', route: { kind: 'toString' } }]],
    ['a part of the day we don’t have', [total(month({ time: 'no_time' as 'night' }))]], ['days we don’t have', [total(month({ days: 'fridays' as 'weekends' }))]], ['something beside itself', [versus(food, food)]], ['payments picked out', [{ as: 'picked', title: 'x', ids: ['1'] }]], ['an odd way to count', [{ ...total(), show: 'days' }]],
  ];
  for (const [what, looks] of no) assert.equal(check(looks), undefined, what);
  for (const value of [undefined, null, 'x', {}, { looks: [null] }]) assert.equal(checkScreen(value, said, categories), undefined);
  assert.equal(check([total(month({ above: 28 }))], 'what did I spend on 28 november'), undefined, 'a date is not an amount');
  assert.equal(check([route({ kind: 'move', amount: 500, from: 'shopping', to: 'food' })], 'don’t move 500 from shopping to food'), undefined);
  // What the last screen left out was said then, and the days are read on the phone.
  assert.deepEqual(check([versus(good.looks[0].as === 'total' ? good.looks[0].of : food)], 'aur zyada kyun?', good)?.looks.length, 1);
  assert.deepEqual(check([total(food)], 'khaane pe last Saturday kitna gaya'), { looks: [total({ ...food, span: { from: '2026-12-19', to: '2026-12-19' } })] });
  assert.deepEqual(check([total(month({ names: ['EMI'] }))], 'how much on EMI'), { looks: [route({ kind: 'spent', period: 'this_month', names: ['loan'] })] });
  // Whatever the phone reads by itself passes too.
  for (const [q, looks] of ONCE) assert.deepEqual(check(looks, q), { looks }, q);
});

test('the number in a hidden name is no day and no amount', () => {
  for (const [heard, who] of [['person_1 ko kitna diya?', 'person_1'], ['health_2 pe kitna gaya?', 'health_2']]) {
    assert.deepEqual(readScreen(heard, undefined, { categories }, NOW).screen.looks, [total(month({ names: [who] }))], heard);
    const plan: Screen = { looks: [total(month({ names: [who] }))] };
    assert.deepEqual(checkScreen(plan, heard, categories, undefined, NOW), plan, heard);
  }
});
