# A made-up quarter against the app

Unit tests check one rule at a time. This lives 90 invented days (28 September to 26 December 2026, with Diwali) for six
people, feeds their messages to the app's real code, and compares the ledger with what really happened.

## Run it

Node 22.18 or newer, from `app/`:

    npm run sim              # everyone, including the mailbox and blind test
    npm run sim -- student   # only the people with that word in their name

It prints the scores, the rules that must hold, and the ten misses with the most money in them. The whole report goes to
`sim/out/report.md`. It fails when a rule breaks or a score passes its floor in `floors.json`. When the app gets better,
raise the floor. The people never change between runs, so a changed number means changed app code.

    npm run sim -- finance   # the blind test, and the two people with investments, loans and insurance

## The blind test

`finance.ts` holds 256 labelled messages in the wording of 15 banks: investments, loans, insurance and bills, and 121 that
must not be taken for them (shops and people with misleading names, adverts, reminders, card bills). `blind.ts` scores the
app on them. In the lived months, `finance` also checks that none of that money is in "Spent", a day or Ask, and that all
of it is kept apart.

- **It must stay blind.** Whoever writes the app's rules sees the scores by kind, and never `finance.ts` or `out/blind.md`,
  which lists the misses.
- The normal run includes the blind scores while `inEveryRun` is true in `floors.json`.

## Read the scores

| Score | Means |
|---|---|
| Found | Payments the app could know of that are in the ledger |
| False | Rows that were no payment, only moved money, or count one twice |
| Amount | Right after refunds and splitting |
| Budget, Place | Right for payments whose message names the payee, from the month they joined |
| Left over | Part of the money still under "unsorted" |

## One payment, several sources

The mailbox run uses the same six quarters, before anyone splits a bill or teaches the app a name. It takes the bank
payments, shop orders and refunds, adds four close payments per person, and gives some purchases a statement row.
It sends one bank text, one email or both. The text-only run above still tests carrier resends, cash, noise and app restarts.

- `mailbox.ts` writes invented Gmail messages and keeps the expected bank balance and card bill separately. The emails
  go through `bankMail`. No inbox, network or model is used.
- `once.ts` reads texts first, email first, in delivery order, in groups of seven with the statement first, with email
  twice, and with email connected on day 60. Every run uses the app's import, matching and account code.
- Each source ID leads back to the payment that made it. Two rows for one payment count as a duplicate. A row with
  two owners is a wrong join. A missing source also fails, even if the final amount is right.
- The six runs must agree on the sources of each row, time, reference, account, shop, budget, item, refunds, net
  amount, balances and card dues. The first source keeps its own row ID. Row order and which source came first can vary.
- The scores count each check in each run. The balance score includes a known miss. On 25 December one debit of ₹240
  was already in a bank balance, but both alerts reached the phone later and neither gave the time. The app subtracts
  it again. Every unexplained balance difference fails the run.

## How it works

- `people.ts` says how each one lives, `life.ts` turns that into messages and the truth, and `messages.ts` and `shops.ts`
  hold the wording. They follow what banks send, not the reader's rules. Keep it so, or the app marks its own work.
- `phone.ts` is the phone: a clock, an inbox, a disk and a permission. Each start loads every module again, as a new process.
- `months.ts` lives each quarter three ways: read once at the end, read daily, and read daily by someone who also shares
  bills, moves shops, tells it things and adds a statement. The app is killed in the middle of a read, updated, refused
  permission, and called twice for one message.
- `match.ts` pairs payments with rows by amount and time only.

To add a case, add a line to a person in `people.ts`. A new bank or wording goes in `messages.ts`.

## What it can't tell

- Whether real messages look like these. A bank's new wording has to be added by hand.
- How well the AI sorts shops. A stand-in answers correctly for most of them and stays silent about the rest.
- How well screenshots, statements and speech are read. They arrive here already read.
- What the screens draw. The Calendar's sums are repeated here as `calendar.tsx` does them.
