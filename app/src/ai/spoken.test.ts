import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spokenText } from './spoken.ts';

test('a line for the voice has no digit left, or isn’t made', () => {
  assert.equal(spokenText('That leaves ₹840, 25% of it, till 31 December.', 'en-IN'), 'That leaves about eight hundred rupees, twenty-five percent of it, till thirty-one December.');
  assert.equal(spokenText('₹1,20,000 में 12 पेमेंट', 'hi-IN'), 'एक लाख बीस हज़ार रुपये में बारह पेमेंट');
  assert.equal(spokenText('It came to ₹1,000.', 'en-IN'), 'It came to one thousand rupees.');
  for (const odd of ['at 9:30 pm', 'Tata 1mg', '2,500 steps', '₹12.5k']) assert.equal(spokenText(odd, 'en-IN'), undefined, odd);
});
