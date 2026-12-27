# SpendIQ

Spend smartly and stay on top of your budgets.

SpendIQ is an app for Android and iPhone that shows what you have left at the moment you are about to spend. It is our entry for Track 3 of the Sarvam Year-End Hackathon.

**Status:** a working prototype with sample data. Voice and document reading use built-in samples until the Sarvam key is connected.

## How it works

1. **See:** open a food or shopping app, and your phone shows the budget you have left beside its camera. On an iPhone, a one-time setup in Apple's Shortcuts app does this.
2. **Talk:** say what you want to buy. The voice coach tells you what it costs in hours of work and what it leaves for the month.
3. **Decide:** buy it, wait 24 hours, or put the money towards a goal.

## Planned features

- Spending added from bank and UPI messages, bank statements, UPI Lite screenshots and receipts
- Monthly budgets, savings goals and a spending calendar
- A voice coach in Hindi, English and Marathi
- A list of charges that repeat every month
- Grocery price comparison, using sample prices

## Privacy

- One-time passwords and personal messages are ignored on the phone.
- Budgets, balances and spending history stay on the phone, and Android does not copy them to a Google backup. What you say, type or upload is sent to Sarvam to be read, and so is each sentence it reads aloud, which can include an amount.
- The demo uses made-up data, and transfers to goals are simulated.

## Run it

You need Node 22.13 or newer.

```bash
cd app
npm install
npm run web
```

Open it in a wide browser window to get a demo phone, a pretend food app and controls for the time of day.

## Built with

Sarvam models for reading messages and documents, speech to text, conversation, text to speech and translation.

## Team

- Sakshi Dhenge: product and design
- Yogesh Maheshwari: build
