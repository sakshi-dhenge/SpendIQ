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
        a sheet with no names, sent only when they ask              5. AI            brain/forAI.ts, server /v1/advise
```

## 1. Sources: read what is new, once

| Source | Remembers | Asks for |
|---|---|---|
| Bank texts | `messagesReadAt` | Texts since then, and ten minutes before it |
| Bank emails, up to three Gmail accounts | For each account: `readAt`, and the ids it opened (`seen`) | Ids of mail from known banks in the last two days, then opens only the ones not in `seen` |

- Both are read when the app opens, when a text arrives while it runs, and about once an hour while it is closed
  (`guard/whileClosed.ts`).
- History is read once: 90 days of texts and of emails. It is read again only when our own rules get better: raise `READER`
  or `MAIL_READER`, and payments the person corrected stay as they are.
- An email forwarded from one account to another keeps its own id (`letters`), so it is one payment. Removing an account takes away
  only what no other account told.
- A read can stop anywhere. What it had read is kept, and the next one goes on from there.
- Nothing of a message is kept but what the readers make of it. No text of an email or an SMS is saved or logged.

## 2 and 3. One payment, one row

Every source ends in `mergeSpends`. It trusts evidence in this order: the same bank reference, then the same account, amount
and time, then the shop. When it can't tell, it keeps both and Home asks once. A refund comes off the payment it was for. A card
bill, a transfer between their own accounts and a wallet top up are never spending.

`npm run sim` lives 90 days for thirteen invented people, with texts and emails told in different orders, and compares the ledger with
what really happened. Run it after any change here.

The stores in `state/` are the only place where anything is saved. `world()` in `state/did.ts` hands all of it to layer 4 as
one `Ledger`. Pages, notifications and the coach read from there and never from a message.

A payment is about 280 bytes. Android's storage takes 2 MB for one store, which is some 7,000 payments, or four years at five a
day. Older ones will need a table of their own before then.

## 4. Understanding, with plain code

- **Sums** are in `core/`: budgets, pace, accounts, renewals, what is free to save. One function for each, used everywhere.
- **Insights** are in `brain/insights/`, one small file each: `look(ledger, now)` returns facts, the payments that prove them,
  what it could save and where a tap leads. The words are apart, in `i18n/insights.ts`.
- **The person** is what they told us (`state/about.ts`), what their payments show (`brain/traits.ts`) and what they asked us
  not to mention (`quiet`). Each comes with its reason, and they can remove any of it on "What I know about you".

To add an insight: write `brain/insights/<name>.ts`, add it to the list in `index.ts`, write its words in three languages, and
test one ledger where it speaks and one where it must not. Home, the coach and "Ways to save" pick it up by themselves.

`brain/ways.ts` turns the ones that keep money every month into the page "Ways to save". Home's row, the page and the coach all read
`waysOf`, so there is one sum. In the first ten days of a month it looks at the month before, because a habit needs time to show.

## 5. AI, without giving the person away

The phone finds and counts. AI is for what code can't do well: choosing which change suits this person first, and saying one
small step the way a friend would. Today it writes the tips on "Ways to save".

- **What goes:** a note made only of the fixed words in `brain/forAI.ts`. Swiggy is `food_app_1`, ₹1,831 is `amount_5` with
  "about 10% of the month", and 23 December at 9 pm is "often, in the evening". The server refuses a note with anything else in it.
- **What comes back:** tips with the same tags. The server and then the phone drop a tip that holds a number, a shop's name or
  another way's tag. The phone writes the real names in last.
- **When:** never until they turn it on. Then once each time "Ways to save" is opened, and not if the note hasn't changed. Off
  forgets the last one. A yes in the sample month doesn't count for their own.
- **They can check:** "What AI sees" in More shows the swaps with their own payments, and the whole note as it went.
- **Without it** the page has the same ways and the same sum, with the phone's own words. AI never adds a way or a rupee.

What it doesn't hide: a note is a sketch of one person's month (orders in the evening, a budget that is low), so we don't call it
anonymous data. Our server also sees the phone's internet address. It holds that in memory for about
a minute to limit calls, and saves neither.

To give AI another job: build its note from the words in `forAI.ts`, add the words it needs there and nowhere else, and let
`fillIn` read the answer.
