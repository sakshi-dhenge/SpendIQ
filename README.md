# SpendIQ

Spend smartly and stay on top of your budgets.

SpendIQ is an app for Android and iPhone that shows what a purchase does to your month, before you pay. Say what you want to buy, in English or any of ten Indian languages, and see what it leaves, what it does to your goal, and what would make it fit. Its voice is called Chanakya. It is built on Sarvam's models to hear, understand and speak, and your phone does every sum.

It is our entry for "Save More Money" in the Sarvam AI Year-End Hackathon.

**[Try it in your browser](https://spendiq.spendiq-server.workers.dev)**, with invented people and nothing to install.

It starts as the app does on a new phone. Say what you are saving for and what you earn, and it makes an invented month around your answers: your bank, a card, budgets and a goal that add up. Or skip that and look at a sample month. Then try these, one tap each:

1. **Smart nudge.** SpendIQ nudges you whenever you open a shopping or food app. In the Swiggy demo a black pill shows what you have already spent on food, and an alert says what is left. Tap “Skip it”, or order and pay. The bank's message comes, and SpendIQ says what is left now. Nothing is ordered.
2. **Smart notifications.** A bill, a renewal or a low budget, told in time with one thing to do.
3. **Ask Chanakya** "How can I save more?" or "yaar, metro mein iss mahine kitne paise gaye?", typed or by voice. He answers in the language and letters you use. Nothing goes to Sarvam's AI until you turn it on there.
4. **Virtual wallet.** Money set aside for a goal. It stays in your bank, but no longer counts as free to spend.
5. **Sorted by itself.** Every payment finds its own category.
6. **Your money insights, as a reel.** What stood out in your month, one page at a time.
7. **Automatic tracking.** On your own phone it reads bank texts and emails after a yes. You can add bank statements, receipts and UPI Lite screenshots too.

Change whose month it is: a first job, a student, somebody paying EMIs, a family of three. The whole app changes with them. What you do in each month stays in your browser, also after a refresh and while you look at another person, until you tap “Start this month again”.

![Eight screens of SpendIQ: Home with what is left in each budget, the food budget alert over the Swiggy demo, Chanakya answering how to save more with the amount first, Goals with the bank balance in three parts from top to bottom, a dinner plan with two changes, the month as a story, the calendar, and Home in dark mode](docs/look.webp)

**Where it stands:** a working prototype with a sample month and invented people. The web demo and the Android app talk to Sarvam's models through our server. All visitors share one small daily limit, and once it is used up the phone answers by itself. [The whole list is below](#where-it-stands).

## The moment before you pay

Most apps tell you about a small spend after the money is gone. SpendIQ speaks up before it goes.

The demo draws its own Swiggy screen with invented restaurants, dishes and prices. SpendIQ knows there what it knows on a real phone: that Swiggy opened, that a payment page opened, and what the bank’s message says. It never sees the cart. Tell Chanakya the price to see what it would leave. The demo has no connection to Swiggy. The [Swiggy logo](https://en.wikipedia.org/wiki/File:Swiggy_Logo.svg) comes from [Swiggy](https://www.swiggy.com/home).

1. **See:** open a food or shopping app, and your phone shows what you have already spent on it this month beside its camera: "₹5,160", in green, amber or red. When the budget is low or over, a banner adds how far over and one fact from your month, with one button: "Skip it". Say about how much it was in one tap, and the month keeps count. It speaks once more as you go to pay, and once the money has left. If you ask for it, a shop waits five seconds while its budget is over.
2. **Talk:** tap the amount to see where the month went, and ask Chanakya from there. Say "Biryani, paanch sau", and he shows what this leaves for the rest of the month.
3. **Decide:** it asks one thing, planned or just felt like it. Then buy it, save it for Friday, or skip it and choose where the money goes.
4. **Make room:** "31 ko dosto ke saath dinner, 1200" gets a yes, a no, or "Yes, with 2 changes". One tap makes them, and one tap undoes them.

Around that moment:

- **Ask anything:** "Split Rapido with 3 friends", "या महिन्यात किती उरतील?". The first line is the answer, and the picture is made of your own payments. Then just keep talking: "make it five people", "and for Swiggy?"
- **How can I save more?** The answer comes from your own habits: "One fewer food order a week, ₹1,040 a month". It is never more than half of what you do now, so it can last. It also says what is extra in the bank today.
- **What if:** "What if I skipped Swiggy?" shows your own month without those orders, and how many days sooner your goal comes. Tap a payment to put it back.
- **Plan the next month:** a limit for each budget, from your own usual months. One tap starts them on the 1st.
- **Your month, a page at a time:** what stood out in your own payments, once there is enough to tell.

Buying is always one tap, and so is walking away. It never pays, orders or moves money. Money for a goal stays in your bank, and the app only keeps count of it.

## What Sarvam does here

Only our server calls Sarvam, and the key stays there. Each call below is written from Sarvam's docs, in [`sarvam.ts`](server/src/sarvam.ts) and [`listen.ts`](server/src/listen.ts).

| Sarvam product | What it does in SpendIQ | Our endpoint | If it fails, or there is no connection |
|---|---|---|---|
| Saaras v4, in `codemix` mode | Writes down what you say, in eleven languages or a mix of them. It works on a recording, and live while you speak. The names of your budgets and usual shops go with a recording, so they are spelt right | `/v1/hear`, `/v1/listen` | You type, and the phone's own reader answers |
| `sarvam-105b-conversations`, with tools | It is Chanakya. It chooses among seven tools, several at once, and writes the one sentence he says | `/v1/agent` | The phone's own reader answers, with the same sums |
| `sarvam-105b`, with a JSON schema | Reads "Biryani, paanch sau" into an item, a price and a budget. Reads one sentence about your goal, pay and bills in the first run. Sorts a shop's name that our rules can't place. | `/v1/purchase`, `/v1/answer`, `/v1/places` | The phone's own reader and rules. They know English, Hindi and Marathi best |
| `sarvam-105b`, with tools | Turns "Where are milk, eggs and bread cheapest?" into a basket to compare | `/v1/shop` | The phone reads the basket itself |
| `sarvam-prism` | Helps sort receipts, screenshots and purchases when the budget is unclear, and says how sure it is. When it is not sure enough, the app asks you to check | inside `/v1/purchase` and `/v1/documents` | Our own guess, and the app asks you to check |
| Language ID | Names the language of a question typed in English letters, such as "saapadu evlo", when the phone can't tell | inside `/v1/agent` | The answer comes in the language of the app |
| Bulbul v4 Flash, streamed | Reads the answer aloud as it is made, with one voice for each language | `/v1/speak` | The phone's own voice |
| Document AI Extract | Reads a cleaned copy of a statement, a receipt or a UPI Lite screenshot into payments | `/v1/documents` | The phone checks statement balances and can read tables offline. You can also add a payment by hand |
| Managed Agents, `web_search` | Finds today's public facts, such as the repo rate or a bank's FD rate, with a link to every page | `/v1/search` | Chanakya says he couldn't check, and gives no figure |

What is true today:

- **It runs on Sarvam, through our own server on Cloudflare.** On 29 December 2026 we asked 34 invented questions in three languages, in 19 conversations over the sample month. Sarvam's model answered 27 of them and the phone the other 7. Half of the answers took under 0.5 seconds from a laptop, the slowest 1.5, and all of them together cost ₹0.33. We read each answer ourselves, so this is no accuracy score. [`server/evals/app.ts`](server/evals/app.ts) asks them again.
- **Eleven languages, and no translation while the app runs.** English, Hindi, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi and Odia are written out in [`app/src/i18n/`](app/src/i18n). The last eight were written with AI's help on 29 December 2026, and the few sentences added later that day still show in English there. No native speaker has read them yet. [DATA.md](docs/DATA.md#6-a-language) says how one is added.
- **Chanakya searches the web with Sarvam too.** Only the words of the search go, to the `web_search` tool of a Sarvam Managed Agent. He reads up to four pages, official ones first, and shows them under his answer. Our server then deletes the search at Sarvam.
- **What isn't Sarvam:** shop prices, which are samples today, and two public figures that our server reads for free: a mutual fund's price ([mfapi.in](https://www.mfapi.in), from AMFI) and a currency in rupees ([frankfurter.dev](https://frankfurter.dev), from the European Central Bank).
- A slow call never blocks buying. Every call has a time limit and the fallback in the last column.

[`server/README.md`](server/README.md) has every endpoint, its limits and the checks.

## How Chanakya answers

Chanakya is an agent. The model chooses tools, the phone runs them, and it goes round until the model calls `answer`.

```mermaid
flowchart TD
    Q["A question, spoken or typed"] --> P["The phone reads it first.<br/>When it is sure, it draws at once"]
    P --> M["The model chooses tools<br/>(sarvam-105b-conversations, through our server, which keeps nothing)"]
    M --> T["The phone runs them, side by side"]
    T -->|"short results, with people as tags"| M
    M -->|"after a few rounds at most"| A["answer: what to say, what to show, what to ask next"]
    A --> C["The phone checks every number in the sentence"]
    C --> S["The screen, the voice, the chat"]
```

| Tool | What it answers | Runs on |
|---|---|---|
| `look` | Anything about payments: total, split, compare, list, months, what repeats, what is odd | the phone |
| `work_out` | Any sum, and loans, deposits, monthly saving and how long a goal takes | the phone |
| `status` | What is left, budgets, the goal, bills to come, bank and card, what he knows and has done | the phone |
| `shops` | What something costs in the shops, with fees | our server |
| `web` | Rates, rules and what a money word means, with the page it came from | our server |
| `do` | Add a payment, plan, move, set a limit or a goal, remember, remind, share, open | the phone |
| `answer` | Ends the turn | |

- **The phone does every sum.** The model writes the sum, such as `{c1}/4` for a share among four, and `work_out` does it.
- **A number is true or it isn't said.** The phone looks for every number of his sentence in the results, the month and your own words. One that is nowhere goes back to the model once. After that the phone's own sentence is used.
- **Names of people you pay stay on the phone,** unless you say one aloud: a recording goes to Sarvam whole. People reach the model as tags such as `person_1`. A balance, a card bill or your pay goes only when the question needs it, as an amount with the bank's name and no account number.
- **A search holds the question and never the person.** No amounts of yours, no names, no shops you paid.
- **The last tap is yours.** He may add, plan and move inside the app, always with Undo. He may prepare a message or open a page. He never pays, orders or sends.
- **You can see how he got there.** One tap under his sentence lists what heard you, what chose the steps and what the phone worked out.

The whole design is one page, [`docs/AGENT.md`](docs/AGENT.md). The tools are defined once, in [`tools.ts`](app/src/ai/agent/tools.ts), for the phone and the server.

## What leaves the phone, and what never does

AI is off until you turn it on, with one switch. Your payments are saved on the phone only.

| | Goes | Never goes |
|---|---|---|
| **A question** | Your question. Your budgets, with what is spent and the limit. The places where you spent the most, with amounts and how often. The totals of earlier months. Your goal. A few things it knows about you, without people's names. If a question needs single payments, up to 40 at a time: the day, time, place and amount. If it needs your bank, the balance, the card bill and your pay, with the bank's name | Phone numbers, emails, UPI IDs, account and card numbers. People, health places and payees we don't recognise go only as tags like `person_1`, and the names are put back on the phone |
| **When you speak** | The recording itself, to be written down, with any name you say in it. On the price card and in the first setup this happens with the switch off too. When it is on, the names of your budgets and usual shops go along, so they are spelt right | |
| **A bank statement** | Your phone draws a new PDF, replacing personal details with grey bars and payees with tags. Only after you see it and tap **Read it** does Sarvam Document AI read that copy, including known shops, dates, methods, amounts and balances | Original PDF, password, names of people, contact details, account and card numbers, references |
| **A receipt or UPI Lite screenshot** | The picture goes whole | |
| **Bank messages and bank emails** | From a message, only the name of a shop paid by card that our rules can't place, to be sorted, with no amount or date. From an email, nothing | The text of a message or an email. Both are read on the phone only |
| **A search of the web** | Only the words of the search, at most 120 characters. It is refused on the phone if it names a person, a shop you paid that you didn't bring up, or an amount of yours that you didn't say | Anything else about you |
| **A line read aloud** | The sentence, with amounts rounded and in words | A line that names a person. The phone's own voice reads it |

- **One door.** Everything that leaves is made in [`outbound.ts`](app/src/ai/outbound.ts). Any text with an `@` or six digits in a row is held back there, and the server refuses the same.
- **You can check.** "What AI sees" in More shows what a question would send right now, made by the same code. Its words are in [`sees.ts`](app/src/i18n/sees.ts).
- **A test tries to break it.** [`canary.test.ts`](app/src/ai/canary.test.ts) sends an invented person, clinic, phone number and UPI ID through the calls for questions, recordings, uploads, shop names, prices and speech, and fails if one gets out.
- **What we don't claim.** This is still a picture of one person's month, so we don't call it anonymous. A rule can miss an unusual name that you say or type yourself.

[`docs/PRIVACY.md`](docs/PRIVACY.md) has all of it, with bank messages, bank emails and price searches.

## Run it

You need Node 22.18 or newer.

### In a browser, with invented people

```bash
(cd app && npm install)
(cd server && npm install)
sh server/dev/talk.sh
```

Then open http://localhost:8091/dev/dev.html in Chrome.

- You choose whose money to look at: the sample month, or one of five invented people with three months of payments each.
- The same page lists every call to the AI, with what it was sent and what it said.
- Answers are written and not spoken. `VOICE=1 sh server/dev/talk.sh` also says them, in the Mac's own voice.

This starts the stand-in for Sarvam, our server and the web app. The stand-in needs a Mac, ffmpeg and its own sign-in, which [`server/README.md`](server/README.md#talk-to-it-on-a-laptop-without-a-sarvam-key) lists. Use it with invented money only, because what you say goes to that model.

For the app alone, with no server and no AI:

```bash
cd app
npm install
npm run web
```

Open it in a wide browser window to get the tour, a phone that works and the Swiggy demo. The phone's own reader answers typed questions.

### On Android

You need a Mac with JDK 17 and the Android SDK. In `app/`, after `npm install`:

```bash
npm run phone                  # builds the newest commit and puts it on your phone, over cable or Wi-Fi, and keeps its data
npm run phone -- HEAD share    # makes the APK to give to others. It is not installed
```

There are two builds. The first one, for your own phone, can read bank messages. The one to share asks for no SMS permission. By hand, run `prebuild` again whenever you switch, because it decides what the app may ask for:

```bash
npx expo prebuild -p android                 # to share: asks for no SMS permission
SPENDIQ_SMS=1 npx expo prebuild -p android   # for your own phone, by cable: can read bank messages
npm run android
```

- **Your own bank messages:** they work with your own spends, not the sample month. Pick a language on the first screen, and say yes when it asks to read them.
- **Bank emails:** [`docs/GMAIL.md`](docs/GMAIL.md) has the three steps at Google.
- **AI on a phone:** a build talks to a server only when `EXPO_PUBLIC_COACH_URL` held the server's address while it was built. Without it, the phone's own reader answers.

### On an iPhone

[`docs/IPHONE.md`](docs/IPHONE.md) has both ways: Expo Go in a few minutes with no Mac, and the full app with Xcode, which adds the budget beside the camera and on the Lock Screen.

### With a Sarvam key

In `server/`, copy `.env.example` to `.env`, set `SARVAM_MODE=live` and `SARVAM_API_KEY`, and run `npm run smoke`. It uses invented data. [`server/README.md`](server/README.md) has the settings, the evals and how to cap what a day may cost.

### Before a push

`npm run check` in `app/` runs the types and every test of the app and the server, side by side, and [thirteen invented people's last 90 days](app/sim/README.md).

## What else it does

- A home-screen widget on Android with what is left this month.
- Spending added by saying it ("auto ke 60 diye"), from bank and UPI messages, bank emails, statements, UPI Lite screenshots and receipts. One payment told twice counts once.
- **Ways to save:** one figure for what you could keep each month, and the few changes that make it. The phone works it out with plain code.
- Budgets, up to four goals, a calendar, every bank account and card on one page, and repeat charges with the way to cancel them.
- A shopping helper that compares a list you give it with delivery fees counted, and watches a price you set. It never guesses what you need or have at home. Prices are samples today, and it never orders or fills a cart.
- "What I know about you": everything it has learned, with where it came from, to change or remove.

[`docs/FEATURES.md`](docs/FEATURES.md) has the full list.

## Where it stands

- **Sarvam:** hearing, answering and speaking run live through our server, for the web demo and the Android app. So far only invented questions about the sample month have been used to test them.
- **Without AI:** with no connection, or once the shared daily limit is used up, the phone's own reader answers typed words, with the same sums. It understands English, Hindi and Marathi best. In the other eight it knows the common questions and amounts.
- **Data:** the sample month and the invented people are made up. Shop prices are samples.
- **Money:** nothing is paid, ordered or moved. A goal's virtual wallet is a count of money that stays in the bank.
- **Builds made by this repository's workflows:** they hold our server's address and no key. A copy you build yourself needs a server of your own.

## Read more

| Page | What is in it |
|---|---|
| [`docs/AGENT.md`](docs/AGENT.md) | How Chanakya thinks: seven tools, one loop, and the rules |
| [`docs/DATA.md`](docs/DATA.md) | How a bank text becomes a payment, an insight and an answer, in five layers |
| [`docs/PRIVACY.md`](docs/PRIVACY.md) | What is read, kept and sent |
| [`docs/TERMS.md`](docs/TERMS.md) | General information, not investment advice, and what else to know |
| [`docs/FEATURES.md`](docs/FEATURES.md) | Everything the app does |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Sizes, corners, rows and buttons, checked by a test |
| [`docs/LEARNINGS.md`](docs/LEARNINGS.md) | Feedback we got and mistakes we made |
| [`docs/GMAIL.md`](docs/GMAIL.md), [`docs/IPHONE.md`](docs/IPHONE.md) | Setup for bank emails and for an iPhone |
| [`server/README.md`](server/README.md) | Every endpoint, the evals, the settings and the limits |
| [`app/sim/README.md`](app/sim/README.md) | Thirteen invented people who live 90 days against the app's real code |

## With thanks to

The line icons are from [Lucide](https://lucide.dev), and the typefaces are Figtree and nine alphabets of Anek, with Rozha One, Noto Serif, Noto Serif Devanagari and Tiro Devanagari Hindi in the monthly recap. Their licences are in [`docs/licenses`](docs/licenses).

## Team

- Sakshi Dhenge: product and design
- Yogesh Maheshwari: build
