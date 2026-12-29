import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { aboutCopy, factLine, questionLine, sourceLine } from '../i18n/about.ts';
import { startCopy } from '../i18n/start.ts';
import { asked, emptyBook, idOf, MAY_LEAVE, need, nextQuestion, notice, read, remove, skipped, tell, toSend, type Book, type Key, type Noticed, type Tell } from './about.ts';
import { fromModel, readAnswer, readReply, settle } from './aboutAnswer.ts';
import { firstTrueThing, goalForStore, noticedFrom, paymentsBehind, toldByScreens, type Verdict } from './aboutNotice.ts';
import { earlierSpends } from './seedEarlier.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from './seed.ts';
import type { Lang, Spend } from './types.ts';

const now = new Date('2026-12-27T14:00:00');
const later = (days: number) => new Date(now.getTime() + days * 86_400_000);
const late: Noticed = { key: 'habit', subject: 'late_orders', value: { share: 0.54, hour: 20, amount: 2780 }, events: 11, outOf: 19, sure: 0.92 };
const said = (told: Tell[], book: Book = emptyBook) => tell(book, told, 'said', now);

test('what they say outranks what we noticed, whichever came first', () => {
  const noticed: Noticed = { key: 'worth', subject: 'Biryani', value: 'no', events: 3, outOf: 3, sure: 0.8 };
  const theirs = said([{ key: 'worth', subject: 'biryani', value: 'yes' }], notice(emptyBook, [noticed], now));
  assert.deepEqual(read(notice(theirs, [noticed], later(1)), ['worth:biryani'], later(1)).have, { 'worth:biryani': 'yes' });
  assert.equal(theirs.facts.length, 1);
  assert.equal(theirs.facts[0].corrected, true);
});

test('a removed fact stays away until the person says it again, and nothing of it is kept', () => {
  const book = remove(notice(emptyBook, [late], now), 'habit:late_orders');
  assert.deepEqual([book.facts, book.removed], [[], ['habit:late_orders']]);
  assert.equal(notice(book, [late], later(40)).facts.length, 0);
  const home = remove(said([{ key: 'bill', subject: 'family', value: { amount: 5000 } }]), 'bill:family');
  assert.equal(nextQuestion(home, { at: 'home' }, later(90), { only: ['bill'] }), undefined);
  assert.equal(said([{ key: 'bill', subject: 'family', value: { amount: 6000 } }], home).facts.length, 1);
});

test('a habit goes away when it stops being true, and when nothing has confirmed it for a month', () => {
  const book = notice(emptyBook, [late], now);
  assert.equal(read(book, ['habit'], later(29)).missing.length, 0);
  assert.deepEqual(read(book, ['habit'], later(31)).missing, ['habit']);
  assert.equal(notice(book, [], later(1)).facts.length, 0);
});

test('a feature gets only the facts it names, and hears what is missing', () => {
  const book = said([
    { key: 'pay', value: 40000 }, { key: 'payday', value: 1 },
    { key: 'pack', subject: 'Milk', value: { amount: 1000, unit: 'ml' } }, { key: 'pack', subject: 'bread', value: { amount: 400, unit: 'g' } },
  ]);
  const r = need(book, ['payday', 'pack:milk', 'pack:eggs'], { at: 'basket', subject: 'eggs' }, now);
  assert.deepEqual(r.have, { payday: 1, 'pack:milk': { amount: 1000, unit: 'ml' } });
  assert.deepEqual([r.missing, r.ask?.id], [['pack:eggs'], 'pack:eggs']);
  assert.deepEqual(Object.keys(read(book, ['pack'], now).have.pack!), ['milk', 'bread']);
});

test('money facts, goals and habits can never be sent, whatever a job asks for', () => {
  const book = notice(said([{ key: 'pay', value: 40000 }, { key: 'bill', subject: 'rent', value: { amount: 8000 } }, { key: 'shoeSize', value: '9' }]), [late], now);
  for (const job of Object.keys(MAY_LEAVE) as (keyof typeof MAY_LEAVE)[]) {
    const sent = toSend(book, job, ['pay', 'bill', 'bill:rent', 'habit', 'goal', 'goalWhy', 'payday', 'worth', 'shoeSize'], now);
    assert.deepEqual(Object.keys(sent), job === 'compare_basket' ? [] : ['shoeSize']);
  }
});

test('one question a day outside setup, and a skipped one rests, then stops', () => {
  assert.equal(nextQuestion(emptyBook, { at: 'setup' }, now)?.id, 'goal');
  let book = asked(emptyBook, 'goal', { at: 'setup' }, now);
  assert.ok(nextQuestion(book, { at: 'home' }, now), 'setup questions do not use up the day');
  book = skipped(asked(book, 'shoeSize', { at: 'shoes' }, now), 'shoeSize');
  assert.equal(nextQuestion(book, { at: 'basket', subject: 'milk' }, now), undefined);
  assert.equal(nextQuestion(book, { at: 'basket', subject: 'milk' }, later(1))?.id, 'pack:milk');
  assert.equal(nextQuestion(book, { at: 'shoes' }, later(20)), undefined);
  assert.equal(nextQuestion(book, { at: 'shoes' }, later(31))?.id, 'shoeSize');
  book = skipped(asked(book, 'shoeSize', { at: 'shoes' }, later(31)), 'shoeSize');
  assert.equal(nextQuestion(book, { at: 'shoes' }, later(400)), undefined);
});

test('it never asks what it knows or can work out', () => {
  const book = said([{ key: 'goal', value: { name: 'Goa' } }, { key: 'payday', value: 'last' }]);
  assert.equal(nextQuestion(book, { at: 'home' }, now)?.id, 'bill');
  assert.equal(nextQuestion(book, { at: 'home' }, now, { soon: ['bill'] }), undefined);
  assert.equal(nextQuestion(emptyBook, { at: 'goal' }, now), undefined, 'no reason to ask why before there is a goal');
});

test('habits come from the sample month with the counts behind them', () => {
  const at = new Date(DEMO_NOW);
  const seen = noticedFrom({ spends: seedSpends, skips: seedSkips, categories: seedCategories, verdicts: [], payday: 1 }, at);
  const food = seedSpends.filter((s) => s.categoryId === 'food');
  const orders = seen.find((n) => n.subject === 'late_orders')!;
  assert.deepEqual([orders.events, orders.outOf], [food.filter((s) => new Date(s.at).getHours() >= 20).length, food.length]);
  const first = firstTrueThing(notice(emptyBook, seen, at), at);
  assert.ok(first && first.from === 'noticed' && first.sure < 1);
  assert.equal(firstTrueThing(emptyBook, at), undefined);
  assert.deepEqual(noticedFrom({ spends: seedSpends, skips: seedSkips, categories: seedCategories, verdicts: [] }, later(120)), [], 'old payments fade');
});

test('what sets somebody apart comes first, and no two people of the demo open on the same line', () => {
  const PEOPLE = ['student', 'emis', 'family'] as const;
  const first = PEOPLE.map((id) => {
    const file = JSON.parse(readFileSync(new URL(`../../public/people/${id}.json`, import.meta.url), 'utf8')) as Record<string, string>;
    const { spends, skips, categories, demoClock } = JSON.parse(file.spendiq).state;
    const { book } = JSON.parse(file['spendiq-about']).state;
    const at = new Date(demoClock);
    return noticedFrom({ spends, skips, categories, verdicts: [], payday: read(book, ['payday'], at).have.payday }, at)[0].subject;
  });
  const sample = noticedFrom({ spends: [...earlierSpends, ...seedSpends], skips: seedSkips, categories: seedCategories, verdicts: [], payday: 1 }, new Date(DEMO_NOW))[0].subject;
  assert.deepEqual([sample, ...first], ['weekend_shopper', 'small_spends', 'after_payday', 'late_orders']);
});

test('it takes three answers that mostly agree to say what is worth it', () => {
  const v = (worth: boolean, i: number): Verdict => ({ subject: 'Biryani', worth, at: later(-i).toISOString() });
  const from = (...answers: boolean[]) => noticedFrom({ spends: [], skips: [], categories: seedCategories, verdicts: answers.map(v) }, now)[0];
  assert.equal(from(true, true), undefined);
  assert.equal(from(true, false, true), undefined);
  assert.deepEqual([from(true, true, false, true).value, from(false, false, false).value], ['yes', 'no']);
});

test('the week after payday is judged on a whole pay cycle', () => {
  const pay = (day: string, amount: number, i: number): Spend => ({ id: `${day}${i}`, at: `${day}T12:00:00`, merchant: 'x', amount, categoryId: 'shopping', source: 'sms' });
  const cycle = [...Array(8)].map((_, i) => pay(`2026-11-0${i + 1}`, 900, i)).concat([...Array(8)].map((_, i) => pay(`2026-11-${10 + i * 2}`, 200, i)));
  const of = (spends: Spend[]) => noticedFrom({ spends, skips: [], categories: [], verdicts: [], payday: 1 }, now).find((n) => n.subject === 'after_payday');
  assert.equal(of(cycle)?.events, 7);
  assert.equal(of(cycle.slice(3)), undefined, 'the start of the cycle is missing');
});

const goal = (heard: string) => readAnswer('goal', heard, now);
test('a spoken goal is read offline in English, Hinglish, Hindi and Marathi', () => {
  assert.deepEqual(goal('Goa with my college friends by February, around twenty-two thousand'), {
    told: [{ key: 'goal', value: { name: 'Goa', amount: 22000, by: '2027-02-28' } }, { key: 'goalWhy', value: 'with my college friends' }], complete: true,
  });
  const cases: [string, string, number | undefined, string | undefined, boolean][] = [
    ['A trip to Goa by February, 22,000', 'Goa', 22000, '2027-02-28', true],
    ['iPhone 17 for 80,000 by next December', 'iPhone 17', 80000, '2027-12-31', true],
    ['Royal Enfield, 90000 by december next year', 'Royal Enfield', 90000, '2027-12-31', true],
    ['अगले साल मार्च तक स्कूटी, 80000', 'स्कूटी', 80000, '2027-03-31', true],
    ['my sister’s wedding by 15 March, 2 lakh', 'Sister’s wedding', 200000, '2027-03-15', true],
    ['February tak college friends ke saath Goa jana hai, baees hazaar', 'Goa', 22000, '2027-02-28', true],
    ['मुझे फ़रवरी तक दोस्तों के साथ गोवा जाना है, करीब बाईस हज़ार', 'गोवा', 22000, '2027-02-28', true],
    ['फेब्रुवारीपर्यंत मित्रांसोबत गोवा ट्रिप, साधारण बावीस हजार', 'गोवा ट्रिप', 22000, '2027-02-28', true],
    ['फेब्रुवारीपर्यंत गोव्याला जायचंय, बावीस हजार', 'गोव्याला', 22000, '2027-02-28', false],
    ['a laptop, may be 60000', 'Laptop', 60000, undefined, false],
    ['a bike', 'Bike', undefined, undefined, false],
  ];
  for (const [heard, name, amount, by, complete] of cases) {
    const r = goal(heard);
    assert.deepEqual([r.told[0]?.value, r.complete], [{ name, ...(amount && { amount }), ...(by && { by }) }, complete], heard);
  }
  const flat = goal('Down payment for a flat in Pune with my sister, 12 lakh in 3 years');
  assert.deepEqual([flat.told[0].value, flat.complete], [{ name: 'Down payment for a flat', amount: 1200000, by: '2029-12-27' }, false]);
  assert.match(factLine(said(flat.told).facts[0], 'en-IN', seedCategories), /by 27 December 2029$/);
  for (const heard of ['not sure yet', 'I save five thousand a month', '']) assert.deepEqual(goal(heard).told, [], heard);
});

test('who it is with is kept in their own words', () => {
  const why = (heard: string) => goal(heard).told.find((t) => t.key === 'goalWhy')?.value;
  assert.equal(why('फ़रवरी तक कॉलेज के दोस्तों के साथ गोवा जाना है, बाईस हज़ार'), 'कॉलेज के दोस्तों के साथ');
  assert.equal(why('फेब्रुवारीपर्यंत कॉलेजच्या मित्रांसोबत गोवा ट्रिप, बावीस हजार'), 'कॉलेजच्या मित्रांसोबत');
});

test('one sentence gives payday and every monthly payment, and days are never read as rupees', () => {
  const want = [{ key: 'payday', value: 1 }, { key: 'bill', subject: 'rent', value: { amount: 8000 } }, { key: 'bill', subject: 'family', value: { amount: 5000 } }];
  for (const heard of ['Salary on the 1st, rent eight thousand, and I send five thousand home', 'Ek tareekh ko salary, kiraya aath hazaar, ghar paanch hazaar bhejta hoon',
    'एक तारीख को सैलरी, किराया आठ हज़ार और घर पाँच हज़ार', 'एक तारखेला पगार, भाडं आठ हजार, घरी पाच हजार पाठवतो']) assert.deepEqual(readAnswer('money', heard, now), { told: want, complete: true }, heard);
  const told = (heard: string) => readAnswer('money', heard, now).told;
  assert.deepEqual(told('40000 salary on the 1st rent 8000 emi 3200 on the 5th'), [
    { key: 'payday', value: 1 }, { key: 'pay', value: 40000 }, { key: 'bill', subject: 'rent', value: { amount: 8000 } }, { key: 'bill', subject: 'emi', value: { amount: 3200, day: 5 } }]);
  assert.deepEqual(told('Salary comes on the 1st, forty thousand. Rent is 8,000, on the 5th'), [{ key: 'payday', value: 1 }, { key: 'pay', value: 40000 }, { key: 'bill', subject: 'rent', value: { amount: 8000, day: 5 } }]);
  assert.deepEqual(told('home loan 12000 on 7th'), [{ key: 'bill', subject: 'emi', value: { amount: 12000, day: 7 } }]);
  assert.deepEqual(told('last working day'), [{ key: 'payday', value: 'last' }]);
  assert.deepEqual(told('I pay my flatmate 8000'), []);
});

test('rent is never read as salary, and an amount nobody can place is left for the model', () => {
  const read = (heard: string) => readAnswer('money', heard, now);
  const payday = { key: 'payday', value: 5 } as const;
  const bill = (subject: 'rent' | 'emi' | 'family', amount: number) => ({ key: 'bill', subject, value: { amount } }) as const;
  for (const [heard, ...bills] of [
    ['सैलरी ५ तारीख को आती है, रेंट १० हजार है', bill('rent', 10000)],
    ['पगार ५ तारखेला येतो आणि घरभाडे १० हजार आहे', bill('rent', 10000)],
    ['salary 5 tarikh ko aati hai, bhaada 10 hazaar hai', bill('rent', 10000)],
    ['पगार ५ तारखेला, हप्ते ३ हजार, घरखर्च ८ हजार', bill('emi', 3000), bill('family', 8000)],
    ['salary 5th, kisht 3000, ghar kharch 8000', bill('emi', 3000), bill('family', 8000)],
  ] as const) assert.deepEqual(read(heard), { told: [payday, ...bills], complete: true }, heard);
  for (const heard of ['salary on the 5th, flat 10 thousand', 'salary on the 5th flat 10 thousand', 'salary 5 tareekh ko aati hai aur bijli ka bill 2000', 'पगार ५ तारखेला, मेस ३ हजार'])
    assert.deepEqual(read(heard), { told: [payday], complete: false }, heard);
  assert.deepEqual(read('salary flat 10000'), { told: [], complete: false });
  assert.deepEqual(read('salary not sure rent 10000'), { told: [bill('rent', 10000)], complete: false });
  for (const heard of ['my take home salary is 55,000', 'हर महीने मेरी सैलरी ₹55,000 आती है', 'माझा पगार ५५ हजार आहे'])
    assert.deepEqual(read(heard), { told: [{ key: 'pay', value: 55000 }], complete: true }, heard);
});

test('an amount with no word for it is the salary, because that is what was asked', () => {
  const pay = (value: number) => ({ key: 'pay', value }) as const;
  const bill = (subject: 'rent' | 'emi' | 'family', amount: number) => ({ key: 'bill', subject, value: { amount } }) as const;
  const examples = (['en-IN', 'hi-IN', 'mr-IN'] as const).flatMap((l) => [startCopy[l].moneyHint, startCopy[l].missedMoneyNote.match(/(?<=“)[^”]*/g)!.at(-1)!]);
  for (const heard of [...examples, '55000 rent 12000', '55000 किराया 12000', '55000 भाडं 12000', '55 हजार, घर का किराया 12 हजार'])
    assert.deepEqual(readReply('money', heard, now), { told: [pay(55000), bill('rent', 12000)], complete: true }, heard);
  assert.deepEqual(readReply('money', '55,000', now), { told: [pay(55000)], complete: true });
  assert.deepEqual(readReply('money', '55000 rent 12000 emi 3000', now).told, [pay(55000), bill('rent', 12000), bill('emi', 3000)]);
  for (const [heard, ...bills] of [['8000 rent 5000 emi', bill('rent', 8000), bill('emi', 5000)], ['8000 rent, 5000 home', bill('rent', 8000), bill('family', 5000)], ['rent 12000', bill('rent', 12000)]] as const)
    assert.deepEqual(readReply('money', heard, now), { told: bills, complete: true }, heard);
  assert.deepEqual(readReply('money', 'flat 10000, rent 8000', now), { told: [bill('rent', 8000)], complete: false });
  for (const heard of ['55,000, no rent', '55000 no rent', '55,000, rent 0', '55,000 and I don\'t pay any rent', 'rent is zero, salary 55,000', 'no rent, 55000', '55,000, rent nahi hai', '55,000, koi rent nahi', '55,000, किराया नहीं है', '55,000, भाडं नाही'])
    assert.deepEqual(readReply('money', heard, now), { told: [pay(55000), bill('rent', 0)], complete: true }, heard);
  assert.deepEqual(readReply('money', 'no rent', now), { told: [bill('rent', 0)], complete: true });
  assert.deepEqual(readReply('money', '55,000, no rent, no loan', now).told, [pay(55000), bill('rent', 0), bill('emi', 0)]);
  assert.equal(readReply('money', '55,000, rent nahi pata', now).told.some((t) => t.key === 'bill'), false);
  assert.deepEqual(readReply('money', '5th rent 12000', now), readAnswer('money', '5th rent 12000', now));
  assert.deepEqual(settle('money', { heard: '55,000, rent 12,000', answer: null }, now).told, [pay(55000), bill('rent', 12000)]);
});

test('an amount from the model counts only if the person said it, and our code works out the date', () => {
  const heard = 'Goa trip in Feb for twenty two thousand, rent is eight thousand';
  const model = { goal: { name: 'Goa trip', amount: 22000, day: 0, month: 2, year: 0, months_from_now: 0, why: '' }, payday: 0, last_working_day: false, pay: 45000, bills: [{ kind: 'rent' as const, amount: 8000, day: 0 }, { kind: 'emi' as const, amount: 3000, day: 5 }] };
  assert.deepEqual(fromModel(model, heard, now), {
    told: [{ key: 'goal', value: { name: 'Goa trip', amount: 22000, by: '2027-02-28' } }, { key: 'bill', subject: 'rent', value: { amount: 8000 } }], complete: false,
  });
  const by = (when: object) => {
    const { value } = fromModel({ ...model, goal: { ...model.goal, ...when } }, heard, now).told[0];
    return (value as { by?: string }).by;
  };
  assert.deepEqual([by({ day: 15, month: 3 }), by({ month: 12 }), by({ month: 12, year: 2028 }), by({ month: 0, months_from_now: 6 }), by({ month: 0 })],
    ['2027-03-15', '2026-12-31', '2028-12-31', '2027-06-27', undefined]);
});

test('when no model read the words, or it found nothing, our own reading counts', () => {
  const heard = 'Goa by February, 22000';
  const nothing = { goal: { name: '', amount: 0, day: 0, month: 0, year: 0, months_from_now: 0, why: '' }, payday: 0, last_working_day: false, pay: 0, bills: [] };
  for (const answer of [null, nothing]) assert.deepEqual(settle('goal', { heard, answer }, now), readAnswer('goal', heard, now));
  assert.deepEqual(settle('goal', { heard, answer: { ...nothing, goal: { ...nothing.goal, name: 'Beach' } } }, now).told[0].value, { name: 'Beach' });
});

test('the payments shown under a habit are the ones it was counted from', () => {
  const f = notice(emptyBook, noticedFrom({ spends: seedSpends, skips: [], categories: seedCategories, verdicts: [] }, new Date(DEMO_NOW)), new Date(DEMO_NOW)).facts.find((x) => x.subject === 'late_orders')!;
  const behind = paymentsBehind(f, seedSpends, new Date(DEMO_NOW));
  assert.ok(f.key === 'habit' && f.subject === 'late_orders');
  assert.deepEqual([behind.length, behind.reduce((n, s) => n + s.amount, 0)], [f.events, f.value.amount]);
});

test('the budget screens and the facts stay in step without reviving a removed one', () => {
  const start = { goal: seedGoal, profile: seedProfile };
  const book = said([{ key: 'goal', value: { name: 'Goa', amount: 22000, by: '2027-02-28' } }, { key: 'goalWhy', value: 'with friends' }, { key: 'bill', subject: 'rent', value: { amount: 8000, day: 5 } }]);
  const g = book.facts[0];
  assert.ok(g.key === 'goal');
  const screens = { goal: { ...seedGoal, ...goalForStore(g.value, seedGoal, now) }, profile: { ...seedProfile, rent: 8000 } };
  assert.deepEqual([screens.goal.target, screens.goal.startedOn, screens.goal.planDays], [22000, '2026-12-27', 63]);
  assert.deepEqual(toldByScreens(screens, start, book), []);
  const rent = { ...screens, profile: { ...screens.profile, rent: 9000 } };
  assert.deepEqual(toldByScreens(rent, screens, remove(book, 'goal')), [{ key: 'bill', subject: 'rent', value: { amount: 9000, day: 5 } }]);
  assert.ok(!said([{ key: 'goal', value: { name: 'Laptop' } }], book).facts.some((f) => f.key === 'goalWhy'), 'the reason belonged to the old goal');
});

test('every question, fact and source has a native line in each language', () => {
  const everything: Tell[] = [
    { key: 'goal', value: { name: 'गोवा', amount: 22000, by: '2027-02-28' } }, { key: 'goalWhy', value: 'दोस्त' }, { key: 'payday', value: 1 }, { key: 'pay', value: 40000 },
    { key: 'quiet', value: { from: 22, to: 8 } }, { key: 'shoeSize', value: '9' }, { key: 'bill', subject: 'emi', value: { amount: 3200, day: 5 } },
    { key: 'pack', subject: 'दूध', value: { amount: 1000, unit: 'ml' } }, { key: 'card', subject: 'एसबीआई', value: 'credit' }, { key: 'worth', subject: 'बिरयानी', value: 'yes' }, { key: 'splits', subject: 'groceries', value: 3 },
  ];
  const habits = ['late_orders', 'weekend_shopper', 'good_at_skipping', 'after_payday', 'small_spends'].map((subject): Noticed => ({ ...late, subject } as Noticed));
  const book = notice(said(everything), habits, now);
  const keys: Key[] = ['goal', 'goalWhy', 'payday', 'bill', 'shoeSize', 'card', 'quiet', 'pack', 'splits', 'worth'];
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as Lang[]) {
    const lines = [
      ...book.facts.flatMap((f) => [factLine(f, lang, seedCategories), sourceLine(f, lang)]),
      ...keys.flatMap((key) => Object.values(questionLine({ id: key, key, subject: key === 'splits' ? 'groceries' : 'दूध' }, lang, seedCategories))),
      ...Object.values(aboutCopy[lang].bills),
    ];
    for (const line of lines) {
      assert.ok(line && !/undefined|NaN/.test(line), line);
      if (lang !== 'en-IN') assert.doesNotMatch(line, /[A-Za-z]/, line);
    }
  }
  assert.equal(new Set(book.facts.map(idOf)).size, book.facts.length);
});
