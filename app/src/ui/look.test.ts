import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { air, bankColour, c, cardMark, categoryColour, wear, type Look } from './tokens.ts';

const part = (hex: string, i: number) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const light = (hex: string) => 0.2126 * part(hex, 1) + 0.7152 * part(hex, 3) + 0.0722 * part(hex, 5);
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

afterEach(() => wear('light'));

for (const look of ['light', 'dark'] satisfies Look[]) test(`words can be read on a ${look} page`, () => {
  wear(look);
  for (const name of ['ink', 'sub', 'saved', 'low', 'over'] as const) assert.ok(contrast(c[name], c.page) >= 4.5, `${name} ${contrast(c[name], c.page).toFixed(2)}`);
  // Titles, quiet words and amounts also stand straight on the sky, at any height of the page.
  for (const colour of [...c.sky, c.chat]) for (const name of ['ink', 'onSky'] as const) assert.ok(contrast(c[name], colour) >= 4.5, `${name} on ${colour} ${contrast(c[name], colour).toFixed(2)}`);
  assert.equal(c.sky.at(-1), c.page);
  // A chat: the reason on the page, their own words in a bubble, and a day of the calendar or its row in the list.
  for (const [what, words, ground] of [['reason', c.told, c.chat], ['bubble', c.ink, c.mine], ['day', categoryColour.bills.fg, c.mine], ['soon', c.low, c.lowBar[0]], ['row', c.sub, c.card]] as const) assert.ok(contrast(words, ground) >= 4.5, `${what} ${contrast(words, ground).toFixed(2)}`);
  for (const [name, { bg, fg }] of Object.entries(categoryColour)) assert.ok(contrast(fg, bg) >= 4.5, `${name} ${contrast(fg, bg).toFixed(2)}`);
  for (const day of c.heat) assert.ok(contrast(c.ink, day) >= 4.5, `${day} ${contrast(c.ink, day).toFixed(2)}`);
  assert.ok(contrast(air.onInk, c.ink) >= 7);
  // A bank's card keeps its own colour in both looks, so its words can't follow the page.
  for (const [bank, ends] of Object.entries(bankColour)) for (const end of ends) assert.ok(contrast(cardMark.name, end) >= 4.45, `${bank} ${contrast(cardMark.name, end).toFixed(2)}`);
});

test('going back to light brings every colour back', () => {
  const before = JSON.stringify([c, air, categoryColour]);
  wear('dark');
  assert.notEqual(JSON.stringify([c, air, categoryColour]), before);
  wear('light');
  assert.equal(JSON.stringify([c, air, categoryColour]), before);
});
