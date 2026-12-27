import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromLine, whenLine } from '../i18n/notes.ts';
import { isOver, noteFor, noteIn, shapeOf, type Note } from './notes.ts';
import { seedCategories as cats } from './seed.ts';

/** A Saturday. */
const NOW = new Date('2026-12-26T17:30:00');
const read = (text: string, now = NOW) => noteIn(text, now, cats);
const DAL = { categoryId: 'food', from: 21 };

test('a note is read in every language, with their words untouched', () => {
  const said: [string, object][] = [
    ['Agar nau baje ke baad food app kholun, bolna ghar pe dal hai', { words: 'ghar pe dal hai', ...DAL }],
    // The transcript can put a full stop at a pause.
    ['Agar nau baje ke baad food app kholun. Bolna ghar pe dal hai.', { words: 'ghar pe dal hai', ...DAL }],
    ['Kal raat Zomato kholun toh ghar pe khana hai bol dena', { words: 'ghar pe khana hai', categoryId: 'food', from: 18, on: '2026-12-27' }],
    ['If I open Swiggy tonight, remind me I already ate', { words: 'I already ate', categoryId: 'food', from: 18, on: '2026-12-26' }],
    ['Remind me I already ate if I open Swiggy tonight.', { words: 'I already ate', categoryId: 'food', from: 18, on: '2026-12-26' }],
    ['After 9 p.m. if I open Zomato, tell me there’s dal at home.', { words: 'there’s dal at home', ...DAL }],
    ['Myntra kholun toh yaad dilana ki shoes ke paise bachane hain', { words: 'shoes ke paise bachane hain', categoryId: 'shopping' }],
    ['रात को फूड ऐप खोलूँ तो बोलना घर पे दाल है', { words: 'घर पे दाल है', categoryId: 'food', from: 19 }],
    ['अगर रात साढ़े नौ बजे के बाद ज़ोमैटो खोलूँ तो याद दिला देना कि घर में राजमा है।', { words: 'घर में राजमा है', categoryId: 'food', from: 21.5 }],
    ['नऊ नंतर स्विगी उघडलं तर सांग घरी डाळ आहे', { words: 'घरी डाळ आहे', ...DAL }],
    ['If I open Zepto between 10 and 1 at night, tell me to go to sleep', { words: 'go to sleep', categoryId: 'groceries', from: 22, until: 25 }],
    ['रात्री ९ नंतर फूड ॲप उघडलं तर सांग घरी भाजी आहे', { words: 'घरी भाजी आहे', ...DAL }],
    ['Remind me not to order after 10pm, there is food in the fridge', { words: 'there is food in the fridge', categoryId: 'food', from: 22 }],
    ["Don't let me buy on Amazon tonight because rent is due", { words: 'rent is due', categoryId: 'shopping', from: 18, on: '2026-12-26' }],
    // "Saat" is seven here, and not Saturday.
    ['sat baje ke baad swiggy kholun to bolna khana ban raha hai', { words: 'khana ban raha hai', categoryId: 'food', from: 19 }],
  ];
  for (const [text, note] of said) assert.deepEqual(read(text), { note, rest: '' }, text);
});

test('what else they said is handed back, on either side of the note', () => {
  for (const [text, rest] of [
    ['Agar nau baje ke baad food app kholun, bolna ghar pe dal hai. Friday ko biryani, paanch sau', 'Friday ko biryani, paanch sau'],
    ['Agar nau baje ke baad food app kholun, bolna ghar pe dal hai aur Friday ko biryani paanch sau', 'Friday ko biryani paanch sau'],
    ['Friday ko biryani paanch sau, aur agar nau baje ke baad Swiggy kholun toh bolna ghar pe dal hai', 'Friday ko biryani paanch sau'],
  ]) assert.deepEqual(read(text), { note: { words: 'ghar pe dal hai', ...DAL }, rest }, text);
});

test('a question, an order to us or a half-said note is not a note', () => {
  for (const text of [
    'Can I order dinner?', 'Remind me to cancel Netflix', 'Tell me when Swiggy has offers', 'Open Swiggy and tell me where milk is cheapest',
    'Swiggy kholo aur batao kya sasta hai', 'If I open Swiggy, tell me how much is left', 'Agar main Swiggy se order karun toh budget kitna bachega batao',
    'If I open Swiggy tonight, tell me my food budget', 'When I open Swiggy don’t tell me anything', 'Stop telling me about food when I open Swiggy',
    'I opened Swiggy last night, tell me what I spent', 'If I open Swiggy tomorrow, remind me', 'If I open Instagram tell me to sleep', '',
  ]) assert.equal(read(text), undefined, text);
});

const note = (more: Partial<Note> = {}): Note => ({ id: 'a', at: '2026-12-26T17:30:00', words: 'ghar pe dal hai', shown: 0, ...DAL, ...more });
const at = (t: string) => new Date(`2026-12-${t}:00`);
const speaks = (n: Note, t: string, categoryId = 'food') => !!noteFor([n], categoryId, at(t));

test('it speaks in its own hours and app, and an evening lasts till 5 am', () => {
  assert.deepEqual(['26T20:59', '26T21:00', '27T01:30', '27T05:00', '27T13:00', '27T22:00'].map((t) => speaks(note(), t)), [false, true, true, false, false, true]);
  assert.equal(speaks(note(), '26T21:30', 'groceries'), false);
  const tonight = note({ from: 18, on: '2026-12-26' });
  assert.deepEqual(['26T18:00', '27T02:00', '27T21:00'].map((t) => speaks(tonight, t)), [true, true, false]);
  assert.deepEqual(['26T23:00', '27T00:30', '27T01:00'].map((t) => speaks(note({ from: 22, until: 25 }), t)), [true, true, false]);
  const newer = note({ id: 'b', at: '2026-12-26T19:00:00' });
  assert.equal(noteFor([newer, note()], 'food', at('26T21:30'))?.id, 'b');
});

test('it rests for the evening once answered, and ends after four showings, its own day or two weeks', () => {
  const answered = note({ answered: at('26T21:10').toISOString() });
  assert.deepEqual(['26T23:00', '27T01:00', '27T21:30'].map((t) => speaks(answered, t)), [false, false, true]);
  assert.deepEqual([note({ shown: 3 }), note({ shown: 4 })].map((n) => speaks(n, '26T21:30')), [true, false]);
  assert.deepEqual([8, 9].map((d) => isOver(note(), new Date(2027, 0, d, 21))), [false, true]);
  assert.deepEqual([at('27T02:00'), at('27T06:00')].map((t) => isOver(note({ on: '2026-12-26' }), t)), [false, true]);
});

test('the bars show the part where they spoke, and nothing for silence', () => {
  assert.deepEqual(shapeOf([0, 0, 0.5, 0.6, 0.7, 0.8, 0, 0], 4), [0.5, 0.6, 0.7, 0.8]);
  assert.equal(shapeOf([0, 0, 0.05, 0]), undefined);
});

test('what was understood is said back in each language', () => {
  const lines = (n: Note) => (['en-IN', 'hi-IN', 'mr-IN'] as const).map((lang) => whenLine(n, cats.find((c) => c.id === n.categoryId)!, lang, NOW));
  assert.deepEqual(lines(note()), ['After 9 pm, when you open a food app', 'रात 9 बजे के बाद, जब खाने का ऐप खुले', 'रात्री 9 नंतर, खाण्याचं ॲप उघडलं की']);
  assert.equal(lines(note({ from: 18, on: '2026-12-26' }))[0], 'Tonight, when you open a food app');
  assert.equal(lines(note({ from: 22, until: 25 }))[0], 'Between 10 pm and 1 am, when you open a food app');
  assert.equal(lines(note({ from: undefined, on: '2027-01-01' }))[0], 'On Friday, when you open a food app');
  assert.deepEqual([NOW, at('27T21:00')].map((now) => fromLine(NOW, 'en-IN', now)), ['You, 5:30 pm', 'You, yesterday, 5:30 pm']);
});
