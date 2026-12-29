import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bankOf, bankText, billFor, changed, orderPayment, starter } from './order.ts';
import type { Told } from './types.ts';
import { placesCopy } from '../i18n/places.ts';
import { DEMO_NOW } from './seed.ts';

test('a cart pays delivery and platform once, GST on items, and nothing for an empty cart', () => {
  assert.deepEqual(billFor(starter), { count: 1, items: 440, delivery: 28, platform: 10, gst: 22, total: 500 });
  assert.deepEqual(billFor({ biryani: 2, coconut: 1 }), { count: 3, items: 960, delivery: 28, platform: 10, gst: 48, total: 1046 });
  assert.deepEqual(billFor({ biryani: 0 }), { count: 0, items: 0, delivery: 0, platform: 0, gst: 0, total: 0 });
});

test('a cart holds one restaurant’s dishes, never fewer than none', () => {
  const at = { from: 0, dishes: starter };
  assert.deepEqual(changed(at, 0, 'brownie', 1), { from: 0, dishes: { biryani: 1, brownie: 1 } });
  assert.deepEqual(changed(at, 1, 'dosa', 1), { from: 1, dishes: { dosa: 1 } });
  assert.deepEqual(changed({ from: 0, dishes: {} }, 0, 'biryani', -1).dishes, { biryani: 0 });
});

test('two orders of one amount at one moment are two payments, told by the bank they left from', () => {
  const now = new Date(DEMO_NOW);
  const [a, b] = [orderPayment(500, now, 'SBI'), orderPayment(500, now, 'SBI')];
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.ref, b.ref);
  const told = (account: string, at: string) => ({ kind: 'balance', account, at, amount: 1 }) as unknown as Told;
  assert.equal(bankOf([told('SBI', '2026-12-01'), told('IDFC First', '2026-12-20')]), 'IDFC First');
  assert.deepEqual(bankText('IDFC First', 1046, now), { from: 'JD-IDFCFB-S', body: 'Rs.1,046.00 debited from A/c XX4821 to Swiggy by UPI on 26-12-26. -IDFC First Bank' });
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
