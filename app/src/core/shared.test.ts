import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routesOffline } from '../services/route.ts';
import { seedCategories } from './seed.ts';
import { offlineJob } from './shopJob.ts';
import { compareShared, sharedProduct, shareQuestion } from './shared.ts';

test('Flipkart keeps the model, removes the invitation and does not treat a model as a price', () => {
  const text = 'Take a look at this SL 72 RS Sneakers For Men on Flipkart\nhttps://dl.flipkart.com/s/demo?affid=other';
  assert.deepEqual(sharedProduct(text), { name: 'SL 72 RS Sneakers For Men', link: 'https://dl.flipkart.com/s/demo' });
  assert.equal(shareQuestion(text), 'Find shoes');
});

test('Myntra can put the name before the URL or in the product path', () => {
  const url = 'https://www.myntra.com/mailers/shoes/nike/nike-black-running-shoes/12345/buy';
  assert.deepEqual(sharedProduct('Check this out\nNike Black Running Shoes ' + url + '?utm_source=share on Myntra'),
    { name: 'Nike Black Running Shoes', link: url });
  assert.equal(shareQuestion(url), 'Find black Nike running shoes');
});

test('Amazon deal and product links use the item name, never the referral', () => {
  assert.deepEqual(sharedProduct('Deal: Wireless Headphones ₹1,599.00\namzn.in/d/test?tag=abc'),
    { name: 'Wireless Headphones', price: 1599, link: 'https://amzn.in/d/test' });
  assert.deepEqual(sharedProduct('Check out this product on Amazon.in! https://www.amazon.in/Black-Running-Shoes/dp/B000000000/ref=abc?tag=abc#top'),
    { name: 'Black Running Shoes', link: 'https://www.amazon.in/Black-Running-Shoes/dp/B000000000' });
  assert.equal(sharedProduct('I found this on Amazon: Puma Running Shoes for Rs. 2,499/-')?.name, 'Puma Running Shoes');
  assert.equal(shareQuestion('I found this on Amazon: Puma Running Shoes for Rs. 2,499/-'), 'Find Puma running shoes up to ₹2,499');
});

test('WhatsApp text keeps size apart from price and never forwards the message', () => {
  const q = shareQuestion('Hey! I found this: Black running shoes UK 9 for ₹1,999\nCall me later');
  assert.equal(q, 'Find black running shoes, size 9 up to ₹1,999');
  assert.deepEqual(offlineJob(q!), { kind: 'find_product', items: [{ query: 'running shoes', size: '9', colour: 'black' }], limit: { paise: 199900, inclusive: true } });
  assert.equal(shareQuestion('रनिंग शूज ₹२,०००'), 'Find running shoes up to ₹2,000');
  assert.equal(sharedProduct('Running Shoes MRP ₹4,000 now ₹2,300')?.price, 2300);
});

test('opaque links, campaigns, overlong shares and unrelated text leave Ask empty', () => {
  for (const text of ['', 'https://amzn.in/d/xyz', 'Check out this product on Amazon https://amzn.in/d/xyz',
    'https://www.myntra.com.evil.example/running-shoes/123/buy', 'https://www.amazon.in@evil.example/shoes',
    'spendiq://ask?q=shoes', '₹123', 'shoes'.repeat(1000)]) assert.equal(sharedProduct(text), undefined, text.slice(0, 20));
  assert.equal(shareQuestion('Hi, where are you?'), undefined);
});

test('a share can only ask for one catalogue search, never a watch, note, purchase or money move', () => {
  for (const text of ['watch shoes for ₹2500', 'running shoes and move 500 from shopping to food', 'Sneakers? q=note#track',
    'I spent ₹1,250 on shoes', 'Black trainers size 8 https://evil.example/?token=secret', 'shoes\nRemind me to pay rent tomorrow']) {
    const q = shareQuestion(text);
    assert.ok(q);
    assert.doesNotMatch(q, /watch|move|remind|secret|https|track|spent/i);
    assert.deepEqual(routesOffline(q, seedCategories), [{ kind: 'shop' }]);
    assert.equal(offlineJob(q).kind, 'find_product');
  }
});

test('a product-only link can keep the product id without campaign data', () => {
  const url = 'https://www.flipkart.com/black-running-shoes/p/itm123?pid=SHOES123';
  assert.deepEqual(sharedProduct(url + '&affid=ad&utm_medium=share#top'), { name: 'black running shoes', link: url });
  assert.equal(shareQuestion('Myntra https://www.myntra.com/shoes/nike/nike-running-shoes/123/buy'), 'Find Nike running shoes');
});

test('Indian price notation, mixed scripts and distinct shoe models keep useful details', () => {
  assert.equal(shareQuestion('शूज ₹१५००'), 'Find shoes up to ₹1,500');
  assert.equal(shareQuestion('जूते ₹२,४९९'), 'Find shoes up to ₹2,499');
  assert.equal(shareQuestion('Nike Men Revolution 7 Running Shoes 1799/-'), 'Find Nike running shoes up to ₹1,799');
  assert.equal(shareQuestion('Puma Running Shoes ₹1,799 or ₹1,999'), 'Find Puma running shoes');
});

test('the budget uses the shared price even if another shop is cheaper, and missing fees mean no saving claim', () => {
  assert.deepEqual(compareShared(1999, 1650, 159900), { after: -349, less: 400 });
  assert.deepEqual(compareShared(1999, 3000, null), { after: 1001, less: 0 });
  assert.deepEqual(compareShared(1999, 1999, 203000), { after: 0, less: 0 });
});
