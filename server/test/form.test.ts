import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Form, FormAsk } from '../../app/src/ai/agent/form.ts';
import { checkForm } from '../../app/src/ai/agent/form.ts';
import { fillForm, formOf, readFormAsk, SHOWN } from '../src/form.ts';

const LIST = ['banks: HDFC Bank', 'budgets: food (Food), shopping (Shopping)', 'pay: expected 2027-01-07', 'paid to: Swiggy, person_1'];
const ask = (heard: string): FormAsk => ({ heard, today: '2026-12-29', list: LIST });
type Reply = object | string | undefined;
/** What comes of a question when the model writes these, one after the other. A string is written as text, nothing is a reply without a word. */
async function filled(heard: string, ...replies: Reply[]) {
  const seen: { temperature: number; messages: { role: string; content: string | null }[] }[] = [];
  const sarvam = { chat: async (request: never) => { seen.push(structuredClone(request)); const r = replies.shift(); return typeof r === 'object' ? { content: null, tool_calls: [{ function: { name: 'form', arguments: JSON.stringify(r) } }] } : { content: r ?? null, tool_calls: null }; } } as never;
  return { ...(await fillForm(sarvam, ask(heard), 'sarvam-105b-conversations')), seen };
}
const swiggy = { meant: 'How much went to Swiggy this month?', goes_on: false, typed: 'en-IN', kind: 'fact', how: 'payments of this month', parts: [{ id: 'p1', get: 'spent', of: ['Swiggy'], when: 'this_month' }] };

test('a form that stands is taken at once', async () => {
  const { form, wrong, tries } = await filled('How much went to Swiggy?', swiggy);
  assert.deepEqual([wrong, tries, form?.parts[0].of], [[], 1, ['Swiggy']]);
});

test('what is wrong with a form is told, and the next one is taken', async () => {
  const { form, tries, seen } = await filled('How much went to Swiggy?', { ...swiggy, parts: [{ id: 'p1', get: 'spent', of: ['Blinkit'] }] }, swiggy);
  assert.equal(tries, 2); assert.deepEqual(form?.parts[0].of, ['Swiggy']);
  assert.match(seen[1].messages.at(-1)!.content!, /Blinkit/);
});

test('a call written as text is read, and a silent reply is asked for again in another way', async () => {
  assert.deepEqual((await filled('How much went to Swiggy?', JSON.stringify(swiggy))).form?.parts[0].of, ['Swiggy']);
  const again = await filled('How much went to Swiggy?', undefined, swiggy);
  assert.equal(again.tries, 2); assert.ok(again.seen[1].temperature > 0);
});

test('every example he is shown would stand itself', () => {
  let list: string[] = [], last: { heard: string; say: string; form?: object } | undefined;
  for (const x of SHOWN) {
    if (x.list) list = x.list; last = x.before as typeof last;
    const { wrong } = checkForm(x.out as Partial<Form>, { heard: x.now, list, today: '2026-03-18', ...(last && { before: [last] }) });
    assert.deepEqual(wrong, [], x.now);
  }
});

test('nothing private is taken, and a form of a talk about lakhs is', () => {
  assert.throws(() => readFormAsk({ ...ask('call 9876543210') }));
  assert.throws(() => readFormAsk({ ...ask('write to a@b.com') }));
  assert.throws(() => readFormAsk({ ...ask('hi'), extra: 1 }));
  assert.ok(readFormAsk({ ...ask('and by June?'), before: [{ heard: 'Can I keep ₹1,50,000?', say: 'Not yet.', form: { sum: 'free - 1,50,000' } }] }));
});

test('a question is read twice at once, and only another reading is told', async () => {
  const reads = (one: object, two: object) => formOf({ chat: async ({ temperature }: { temperature: number }) => ({ content: null, tool_calls: [{ function: { name: 'form', arguments: JSON.stringify(temperature ? two : one) } }] }) } as never, ask('How much went to Swiggy?'), 'sarvam-105b-conversations');
  assert.equal((await reads(swiggy, { ...swiggy, meant: 'Swiggy this month?', how: 'the same' })).other, undefined);
  const last = { ...swiggy, parts: [{ id: 'p1', get: 'spent', of: ['Swiggy'], when: 'ever' }] };
  assert.equal((await reads(swiggy, last)).other?.parts[0].when, 'ever');
  const wrong = { ...swiggy, parts: [{ id: 'p1', get: 'spent', of: ['Blinkit'] }] };
  const kept = await reads(wrong, swiggy); assert.deepEqual([kept.form?.parts[0].of, kept.other, kept.left], [['Swiggy'], undefined, undefined], 'a reading that can’t stand gives way');
});

test('when he writes nothing there is no form, and no error', async () => {
  const sarvam = { chat: async () => ({ content: null, tool_calls: null }) } as never;
  assert.deepEqual(await formOf(sarvam, ask('hi'), 'sarvam-105b-conversations'), {});
});
