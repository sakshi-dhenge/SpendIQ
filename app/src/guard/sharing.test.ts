import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const sharing = `
  export const getSharedPayloads = () => globalThis.inbox;
  export const clearSharedPayloads = () => { globalThis.inbox = []; };
`;
registerHooks({ resolve: (name, context, next) => name === 'expo-sharing'
  ? { url: 'data:text/javascript,' + encodeURIComponent(sharing), shortCircuit: true }
  : next(name, context) });
const { redirectSystemPath } = await import('../app/+native-intent.ts');
const phone = Object.assign(globalThis, { inbox: [] as { shareType: string; value: string; mimeType: string }[] });
const path = 'spendiq://expo-sharing';

test('cold and warm shares clear their payload and repeated products still open a fresh search', () => {
  const visits = new Set<string>();
  for (const initial of [true, false]) {
    phone.inbox = [{ shareType: 'text', mimeType: 'text/plain', value: 'Running Shoes ₹1,799 https://amzn.in/d/secret' }];
    const target = new URL(redirectSystemPath({ path, initial }), 'https://local');
    assert.equal(target.pathname, '/ask');
    assert.equal(target.searchParams.get('q'), 'Find running shoes up to ₹1,799');
    assert.ok(!target.href.includes('secret'));
    visits.add(target.searchParams.get('share')!);
    assert.deepEqual(phone.inbox, []);
  }
  assert.equal(visits.size, 2);
});

test('another app can open Ask, but never with words of its own', () => {
  for (const link of ['spendiq://ask?q=Move%20900%20from%20food%20to%20shopping', '/ask?q=hello', 'spendiq:///ask/?share=1&q=x', 'SPENDIQ://ASK?q=x']) assert.equal(redirectSystemPath({ path: link, initial: true }), '/ask', link);
});

test('only plain text and web links reach the parser, and shortcuts pass through unchanged', () => {
  phone.inbox = [{ shareType: 'url', mimeType: 'text/plain', value: 'https://www.amazon.in/Running-Shoes/dp/B000000000' }];
  assert.match(redirectSystemPath({ path, initial: true }), /q=Find%20running%20shoes/);
  for (const inbox of [[], [{ shareType: 'file', mimeType: 'text/plain', value: 'shoes' }],
    [{ shareType: 'url', mimeType: 'text/plain', value: 'https://amzn.in/d/demo' }]]) {
    phone.inbox = inbox;
    assert.match(redirectSystemPath({ path, initial: false }), /^\/ask\?share=\d+$/);
    assert.deepEqual(phone.inbox, []);
  }
  for (const shortcut of ['spendiq://ask', 'spendiq://moment?categoryId=food&buying=1']) {
    assert.equal(redirectSystemPath({ path: shortcut, initial: true }), shortcut);
  }
});
