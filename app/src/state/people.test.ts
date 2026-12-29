import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const saved = new Map<string, string>();
const calls: string[] = [];
const went: string[] = [];
const files: Record<string, Record<string, string>> = {};
// The web app, with a server.
process.env.EXPO_PUBLIC_COACH_URL = 'http://server.test';
Object.assign(globalThis, {
  saved, went, document: {},
  fetch: async (to: string) => {
    if (to.startsWith('/people/')) { const file = files[to.slice(8, -5)]; return new Response(JSON.stringify(file ?? {}), { status: file ? 200 : 404 }); }
    calls.push(new URL(to).pathname);
    return Response.json(to.endsWith('/health') ? { ok: true, mode: 'live' } : {});
  },
});
const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) }; export const Platform = { OS: "web" };',
  'expo-router': 'export const router = { canDismiss: () => false, dismissAll() {}, replace: (x) => globalThis.went.push(x), push() {} };',
  'expo-audio': 'export const createAudioPlayer = () => ({ play() {}, remove() {}, addListener: () => ({ remove() {} }) });',
  'expo-speech': 'export const speak = (_, o) => o?.onDone?.(); export const stop = () => {}; export const getAvailableVoicesAsync = async () => [];',
  'expo/fetch': 'export const fetch = (...all) => globalThis.fetch(...all);',
  'expo-file-system': 'export class File {}; export const Paths = {};',
  '../voice/audio': 'export const playMp3 = async () => ({ stop() {}, done: Promise.resolve() }); export const uploadPart = async () => new Blob(["x"]);',
  '@react-native-async-storage/async-storage': 'const m = globalThis.saved; export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { if (globalThis.full) throw Error("QuotaExceededError"); m.set(k, v); }, removeItem: async (k) => void m.delete(k), getAllKeys: async () => [...m.keys()] };',
};
registerHooks({ resolve: (name, context, next) => (STUB[name] ? { url: `data:text/javascript,${encodeURIComponent(STUB[name])}`, shortCircuit: true } : next(name, context)) });
await import('./room.ts');
const { foodLeft, openPerson, personNow, putAside, usePerson } = await import('./people.ts');
const { now, useStore } = await import('./store.ts');
const { useAI } = await import('./ai.ts');
const { useChats } = await import('./chats.ts');
const { useAbout } = await import('./about.ts');
const { usePlaces } = await import('./places.ts');
const { useVisits } = await import('./visits.ts');
const { useFound, prepareToday } = await import('./found.ts');
const { useDid, world } = await import('./did.ts');
const { owe, owing, settleOwed } = await import('./owed.ts');
const { orderPayment } = await import('../core/order.ts');
const { coach } = await import('../services/coach.ts');
while (![useStore, useAI, usePerson, useChats, useAbout, usePlaces, useFound].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));
const soon = () => new Promise((r) => setTimeout(r, 20));
const paid = () => calls.filter((x) => x.startsWith('/v1/'));

/** Somebody else's month, as `sim/browser.ts` saves it. */
const other = () => {
  const main = JSON.parse(saved.get('spendiq')!);
  Object.assign(main.state, { spends: main.state.spends.slice(-3), skips: [], goal: { ...main.state.goal, name: 'Headphones' } });
  main.state.profile.lang = 'en-IN';
  return { spendiq: JSON.stringify(main), 'spendiq-ai': '{"state":{"on":true,"asked":true},"version":0}' };
};

test('a link opens on the sample month at once, without the first run', () => {
  const { ready, demo } = useStore.getState();
  assert.deepEqual([ready, demo, personNow()], [true, true, 'sample']);
});

test('nothing that costs money is asked of our server before a yes, and it is after one', async () => {
  const off = new AbortController().signal;
  await soon();
  await prepareToday(world, coach.notice);
  await assert.rejects(coach.notice!({} as never, off));
  await assert.rejects(coach.story!({} as never, off));
  await assert.rejects(coach.agent({} as never, off));
  await assert.rejects(coach.search({} as never, off));
  await assert.rejects(coach.hear({ uri: 'x', name: 'x', mime: 'audio/webm' }, 'en-IN'));
  await assert.rejects(coach.answer('500 a month', 'en-IN', 'goal'));
  await coach.places(['Udupi Café'] as never);
  assert.equal((await coach.understand('biryani 500', 'en-IN', [{ id: 'food', name: 'Food' }])).amount, 500);
  assert.equal((await coach.shop({ kind: 'text', text: 'milk' }, 'en-IN', {} as never)).origin, 'sample');
  coach.prefetch?.('Hello', 'en-IN');
  await Promise.race([coach.speak('Hello', 'en-IN'), soon()]);
  coach.hush();
  assert.deepEqual(paid(), []);
  useAI.getState().turnOn();
  await coach.agent({} as never, off).catch(() => {});
  assert.ok(paid().includes('/v1/agent'));
});

test('another person keeps the language, the look and the answer about AI, and nothing else of the last one', async () => {
  files.student = other();
  useStore.getState().setProfile({ lang: 'hi-IN', look: 'dark' });
  useAI.getState().notNow();
  useChats.getState().put('mine', { id: 't', at: new Date().toISOString(), heard: 'Hello', say: 'Hi', cards: [], lang: 'en-IN', by: 'phone' } as never);
  useStore.getState().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy' });
  useVisits.setState({ pretend: [{ pkg: 'Swiggy', at: 1 }] });
  assert.equal(await openPerson('student'), true);
  await soon();
  const s = useStore.getState();
  assert.deepEqual([s.goal.name, s.spends.length, s.skips.length, s.profile.lang, s.profile.look], ['Headphones', 3, 0, 'hi-IN', 'dark']);
  assert.deepEqual([useAI.getState().on, useAI.getState().asked], [false, true]);
  assert.deepEqual([useChats.getState().chats, useVisits.getState().pretend], [[], []]);
  assert.deepEqual([personNow(), went.at(-1)], ['student', '/']);
  // It is what a refresh finds, too.
  assert.equal(JSON.parse(saved.get('spendiq')!).state.goal.name, 'Headphones');
  await openPerson('sample');
  assert.deepEqual([useStore.getState().goal.name === 'Headphones', useStore.getState().profile.lang, personNow()], [false, 'hi-IN', 'sample']);
});

test('a month that can’t be fetched changes nothing', async () => {
  const before = useStore.getState().spends;
  assert.equal(await openPerson('family'), false);
  assert.deepEqual([useStore.getState().spends === before, personNow()], [true, 'sample']);
});

const here = () => { const { spends, skips, goal, categories } = useStore.getState(); return JSON.stringify([spends, skips, goal, categories, useChats.getState().chats]); };
const first = () => usePerson.getState().first;

test('what they did in a month is there when they come back to it, and in no other', async () => {
  await openPerson('sample', true);
  const begun = here();
  useStore.getState().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy', amount: 300 });
  useStore.getState().resize('food', 500);
  useChats.getState().put('mine', { id: 't', at: new Date().toISOString(), heard: 'Hello', say: 'Hi', cards: [], lang: 'en-IN', by: 'phone' } as never);
  await soon();
  const left = here();
  assert.notEqual(left, begun);
  await openPerson('student');
  assert.equal(useStore.getState().goal.name, 'Headphones');
  assert.equal(useChats.getState().chats.length, 0);
  useStore.getState().setProfile({ look: 'light' });
  useStore.getState().addToWallet({ id: 'w', by: 'free', amount: 50 });
  const theirs = here();
  await openPerson('sample');
  assert.equal(here(), left);
  assert.equal(useStore.getState().profile.look, 'light');
  await openPerson('student');
  assert.equal(here(), theirs);
  // Two quick taps never leave one month under another's name.
  await Promise.all([openPerson('sample'), openPerson('student'), openPerson('sample')]);
  assert.deepEqual([personNow(), here()], ['sample', left]);
  await openPerson('sample');
  assert.equal(here(), left, 'choosing who is open already changes nothing');
  // Only this month begins again.
  await openPerson('sample', true);
  assert.equal(here(), begun);
  await openPerson('student');
  assert.equal(here(), theirs);
});

test('a month is still there after a look at the first questions for their own money', async () => {
  await openPerson('sample', true);
  useStore.getState().resize('food', 500);
  const left = here();
  await putAside();
  useStore.getState().leaveDemo();
  await openPerson('sample');
  assert.deepEqual([here(), useStore.getState().ready], [left, true]);
});

test('a month starts from its first day when its file has changed or its copy can’t be read', async () => {
  await openPerson('student', true);
  const begun = here();
  const spoil: [string, (kept: string) => string][] = [
    ['not a copy', () => '{'],
    ['half a copy', () => '{"of":"x"}'],
    ['broken payments', (kept) => { const k = JSON.parse(kept); k.stores.spendiq = '{"state":{"demo":true},"version":1}'; return JSON.stringify(k); }],
    ['broken chats', (kept) => { const k = JSON.parse(kept); k.stores['spendiq-chats'] = '{"state":'; return JSON.stringify(k); }],
  ];
  for (const [why, how] of spoil) {
    useStore.getState().resize('food', 500);
    await openPerson('sample');
    saved.set('spendiq-kept-student', how(saved.get('spendiq-kept-student')!));
    assert.equal(await openPerson('student'), true);
    assert.equal(here(), begun, why);
    // It still saves.
    useStore.getState().resize('food', 1);
    await soon();
    assert.equal(JSON.stringify(JSON.parse(saved.get('spendiq')!).state.categories), JSON.stringify(useStore.getState().categories), why);
    await openPerson('student', true);
  }
  useStore.getState().resize('food', 500);
  await openPerson('sample');
  const main = JSON.parse(files.student.spendiq);
  main.state.goal.name = 'Camera';
  files.student = { ...files.student, spendiq: JSON.stringify(main) };
  await openPerson('student');
  assert.equal(useStore.getState().goal.name, 'Camera');
});

test('the mark of the first day is the same after a refresh, and in another language', async () => {
  await openPerson('sample', true);
  const mark = first();
  await useStore.persist.rehydrate();
  await openPerson('student');
  useStore.getState().setProfile({ lang: 'mr-IN', look: 'dark' });
  await openPerson('sample');
  assert.equal(first(), mark);
  await openPerson('sample', true);
  assert.equal(first(), mark);
});

test('a browser that can’t save still opens every month and keeps it for this visit', async () => {
  await openPerson('sample', true);
  Object.assign(globalThis, { full: true });
  try {
    useStore.getState().resize('food', 500);
    const left = here();
    assert.equal(await openPerson('student'), true);
    assert.equal(useStore.getState().goal.name, 'Camera');
    assert.equal(await openPerson('sample'), true);
    assert.equal(here(), left);
  } finally { Object.assign(globalThis, { full: false }); }
});

const orders = () => useStore.getState().spends.filter((x) => x.id.startsWith('swiggy-')).length;
const pay = (amount = 500) => owe(orderPayment(amount, now(), 'SBI'));
/** The main store as a refresh would find it. */
const written = () => JSON.parse(saved.get('spendiq')!).state.spends.filter((x: { id: string }) => x.id.startsWith('swiggy-')).length;

test('an order paid just before another person is opened stays in the month it was paid in, once', async () => {
  await openPerson('student', true);
  await openPerson('sample', true);
  pay();
  await openPerson('student');
  assert.deepEqual([orders(), owing(), settleOwed()], [0, undefined, undefined], 'never in the next month');
  await openPerson('sample');
  assert.deepEqual([orders(), written()], [1, 1]);
  // Both ways, and with the message read while the next month is still being fetched.
  pay();
  const going = openPerson('student');
  settleOwed();
  await going;
  pay(300);
  await openPerson('sample');
  assert.equal(orders(), 2);
  await openPerson('student');
  assert.equal(orders(), 1);
  // Two quick taps, and a month that can't be fetched.
  await openPerson('sample');
  pay();
  await Promise.all([openPerson('student'), openPerson('sample')]);
  settleOwed();
  assert.deepEqual([personNow(), orders()], ['sample', 3]);
  pay();
  assert.equal(await openPerson('family'), false);
  assert.ok(owing(), 'still on its way, to the month that is still open');
  settleOwed();
  assert.equal(orders(), 4);
});

test('an order paid just before their own money is opened is in the month when they come back', async () => {
  await openPerson('sample', true);
  pay();
  await putAside();
  useStore.getState().leaveDemo();
  assert.equal(owing(), undefined);
  await openPerson('sample');
  assert.equal(orders(), 1);
});

test('a month that starts again starts without an order whose message is still on its way', async () => {
  for (const id of ['sample', 'student'] as const) {
    await openPerson(id, true);
    const begun = here();
    pay();
    await openPerson(id, true);
    settleOwed();
    assert.deepEqual([here(), orders(), written()], [begun, 0, 0], id);
  }
});

test('an order after a skip takes that skip and its wallet money back, also when another person is opened at once', async () => {
  await openPerson('sample', true);
  const wallet = () => useStore.getState().goal.wallet?.length ?? 0;
  const [skips, had] = [useStore.getState().skips.length, wallet()];
  const id = useStore.getState().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy', amount: 300 });
  useDid.getState().doIt('goal', [{ do: 'save', skipId: id, from: 'food', amount: 300, goal: useStore.getState().goal.name }]);
  assert.equal(wallet(), had + 1);
  pay();
  await openPerson('student');
  await openPerson('sample');
  assert.deepEqual([orders(), useStore.getState().skips.length, wallet()], [1, skips, had]);
});

test('what is said of a person is about their month as it was left', async () => {
  const left = () => usePerson.getState().left;
  await openPerson('student', true);
  await openPerson('sample', true);
  await openPerson('student');
  assert.deepEqual(left(), {}, 'nothing was changed');
  await openPerson('sample');
  const before = foodLeft()!.amount;
  pay();
  await openPerson('student');
  assert.deepEqual(left().sample, { amount: before - 500, name: 'Food' });
  assert.equal(JSON.parse(saved.get('spendiq-person')!).state.left.sample.amount, before - 500, 'also after a refresh');
  await openPerson('sample');
  assert.deepEqual([left().sample, foodLeft()!.amount], [undefined, before - 500]);
  await openPerson('sample', true);
  await openPerson('student');
  assert.equal(left().sample, undefined);
});
