import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readStory, story } from '../src/story.ts';

const lines = ['So far in December, 95 payments have come to ₹56,828.', 'Food took the most, ₹18,400. Then Groceries and Travel.', 'One thing for January: Two fewer food orders. It keeps ₹660 a month.'];

test('the story route takes three to five plain sentences and nothing that says who somebody is', () => {
  assert.deepEqual(readStory({ lang: 'hi-IN', lines }), { lang: 'hi-IN', lines });
  for (const bad of [{ lang: 'hi-IN', lines: lines.slice(0, 2) }, { lang: 'hi-IN', lines: Array(6).fill(lines[0]) }, { lang: 'ur-IN', lines }, { lang: 'en-IN', lines, note: 'free text' },
    { lang: 'en-IN', lines: [...lines, 'Paid to asha@okbank twice.'] }, { lang: 'en-IN', lines: [...lines, 'Account 123456789012 paid it.'] }]) assert.throws(() => readStory(bad), { status: 422 });
});

test('one strict 105B call without reasoning, and nothing unless there is a line for each sentence', async () => {
  const warm = lines.map((x) => `Dekhiye, ${x}`);
  const said = await story({ async chat(body, _, options) {
    assert.equal(body.model, 'sarvam-105b');
    assert.equal(body.reasoning_effort, null);
    assert.equal(options?.retry, false);
    assert.equal((body.response_format as { json_schema: { strict: boolean } }).json_schema.strict, true);
    assert.deepEqual(JSON.parse(body.messages[1].content as string), lines);
    return { content: JSON.stringify({ lines: warm }) };
  } }, readStory({ lang: 'en-IN', lines }));
  assert.deepEqual(said, warm);
  for (const content of ['bad', JSON.stringify({ lines: warm.slice(1) }), JSON.stringify({ lines: warm, total: 42 })]) assert.deepEqual(await story({ async chat() { return { content }; } }, readStory({ lang: 'en-IN', lines })), []);
});
