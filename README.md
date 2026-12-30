# SpendIQ

**A proactive agent for smarter spending.**

Most money apps tell you about small spends after the money has gone. SpendIQ speaks up before you pay, on Android, iPhone and the web. Its assistant, Chanakya, uses Sarvam's models to hear, understand and speak in eleven languages, while your phone calculates every sum.

Entry for **Save More Money** in the [Sarvam AI Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon).

**[Try the live demo in your browser](https://spendiq.spendiq-server.workers.dev)** · **[Download the Android app (APK)](https://github.com/sakshi-dhenge/SpendIQ/releases/latest/download/SpendIQ.apk)**

![Eight SpendIQ screens: Home budgets, food alert over the Swiggy demo, Chanakya's saving suggestions, Goals with the bank balance split into bills, free to save and virtual wallet, a dinner plan with two changes, monthly recap story, calendar, and Home in dark mode](docs/look.webp)

*Top: Home, food alert over the demo shop, Chanakya on saving more, and Goals with the virtual wallet. Bottom: a mixed Hindi-English dinner plan, monthly recap, calendar, and Home in dark mode.*


## Try this in one minute

The [browser demo](https://spendiq.spendiq-server.workers.dev) uses invented people with no sign-in or install. Visitors share one small daily Sarvam limit; once used up, the phone's offline reader answers with the same sums.

1. **Start a month.** Answer two questions (goal and monthly pay) to build a sample month around them, or tap **Skip, show a sample month**.
2. **See the nudge before paying.** Tap **Smart nudge** to open the demo food screen. A pill beside the camera shows monthly food spend (`₹5,160`), and a banner shows what is left. Tap **Skip it**, or finish a demo order to see the simulated bank message update your month.
3. **Ask Chanakya.** Tap **Ask Chanakya** and try `"How can I save more?"` or `"31 ko dosto ke saath dinner, 1200"` (dinner with friends on the 31st, ₹1,200). Turn AI on when prompted, then tap **How Sarvam does this** under his reply.
4. **Move a goal and switch profiles.** In **Goals**, put money in the virtual wallet to watch the target date move closer. Switch between **First job**, **Student**, **Paying EMIs** and **Family of three** to see the whole app change.

Edits stay in your browser across refreshes until you tap **Start this month again**.

## Features

Seven demo features, one tap each:

1. **Smart nudge:** Shows monthly spend beside the camera when a food or shopping app opens, with a banner and **Skip it** when low or over.
2. **Smart notifications:** Flags a bill, renewal or low budget in time with one action.
3. **Ask Chanakya:** Voice or text in English or ten Indian languages (or a mix); he replies in the language and script you use.
4. **Virtual wallet:** Sets goal money aside in the app; it stays in your bank, no longer counted as free to spend.
5. **Sorted by itself:** Categorises every payment and plots each day on a calendar.
6. **Your money insights, as a reel:** Shows what stood out in your month, page by page, with **Listen**.
7. **Automatic tracking:** Reads bank emails on the phone after you agree (plus bank texts in a self-built Android build), and imports statements, receipts and UPI Lite screenshots.

**About the Swiggy demo:** The demo draws its own Swiggy screen with invented restaurants and orders nothing. As on a real phone, SpendIQ never sees the cart; it only knows the app opened, a payment screen opened, and what the bank message says. It has no link to Swiggy. The [Swiggy logo](https://en.wikipedia.org/wiki/File:Swiggy_Logo.svg) comes from [Swiggy](https://www.swiggy.com/home).

Also included: an Android home-screen widget, card cashback hints after you choose to buy, a read-only basket price helper (sample prices today), and **What I know about you** to edit or delete learned facts. Full list in [`docs/FEATURES.md`](docs/FEATURES.md).

## How Sarvam is used

Only our Cloudflare Worker calls Sarvam; the key stays there. Every call has a timeout and fallback, so a slow reply never blocks paying. Code: [`server/src/sarvam.ts`](server/src/sarvam.ts) and [`server/src/listen.ts`](server/src/listen.ts).

| Sarvam product | What it does here | If it fails |
|---|---|---|
| Saaras v4 (`codemix`) | Transcribes 11 languages or mixed speech, live or from a clip; budget and usual shop names go with clips for spelling | Type; phone's reader answers |
| `sarvam-105b-conversations` | Runs Chanakya: understands the question, picks what to look up and writes his reply | Phone's reader answers with the same sums |
| `sarvam-105b` (JSON schema) | Parses spoken purchases and setup answers, sorts unplaced card-paid shops, picks daily notices, orders recap pages | Phone's rules (best in English, Hindi, Marathi) |
| `sarvam-105b` (tools) | Turns a shopping ask into a basket to compare | Phone reads the basket |
| `sarvam-prism` | Classifies unclear purchases and uploads with a confidence score; asks you when unsure | Phone's guess, with a check prompt |
| Language ID | Detects language of English-script text (such as `"saapadu evlo"`, Tamil for "how much on food") | Replies in app language |
| Bulbul v4 Flash (streamed) | Reads Chanakya's reply aloud as audio streams, with a voice per language | Phone's built-in voice |
| Document AI Extract | Reads a redacted statement copy, receipt, or UPI Lite screenshot into payments | Offline table reader and balance check, or manual entry |
| Managed Agents (`web_search`) | Checks live public money facts (repo or FD rates) with links | Says he could not check; gives no figure |

**Measured run (29 December 2026):** 34 invented questions in three languages across 19 conversations over the sample month ([`server/evals/app.ts`](server/evals/app.ts)). Sarvam answered 27 and the phone 7; median time was under 0.5 s from a laptop, slowest 1.5 s, total cost ₹0.33. Reviewed by hand, not an accuracy benchmark.

- **Eleven languages, no live translation:** English, Hindi, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi and Odia live in [`app/src/i18n/`](app/src/i18n). The last eight were drafted with AI help on 29 December 2026; a few lines added later that day remain in English, and no native speaker has reviewed them yet.
- **Web search:** Only the search words go to Sarvam's Managed Agent `web_search`. Chanakya reads up to four pages (official sites first), shows their links, and our server deletes the conversation at Sarvam right after.
- **Non-Sarvam data:** Shop prices are samples today. Fund prices use [mfapi.in](https://www.mfapi.in) (AMFI) and currency rates use [frankfurter.dev](https://frankfurter.dev) (ECB).

Endpoints, limits, cost caps and evals: [`server/README.md`](server/README.md).

## How Chanakya works

Four steps, each with one job. The model understands and explains. The phone looks up and does every sum.

```mermaid
flowchart TD
    Q["Spoken or typed question"] --> U["1. Fill in a form<br/>Sarvam 105B sees names only, no payments:<br/>which figures, which days, which sum"]
    U --> L["2. Look up and work out<br/>the phone checks the form, reads its own data<br/>and does the sum"]
    L -->|"a few lines, people as tags"| A["3. Answer<br/>Sarvam 105B, with a guide for this kind of question"]
    A -->|"something is missing: up to 3 rounds"| L
    A --> C["4. Check<br/>every amount must stand in a result<br/>or in your words"]
    C --> S["Screen, voice and chat"]
```

| Tool | What it answers |
|---|---|
| `find` | Payments you made: to whom, for what, when, from which bank, grouped any way |
| `read` | How you stand now: bank, cards, bills, pay, budgets, goals, loans, what can be cut |
| `ahead` | The days to come with what you suppose: a price, a late salary, a SIP you stop |
| `month` | One month added up with what you want to earn, spend or put aside |
| `calc` | Any other sum, written as steps by him and worked out by the phone |
| `known`, `web`, `shops` | Checked money facts, live public rates, shop prices |
| `do` | Add, plan, set a limit or a goal, remind: each with Undo |

Full design: [`docs/AGENT.md`](docs/AGENT.md).

## How numbers stay right

- **Phone does every sum.** Chanakya writes the steps, such as `62000 - 20000`, then `s1 / 3`, and the phone works them out. Every number in them has to be known already.
- **Grounded before display.** The server and then the phone look for every amount of his answer in the results and in your words. One that stands nowhere goes back once, and if it is still there its sentence is left out.
- **One-tap trace.** Tap **How Sarvam does this** under any reply to inspect speech, tools and sums.
- **Last tap is yours.** He never pays, orders, sends messages or moves bank money. A skipped order is counted as money not spent, not saved.
- **General information, not investment advice.** Not a SEBI-registered adviser; never recommends a specific fund, share or policy. See [`docs/TERMS.md`](docs/TERMS.md).

## Privacy

- **AI is off until switched on.** Payments stay on your phone (or browser in the demo).
- **Sent with a question:** First the masked question, the talk before it and the names of what can be looked up: budgets, banks, goals and places you paid. Then only what was looked up for it, with amounts and the bank's name: totals, up to 12 single payments at a time, and your balance, card bills or pay when it needs them. Advice also gets a few things it knows about you, such as your rent. Budget totals, top places, past months and the goal go along to our server, which keeps nothing and doesn't pass them on.
- **Never sent:** Phone numbers, emails, UPI IDs, account/card digits, and bank message or email text. People, clinics and unrecognised payees become tags like `person_1` on the phone and are restored locally.
- **Exceptions:** Voice clips go whole to Sarvam (including spoken names); speaking on the price card or during first setup sends that clip even with AI off. Receipts and UPI Lite screenshots go whole. Statements are redrawn locally as a new PDF with personal details covered by grey bars; Document AI reads that copy only after you preview and tap **Read it**.
- **One gate:** Everything sent to our server, except live microphone sound, passes through [`app/src/ai/outbound.ts`](app/src/ai/outbound.ts), blocking `@` and six consecutive digits (enforced by the server too). [`canary.test.ts`](app/src/ai/canary.test.ts) tests these calls with invented personal data. **What AI sees** in **More** shows what a question sends; what is looked up is described there.
- **Openings are counted, not people.** One number a day for new and returning openings, downloads and questions, by country. No id is made.
- **Honest limit:** A month of shops, dates and amounts still describes one person, so we do not call it anonymous, and rules can miss an unusual name you type.

Full details (Gmail, SMS, search, Sarvam retention): [`docs/PRIVACY.md`](docs/PRIVACY.md).

## Where it stands

- **Live prototype:** Voice, Chanakya and speech run live through our Cloudflare server for the web demo and APK, tested so far with invented questions over the sample month.
- **Offline and daily cap:** Offline, or after the shared daily limit, the phone's reader answers typed questions with the same sums (best in English, Hindi, Marathi; common questions in the other eight).
- **Sample data:** Demo people, months and shop prices are invented.
- **Shared APK permissions:** [SpendIQ.apk](https://github.com/sakshi-dhenge/SpendIQ/releases/latest/download/SpendIQ.apk) asks for no SMS permission (Google can block sideloaded SMS apps). Bank texts require a local `SPENDIQ_SMS=1` build; bank emails, statements, receipts, screenshots and voice work in the shared APK.
- **No money moves:** Virtual wallets only count money that stays in your bank.
- **Workflow builds:** GitHub Actions builds include our server URL and no API key; self-hosted builds need your own server.

## Run it yourself

Requires **Node 22.18+** (22.19+ for Cloudflare commands).

**Browser only** (no server or AI key; offline reader answers):

```bash
cd app && npm install && npm run web
```

**With a Sarvam API key:**

```bash
cd server && npm install
cp .env.example .env   # set SARVAM_MODE=live and SARVAM_API_KEY
npm run smoke          # checks Sarvam products with invented data
npm run dev            # http://localhost:8787
```

**Android, iPhone, local Mac stand-in and full tests:** See [`docs/RUN.md`](docs/RUN.md) (`server/dev/talk.sh`, `SPENDIQ_SMS=1` vs share Android builds, `npm run check`), [`docs/IPHONE.md`](docs/IPHONE.md) and [`docs/GMAIL.md`](docs/GMAIL.md).

## Read more, credits and team

| Document | Contents |
|---|---|
| [`docs/AGENT.md`](docs/AGENT.md) | Chanakya's four steps, his tools, scope and charts |
| [`docs/DATA.md`](docs/DATA.md) | Five-layer pipeline from bank alerts to AI |
| [`docs/PRIVACY.md`](docs/PRIVACY.md) | Full record of what is read, stored and sent |
| [`docs/TERMS.md`](docs/TERMS.md) | General information, not investment advice |
| [`docs/FEATURES.md`](docs/FEATURES.md) | Full feature list across Android, iPhone and web |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Visual tokens, layout rules and look tests |
| [`docs/LEARNINGS.md`](docs/LEARNINGS.md) | User feedback and engineering lessons |
| [`docs/RUN.md`](docs/RUN.md) | Stand-in, Android builds, iPhone, Gmail and tests |
| [`server/README.md`](server/README.md) | Endpoints, evals, cost caps and Workers deploy |
| [`app/sim/README.md`](app/sim/README.md) | 90-day simulation of thirteen invented people |

**Credits and licences:** Icons by [Lucide](https://lucide.dev). Typefaces: Figtree, nine scripts of Anek, Rozha One, Noto Serif, Noto Serif Devanagari and Tiro Devanagari Hindi. Licences: [`docs/licenses`](docs/licenses). Demo [Swiggy logo](https://en.wikipedia.org/wiki/File:Swiggy_Logo.svg) from [Swiggy](https://www.swiggy.com/home).

**Team:** Sakshi Dhenge (product and design) · Yogesh Maheshwari (build)
