# SpendIQ server

Turns what a user says or uploads into structured data for the app. It is the only place that holds the Sarvam key.
It keeps usage counters and a short-lived cache of public product results, with no logins or logs of what people said or sent. It never sees the ledger. A line to be
read aloud can include an amount, such as what's left per day.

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
| `POST /v1/ask` | form: the same | `{heard, route, more}` | `saaras:v4` for audio, then `sarvam-105b` with one tool per kind of answer, up to three calls at once |
| `POST /v1/answer` | form: `audio` or `text`, `lang`, `asked` | `{heard, answer}` | `saaras:v4` for audio, then `sarvam-105b` with a JSON schema |
| `POST /v1/shop` | form with `lang`, `text` or `audio`, optional `facts` JSON | `ShopResult` or newline-delimited `ShopEvent` | `saaras:v4` for audio, then `sarvam-105b` with tools |
| `POST /v1/speak` | JSON: `{text, lang}` | MP3 as it is generated, or `204` to use the phone's voice | `bulbul:v4-flash`, HTTP streaming |
| `POST /v1/documents` | form: `file`, `kind`, `categories` | `{spends}`, plus `partial: true` if some pages were unreadable | Document AI Extract, then `sarvam-prism` for categories |
| `GET /health` | | `{ok, mode}` | |

`kind` is `statement`, `upi_lite` or `receipt`. `asked` is `goal` or `money`. Errors are `{error, retryable}`, and `error` is safe to show to the user.

- `amount` is 0 when the user said no price. The server drops a price the model can't back with words the user said.
- `confident: false` means the app should ask which category it is.
- `/v1/ask` hears up to three things in one sentence. `route` is the one to act on first: a plan, then a payment they already
  made (`log`), a request to move money or stay quiet, then the rest as they were said. `more` holds the others and is often empty. The server checks every call
  before the app sees it (`src/routes.ts`): an amount must have been said and not be part of the date, a budget must be in
  `categories`, and an item must be the person's own word. A plan already covers the goal and its own budget. The day of a
  plan and follow-ups such as "and on Sunday?" are settled on the phone, so no earlier question is ever sent.
- `answer` has the shape of [`ModelAnswer`](../app/src/core/aboutAnswer.ts), where 0 or an empty string means it wasn't said.
  It is `null` in mock mode or when the model fails, and the app reads `heard` with its own offline reader. The app
  also drops amounts that weren't said and works out the dates.
- `/v1/ask` and `/v1/answer` have 10 seconds to hear and 16 in all, including retries. The app waits 21.
- A spoken purchase has 6.5 seconds for Sarvam calls, including retries. Dictate gets up to 3.5 seconds.
  A retryable failure leaves time for transcription and local parsing unless the service asks us to wait too long.
- The app asks `/v1/speak` for the first sentence and the rest at the same time, so a spoken answer usually counts as two
  requests against the limits below.
- If a language model fails, the app's offline parser answers instead, as long as there is text to read.
- Spends are debits only. `needsReview` marks a row with a doubtful date, amount, payee or category.
- Limits: 30 second clips, 10 MB files, 15 PDF pages, PDF, PNG or JPEG. Locked PDFs are refused with a way to fix them.

## Does it understand people?

`evals/cases.ts` has 78 sentences in English, Hindi, Marathi and Hinglish, each with the routes it should give. Some hold
two or three requests, some have dates that look like prices, some tell the app about a payment, and ten can't be answered.

```sh
npm run eval                 # the offline reader, which is also the fallback. No key, no network
npm run eval -- --live       # Sarvam, three times each: accuracy, times and reasoning_tokens
npm run eval -- --live --thinking=low
npm run eval -- --live --model=sarvam-105b-conversations
```

A live run sends 159 short requests at a pace the rate limit allows, so it takes about four minutes. A sentence the
offline reader had to rescue counts as wrong.

We use `sarvam-105b` because Sarvam's docs name it for calling tools and the conversations model for dialogue. Neither
page promises several calls from one sentence. Sarvam also warns that without thinking 105B can skip tool calls in Hindi
and Hinglish. Thinking is off because it adds seconds. If the live run shows skipped calls, compare the last two commands
and change `ASKING` in `src/live.ts`.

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

Mock mode or a missing shopping key gives invented prices marked `sample`. Mock audio uses the demo basket.
With both keys in live mode, only the person's words go to Sarvam for planning. Up to five catalogue products are
looked up via [QuickCommerceAPI search](https://quickcommerceapi.com/llms-full.txt) for Blinkit, Zepto, Instamart
and BigBasket. Each search sends the shop, catalogue term and location rounded to two decimals. Missing location,
exhausted credits or failed live searches leave gaps. Never fill those gaps with samples. Live prices exclude
fees and coupons. A null fee means the final bill is unknown. Check `reason.feesCouldChangeWinner` before claiming savings.

A search takes at most four seconds per attempt with at most one retry. One attempt per shop and product counts
against both daily limits, including retries. Three products at four shops use 12 shopping units before retries.
Repeated lookups share the same in-flight request and cached result for two minutes in one server instance.
The shopping counter is per process or Worker isolate and resets on restart. The shared `DAILY_LIMIT` below
also bounds shopping across Worker locations. Both counters roll over at 5:30 AM IST.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `SARVAM_MODE` | `mock` | `mock` is offline and always gives the same answer. `live` calls Sarvam |
| `SARVAM_API_KEY` | | Needed in live mode |
| `QUICKCOMMERCE_API_KEY` | | Server only. Enables read-only live shopping searches in live mode |
| `QUICKCOMMERCE_DAILY_LIMIT` | `48` | Shopping attempts per instance per day. Zero blocks live searches |
| `SHOP_LOCATION` | | Where to look up prices when the app sends no location, as `12.97,77.59` |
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
