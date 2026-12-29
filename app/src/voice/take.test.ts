import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Listening } from '../services/types.ts';
import { liveTake, loudness, type Taken } from './take.ts';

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
