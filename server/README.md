# SpendIQ server

The server transcribes recordings, runs the model behind Chanakya and reads uploads. For a question the phone first sends the
masked words and the names of what can be looked up, and then what its own tools found for it, which can hold single payments, up to 12 at a
time. These can include shops, dates and exact rupee amounts. The phone replaces personal names, health providers and unknown payees with tags. The recording itself
goes to the transcription service before the phone can do this. The server keeps usage counters and a short-lived
cache of public product results. It does not store conversations or log what people said.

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
The smoke test uses invented data and prints a time for each product.
It also checks that the model really turned off reasoning and reports time to the first audio bytes.

### Talk to it on a laptop, without a Sarvam key

`sh server/dev/talk.sh` starts a pretend Sarvam, this server and the web app. Then open http://localhost:8091/dev/dev.html in
Chrome. There you choose whose money to look at: the sample month, or one of five invented people from the simulation with
three months of payments each. The same page lists every call to the AI, with what it was sent and what it said.

Answers are written and not spoken. `VOICE=1 sh server/dev/talk.sh` also says them, in the Mac's own voice.

It needs a Mac, Node 22, ffmpeg and a signed-in Codex app, whose models play Sarvam's part: one hears, another understands and
writes the sentence. Its log shows how long each call took and roughly what it would cost on Sarvam. Use it with invented money
only, because what you say goes to OpenAI. What it answers says nothing about how well Sarvam does.

For local development, set `SARVAM_MODE=live` and `SARVAM_URL=http://127.0.0.1:9000` with the port of a running
stand-in. Only HTTP and HTTPS origins on `127.0.0.1` and `localhost` are accepted. The server uses that origin for
HTTP and the corresponding WebSocket, sends no subscription key, uses sample shop results and reports
`{"ok":true,"mode":"stand-in"}` at `/health`. The default mode remains `mock`.

## Endpoints

`lang` is `en-IN`, `hi-IN` or `mr-IN`. `categories` is a JSON list of `{id, name}`.

| Endpoint | Send | Returns | Sarvam products in live mode |
|---|---|---|---|
| `POST /v1/hear` | form with `audio` and `lang` | `{heard}` | `saaras:v4` |
| `POST /v1/prepare` | JSON `{heard, before, today, map}`: the masked question, the talk before it and the names of what can be looked up | `{question, kind, looks, sum}`: the question in plain English, its kind, what the phone looks up first and the sum it needs | One V2 chat call with a forced tool |
| `POST /v1/agent` | JSON `Request` with the brief, question and completed steps | `{calls}` or `{answer}`, with `typed` when Language ID was asked | One V2 chat round, plus at most one repair. `/text-lid` first, for a question typed in English letters whose language the phone can't tell |
| `POST /v1/notice` | JSON `{facts, hello, asks, banners, liked, goal?}`: the day's true sentences under marks such as `f1`, without anybody's name. An app from before 29 December 2026 sends `{through, tables, …}` instead and gets `{claims}` | `{home, tell, hello, asks, banners, goal?}`: the marks it chose, or `{}` | One `sarvam-105b` call with a strict JSON schema |
| `POST /v1/recap` | JSON `{facts}`: 5 to 15 pages the phone could draw of a month, each with fixed words, figures and a weight | `{pages}`: 5 to 8 of their ids in the order to show them, or none | One `sarvam-105b` call with a strict JSON schema |
| `POST /v1/story` | JSON `{lang, lines}`: three to five plain sentences of one month, people as tags | `{lines}`, one warmer sentence for each, or none | One `sarvam-105b` call with a strict JSON schema. `/v1/speak` then says them |
| `POST /v1/search` | JSON `{query, lang}` | `{found}` with up to four pages | `web_search` of a [Managed Agent](https://docs.sarvam.ai/managed-agents/features/built-in-tools), or empty when unavailable. A mutual fund's price ([mfapi.in](https://www.mfapi.in)) or a currency in rupees ([frankfurter.dev](https://frankfurter.dev)) comes first, from `src/facts.ts` |
| `POST /v1/purchase` | form with `text`, `lang`, `categories` | `{item, amount, categoryId, heard, confident}` | `sarvam-105b` with a JSON schema, `sarvam-prism` when the category is unclear |
| `GET /v1/listen` (WebSocket) | optional `?lang=hi-IN`, binary PCM frames | partial and final transcripts | realtime `saaras:v4` |
| `POST /v1/answer` | form with `text`, `lang`, `asked` | `{heard, answer}` | `sarvam-105b` with a JSON schema |
| `POST /v1/places` | JSON `{names: string[]}` | `{places: [{said, name, kind}]}` | One `sarvam-105b` call with a [strict JSON schema](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2.md) |
| `POST /v1/shop` | form with `lang`, `text` or `job`, optional `facts` JSON | `ShopResult` or newline-delimited `ShopEvent` | `sarvam-105b` with tools |
| `POST /v1/speak` | JSON: `{text, lang}` | MP3 as it is generated, or `204` to use the phone's voice | `bulbul:v4-flash`, HTTP streaming |
| `POST /v1/documents` | form: `file`, `kind`, `categories` | `{spends}`, plus `partial: true` if some pages were unreadable | Document AI Extract, then `sarvam-prism` for categories |
| `GET /health` | | `{ok, mode}` | |

`kind` is `statement`, `upi_lite` or `receipt`. `asked` is `goal` or `money`. Errors are `{error, retryable}`, and `error` is safe to show to the user.

- `amount` is 0 when the user said no price. The server drops a price the model can't back with words the user said.
- `confident: false` means the app should ask which category it is.
- [The summary of a month](../app/src/ai/wire.ts) has one exact shape. `/v1/agent` checks every field before any money is counted.
  Unknown fields, `@` or six consecutive digits in any string return 422. The log names only a known field. The phone must
  still remove personal details before sending anything.
- [The agent contract](../app/src/ai/agent/types.ts) and [tool definitions](../app/src/ai/agent/tools.ts) are shared with the phone.
  Send `steps: []` to begin, or include a look already run on the phone. Replay each batch of up to four calls
  with one masked result per id. The server keeps no history.
  Set `last: true` to force `answer`. A phone correction can end that request with one step containing no calls and
  one result with id `answer`. Mock returns `{"answer":{"say":"","show":[]}}` so the phone uses its own reading.
- Search sends only a short public query (120 characters at most), never the person's financial context.
  Search results have an HTTPS address, a site taken from its hostname and up to 400 characters of plain text.
  The local stand-in uses a separate live-search thread. Use invented data only. Its development-only `/calls`
  keeps the latest 40 calls in memory. Production has no such endpoint.
- Fixed instructions come first. Then come today's date, known facts, the goal, complete months, budgets, places, up to four earlier
  turns and the question. An unseen previous month appears as a dash. Zero means that month was seen and there was no spending.
  A round writes at most 1,400 tokens.
- `answer` has the shape of [`ModelAnswer`](../app/src/core/aboutAnswer.ts), where 0 or an empty string means it wasn't said.
  It is `null` in mock mode or when the model fails, and the app reads `heard` with its own offline reader. The app
  also drops amounts that weren't said and works out the dates.
- `/v1/places` accepts 1 to 40 names of up to 60 characters each. It sends distinct names as data, with no amounts,
  dates, budgets, references or bank messages. Both the app and server screen for payment details and likely personal names.
  This is a heuristic. An unfamiliar personal name may still look like a business. The server does not log or store the names.
  `said` is the exact input. `name` is a readable version of up to 40 characters. The server drops unrecognised kinds,
  people, cash, unrelated names, duplicate replies and uncertain results. A failed call or unreadable reply returns an error.
  One live batch is one call, has a 16-second deadline and does not retry. Mock mode only recognises sample shops.
- `/v1/hear` has ten seconds including a possible retry. One round of `/v1/agent` has sixteen seconds, including one repair when
  the model's call is malformed. A failed or late model call is not retried. The server returns an error, and the phone answers
  with its own reader.
- Speech streams as soon as Bulbul returns bytes. Every speech request counts against the limits below.
- For purchases, the offline parser can still answer when the model fails and there is text to read.
- Spends are debits only. `needsReview` marks a row with a doubtful date, amount, payee or category.
- Limits: 30 second clips, 10 MB files, 15 PDF pages, PDF, PNG or JPEG. Locked PDFs are refused with a way to fix them.

## Live transcription

Open `wss://your-host/v1/listen?lang=mr-IN` with the same bearer header as `/v1/hear`. The language defaults to `auto`.
Both ears use Saaras v4 in `codemix` mode to keep English words in Latin script alongside native words.
With a recording, `terms` in the form is a JSON list of at most 40 shop or budget names, each up to 64 characters without
numbers or @, and never a person's name. The server adds common money words, up to 50 in all. The live route uses only those
words, because names of shops don't belong in an address that a host may log. The local stand-in receives none.

WebSocket upgrades use GET. Plain POST returns 426. Mock mode returns 503 on upgrade, so use recorded
audio there. React Native can send the bearer header. Browser WebSockets cannot set it.

1. After `coach.listen(lang, events)` signals `ready`, send raw mono signed 16-bit little-endian PCM at 16 kHz
   in binary messages. About 3,200 bytes per message is 100 ms. The maximum is 16,000 bytes.
2. Replace interim words on `{"event":"transcript.partial","text":"…"}`. Keep each `transcript.final` once.
3. Send `{"event":"end"}` through `end()` and wait for a normal close. The server drains finals until
   `session.end`. Use `cancel()` to abandon the stream. An incomplete close should send the recording to `/v1/hear`.

The relay uses [realtime Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws),
fast partials, and `endpointing=manual`, because the person's tap ends the sentence. It forwards no provider metadata or errors. One connection counts
as 25 paise, the price of its longest 30 seconds, shares the minute and daily limits, and ends at 35 seconds or 960,000 audio bytes, which is 30 seconds of sound. The subscription
key stays in the upstream handshake. No audio or transcript is logged.

## Does it understand people?

[agent.ts](evals/agent.ts) asks invented questions in English, Hindi and Marathi: about payments, follow-ups, sums, learning about money,
and things he must not do. The tools give canned results, including invented rates. It checks which tools were called, which result
is shown, that every number in the answer was in a result, and that nothing private was sent. Run it against the local stand-in:

```sh
npm run pretend                                              # in one terminal
SARVAM_URL=http://127.0.0.1:8790 npm run eval                # in another
SARVAM_URL=http://127.0.0.1:8790 npm run eval -- 3 14        # only these cases, by number
```

It prints one line for each case, with the time and the tokens. Those are the stand-in's and say nothing about Sarvam.

To ask Sarvam itself, leave `SARVAM_URL` out, put the key in the environment and say how many calls the run may make. It stops there, and
the last line has the tokens and the price: `MAX_CALLS=30 npm run eval -- 1 4 14`.

[app.ts](evals/app.ts) has whole conversations instead, as the app has them: the phone's own look-ups, its tools and its checks over the
sample month, with this server and the model behind it. It prints each answer for a person to judge. On 29 December 2026 Sarvam answered
34 questions in three languages in 48 calls for ₹0.33, half of them in under 0.5 seconds. `MAX_CALLS=80 npm run eval:app`, or
`npm run eval:app -- 5 7` for some of the conversations.

[advice/](evals/advice/README.md) has conversations of two to four questions about money in English, Hinglish, Hindi and Marathi: a month with
no pay, a gap to cover, a figure that is challenged, a balance that isn't known, loans, tax, fraud. It scores six things apart, holds a
quarter back, compares two prompts or settings on the same questions, and on Sarvam it stops before a limit in rupees and in calls:
`npm run eval:advice -- --arms baseline,now --max-rupees 25 --max-calls 400`. [SARVAM.md](evals/advice/SARVAM.md) holds what Sarvam's own
pages say about the model and which of our settings follow them.

What the phone understands with no model has its own test, [reader.test.ts](../app/src/services/reader.test.ts): 78 requests and 44
pictures in English, Hindi, Marathi and a mix, where the two it still misreads are listed.

## Merchant evaluation

`npm run eval:places` checks the phone rules on 20 invented joined names. Sixteen describe businesses and four
give too little information. `npm run eval:places -- --live` sends only eligible leftovers to Sarvam in one call.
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

Mock mode, or live mode with no shopping key, gives invented prices marked `sample`.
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
against that key's daily limit, and takes one paisa from `DAILY_RUPEES`, so that zero stops shops too. Three products at four shops
are 12 searches before retries, and one product at Amazon and Flipkart is two.
Repeated lookups share the same in-flight request and cached result for two minutes in one server instance.
The shopping counters are per process or Worker isolate and reset on restart. The shared `DAILY_RUPEES` below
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
| `SARVAM_AGENT_MODEL` | `sarvam-105b-conversations` | Model for `/v1/agent`. Also accepts `sarvam-105b`, which chose tools less well and took longer in our tests |
| `QUICKCOMMERCE_API_KEY` | | Server only. Turns on live grocery prices in live mode |
| `QUICKCOMMERCE_DAILY_LIMIT` | `48` | Grocery searches per instance per day. Zero blocks them |
| `SERPAPI_API_KEY` | | Server only. Turns on live Amazon.in and Flipkart prices in live mode |
| `SERPAPI_DAILY_LIMIT` | `40` | Amazon.in and Flipkart searches per instance per day. The free plan has 250 a month |
| `SARVAM_SEARCH_AGENT` | | The id of your agent at Sarvam with web search on. `SARVAM_API_KEY=… node dev/search-agent.mjs` makes it once. Without it nothing is searched |
| `SEARCH_DAILY_LIMIT` | `200` | Web searches in one UTC day. Sarvam has no published price for one, so each counts as ₹1 of `DAILY_RUPEES`. Zero disables search |
| `OPEN_SHOPS_DAILY_LIMIT` | 200 | Free searches of brands' own shops a day, in live mode. `0` turns them off |
| `FAIR_PRICES` | on | `off` stops the daily read of official average prices |
| `SHOP_LOCATION` | | Where to look up prices when the app sends no location, as `12.97,77.59`. Needed for any live price today |
| `DAILY_RUPEES` | `50` | The most Sarvam may cost in one UTC day, for everybody together, before GST. `0` stops every paid call |
| `APP_TOKEN` | | Optional shared secret for live requests to `/v1/*` |
| `CORS_ORIGINS` | `http://localhost:8081` | Browser origins allowed to call the server, separated by commas |
| `RATE_LIMIT_PER_MINUTE` | `120` | Calls per IP address. A document counts as 5. This is about speed, not money. Node only: on Cloudflare it is 240, in `wrangler.jsonc` |
| `TRUSTED_PROXIES` | `0` | Reverse proxies in front of Node. Set 1 on most hosts, or everyone shares one limit |
| `PORT` | `8787` | Node only |

## Protecting live credits

The minute limit slows one IP. A POST from a website that isn't in `CORS_ORIGINS` gets 403, because CORS alone would let it
send a form without reading the answer. The phone app sends no `Origin`, so it passes, and so does any script. To block casual unauthenticated use, set a long random
`APP_TOKEN` and send `Authorization: Bearer <token>` over HTTPS. On Workers use `npx wrangler secret put APP_TOKEN`.
A token embedded in an app can be extracted and replayed. Keep the Sarvam key on the server.

### At most this many rupees a day

`DAILY_RUPEES` is counted in whole paise in [sarvam.ts](src/sarvam.ts), at the one place where a call leaves for Sarvam. So retries, the
agent's second try, and the category questions after a purchase or a document are all counted. Live
transcription has its own connection and is counted in [app.ts](src/app.ts). Each call takes the most it can cost before it leaves:

| Call | Counted as |
|---|---|
| Speech | Its characters. 600 letters are ₹1.20 |
| A recording or a live stream | The longest Sarvam takes, 30 seconds: 25 paise. A file's size doesn't say how long it lasts |
| A document | Its pages, at ₹1 for a receipt or UPI Lite and ₹2.50 for a statement. 15 pages of a statement are ₹37.50 |
| Chat | Everything it is sent, plus its longest answer. About 13 paise for a round of the agent |
| Category questions | Everything they are sent. A paisa or two |

A question asked aloud, with one round of chat and a 300-letter answer read out, counts as about ₹1, so ₹500 is about 500 of them.
The real bill is lower: most recordings and answers are shorter, and nothing is given back afterwards. GST comes on top. The prices
are in one table in `sarvam.ts`, read on 29 December 2026. Sarvam calls its 105B price introductory until the end of 2026, so read
the [price list](https://docs.sarvam.ai/api/getting-started/pricing.md) again in January.

At the limit a call gets HTTP 429 with `retryable: false`, or our own reading of the words where the server has one, and the app
goes on alone. Health checks, preflight, refused requests and mock mode are free. The day begins at 5:30 AM IST.

Node counts in memory in one process, so a restart begins again and two copies count apart. Workers share one SQLite-backed Durable
Object across locations. It keeps only the UTC date and the total, and changes both in one step, so calls made at the same moment
can't pass the limit together. So that a question doesn't wait for that object at every step, each copy of the Worker takes ₹1 at a
time and spends from it. Its first call may leave while the answer is on its way, and is dropped when the answer is no. In the last
₹5 of the day every call waits. What a copy took and didn't use is lost for the day. Deploy the binding and migration in `wrangler.jsonc`.

There is no share for each address. One script could use up the day, but never more than the day, and people in one office have one
address.

### Stop all spending now

```sh
RUPEES=0 npm run deploy
```

Run it in `server/`. Phones and the web demo need no new build: they answer from their own reader and the phone's voice. Only
a recording can't be written down without Sarvam, so there the app asks them to type. A call already on its way still finishes. `npm run deploy` starts again at ₹500, and `RUPEES=200 npm run deploy` allows less. What was used today still counts.
Don't use `SARVAM_MODE=mock` for this: it gives a recording in the sample month a made-up sentence. If Cloudflare can't be reached, turn
the key off in Sarvam's dashboard.

## Cloudflare Workers

`wrangler.jsonc` has the settings for `npm run worker`. To put the server online:

1. `npx wrangler login`, then `npm run deploy`. It uses Sarvam for real, answers our web demo and phones, and stops at ₹500 a day.
   For another amount, put it in front: `RUPEES=200 npm run deploy`. `RUPEES=0` [stops all spending](#stop-all-spending-now).
2. `npx wrangler secret put SARVAM_API_KEY`. Until this is set, every call fails and the app answers by itself.
3. Open `https://<the address it printed>/health`. It should say `{"ok":true,"mode":"live"}`.
4. Give that address to the builds as `EXPO_PUBLIC_COACH_URL`, in the `env` of the export step in `site.yml` and the build step in `android.yml`.

### The web app and the server at one address

`npm run deploy:web` builds the web app and puts it on a second Worker, `web/worker.ts`, which passes `/v1/*` to this server inside Cloudflare.
A question then goes to the address the page came from, with no second connection and no permission from another site to ask for first.
Deploy the server before it when both have changed.


- Reading a document polls every 3 seconds for up to 80 seconds. Workers allow this: waiting uses no CPU time, a request
  has no time limit while the phone stays connected, and the 25 polls stay under the free plan's 50 outgoing calls.
- The free plan allows 10 ms of CPU per request. Passing on 30 seconds of speech took 0.12 ms at most when measured, so listening runs
  in the Worker itself. A document may need more, so it goes to one of eight Durable Objects, which may take 30 seconds and store nothing.
- Cloudflare counts the rate limit separately in each of its locations.

## Privacy

Sarvam keeps uploaded documents and results for a period it sets, and its API has no way to delete them. The server asks
Extract only for the date, payee, amount and payment reference, and removes account, card and phone numbers from the
result. Receipts and UPI Lite screenshots go whole. For a bank statement the phone sends only the newly drawn
copy the person approved. It keeps dates, methods, recognised shops, payee tags, amounts and running balances in place.
The phone checks the returned debit and balance in paise against the page and restores the real names and references.
Redrawing happens in the app. The endpoint does not sanitise files on behalf of other clients.

For chat calls, Sarvam's [data retention page](https://docs.sarvam.ai/api/platform/data-retention.md) says a workspace's data is
kept with no end date until its Owner sets a period, and that Model APIs can be set to "No retention". Set that in the
dashboard before a public launch. Read on 28 December 2026: Sarvam's trust page says one customer's data is not used to train
models for another, and its privacy policy says content may be used to improve models unless you opt out. We could not
confirm which applies to API calls.
