import assert from 'node:assert/strict';
import test from 'node:test';
import { compareShopping, matches, type Quote, type ShopItem, type ShopJob, type ShopRead } from './shopping.ts';

const now = 180_000;
const milk: ShopItem = { query: 'milk' };
const bread: ShopItem = { query: 'bread' };
const quote = (shop: string, data: Partial<Quote> = {}): Quote => ({
  shop, name: 'Amul Taaza Milk', brand: 'Amul', price: 6000, amount: 1000, unit: 'ml', fees: null,
  origin: 'live', mrp: 6400, link: null, seenAt: now - 65_000, ...data,
});
const read = (shop: string, ...lines: Quote[][]): ShopRead => ({ shop, results: lines.map((quotes) => ({ quotes })) });
const compare = (items: ShopItem[], reads: ShopRead[], limit?: ShopJob['limit']) =>
  compareShopping('', { kind: items.length > 1 ? 'compare_basket' : 'find_product', items, limit }, 'live', reads, now);

test('require the same brand and variant, exclude samples and retain the original age', () => {
  const result = compare([milk], [
    read('A', [quote('A')]),
    read('B', [
      quote('B', { name: 'Taaza Milk 1 L', price: 5900 }), quote('B', { name: 'Amul Gold Milk', price: 5000 }),
      quote('B', { brand: 'Other', price: 4000 }), quote('B', { origin: 'sample', price: 2000 }),
    ]),
  ]);
  assert.equal(result.recommendation?.goods, 5900);
  assert.equal(result.recommendation?.lines[0].ageSeconds, 65);
  assert.equal(result.reason.basis, 'goods');
  assert.equal(result.reason.feesCouldChangeWinner, true);
  assert.equal(matches(milk, quote('A', { name: 'Milk Chocolate', unit: 'g' })), false);
});

test('compare litres when packs differ, but never replace an explicit pack', () => {
  const reads = [read('A', [quote('A')]), read('B', [quote('B', { amount: 500, price: 3200 })])];
  const any = compare([milk], reads);
  assert.equal(any.reason.basis, 'unit_price');
  assert.equal(any.recommendation?.shop, 'A');
  assert.equal(any.others[0].lines[0].unitPrice, 6400);
  const exact = compare([{ query: 'milk', pack: { amount: 500, unit: 'ml' } }], reads);
  assert.equal(exact.recommendation?.shop, 'B');
  assert.equal(exact.reason.differentPacks, true);
  assert.deepEqual(exact.others[0].missing, ['milk']);
  assert.equal(exact.others[0].goods, null);
});

test('one fee per complete basket, unknown fees matter only if the other shop could win', () => {
  const basket = (shop: string, price: number, fees: number | null) => read(shop,
    [quote(shop, { price, fees })], [quote(shop, { name: 'Brown Bread', price: 4000, amount: 400, unit: 'g', fees })]);
  const base = [basket('A', 6000, 2000), basket('B', 5700, 3000), read('C', [quote('C', { price: 100 })], [])];
  const result = compare([milk, bread], [...base, basket('D', 5900, null)]);
  assert.equal(result.recommendation?.shop, 'A');
  assert.equal(result.recommendation?.total, 12000);
  assert.equal(result.reason.feesCouldChangeWinner, true);
  assert.deepEqual(result.others.find((o) => o.shop === 'C')?.missing, ['bread']);
  assert.equal(compare([milk, bread], [...base, basket('D', 9000, null)]).reason.feesCouldChangeWinner, false);
});

test('size and colour must be stated on the offer, and under is strict', () => {
  const shoes = { query: 'running shoes', size: '9', colour: 'black' };
  const pair = quote('A', { name: 'Black Running Shoes UK 9', amount: 1, unit: 'pc', price: 400000, fees: 0 });
  assert.equal(matches(shoes, { ...pair, name: 'Black Running Shoes UK 10' }), false);
  assert.equal(matches(shoes, { ...pair, name: 'Blue Running Shoes UK 9' }), false);
  assert.equal(compare([shoes], [read('A', [pair])], { paise: 400000, inclusive: false }).recommendation, null);
  assert.equal(compare([shoes], [read('A', [pair])], { paise: 400000, inclusive: true }).recommendation?.shop, 'A');
});
