/** The eleven languages on this server: what each check lets through, how hearing and speaking name them, and Sarvam's Language ID. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { voiceOut } from '../../app/src/ai/outbound.ts';
import { LANGS } from '../../app/src/core/langs.ts';
import { brief } from '../evals/brief.ts';
import { speechUrl } from '../src/listenRelay.ts';
import { readStory } from '../src/story.ts';
import { clip, liveApp, post, reply, speak, type Reply } from './helpers.ts';

const [CHAT, LID, HEAR, SPEAK] = ['/v2/chat/completions', '/text-lid', '/speech-to-text', '/text-to-speech/stream'];
const answer = reply({ choices: [{ message: { tool_calls: [{ function: { name: 'answer', arguments: JSON.stringify({ say: 'Seri.', show: [] }) } }] } }] });
const tamil = 'indha maasam saapaattuku evvalavu selavu aachu';
async function asked(heard: string, more: object = {}, lid: Reply = reply({ request_id: 'x', language_code: 'ta-IN', script_code: 'Latn' })) {
  const live = liveApp({ [CHAT]: answer, [LID]: lid });
  const response = await live.app.request('/v1/agent', { method: 'POST', body: JSON.stringify({ heard, lang: 'en-IN', brief, steps: [], ...more }), headers: { 'content-type': 'application/json' } });
  assert.equal(response.status, 200, heard);
  const [sent] = live.to(CHAT);
  return { live, told: ((await sent.json()).messages[1].content as string).split('\n').at(-1), typed: ((await response.json()) as { typed?: string }).typed };
}

test('a question typed in English letters that no list knows is asked about once, and answered in the same letters', async () => {
  const { live, told, typed } = await asked(tamil);
  assert.deepEqual(await live.to(LID)[0].json(), { input: tamil });
  assert.equal(told, 'Answer in Tamil typed in English letters, as they do.');
  assert.equal(typed, 'ta-IN');
  const again = await asked(tamil, { typed: 'ta-IN' });
  assert.deepEqual([again.live.to(LID).length, again.told, again.typed], [0, told, 'ta-IN']);
});

test('nothing is asked about plain English, Hindi our lists know, short words, or a question in its own letters', async () => {
  for (const heard of ['How much did I spend on Swiggy this month?', 'Can I order biryani for ₹500?', 'biryani 500', 'Show Netflix and Hotstar', 'is mahine kitna kharch hua', 'या महिन्यात किती खर्च झाला?', 'cheap flights to Goa tomorrow?']) {
    assert.equal((await asked(heard)).live.to(LID).length, 0, heard);
  }
  const own = await asked('இந்த மாதம் எவ்வளவு செலவு ஆச்சு?', { lang: 'ta-IN' });
  assert.deepEqual([own.live.to(LID).length, own.told, own.typed], [0, 'Answer in Tamil, in Tamil letters.', undefined]);
});

test('when it fails, says nothing, or takes over half a second, the question goes on in English', async () => {
  const slow = (request: Request) => new Promise<Response>((go, fail) => { request.signal.addEventListener('abort', () => fail(new Error('aborted'))); setTimeout(() => go(reply({ request_id: 'x', language_code: 'ta-IN', script_code: 'Latn' })), 900).unref(); });
  for (const lid of [reply({ error: { code: 'internal_server_error' } }, 500), reply({ request_id: 'x', language_code: null, script_code: null }), reply({ request_id: 'x', language_code: 'en-IN', script_code: 'Latn' }), slow]) {
    const began = Date.now();
    const { live, told, typed } = await asked(tamil, {}, lid);
    assert.deepEqual([live.to(LID).length, told, typed], [1, 'Answer in English, with no Hindi word in it.', 'en-IN']);
    assert.ok(Date.now() - began < 850);
  }
});

test('it counts against the day’s money, and the question goes on without it when that is refused', async () => {
  const costs: number[] = [];
  const live = liveApp({ [CHAT]: answer, [LID]: reply({ request_id: 'x', language_code: 'ta-IN', script_code: 'Latn' }) }, (paise) => { costs.push(paise); return costs.length > 1; });
  const response = await live.app.request('/v1/agent', { method: 'POST', body: JSON.stringify({ heard: tamil, lang: 'en-IN', brief, steps: [] }), headers: { 'content-type': 'application/json' } });
  assert.deepEqual([response.status, costs[0], live.to(LID).length], [200, Math.ceil(tamil.length * 0.035), 0]);
});

test('Odia is od-IN everywhere but in live hearing, which only knows or-IN', async () => {
  const live = liveApp({ [HEAR]: reply({ transcript: 'କେତେ' }), [SPEAK]: new Response('mp3', { headers: { 'content-type': 'audio/mpeg' } }) });
  await post(live.app, '/v1/hear', { audio: clip(), lang: 'od-IN' });
  await speak(live.app, { text: 'ଠିକ ଅଛି।', lang: 'od-IN' });
  assert.equal((await live.to(HEAR)[0].form()).get('language_code'), 'od-IN');
  assert.equal((await live.to(SPEAK)[0].json()).language_code, 'od-IN');
  const code = (l: Parameters<typeof speechUrl>[1]) => speechUrl('wss://x.example/ws', l).searchParams.get('language_code');
  assert.deepEqual([code('od-IN'), code('ta-IN'), code('auto')], ['or-IN', 'ta-IN', 'auto']);
});

test('every language is heard, spoken and told a story in, and any other is refused', async () => {
  const lines = ['Food took ₹18,400 this month.', 'Travel took ₹3,200 of it.', 'One thing for January.'];
  for (const lang of LANGS) {
    const live = liveApp({ [HEAR]: reply({ transcript: 'ok' }), [SPEAK]: new Response('mp3', { headers: { 'content-type': 'audio/mpeg' } }) });
    assert.equal((await post(live.app, '/v1/hear', { audio: clip(), lang })).status, 200, lang);
    assert.equal((await speak(live.app, { text: 'ok', lang })).status, 200, lang);
    assert.match((await live.to(SPEAK)[0].json()).speaker, /^[a-z]+_(?:en|hi|mr|bn|ta|te|kn|ml|gu|pa|or)_[a-z]+$/);
    assert.equal(readStory({ lang, lines }).lang, lang);
  }
  assert.equal((await post(liveApp({}).app, '/v1/hear', { audio: clip(), lang: 'ur-IN' })).status, 422);
});

test('digits are spoken only where Sarvam reads them, and never enough of them to be an account', async () => {
  const live = liveApp({ [SPEAK]: () => new Response('mp3', { headers: { 'content-type': 'audio/mpeg' } }) });
  const line = voiceOut('உணவுக்கு ₹8,791 செலவானது, 12% அதிகம்.', 'ta-IN', []);
  assert.match(line!.text, /9,?000|8,?800|8,791/);
  assert.doesNotMatch(line!.text, /[₹%]/);
  assert.equal((await speak(live.app, line)).status, 200);
  assert.equal((await live.to(SPEAK)[0].json()).enable_preprocessing, true);
  assert.equal((await speak(live.app, { text: '1234567 ரூபாய்', lang: 'ta-IN' })).status, 422);
  assert.equal((await speak(live.app, { text: '₹500', lang: 'ta-IN' })).status, 422);
  assert.equal((await speak(live.app, { text: 'About 500 left', lang: 'en-IN' })).status, 422);
  await speak(live.app, { text: 'About five hundred left', lang: 'en-IN' });
  assert.equal((await live.to(SPEAK)[1].json()).enable_preprocessing, false);
});
