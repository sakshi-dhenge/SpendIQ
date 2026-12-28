# SpendIQ

Spend smartly and stay on top of your budgets.

SpendIQ is an app for Android and iPhone that keeps the promises you make to yourself about money. Say it once, in English, Hindi or Marathi, and it is there at the moment you are about to spend. It is our entry for Track 3 of the Sarvam Year-End Hackathon.

![Eight screens of SpendIQ: Home in the morning, what is free to save and why, Ways to save, the budget card over a food app, a dinner plan with two changes, a payment opened from the calendar, payments found in bank emails, and what the AI sees](docs/look.webp)

**Status:** a working prototype with sample data. Voice and document reading use built-in samples until the Sarvam key is connected.

## How it works

1. **See:** open a food or shopping app, and your phone shows what is left in that budget beside its camera: "₹840 left for food". On an iPhone, a one-time setup in Apple's Shortcuts app does this.
2. **Hear yourself:** if you left a note for this moment ("ghar pe dal hai"), the card shows it, in your words and your voice.
3. **Talk:** say what you want to buy. It shows what this leaves for the rest of the month.
4. **Decide:** it asks if you planned it or just felt like it. Then buy it, save it for Friday, or skip it and choose where the money goes. A rupee is only ever counted in one place.
5. **Make room:** "31 ko dosto ke saath dinner, 1200" gets a yes, a no, or "Yes, with 2 changes". One tap makes them, one tap undoes them.

## What else it does

- An Android home-screen widget with what is left this month and the whole month as a drawing. It turns black and shows your own words at the hour you asked for, and shows what you kept right after you skip something
- Spending added by saying it: "auto ke 60 diye", with one tap to undo
- A first run that finds your pay, rent and bills in your bank messages, so there is little to type
- Spending added from bank and UPI messages, the bank's emails, bank statements, UPI Lite screenshots and receipts
- **Ways to save**: one figure for what you could keep each month, and the few changes that make it, each with its number, its reason and a button. The phone works all of it out with plain code: two music plans at once, orders and cab rides that add up, a renewal you may not use, a bank fee to ask back, money that has no job. “How can I save more?” gets the same answer by voice. If you turn it on, Sarvam’s AI picks what to start with and writes a tip for each, from a note with no shop names, rupees or dates in it
- Monthly budgets, savings goals, and a calendar where a bigger bubble is a costlier day. Home says what is in the bank and on the card, two things to do, and what is good to know. Two arrows turn Home, the Calendar, a budget and “Where it went” to any earlier month, with what it cost, how it compares and what stood out. Tapping a payment opens it, to move it to another budget or split it with friends
- Where the money went: food apps, online shops, local shops, cabs and the places in each. It reads names the way banks squash them, so "Zomatocybs" is Zomato and "BUNDL TECHNOLOGIES" is Swiggy. What the rules can't tell, Sarvam sorts by name if you turned it on, and one tap from you corrects it for good. Ask "Swiggy pe kitna gaya?" and it answers for Swiggy alone
- Every bank account and card on one page, drawn like the card in your wallet. Swipe between them to see what leaves the bank next and what is left after it, what the card bill needs and by when, about how much paying only the minimum would add, and how much of the limit is used
- A voice coach in Hindi, English and Marathi. Ask what is in your bank, what the card is owed or how much you can save, and it answers with the same numbers as Home
- Repeat charges, with a word the day before one leaves and the way to cancel it
- A shopping helper that compares a basket with delivery fees counted, watches a price until it fits your month, and knows when milk is due. Prices are samples until a price service is connected, and it never orders or fills a cart
- "What I know about you": everything it has learned, with where it came from, to change or remove

## Privacy

- Bank messages are read only in our own Android build, only after you allow it, and only on the phone. Messages from phone numbers and one-time passwords are ignored. The shop, amount, date, payment reference, what was bought, and the last balance and card bill are kept, never the text. If you turned on AI, the name of a shop nobody could place goes to Sarvam to be sorted, without an amount or a date. The APK we share can't read messages at all.
- Bank emails are read only after you choose a Gmail account (up to three), and only on the phone, straight from Google. The app asks Gmail for mail from known banks, and uses an email only when Google's own check says the bank sent it. It keeps the amount, place, date, reference, balance and card bill, never the email. No email goes to a server or to AI, and a shop's name learnt only from an email isn't sent either, not even to be read aloud. The page counts every email it opened, and one tap stops it, ends the permission at Google, and removes what it added.
- On Android both are read when you open the app, and about once an hour while it is closed, so the widget and the notifications stay up to date. Turn either one off, and the phone stops looking for it.
- **AI is off until you turn it on**, with one switch. Your payments are saved on the phone only, and Android doesn't copy them to a Google backup.
- **What goes with a question:** your words, your budgets, the places where most money went, the totals of earlier months, your goal, and a few things you told it, such as rent or a gym you want to keep. Shops, dates and amounts are in it. If a question needs single payments, up to 150 of them go: day, time, place and amount.
- **What never goes with it:** phone numbers, emails, UPI IDs, account and card numbers, bank balances and your pay. People, clinics and payees we don't recognise go as tags such as `person_1`, and the names stay on the phone. A rule can miss an unusual name that you say or type yourself.
- **What goes whole:** a recording, because it has to be written down before anyone can be hidden in it, and a statement or receipt you choose to upload. While AI is on, the names of your budgets and usual shops go with a recording so they are spelt right. The first-run questions and the price card also send what you say into the microphone.
- **What is read aloud:** Sarvam's voice gets the sentence with rounded amounts in words. A sentence that names a person, or holds a bank balance, is read by the phone's own voice.
- “What AI sees” in More shows exactly what a question would send right now, made by the same code. Tips get less: Swiggy is `food_app_1` and an amount is a rough share of the month. A price search can carry your usual pack or shoe size.
- This is still a picture of one person's month, so we don't call it anonymous. Our server sees the phone's internet address, holds it in memory for about a minute to limit calls, and saves neither. All of this is made in one file, [`outbound.ts`](app/src/ai/outbound.ts), and a test sends an invented person, clinic, phone number and UPI ID through every call to check that none gets out.
- The demo uses made-up data, and transfers to goals are simulated.

## Run it

You need Node 22.13 or newer.

```bash
cd app
npm install
npm run web
```

Open it in a wide browser window to get a demo phone, a pretend food app and controls for the time of day.

Before a push, `npm run check` in `app/` runs the types, every test and [six made-up people's last 90 days](app/sim/README.md) side by side,
in about 20 seconds. `npm run phone` puts the newest commit on your Android phone, over cable or Wi-Fi, and keeps its data.

For Android there are two builds, and `npm run phone` makes the second. By hand, run `prebuild` again whenever you switch, because it decides what the app may ask for.

```bash
npx expo prebuild -p android                 # to share: asks for no SMS permission
SPENDIQ_SMS=1 npx expo prebuild -p android   # for your own phone, by cable: can read bank messages
npm run android
```

### On an iPhone

**The quick way, with no Mac and no Xcode.** Expo Go is a free app that runs SpendIQ straight from this code, and every change you save shows up on the phone.

1. Install Expo Go from the App Store, and sign in with a free Expo account.
2. In `app/`, run `npm install`, then `npx expo login` with the same account, then `npm run go`.
3. Point the iPhone's camera at the QR code. The phone and the computer need the same Wi-Fi. If they can't share one, run `npm run go -- --tunnel`.

The budget beside the camera and on the Lock Screen needs the full app, below.

**The full app.** Apple runs an app only after someone signs it, so there is nothing to download and open. You need a Mac with Xcode 27, a cable and an Apple account. A free account works, and the app then runs for 7 days before you install it again.

A person has to do these, even if an AI agent does the rest:

1. Open Xcode once, and add your Apple account in its settings, under Accounts.
2. Plug in the iPhone, unlock it and tap Trust.
3. On the iPhone, turn on Settings > Privacy & Security > Developer Mode. The switch appears once the phone has been connected to Xcode.

Then, in `app/`:

```bash
npm install
npx expo prebuild -p ios
npm run iphone -- "Name of your iPhone"      # leave the name out to pick from a list
```

If Apple says `com.spendiq.app` is taken, change `bundleIdentifier` in `app/app.json` and run the last two again. If the iPhone says the developer isn't trusted, allow it in Settings > General > VPN & Device Management.

To see what is left when Swiggy opens, make one automation in Apple's Shortcuts app: when Swiggy is opened, run immediately, "Show my budget". It needs iOS 17.

### Your own bank messages, on Android

Bank messages work with your own spends, not the sample month: pick a language on the first screen, and say yes when it asks to read them.

### Bank emails, on Android

From 1 January 2027 banks need not text payments of ₹500 or less, but they must email them. In the sample month, Add → Bank emails opens a sample inbox, with one forged email in it. For a real inbox:

1. In a Google Cloud project, turn on the Gmail API. It is free and needs no card.
2. In Google Auth Platform, choose External, and add the scope `gmail.readonly`. In testing, add your Gmail address as a test user. In production, up to 100 people can use it before Google has reviewed it.
3. Create an Android client with the package `com.spendiq.app` and the SHA-1 of the key that signs your build. There is no key or secret to put in the app.

If you pick an account and Google never asks for permission, the page shows Google's error number. `Google 10` means the package or SHA-1 in step 3 doesn't match your build.

Google warns that it hasn't verified the app: tap its "Go to" link. In testing, the permission also ends after seven days.

## Where Sarvam does the work

| What the person does | Sarvam products | Without a connection |
|---|---|---|
| Says "Biryani, paanch sau" before paying | Saaras v4, then `sarvam-105b`, and `sarvam-prism` when the category is unclear | Our own reader for typed prices in English, Hindi, Marathi and mixes |
| Asks, plans, moves money or leaves a note, up to three things in one sentence | Saaras v4, then `sarvam-105b`, which plans the picture and says one sentence. If no picture fits, a second call picks the payments | The same reader answers typed words |
| Tells it about a goal or a salary in one sentence | Saaras v4, then `sarvam-105b` with a JSON schema | The same reader |
| Hears the answer | Bulbul v4 Flash, streamed | The phone's own voice |
| Adds a statement, a receipt or a UPI Lite screenshot | Document AI Extract, then `sarvam-prism` for categories | Added by hand or from bank messages |

The model understands the words, and our own code does every sum. [`server/README.md`](server/README.md) has each endpoint.

## With thanks to

The line icons are from [Lucide](https://lucide.dev), and the typefaces are Figtree and Anek Devanagari. Their licences are in [`docs/licenses`](docs/licenses).

## Team

- Sakshi Dhenge: product and design
- Yogesh Maheshwari: build
