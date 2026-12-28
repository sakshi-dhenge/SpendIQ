import assert from 'node:assert/strict';
import { test } from 'node:test';
import { notice, readNotice } from '../src/notice.ts';

const table = ['Uber', 'cab', 'all', [5, 2000, 400], [5, 1000, 200], [4, 800, 200]];
const data = { through: 20, tables: [table], said: [], useful: [], ignored: [], resting: [] };
test('the notice route only accepts dictionary subjects and closed tables', () => {
  for (const name of ['Unknown Payee', 'Apollo Pharmacy', 'user@bank', 'Uber 123456', 'Zepto']) {
    assert.throws(() => readNotice({ ...data, tables: [[name, ...table.slice(1)]] }), { status: 422 });
  }
  assert.throws(() => readNotice({ ...data, note: 'free text' }), { status: 422 });
  assert.throws(() => readNotice({ ...data, tables: Array(49).fill(table) }), { status: 422 });
});

test('strict 105B filters, no reasoning, one repair, never return model numbers', async () => {
  const choice = { subject: 'Uber', other: '', shape: 'creep', when: 'all' };
  let count = 0;
  const result = await notice({ async chat(body, _, options) {
    count++;
    assert.equal(body.model, 'sarvam-105b');
    assert.equal(body.reasoning_effort, null);
    assert.equal(options?.retry, false);
    assert.equal((body.response_format as { json_schema: { strict: boolean } }).json_schema.strict, true);
    return { content: JSON.stringify({ claims: [count === 1 ? { ...choice, amount: 42 } : choice] }) };
  } }, readNotice(data));
  assert.equal(count, 2);
  assert.deepEqual(result, [choice]);
  count = 0;
  assert.deepEqual(await notice({ async chat() { count++; return { content: 'bad' }; } }, readNotice(data)), []);
  assert.equal(count, 2);
});
