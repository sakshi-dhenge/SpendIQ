# SpendIQ server

Turns what a user says or uploads into structured data for the app. It is the only place that holds the Sarvam key.
It keeps only usage counters, with no logins or logs of what people said or sent. It never sees the ledger. A line to be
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
| `POST /v1/ask` | form: the same | `{heard, route}` | `saaras:v4`, then `sarvam-105b-conversations` with one tool per route |
| `POST /v1/speak` | JSON: `{text, lang}` | MP3 as it is generated, or `204` to use the phone's voice | `bulbul:v4-flash`, HTTP streaming |
| `POST /v1/documents` | form: `file`, `kind`, `categories` | `{spends}`, plus `partial: true` if some pages were unreadable | Document AI Extract, then `sarvam-prism` for categories |
| `GET /health` | | `{ok, mode}` | |

`kind` is `statement`, `upi_lite` or `receipt`. Errors are `{error, retryable}`, and `error` is safe to show to the user.

- `amount` is 0 when the user said no price. The server drops a price the model can't back with words the user said.
- `confident: false` means the app should ask which category it is.
- A spoken purchase has 6.5 seconds for Sarvam calls, including retries. Dictate gets up to 3.5 seconds.
  A retryable failure leaves time for transcription and local parsing unless the service asks us to wait too long.
- If a language model fails, the app's offline parser answers instead, as long as there is text to read.
- Spends are debits only. `needsReview` marks a row with a doubtful date, amount, payee or category.
- Limits: 30 second clips, 10 MB files, 15 PDF pages, PDF, PNG or JPEG. Locked PDFs are refused with a way to fix them.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `SARVAM_MODE` | `mock` | `mock` is offline and always gives the same answer. `live` calls Sarvam |
| `SARVAM_API_KEY` | | Needed in live mode |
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
