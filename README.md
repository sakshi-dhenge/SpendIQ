# SpendIQ

Spend smartly and stay on top of your budgets.

SpendIQ is an app for Android and iPhone that shows what you have left at the moment you are about to spend. It is our entry for Track 3 of the Sarvam Year-End Hackathon.

**Status:** a working prototype with sample data. Voice and document reading use built-in samples until the Sarvam key is connected.

## How it works

1. **See:** open a food or shopping app, and your phone shows what you can spend today beside its camera. On an iPhone, a one-time setup in Apple's Shortcuts app does this.
2. **Talk:** say what you want to buy. It shows how many days of money that is.
3. **Decide:** it asks if you planned it or just felt like it. Then buy it, wait 24 hours, or put the money towards a goal.

## What else it does

- A first run that finds your pay, rent and bills in your bank messages, so there is little to type
- Spending added from bank and UPI messages, bank statements, UPI Lite screenshots and receipts
- Monthly budgets, savings goals and a spending calendar
- A voice coach in Hindi, English and Marathi
- Repeat charges, with a word the day before one leaves and the way to cancel it
- A shopping helper that compares a basket with delivery fees counted, watches a price until it fits your month, and knows when milk is due. Prices are samples until a price service is connected, and it never orders or fills a cart
- "What I know about you": everything it has learned, with where it came from, to change or remove

## Privacy

- Bank messages are read only in our own Android build, only after you allow it, and only on the phone. Messages from phone numbers and one-time passwords are ignored. The shop, amount, date and payment reference are kept, never the text. The APK we share can't read messages at all.
- Budgets, balances and spending history stay on the phone, and Android does not copy them to a Google backup. What you say, type or upload is sent to Sarvam to be read, and so is each sentence it reads aloud, which can include an amount. A price search can carry your usual pack size or shoe size, and nothing else about you.
- The demo uses made-up data, and transfers to goals are simulated.

## Run it

You need Node 22.13 or newer.

```bash
cd app
npm install
npm run web
```

Open it in a wide browser window to get a demo phone, a pretend food app and controls for the time of day.

For Android there are two builds. Run `prebuild` again whenever you switch, because it decides what the app may ask for.

```bash
npx expo prebuild -p android                 # to share: asks for no SMS permission
SPENDIQ_SMS=1 npx expo prebuild -p android   # for your own phone, by cable: can read bank messages
npm run android
```

Bank messages work with your own spends, not the sample month: pick a language on the first screen, and say yes when it asks to read them.

## Where Sarvam does the work

| What the person does | Sarvam products | Without a connection |
|---|---|---|
| Says "Biryani, paanch sau" before paying | Dictate, then `sarvam-105b`, and `sarvam-prism` when the category is unclear | Our own reader for typed prices in English, Hindi, Marathi and mixes |
| Asks about their money, or where milk is cheapest | Saaras v4, then `sarvam-105b`, which picks one tool | The same reader picks from typed words |
| Tells it about a goal or a salary in one sentence | Saaras v4, then `sarvam-105b` with a JSON schema | The same reader |
| Hears the answer | Bulbul v4 Flash, streamed | The phone's own voice |
| Adds a statement, a receipt or a UPI Lite screenshot | Document AI Extract, then `sarvam-prism` for categories | Added by hand or from bank messages |

The model understands the words, and our own code does every sum. [`server/README.md`](server/README.md) has each endpoint.

## Team

- Sakshi Dhenge: product and design
- Yogesh Maheshwari: build
