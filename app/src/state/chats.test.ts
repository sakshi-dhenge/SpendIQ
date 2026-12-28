import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import type { Chat, Turn } from '../ai/agent/types.ts';

const fake: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({
  resolve: (s, c, next) => (fake[s] ? { url: `data:text/javascript,${encodeURIComponent(fake[s])}`, shortCircuit: true } : next(s, c)),
});
const { goesOn, kept, useChats } = await import('./chats.ts');
const { useStore } = await import('./store.ts');
while (![useStore, useChats].every((x) => x.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const turn = (id: string, at = '2026-12-26T17:00:00.000Z', say = ''): Turn => ({ id, at, heard: id, lang: 'en-IN', say, cards: [], by: 'phone' });
const chat = (id: string, n: number, at?: string): Chat => ({ id, at: at ?? '2026-12-26T17:00:00.000Z', turns: Array.from({ length: n }, (_, i) => turn(`${id}${i}`, at)) });

test('a turn that grows keeps its place, and a new one goes last', () => {
  const { put } = useChats.getState();
  put('a', turn('1'));
  put('a', turn('2'));
  put('a', turn('1', undefined, 'whole'));
  const [a] = useChats.getState().chats;
  assert.deepEqual(a.turns.map((t) => [t.id, t.say]), [['1', 'whole'], ['2', '']]);
  put('b', turn('3'));
  put('a', turn('4'));
  assert.deepEqual(useChats.getState().chats.map((c) => c.id), ['b', 'a']);
  const back = useChats.getState().clear();
  assert.equal(useChats.getState().chats.length, 0);
  back();
  assert.equal(useChats.getState().chats.length, 2);
});

test('old conversations make room for new ones, from the oldest turn on', () => {
  assert.deepEqual(kept(Array.from({ length: 25 }, (_, i) => chat(`c${i}`, 1))).map((c) => c.id).slice(0, 2), ['c5', 'c6']);
  const full = kept([chat('old', 60), chat('mid', 30), chat('new', 50)]);
  assert.deepEqual(full.map((c) => c.turns.length), [20, 30, 50]);
  assert.equal(full[0].turns[0].id, 'old40');
});

test('coming back soon goes on with the same conversation, and later begins another', () => {
  const chats = [chat('a', 1, '2026-12-26T10:00:00.000Z'), chat('b', 2, '2026-12-26T17:00:00.000Z')];
  assert.equal(goesOn(chats, new Date('2026-12-26T17:20:00.000Z')), 'b');
  assert.equal(goesOn(chats, new Date('2026-12-26T18:20:00.000Z')), undefined);
  assert.equal(goesOn([], new Date()), undefined);
});

test('the sample month keeps nothing of theirs, and theirs keeps nothing of the sample', () => {
  useStore.setState({ demo: true });
  useChats.getState().put('sample', turn('1'));
  assert.ok(useChats.getState().chats.length);
  useStore.setState({ demo: false });
  assert.equal(useChats.getState().chats.length, 0);
});

test('what was taken back says so for good, and its picture goes', () => {
  const list = (ids: string[]) => ({ id: ids[0], is: 'look', look: {}, drawn: { as: 'list', ids } }) as unknown as Turn['cards'][number];
  const there = useStore.getState().spends[0].id;
  useChats.getState().put('u', { ...turn('added'), cards: [list(['gone']), list([there]), { id: 'c1', is: 'done', line: 'Added 2 payments', undo: 'u1' }] });
  useChats.getState().undone('u1');
  const cards = useChats.getState().chats.find((c) => c.id === 'u')!.turns[0].cards;
  assert.deepEqual(cards.map((c) => c.id), [there, 'c1']);
  assert.ok(cards[1].is === 'done' && cards[1].undone && !cards[1].undo);
});
