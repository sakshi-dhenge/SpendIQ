import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publicFact } from '../src/facts.ts';
import { reply } from './helpers.ts';

const day = (ago: number) => new Date(Date.now() - ago * 86_400_000);
const dmy = (d: Date) => d.toISOString().slice(0, 10).split('-').reverse().join('-');
const yearsAgo = (n: number) => { const d = day(3); d.setUTCFullYear(d.getUTCFullYear() - n); return d; };
const flexi = { schemeCode: 122639, schemeName: 'Parag Parikh Flexi Cap Fund - Direct Plan - Growth' };

function source(answers: Record<string, unknown>, sent: string[] = []) {
  return async (input: RequestInfo | URL) => {
    sent.push(String(input));
    const hit = Object.entries(answers).find(([part]) => String(input).includes(part));
    return hit ? reply(hit[1]) : reply({}, 404);
  };
}

test('a currency is read from the central bank, and only its code is sent', async () => {
  const sent: string[] = [];
  const found = await publicFact('Dollar to rupee rate today', source({ frankfurter: { date: day(1).toISOString().slice(0, 10), rates: { INR: 93.5 } } }, sent));
  assert.deepEqual(sent, ['https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR']);
  assert.match(found!.text, /^1 US dollar = ₹93\.50, from the European Central Bank/);
  assert.equal((await publicFact('euro exchange rate', source({ 'base=EUR': { date: day(1).toISOString().slice(0, 10), rates: { INR: 101 } } })))?.title, '1 euro in rupees');
  assert.equal(await publicFact('dollar rate', source({ frankfurter: { date: '2024-01-01', rates: { INR: 83 } } })), undefined);
});

test('a fund gets its latest price and what it did over whole years', async () => {
  const sent: string[] = [];
  const found = await publicFact('Parag Parikh flexi cap fund NAV today', source({
    search: [flexi, { schemeCode: 1, schemeName: 'Parag Parikh Flexi Cap Fund - Regular Plan - Growth' }, { schemeCode: 2, schemeName: 'Parag Parikh Flexi Cap Fund - Direct Plan - Monthly IDCW Payout' }],
    'mf/122639': { meta: { scheme_name: flexi.schemeName }, data: [[day(3), '110'], [yearsAgo(1), '100'], [yearsAgo(3), '55']].map(([d, nav]) => ({ date: dmy(d as Date), nav })) },
  }, sent));
  assert.equal(sent[0], 'https://api.mfapi.in/mf/search?q=parag%20parikh%20flexi%20cap');
  assert.match(found!.text, /₹110\.00 on .+ Change in the last year: 10\.0%\. Over 3 years: 26\.0% a year\. What a fund/);
});

test('an unclear fund, a closed one, a source that is down and any other question give nothing', async () => {
  const two = [flexi, { schemeCode: 3, schemeName: 'Another Flexi Cap Fund Direct Growth' }];
  assert.equal(await publicFact('flexi cap mutual fund returns', source({ search: two })), undefined);
  assert.equal(await publicFact('Parag Parikh flexi fund', source({ search: [flexi], 'mf/122639': { meta: { scheme_name: 'x' }, data: [{ date: '01-01-2020', nav: '10' }] } })), undefined);
  assert.equal(await publicFact('Parag Parikh flexi fund', async () => { throw new Error('Offline'); }), undefined);
  const sent: string[] = [];
  for (const q of ['SBI one year FD rate', 'What is an emergency fund', 'RBI repo rate', 'pound cake recipe']) assert.equal(await publicFact(q, source({}, sent)), undefined);
  assert.deepEqual(sent, []);
});
