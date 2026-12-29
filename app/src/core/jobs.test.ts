import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asWatched, basketQuestion, dueItems, fits, itemKey, jobCards, mayCheck, priceFrom, regulars, type Bought, type JobState, type Watch } from './jobs.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { sampleBasket, sampleBought, sampleWatches } from './jobsSample.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedSpends } from './seed.ts';
import { isShopping, offlineJob } from './shopJob.ts';
import { routesOffline } from '../services/route.ts';
import { runShop, USUAL } from './shopRun.ts';
import { sampleSources } from './shopSample.ts';
import type { ShopItem } from './shopping.ts';

const day = (d: number, time = '12:00') => new Date(`2026-12-${String(d).padStart(2, '0')}T${time}:00`);
const bought = (query: string, ...days: number[]): Bought[] => days.map((d) => ({ at: day(d).toISOString(), shop: 'Zepto', items: [{ query }] }));
const ledger = { demo: true, profile: { lang: 'en-IN' as const }, categories: seedCategories, spends: seedSpends, goal: seedGoal };
const jobs: JobState = { watches: sampleWatches, bought: sampleBought, basket: sampleBasket, stopped: [] };
const watch: Watch = { ...sampleWatches[0], id: 'w', limit: { paise: 150_000, inclusive: false }, seen: [] };

test('something is due after its usual gap, from three baskets on', () => {
  assert.deepEqual(dueItems(bought('milk', 2, 6), day(26)), []);
  assert.deepEqual(dueItems(bought('milk', 2, 6, 10), day(13)), []);
  assert.deepEqual(dueItems(bought('milk', 2, 6, 10), day(14, '00:05')).map((r) => [r.key, r.everyDays, r.inDays]), [['milk', 4, 0]]);
  assert.deepEqual(dueItems(bought('milk', 2, 6, 10), day(14), ['milk']), []);
});

test('two baskets in one day count once, and one long break does not move the usual gap', () => {
  assert.deepEqual(regulars(bought('milk', 1, 1, 1), day(2)), []);
  assert.equal(regulars(bought('milk', 1, 3, 5, 15, 17), day(18))[0].everyDays, 2);
});

test('something left alone for three gaps is no longer a habit', () => {
  assert.equal(dueItems(bought('milk', 2, 6, 10), day(21)).length, 1);
  assert.deepEqual(regulars(bought('milk', 2, 6, 10), day(22)), []);
});

test('a watch speaks only when the limit, the money and the day all agree', () => {
  assert.equal(fits(watch, 149_900, 1_650, day(26)), true);
  assert.equal(fits(watch, 150_000, 1_650, day(26)), false);
  assert.equal(fits({ ...watch, limit: { paise: 150_000, inclusive: true } }, 150_000, 1_650, day(26)), true);
  assert.equal(fits(watch, 149_900, 1_498, day(26)), false);
  assert.equal(fits(watch, 149_900, undefined, day(26)), false);
  assert.equal(fits({ ...watch, from: '2027-01-01' }, 149_900, 9_000, day(31, '23:59')), false);
  assert.equal(fits({ ...watch, from: '2027-01-01' }, 149_900, 9_000, new Date('2027-01-01T00:01:00')), true);
});

test('it is said on one day, then not again', () => {
  assert.equal(fits({ ...watch, told: '2026-12-26' }, 149_900, 1_650, day(26, '22:00')), true);
  assert.equal(fits({ ...watch, told: '2026-12-26' }, 149_900, 1_650, day(27)), false);
});

test('the sample month has both cards, and its shoes wait for January', () => {
  assert.deepEqual(jobCards(jobs, ledger, day(26, '13:15')).map((k) => k.id), ['runs-out', 'fits-sample-headphones']);
  const [groceries] = jobCards(jobs, ledger, day(26, '19:30'));
  assert.equal(groceries.title, 'Milk, eggs and bread are due');
  assert.equal(groceries.body, 'You buy them about every 4 days. Today it comes to ₹175 at Zepto, delivered.');
  assert.match(groceries.why, /sample/);
});

test('a shop is called the cheapest only when no hidden fee could beat it', () => {
  const body = (basket: JobState['basket']) => jobCards({ ...jobs, basket }, ledger, day(26, '19:30'))[0].body;
  assert.match(body({ ...sampleBasket, cheapest: true }), /Zepto is cheapest today/);
  assert.doesNotMatch(body({ ...sampleBasket, cheapest: true, plusFees: true }), /cheapest/);
});

test('an invented price never raises a card for a real person', () => {
  const real = { ...ledger, demo: false };
  const cards = jobCards(jobs, real, day(26, '19:30'));
  assert.deepEqual(cards.map((k) => k.id), ['runs-out']);
  assert.doesNotMatch(cards[0].body, /₹/);
  assert.equal('shop' in cards[0].job, false);
});

test('a price for another basket, or from another day, is left out', () => {
  const basket = { ...sampleBasket, sample: undefined };
  assert.doesNotMatch(jobCards({ ...jobs, basket: { ...basket, items: ['milk'] } }, ledger, day(26, '19:30'))[0].body, /₹/);
  assert.doesNotMatch(jobCards({ ...jobs, watches: [], basket }, ledger, day(27, '08:10'))[0].body, /₹/);
});

test('"not yet" is quiet for the day, and going to the shop is asked about once they are back', () => {
  assert.deepEqual(jobCards({ ...jobs, watches: [], notYet: '2026-12-26' }, ledger, day(26, '19:30')), []);
  assert.equal(jobCards({ ...jobs, watches: [], notYet: '2026-12-26' }, ledger, day(27, '08:10')).length, 1);
  const [asked] = jobCards({ ...jobs, opened: { what: 'basket', day: '2026-12-26' } }, ledger, day(26, '19:40'));
  assert.equal(asked.title, 'Did you get milk, eggs and bread?');
  assert.equal(jobCards({ ...jobs, watches: [], opened: { what: 'basket', day: '2026-12-26' } }, ledger, day(28)).some((k) => k.job.asking), false);
});

test('the question it hands to Ask is understood in every language', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
    const [k] = jobCards({ ...jobs, watches: [], basket: undefined }, { ...ledger, profile: { lang } }, day(26, '19:30'));
    assert.ok(k.job.kind === 'basket');
    assert.deepEqual(offlineJob(k.job.ask).items.map((i) => i.query).sort(), ['bread', 'eggs', 'milk'], k.job.ask);
  }
});

test('a looked-up basket keeps its real total, and stays marked as a sample', async () => {
  const items = ['milk', 'eggs', 'bread'].map((query) => ({ query }));
  const found = priceFrom(await runShop({ heard: '', job: { kind: 'compare_basket', items } }, {}, sampleSources()), day(26));
  assert.equal(found?.price, sampleBasket.price);
  assert.equal(found?.shop, sampleBasket.shop);
  assert.equal(found?.cheapest, sampleBasket.cheapest);
  assert.equal(found?.sample, true);
});

test('a price over the limit is still kept, so the list can show it', async () => {
  const job = { kind: 'watch_price' as const, items: [{ query: 'headphones' }], limit: { paise: 100_000, inclusive: true } };
  const found = priceFrom(await runShop({ heard: '', job }, {}, sampleSources()), day(26));
  assert.deepEqual([found?.price, found?.shop, found?.cheapest], [149_900, 'Amazon', false]);
});

test('a price is looked up at most once in six hours', () => {
  const at = day(26).getTime();
  assert.equal(mayCheck(undefined, at), true);
  assert.equal(mayCheck(at - 5.9 * 3_600_000, at), false);
  assert.equal(mayCheck(at - 6 * 3_600_000, at), true);
});

test('comparing starts with their own basket, in words the app can read back', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
    const ask = basketQuestion({ bought: sampleBought, stopped: [] }, lang, new Date(DEMO_NOW));
    assert.ok(isShopping(ask), ask);
    const packs = (items: ShopItem[]) => Object.fromEntries(items.map((i) => [i.query, i.pack ?? USUAL[i.query]]));
    assert.deepEqual(packs(offlineJob(ask).items), packs(sampleBought.at(-1)!.items), ask);
    assert.ok(isShopping(basketQuestion({ bought: [], stopped: [] }, lang, new Date(DEMO_NOW))));
  }
});

test('an unusual amount is said out loud and compared as that much', async () => {
  const items: ShopItem[] = [{ query: 'milk', pack: { amount: 2000, unit: 'ml' } }, { query: 'eggs', pack: { amount: 12, unit: 'pc' } }];
  const bought = [1, 5, 9].map((d) => ({ at: day(d).toISOString(), shop: 'Zepto', items }));
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) assert.deepEqual(offlineJob(basketQuestion({ bought, stopped: [] }, lang, day(13))).items, items);
  const { recommendation } = await runShop({ heard: '', job: { kind: 'compare_basket', items } }, {}, sampleSources());
  // Zepto: two one-litre packs at 59, and twelve eggs at 101 against two sixes at 54.
  assert.deepEqual([recommendation?.shop, recommendation?.goods, recommendation?.lines.map((l) => l.count)], ['Zepto', 21_900, [2, undefined]]);
});

test('two pack sizes are watched apart', () => {
  const milk = (amount: number): ShopItem => ({ query: 'milk', pack: { amount, unit: 'ml' } });
  assert.notEqual(itemKey(milk(500)), itemKey(milk(1000)));
  assert.equal(itemKey(milk(500)), itemKey({ ...milk(500), assumedPack: true }));
});

test('Home says "may fit" until delivery is known', () => {
  const at = day(26, '13:00').toISOString();
  const card = (plusFees?: true) => jobCards({ ...jobs, bought: [], watches: [{ ...watch, seen: [{ at, price: 149_900, shop: 'Amazon', ...(plusFees && { plusFees }) }] }] }, ledger, day(26, '14:00'))[0].title;
  assert.equal(card(), 'Headphones fit now');
  assert.equal(card(true), 'Headphones may fit now');
});

test('nothing is offered to buy just after they spent, and it comes back later', () => {
  const at = day(26, '13:00').toISOString();
  const state = { ...jobs, bought: [], watches: [{ ...watch, seen: [{ at, price: 149_900, shop: 'Amazon' }] }] };
  const order = { id: 'o', at: '2026-12-26T14:00:00', merchant: 'Swiggy', categoryId: 'food', amount: 500, source: 'sms' as const };
  const on = (time: string) => jobCards(state, { ...ledger, spends: [...seedSpends, order] }, day(26, time)).length;
  assert.deepEqual([on('13:30'), on('14:05'), on('16:59'), on('17:05')], [1, 0, 0, 1]);
});

test('groceries come up the day they are due and the next, then they have most likely been bought elsewhere', () => {
  const on = (d: number) => jobCards({ ...jobs, watches: [] }, ledger, day(d)).length;
  assert.deepEqual([25, 26, 27, 28, 30].map(on), [0, 1, 1, 0, 0]);
});

test('on the day something was put off to, the last price is named as the last one seen', () => {
  const [shoes] = jobCards({ ...jobs, bought: [], watches: [sampleWatches[1]] }, ledger, new Date('2027-01-01T11:30:00'));
  assert.deepEqual([shoes.title, shoes.body], ['You put running shoes off till today', 'Sample prices. The last price I saw: ₹1,599.']);
  assert.deepEqual(jobCards({ ...jobs, bought: [], watches: [sampleWatches[1]] }, ledger, new Date('2027-01-02T11:30:00')), []);
});

test('asking again without the size keeps one line on the list', () => {
  const shoes = sampleWatches[1].item;
  assert.equal(itemKey(asWatched(sampleWatches, { query: 'running shoes' })), itemKey(shoes));
  assert.equal(itemKey(asWatched(sampleWatches, { query: 'Running Shoes', size: '9' })), itemKey(shoes));
  assert.notEqual(itemKey(asWatched(sampleWatches, { query: 'running shoes', size: '10' })), itemKey(shoes));
  assert.deepEqual(asWatched(sampleWatches, { query: 'backpack' }), { query: 'backpack' });
});

test('what the empty list offers to say is understood in every language', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
    const job = offlineJob(jobsCopy[lang].page.start.watch);
    assert.equal(job.kind, 'watch_price', lang);
    assert.deepEqual([job.items.map((i) => i.query), job.limit?.paise], [['running shoes'], 200_000], lang);
    // Ask must take it for a question to the shops, never for ₹2,000 already spent.
    assert.deepEqual(routesOffline(jobsCopy[lang].page.start.watch, seedCategories).map((r) => r.kind), ['shop'], lang);
  }
});

test('their own basket is priced before the card speaks, and it still reminds them when no shop answered', () => {
  const real = { ...ledger, demo: false };
  const at = day(26, '19:30');
  const cards = (more: Partial<JobState>) => jobCards({ ...jobs, watches: [], basket: undefined, ...more }, real, at);
  assert.deepEqual(cards({ checked: {} }), []);
  assert.doesNotMatch(cards({ checked: { basket: at.getTime() - 60_000 } })[0].body, /₹/);
  assert.match(cards({ checked: {}, basket: { ...sampleBasket, at: day(26, '19:29').toISOString(), sample: undefined } })[0].body, /₹175 at Zepto/);
  assert.equal(jobCards({ ...jobs, watches: [], checked: {} }, ledger, at).length, 1);
});
