import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Message } from '../core/bankMessages.ts';
import { dayKey } from '../core/money.ts';
import type { GuardConfig } from './types.ts';

// The stores and both readers are the real ones. Only the phone, Google and the server are replaced.
const phone = {
  saved: new Map<string, string>(), texts: [] as Message[], allowed: true, key: 'key' as string | null, tokens: [] as boolean[],
  inbox: [] as string[], opened: [] as string[], lists: 0, wait: async () => {}, get: async (_opened: number) => {}, configs: [] as GuardConfig[], tasks: [] as string[],
};
Object.assign(globalThis, { phone });
const guard = `export const guard = {
  platform: 'android', onInboxChanged: () => () => {}, isRunning: async () => true,
  permissions: async () => ({ messages: globalThis.phone.allowed ? 'granted' : 'denied' }),
  messagesSince: async () => { globalThis.phone.tasks.push('texts'); return globalThis.phone.allowed ? globalThis.phone.texts : []; },
  configure: async (c) => void globalThis.phone.configs.push(c),
  mailToken: async (_, ask) => { globalThis.phone.tokens.push(ask); return globalThis.phone.key; }, clearMailToken: async () => {}, revokeMail: async () => {},
};`;
const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = globalThis.phone.saved; export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
  './index': guard,
  '../guard': guard,
  '../services/coach.ts': 'export const coach = { places: async () => [] };',
  '../services/gmail.ts': `const headers = [{ name: 'Authentication-Results', value: 'mx.google.com; dmarc=pass header.from=hdfcbank.bank.in' }, { name: 'From', value: 'HDFC <alerts@hdfcbank.bank.in>' }];
    export const gmail = () => ({
      address: async () => 'asha@example.com',
      list: async () => { globalThis.phone.tasks.push('emails'); globalThis.phone.lists++; await globalThis.phone.wait(); return { ids: [...globalThis.phone.inbox] }; },
      get: async (id) => { await globalThis.phone.get(globalThis.phone.opened.push(id)); return { id, internalDate: String(Date.now() - 3_600_000), payload: { mimeType: 'text/plain', headers, body: { data: Buffer.from('Rs.' + (100 + Number(id)) + '.00 is debited from your HDFC Bank Credit Card ending 1234 towards SHOP ' + id + '.').toString('base64url') } } }; },
    });`,
  'expo-task-manager': "export const defineTask = (name) => void globalThis.phone.tasks.push('defined ' + name);",
  'expo-background-task': "export const registerTaskAsync = async (_, o) => void globalThis.phone.tasks.push('every ' + o.minimumInterval); export const unregisterTaskAsync = async () => void globalThis.phone.tasks.push('stopped');",
};
registerHooks({ resolve: (name, context, next) => (STUB[name] ? { url: `data:text/javascript,${encodeURIComponent(STUB[name])}`, shortCircuit: true } : next(name, context)) });
const { useStore } = await import('../state/store.ts');
const { useMail } = await import('../state/mail.ts');
const { hasSource, readWhileClosed } = await import('./whileClosed.ts');
const { startHourly } = await import('./hourly.android.ts');

const run = () => readWhileClosed(2_000, 0);
const settled = () => new Promise((r) => setTimeout(r, 5));
const s = () => useStore.getState();

beforeEach(async () => {
  while (![useStore, useMail].every((x) => x.persist.hasHydrated())) await settled();
  s().leaveDemo();
  s().finishSetup(false);
  s().setReadMessages(true);
  useMail.setState({ account: 'asha@example.com', readAt: 0, by: undefined, seen: [], opened: {}, lapsed: false, busy: false, trouble: undefined });
  Object.assign(phone, { texts: [], allowed: true, key: 'key', tokens: [], inbox: ['1', '2'], opened: [], lists: 0, wait: async () => {}, get: async () => {}, configs: [], tasks: [] });
});

test('nothing is read in the sample month, before setup is done, or without a yes', async () => {
  s().finishSetup(true);
  await run();
  s().leaveDemo();
  await run();
  assert.deepEqual([useMail.getState().readAt, phone.configs.length], [0, 0]);
  s().finishSetup(false);
  s().setReadMessages(false);
  useMail.setState({ account: '' });
  await run();
  assert.deepEqual([phone.tasks, phone.tokens], [[], []]);
  // The phone took the permission away, though the switch is still on.
  s().setReadMessages(true);
  phone.allowed = false;
  await run();
  assert.deepEqual(phone.tasks, []);
});

test('texts are read before emails, and by the end the ledger is saved and the widget has it', async () => {
  const at = Date.now() - 60_000;
  phone.texts = [{ rowId: '9', from: 'VM-HDFCBK-S', at, text: `Spent Rs.450 On HDFC Bank Card 1234 At SWIGGY On ${dayKey(new Date(at))}:12:00:00` }];
  await run();
  assert.deepEqual(phone.tasks, ['texts', 'emails']);
  const saved = JSON.parse(phone.saved.get('spendiq')!).state;
  assert.equal(saved.spends.length, 3);
  assert.deepEqual(JSON.parse(phone.saved.get('spendiq-mail')!).state.seen.sort(), ['1', '2']);
  assert.ok(phone.configs.length > 0);
});

test('an email is never opened twice, hour after hour', async () => {
  await run();
  phone.inbox = ['3', '1', '2'];
  await run();
  assert.deepEqual(phone.opened.sort(), ['1', '2', '3']);
});

test('a read that is already on its way is waited for, not started again', async () => {
  let go = () => {};
  phone.wait = () => new Promise<void>((done) => { go = done; });
  const first = useMail.getState().read();
  let over = false;
  const hour = run().then(() => { over = true; });
  await settled();
  assert.equal(over, false);
  go();
  await Promise.all([first, hour]);
  assert.deepEqual([phone.lists, phone.opened.length], [1, 2]);
});

test('a run ends in time, and the next one opens only what was left', async () => {
  phone.inbox = Array.from({ length: 25 }, (_, i) => String(i));
  // The first ten come, and then Gmail is slow until the time is up and the phone stops the app.
  phone.get = (opened) => (opened <= 10 ? Promise.resolve() : new Promise(() => {}));
  await readWhileClosed(50, 0);
  const { seen, readAt } = JSON.parse(phone.saved.get('spendiq-mail')!).state;
  assert.deepEqual([seen.length, readAt], [10, 0]);
  Object.assign(phone, { opened: [], get: async () => {} });
  // The app starts afresh from what was saved.
  useMail.setState({ busy: false, seen, readAt });
  await run();
  assert.equal(phone.opened.length, 15);
  assert.ok(phone.opened.every((id) => !seen.includes(id)));
});

test('Google is never asked to open a screen, and when it wants the person it is only noted', async () => {
  phone.key = null;
  s().setReadMessages(false);
  // Stopping also lets go of the key in memory, as closing the app does.
  useMail.getState().stop();
  useMail.setState({ account: 'asha@example.com' });
  phone.tokens = [];
  await run();
  assert.deepEqual([phone.tokens, useMail.getState().lapsed, phone.lists], [[false], true, 0]);
  assert.equal(hasSource(), false);
});

test('the phone is asked for an hourly run only while there is something to read', async () => {
  startHourly();
  await settled();
  assert.deepEqual(phone.tasks, ['every 60']);
  s().setReadMessages(false);
  await settled();
  assert.deepEqual(phone.tasks, ['every 60'], 'emails are still read');
  useMail.getState().stop();
  await settled();
  assert.deepEqual(phone.tasks, ['every 60', 'stopped']);
  s().setReadMessages(true);
  s().leaveDemo();
  await settled();
  assert.deepEqual(phone.tasks, ['every 60', 'stopped', 'every 60', 'stopped']);
});
