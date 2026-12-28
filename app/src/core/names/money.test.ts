import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeOf } from '../merchants.ts';
import { moneyNames } from './money.ts';

test('a collector, former name or joined bank descriptor identifies the same institution', () => {
  const cases = [
    ['invest', 'Bandhan Mutual Fund', 'IDFC Mutual Fund'],
    ['invest', 'Groww', 'NEXTBILLION', 'Nextbillion Technology Pvt Ltd', 'Groww Invest Tech'],
    ['invest', 'INDmoney', 'FINZOOM', 'Finzoom Investment Advisors'],
    ['invest', 'Kuvera', 'AREVUK', 'Arevuk Advisory Services'],
    ['invest', 'Sahi Broking', 'Aaritya Broking'],
    ['invest', 'Lemonn', 'NU Investors Technologies'],
    ['invest', 'PhonePe Invest', 'PhonePe Wealth Broking'],
    ['invest', 'Wint Wealth', 'Fourdegreewater Services'],
    ['invest', 'CoinDCX', 'Neblio Technologies'],
    ['invest', 'WazirX', 'Zanmai Labs'],
    ['invest', 'LIC Mutual Fund', 'LICMF', 'LIC Asset Management'],
    ['invest', 'Bajaj Finserv Mutual Fund', 'BAJAJFINSERVMF'],
    ['invest', 'Shriram Chits', 'SHRIRAMCHITS'],
    ['insurance', 'Ageas Federal Life', 'IDBI Federal Life'],
    ['insurance', 'Zuno General Insurance', 'Edelweiss General Insurance'],
    ['insurance', 'IndusInd General Insurance', 'Reliance General Insurance'],
    ['loan', 'Truhome Finance', 'Shriram Housing Finance'],
    ['loan', 'LoanFront', 'Vaibhav Vyapaar Limited'],
    ['loan', 'Fibe', 'Social Worth Technologies'],
  ];
  for (const [kind, name, ...aliases] of cases) for (const alias of [name, ...aliases]) {
    assert.deepEqual(placeOf(alias), { name, kind, categoryId: 'other', sure: true }, alias);
  }
});

test('no alias names two different firms once the bank joins the words', () => {
  const seen = new Map<string, string>();
  for (const [, name, ...aliases] of moneyNames) for (const alias of [name, ...aliases]) {
    const key = alias.toLowerCase().replace(/[^a-z0-9]/g, '');
    assert.equal(seen.get(key) ?? name, name, alias);
    seen.set(key, name);
  }
});
