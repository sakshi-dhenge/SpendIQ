import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searcher } from '../src/search.ts';
import { readSettings } from '../src/settings.ts';
import { makeApp, reply } from './helpers.ts';

const question = { query: 'India money rules', lang: 'en-IN' } as const;
const result = (site: string) => ({ link: 'https://' + site + '/rates', title: '<b>Rates</b>', snippet: '<p>India &amp; rates</p> ' + 'a'.repeat(500) });
const settings = readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fixture', SERPAPI_API_KEY: 'fixture', SEARCH_DAILY_LIMIT: '1', FAIR_PRICES: 'off' });

test('search rejects private text and extra fields before charging, and never pretends to find pages', async () => {
  const app = makeApp();
  for (const [body, expected] of [
    [{ ...question, query: 'bank@upi' }, 422], [{ ...question, query: 'id 123456' }, 422],
    [{ ...question, query: 'ask person_1' }, 422], [{ ...question, lang: 'en' }, 422], [{ ...question, balance: 9 }, 422], [question, 200],
  ] as const) {
    const response = await app.request('/v1/search', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
    assert.equal(response.status, expected);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    if (response.ok) assert.deepEqual(await response.json(), { found: [] });
  }
});

test('search uses Google India, ranks actual official hosts first and bounds cost, pages and plain text', async () => {
  let units = 0;
  let url: URL | undefined;
  const search = searcher(settings, n => !!(units += n), async input => {
    url = new URL(String(input));
    return reply({ organic_results: [
      result('rbi.org.in.example.com'), result('example.org'), result('example.net'), result('example.com'),
      { ...result('bad.org'), link: 'javascript:alert(1)' }, result('www.rbi.org.in'), result('www.rbi.org.in'),
      result('investor.sebi.gov.in'), result('bank.sbi'),
    ] });
  });
  const pages = await search(question);
  assert.equal(url?.origin, 'https://serpapi.com');
  assert.deepEqual(['engine', 'gl', 'hl', 'q'].map(k => url?.searchParams.get(k)), ['google', 'in', 'en', question.query]);
  assert.deepEqual(pages.map(p => p.site), ['rbi.org.in', 'investor.sebi.gov.in', 'bank.sbi', 'rbi.org.in.example.com']);
  assert.ok(pages.every(p => p.title === 'Rates' && p.text.length === 400 && p.text.startsWith('India & rates')));
  assert.deepEqual(await search(question), []);
  assert.equal(units, 1);
});

test('stand-in takes precedence, keys stay out and missing providers or failures give empty results', async () => {
  const sent: Request[] = [];
  const fake = async (input: RequestInfo | URL, init?: RequestInit) => {
    sent.push(new Request(input, init));
    return reply({ organic_results: [result('npci.org.in')] });
  };
  const local = searcher({ ...settings, sarvamUrl: 'http://127.0.0.1:8792' }, () => true, fake);
  assert.equal((await local(question))[0].site, 'npci.org.in');
  assert.equal(sent[0].url, 'http://127.0.0.1:8792/search');
  assert.deepEqual(await sent[0].json(), question);
  assert.deepEqual(await searcher({ ...settings, serpApiKey: '' }, () => true, fake)(question), []);
  assert.deepEqual(await searcher(settings, () => false, fake)(question), []);
  assert.equal(sent.length, 1);
  assert.deepEqual(await searcher(settings, () => true, async () => { throw new Error('Offline'); })(question), []);
});
