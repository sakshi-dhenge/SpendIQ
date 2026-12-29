import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { recapOf } from '../../brain/recap/index.ts';
import type { RecapAsk } from '../../brain/recap/wire.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';

const phone = {
  on: false, owner: 'sample', now: new Date(DEMO_NOW), calls: 0, fails: false,
  async recap(ask: RecapAsk) {
    phone.calls++;
    if (phone.fails) throw new Error('offline');
    return { pages: ask.facts.slice(0, 5) };
  },
};
Object.assign(globalThis, { recapPhone: phone });
const stubs: Record<string, string> = {
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async k => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v) };',
  './person': 'export const owner = () => globalThis.recapPhone.owner',
  '../../state/ai.ts': 'export const useAI = {getState: () => globalThis.recapPhone}',
  '../../state/store.ts': 'export const now = () => globalThis.recapPhone.now',
  '../../services/coach.ts': 'export const coach = globalThis.recapPhone',
};
registerHooks({ resolve: (name, context, next) => stubs[name] ? { url: 'data:text/javascript,' + encodeURIComponent(stubs[name]), shortCircuit: true } : next(name, context) });
const { askEditor, picksFor } = await import('./words.ts');
const ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold };
const r = recapOf(ledger, phone.now, 0)!;
const open = () => askEditor(r, 'en-IN', 'paper');
const picks = () => picksFor(r, 'en-IN', 'paper');

test('one attempt per person, day and month, including races, offline and language changes', async () => {
  await open();
  assert.equal(phone.calls, 0);
  phone.on = true;
  await Promise.all([open(), open(), open()]);
  assert.equal(phone.calls, 1);
  assert.equal(picks()?.length, 5);
  const reload = './words.ts?restart';
  const again = await import(reload);
  await again.askEditor(r, 'en-IN', 'paper');
  assert.equal(again.picksFor(r, 'en-IN', 'paper')?.length, 5);
  await askEditor(r, 'mr-IN', 'story');
  assert.equal(phone.calls, 1);
  assert.equal(picksFor(r, 'mr-IN', 'story'), undefined);
  assert.equal(picksFor({ ...r, extras: [] }, 'en-IN', 'paper'), undefined);
  phone.on = false;
  assert.equal(picks(), undefined);
  phone.on = true;
  phone.owner = 'family';
  phone.fails = true;
  await open();
  await open();
  assert.equal(picks(), undefined);
  assert.equal(phone.calls, 2);
  phone.owner = 'sample';
  assert.equal(picks()?.length, 5);
  phone.fails = false;
  await askEditor(recapOf(ledger, phone.now, 1)!, 'en-IN', 'story');
  assert.equal(phone.calls, 3);
  phone.now.setDate(phone.now.getDate() + 1);
  assert.equal(picks(), undefined);
  await open();
  assert.equal(phone.calls, 4);
});
