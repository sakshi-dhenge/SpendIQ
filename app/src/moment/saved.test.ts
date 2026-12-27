import assert from 'node:assert/strict';
import { test } from 'node:test';
import { persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { watchSaved, type ReadStatus } from './saved.ts';

function ledger() {
  let fail = false;
  const store = createStore(persist(() => ({ ready: false }), {
    name: 'probe', skipHydration: true,
    storage: {
      getItem: async () => {
        if (fail) throw Error('read failed');
        return { state: { ready: true }, version: 0 };
      },
      setItem: () => {}, removeItem: () => {},
    },
  }));
  return { store, failRead: () => { fail = true; } };
}

test('a read between render and subscription is picked up', async () => {
  const { store } = ledger();
  assert.equal(store.persist.hasHydrated(), false);
  await store.persist.rehydrate();
  const seen: ReadStatus[] = [];
  const stop = watchSaved([store.persist], (s) => seen.push(s));
  assert.deepEqual(seen, ['ready']);
  stop();
});

test('a late read waits for both stores and unsubscribes', async () => {
  const a = ledger().store.persist;
  const b = ledger().store.persist;
  const seen: ReadStatus[] = [];
  const stop = watchSaved([a, b], (s) => seen.push(s));
  await a.rehydrate();
  assert.deepEqual(seen, []);
  await b.rehydrate();
  stop();
  await a.rehydrate();
  assert.deepEqual(seen, ['ready']);
});

test('a rejected read never releases the initial state, and a retry can recover', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { store, failRead } = ledger();
  const seen: ReadStatus[] = [];
  const stop = watchSaved([store.persist], (s) => seen.push(s));
  failRead();
  await store.persist.rehydrate();
  t.mock.timers.tick(5000);
  assert.deepEqual(seen, ['failed']);
  store.persist.setOptions({ storage: ledger().store.persist.getOptions().storage });
  await store.persist.rehydrate();
  assert.deepEqual(seen, ['failed', 'ready']);
  stop();
});
