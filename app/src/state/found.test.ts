import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Out } from '../ai/wire.ts';
import type { DayAsk } from '../brain/found/types.ts';
import type { Spend } from '../core/types.ts';

const phone: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async k => m.get(k) ?? null, setItem: async (k,v) => void m.set(k,v) };',
};
registerHooks({ resolve: (name, ctx, next) => phone[name] ? { url: 'data:text/javascript,' + encodeURIComponent(phone[name]), shortCircuit: true } : next(name, ctx) });
const { useStore } = await import('./store.ts');
const { useAI } = await import('./ai.ts');
const { useFound, reactToFound, prepareToday } = await import('./found.ts');
const { useDid, world } = await import('./did.ts');
const { insightsOf } = await import('../brain/insights/index.ts');
const { onlyTheirs } = await import('../services/samples.ts');
await Promise.all([useStore, useAI, useFound, useDid].map(s => s.persist.rehydrate()));
const spends = [12, 11, 10].flatMap(month => Array.from({ length: 12 }, (_, i): Spend => ({
  id: month + '-' + i, merchant: 'Uber', source: 'sms', amount: month === 12 ? 400 : 200, categoryId: 'travel',
  at: `2026-${month}-${String(i + 1).padStart(2, '0')}T17:30:00`,
})));
const sent: Out<DayAsk>[] = [];
/** Takes the first fact there is, as it is. */
const answer = (request: DayAsk) => ({ home: { fact: request.facts[0]?.id ?? '', title: '', note: '' }, tell: true, hello: { fact: '', line: '' }, asks: [], banners: [] });
const search = () => prepareToday(world, async request => { sent.push(request); return answer(request); });
const lead = () => { const { found } = world(); return found?.claim?.subject; };
function advance(day: number, changed = true) {
  const demoClock = `2026-12-${day}T13:00:00`;
  useStore.setState({ demoClock, spends: changed ? [...spends, { ...spends[0], id: 'extra', at: demoClock }] : spends });
}
beforeEach(() => {
  useStore.setState({ ready: true, demo: true, spends, categories: [], told: [], demoClock: '2026-12-20T13:00:00' });
  useFound.setState({ sample: { muted: [], rests: {}, liked: [] } });
  useAI.getState().notNow();
  sent.length = 0;
});

test('nothing before a yes, one call a day even across reloads, a new one the next day, and none to a stand-in with real money', async () => {
  await search();
  assert.equal(sent.length, 0);
  useAI.getState().turnOn();
  await Promise.all([search(), search()]);
  await useFound.persist.rehydrate();
  await search();
  assert.equal(sent.length, 1);
  assert.equal(lead(), 'cab');
  advance(21, false);
  await search();
  await search();
  assert.equal(sent.length, 2);
  assert.ok(insightsOf(world(), new Date('2026-12-21T17:00:00')).some(x => x.kind === 'found'));
  const guarded = onlyTheirs({ notice: search } as unknown as import('../services/types.ts').Coach, () => false, async () => 'stand-in');
  await assert.rejects(guarded.notice!(sent[0], new AbortController().signal), /stand-in/);
});

test('what was seen and not opened rests, for longer the second time, an opening shortens it, and a dismissed subject stays away', async () => {
  useAI.getState().turnOn();
  const rests = () => Object.values(useFound.getState().sample.rests);
  await search();
  reactToFound('found:2026-12-20', 'seen');
  reactToFound('found:2026-12-20', 'seen');
  assert.deepEqual(rests(), [{ until: '2026-12-27', passed: 1 }]);
  advance(21);
  await search();
  assert.notEqual(lead(), 'cab', 'it had its day');
  advance(27);
  await search();
  assert.equal(lead(), 'cab');
  reactToFound('found:2026-12-27', 'seen');
  assert.deepEqual(rests(), [{ until: '2027-01-26', passed: 2 }]);
  useDid.getState().say('talk:found:2026-12-27');
  assert.deepEqual(rests(), [{ until: '2026-12-30', passed: 0 }]);
  assert.deepEqual(useFound.getState().sample.liked, ['creep']);
  advance(30);
  await search();
  assert.deepEqual([sent.at(-1)!.liked, lead()], [['creep'], 'cab']);
  reactToFound('found:2026-12-30', 'mute');
  assert.equal(lead(), undefined);
  advance(31);
  await search();
  assert.notEqual(lead(), 'cab');
});

test('a broken, empty or invented answer leaves the phone’s own Home, and a dropped line doesn’t use up the day', async () => {
  useAI.getState().turnOn();
  const { knownOf } = await import('../brain/know.ts');
  const { leadOf } = await import('../brain/found/day.ts');
  const at = new Date('2026-12-20T13:00:00');
  const home = () => knownOf(world(), at, leadOf(world(), at));
  const own = home();
  for (const reply of [undefined, 'x', {}, { home: 3, asks: 'q1', banners: [{}] }, { home: { fact: 'f99', title: 'Cabs cost ₹9 more', note: 'Your 5 payments so far this month averaged ₹9.' }, tell: true, hello: { fact: 'f98', line: 'x' }, asks: ['q77'], banners: ['b9_9'] }]) {
    useFound.setState({ sample: { muted: [], rests: {}, liked: [] } });
    await prepareToday(world, async () => reply);
    assert.deepEqual(home(), own);
  }
  useFound.setState({ sample: { muted: [], rests: {}, liked: [] } });
  await prepareToday(world, async () => { throw new Error('offline'); });
  await search();
  assert.equal(sent.length, 1);
});

test('a late answer after consent was withdrawn cannot be displayed or retried', async () => {
  useAI.getState().turnOn();
  await prepareToday(world, async (request, signal) => {
    useAI.getState().notNow();
    assert.equal(signal.aborted, true);
    return answer(request);
  });
  useAI.getState().turnOn();
  await search();
  assert.equal(sent.length, 0);
  assert.equal(world().found, undefined);
});
