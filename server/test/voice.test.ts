/** How the app plays a line. It lives here because only this package runs the app's live client without a phone. */
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { afterEach, beforeEach, test } from 'node:test';

type Playing = { text: string; end: () => void };
const phone = { said: [] as string[], playing: undefined as Playing | undefined, asked: new Map<string, { give: (r: Response) => void; signal: AbortSignal }>() };
(globalThis as Record<string, unknown>).phone = phone;

const PHONE: Record<string, string> = {
  'expo/fetch': 'export const fetch = () => {};',
  '../voice/audio': `export const uploadPart = () => {};
    export const playMp3 = async (bytes) => { const text = new TextDecoder().decode(bytes); phone.said.push(text); let end; const done = new Promise((r) => { end = r; }); phone.playing = { text, end }; return { done, stop: () => { phone.said.push('stopped'); end(); } }; };`,
  './phoneVoice.ts': `export const phoneVoice = { speak: async (text) => { phone.said.push('phone: ' + text); }, hush: () => {} };`,
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
// Not a literal, so that this package isn't type-checked against Expo.
const { liveCoach } = await import(new URL('../../app/src/services/live.ts', import.meta.url).href);

const realFetch = globalThis.fetch;
beforeEach(() => {
  phone.said = [];
  phone.asked.clear();
  globalThis.fetch = ((_url: string, init: RequestInit) => new Promise((give, fail) => {
    const { text } = JSON.parse(init.body as string) as { text: string };
    phone.asked.set(text, { give, signal: init.signal! });
    init.signal!.addEventListener('abort', () => fail(new Error('aborted')));
  })) as typeof fetch;
});
afterEach(() => { globalThis.fetch = realFetch; });
const settle = () => new Promise((r) => setTimeout(r, 5));
const [first, rest] = ['Yes, with two changes.', 'About a thousand rupees move from Shopping. Goa stays.'];
const give = (text: string, r = new Response(text, { headers: { 'content-type': 'audio/mpeg' } })) => phone.asked.get(text)!.give(r);

test('both parts are asked for at once, and the first is heard before the rest has come', async () => {
  const spoken = liveCoach('http://x').speak(`${first} ${rest}`, 'en-IN');
  assert.deepEqual([...phone.asked.keys()], [first, rest]);
  give(first);
  await settle();
  assert.deepEqual(phone.said, [first]);
  give(rest);
  await settle();
  assert.deepEqual(phone.said, [first]);
  phone.playing!.end();
  await settle();
  assert.deepEqual(phone.said, [first, rest]);
  phone.playing!.end();
  await spoken;
});

test('the phone says only the part that has no voice', async () => {
  const spoken = liveCoach('http://x').speak(`${first} ${rest}`, 'en-IN');
  give(first, new Response(null, { status: 204 }));
  give(rest);
  await settle();
  assert.deepEqual(phone.said, [`phone: ${first}`, rest]);
  phone.playing!.end();
  await spoken;
});

test('hush stops what is playing and what is still being fetched', async () => {
  const coach = liveCoach('http://x');
  const spoken = coach.speak(`${first} ${rest}`, 'en-IN');
  give(first);
  await settle();
  coach.hush();
  await spoken;
  assert.deepEqual(phone.said, [first, 'stopped']);
  assert.ok(phone.asked.get(rest)!.signal.aborted);
});

test('Hindi is split too, and one sentence is one request', async () => {
  const coach = liveCoach('http://x');
  void coach.speak('हाँ, हो जाएगा। ₹4,800 बचेंगे।', 'hi-IN');
  const [yes, rounded] = [...phone.asked.keys()];
  assert.equal(yes, 'हाँ, हो जाएगा।');
  assert.match(rounded, /पाँच हज़ार रुपये बचेंगे।/);
  assert.doesNotMatch(rounded, /[₹\p{N}]/u);
  phone.asked.clear();
  void coach.speak('Yes, it fits.', 'en-IN');
  assert.deepEqual([...phone.asked.keys()], ['Yes, it fits.']);
  coach.hush();
});
