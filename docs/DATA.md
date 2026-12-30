# How the data flows

Five layers. Each one only knows the layer under it, so a new source, a new insight or another AI plugs in without touching
the rest. Everything but the last runs on the phone.

```
  bank texts    bank emails    statements, receipts, voice          1. Sources
       \             |             /
        what each message means, in one shape                       2. Readers       core/bankMessages.ts, mail.ts
                     |
        one row for one payment, whoever told it                    3. The ledger    core/money.ts, messageImport.ts, state/
                     |
        sums, insights, and who this person is                      4. Understanding core/, brain/insights/, brain/traits.ts
              /      |       \
         screens  coach  notifications, widget
                     |
        shops and amounts, people as tags, once they agree          5. AI            ai/outbound.ts, server
```

## 1. Sources: read what is new, once

| Source | Remembers | Asks for |
|---|---|---|
| Bank texts | `messagesReadAt` | Texts since then, and ten minutes before it |
| Bank emails, up to three Gmail accounts | For each account: `readAt`, and the ids it opened (`seen`) | Ids of mail from known banks in the last two days, then opens only the ones not in `seen` |

- Both are read when the app opens, when a text arrives while it runs, and about once an hour while it is closed
  (`guard/whileClosed.ts`). A text that arrives within 15 minutes of a shop or payment app being open is read at once
  (`GuardService.kt` starts `PaidTask.kt`), so the line after paying comes while they still hold the phone.
- Which shops are on the phone is asked whenever the app runs (`guard/apps.ts`) and only held in memory. The watcher gets every app of
  `core/apps.ts` whose budget is on, installed or not, so a shop counts from its first opening. One outside that list is known by its
  label, and is watched from the next time SpendIQ runs. The profile keeps only what they switched themselves (`profile.apps`).
- Opens of the shops they left on are counted by the phone's service (`Visits.kt`), kept for 14 days, and read by one insight.
- Banners that were really shown are counted beside them, at most one an hour for each app, and kept for 400 days, for "5 of 12 nudges ended in
  a skip". A skip keeps its shop and the range they picked (`Skip` in `core/types.ts`). `amount` is the middle of that range, for adding up, and
  0 when it was left out. A payment to that shop within two hours takes the skip back (`core/skips.ts`).
- History is read once: six months of texts and of emails (`FIRST_READ_DAYS`). It is read again only when our own rules get better: raise `READER`
  or `MAIL_READER`, and payments the person corrected stay as they are.
- An email forwarded from one account to another keeps its own id (`letters`), so it is one payment. Removing an account takes away
  only what no other account told.
- A read can stop anywhere. What it had read is kept, and the next one goes on from there.
- Nothing of a message is kept but what the readers make of it. No text of an email or an SMS is saved or logged.

### Statements

On Android and iPhone, `modules/statement-text` opens a digital PDF in the picker cache and returns positioned words and
page dimensions. Android uses [PdfBox-Android 2.0.27.0](https://github.com/TomRoush/PdfBox-Android) (Apache 2.0). iPhone
uses PDFKit. The password is used once, in memory. Scans without words stay on the phone.

With AI on, `core/statement/share.ts` redraws up to 15 pages from an allow list. Each grey rectangle replaces text.
The preview and PDF use the same positions. Only **Read it** sends the new PDF to Document AI. The upload code accepts
only a copy made here. The phone restores names and references locally. Each returned debit must match a printed day
and amount in paise and can count once.

- **Bank accounts** also need the same running balance, checked against the previous balance. Deposits count only in
  this check. With no opening balance the first debit needs review.
- **Credit cards** have no running balance. The second reading must agree on the date and rupee amount, down to the
  paisa. If a purchase total is printed, the purchases must add up to it. An instalment counts once as printed.
  Bill payments and credits stay out. If two purchases have the same date and amount, both need a match.

With AI off or a failed request the phone reads the table itself. It asks before adding unchecked debits, including
card purchases without a second reading. The reader uses column headings and positions. A bank name only identifies
the account. A table without recognisable columns may need manual entry.

## 2 and 3. One payment, one row

Every source ends in `mergeSpends`. It trusts evidence in this order: the same bank reference, then the same account, amount
and time, then the shop. When it can't tell, it keeps both and Home asks once. A refund comes off the payment it was for. A card
bill, a transfer between their own accounts and a wallet top up are never spending.

For statements, a bank reference and the amount come first. Otherwise the same shop and amount on the same account can
match a card posting up to three calendar days later. Each existing payment can take one statement row. Equal purchases
at different shops stay separate for review. Replayed lines use their stable ids even when the statement overlaps another.

What the bank says besides who, when and how much is read by `core/details.ts`: how it was paid, the service in between, the app,
the place, and the name the bank wrote. A fact is there only when a message says it, and never a UPI ID, a number or an email.
When two sources tell one payment, or a message is read again, `filled` adds what was missing and changes nothing else. Rows
saved before this simply lack the fields. `i18n/details.ts` turns them into a row's title, its one line, and the list on the
payment's own page, for every list in the app.

`npm run sim` lives 90 days for thirteen invented people, with texts and emails told in different orders, and compares the ledger with
what really happened. Run it after any change here.

The stores in `state/` are the only place where anything is saved. `world()` in `state/did.ts` hands all of it to layer 4 as
one `Ledger`. Pages, notifications and the coach read from there and never from a message.

A payment is about 300 bytes. Android's storage takes 2 MB for one store, which is some 6,500 payments, or three and a half years at
five a day. Older ones will need a table of their own before then.

## 4. Understanding, with plain code

- **Sums** are in `core/`: budgets, pace, accounts, renewals, what is free to save. One function for each, used everywhere.
- **Every rupee of the bank has one place** (`core/moneyNow.ts`): cards, bills before the next pay, budgets, what they always keep
  (`profile.cushion`), the goal's virtual wallet, and the rest is free. When it runs short, Free goes first, then the wallet, the cushion last.
- **A goal** (`core/goal.ts`) is payments marked for it (`Spend.goal`) and the rows of its virtual wallet (`Goal.wallet`), which only a tap adds.
  What they put in is kept, and what the bank covers is worked out each time, so the wallet fills again by itself.
- **Pay** (`core/pay.ts`) needs evidence: the bank says salary, a company sends a sum like it every month, or the same sum came three
  months running. One large credit is never pay.
- **Insights** are in `brain/insights/`, one small file each: `look(ledger, now)` returns facts, the payments that prove them,
  what it could save and where a tap leads. The words are apart, in `i18n/insights.ts`.
- **The person** is what they told us (`state/about.ts`), what their payments show (`brain/traits.ts`) and what they asked us
  not to mention (`quiet`). Each comes with its reason, and they can remove any of it on "What I know about you".

To add an insight: write `brain/insights/<name>.ts`, add it to the list in `index.ts`, write its words in `i18n/`, and
test one ledger where it speaks and one where it must not. Home, the coach and "Ways to save" pick it up by themselves.

`brain/ways.ts` turns the ones that keep money every month into the page "Ways to save". Home's row, the page and the coach all read
`waysOf`, so there is one sum. `brain/habits.ts` finds what they choose most and could do a little less of. In the first ten days of a month it looks at the month before, because a habit needs time to show.

### What a card gives back

`core/cards.ts` holds eight cards: percent, monthly cap, smallest order, the page it was read on and the day it was read. For six of
them that is the bank's own page. The two HDFC cards come from a third-party page, because the bank's couldn't be read, and the app says so.
What was unclear is left out, such as bill payments and "shopping" on HSBC Live+. Amazon Pay ICICI counts 3%, the rate without Prime.

- **Which card is which** comes from the bank's own message when it names the card (`core/cardNames.ts`), or from one question on the
  card's page (`state/cards.ts`). What they pick wins.
- **The sums** are ours: `cardFor` for one purchase, `cardWay` for a month. They take off what the month's cap has used, count a payment
  only when we know what it was paid with, and let the leaner of two months speak.
- **When it stays silent:** before "Buy it", when any card bill is late or part paid, and when the bank can't cover the purchase.
- **Rates hide 90 days after `checked`.** To renew one, read its page again, then change the numbers and the date together.

`PLATFORM_FEE` in the same file is the fee Swiggy and Zomato add to an order: ₹17.58 with tax, as reported in March 2026 and still the
newest figure we found on 29 December. It follows the same 90 days.

## 5. AI, without giving the person away

The phone finds and counts. AI does what code can't: understand a loose question, choose what to look at, and say one useful thing
about it. It never does a sum. It may repeat an amount, and the phone looks for every number he says in what was found.
[AGENT.md](AGENT.md) has the whole loop.

| | Goes | Never goes |
|---|---|---|
| Understanding a question (`/v1/form`; `/v1/prepare` for apps from before 31 December 2026) | Their words, the day, up to two earlier turns with the form each was put into, and the names of what there is to look up: budgets, banks, cards and the day their bill is due, regular payments and goals with their days, the next payday, up to 90 places they paid. A question the app offers itself skips this | Any amount that isn't in their words or an earlier turn. Names of people, health places and unknown payees (tags instead), emails, phone numbers, UPI IDs, account and card digits |
| Answering it (`/v1/agent`) | Their words, up to four earlier turns, the same names without the places, and what was looked up: short lines with amounts and the bank's name, up to 12 single payments in one look-up with day, place, bank and amount. The balance, card bills, pay and what is free only when they were looked up. For advice, up to 8 things we know. | The same names and numbers |
| Beside it, to our server only (`/v1/agent`) | Budgets, up to 24 places with amounts and counts, month totals, the goal. The server doesn't pass them to Sarvam | The same |
| The day (`/v1/notice`) | With AI on, at most once a day. Finished sentences of the phone: up to 10 facts it proved, 2 on where the month stands, 10 questions, up to 5 facts for each of 4 budgets that are low or over, and up to 8 things that would bring the picked goal closer, each with the days it wins. Which kinds they opened before | Any sentence with a person, a health place, or an unknown or mail-only name. The balance, pay, and how often an app was opened. The model chooses by marks such as `f1`, and the phone shows its own sentence |
| The month's pages (`/v1/recap`) | With AI on, once a day for a month that is opened. For each page the phone could draw: a fixed English title, its figures, and how unusual it is for them | The names of shops, people, goals and skipped things, single payments, and the charts. The model chooses the pages and their order |
| The month's story (`/v1/story`) | With AI on, at most once a day and only when the story is opened. Nothing in the app leads to it now. Three to five finished sentences with their amounts, to be said more warmly. The phone keeps its own sentence when a number in the new one differs | Names of people, health places and unknown payees (tags instead), individual payments |
| A search (`/v1/search`) | The words of the search, at most 120 characters | People's names, and a shop they paid or an amount of theirs that they didn't bring up |
| A bank or credit card statement | After preview and consent, only a new PDF with table headings, dates, methods, known shops, tags, amounts and balances | Original, password, names, contact details, branch, identifiers, credit limits, points and references |
| A recording, receipt or UPI Lite screenshot | All of it, and with a recording the names of budgets and usual shops | |
| A shop to sort (`/v1/places`) | Its name, if it was paid by card | Amounts, dates, anything only an email told |
| A line to read aloud (`/v1/speak`) | The sentence, with amounts rounded and in words | Lines that name a person |

- **Where it is enforced:** `ai/outbound.ts` makes everything that is sent, and `services/live.ts` takes nothing else but the live sound of the microphone. `ai/names.ts`
  decides who may be named: what we recognise as a shop, and nobody else. The server refuses `@`, six digits in a row and unknown
  fields. `ai/canary.test.ts` sends invented people through every call.
- **When:** questions and sorting wait for one switch, `useAI`. A yes in the sample month doesn't count for their own.
  Speaking to the first run or the price card sends that recording either way.
- **They can check:** "What AI sees" in More shows what a question would send now, made by the same code. What is looked up for it is only described.
- **Without it** the phone's own reader answers, with the same sums.

What it doesn't hide: this is one person's month, so we don't call it anonymous. An unusual name in their own words can slip past
the rules. Our server sees the phone's internet address, holds it in memory for about a minute to limit calls, and saves neither.

To give AI another job: make what it sends in `outbound.ts`, and add the call to the canary test.

## 6. A language

A sentence lives in a table in `i18n/`. Each table holds English, Hindi and Marathi, and `inEvery('itsName', { … })` makes room for the
other eight. Their words are in a folder each, such as `i18n/ta/`, and come in one bundle when somebody chooses that language
(`i18n/load.ts`), so the web page is no larger for anybody else. A sentence that is missing shows in English.

**A new sentence** goes into the English, Hindi and Marathi table first. `node scripts/langcheck.ts ta`, in `app/`, then lists what Tamil
lacks, and English, Hindi or a lost number left in what it has.

**A new language** needs one line in each of these. The types name most of the places that were missed.

| Where | What |
|---|---|
| `core/langs.ts` | Its code, its name as its speakers write it, and its alphabet if that is new |
| `i18n/load.ts`, `i18n/<code>/` | Its folder of words |
| `ui/letters.ts`, `ui/alphabets.ts` | Its three font files, and the height of its letters |
| `ai/inLanguage.ts` | How the model is told to write it, and its respectful "you" |
| `core/replyLang.ts` | A few everyday words, to know it when it is typed in English letters |
| `server/src/live.ts` | The voice that reads it |

`core/langs.test.ts`, `i18n/lang.test.ts`, `i18n/screen.test.ts` and `ai/agent/languages.test.ts` then run over it like over the others.

**Which language an answer comes in:** the letters of the question decide first, then its words. Only when it is typed in English letters
and neither tells does the server ask Sarvam's Language ID, with half a second to answer. If it can't tell, the answer is in the app's language.
