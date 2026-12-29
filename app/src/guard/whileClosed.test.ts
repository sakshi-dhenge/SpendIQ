import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Message } from '../core/bankMessages.ts';
import { accountsNow } from '../core/accounts.ts';
import { dayKey } from '../core/money.ts';
import type { GuardConfig } from './types.ts';

// The stores and both readers are the real ones. Only the phone, Google and the server are replaced.
const phone = {
  saved: new Map<string, string>(), texts: [] as Message[], allowed: true, key: 'key' as string | null, tokens: [] as boolean[],
  chosen: 'asha@example.com', others: {} as Record<string, string[]>, copies: {} as Record<string, string>, letters: {} as Record<string, { text: string; at: number }>, inbox: [] as string[], opened: [] as string[], lists: 0, wait: async () => {}, get: async (_opened: number) => {}, configs: [] as GuardConfig[], tasks: [] as string[],
};
Object.assign(globalThis, { phone });
const guard = `export const guard = {
  platform: 'android', onInboxChanged: () => () => {}, isRunning: async () => true,
  permissions: async () => ({ messages: globalThis.phone.allowed ? 'granted' : 'denied' }),
  messagesSince: async () => { globalThis.phone.tasks.push('texts'); return globalThis.phone.allowed ? globalThis.phone.texts : []; },
  configure: async (c) => void globalThis.phone.configs.push(c),
  mailToken: async (account, ask) => { globalThis.phone.tokens.push(ask); return globalThis.phone.key && (account ?? globalThis.phone.chosen); }, clearMailToken: async () => {}, revokeMail: async () => {},
};`;
const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = globalThis.phone.saved; export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
  './index': guard,
  '../guard': guard,
  '../services/coach.ts': 'export const coach = { places: async () => [] };',
  '../services/gmail.ts': `const headers = [{ name: 'Authentication-Results', value: 'mx.google.com; dmarc=pass header.from=hdfcbank.bank.in' }, { name: 'From', value: 'HDFC <alerts@hdfcbank.bank.in>' }];
    export const gmail = (account) => ({
      address: async () => account,
      list: async () => { globalThis.phone.tasks.push('emails'); globalThis.phone.lists++; await globalThis.phone.wait(); return { ids: [...(globalThis.phone.others[account] ?? globalThis.phone.inbox)] }; },
      get: async (id) => { await globalThis.phone.get(globalThis.phone.opened.push(id)); return { id, internalDate: String(globalThis.phone.letters[id]?.at ?? Date.now() - 3_600_000), payload: { mimeType: 'text/plain', headers: [...headers, { name: 'Message-ID', value: globalThis.phone.copies[id] ?? id }], body: { data: Buffer.from(globalThis.phone.letters[id]?.text ?? 'Rs.' + (100 + Number(id)) + '.00 is debited from your HDFC Bank Credit Card ending 1234 towards SHOP ' + id + '.').toString('base64url') } } }; },
    });`,
  'expo-task-manager': "export const defineTask = (name) => void globalThis.phone.tasks.push('defined ' + name);",
  'expo-background-task': "export const registerTaskAsync = async (_, o) => void globalThis.phone.tasks.push('every ' + o.minimumInterval); export const unregisterTaskAsync = async () => void globalThis.phone.tasks.push('stopped');",
};
registerHooks({ resolve: (name, context, next) => (STUB[name] ? { url: `data:text/javascript,${encodeURIComponent(STUB[name])}`, shortCircuit: true } : next(name, context)) });
const { useStore } = await import('../state/store.ts');
const { newInbox, useMail } = await import('../state/mail.ts');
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
  useMail.setState({ inboxes: [newInbox('asha@example.com')], busy: false, trouble: undefined });
  Object.assign(phone, { texts: [], allowed: true, key: 'key', tokens: [], chosen: 'asha@example.com', others: {}, copies: {}, letters: {}, inbox: ['1', '2'], opened: [], lists: 0, wait: async () => {}, get: async () => {}, configs: [], tasks: [] });
});

test('nothing is read in the sample month, before setup is done, or without a yes', async () => {
  s().finishSetup(true);
  await run();
  s().leaveDemo();
  await run();
  assert.deepEqual([useMail.getState().inboxes[0].readAt, phone.configs.length], [0, 0]);
  s().finishSetup(false);
  s().setReadMessages(false);
  useMail.setState({ inboxes: [] });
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
  assert.deepEqual(JSON.parse(phone.saved.get('spendiq-mail')!).state.inboxes[0].seen.sort(), ['1', '2']);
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
  const { inboxes } = JSON.parse(phone.saved.get('spendiq-mail')!).state;
  const { seen, readAt } = inboxes[0];
  assert.deepEqual([seen.length, readAt], [10, 0]);
  Object.assign(phone, { opened: [], get: async () => {} });
  // The app starts afresh from what was saved.
  useMail.setState({ busy: false, inboxes });
  await run();
  assert.equal(phone.opened.length, 15);
  assert.ok(phone.opened.every((id) => !seen.includes(id)));
});

test('a second Gmail account is read with the first, and removing it leaves what the first one told', async () => {
  await run();
  Object.assign(phone, { chosen: 'work@example.com', others: { 'work@example.com': ['7', '8'] } });
  assert.equal(await useMail.getState().connect(), true);
  assert.deepEqual(useMail.getState().inboxes.map((x) => [x.account, x.seen.length]), [['asha@example.com', 2], ['work@example.com', 2]]);
  assert.equal(s().spends.length, 4);
  phone.inbox = ['1', '2', '3'];
  phone.others = { 'work@example.com': ['7', '8', '9'] };
  phone.opened = [];
  await run();
  assert.deepEqual(phone.opened, ['3', '9'], 'each account opens only its own new ones');
  assert.equal(useMail.getState().stop('work@example.com', true), 3);
  await useMail.getState().read();
  assert.deepEqual(s().spends.map((x) => x.id).sort(), ['mail-1', 'mail-2', 'mail-3']);
  assert.deepEqual(useMail.getState().inboxes.map((x) => x.account), ['asha@example.com']);
});

test('an email forwarded to the second account is one payment, and stays when the first is removed', async () => {
  Object.assign(phone, { others: { 'work@example.com': ['7', '8'] }, copies: { 7: '1' } });
  useMail.setState({ inboxes: [newInbox('asha@example.com'), newInbox('work@example.com')] });
  await run();
  assert.deepEqual(s().spends.map((x) => x.id).sort(), ['mail-1', 'mail-2', 'mail-8']);
  useMail.getState().stop('asha@example.com', true);
  await useMail.getState().read();
  assert.deepEqual(s().spends.map((x) => x.id).sort(), ['mail-7', 'mail-8']);
});

test('choosing an account that is already read does not add it twice', async () => {
  await run();
  await useMail.getState().connect();
  assert.equal(useMail.getState().inboxes.length, 1);
  assert.equal(phone.opened.length, 2);
});

test('better rules read every account again, and lose nothing', async () => {
  phone.others = { 'work@example.com': ['7', '8'] };
  useMail.setState({ inboxes: [newInbox('asha@example.com'), newInbox('work@example.com')] });
  await run();
  useMail.setState((m) => ({ inboxes: m.inboxes.map((x) => ({ ...x, by: 1 })) }));
  phone.opened = [];
  await run();
  assert.deepEqual([phone.opened.length, s().spends.length], [4, 4]);
});

test('the one account from before is carried over', async () => {
  phone.saved.set('spendiq-mail', JSON.stringify({ version: 1, state: { account: 'asha@example.com', readAt: 5, by: 4, seen: ['1'], opened: { HDFC: 1 }, forged: 0, declined: true, lapsed: false } }));
  await useMail.persist.rehydrate();
  const { inboxes, declined } = useMail.getState();
  assert.deepEqual([inboxes, declined], [[{ account: 'asha@example.com', readAt: 5, by: 4, seen: ['1'], letters: [], opened: { HDFC: 1 }, forged: 0, lapsed: false }], true]);
});

test('Google is never asked to open a screen, and when it wants the person it is only noted', async () => {
  phone.key = null;
  s().setReadMessages(false);
  // Stopping also lets go of the key in memory, as closing the app does.
  useMail.getState().stop('asha@example.com');
  useMail.setState({ inboxes: [newInbox('asha@example.com')] });
  phone.tokens = [];
  await run();
  assert.deepEqual([phone.tokens, useMail.getState().inboxes[0].lapsed, phone.lists], [[false], true, 0]);
  assert.equal(hasSource(), false);
});

test('the phone is asked for an hourly run only while there is something to read', async () => {
  startHourly();
  await settled();
  assert.deepEqual(phone.tasks, ['every 60']);
  s().setReadMessages(false);
  await settled();
  assert.deepEqual(phone.tasks, ['every 60'], 'emails are still read');
  useMail.getState().stop('asha@example.com');
  await settled();
  assert.deepEqual(phone.tasks, ['every 60', 'stopped']);
  s().setReadMessages(true);
  s().leaveDemo();
  await settled();
  assert.deepEqual(phone.tasks, ['every 60', 'stopped', 'every 60', 'stopped']);
});

test('while an inbox is read from its beginning no balance is told, and at its end the newest one is', async () => {
  const day = 86_400_000;
  const letter = (text: string, ago: number) => ({ text, at: Date.now() - ago * day });
  // An old balance, then a month of payments, then the pay and the balance of today. Gmail lists the newest first.
  const all = [
    letter('Rs.500.00 is debited from account 1234 to SHOP A on 01-01-25. Available balance is Rs.4000.00.', 60),
    ...Array.from({ length: 12 }, (_, i) => letter(`Rs.${3000 + i}.00 has been debited from account 1234 to VPA shop${i}@okaxis SHOP ${i}.`, 50 - i)),
    letter('The available balance in your account ending 1234 is Rs. INR 42,000.00 as of today.', 0.1),
  ];
  const now = () => accountsNow(s().told, s().spends, new Date());
  const read = async () => {
    phone.letters = Object.fromEntries(all.map((x, i) => [String(i), x]));
    phone.inbox = all.map((_, i) => String(i)).reverse();
    phone.opened = [];
    const seen: unknown[] = [];
    phone.get = async (opened) => { if (opened > 10) seen.push([now().inBank, now().reading]); };
    await run();
    return seen;
  };
  const halfway = await read();
  assert.ok(halfway.length > 0);
  assert.ok(halfway.every((x) => JSON.stringify(x) === '[null,true]'), JSON.stringify(halfway));
  assert.deepEqual([now().inBank, now().reading], [42_000, undefined]);
  // The same when a better reader starts again.
  useMail.setState((m) => ({ inboxes: m.inboxes.map((x) => ({ ...x, by: 0 })) }));
  assert.ok((await read()).every((x) => JSON.stringify(x) === '[null,true]'));
  assert.deepEqual([now().inBank, now().reading], [42_000, undefined]);
});
