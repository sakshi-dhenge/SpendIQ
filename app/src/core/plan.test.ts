import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routesOffline, settle } from '../services/route.ts';
import type { Lang, Told } from './types.ts';
import { answer, paidRow, stepLine, type AskAnswer, type AskRoute } from './ask.ts';
import { sampleWatches } from './jobsSample.ts';
import { dayKey } from './money.ts';
import { makeRoom, treatDay, type Step } from './plan.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedSkips, seedSpends } from './seed.ts';
import { dayIn } from './when.ts';

const now = new Date(DEMO_NOW); // Saturday 26 December 2026, evening
const l = { categories: seedCategories, spends: seedSpends, skips: seedSkips, goal: seedGoal, watches: sampleWatches };
const hints = seedCategories.map(({ id, name }) => ({ id, name }));
const hear = (said: string, last?: AskRoute) => routesOffline(said, hints).map((r) => settle(r, said, last, now, hints));
const say = (said: string, lang: Lang = 'en-IN', last?: AskRoute): AskAnswer => {
  const [route] = hear(said, last);
  return answer(route as Exclude<AskRoute, { kind: 'shop' }>, l, now, lang);
};
const brief = (s: Step) => (s.do === 'move' ? `${s.from}>${s.to} ${s.amount}, keeps ${s.leaves}` : s.do === 'hold' ? `${s.watch.item.query} till ${s.until}` : s.do === 'budgets' ? s.month : s.do === 'save' || s.do === 'sweep' ? `${s.amount} to ${s.goal}` : `${s.amount} on ${s.on}`);

test('the day somebody means is read in all three languages, and never lies behind them', () => {
  const on = (said: string) => { const d = dayIn(said, now).on; return d && dayKey(d); };
  for (const said of ['dinner on Saturday', 'शनिवार को डिनर', 'शनिवारी जेवण', 'shanivar ko dinner', 'dinner on 2 January', '2 जनवरी को', 'सैटरडे को डिनर']) assert.equal(on(said), '2027-01-02', said);
  for (const said of ['tomorrow', 'kal', 'कल', 'उद्या', 'on Sunday', 'on the 27th', '27 tarikh ko']) assert.equal(on(said), '2026-12-27', said);
  for (const said of ['31 ko dinner', '31 को डिनर', '३१ ला जेवण', 'on the 31st']) assert.equal(on(said), '2026-12-31', said);
  assert.equal(on('day after tomorrow'), '2026-12-28');
  assert.equal(on('आज रात'), '2026-12-26');
  assert.equal(on('next month'), '2027-01-01');
  assert.equal(on('a 1200 dinner'), undefined);
});

test('making room moves the least that keeps the rest of the month as it was, and names what gives way', () => {
  const a = say('31 ko dosto ke saath dinner, 1200. Goa late nahi hona chahiye.');
  assert.deepEqual(a.plan!.steps.map(brief), ['shopping>food 1060, keeps 590', 'headphones till 2027-01-01', '1200 on 2026-12-31']);
  assert.equal(a.headline, 'Yes, with 2 changes.');
  assert.match(a.text, /^That leaves ₹700 for food this month\. Goa trip stays on 17 February\.$/);
  // Food had ₹840 for six days, so the other five keep five sixths of it.
  assert.equal(a.plan!.left, 700);
});

test('something that fits needs no change, and what falls in January is paid by January', () => {
  const january = say('Can I afford a 1200 dinner on Saturday?');
  assert.deepEqual([january.headline, january.text, january.plan!.verdict, january.plan!.steps.length], ['Yes, with ₹4,800 left for food after it in January.', '', 'fits', 1]);
  assert.equal(say('Can I afford a 100 snack tomorrow?').plan!.verdict, 'fits');
});

test('it never raids savings or a budget that is nearly empty, and says so when nothing can give', () => {
  // Food has ₹840 for six days, so it doesn't pay for a watch.
  const watch = say('Should I buy a 3000 watch?');
  assert.deepEqual([watch.plan!.verdict, watch.plan!.steps.length], ['waits', 0]);
  assert.match(watch.text, /It fits from 1 January/);
  assert.equal(say('Can I afford a dinner for 9000 tonight?').plan!.verdict, 'never');
  const from = (c: string) => makeRoom({ item: '', amount: 900, categoryId: c, on: now }, l, now).steps.flatMap((s) => (s.do === 'move' ? [s.from] : []));
  assert.ok(!from('travel').includes('groceries') && !from('travel').includes('food'));
});

test('it says other budgets can’t help only when they really can’t', () => {
  // Shopping has ₹1,650, and Travel can lend ₹550.
  const near = say('Can I buy shoes for 1700?').plan!;
  assert.deepEqual([near.verdict, ...near.steps.map(brief)], ['room', 'travel>shopping 50, keeps 750', '1700 on 2026-12-26']);
  assert.equal(say('Can I buy shoes for 2200?').plan!.verdict, 'room');
  assert.equal(say('Can I buy shoes for 2201?').plan!.verdict, 'waits');
});

test('two plans in one month are both kept', () => {
  const plan = { id: 'p', at: '2026-12-31T18:00:00', merchant: 'Dinner', amount: 1200, categoryId: 'food', source: 'plan' as const };
  const cats = seedCategories.map((c) => (c.id === 'food' ? { ...c, limit: c.limit + 1060 } : c.id === 'shopping' ? { ...c, limit: c.limit - 1060 } : c));
  const p = makeRoom({ item: 'lunch', amount: 140, categoryId: 'food', on: new Date(2026, 11, 29) }, { categories: cats, spends: [...seedSpends, plan], watches: [] }, now);
  assert.deepEqual([p.verdict, p.left], ['fits', 560]);
});

test('a follow-up keeps what was said before', () => {
  const [first] = hear('Can I afford a 1200 dinner on the 31st?');
  const [day] = hear('Aur 1 January ko?', first);
  assert.deepEqual(day, { kind: 'plan', amount: 1200, categoryId: 'food', item: 'dinner', on: '2027-01-01' });
  const [price] = hear('What about 800?', first);
  assert.deepEqual(price, { ...first, amount: 800 });
  const [spent] = hear('How much did I spend on food last week?');
  assert.deepEqual(spent, { kind: 'spent', period: 'last_week', categoryId: 'food' });
  assert.deepEqual(hear('and shopping?', spent)[0], { kind: 'spent', period: 'last_week', categoryId: 'shopping' });
});

test('several things in one sentence are all heard', () => {
  assert.deepEqual(hear('How much is left for food and when does Netflix leave?').map((r) => r.kind), ['category_left', 'next_debit']);
  assert.deepEqual(hear('Which shop is cheapest for milk, eggs and bread?').map((r) => r.kind), ['shop']);
});

test('money moves, past spending, silence and what was done can all be asked for', () => {
  assert.deepEqual(hear('Move 500 from shopping to food')[0], { kind: 'move', amount: 500, from: 'shopping', to: 'food' });
  assert.deepEqual(hear('add 500 to food, move it from shopping')[0], { kind: 'move', amount: 500, from: 'shopping', to: 'food' });
  for (const said of ['शॉपिंग से 500 खाने में डालो', 'खाने में 500 शॉपिंग से डालो', 'शॉपिंगमधून ५०० खाण्यात टाक', 'खरेदीतून ५०० जेवणात हलव']) assert.deepEqual(hear(said)[0], { kind: 'move', amount: 500, from: 'shopping', to: 'food' }, said);
  assert.deepEqual(say('Move 500 from shopping to food').does!.steps.map(brief), ['shopping>food 500, keeps 1150']);
  assert.equal(say('Move 5000 from shopping to food').does, undefined);
  assert.deepEqual(hear('Stop telling me about food at night')[0], { kind: 'quiet', about: 'food' });
  assert.equal(hear('What did you do for me this week?')[0].kind, 'did');
  const week = say('How much did I spend on food last week?');
  assert.match(week.after, /on food last week/);
  const sum = seedSpends.filter((s) => s.categoryId === 'food' && s.at >= '2026-12-14' && s.at < '2026-12-21').reduce((n, s) => n + s.amount, 0);
  assert.equal(week.headline, `₹${sum.toLocaleString('en-IN')}`);
});

test('Hindi and Marathi get the same plan', () => {
  for (const [said, lang] of [['31 को दोस्तों के साथ डिनर, 1200', 'hi-IN'], ['३१ ला मित्रांसोबत डिनर, १२००', 'mr-IN']] as const) {
    const a = say(said, lang);
    assert.equal(a.plan!.steps.length, 3, said);
    assert.match(a.text, /₹700/);
  }
});

test('shops still get the questions that are for them', () => {
  assert.equal(hear('Running shoes under 4000')[0].kind, 'shop');
  assert.equal(hear('Can I afford shoes for 3000?')[0].kind, 'plan');
  assert.equal(hear('Can I order dinner?')[0].kind, 'category_left');
});

test('a treat is saved for the coming weekend, at least two days off, and never on a day that has one', () => {
  const day = (from: string, spends = seedSpends) => dayKey(treatDay('food', spends, new Date(from)));
  assert.equal(day('2026-12-26T23:04:00'), '2027-01-01');
  assert.equal(day('2026-12-21T20:00:00'), '2026-12-25');
  assert.equal(day('2026-12-25T20:00:00'), '2026-12-27');
  assert.equal(day('2026-12-21T20:00:00', [...seedSpends, { id: 'p', at: '2026-12-25T18:00:00', merchant: 'cake', amount: 300, categoryId: 'food', source: 'plan' }]), '2026-12-26');
});

test('money already gone is added, and a question, a plan, a wish or money received never is', () => {
  const log = (said: string) => { const [r] = hear(said); return r.kind === 'log' ? [r.amount, r.categoryId, r.item, !!r.yesterday] : r.kind; };
  assert.deepEqual(log('auto ke 60 diye'), [60, 'travel', 'auto', false]);
  assert.deepEqual(log('Paid ₹1,240 for lunch with friends'), [1240, 'food', 'lunch', false]);
  assert.deepEqual(log('मैंने चाय के बीस रुपये दिए'), [20, 'food', 'चाय', false]);
  assert.deepEqual(log('चहाला २० दिले'), [20, 'food', 'चहा', false]);
  assert.deepEqual(log('haircut ke 300 diye'), [300, undefined, 'haircut', false]);
  assert.deepEqual(log('gift 500'), [500, undefined, 'gift', false]);
  assert.deepEqual(log('kal auto ke 60 diye'), [60, 'travel', 'auto', true]);
  assert.deepEqual(log('कल लंच पर 240 खर्च किए'), [240, 'food', 'लंच', true]);
  // "Kal" and no verb is tomorrow.
  assert.equal(log('kal dinner 1200'), 'plan');
  for (const said of ['31 ko dinner 1200', '1500 ke shoes le lu?', '1500 ke shoes le lu', '1200 ka dinner chalega', 'dinner 1200 ho jayega kya', '600 ची कॅब चालेल का']) assert.equal(log(said), 'plan', said);
  for (const said of ['aur 700?', 'only 900', 'Papa ne 500 diye', 'Rahul gave me 500', 'mujhe 500 mile', 'Rent ke 8000 diye', 'auto ke 60 nahi diye', 'I spent 5000 last month', 'Rahul ko 500 bhej do', 'Goa trip 5000', 'iPhone 15', 'atta 10 kg', 'find shoes 2500', 'shoes under 3000']) assert.ok(!Array.isArray(log(said)), said);
  assert.deepEqual(hear('chai 20 aur auto 60 diye').map((r) => r.kind), ['log', 'log']);
});

test('planning and keeping aside are never recorded as paid, and a "no" changes nothing', () => {
  for (const said of ['Plan dinner for 1200', 'Reserve 1200 for dinner', 'Dinner ke liye 1200 alag rakh diye', 'डिनर के लिए 1200 अलग रख दो', 'डिनरसाठी 1200 वेगळे ठेवा', 'Book dinner for 1200']) assert.deepEqual([hear(said)[0].kind, (hear(said)[0] as { amount: number }).amount], ['plan', 1200], said);
  for (const said of ["Don't move 500 from shopping to food", 'Shopping se 500 khane mein mat dalo', 'शॉपिंग से 500 खाने में मत डालो', 'शॉपिंगमधून 500 जेवणात हलवू नको', "Don't add 60 for auto", "Don't stop telling me about food"]) {
    const a = say(said);
    assert.ok(hear(said).every((r) => r.kind !== 'log') && !a.does && !a.hush, said);
  }
});

test('asked about today or the month, it says what the month has left and which budget is tight', () => {
  const said = (a: AskAnswer) => `${a.headline} ${a.after}. ${a.text}`;
  for (const q of ['What can I spend today?', 'How much is left this month?']) assert.equal(said(say(q)), '₹4,190 left this month. Food is the tight one: ₹840 till 31 December.', q);
  const buy = (amount: number, at = now) => said(answer({ kind: 'today' }, { ...l, spends: [...l.spends, { id: 'x', at: now.toISOString(), merchant: 'Party', amount, categoryId: 'food', source: 'moment' }] }, at));
  assert.match(buy(840), /^₹3,350 left this month\. Food is used up\.$/);
  assert.match(buy(1000), /Food is ₹160 over\.$/);
  assert.match(buy(100, new Date('2026-12-31T20:00:00')), /Food is the tight one: ₹740 till tonight\.$/);
  const easy = { ...l, categories: l.categories.map((c) => ({ ...c, limit: c.limit * 2 })) };
  assert.match(answer({ kind: 'today' }, easy, now).text, /no budget is tight/);
});

test('a repeat charge they name is shown with its date and its page, and an unknown one lists the others', () => {
  const gym = say('cancel my gym');
  assert.deepEqual([gym.headline, gym.open], ['₹1,200', '/repeats']);
  assert.match(gym.after, /Gym membership/);
  assert.equal(say('जिम बंद करना है', 'hi-IN').headline, '₹1,200');
  assert.deepEqual([say('which subscription renews next').headline, say('which subscription renews next').open], ['₹299', '/repeats']);
  const none = say('Netflix band karna hai');
  assert.match(none.headline, /netflix/);
  assert.deepEqual([none.lines!.length, none.open], [4, '/repeats']);
  const spends = [{ id: 'n', at: '2026-12-03T08:00:00', merchant: 'NETFLIXUPI', amount: 649, categoryId: 'other', source: 'sms' as const, repeats: true }];
  assert.equal(answer({ kind: 'next_debit', name: 'नेटफ्लिक्स' }, { ...l, spends }, now, 'hi-IN').headline, '₹649');
});

test('a card bill that is due before the next repeat charge is what leaves next', () => {
  const told: Told[] = [{ kind: 'bill', account: 'Yes Bank 71', at: '2026-12-12T09:00:00', amount: 12258, least: 613, due: '2026-12-26' }];
  const next = answer({ kind: 'next_debit' }, { ...l, told }, new Date('2026-12-25T12:00:00'), 'en-IN');
  assert.deepEqual([next.headline, next.after], ['₹12,258', 'for Yes Bank card bill, likely tomorrow']);
  assert.match(next.text, /Video streaming/);
});

test('the answer to a payment counts it and names its budget, in all three languages', () => {
  const told = (said: string, lang: Lang) => {
    const [r] = hear(said) as Extract<AskRoute, { kind: 'log' }>[];
    const row = paidRow(r, 'x', 'manual', l.categories, now, lang);
    return { row, a: answer(r, { ...l, spends: [...l.spends, row] }, now, lang) };
  };
  const { row, a } = told('auto ke 60 diye', 'en-IN');
  assert.deepEqual([row.merchant, row.amount, row.categoryId, row.at], ['Auto', 60, 'travel', now.toISOString()]);
  assert.equal(a.headline, 'Added ₹60 for auto.');
  assert.equal(a.text, '₹740 left for travel this month.');
  assert.equal(dayKey(new Date(told('kal auto ke 60 diye', 'hi-IN').row.at)), '2026-12-25');
  // Something we don't know goes in a budget they can see and undo. What no budget covers is kept out of all of them.
  assert.equal(told('gift 500', 'en-IN').row.categoryId, 'shopping');
  for (const [said, name, kind] of [['mummy ko 2000 bheje', 'Mummy', 'person'], ['Kavya ko 500 diye', 'Kavya', 'person'], ['gave 300 to my sister', 'Sister', 'person'], ['आईला 1000 दिले', 'आई', 'person'], ['paid electricity bill 900', 'Electricity bill', 'bills'], ['phone bill 500 bhara', 'Phone bill', 'bills'], ['haircut ke 300 diye', 'Haircut', 'local']] as const) {
    const { row, a } = told(said, 'en-IN');
    assert.deepEqual([row.categoryId, row.place?.kind], ['other', kind], said);
    assert.equal(row.merchant, name);
    assert.match(a.text, /in no budget/, said);
  }
  assert.deepEqual([told('paid 500 to Decathlon', 'en-IN').row.categoryId], ['shopping']);
  assert.match(told('आज दोपहर खाने पर 180 दिए', 'hi-IN').a.headline, /खाने के लिए ₹180/);
  assert.match(told('auto ला 60 दिले', 'mr-IN').a.text, /^या महिन्यात प्रवासासाठी ₹740 बाकी आहेत\.$/);
});

test('other budgets are asked only when its own can’t pay, and an everyday budget says why it borrows', () => {
  assert.deepEqual(say('Can I buy headphones for 1500?').plan!.steps.map(brief), ['1500 on 2026-12-26']);
  assert.equal(say('Can I buy headphones for 1500?').headline, 'Yes, with ₹150 left for shopping after it.');
  // Food has ₹840.
  const dinner = say('Can I afford a 500 dinner tonight?');
  assert.deepEqual([dinner.headline, dinner.text, dinner.plan!.steps.map(brief)], ['Yes, with ₹340 left for food after it.', '', ['500 on 2026-12-26']]);
  assert.equal(say('Can I afford a 840 dinner tonight?').headline, 'Yes, and it uses up your food budget for this month.');
  const more = say('Can I afford a 841 dinner tonight?').plan!;
  assert.deepEqual([more.verdict, more.steps[0].do], ['room', 'move']);
  assert.match(stepLine(more.steps[0], seedCategories, 'en-IN').note!, /food still has enough for the rest of the month$/);
});

test('a budget with room is no yes while the bank’s money is needed for something else', () => {
  const said = (amount: number, told: Told[], lang: Lang = 'en-IN', on?: string) => answer({ kind: 'plan', item: 'headphones', amount, categoryId: 'shopping', on }, { ...l, told }, now, lang);
  const bank = (amount: number, at = '2026-12-26T09:00:00'): Told => ({ kind: 'balance', account: 'IDFC First', at, amount });
  const bill: Told = { kind: 'bill', account: 'SBI 82', at: '2026-12-20T09:00:00', amount: 28_845, due: '2027-01-11' };
  const no = said(1500, [bank(5990), bill]);
  assert.deepEqual([no.headline, no.text, no.plan!.steps], ['Your card bill comes first.', '₹28,845 is due on 11 January, and your bank has ₹5,990.', []]);
  // A balance is never sent to be read aloud.
  assert.equal(no.here, true);
  for (const lang of ['hi-IN', 'mr-IN'] as const) assert.match(said(1500, [bank(5990), bill], lang).text, /28,845.*5,990/);
  assert.equal(said(1500, [bank(1000)]).headline, 'Your bank doesn’t have that much.');
  // ₹2,140 was bought on the card and has no bill yet, and ₹299 renews tomorrow.
  assert.equal(said(1500, [bank(3000)]).headline, 'What’s on your card comes first.');
  assert.equal(said(1500, [bank(3700)]).headline, 'What leaves this month comes first.');
  // Enough for both, no balance, an old one, or a day in the next month: as before.
  for (const told of [[bank(40_000), bill], [], [bank(100, '2026-12-01T09:00:00')]]) assert.equal(said(1500, told).headline, 'Yes, with ₹150 left for shopping after it.');
  assert.equal(said(1500, [bank(5990), bill], 'en-IN', '2027-01-02').plan!.verdict, 'fits');
});
