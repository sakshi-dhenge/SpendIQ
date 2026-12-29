import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Listening } from '../services/types.ts';
import { deafEar, liveTake, loudness, type Taken } from './take.ts';

function talk() {
  const sent: (number | string)[] = [];
  const shown: string[] = [];
  const over: Taken[] = [];
  let events!: Listening;
  const take = liveTake((e) => { events = e; return { send: (pcm) => sent.push(pcm.byteLength), end: () => sent.push('end'), cancel: () => sent.push('cancel') }; }, (w) => shown.push(w), (t) => over.push(t));
  return { take, sent, shown, over, server: events };
}

test('what is said before the line is open goes first, and the words grow sentence by sentence', () => {
  const { take, sent, shown, over, server } = talk();
  take.hear(new ArrayBuffer(2));
  server.ready();
  take.hear(new ArrayBuffer(4));
  server.words('iss', false);
  server.words('iss mahine', false);
  server.words('Iss mahine khane pe?', true);
  server.words('aur auto', false);
  take.end();
  take.hear(new ArrayBuffer(6));
  server.words('Aur auto pe?', true);
  server.closed(true);
  assert.deepEqual(sent, [2, 4, 'end']);
  assert.deepEqual(shown, ['iss', 'iss mahine', 'Iss mahine khane pe?', 'Iss mahine khane pe? aur auto', 'Iss mahine khane pe? Aur auto pe?']);
  assert.deepEqual(over, [{ heard: 'Iss mahine khane pe? Aur auto pe?' }]);
});

test('done before the line is open still sends everything, and then the end', () => {
  const { take, sent, server } = talk();
  take.hear(new ArrayBuffer(2));
  take.end();
  server.ready();
  take.cancel();
  assert.deepEqual(sent, [2, 'end', 'cancel']);
});

test('a line that drops never interrupts, and the recording is used once they are done', () => {
  const { take, over, server } = talk();
  server.ready();
  server.words('iss mahine', false);
  server.closed(false);
  take.hear(new ArrayBuffer(2));
  assert.deepEqual(over, []);
  take.end();
  assert.deepEqual(over, ['dropped']);
});

test('a line that closes before they are done has not heard the rest, so the recording is used at once', () => {
  const { take, sent, over, server } = talk();
  server.ready();
  server.words('Iss mahine', true);
  server.closed(true);
  take.hear(new ArrayBuffer(2));
  take.end();
  assert.deepEqual([sent, over], [[], ['dropped']]);
});

test('last words that don’t come are not waited for, and silence is nothing', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const slow = talk();
  slow.server.ready();
  slow.take.end();
  t.mock.timers.tick(2500);
  slow.server.closed(false);
  assert.deepEqual(slow.over, ['dropped']);
  const quiet = talk();
  quiet.server.ready();
  quiet.take.end();
  quiet.server.closed(true);
  assert.deepEqual(quiet.over, ['nothing']);
});

test('a line that is writing is waited for, five seconds after each word, and one without a word half as long', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const slow = talk();
  slow.server.ready();
  slow.server.words('kal ka auto', false);
  slow.take.end();
  t.mock.timers.tick(4900);
  slow.server.words('Kal ka auto, 240', true);
  slow.server.closed(true);
  assert.deepEqual(slow.over, [{ heard: 'Kal ka auto, 240' }]);
  // A short question is often over before its first word is written.
  const short = talk();
  short.server.ready();
  short.take.end();
  t.mock.timers.tick(2400);
  short.server.words('kitna', false);
  t.mock.timers.tick(4900);
  assert.deepEqual(short.over, []);
  t.mock.timers.tick(100);
  assert.deepEqual([short.over, short.sent.at(-1)], [['dropped'], 'cancel']);
});

test('words that were never confirmed may lack the price, so the recording is asked even when the line closed well', () => {
  const never = talk();
  never.server.ready();
  never.server.words('paid one thousand', false);
  never.take.end();
  never.server.closed(true);
  assert.deepEqual(never.over, ['dropped']);
  const tail = talk();
  tail.server.ready();
  tail.server.words('Auto 60.', true);
  tail.server.words('chai', false);
  tail.take.end();
  tail.server.closed(true);
  assert.deepEqual(tail.over, ['dropped']);
});

test('once the last sentence is confirmed, a line that drops or never closes loses nothing', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const drops of [true, false]) {
    const { take, over, server } = talk();
    server.ready();
    server.words('kitna', false);
    take.end();
    server.words('Kitna bacha?', true);
    if (drops) server.closed(false); else t.mock.timers.tick(2500);
    assert.deepEqual(over, [{ heard: 'Kitna bacha?' }]);
  }
  // One confirmed before they were done says nothing about what came after it.
  const { take, over, server } = talk();
  server.ready();
  server.words('Auto 60.', true);
  take.end();
  server.closed(false);
  assert.deepEqual(over, ['dropped']);
});

test('after a cancel nobody is told anything', () => {
  const { take, over, shown, server } = talk();
  server.ready();
  take.end();
  take.cancel();
  server.words('iss', true);
  server.closed(true);
  assert.deepEqual([over, shown], [[], []]);
});

test('loudness is the loudest moment', () => {
  assert.equal(Math.round(loudness(new Int16Array([10, -32768, 5]).buffer)), 0);
  assert.equal(Math.round(loudness(new Int16Array([3277, 0]).buffer)), -20);
  assert.equal(loudness(new Int16Array(4).buffer), -160);
});

test('only sound that is exactly zero for a second makes it ask who has the microphone, and it asks again a second later', () => {
  const deaf = deafEar();
  const zero = loudness(new ArrayBuffer(3200));
  const room = loudness(new Int16Array(1600).fill(1).buffer);
  const heard = [...Array(9).fill(zero), room, ...Array(20).fill(zero)].map((db) => deaf(db, 100));
  assert.deepEqual(heard.flatMap((x, i) => (x ? [i] : [])), [19, 29]);
});
