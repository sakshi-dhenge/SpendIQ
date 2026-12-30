# What SpendIQ reads, keeps and sends

The short version is in the [README](../README.md#privacy). This page has all of it.
[DATA.md](DATA.md) says where each rule lives in the code.

## What is read, and where it stays

- Bank messages are read only in our own Android build, only after you allow it, and only on the phone. Messages from
  phone numbers and one-time passwords are ignored. The shop, amount, date, payment reference, what was bought, how it was
  paid, and the last balance and card bill are kept, never the text. If you turned on AI, the name of a shop nobody could place goes to
  Sarvam to be sorted, without an amount or a date. The APK we share can't read messages at all.
- Bank emails are read only after you choose a Gmail account (up to three), and only on the phone, straight from Google.
  The app asks Gmail for mail from known banks, and uses an email only when Google's own check says the bank sent it. It
  keeps the amount, place, date, reference, how it was paid, balance and card bill, never the email. No email goes to a server or to AI,
  and a shop's name learnt only from an email isn't sent either, not even to be read aloud. The page counts every email it
  opened, and one tap stops it, ends the permission at Google, and removes what it added.
- **How it was paid** is what a payment's own page shows: UPI, a card, net banking or a cash machine, the payment service in
  between, the app if the bank names it, the branch or city, the order number, and the shop's name as the bank wrote it. All of
  it stays on the phone and none of it goes to AI. A UPI ID is often a phone number, so it is never kept. Of an ID only the
  service it is with stays, such as "Google Pay".
- On Android both are read when you open the app, and about once an hour while it is closed, so the widget and the
  notifications stay up to date. Bank messages are also read when one arrives within 15 minutes of a shop or payment app being open. Turn either one off, and the phone stops looking for it.
- On Android the phone's own list of opened apps is checked while the screen is on. Of all of it, only the times you opened a shop you left on are
  kept, for two weeks, to say "Opened Swiggy 5 times, paid twice". They stay on the phone, unless you ask Chanakya about that line.
  When a budget banner was shown over one of these shops is kept for about a year, on the phone only, to say how many ended in a skip.
- On Android the app looks up which apps on the phone have an icon, to list the shops among them under your budgets. It does so
  whenever it runs, also in the background. The rest of the list is dropped at once. What you switch on or off is saved, and so is the
  list of shops to watch for, only on the phone. None of it is sent.
- Your payments are saved on the phone only, and Android doesn't copy them to a Google backup.
- **In the live demo** what you change is saved in your browser, one copy for each invented person, and no other visitor sees it.
  There is no sign-in, and our server doesn't keep who you are or what you changed. "Start this month again" removes the copy of the month that
  is open, and clearing the site's data in your browser removes all of them. If the browser can't save, they last until you refresh.
- **How many people open SpendIQ is counted, not who.** Once a day the app or the demo tells our server "opened for the first time" or "opened on another
  day", and the download page tells it that Download was tapped. The server also counts how many questions Chanakya got. It keeps one number a day for each
  of these, by country, and for the demo by the kind of site the visitor came from, such as GitHub or Google. No id is made for you, and no
  address, phone model, question or amount is kept with it. The code is [`seen.ts`](../server/src/seen.ts).
- **The demo's code comes from two places.** The page itself comes from our address on Cloudflare. Its first script files come from jsDelivr, a public network that is closer to
  most visitors, and are checked against a fingerprint before they run. jsDelivr sees a request for a file, as any host does, and nothing you do in the demo.

## What goes to AI

**AI is off until you turn it on**, with one switch. A yes in the sample month doesn't count for your own money.

- **What goes with a question:** your words, up to four earlier questions and answers of that chat with the amounts in them, and the names of what there is to look
  up: your budgets, banks, cards, regular payments and goals with their days, the day your next pay is expected, since when payments were seen, and up to 90 places you paid. With them go your budgets with
  what was spent, the places where most money went, the totals of earlier months, and a few things you told it, such as rent or a gym you want
  to keep. The names are what Sarvam reads to understand the question. What you told it, what it noticed, such as most shopping being at weekends, and the budget nearest
  its limit go to Sarvam only when you ask for advice, or when the question is of no usual kind. A rent or a loan is in there with its amount. The other amounts beside them
  reach only our server, which keeps nothing.
- **What is looked up for it:** the AI says what it needs, your phone looks that up, and only those lines go to Sarvam. "What did food take
  this month?" sends that total, how many payments it was, the largest, the month before and the limit. Up to 12 single payments can be
  in one look-up: day, place, bank and amount. When you ask what came in, it is the day, bank and amount of up to 12 sums.
- **Which language it is:** when a question is typed in English letters and the phone can't tell the language, Sarvam's Language ID gets
  the same words, with the same names already hidden, and nothing else.
- **How your money stands:** the balance, the card bills and their days, your pay, regular payments, and what is free after all of
  them go when a question needs them, such as "can I buy it?", as amounts with the bank's name and never an account number. "What AI sees" shows
  the lines these are taken from.
- **What never goes with it:** phone numbers, emails, UPI IDs, and account and card numbers. People, clinics and payees we
  don't recognise go as tags such as `person_1`, and the names of people you pay stay on the phone. The one exception is a
  name you say aloud: it goes to Sarvam in the recording. A rule can also miss an unusual name that you type yourself.
- For **bank and credit card statements**, your phone opens the PDF. The password is used only to open this file. The phone draws a new
  copy with grey bars in place of personal details, account and card numbers, addresses, references, credit limits, reward points and unknown words.
  People get tags such as `person_1`. With AI on, you see the copy first. Only when you tap **Read it** does Sarvam
  Document AI get the copy, including dates, payment methods, known shops, rupee amounts and bank balances. The original stays on
  your phone. A scan without text cannot be sent. With AI off or if the request fails, the phone tries the table itself.
- **What goes whole:** a recording, because it has to be written down before anyone can be hidden in it, and a receipt
  or UPI Lite screenshot you choose to upload. While AI is on, the names of your budgets and usual shops go with a recording so they
  are spelt right. The first-run questions and the price card also send what you say into the microphone, with the switch
  off too.
- **What is read aloud:** Sarvam's voice gets the sentence with rounded amounts in words. A sentence that names a person
  is read by the phone's own voice.
- **A search of the web:** only the words of the search and its language go, at most 120 characters. The phone refuses a
  search that names a person, a shop you paid that you didn't bring up, or an amount of yours that you didn't say. The
  search runs at Sarvam, in a conversation that holds nothing else, and our server deletes that conversation as soon as the pages are back.
  If the search is about a mutual fund or a currency, our server also sends the fund's name to mfapi.in or the currency's code to
  frankfurter.dev, and nothing else.
- **What today is made of:** at most once a day, up to about 40 finished sentences and questions about your month, such as "10 orders this
  month, about ₹270 each". They hold shops, amounts, your goal, what would bring it closer, such as "Put ₹5,000 aside today", and the name of a card, and sometimes one large payment. A sentence that
  names a person, a clinic or a payee we don't recognise isn't sent at all, and neither is your balance, your pay or how often you
  opened an app. Which kinds of sentence you opened before goes along. "What AI sees" lists today's.
- **Your month's pages:** when you open them, once a day. Up to 15 short English lines with totals and counts, such as "10 payments under
  ₹200", so that the ones that say most about this month come first. No shop, person, goal name or single payment.
- **Your month in 30 seconds:** three to five finished sentences about the month, with shops and amounts and with tags in
  place of people. Only when the story is opened, and nothing in the app leads to it now.
- **A price search** can carry your usual pack or shoe size, and nothing else about you.

## How you can check

"What AI sees" in More shows what a question would send right now, made by the same code. What is looked up for
it isn't known before you ask, so that is described there and not shown. Under an answer from
Chanakya, one tap shows what he did to get there.

## What we don't claim

- This is still a picture of one person's month, so we don't call it anonymous.
- Our server sees the phone's internet address, holds it in memory for about a minute to limit calls, and saves neither
  the address nor what was asked.
- Sarvam keeps what it is sent for a period it sets. [The server's notes](../server/README.md#privacy) say what we read
  about that, and what to set before a public launch.

## Where it is enforced

Everything that goes to our server is made in one file, [`outbound.ts`](../app/src/ai/outbound.ts), except the live sound of the microphone, which goes as it is. Any text with an `@` or six
digits in a row is held back there, and the server refuses the same. A test,
[`canary.test.ts`](../app/src/ai/canary.test.ts), sends an invented person, clinic, phone number and UPI ID through the
calls for questions, recordings, uploads, shop names, prices and speech, and fails if one gets out.
