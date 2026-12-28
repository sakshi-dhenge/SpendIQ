import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Out } from '../ai/wire.ts';
import type { Notice } from '../brain/found/types.ts';
import type { Spend } from '../core/types.ts';

const phone: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async k => m.get(k) ?? null, setItem: async (k,v) => void m.set(k,v) };',
};
registerHooks({ resolve: (name, ctx, next) => phone[name] ? { url: 'data:text/javascript,' + encodeURIComponent(phone[name]), shortCircuit: true } : next(name, ctx) });
const { useStore } = await import('./store.ts');
const { useAI } = await import('./ai.ts');
const { useFound, reactToFound, searchToday } = await import('./found.ts');
const { useDid, world } = await import('./did.ts');
const { insightsOf } = await import('../brain/insights/index.ts');
const { onlyTheirs } = await import('../services/samples.ts');
await Promise.all([useStore, useAI, useFound, useDid].map(s => s.persist.rehydrate()));
const spends = [12, 11, 10].flatMap(month => Array.from({ length: 12 }, (_, i): Spend => ({
  id: month + '-' + i, merchant: 'Uber', source: 'sms', amount: month === 12 ? 400 : 200, categoryId: 'travel',
  at: `2026-${month}-${String(i + 1).padStart(2, '0')}T17:30:00`,
})));
const claims = [{ shape: 'creep', subject: 'Uber', other: '', when: 'all' }];
const sent: Out<Notice>[] = [];
const search = () => searchToday(world, async request => { sent.push(request); return { claims }; });
function advance(day: number, changed = true) {
  const demoClock = `2026-12-${day}T13:00:00`;
  useStore.setState({ demoClock, spends: changed ? [...spends, { ...spends[0], id: 'extra', at: demoClock }] : spends });
}
beforeEach(() => {
  useStore.setState({ ready: true, demo: true, spends, categories: [], told: [], demoClock: '2026-12-20T13:00:00' });
  useFound.setState({ sample: { muted: [], reactions: {} } });
  useAI.getState().notNow();
  sent.length = 0;
});

test('consent, a single attempt even across reloads, changed payments and the real-ledger stand-in guard', async () => {
  await search();
  assert.equal(sent.length, 0);
  useAI.getState().turnOn();
  await Promise.all([search(), search()]);
  await useFound.persist.rehydrate();
  await search();
  assert.equal(sent.length, 1);
  assert.equal(world().found?.claim.subject, 'Uber');
  advance(21, false);
  await search();
  assert.equal(sent.length, 1);
  advance(21);
  await search();
  assert.equal(sent.length, 2);
  assert.ok(insightsOf(world(), new Date('2026-12-21T17:00:00')).some(x => x.kind === 'found'));
  const guarded = onlyTheirs({ notice: search } as unknown as import('../services/types.ts').Coach, () => false, async () => 'stand-in');
  await assert.rejects(guarded.notice!(sent[0], new AbortController().signal), /stand-in/);
});

test('two ignored days rest a shape, a chat opening reverses the impression, and dismissal removes the subject', async () => {
  useAI.getState().turnOn();
  await search();
  reactToFound('found:2026-12-20', 'seen');
  reactToFound('found:2026-12-20', 'seen');
  advance(21);
  await search();
  assert.deepEqual(sent[1].ignored, ['creep']);
  reactToFound('found:2026-12-21', 'seen');
  assert.equal(useFound.getState().sample.reactions.creep?.until, '2027-01-20');
  useDid.getState().say('talk:found:2026-12-21');
  assert.deepEqual(useFound.getState().sample.reactions.creep, { useful: true });
  advance(22);
  await search();
  assert.deepEqual(sent[2].useful, ['creep']);
  reactToFound('found:2026-12-22', 'mute');
  assert.equal(world().found, undefined);
  advance(23);
  await search();
  assert.equal(sent.length, 3);
  assert.equal(world().found, undefined);
});

test('a late answer after consent was withdrawn cannot be displayed or retried', async () => {
  useAI.getState().turnOn();
  await searchToday(world, async (_, signal) => {
    useAI.getState().notNow();
    assert.equal(signal.aborted, true);
    return { claims };
  });
  useAI.getState().turnOn();
  await search();
  assert.equal(sent.length, 0);
  assert.equal(world().found, undefined);
});
