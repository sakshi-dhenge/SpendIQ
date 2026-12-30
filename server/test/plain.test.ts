import assert from 'node:assert/strict';
import { test } from 'node:test';
import { plain, readPlain } from '../src/plain.ts';

const says = (content: string | null, seen: object[] = []) => ({ chat: async (request: object) => { seen.push(request); return { content }; } }) as never;

test('a question in another language comes back as one line of plain English', async () => {
  const seen: { messages: { role: string; content: string }[] }[] = [];
  assert.deepEqual(await plain(says(' "Where is my money going?"\nIt goes to food.', seen as never), { heard: 'nanna dudda elli hogtide?' }, 'sarvam-105b-conversations'), { english: 'Where is my money going?' });
  assert.equal(seen[0].messages.at(-1)!.content, 'now: "nanna dudda elli hogtide?"');
});

test('what isn’t English is worth nothing', async () => {
  for (const content of ['मेरा पैसा कहाँ जा रहा है?', '', null, 'x'.repeat(301)]) assert.deepEqual(await plain(says(content), { heard: 'x' }, 'sarvam-105b-conversations'), {});
});

test('an address or a long number is refused before anything is asked', () => {
  for (const heard of ['', 'mail asha@example.com', 'call 9876543210', 'x'.repeat(501)]) assert.throws(() => readPlain({ heard }), /private/);
  assert.throws(() => readPlain({ heard: 'hello', more: 1 }), /private/);
});
