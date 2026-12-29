import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Kind } from '../core/merchants.ts';
import type { Spend } from '../core/types.ts';

// The stores are the real ones. Only the phone under them and the server are replaced.
type Answer = { said: string; name: string; kind: Kind }[];
const server = { sent: [] as string[][], answer: async (_: string[]): Promise<Answer> => [], wake: [] as ((state: string) => void)[] };
Object.assign(globalThis, { server });
const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: (_, f) => { globalThis.server.wake.push(f); return { remove() {} }; } };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
  '../services/coach.ts': 'export const coach = { places: (names) => { globalThis.server.sent.push(names); return globalThis.server.answer(names); } };',
};
registerHooks({ resolve: (name, context, next) => (STUB[name] ? { url: `data:text/javascript,${encodeURIComponent(STUB[name])}`, shortCircuit: true } : next(name, context)) });
const { useStore } = await import('./store.ts');
const { usePlaces } = await import('./places.ts');
const { useAI } = await import('./ai.ts');
const { importMessages, READER } = await import('../core/messageImport.ts');
while (![useStore, usePlaces, useAI].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const s = () => useStore.getState();
const p = () => usePlaces.getState();
const open = () => server.wake.forEach((f) => f('active'));
const settled = () => new Promise((r) => setTimeout(r, 5));
let n = 0;
const pay = (merchant: string, extra: Partial<Spend> = {}): Spend => ({ id: `p${++n}`, at: new Date().toISOString(), merchant, amount: 100 + n, categoryId: 'other', source: 'sms', card: true, needsReview: true, ...extra });
const row = (id: string) => s().spends.find((x) => x.id === id)!;

beforeEach(() => {
  s().leaveDemo();
  s().finishSetup(true);
  s().leaveDemo();
  s().finishSetup(false);
  s().setReadMessages(true);
  useAI.getState().turnOn();
  server.sent = [];
  server.answer = async (names) => names.includes('Zoravia') ? [{ said: 'Zoravia', name: 'Zoravia Kitchen', kind: 'eating_out' }, { said: 'Never sent', name: 'X', kind: 'store' }] : [];
});

test('names left over are sorted by themselves as they arrive, and each is sent once', async () => {
  const [a, b] = [pay('Zoravia'), pay('Quillonix')];
  s().importSpends([a, b, pay('Rakesh Gupta'), pay('Swiggy')]);
  await settled();
  assert.deepEqual(server.sent.map((x) => [...x].sort()), [['Quillonix', 'Zoravia']]);
  assert.deepEqual([row(a.id).categoryId, row(a.id).place], ['food', { name: 'Zoravia Kitchen', kind: 'eating_out', by: 'ai' }]);
  assert.deepEqual(Object.keys(p().learned), ['zoravia']);
  const later = pay('ZORAVIA');
  s().importSpends([later, pay('Quillonix'), pay('Brevantia')]);
  await settled();
  open();
  await settled();
  assert.equal(row(later.id).categoryId, 'food');
  assert.deepEqual(server.sent.slice(1), [['Brevantia']]);
});

test('nothing is sorted before they agree, and what was left over goes the moment they do', async () => {
  useAI.getState().notNow();
  s().importSpends([pay('Zoravia')]);
  open();
  await settled();
  assert.deepEqual(server.sent, []);
  useAI.getState().turnOn();
  await settled();
  assert.deepEqual(server.sent, [['Zoravia']]);
});

test('at most 40 names go at once, one call at a time', async () => {
  let running = 0;
  server.answer = async () => { assert.equal(++running, 1); await settled(); running--; return []; };
  const name = (i: number) => `Qv${String.fromCharCode(97 + (i % 26), 97 + Math.floor(i / 26))}onix`;
  s().importSpends(Array.from({ length: 45 }, (_, i) => pay(name(i))));
  s().importSpends([pay('Brevantia')]);
  for (let i = 0; i < 100 && (server.sent.length < 2 || p().busy); i++) await settled();
  assert.deepEqual(server.sent.map((x) => x.length), [40, 6]);
  assert.equal(p().busy, false);
});

test('a failure is silent, and it tries again when the app is next opened', async () => {
  const a = pay('Zoravia');
  const answer = server.answer;
  server.answer = async () => { throw new Error('offline'); };
  s().importSpends([a]);
  await settled();
  s().importSpends([pay('Quillonix')]);
  await settled();
  assert.deepEqual([server.sent.length, p().busy, p().learned], [1, false, {}]);
  server.answer = answer;
  open();
  await settled();
  assert.equal(row(a.id).categoryId, 'food');
});

test('one correction covers the payee’s other payments, but a person’s only that one, and can be taken back', () => {
  const [a, b, x, y] = [pay('Zoravia'), pay('Zoravia'), pay('Rakesh Gupta'), pay('Rakesh Gupta')];
  s().importSpends([a, b, x, y]);
  const undo = s().recategorise(a.id, 'shopping');
  s().recategorise(x.id, 'food');
  assert.deepEqual([a, b, x, y].map((r) => row(r.id).categoryId), ['shopping', 'shopping', 'food', 'other']);
  const later = pay('Zoravia');
  s().importSpends([later]);
  assert.equal(row(later.id).categoryId, 'shopping');
  undo();
  assert.deepEqual([a, b].map((r) => [row(r.id).categoryId, row(r.id).needsReview]), [['other', true], ['other', true]]);
  assert.deepEqual(p().learned, {});
});

test('an answer about one payment leaves others they had sorted alone, and no name is sent once reading is off', async () => {
  const [mine, open, moved] = [pay('Zoravia', { categoryId: 'groceries', needsReview: false }), pay('Zoravia'), pay('Zoravia')];
  s().importSpends([mine, open, moved]);
  const undo = s().recategorise(moved.id, 'shopping');
  assert.deepEqual([mine, open, moved].map((r) => row(r.id).categoryId), ['groceries', 'shopping', 'shopping']);
  undo();
  // Moving the shop itself moves all of it.
  p().teach('Zoravia', { categoryId: 'food' });
  assert.deepEqual([mine, open, moved].map((r) => row(r.id).categoryId), ['food', 'food', 'food']);
  await settled();
  server.sent = [];
  s().setReadMessages(false);
  s().importSpends([pay('Brevantia')]);
  await settled();
  assert.deepEqual(server.sent, []);
});

test('a place can be moved to any budget or to none, and it sticks', () => {
  const [a, b, x, old] = [pay('Swiggy', { categoryId: 'food', needsReview: undefined }), pay('Marutitextilesdev', { categoryId: 'shopping' }), pay('Rakesh Gupta'), pay('Rakesh Gupta', { at: '2026-01-05T12:00:00' })];
  s().importSpends([a, b, x, old]);
  p().teach('Swiggy', { categoryId: 'other' });
  p().teach('Marutitextilesdev', { categoryId: 'other' });
  const undo = p().teach('Rakesh Gupta', { categoryId: 'food' });
  const again = [pay('Swiggy', { categoryId: 'food', needsReview: undefined }), pay('Marutitextilesdev', { categoryId: 'shopping' }), pay('Rakesh Gupta')];
  s().importSpends(again);
  assert.deepEqual([a, b, x, old, ...again].map((r) => row(r.id).categoryId), ['other', 'other', 'food', 'other', 'other', 'other', 'other']);
  // Neither is shown under the budget it was taken out of.
  assert.deepEqual([a, b].map((r) => [row(r.id).place?.name, row(r.id).place?.kind]), [['Swiggy', 'local'], ['Maruti Textiles', 'local']]);
  undo();
  assert.equal(row(x.id).categoryId, 'other');
  assert.equal(p().learned.rakeshgupta, undefined);
});

test('starting the sample again forgets what was learned, even an answer on its way', async () => {
  let reply = (_: Answer) => {};
  server.answer = () => new Promise((r) => { reply = r; });
  s().importSpends([pay('Zoravia')]);
  assert.equal(p().busy, true);
  s().leaveDemo();
  reply([{ said: 'Zoravia', name: 'Zoravia Kitchen', kind: 'eating_out' }]);
  await settled();
  assert.deepEqual([p().learned, p().asked, p().busy], [{}, [], false]);
});

test('a better reader reads the last weeks again: card bills go, names are put right, and choices stay', async () => {
  const at = Date.now() - 5 * 86_400_000;
  const from = 'VM-HDFCBK-S';
  const bill = { from, at, text: 'Rs.18400.00 debited from HDFC Bank A/c XX1234 towards Credit Card bill payment.' };
  const kept = { from, at: at + 1000, text: 'Rs.900.00 debited from HDFC Bank A/c XX1234 towards Credit Card bill payment.' };
  const shop = { from, at: at + 2000, text: 'Spent Rs.500 On HDFC Bank Card 1234 At Zomatocybs' };
  const mine = { from, at: at + 3000, text: 'Spent Rs.700 On HDFC Bank Card 1234 At Marutitextilesdev' };
  const back = { from, at: at + 4000, text: 'Zomato refund of Rs 100.00 credited to your ICICI Bank Credit Card XX1234.' };
  const old = (m: typeof bill, amount: number, extra: Partial<Spend>): Spend => ({ id: `sms-${m.at}-${amount}`, at: new Date(m.at).toISOString(), merchant: 'Unknown payee', amount, categoryId: 'other', source: 'sms', needsReview: true, ...extra });
  useStore.setState({ readMessages: true, messagesReadAt: Date.now() - 60_000, readBy: undefined, spends: [
    old(bill, 18400, {}), old(kept, 900, { categoryId: 'shopping', needsReview: false }), old(shop, 500, {}), old(mine, 350, { id: `sms-${mine.at}-700`, categoryId: 'groceries', needsReview: false, shared: { paid: 700, people: 2 } }),
  ] });
  const asked: number[] = [];
  const read = async (since: number) => { asked.push(since); return [bill, kept, shop, mine, back].filter((m) => m.at > since); };
  assert.equal(await importMessages(useStore.getState, read), 0);
  assert.deepEqual(s().spends.map((x) => [x.merchant, x.amount, x.categoryId]), [['Unknown payee', 900, 'shopping'], ['Zomato', 400, 'food'], ['Marutitextilesdev', 350, 'groceries']]);
  assert.deepEqual([s().spends[2].shared, s().readBy], [{ paid: 700, people: 2 }, READER]);
  const after = s().spends;
  await importMessages(useStore.getState, read);
  assert.equal(s().spends, after);
  assert.ok(asked[0] < at && asked[1] > at);
});

test('an update puts all 90 days right and never drops a real payment: an insurance broker, a receipt, a refund under a joined name', async () => {
  const from = 'VM-HDFCBK-S';
  const days = (n: number) => Date.now() - n * 86_400_000;
  const card = (name: string, amount: number, at: number) => ({ from, at, text: `Spent Rs.${amount} On HDFC Bank Card 1234 At ${name}` });
  const bill = { from, at: days(70), text: 'Sent Rs.18400.00 from HDFC Bank A/C *1234 to CREDCLUB.' };
  const insured = card('ABC INSURANCE BROKING', 2400, days(3));
  const invested = card('KOTAK SECURITIES LIM', 5000, days(4));
  const trip = card('RAJTRAVELS', 420, days(2));
  const back = { from, at: days(1), text: 'Alert! Rs. 420.00 refunded by RAJTRAVELS on 26/DEC/2026 & adjusted against HDFC Bank Credit Card 1234' };
  const old = (m: typeof bill, merchant: string, amount: number, extra = {}) => ({ id: `sms-${m.at}-${amount}`, at: new Date(m.at).toISOString(), merchant, amount, categoryId: 'other', source: 'sms' as const, needsReview: true, ...extra });
  useStore.setState({ readMessages: true, messagesReadAt: Date.now() - 60_000, readBy: undefined, spends: [
    old(bill, 'Credclub', 18400), old(insured, 'Abc Insurance Broking', 2400), old(invested, 'Kotak Securities Lim', 5000, { matchedIds: ['receipt:r1'] }), old(trip, 'Rajtravels', 420),
  ] });
  await importMessages(useStore.getState, async (since) => [bill, insured, invested, trip, back].filter((m) => m.at > since));
  assert.deepEqual(s().spends.map((x) => [x.merchant, x.amount]), [['Abc Insurance Broking', 2400], ['Kotak Securities Lim', 5000], ['Rajtravels', 0]]);
});
