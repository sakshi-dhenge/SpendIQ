import assert from 'node:assert/strict';
import { test } from 'node:test';
import { billFor, orderPayment, starter } from './order.ts';
import { placesCopy } from '../i18n/places.ts';
import { DEMO_NOW, seedCategories, seedSpends } from './seed.ts';
import { orderPreview } from '../moment/orderPreview.ts';

test('a cart pays delivery and platform once, GST on items, and nothing for an empty cart', () => {
  assert.deepEqual(billFor(starter), { count: 1, items: 440, delivery: 28, platform: 10, gst: 22, total: 500 });
  assert.deepEqual(billFor({ biryani: 2, coconut: 1 }), { count: 3, items: 960, delivery: 28, platform: 10, gst: 48, total: 1046 });
  assert.deepEqual(billFor({ biryani: 0 }), { count: 0, items: 0, delivery: 0, platform: 0, gst: 0, total: 0 });
});

test('the pill stays at actual spending while the banner and its bar preview the entire bill', () => {
  const preview = (total: number) => orderPreview(seedCategories[0], seedSpends, new Date(DEMO_NOW), total);
  const { pill, banner } = preview(billFor(starter).total);
  assert.equal(pill.short, '₹5,160');
  assert.equal(banner?.title, '₹340 left after this');
  assert.equal(banner?.detail, '₹840 left for food now · ₹500 in cart');
  assert.equal(banner?.fraction, 5660 / 6000);
  assert.equal(preview(840).banner?.title, '₹0 left after this');
  assert.equal(preview(1046).banner?.title, '₹206 over after this');
  assert.equal(preview(1046).banner?.tone, 'over');
  assert.equal(preview(0).banner, undefined);
});

test('the demo, its disclosure and the sample bank message name the same shop in every language', () => {
  const payment = orderPayment(billFor(starter).total, new Date(DEMO_NOW));
  assert.equal(payment.merchant, 'Swiggy');
  for (const { shop, more } of Object.values(placesCopy)) {
    for (const line of [more.tryOut.note, shop.pretend, shop.bank.body(payment.amount)]) {
      assert.ok(line.includes(payment.merchant), line);
    }
  }
});
