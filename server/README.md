# SpendIQ server

Understands speech, uploads and the names of shops the phone could not place. It is the only place that holds the Sarvam key.
It keeps usage counters and a short-lived cache of public product results, with no logins or logs of what people said or sent. It never sees the ledger. A line to be
read aloud can include an amount, such as what's left this month. For advice it gets a sheet that has no names, dates or rupees in it.

It imports the parser and types straight from `../app/src`, so the app and the server always agree. It runs on Node and on
Cloudflare Workers with Node compatibility for constant-time token comparison.

## Run

Needs Node 22.13 or newer. The Cloudflare commands need 22.19.

```sh
npm install
npm run dev         # http://localhost:8787, mock mode, no key needed
npm test
npm run typecheck
npm run worker      # the same server in Cloudflare's local runtime
```

For real calls, copy `.env.example` to `.env`, set `SARVAM_MODE=live` and `SARVAM_API_KEY`, then run `npm run smoke`.
It calls each Sarvam product once with made-up input, and prints pass or fail with timings. It costs less than ₹1.50.

## Endpoints

`lang` is `en-IN`, `hi-IN` or `mr-IN`. `categories` is a JSON list of `{id, name}`.

| Endpoint | Send | Returns | Sarvam products in live mode |
|---|---|---|---|
| `POST /v1/purchase` | form: `audio` or `text`, `lang`, `categories` | `{item, amount, categoryId, heard, confident}` | Dictate with `output_rules` for audio, `sarvam-105b` with a JSON schema for text, `sarvam-prism` when the category is unclear |
| `POST /v1/ask` | same form plus optional `last` as JSON | `{heard, screen, route, more}` | `saaras:v4` for audio, then one `sarvam-105b` request |
| `GET /v1/listen` (WebSocket, Node only) | optional `?lang=hi-IN`, binary PCM frames | partial and final transcripts | realtime `saaras:v4` |
| `POST /v1/answer` | form: `audio` or `text`, `lang`, `asked` | `{heard, answer}` | `saaras:v4` for audio, then `sarvam-105b` with a JSON schema |
| `POST /v1/places` | JSON `{names: string[]}` | `{places: [{said, name, kind}]}` | One `sarvam-105b` call with a [strict JSON schema](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2.md) |
| `POST /v1/advise` | JSON: a `Sheet` from [`forAI.ts`](../app/src/brain/forAI.ts) | `{ways: [{way, say}]}` | One `sarvam-105b` call with a strict JSON schema |
| `POST /v1/shop` | form with `lang`, `text` or `audio`, optional `facts` JSON | `ShopResult` or newline-delimited `ShopEvent` | `saaras:v4` for audio, then `sarvam-105b` with tools |
| `POST /v1/speak` | JSON: `{text, lang}` | MP3 as it is generated, or `204` to use the phone's voice | `bulbul:v4-flash`, HTTP streaming |
| `POST /v1/documents` | form: `file`, `kind`, `categories` | `{spends}`, plus `partial: true` if some pages were unreadable | Document AI Extract, then `sarvam-prism` for categories |
| `GET /health` | | `{ok, mode}` | |

`kind` is `statement`, `upi_lite` or `receipt`. `asked` is `goal` or `money`. Errors are `{error, retryable}`, and `error` is safe to show to the user.

- `amount` is 0 when the user said no price. The server drops a price the model can't back with words the user said.
- `confident: false` means the app should ask which category it is.
- `/v1/ask` returns a [Screen](../app/src/core/screen.ts) with one to three looks in spoken order. The phone computes
  totals, splits, comparisons with last month and payment lists. Other questions use the existing routes. Older apps
  still get `route` and `more`, with plans and actions first. These fields cannot express all spending filters.
- For follow-ups, send the previous `screen` as `last`, never a drawn answer. The server checks its exact shape,
  budget ids, dates, limits and allowed fields before reserving a unit. The model gets the words, available budget
  names and that screen with budget names in place of ids. A screen can include a shop or amount the person said.
  The server has no previous transcript to verify its origin. New filters must match their words or be carried over
  from that screen. New payments and moves must have an amount in this turn. No conversation is stored.
- `answer` has the shape of [`ModelAnswer`](../app/src/core/aboutAnswer.ts), where 0 or an empty string means it wasn't said.
  It is `null` in mock mode or when the model fails, and the app reads `heard` with its own offline reader. The app
  also drops amounts that weren't said and works out the dates.
- `/v1/places` accepts 1 to 40 names of up to 60 characters each. It sends distinct names as data, with no amounts,
  dates, budgets, references or bank messages. Both the app and server screen for payment details and likely personal names.
  This is a heuristic. An unfamiliar personal name may still look like a business. The server does not log or store the names.
  `said` is the exact input. `name` is a readable version of up to 40 characters. The server drops unrecognised kinds,
  people, cash, unrelated names, duplicate replies and uncertain results. A failed call or unreadable reply returns an error.
  One live batch costs one unit, has a 16-second deadline and does not retry. Mock mode only recognises sample shops.
- `/v1/advise` picks which ways to save to start with, at most three, and writes a tip for each. The phone works the ways out
  and sends a sheet made only of fixed words: a shop is `food_app_1`, an amount is `amount_3` with its rough percent of the
  month's budget, and the time is early, middle or late in the month. `src/advise.ts` refuses a body with any other word,
  field or number, so a name or a rupee amount can't be sent even by mistake. The model answers with those tags in curly
  brackets. The server drops a tip that holds a digit, an amount in words, a link, a known shop's name or a tag that belongs
  to another way, and the phone checks again before it writes the real names in. One call costs one unit, has 16 seconds and
  does not retry. The server does not log or store the sheet or the reply. Mock mode answers in set sentences and says
  `sample: true`, which the app shows only in the sample month.
- `/v1/ask` and `/v1/answer` have 10 seconds to hear and 16 in all, including retries. The app waits 21.
- A spoken purchase has 6.5 seconds for Sarvam calls, including retries. Dictate gets up to 3.5 seconds.
  A retryable failure leaves time for transcription and local parsing unless the service asks us to wait too long.
- The app asks `/v1/speak` for the first sentence and the rest at the same time, so a spoken answer usually counts as two
  requests against the limits below.
- For purchases and questions, the offline parser can still answer when the model fails and there is text to read.
- Spends are debits only. `needsReview` marks a row with a doubtful date, amount, payee or category.
- Limits: 30 second clips, 10 MB files, 15 PDF pages, PDF, PNG or JPEG. Locked PDFs are refused with a way to fix them.

## Live transcription on Node

Open `wss://your-host/v1/listen?lang=mr-IN` with the same bearer header as Ask. The language defaults to `auto`.
WebSocket upgrades use GET. Plain POST returns 426. Mock mode and Workers return 503 on upgrade, so use recorded
audio there. React Native can send the bearer header. Browser WebSockets cannot set it.

1. After `coach.listen(lang, events)` signals `ready`, send raw mono signed 16-bit little-endian PCM at 16 kHz
   in binary messages. About 3,200 bytes per message is 100 ms. The maximum is 16,000 bytes.
2. Replace interim words on `{"event":"transcript.partial","text":"…"}`. Keep each `transcript.final` once.
3. Send `{"event":"end"}` through `end()` and wait for a normal close. The server drains finals until
   `session.end`. Use `cancel()` to abandon the stream. An incomplete close should fall back to recorded Ask.

The relay uses [realtime Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws),
fast partials and automatic speech detection. It forwards no provider metadata or errors. One connection costs
one unit, shares the minute and daily limits, and ends at 30 seconds or 960,000 audio bytes. The subscription
key stays in the upstream handshake. No audio or transcript is logged.

## Does it understand people?

`evals/cases.ts` has 78 sentences in English, Hindi, Marathi and Hinglish, each with the routes it should give. Some hold
two or three requests. `evals/screens.ts` adds 44 exact screens, including follow-ups with a fixed previous screen
so one missed question cannot spoil the next. The score checks the order, filters and breakdown of every look.

```sh
npm run eval                 # the offline reader, which is also the fallback. No key, no network
npm run eval -- --live       # Sarvam, three times each: accuracy, times and reasoning_tokens
npm run eval -- --live --thinking=low
npm run eval -- --live --model=sarvam-105b-conversations
```

A live run sends 366 short requests over about eight minutes. It reports exact screen accuracy separately,
counts offline rescues as misses and reports median and 95th percentile latency plus reasoning tokens.

Ask extends the existing 13 tools with splits, comparisons and lists. [Chat Completions](https://docs.sarvam.ai/api/token-factory/chat-completions)
allows multiple tool calls in one response. Separate tools let us reuse the checks for plans, payments and moves
and keep irrelevant fields out of each look. A strict JSON schema would still need the same checks against what
was said. The model may miss a look, which the evaluation counts. We explicitly disable 105B reasoning with
`reasoning_effort: null` to keep the response budget for tool arguments. Ask never retries the model call.
A timeout, missing calls or unusable answer goes through the phone's offline reader.

## Merchant evaluation

`npm run eval -- --places` checks the phone rules on 20 invented joined names. Sixteen describe businesses and four
give too little information. `npm run eval -- --places --live` sends only eligible leftovers to Sarvam in one call.
The scores separate correct kinds, exact display names with the right kind, and correct omissions. Only totals are printed.

## Shopping

Send only the relevant fields from this example as the JSON string in `facts`. Round the location to two decimal
places on the phone. Leave out categories, budgets, account details, addresses and unrelated preferences.

```json
{"usualPacks":{"milk":{"amount":1000,"unit":"ml"},"eggs":{"amount":6,"unit":"pc"},"bread":{"amount":400,"unit":"g"}},"location":{"lat":12.90,"lon":77.66},"size":"9"}
```

The exact [shared types](../app/src/core/shopping.ts) use integer paise and Unix milliseconds. With
`Accept: application/x-ndjson` the response has one `job`, a `shop` event per finished shop and one final `result`.
The default response is the result alone. Send `job`, a `ShopJob` as JSON, in place of the words to look up a job the app
already understood. That uses no model. `assumedPack` marks a suggested basket pack when neither speech nor the
phone provided one. `watch_price` is a typed request and a current lookup. The server never schedules alerts or orders.

Mock mode, or live mode with no shopping key, gives invented prices marked `sample`. Mock audio uses the demo basket.
In live mode only the person's words go to Sarvam for planning. Each key then turns on its own shops:

| Key | Shops | What each search sends |
|---|---|---|
| `QUICKCOMMERCE_API_KEY` | Groceries at Blinkit, Zepto, Instamart and BigBasket, by [QuickCommerceAPI](https://quickcommerceapi.com/llms-full.txt) | Shop, catalogue term, location rounded to two decimals |
| `SERPAPI_API_KEY` | Everything else at [Amazon.in](https://serpapi.com/amazon-search-api) and [Flipkart](https://serpapi.com/flipkart-search-api), by SerpApi | Shop, catalogue term, colour, size. No location |

One key is enough to end samples everywhere, so set both. With only one, the other kind of product finds no shops. Live
searches of either kind need a location, and the app sends none today, so set `SHOP_LOCATION` too. A missing location,
exhausted credits or failed live searches leave gaps. Never fill those gaps with samples. Live prices exclude
fees and coupons. A null fee means the final bill is unknown. Check `reason.feesCouldChangeWinner` before claiming savings.

SerpApi results leave out used items and accessories such as "case for headphones". Flipkart gives the size and colour on
sale. Amazon only has them when the seller put them in the title, so it often finds nothing for one shoe size. SerpApi can answer from its
own cache of up to an hour, and `seenAt` is when the price was really read.

A search has nine seconds, including at most one retry after a server or connection error. QuickCommerceAPI's
[status page](https://api.quickcommerceapi.com/v1/status) shows typical grocery searches taking 3.5 to 4.7 seconds. One attempt per shop and product counts
against that key's daily limit and `DAILY_LIMIT`. Three products at four shops use 12 units before retries, and one product at
Amazon and Flipkart uses two.
Repeated lookups share the same in-flight request and cached result for two minutes in one server instance.
The shopping counters are per process or Worker isolate and reset on restart. The shared `DAILY_LIMIT` below
also bounds shopping across Worker locations. All counters roll over at 5:30 AM IST.

### Free prices

Live mode has two free sources that need no key.

**Brands' own shops** (`src/shopping/open.ts`), through Shopify's public [product search](https://shop.dev/docs/search). It answers
one item at a time: shoes, shirt, backpack, headphones, earbuds, and coffee, tea and biscuits when there is no grocery key. On
27 December 2026 ten searches took 0.5 to 1.4 seconds, and 14 of 14 prices matched the seller's own page.

- The server can call only `search_catalog`. The same address has cart and checkout tools, and their names aren't in the code.
- It sends the item, size, colour, price limit and country. It never sends the person's words, name or location.
- A product is kept only when it is in stock, in rupees, in the exact size, rated 3.5 or more by at least 10 people, and linked to
  the seller's own site. At most two are kept for each of five sellers. An unknown delivery fee stays unknown.
- Every seller has different products, so `comparableShops` is 1 and the app never calls one the cheapest. If the search fails, the
  answer says so and no sample takes its place.
- Phones and daily groceries are left out: phones bring back toys and covers, and milk comes from dairies in other cities.
- Shopify's docs say this search needs no account. Its [API terms](https://www.shopify.com/legal/api-terms) ask developers to
  register as a partner, and forbid collecting or storing its catalogue. Showing a few results is fine for a demo. Before a public
  launch, register (it is free) and ask Shopify. Don't put these prices into a price history.

**A usual price for staples** (`src/shopping/official.ts`): the Department of Consumer Affairs'
[daily average retail prices](https://fcainfoweb.nic.in/Reports/DB/DBprices.aspx). For milk, atta, rice, toor and moong dal, sugar,
salt, sunflower oil, butter, eggs, onions, potatoes, tomatoes and bananas, the result gains `fair`:

```json
{"query":"milk","price":6233,"amount":1000,"unit":"ml","place":"All India","date":"2026-12-27","provisional":true,"readAt":1798374600000,"source":"https://fcainfoweb.nic.in/Reports/DB/DBprices.aspx"}
```

- It is an average across India, not a shop, a city or a brand. Show it as "today's government average" only when `date` is
  today, else with its date. Weekend figures are provisional. Never set it against a `sample` price or call a shop cheap because of it alone.
- The page takes about 24 seconds, so the server reads it when it starts and once a new day begins, and tries at most hourly.
  Nobody waits: until it has been read, `fair` is missing. After three days without a new page it is dropped.
- On Cloudflare Workers a read that outlasts its request is cut off, so expect this line only when the server runs on Node.
- The department's website policy asks for its permission to reproduce content. Write to it before a public launch.

No other shop is switched on. Checked on 27 December 2026 with plain requests, following each robots.txt:

| Shop | Answer |
|---|---|
| DMart Ready | Good data in under a second, but for one Mumbai store, and its terms could not be read. Testing only |
| StarQuik, boAt | Good data, but their terms forbid collecting prices or using robots. Not used |
| Decathlon, Campus, Neeman's, Noise | Prices are live, but each sells its own brands, so there is no second seller to compare |
| Vijay Sales | Price on the product page, about 3 seconds, too few models shared with another open shop |
| JioMart, Licious, Country Delight, Milkbasket, Tata CLiQ, Spencer's, Nature's Basket, Amul | No price in the page |
| Croma, Reliance Digital, Nykaa, AJIO, Meesho, Zepto | Refused or challenged. Left alone |

`src/shopping/shelf.ts` prints today's DMart shelf to keep sample prices realistic. The server never imports it:
`SHELF_TEST=1 node --experimental-strip-types src/shopping/shelf.ts milk atta`.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `SARVAM_MODE` | `mock` | `mock` is offline and always gives the same answer. `live` calls Sarvam |
| `SARVAM_API_KEY` | | Needed in live mode |
| `QUICKCOMMERCE_API_KEY` | | Server only. Turns on live grocery prices in live mode |
| `QUICKCOMMERCE_DAILY_LIMIT` | `48` | Grocery searches per instance per day. Zero blocks them |
| `SERPAPI_API_KEY` | | Server only. Turns on live Amazon.in and Flipkart prices in live mode |
| `SERPAPI_DAILY_LIMIT` | `40` | Amazon.in and Flipkart searches per instance per day. The free plan has 250 a month |
| `OPEN_SHOPS_DAILY_LIMIT` | 200 | Free searches of brands' own shops a day, in live mode. `0` turns them off |
| `FAIR_PRICES` | on | `off` stops the daily read of official average prices |
| `SHOP_LOCATION` | | Where to look up prices when the app sends no location, as `12.97,77.59`. Needed for any live price today |
| `DAILY_LIMIT` | `100` | Live request units across all clients per UTC day. Zero blocks live requests |
| `APP_TOKEN` | | Optional shared secret for live requests to `/v1/*` |
| `CORS_ORIGINS` | `http://localhost:8081` | Browser origins allowed to call the server, separated by commas |
| `RATE_LIMIT_PER_MINUTE` | `30` | Calls per IP address. A document counts as 5. Node only: on Cloudflare it is in `wrangler.jsonc` |
| `TRUSTED_PROXIES` | `0` | Reverse proxies in front of Node. Set 1 on most hosts, or everyone shares one limit |
| `PORT` | `8787` | Node only |

## Protecting live credits

The minute limit slows one IP. CORS only controls browsers. To block casual unauthenticated use, set a long random
`APP_TOKEN` and send `Authorization: Bearer <token>` over HTTPS. On Workers use `npx wrangler secret put APP_TOKEN`.
A token embedded in an app can be extracted and replayed. Keep the Sarvam key on the server.

The daily ceiling limits damage even with many IPs or a leaked token. Each valid live request reserves one unit
before calling Sarvam, or five for a document. Failed calls still count. This approximates cost because retries,
audio length and page counts vary. At the limit, HTTP 429 with `retryable: false` tells the app to switch offline.
Health checks, preflight and mock mode are free.

Node counts in memory in one process. Restarts reset it and replicas have separate counters, so the ceiling is
approximate across restarts or multiple processes. Workers share one SQLite-backed Durable Object across locations.
Its synchronous update persists only the UTC date and total. Deploy the binding and migration in `wrangler.jsonc`.

## Cloudflare Workers

`wrangler.jsonc` has the settings. Set the key with `npx wrangler secret put SARVAM_API_KEY`.

- Reading a document polls every 3 seconds for up to 80 seconds. Workers allow this: waiting uses no CPU time, a request
  has no time limit while the phone stays connected, and the 25 polls stay under the free plan's 50 outgoing calls.
- The free plan allows 10 ms of CPU per request. Large uploads may go over it, so use the paid plan for a public demo.
- Cloudflare counts the rate limit separately in each of its locations.

## Privacy

Sarvam keeps uploaded documents and results for a period it sets, and its API has no way to delete them. The server asks
Extract only for the date, payee, amount and payment reference, and removes account, card and phone numbers from the
result. The original file, with everything printed on it, still goes to Sarvam.

For chat calls, Sarvam's [data retention page](https://docs.sarvam.ai/api/platform/data-retention.md) says a workspace's data is
kept with no end date until its Owner sets a period, and that Model APIs can be set to "No retention". Set that in the
dashboard before a public launch. Read on 28 December 2026: Sarvam's trust page says one customer's data is not used to train
models for another, and its privacy policy says content may be used to improve models unless you opt out. We could not
confirm which applies to API calls, so `/v1/advise` is built to send nothing that points to a person either way.
