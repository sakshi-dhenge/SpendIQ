# A made-up quarter against the app

Unit tests check one rule at a time. This lives 90 invented days (28 September to 26 December 2026, with Diwali) for six
people, feeds their messages to the app's real code, and compares the ledger with what really happened.

## Run it

Node 22.18 or newer, from `app/`:

    npm run sim              # everyone, about 7 seconds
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
- It is not in the normal run yet. When it passes, set `inEveryRun` to true in `floors.json`.

## Read the scores

| Score | Means |
|---|---|
| Found | Payments the app could know of that are in the ledger |
| False | Rows that were no payment, only moved money, or count one twice |
| Amount | Right after refunds and splitting |
| Budget, Place | Right for payments whose message names the payee, from the month they joined |
| Left over | Part of the money still under "unsorted" |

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
