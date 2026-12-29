import assert from 'node:assert/strict';
import test from 'node:test';
import { seenOut } from '../../app/src/ai/outbound.ts';
import { readSettings } from '../src/settings.ts';
import { seenCounter, seenRow } from '../src/seen.ts';
import { makeApp } from './helpers.ts';

const row = (kind: Parameters<typeof seenOut>[0], app: 'web' | 'android', referrer?: string) => seenRow(JSON.parse(seenOut(kind, app, referrer)), 'IN');

test('an opening is counted as a few fixed words, whatever address it came from', () => {
  assert.equal(row('first', 'android'), 'android first IN');
  assert.equal(row('first', 'web', ''), 'web first IN direct');
  assert.equal(row('day', 'web', 'https://www.sarvam.ai/year-end-hackathon?team=secret'), 'web day IN sarvam');
  assert.equal(row('first', 'web', 'https://github.com/someone/SpendIQ'), 'web first IN github');
  assert.equal(row('first', 'web', 'https://notsarvam.ai.example.com/anything'), 'web first IN other');
  for (const bad of [undefined, {}, { kind: 'first' }, { kind: 'someone@example.com', app: 'web' }, { kind: 'first', app: 'web', from: 'https://x.com/me' }]) assert.equal(seenRow(bad, 'IN'), undefined);
});

test('the counts add up by day in India', () => {
  const kept = new Map<string, Record<string, number>>();
  let now = Date.parse('2026-12-30T18:00:00Z');
  const c = seenCounter({ get: (k) => kept.get(k), put: (k, v) => void kept.set(k, v), list: ({ prefix }) => [...kept].filter(([k]) => k.startsWith(prefix)) }, () => now);
  c.add('web first IN direct'); c.add('web first IN direct');
  now += 3_600_000;
  c.add('android first IN');
  assert.deepEqual(c.read(), { '2026-12-30': { 'web first IN direct': 2 }, '2026-12-31': { 'android first IN': 1 } });
});

test('anybody can add one, only we can read them, and a count that fails stops nothing', async () => {
  const rows: (string | undefined)[] = [];
  const seen = async (r?: string) => { rows.push(r); if (r?.startsWith('asked')) throw new Error('down'); return { ok: 1 }; };
  const app = makeApp({ seen, settings: { ...readSettings({ SEEN_KEY: 'open' }) } });
  const send = (body: unknown) => app.request('/v1/seen', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', 'cf-ipcountry': 'IN' } });
  assert.equal((await send({ kind: 'apk', app: 'web' })).status, 204);
  assert.equal((await send({ kind: 'apk', app: 'web', from: 'me' })).status, 422);
  const read = (key: string) => app.request('/v1/seen', { headers: { authorization: `Bearer ${key}` } });
  assert.deepEqual([(await read('open')).status, (await read('')).status, (await read('shut')).status], [200, 404, 404]);
  assert.equal((await makeApp({ seen }).request('/v1/seen', { headers: { authorization: 'Bearer ' } })).status, 404);
  assert.deepEqual(rows, ['web apk IN', undefined]);
});
