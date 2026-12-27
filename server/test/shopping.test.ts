import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { ShopEvent, ShopJob, ShopResult } from '../../app/src/core/shopping.ts';
import { clip, liveApp, makeApp, reply } from './helpers.ts';
import { dailyLimit } from '../src/limit.ts';
import { readSettings } from '../src/settings.ts';
import { shop, sources } from '../src/shopping/index.ts';
import { openShops } from '../src/shopping/open.ts';
import { fairPrices } from '../src/shopping/official.ts';
import { readShelf } from '../src/shopping/shelf.ts';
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
  assert.equal(sources(readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fake', FAIR_PRICES: 'off', OPEN_SHOPS_DAILY_LIMIT: '0' }), () => true)[0].origin, 'sample');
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

// Response fields from https://serpapi.com/flipkart-search-api and https://serpapi.com/amazon-search-api. Products are invented.
const shoe = {
  position: 1, product_id: 'SHOGHKSAVG8XQHKZ', title: 'Smashic Running Shoes For Men', brand: 'PUMA', subtitle: 'Black , 9', size: '9',
  link: 'https://www.flipkart.com/puma-smashic/p/itm9773001e4cc02?pid=SHOGHKSAVG8XQHKZ&lid=LST', link_clean: 'https://www.flipkart.com/puma-smashic/p/itm9773001e4cc02?pid=SHOGHKSAVG8XQHKZ',
  price: '₹1,710', extracted_price: 1710, old_price: '₹4,499', extracted_old_price: 4499, highlights: ['Colour: Black'],
};
const flipkart = { search_metadata: { status: 'Success', created_at: '2026-12-27 12:00:00 UTC' }, organic_results: [shoe, { ...shoe, subtitle: 'White , 7', size: '7', extracted_price: 900 }] };
const headphones = {
  position: 1, asin: 'B073CVZ9GZ', title: 'boAt Rockerz 450 Bluetooth On Ear Headphones with Mic, 15 Hours Playback', link: 'https://www.amazon.in/sspa/click?x=1',
  link_clean: 'https://www.amazon.in/dp/B073CVZ9GZ/', price: '₹1,499', extracted_price: 1499, old_price: '₹3,990', extracted_old_price: 3990,
};
const amazon = (...products: object[]) => ({ search_metadata: { status: 'Success', created_at: '2026-12-27 12:00:00 UTC' }, organic_results: products });

const fromStores = (t: test.TestContext, answer: (url: URL) => Response, limits: Record<string, string> = {}) => {
  const sent: URL[] = [];
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    assert.equal(request.method, 'GET');
    sent.push(new URL(request.url));
    return answer(sent.at(-1)!);
  });
  const registry = sources(readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fake', FAIR_PRICES: 'off', OPEN_SHOPS_DAILY_LIMIT: '0', SERPAPI_API_KEY: 'store-key', ...limits }), () => true);
  return { sent, find: (heard: string, facts = {}) => shop({ heard, job: offlineJob(heard) }, { location, ...facts }, registry) };
};

test('shoes are looked up at Amazon and Flipkart in the right size and colour, with no location sent', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-27T12:10:00Z') });
  const { sent, find } = fromStores(t, (url) => reply(url.searchParams.get('engine') === 'flipkart' ? flipkart
    : amazon({ ...headphones, title: 'Campus Mens North Running Shoes Black - 9 UK/India', price: '₹1,899', extracted_price: 1899 })));
  const result = await find('Black running shoes under ₹4,000', { size: '9' });
  assert.deepEqual(sent.map((url) => url.origin + url.pathname), Array(2).fill('https://serpapi.com/search.json'));
  assert.deepEqual(sent.map((url) => Object.fromEntries(url.searchParams)), [
    { engine: 'amazon', amazon_domain: 'amazon.in', language: 'en_IN', k: 'black running shoes size 9', api_key: 'store-key' },
    { engine: 'flipkart', q: 'black running shoes size 9', api_key: 'store-key' },
  ]);
  const best = result.recommendation!;
  assert.deepEqual([result.origin, best.shop, best.goods, best.total], ['live', 'Flipkart', 171000, null]);
  const [line] = best.lines;
  assert.deepEqual([line.name, line.mrp, line.link, line.ageSeconds], ['Smashic Running Shoes For Men, Black, size 9', 449900, shoe.link_clean, 600]);
  // A different shoe is never set beside this one as if it were the same.
  assert.deepEqual(result.others.map((o) => [o.shop, o.goods, o.issues]), [['Amazon', null, []]]);
  const amazonOnly = await sources(readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fake', FAIR_PRICES: 'off', OPEN_SHOPS_DAILY_LIMIT: '0', SERPAPI_API_KEY: 'store-key' }), () => true)[0].search('Amazon', 'running shoes');
  assert.equal(amazonOnly[0].name, 'Campus Mens North Running Shoes Black - UK 9/India');
});

test('accessories, used items, other currencies and things that cannot be bought never win on price', async (t) => {
  const junk = [
    { title: 'Hard Shell Case for Headphones' }, { title: 'Sony Headphones (Renewed)' }, { title: 'Imported Headphones', price: '$9.00' },
    { title: 'Coming Headphones', availability: 'Coming Soon' }, { title: 'No Price Headphones', price: undefined, extracted_price: undefined },
  ].map((p) => ({ ...headphones, extracted_price: 99, ...p }));
  const { find } = fromStores(t, (url) => reply(url.searchParams.get('engine') === 'amazon'
    ? amazon(...junk, { ...headphones, link_clean: 'https://amazon.in.example.org/x' }) : { search_metadata: {}, error: 'No results for this query.' }));
  const result = await find('Headphones under ₹2,000');
  assert.deepEqual([result.recommendation?.shop, result.recommendation?.goods, result.recommendation?.lines[0].link], ['Amazon', 149900, null]);
  assert.deepEqual(result.others.map((o) => [o.shop, o.goods, o.issues]), [['Flipkart', null, []]]);
});

test('each key turns on only its own shops, has its own daily limit, and never brings back samples', async (t) => {
  const { sent, find } = fromStores(t, () => reply({ error: 'Your account has run out of searches.' }, 429), { SERPAPI_DAILY_LIMIT: '3' });
  const failed = await find('headphones');
  assert.deepEqual(failed.others.map((o) => [o.shop, o.issues]), [['Amazon', ['unavailable']], ['Flipkart', ['unavailable']]]);
  assert.deepEqual((await find('earbuds')).others.map((o) => o.issues), [['unavailable'], ['credit_limit']]);
  assert.equal(sent.length, 3);
  const milk = await find('milk price');
  assert.deepEqual([milk.origin, milk.recommendation, milk.others], ['live', null, []]);
  const both = sources(readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fake', FAIR_PRICES: 'off', OPEN_SHOPS_DAILY_LIMIT: '0', SERPAPI_API_KEY: 'a', QUICKCOMMERCE_API_KEY: 'b' }), () => true);
  assert.deepEqual(both.map((s) => [s.origin, s.sells('milk'), s.sells('shoes')]), [['live', true, false], ['live', false, true]]);
  assert.ok(sources(readSettings({ SERPAPI_API_KEY: 'a', QUICKCOMMERCE_API_KEY: 'b' }), () => true).every((s) => s.origin === 'sample'));
});

// Cut from the page as it answered on 27 December 2026.
const officialPage = readFileSync(new URL('./fixtures/official-prices.html', import.meta.url), 'utf8');

type Found = { title: string; rating: unknown; variants: Record<string, any>[] };
const shoeSearch: { result: { structuredContent: { products: Found[] } } } = JSON.parse(readFileSync(new URL('./fixtures/shop-search-shoes.json', import.meta.url), 'utf8'));
const openOnly = { SARVAM_MODE: 'live', SARVAM_API_KEY: 'fake', FAIR_PRICES: 'off' };
const nineUnder4000: ShopJob = { kind: 'find_product', items: [{ query: 'running shoes', size: '9' }], limit: { paise: 400000, inclusive: true } };

test('with no key, brands own shops answer live, each once, in the right size, and none is called the cheapest', async (t) => {
  const asked = t.mock.method(globalThis, 'fetch', async () => Response.json(shoeSearch));
  const events: ShopEvent[] = [];
  const registry = sources(readSettings(openOnly), () => true);
  const result = await shop({ heard: 'my name is Asha, running shoes', job: nineUnder4000 }, {}, registry, (e) => events.push(e));
  const offers = [result.recommendation!, ...result.others];
  assert.equal(result.origin, 'live');
  assert.deepEqual(offers.map((o) => o.shop).sort(), ['Bersache', 'Campus Shoes', 'Liberty Shoes']);
  assert.equal(offers.find((o) => o.shop === 'Campus Shoes')!.goods, 79900);
  assert.ok(offers.every((o) => o.lines.every((l) => l.origin === 'live' && l.link?.startsWith('https://') && !/cart|checkout/.test(l.link) && / size 9$/.test(l.name))));
  assert.equal(result.reason.comparableShops, 1);
  assert.deepEqual(events.at(-1), { type: 'result', result });
  assert.equal(events.filter((e) => e.type === 'result').length, 1);
  assert.equal(asked.mock.callCount(), 1);
  const [url, init] = asked.mock.calls[0].arguments as unknown as [URL, RequestInit];
  const sent = JSON.parse(String(init.body));
  assert.equal(String(url), 'https://mcp.shop.com/');
  assert.equal(sent.params.name, 'search_catalog');
  assert.deepEqual(sent.params.arguments.catalog.context, { address_country: 'IN', currency: 'INR' });
  assert.equal(sent.params.arguments.catalog.filters.price.max, 400000);
  assert.doesNotMatch(String(init.body), /Asha/);
});

test('a wrong size, price, currency, seller link or a used, missing or bundled product is never offered', async () => {
  const one = shoeSearch.result.structuredContent.products.find((p) => p.variants[0].seller.name === 'Liberty Shoes')!;
  const search = async (change: (p: Found, v: Record<string, any>) => void) => {
    const p = structuredClone(one);
    change(p, p.variants[0]);
    return openShops(() => true, async () => Response.json({ result: { structuredContent: { products: [p] } } })).search(nineUnder4000.items[0], nineUnder4000.limit);
  };
  const size = (label: string) => search((_, v) => { v.options = [{ name: 'Size', label }]; });
  assert.equal((await search(() => {})).length, 1);
  for (const label of ['9', 'UK 9', 'UK9', '9 UK', '9/43']) assert.equal((await size(label)).length, 1, label);
  for (const label of ['US 9', 'EU 43', '8', '9.5', '43']) assert.equal((await size(label)).length, 0, label);
  assert.equal((await search((_, v) => { v.price.currency = 'USD'; })).length, 0);
  assert.equal((await search((_, v) => { v.availability.available = false; })).length, 0);
  assert.equal((await search((_, v) => { v.url = 'https://elsewhere.example/shoes'; })).length, 0);
  assert.equal((await search((p) => { p.rating = null; })).length, 0);
  for (const title of ['Refurbished running shoes', 'Running shoes laces', 'Running shoes, pack of 2', 'Kids running shoes']) assert.equal((await search((p) => { p.title = title; })).length, 0, title);
  assert.equal((await search((_, v) => { delete v.fulfillment; }))[0].fees, null);
});

test('when the open search fails nothing invented takes its place, and the limit is checked again here', async (t) => {
  const answers = [() => Response.json({ result: { isError: true, content: [] } }), () => Response.json({ result: { structuredContent: { products: [] } } }), () => Response.json(shoeSearch)];
  const asked = t.mock.method(globalThis, 'fetch', async () => answers.shift()!());
  const find = (paise = 400000, env = {}) => shop({ heard: '', job: { ...nineUnder4000, limit: { paise, inclusive: true } } }, {}, sources(readSettings({ ...openOnly, ...env }), () => true));
  const failed = await find();
  assert.deepEqual([failed.origin, failed.recommendation, failed.others[0].issues], ['live', null, ['unavailable']]);
  const none = await find();
  assert.deepEqual([none.origin, none.recommendation, none.missing], ['live', null, ['running shoes']]);
  const dear = await find(50000);
  assert.equal(dear.recommendation, null);
  assert.ok(dear.others.length === 3 && dear.others.every((o) => o.overLimit));
  assert.equal((await find(400000, { OPEN_SHOPS_DAILY_LIMIT: '0' })).origin, 'sample');
  assert.equal(asked.mock.callCount(), 3);
});

test('the official price of the day sits beside the offers, and nobody waits for it', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-27T12:30:00Z') });
  let answer = (_: Response) => {};
  const asked = t.mock.method(globalThis, 'fetch', () => new Promise<Response>((resolve) => { answer = resolve; }));
  const registry = sources(readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fake', OPEN_SHOPS_DAILY_LIMIT: '0' }), () => true);
  const events: ShopEvent[] = [];
  const find = (heard: string) => shop({ heard, job: offlineJob(heard) }, {}, registry, (e) => events.push(e));
  assert.equal((await find('milk price')).fair, undefined);
  answer(new Response(officialPage));
  await new Promise((resolve) => setImmediate(resolve));
  const result = await find('milk, eggs, toor dal and bread');
  assert.deepEqual(result.fair?.map((f) => [f.query, f.price, f.amount, f.unit]), [['milk', 6233, 1000, 'ml'], ['eggs', 8712, 12, 'pc'], ['toor dal', 13639, 1000, 'g']]);
  assert.deepEqual([result.fair![0].place, result.fair![0].date, result.fair![0].provisional], ['All India', '2026-12-27', true]);
  assert.ok([result.recommendation, ...result.others].every((o) => o?.lines.every((l) => l.origin === 'sample')));
  assert.deepEqual(events.at(-1), { type: 'result', result });
  for (const other of ['running shoes', 'basmati rice price', 'brown sugar price', 'dal price']) assert.equal((await find(other)).fair, undefined, other);
  assert.equal(asked.mock.callCount(), 1);
  assert.equal(asked.mock.calls[0].arguments[0], 'https://fcainfoweb.nic.in/Reports/DB/DBprices.aspx');
});

test('official prices are read again on a new day, retried hourly at most, and dropped after three days', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-27T12:30:00Z') });
  t.mock.method(console, 'warn', () => {});
  const answers = [new Response(officialPage), new Response('<html>Maintenance</html>'), new Response('', { status: 503 })];
  let calls = 0;
  const prices = fairPrices(async () => answers[Math.min(calls++, 2)].clone());
  const milk = [{ query: 'milk' }];
  const after = async (hours: number) => {
    t.mock.timers.tick(hours * 3_600_000);
    await prices.warm();
    return [calls, prices.find(milk).length];
  };
  assert.deepEqual(await after(0), [1, 1]);
  assert.deepEqual(await after(5), [1, 1]);
  assert.deepEqual(await after(2), [2, 1]);
  assert.deepEqual(await after(0.5), [2, 1]);
  assert.deepEqual(await after(24), [3, 1]);
  assert.deepEqual(await after(72), [4, 0]);
});

test('the shelf reader joins the pieces of a page and keeps only what can be bought in a clear pack', () => {
  const sku = (name: string, sale: string, mrp: string, buyable = 'true') => ({ name, priceSALE: sale, priceMRP: mrp, buyable });
  const data = '7:{"plpData":{"products":' + JSON.stringify([
    { manufacturer: 'Amul', sKUs: [sku('Amul Taaza Toned Milk : 1 L', '77.00', '80.00'), sku('Amul Taaza Toned Milk : 1 L x 12 U', '921.00', '960.00')] },
    { manufacturer: 'Amul', sKUs: [sku('Amul "Gold" [new] : 500 ml', '40.00', '43.00', 'false'), sku('Amul Butter : 100 g', '65.00', '66.00')] },
  ]) + ',"oosProducts":[]}}';
  const page = [data.slice(0, 90), data.slice(90)].map((piece) => `<script>self.__next_f.push([1,${JSON.stringify(piece)}])</script>`).join('');
  assert.deepEqual(readShelf(page), [
    { brand: 'Amul', name: 'Amul Taaza Toned Milk', amount: 1000, unit: 'ml', price: 7700, mrp: 8000 },
    { brand: 'Amul', name: 'Amul Butter', amount: 100, unit: 'g', price: 6500, mrp: 6600 },
  ]);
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
