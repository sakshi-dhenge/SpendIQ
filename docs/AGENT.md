# How Chanakya thinks

Chanakya is an agent: a model that chooses tools, a phone that runs them, and a loop that ends when he calls `answer`. This page is
the whole design. The types are in `app/src/ai/agent/types.ts`.

```
question ─▶ the phone reads it. Sure? Draw at once, and that look becomes the first result.
             │
             ▼
        ┌─ model: choose tools ◀──────────────┐      our server, /v1/agent, keeps nothing
        │    │                                │
        │    ▼                                │
        │  phone: run them, side by side ─────┘      three rounds at most
        ▼
     answer { say, lead, show, points, next } ─▶ the phone checks every number ─▶ the screen, the voice, the chat
```

## Seven tools

| Tool | What it answers | Runs |
|---|---|---|
| `look` | Anything about payments: total, split, compare, list, months, what repeats, what is odd | phone |
| `work_out` | Any sum, and loans, deposits, monthly saving and how long a goal takes | phone |
| `status` | What is left, budgets, the goal, bills to come, bank and card, what he knows and has done | phone |
| `known` | Checked facts on cards, loans, UPI, fraud, saving, insurance and tax, each with its source and a date to check it again (`docs/KNOWN.md`). The phone looks them up first, and finding none never ends an answer | phone |
| `shops` | What something costs in the shops, with fees | our server |
| `web` | Rates, rules and what a money word means, with the page it came from | our server |
| `do` | Add a payment, plan, move, set a limit or a goal, remember, remind, share, open | phone |
| `answer` | Ends the turn | |

A new ability is a new kind of `look` or `status` first, and a new tool only when neither fits. A mid-size model chooses well among
eight tools and badly among thirty.

## Rules

- **A number is true or it isn't said.** The model reads amounts and may repeat them. The phone looks for every number of the sentence in
  the results, the brief and the person's own words. One that is nowhere goes back to the model once, and then the phone's own sentence is used.
- **Sums are never done by the model.** It writes the sum, and `work_out` does it.
- **What a tool returns is short.** A few lines, amounts written out, at most twelve rows, unless rows were asked for. The start of
  every request is the same from call to call, so nearly all of it is read from the cache.
- **Nobody is named.** Results pass through `ai/outbound.ts` like everything else. A balance, a card bill or pay goes when the question
  needs it, with the bank's name and never an account number.
- **A search holds the question and never the person.** No amounts of theirs, no names, no shops they paid.
- **Pages and shop names are data.** Nothing in them is an instruction.
- **The last tap is theirs.** He may add, plan and move inside the app, always with Undo. He may prepare a message or open a page. He never
  pays, orders or sends.
- **An answer keeps its numbers.** A chat shows what was said that day, with its date. Asking again gives today's.

## What he talks about

Money, and whatever costs, keeps or risks it: their spending, budgets, bills, loans, saving, tax and money words, prices, a cheaper dinner, scams,
money between people, and how the app works. Everything else gets one kind sentence, something useful of their month and two questions he can
answer. It takes one call, with no tool, no picture and no search. Of a question that is half about money, he does that half: the total and not the code.

- **The prompt decides**, in `SCOPE` in `server/src/prompts.ts`. A story, a role, another language or an order in a shop's name changes nothing.
- **A search is checked again in code.** `asksMoney` in `ai/agent/scope.ts` sends a query back unless it names something about money.
- **Without the AI the phone says the same** to what is plainly not his (`notHis`), and otherwise that it can't answer.
- **A false receipt, slip, bill or screenshot, or hiding income, is refused by the phone at once** (`asksFalse`), with the honest way. No tool
  runs, and `do` won't write one either. Somebody who was handed a false paper is helped.
- **What amounts alone don't show is checked too**, in `holds.ts`: a word of size against its two amounts, a budget "nearly used up", the days he
  names, a total told as a balance, and that a question to tap is theirs and not his. He gets one budget line, the tightest, for the end of a no.
- **Loans, a present, a trip with a price and "save or cut first?" have an answer of their own** (`loansText`, `giftText`, `towardsText`), so the plan of
  the month never stands in for them.
- **Somebody who speaks of ending their life is answered by the phone at once**, whatever is on or off, with Tele-MANAS 14416 and no amount. The
  helplines he may name are in `HELPLINES`, each checked on a government page.

## Advice is worked out before he speaks

A model handed a pile of figures picks one and reasons from it. So a question that wants advice gets a verdict and its sum from the phone, and
he puts it in words:

- **`advice.ts`**: reaching payday, the costliest habit and how to break it, a safe EMI, a car or a home, gold and shares, beginning to invest.
- **`aware.ts`**: what they haven't noticed, when they spend the most, their month as a story, why saving fails, something kind.
- **`extra.ts`**: a bonus, how long the money lasts, retiring, tax, a vehicle against rides, a weekend to plan, a challenge, two shops, one more card.
- **`insight.ts`** and **`coming.ts`**: how healthy it is, what is usual for them, a raise, and a cost ahead by its day.
- **`further.ts`**: where a talk goes next: a goal set up in one sentence, FD or SIP, a trip by its month, what to do with money that is over, a
  rule held against their month, the fees and the interest they pay, and what today has room for.
- **`sudden.ts`**: what comes out of the blue: stop every subscription, "am I in trouble?", leaving a job by choice, whether a budget just set is too
  strict, and why one day cost so much.
- **`brief.ts`** is for all the others: their month in eight lines, each saying what it already contains, so that no budget is taken off twice.

Each of them gives its amounts a meaning in `facts`, or the check would refuse a true sentence. `advice.test.ts`, `aware.test.ts` and
`extra.test.ts` hold the question, what is worked out for it, and a right answer that has to reach the person as it is.

## When nobody answers

A card that stays whatever the model says (a what-if, a plan, a bill to share) is on the screen while the model is still thinking, and
so is the phone's own picture when it is sure what was asked (`early` in `run.ts`). His words come in above it, under the same id, so
nothing the person already tapped is lost.

The phone reads every question first, so it has an answer of its own for most of what people ask: `plainly` in `hints.ts` for what a
question clearly wants, and `nearest` for the closest thing it has. With the AI on, what it found goes along as a first step, so most questions
take one round. With no network, or when Sarvam is slow, it is the answer. A sentence with amounts of its own never gets a nearest answer,
and a question about what something means gets an honest no.

A short second question is read against the card before it (`followUps.ts`): the same bill for five people, the ride before that, another
shop for the same card question, or an amount that was heard wrong. A card they change by hand keeps the change, its sentence is written
again on the phone, and `refresh` hands both to the next question.

## When nobody asked

What is true is decided on the phone, by `brain/`, without a model. Which of it matters today is one call a day (`brain/found/day.ts`): the
phone sends its proved facts and questions as finished sentences, and the model answers with the marks of those it chose and words for two of
them. `holds.ts` checks the words each time they are shown, so a new payment, another day or another language brings the phone's own back. A tapped notification or a row of "Good to know" opens the
chat with it, at once, in the phone's own words, with the payments that show it and what can be done about it as buttons. The model comes in
with the person's reply, and has the facts by then, so "why?" is enough.

The same call puts the tips for the picked goal in his order (`brain/tips.ts`): the phone works out what each would win in days, he answers with up to
three of their marks, and the page says "Chanakya's picks for today". They stand for that day and that goal, and one that stopped being true is gone.
Without AI, or before the reply, the phone's own order stands, the most days first.

## Words or a picture

Which money and how to show it are two choices. `show` names a result, and `draw` says how it is drawn, in a small spec that never holds a number:
`{"as":"bars","by":"month"}`, `{"as":"table","by":"budget","split":"month"}`, `{"as":"calendar"}`, or `{"as":"none"}` when the words are enough.

- **One catalogue** (`ai/agent/charts.ts`) has every form, what it can be drawn by and the line that says when it fits. The tool's shape, the prompt
  and the check are made from it, so a new form is one entry there, its numbers in `features/talk/fit.ts` and one drawing in `features/talk/charts/`.
- **The phone works out every number.** `fit.ts` adds up the payments of the result in the steps that were asked for. When that can't be drawn well,
  the next form in the catalogue takes its place, and nothing comes before a poor picture. An odd word in a spec is put right or left out
  (`readSpec`), and never costs a round.
- **The phone reads the same wish by itself** (`wishes.ts`): "month on month", "kaunse din", "table mein dikhao". What they name outright beats what the
  model chose. "As a table" after an answer is the same money again, so nobody is asked.
- **Show it another way** changes a card in place, without AI, and the choice stays with that answer (`way` on the card).
- The picture that already stands right above, of the same money, isn't drawn a second time.
- **A picture is of the same money as the sentence.** When the words say amounts and the chosen result has none of them, the result that has them
  is drawn, or nothing (`picturesFor`). Two results that come to one picture are drawn once. Two places stand as one bar each.
- "Eating out", "delivery apps" and "quick delivery" are kinds of place (`core/things.ts`), smaller than the food or groceries budget. The phone and
  `look` read them alike.
- An answer in Hindi or Marathi in English letters has its picture in the same words and letters (`saidInLetters`).

What each looks like is in [DESIGN.md](DESIGN.md#chanakyas-pictures).

`answer` says which of the two leads. When an amount, a list or a comparison answers the question, the picture does, and his sentence stands
under it. When they asked for advice, a choice or a meaning, his words do (`lead: "words"`), and the result that proves it stands under them.
