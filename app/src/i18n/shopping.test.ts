import assert from 'node:assert/strict';
import { test } from 'node:test';
import { products } from '../core/shopJob.ts';
import type { Lang } from '../core/types.ts';
import { itemText, productName, shoppingCopy } from './shopping.ts';
import { categoryWords } from './words.ts';

const NATIVE: Lang[] = ['hi-IN', 'mr-IN'];

/** Every line the helper can say, with real values in it. */
function lines(lang: Lang) {
  const w = categoryWords(lang, { id: 'groceries', name: 'Groceries' });
  const args: Record<string, unknown[]> = {
    list: [[productName('milk', lang), productName('eggs', lang)]], size: ['9'], choices: [5, 1249], leftAt: [1249, 401, w], checking: [4], delivered: ['Zepto', 175], at: ['Zepto', false], beforeFees: ['Zepto', 175], dearerByFees: ['Zepto'], unknownFees: ['Zepto'],
    leaves: [725, w], over: [725, w], open: ['Zepto'], opened: ['Zepto'], noneUnder: [1000], lowest: ['Zepto', 1499], notFound: [productName('milk', lang)], cannot: [productName('milk', lang)],
    'row.fees': [20], 'row.missing': [productName('milk', lang)], 'row.other': ['500'], 'now.body': [725, w, '31'], 'later.title': ['1'], 'watching.title': [productName('milk', lang)], 'watching.under': [4000],
  };
  const out: string[] = [];
  const walk = (x: unknown, at: string) => {
    if (typeof x === 'string') out.push(x);
    else if (typeof x === 'function') {
      assert.ok(args[at], `no sample values for ${at}`);
      out.push(x(...args[at]));
    } else Object.entries(x as object).forEach(([k, v]) => walk(v, at ? `${at}.${k}` : k));
  };
  walk(shoppingCopy[lang], '');
  return out;
}

test('the shopping helper leaves no English behind, and says the same figures', () => {
  const figures = (s: string) => s.match(/₹\d[\d,]*\d/g) ?? [];
  const en = lines('en-IN');
  for (const lang of NATIVE) {
    const said = lines(lang);
    assert.equal(said.length, en.length);
    said.forEach((line, i) => {
      assert.doesNotMatch(line.replaceAll('Zepto', ''), /[A-Za-z]/, line);
      assert.deepEqual(figures(line), figures(en[i]), line);
    });
  }
});

test('everything it can look up has a name in every language', () => {
  for (const query of [...Object.keys(products), 'running shoes'])
    for (const lang of NATIVE) assert.doesNotMatch(productName(query, lang), /[A-Za-z]/, query);
  assert.equal(itemText({ query: 'milk', pack: { amount: 1000, unit: 'ml' } }, 'en-IN'), '1 litre milk');
  assert.equal(itemText({ query: 'eggs', pack: { amount: 6, unit: 'pc' } }, 'mr-IN'), '6 अंडी');
  assert.equal(itemText({ query: 'running shoes', size: '9' }, 'hi-IN'), 'रनिंग जूते, साइज़ 9');
});
