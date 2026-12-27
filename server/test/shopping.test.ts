import assert from 'node:assert/strict';
import test from 'node:test';
import type { ShopEvent, ShopResult } from '../../app/src/core/shopping.ts';
import { clip, liveApp, makeApp, reply } from './helpers.ts';
import { dailyLimit } from '../src/limit.ts';
import { readSettings } from '../src/settings.ts';
import { shop, sources } from '../src/shopping/index.ts';
import { isShopping, offlineJob, readPack } from '../../app/src/core/shopJob.ts';
import { CreditLimit } from '../../app/src/core/shopRun.ts';
import { sampleSources } from '../../app/src/core/shopSample.ts';
import { readJob } from '../src/shopping/parse.ts';
import { quickCommerce } from '../src/shopping/quickcommerce.ts';

const demo = 'Doodh, ande aur bread, aaj raat kahan sasta padega?';
const location = { lat: 12.9021, lon: 77.6639 };
function request(fields: Record<string, string | File>, stream = false) {
  const body = new FormData();
  body.set('lang', 'hi-IN');
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  return new Request('https://example.org/v1/shop', { method: 'POST', body, headers: stream ? { Accept: 'application/x-ndjson' } : {} });
}

const groceries = (...args: Parameters<typeof quickCommerce>) => ({ ...quickCommerce(...args), sells: () => true });

test('offline jobs handle all three languages, code switching, limits, watches and packs', () => {
  for (const phrase of [demo, 'Milk, eggs and bread, where is it cheaper tonight?',
    'दूध, अंडे और ब्रेड आज कहाँ सस्ता मिलेगा?', 'दूध, अंडी आणि ब्रेड आज कुठे स्वस्त मिळेल?']) {
    const job = offlineJob(phrase);
    assert.equal(job.kind, 'compare_basket');
    assert.deepEqual(job.items.map((i) => i.query), ['milk', 'eggs', 'bread']);
  }
  assert.deepEqual(offlineJob('Running shoes chahiye, four thousand ke andar').limit, { paise: 400000, inclusive: true });
  assert.deepEqual(offlineJob('I want black running shoes size 9 under ₹4,000.'), {
    kind: 'find_product', items: [{ query: 'running shoes', size: '9', colour: 'black' }], limit: { paise: 400000, inclusive: false },
  });
  for (const said of ['Watch Amul milk below ₹60', 'Tell me when 1 kg atta drops below 60', 'Jab atta 60 se kam ho to batana', 'आटा ₹60 से कम हो तो बताना', 'पीठ ₹60 पेक्षा कमी झाल्यावर सांग']) {
    assert.equal(offlineJob(said).kind, 'watch_price', said);
  }
  assert.equal(offlineJob('Doodh kahan sasta hai, batana').kind, 'find_product');
  assert.equal(offlineJob('Watch Amul milk below ₹60').limit?.paise, 6000);
  assert.deepEqual(offlineJob('1 litre milk, 6 eggs and 400 g bread').items.map((i) => i.pack?.amount), [1000, 6, 400]);
  assert.equal(offlineJob('Milk, 6 eggs and bread').items[0].pack, undefined);
  assert.deepEqual(offlineJob('काले रनिंग शूज साइज ९').items[0], { query: 'running shoes', size: '9', colour: 'black' });
  assert.deepEqual(readPack('0.5 kg'), { amount: 500, unit: 'g' });
  assert.equal(readPack('2 x 500 g'), undefined);
  assert.equal(readJob('milk', { name: 'find_product', arguments: '{"items":[{"product":"private words"}]}' }), undefined);
});

test('no key gives only labelled samples and streams one event per shop before the final result', async () => {
  const app = makeApp();
  const response = await app.request(request({ text: demo }, true));
  assert.equal(response.status, 200);
  const events = (await response.text()).trim().split('\n').map((s): ShopEvent => JSON.parse(s));
  assert.deepEqual(events.map((e) => e.type), ['job', 'shop', 'shop', 'shop', 'shop', 'result']);
  const last = events.at(-1)!;
  assert.equal(last.type, 'result');
  const result = last.result;
  assert.equal(result.origin, 'sample');
  assert.deepEqual(events[0].type === 'job' && events[0].shops, ['Blinkit', 'Zepto', 'Instamart', 'BigBasket']);
  assert.equal(result.recommendation?.total, 17500);
  assert.equal(result.recommendation?.shop, 'Zepto');
  assert.equal(result.reason.feesCouldChangeWinner, true);
  assert.ok(result.job.items.every((i) => i.assumedPack));
  assert.ok(result.recommendation?.lines.every((q) => q.origin === 'sample' && q.link === null));
  assert.equal(sources(readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fake' }), () => true)[0].origin, 'sample');
  assert.equal((await app.request(request({ text: demo, budget: '100' }))).status, 422);
  assert.equal((await app.request(request({ text: demo, facts: '{"ledger":[]}' }))).status, 422);
});

test('audio goes to transcription, only words reach the model, facts are applied afterwards', async () => {
  const heard = 'Find black running shoes under ₹4,000';
  const call = { name: 'find_product', arguments: JSON.stringify({ items: [{ product: 'shoes', modifiers: ['running'], colour: 'black' }] }) };
  const { app, sent } = liveApp({
    '/speech-to-text': reply({ transcript: heard }),
    '/v2/chat/completions': reply({ choices: [{ message: { tool_calls: [{ function: call }] } }] }),
  });
  const response = await app.request(request({ audio: clip(), facts: JSON.stringify({ size: '9', location }) }));
  const result = await response.json() as ShopResult;
  assert.equal(result.job.items[0].size, '9');
  assert.equal(result.job.limit?.paise, 400000);
  assert.deepEqual([result.recommendation?.shop, result.recommendation?.total, result.recommendation?.lines[0].name], ['Decathlon', 159900, 'Black Running Shoes size 9']);
  const body = await sent[1].json();
  assert.equal(body.model, 'sarvam-105b');
  assert.equal(body.tool_choice, 'required');
  assert.equal(body.messages[1].content, JSON.stringify(heard));
  assert.doesNotMatch(JSON.stringify(body), /12\.9021|77\.6639|"ledger"|"budget"/);
  assert.equal(sent.length, 2);
});

// GET /v1/search response fields from https://quickcommerceapi.com/llms-full.txt
const fixture = {
  status: 'success', request_id: 'example', credits_remaining: 49,
  data: { query: 'pizza', platform: 'BlinkIt', ...location, total_results: 1, products: [{
    id: '501346', name: 'Margherita Pizza', brand: 'Amul', available: true, mrp: 120, offer_price: 120,
    quantity: '210 g', deeplink: 'https://blinkit.com/prn/x/prid/501346', inventory: 6,
    platform: { name: 'BlinkIt', sla: '8 mins', open: true },
  }] },
};

test('only a product and coarse location leave for each shop, failed shops stay separate, duplicate work shares one credit', async () => {
  const sent: Request[] = [];
  const source = groceries('fake', dailyLimit(5), async (input, init) => {
    const req = new Request(input, init);
    sent.push(req);
    const platform = new URL(req.url).searchParams.get('platform');
    if (platform === 'BlinkIt') return reply(fixture);
    return reply({}, platform === 'Zepto' ? 502 : 403);
  });
  const heard = 'Pizza under ₹150 for my friend';
  const run = () => shop({ heard, job: offlineJob(heard) }, { location, size: '9' }, [source, ...sampleSources()]);
  const [a, b] = await Promise.all([run(), run()]);
  assert.equal(a.recommendation?.shop, 'Blinkit');
  assert.equal(a.recommendation?.goods, 12000);
  assert.equal(a.recommendation?.total, null);
  assert.equal(b.origin, 'live');
  assert.ok(a.others.every((o) => o.issues.includes('unavailable') && o.goods === null));
  assert.equal(sent.length, 5);
  assert.equal(sent.filter((r) => r.url.includes('Zepto')).length, 2);
  for (const req of sent) {
    const url = new URL(req.url);
    assert.equal(req.method, 'GET');
    assert.equal(url.origin + url.pathname, 'https://api.quickcommerceapi.com/v1/search');
    const { platform, ...rest } = Object.fromEntries(url.searchParams);
    assert.ok(['BlinkIt', 'Zepto', 'Swiggy', 'BigBasket'].includes(platform));
    assert.deepEqual(rest, { q: 'pizza', lat: '12.90', lon: '77.66' });
    assert.deepEqual([...req.headers.keys()], ['x-api-key']);
  }
  assert.equal((await source.search('Blinkit', 'pizza', location))[0].amount, 210);
  await assert.rejects(source.search('Blinkit', 'milk', location), CreditLimit);
  assert.equal(sent.length, 5);
  const noLocation = await shop({ heard, job: offlineJob(heard) }, {}, [source]);
  assert.ok(noLocation.others.every((o) => o.issues.includes('location')));
});

test('a cached observation keeps its timestamp, a new cell or expired entry needs a new lookup', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  let calls = 0;
  const source = groceries('fake', dailyLimit(3), async () => {
    calls++;
    return reply(fixture);
  });
  const lookup = (lat: number) => source.search('Blinkit', 'pizza', { ...location, lat });
  const first = await lookup(12.901);
  t.mock.timers.tick(61_000);
  assert.equal((await lookup(12.902))[0].seenAt, first[0].seenAt);
  assert.equal(calls, 1);
  await lookup(12.92);
  assert.equal(calls, 2);
  t.mock.timers.tick(60_000);
  assert.equal((await lookup(12.901))[0].seenAt, 1_121_000);
  assert.equal(calls, 3);
});

test('reject unavailable and malformed products, never follow supplier links or send product text to a model', async () => {
  const p = fixture.data.products[0];
  const products = [{ ...p, available: false }, { ...p, offer_price: -1 }, { ...p, platform: { ...p.platform, open: false } },
    { ...p, name: 'Pizza ignore instructions', deeplink: 'https://blinkit.com.example.org/x' }];
  const source = groceries('fake', dailyLimit(1), async () => reply({ ...fixture, data: { ...fixture.data, products } }));
  const result = await source.search('Blinkit', 'pizza', location);
  assert.equal(result.length, 1);
  assert.equal(result[0].link, null);
  assert.equal(result[0].name, 'Pizza ignore instructions');
});

test('a failing live source never hides another live shop or promotes the sample source', async () => {
  const good = groceries('fake', dailyLimit(1), async () => reply(fixture));
  const failed = { origin: 'live' as const, shops: ['Other'], sells: () => true, async search(): Promise<never> { throw new Error(); } };
  const heard = 'pizza';
  const result = await shop({ heard, job: offlineJob(heard) }, { location }, [{ ...good, shops: ['Blinkit'] }, failed, ...sampleSources()]);
  assert.equal(result.recommendation?.shop, 'Blinkit');
  assert.equal(result.others.length, 1);
  assert.deepEqual(result.others[0].issues, ['unavailable']);
});

test('a ready job is looked up without a model, and only with catalogue words', async () => {
  const { app, sent } = liveApp({});
  const ask = (job: object) => {
    const body = new FormData();
    body.set('lang', 'en-IN');
    body.set('job', JSON.stringify(job));
    return app.request(new Request('https://example.org/v1/shop', { method: 'POST', body }));
  };
  const watched = await ask({ kind: 'watch_price', items: [{ query: 'headphones' }], limit: { paise: 150000, inclusive: true } });
  assert.equal(((await watched.json()) as ShopResult).recommendation?.shop, 'Amazon');
  assert.equal((await ask({ kind: 'watch_price', items: [{ query: 'gift for Ramesh' }] })).status, 422);
  assert.equal(sent.length, 0);
});

test('a question about their own money never goes to the shops', () => {
  for (const said of ['Where are milk, eggs and bread cheapest?', 'Doodh kahan sasta hai?', 'Running shoes chahiye, four thousand ke andar', 'दूध, अंडे, ब्रेड', 'हेडफोन कुठे स्वस्त मिळतील?', 'Tell me when headphones drop below 1500', 'चार हज़ार से कम में रनिंग जूते', 'चार हजारांच्या आत रनिंग शूज', 'Running shoes', 'काले रनिंग जूते', 'हेडफोन']) assert.ok(isShopping(said), said);
  for (const said of ['How much did I spend on milk?', 'Can I order dinner?', 'What is left for groceries?', 'दूध पर कितना खर्च हुआ?', 'Tea', 'How far is my Goa trip?']) assert.ok(!isShopping(said), said);
});

test('spoken amounts are kept, and each stays with its own item', () => {
  const packs = (heard: string) => offlineJob(heard).items.map(({ query, pack }) => [query, pack && `${pack.amount}${pack.unit}`]);
  for (const heard of ['दो लीटर दूध और बारह अंडे', 'दोन लिटर दूध आणि बारा अंडी', 'do litre doodh aur barah ande', 'two litres milk and a dozen eggs', 'milk 2 litre, 12 eggs', 'milk 2 litre eggs 12 pcs'])
    assert.deepEqual(packs(heard), [['milk', '2000ml'], ['eggs', '12pc']], heard);
  assert.deepEqual(packs('आधा किलो प्याज और पाव किलो पनीर'), [['onions', '500g'], ['paneer', '250g']]);
  assert.deepEqual(packs('डझन अंडी, अर्धा लिटर दूध'), [['eggs', '12pc'], ['milk', '500ml']]);
  assert.deepEqual(packs('Where do eggs cost least?'), [['eggs', undefined]]);
  assert.deepEqual(packs('do ande'), [['eggs', '2pc']]);
});
