import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jobCards } from './jobCards.ts';
import { asWatched, fits, itemKey, mayCheck, priceFrom, type JobState, type Watch } from './jobs.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { shoppingCopy } from '../i18n/shopping.ts';
import { sampleWatches } from './jobsSample.ts';
import { seedCategories, seedGoal, seedSpends } from './seed.ts';
import { isShopping, offlineJob } from './shopJob.ts';
import { routesOffline } from '../services/route.ts';
import { runShop } from './shopRun.ts';
import { sampleSources } from './shopSample.ts';
import type { ShopItem } from './shopping.ts';

const day = (d: number, time = '12:00') => new Date(`2026-12-${String(d).padStart(2, '0')}T${time}:00`);
const ledger = { demo: true, profile: { lang: 'en-IN' as const }, categories: seedCategories, spends: seedSpends, goal: seedGoal };
const jobs: JobState = { watches: sampleWatches };
const watch: Watch = { ...sampleWatches[0], id: 'w', limit: { paise: 150_000, inclusive: false }, seen: [] };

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

test('only what they asked to watch is ever brought up, and the sample month’s shoes wait for January', () => {
  assert.deepEqual(jobCards(jobs, ledger, day(26, '13:15')).map((k) => k.id), ['fits-sample-headphones']);
  // Groceries bought again and again say nothing about what is at home, so they never make a card.
  assert.deepEqual(jobCards({ watches: [] }, ledger, day(26, '19:30')), []);
});

test('an invented price never raises a card for a real person', () => {
  assert.deepEqual(jobCards(jobs, { ...ledger, demo: false }, day(26, '19:30')), []);
});

test('going to the shop is asked about once they are back, and not days later', () => {
  const opened = { what: 'sample-headphones', day: '2026-12-26' };
  assert.equal(jobCards({ ...jobs, opened }, ledger, day(26, '19:40'))[0].title, 'Did you buy the headphones?');
  assert.equal(jobCards({ ...jobs, opened }, ledger, day(28)).some((k) => k.job.asking), false);
});

test('the example of something to find is understood in every language', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
    const { idea } = shoppingCopy[lang];
    assert.ok(isShopping(idea), idea);
    assert.deepEqual(offlineJob(idea).items.map((i) => i.query), ['running shoes'], idea);
  }
});

test('an unusual amount is compared as that much', async () => {
  const items: ShopItem[] = [{ query: 'milk', pack: { amount: 2000, unit: 'ml' } }, { query: 'eggs', pack: { amount: 12, unit: 'pc' } }];
  const { recommendation } = await runShop({ heard: '', job: { kind: 'compare_basket', items } }, {}, sampleSources());
  // Zepto: two one-litre packs at 59, and twelve eggs at 101 against two sixes at 54.
  assert.deepEqual([recommendation?.shop, recommendation?.goods, recommendation?.lines.map((l) => l.count)], ['Zepto', 21_900, [2, undefined]]);
});

test('a price over the limit is still kept, so the list can show it', async () => {
  const job = { kind: 'watch_price' as const, items: [{ query: 'headphones' }], limit: { paise: 100_000, inclusive: true } };
  const found = priceFrom(await runShop({ heard: '', job }, {}, sampleSources()), day(26));
  assert.deepEqual([found?.price, found?.shop], [149_900, 'Amazon']);
});

test('a price is looked up at most once in six hours', () => {
  const at = day(26).getTime();
  assert.equal(mayCheck(undefined, at), true);
  assert.equal(mayCheck(at - 5.9 * 3_600_000, at), false);
  assert.equal(mayCheck(at - 6 * 3_600_000, at), true);
});

test('two pack sizes are watched apart', () => {
  const milk = (amount: number): ShopItem => ({ query: 'milk', pack: { amount, unit: 'ml' } });
  assert.notEqual(itemKey(milk(500)), itemKey(milk(1000)));
  assert.equal(itemKey(milk(500)), itemKey({ ...milk(500), assumedPack: true }));
});

test('Home says "may fit" until delivery is known', () => {
  const at = day(26, '13:00').toISOString();
  const card = (plusFees?: true) => jobCards({ watches: [{ ...watch, seen: [{ at, price: 149_900, shop: 'Amazon', ...(plusFees && { plusFees }) }] }] }, ledger, day(26, '14:00'))[0].title;
  assert.equal(card(), 'Headphones fit now');
  assert.equal(card(true), 'Headphones may fit now');
});

test('nothing is offered to buy just after they spent, and it comes back later', () => {
  const at = day(26, '13:00').toISOString();
  const state = { watches: [{ ...watch, seen: [{ at, price: 149_900, shop: 'Amazon' }] }] };
  const order = { id: 'o', at: '2026-12-26T14:00:00', merchant: 'Swiggy', categoryId: 'food', amount: 500, source: 'sms' as const };
  const on = (time: string) => jobCards(state, { ...ledger, spends: [...seedSpends, order] }, day(26, time)).length;
  assert.deepEqual([on('13:30'), on('14:05'), on('16:59'), on('17:05')], [1, 0, 0, 1]);
});

test('on the day something was put off to, the last price is named as the last one seen', () => {
  const [shoes] = jobCards({ watches: [sampleWatches[1]] }, ledger, new Date('2027-01-01T11:30:00'));
  assert.deepEqual([shoes.title, shoes.body], ['You put running shoes off till today', 'Sample prices. The last price I saw: ₹1,599.']);
  assert.deepEqual(jobCards({ watches: [sampleWatches[1]] }, ledger, new Date('2027-01-02T11:30:00')), []);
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

