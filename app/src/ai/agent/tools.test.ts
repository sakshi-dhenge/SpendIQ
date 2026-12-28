import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Lang, Spend } from '../../core/types.ts';
import type { ShopJob, ShopOffer, ShopResult } from '../../core/shopping.ts';
import type { Made, ToolCtx, World } from './context.ts';
import { server } from './pretend.ts';

const { TOOL } = await import('./tools/index.ts');
const { argsProblem } = await import('./tools.ts');
const { keep, newTalk, nextId } = await import('./context.ts');
const { numbersOf } = await import('./numbers.ts');
const { placeSaid } = await import('./which.ts');
const { canTakeBack, takeBack } = await import('./undo.ts');
const { drawOdd, farAbove } = await import('../../brain/looks.ts');
const { useStore } = await import('../../state/store.ts');
const { useDid } = await import('../../state/did.ts');
const { useNotes } = await import('../../state/notes.ts');
const { useTells } = await import('../../state/tells.ts');
const { openerIn } = await import('./opener.ts');
const { useAbout } = await import('../../state/about.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedSpends } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
type Name = keyof typeof TOOL;

const NOW = new Date(DEMO_NOW);
const world = (spends: Spend[] = [...earlierSpends, ...seedSpends], more = {}) => ({ categories: seedCategories, spends, skips: [], wishes: [], goal: seedGoal, profile: { lang: 'en-IN' }, watches: [], ...more }) as unknown as World;
let talk = newTalk();
beforeEach(() => { talk = newTalk(); Object.assign(server, { searched: [], found: [], shop: undefined }); });
async function run(name: Name, args: object, heard = 'x', more: Partial<ToolCtx> & { lang?: Lang } = {}): Promise<Made> {
  assert.equal(argsProblem(name, args), undefined, `the model could send ${JSON.stringify(args)}`);
  const id = nextId(talk);
  const given = numbersOf([heard]);
  for (const w of heard.match(/\d+(\.\d+)?/g) ?? []) given.add(Number(w));
  const known = new Set([...given, ...talk.values.values()]);
  const made = await TOOL[name].run(args as never, { id, l: world(), now: NOW, lang: 'en-IN', heard, earlier: '', talk, signal: new AbortController().signal, given, known, done: new Set(), ...more });
  if (made.card) keep(talk, made.card);
  return made;
}
const look = (args: object, l?: World) => run('look', { period: 'this_month', ...args }, 'x', l && { l });
const drawn = (m: Made) => { assert.ok(m.card?.is === 'look', m.text); return m.card.drawn; };

test('every look begins with its amount, and says which payments and which days are in it', async () => {
  assert.match((await look({ as: 'total', budget: 'food' })).text, /^₹5,160: Food budget, 1 to 26 Dec, 20 payments\./);
  assert.match((await look({ as: 'total', budget: 'food', show: 'count' })).text, /^20 payments: Food budget, 1 to 26 Dec, ₹5,160 in all\./);
  assert.match((await look({ as: 'total', budget: 'food', show: 'average' })).text, /^₹258: an average payment, Food budget, 1 to 26 Dec\./);
  assert.match((await look({ as: 'versus', budget: 'food' })).text, /^₹830 more: Food budget, 1 to 26 Dec, against the month before, 1 to 26 Nov\./);
  assert.match((await look({ as: 'versus', period: 'this_week' })).text, /21 to 26 Dec, against .*14 to 19 Dec/, 'a week is held against the one before, up to the same weekday');
  for (const as of ['total', 'split', 'versus', 'list', 'months', 'repeats', 'odd', 'forecast']) {
    const made = await look({ as });
    assert.ok(made.text.split('\n').length <= 5, `${as} is longer than the server keeps`);
    assert.equal(drawn(made).as, as);
  }
});
test('two months are told in the order they came, whichever was named first', async () => {
  const paid = (id: string, day: string, merchant: string, amount: number) => ({ id, at: `2026-${day}T10:00:00`, merchant, amount, categoryId: 'groceries', source: 'sms' }) as Spend;
  // A month counts as seen only with payments on enough of its days.
  const daily = ['10', '11'].flatMap((m) => Array.from({ length: 28 }, (_, i) => paid(`t${m}${i}`, `${m}-${String(i + 1).padStart(2, '0')}`, 'Tea stall', 10)));
  const { text } = await look({ as: 'versus', period: 'custom', from: '2026-10-01', to: '2026-10-31', than_period: 'custom', than_from: '2026-11-01', than_to: '2026-11-30' }, world([...daily, paid('a', '10-05', 'DMart', 900), paid('b', '11-05', 'DMart', 300)]));
  assert.match(text, /DMart went down by ₹600, from ₹900 to ₹300/);
});

test('three largest are three, and rows make no card until some are picked', async () => {
  const top = drawn(await look({ as: 'list', order: 'largest', top: 3 }));
  assert.ok(top.as === 'list' && top.ids.length === 3 && top.amount === 2570);
  const rows = await look({ as: 'rows', budget: 'food' });
  assert.deepEqual([rows.card, rows.rows?.length], [undefined, 20]);
});
test('whole months give a usual one, and a forecast is what is spent and what came after this day before', async () => {
  const months = drawn(await look({ as: 'months' }));
  assert.ok(months.as === 'months' && months.months.length === 3 && months.amount === 13_604);
  const ahead = drawn(await look({ as: 'forecast' }));
  assert.ok(ahead.as === 'forecast' && ahead.low === 15_370 && ahead.high === 15_440 && ahead.due === 299);
  assert.match((await look({ as: 'forecast' }, world(seedSpends))).text, /Too early/);
});
test('a shop spelt wrong is the one they pay, a budget is a budget, and nobody is made up', async () => {
  const l = world();
  const name = (s: string) => { const x = placeSaid(s, l); return 'name' in x ? x.name : 'budget' in x ? `#${x.budget}` : ''; };
  assert.deepEqual(['rapid', 'Rapido', 'swigy', 'zomatto', 'food', 'qwertzy'].map(name), ['Rapido', 'Rapido', 'Swiggy', 'Zomato', '#food', '']);
  const none = await look({ as: 'total', names: ['qwertzy'] });
  assert.ok(none.failed && /Swiggy/.test(none.text));
  const ahead = await look({ as: 'total', period: 'custom', from: '2027-01-02', to: '2027-01-05' });
  assert.ok(ahead.failed && /still to come/.test(ahead.text));
});
test('far above usual needs five payments, and one large amount doesn’t hide itself', () => {
  assert.equal(farAbove(900, [100, 110, 900]), undefined);
  assert.equal(farAbove(900, [100, 110, 120, 105, 900]), 110);
  assert.equal(farAbove(130, [100, 110, 120, 105, 130]), undefined);
  assert.equal(farAbove(500, [200, 200, 200, 200, 500]), 200);
  assert.equal(farAbove(390, [200, 200, 200, 200, 390]), undefined);
  const teas = [100, 110, 120, 105, 900].map((amount, i): Spend => ({ id: `t${i}`, at: `2026-12-1${i}T10:00:00`, merchant: 'Swiggy', amount, categoryId: 'food', source: 'sms' }));
  const odd = drawOdd(world(teas), NOW);
  assert.ok(odd.as === 'odd');
  assert.deepEqual(odd.found.map((x) => [x.kind, x.amount, x.was]), [['unusual', 900, 110]]);
});

test('a sum uses what was found or said, a rate is never ours, and a result has its working', async () => {
  await look({ as: 'total', budget: 'food' });
  const each = drawn(await run('work_out', { what: 'sum', sum: '{c1}/4', title: 'Each share', unit: 'rupees' }));
  assert.ok(each.as === 'sum' && each.value === 1290 && each.working === '₹5,160 ÷ 4' && each.count === 20);
  assert.match((await run('work_out', { what: 'sum', sum: '{c1}*777', title: 'Much', unit: 'rupees' })).text, /777 is in no result/);
  assert.match((await run('work_out', { what: 'sum', sum: '{c9}/4', title: 'Each', unit: 'rupees' })).text, /no result c9/);
  const sip = { what: 'sip', amount: 5000, rate: 12, months: 36, title: 'It may become', unit: 'rupees' };
  assert.match((await run('work_out', sip, '5000 a month for 3 years, what will it be?')).text, /never said 12%/);
  assert.match((await run('work_out', sip, '5000 a month for 3 years at 12%')).text, /^₹2,15,384: It may become\./);
  assert.match((await run('work_out', { what: 'months_to_goal', amount: 5000, title: 'Months to go', unit: 'number' }, '5000')).text, /^4: Months to go\. ₹15,500 still needed/);
});

test('an amount of theirs, a name or a shop they paid never goes into a search', async () => {
  const l = world([...seedSpends, { id: 'f', at: '2026-12-20T19:00:00', merchant: 'Fatima Demowala', amount: 9000, categoryId: 'other', source: 'sms', place: { name: 'Fatima Demowala', kind: 'person', by: 'you' } }]);
  for (const query of ['where to invest 5160 rupees', 'Fatima Demowala fd rate', 'is Udupi Café expensive', 'rate for a@okbank']) {
    const made = argsProblem('web', { query }) ? { failed: true } : await run('web', { query }, 'where do I put it?', { l });
    assert.ok(made.failed, query);
  }
  assert.equal(server.searched.length, 0);
  server.found = [{ title: 'FD rates', url: 'https://www.sbi.co.in/fd', site: 'sbi.co.in', text: 'One year: 6.8%' }, { title: 'Bad', url: 'http://x.test', site: 'x.test', text: '' }];
  const made = await run('web', { query: 'one year FD rate SBI' });
  assert.ok(made.card?.is === 'web' && made.card.found.length === 1 && !('text' in made.card.found[0]));
  server.found = [];
  assert.match((await run('web', { query: 'one year FD rate SBI' })).text, /could not check it/);
});

test('shops are asked for the product only, a sample is called one, and food is their own orders', async () => {
  const offer = (shop: string, goods: number): ShopOffer => ({ shop, lines: [], missing: [], issues: [], goods, fees: 0, total: goods, overLimit: false });
  server.shop = (job: ShopJob): ShopResult => ({ heard: '', job, origin: 'sample', recommendation: offer('Zepto', 6600), reason: { basis: 'total', feesCouldChangeWinner: false, differentPacks: false, comparableShops: 2 }, others: [offer('Blinkit', 6800)], missing: [] });
  const milk = await run('shops', { kind: 'groceries', items: [{ query: 'milk', amount: 1000, unit: 'ml' }] });
  assert.match(milk.text, /^₹66: 1 litre milk at Zepto/);
  assert.match(milk.text, /sample prices/);
  // Our server takes these words only, so anything else is for a page and never leaves for a shop.
  server.shop = () => assert.fail('asked a shop');
  assert.match((await run('shops', { kind: 'product', items: [{ query: 'boat airdopes 141' }] })).text, /use web/);
  const food = await run('shops', { kind: 'food', items: [{ query: 'biryani' }] });
  assert.match(food.text, /own past orders/);
  assert.equal(drawn(food).as, 'split');
});

test('nothing is changed by a maybe, a no, an unsaid amount or a noticing, and nothing is done twice', async () => {
  const before = useStore.getState();
  const log = { what: 'log', amount: 60, item: 'auto', budget: 'travel' };
  const move = { what: 'move', amount: 500, budget: 'shopping', to_budget: 'food' };
  for (const [args, heard] of [[log, 'auto ke 60 nahi diye'], [log, 'auto ke 80 diye'], [log, ''], [move, 'maybe move 500 from shopping to food'], [move, 'shayad 500 shopping se food mein'], [{ what: 'limit', amount: 7000, budget: 'food' }, 'should I make food 7000?']] as const) {
    assert.ok((await run('do', args, heard)).failed, heard);
  }
  assert.equal(useStore.getState().spends, before.spends);
  assert.equal(useStore.getState().categories, before.categories);
  const done = new Set<string>();
  assert.ok(!(await run('do', log, 'auto ke 60 diye', { done })).failed);
  assert.match((await run('do', log, 'auto ke 60 diye', { done })).text, /already done/);
});
test('what is done has a way back: a limit, a move, quiet, a fact and a note', async () => {
  const l = () => world(useStore.getState().spends, { categories: useStore.getState().categories });
  const limitOf = (id: string) => useStore.getState().categories.find((c) => c.id === id)!.limit;
  const [food, shopping] = [limitOf('food'), limitOf('shopping')];
  const back = async (args: object, heard: string, changed: () => boolean) => {
    const made = await run('do', args, heard, { l: l() });
    assert.ok(made.card?.is === 'done' && made.card.undo && canTakeBack(made.card.undo), made.text);
    assert.ok(changed(), heard);
    assert.ok(takeBack(made.card.undo));
    assert.ok(!changed(), `${heard} is taken back`);
  };
  await back({ what: 'limit', amount: 7000, budget: 'food' }, 'make my food budget 7000', () => limitOf('food') === 7000);
  await back({ what: 'move', amount: 500, budget: 'shopping', to_budget: 'food' }, 'move 500 from shopping to food', () => limitOf('food') === food + 500 && limitOf('shopping') === shopping - 500);
  await back({ what: 'quiet', budget: 'food' }, 'stop telling me about food', () => useDid.getState().quiet.includes('food'));
  await back({ what: 'remember', fact: { key: 'bill', subject: 'rent', value: { amount: 12000 } } }, 'my rent is 12000', () => useAbout.getState().book.facts.some((f) => f.key === 'bill' && f.value.amount === 12000));
  await back({ what: 'remember', text: 'dal at home' }, 'If I open a food app after nine, tell me there is dal at home', () => useNotes.getState().notes.some((n) => n.id !== 'sample'));
});
test('sharing, opening and reminding only get ready, and an address has to come from a page that was found', async () => {
  await look({ as: 'total', budget: 'food' });
  await run('work_out', { what: 'sum', sum: '{c1}/4', title: 'Each share', unit: 'rupees' });
  const sent = await run('do', { what: 'share', amount: 1290, item: 'food' }, 'x', { upi: 'me@okbank' });
  assert.ok(sent.card?.is === 'done' && !sent.card.undo && sent.card.tap?.do === 'share');
  assert.match(sent.card.tap.text, /₹1,290.*upi:\/\/pay\?pa=me%40okbank&am=1290&cu=INR/);
  assert.ok(!/okbank/.test(sent.text), 'their UPI ID stays on the phone');
  assert.ok((await run('do', { what: 'share', amount: 999, item: 'food' })).failed);
  assert.ok((await run('do', { what: 'share', amount: 1291, item: 'food' })).failed);
  assert.ok((await run('do', { what: 'share', text: 'Please send ₹75,432' })).failed);
  assert.ok((await run('do', { what: 'remind', text: 'Pay ₹75,432', on: '2027-01-03' })).failed);
  assert.ok((await run('do', { what: 'open', url: 'https://evil.test/pay' })).failed);
  assert.ok((await run('do', { what: 'remind', text: 'Pay rent', on: '2026-12-01' })).failed);
  const rent = await run('do', { what: 'remind', text: 'Pay rent', on: '2027-01-03' });
  assert.ok(rent.card?.is === 'done' && rent.card.tap?.do === 'remind');
  const six = await run('do', { what: 'remind', text: 'Pay rent', on: '2027-01-03', time: '18:00' });
  assert.ok(six.card?.is === 'done' && six.card.tap?.do === 'remind' && six.card.tap.time === '18:00' && /6:00/.test(six.card.note ?? ''));
  assert.ok(argsProblem('do', { what: 'remind', text: 'Pay rent', on: '2027-01-03', time: '6 PM' }));
});

test('in Hindi and Marathi what she shows and says is in that language, and no amount has a minus', async () => {
  for (const lang of ['hi-IN', 'mr-IN'] as const) {
    for (const as of ['total', 'split', 'versus', 'list', 'months', 'repeats', 'odd', 'forecast']) {
      const made = await run('look', { as, period: 'this_month' }, 'x', { lang });
      assert.match(made.say ?? '', /[\u0900-\u097f]/, `${lang} ${as}`);
      assert.doesNotMatch(made.say ?? '', /[-−]₹|₹[-−]|undefined|NaN/);
      assert.match(TOOL.look.working({ as, period: 'this_month' } as never, lang), /[\u0900-\u097f]/);
    }
  }
});

test('“tell me when” is kept until they say stop, and isn’t when the budget is there already', async () => {
  const tells = () => useTells.getState().tells.map((t) => [t.categoryId, t.amount]);
  assert.ok((await run('do', { what: 'tell_me', amount: 3000, budget: 'food' }, 'tell me when food passes 3000')).failed);
  await run('do', { what: 'tell_me', amount: 5500, budget: 'food' }, 'tell me when food passes 5500');
  const made = await run('do', { what: 'tell_me', amount: 5800, budget: 'food' }, 'make that 5800');
  assert.deepEqual(tells(), [['food', 5800]]);
  assert.ok(made.card?.is === 'done' && made.card.undo && takeBack(made.card.undo));
  assert.deepEqual(tells(), [['food', 5500]]);
  const quiet = await run('do', { what: 'quiet', budget: 'food' }, 'stop telling me about food');
  assert.deepEqual(tells(), []);
  assert.ok(quiet.card?.is === 'done' && takeBack(quiet.card.undo!));
  assert.deepEqual(tells(), [['food', 5500]]);
});
test('a notification they tap uses the current budget and the payments behind it', () => {
  const open = (about: string) => openerIn(world(), NOW, about, 'A title', 'A body');
  const { proof, title, note } = open('budget-food');
  assert.deepEqual([proof.length, title], [20, '₹840 left for food till 31 December']);
  assert.doesNotMatch(note, /A body/);
  assert.deepEqual(open('tell-2026-12-3000-food').proof, proof);
  assert.ok(open('debit-Video streaming-2026-12-27').proof.length >= 1);
  assert.deepEqual(open('month-sweep-2026-11').proof, []);
});

test('rent paid to a person every month is named as that, with what they chose beside it', async () => {
  const rent = (month: number): Spend => ({ id: `rent-${month}`, amount: 21_000, merchant: 'Venkatesh Rao', source: 'sms', categoryId: 'unsorted', at: new Date(2026, month - 1, 3, 10).toISOString() });
  const l = world([...earlierSpends, ...seedSpends, rent(10), rent(11), rent(12)]);
  for (const by of ['budget', 'place']) {
    const { text } = await look({ as: 'split', by }, l);
    assert.match(text, /₹21,000 to person_\d+|₹21,000 to Venkatesh Rao/);
    assert.match(text, /looks like rent.*the largest they choose themselves: /);
  }
  assert.doesNotMatch((await look({ as: 'split', by: 'budget' })).text, /looks like rent/);
});
