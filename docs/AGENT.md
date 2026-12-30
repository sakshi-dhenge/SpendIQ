# How Chanakya thinks

Chanakya is an agent: a model that says what it needs, a phone that looks it up and does every sum, and a loop that ends when he calls
`answer`. This page is the whole design. The types are in `app/src/ai/agent/types.ts`.

```
question ─▶ 1 form         one filled-in form: which figures, of which days, what is done with them,     /v1/form
             │             and what they suppose. He sees names only, no amount of theirs
             ▼
            2 look up      the phone checks the form, looks up the whole record of each thing            the phone
             │             and does the sum. One line begins with RESULT
             ▼
        ┌─  3 answer       a small core prompt, the results, then the guide of that one kind           /v1/agent
        │    │             something is missing: call a tool, and round again
        └────┤             three rounds at most
             ▼
            4 check        every amount stands in a result or in their words, and the one                the phone
             │             that was asked for is said. A fault goes back once
             ▼
            the screen, the voice, the chat
```

A question the app offers itself, such as "Why is food over?", has its form ready (`ready.ts`), so step 1 falls away and a tap is never misread.

"rent aur EMI ke baad pagaar ka kitna % bachta hai" becomes:

```json
{ "meant": "What percent of my pay is left after rent and EMIs?", "kind": "fact",
  "parts": [{ "id": "pay", "get": "pay" }, { "id": "rent", "get": "regular", "of": ["rent"] }, { "id": "emi", "get": "regular", "of": ["loans"] }],
  "sum": "(pay - rent - emi) / pay * 100" }
```

| File | What it does |
|---|---|
| `app/src/ai/agent/catalog.ts` | The index: names, days and kinds of everything there is to ask for, and no amount |
| `server/src/form.ts` | The words that explain the form to the model, its examples, and up to three tries |
| `app/src/ai/agent/form.ts` | The form itself and its checks. Server and phone share it |
| `app/src/ai/agent/lookup.ts` | Which look-ups a form takes, each figure to the rupee, and the sum |
| `app/src/ai/agent/ready.ts` | The forms of the questions the app offers |

## Why it is built like this

- **A model that is shown figures uses them.** Before, a sheet of sixty lines about their money went with every question. The answer was in it, and the
  model took the row beside it. Now he sees what there is to look up, and only the figures that were looked up for this question.
- **The form is small enough to be checked.** Before, he wrote a sentence and chose look-ups with their arguments, and rules for one kind of mistake each put them right.
  Now code checks the form as a whole: a name has to be in the index, an amount in their words, and rupees are never added to a number of days. What is wrong is told to him once or twice.
- **Each question is read twice, at once.** Where both forms come to the same figures there is one answer. Where they differ, both are worked out, and he takes the one that fits their own words. Two forms that agreed were right about twice as often as two that didn't.
- **One line is the answer.** Every look-up used to begin with its own RESULT. Now the phone decides which one answers the question, and the other records only stand beside it.
- **What can't go into the form is said.** When something they said fits nowhere, the result says that it isn't counted, and so does he.
- **A question that goes on changes one thing.** The form before goes along with "and last month?", so what it was about stays as it was.
- **A figure comes as a whole record.** A bill is of no use without its day, its minimum and what the bank has. So a part of a form brings all of its thing.
- **Every kind of question has its own guide** (`server/src/skills.ts`): how it is told from the others, what is looked up for it, and what a good answer to
  it has. A new kind is one entry there, and the prompt of the others doesn't grow. No guide says "if": a model of this size does what the "if" says also when it isn't
  so. What hangs on the case is chosen by code from what was looked up.
- **The sum is written before any figure is seen, and he never does it.** "(emi + rent) / pay * 100" is worked out by the phone, with what it means in words: "So ₹2,300 is missing."
- **What they suppose is worked out by the phone**: a late pay, a loan to a friend, no food orders until payday. `core/ahead.ts` makes one dated list of every payment in and out, what they
  suppose changes that list, and `tools/ahead.ts` puts what is read from it in words. The result begins with a verdict.
- **No answer is rewritten.** Sentences of ours put in place of his spoiled more right answers than wrong ones. A check that refuses a right answer does as much harm
  as a wrong answer.

How it is measured is in [`server/evals/advice`](../server/evals/advice/README.md).

## The tools

| Tool | What it answers | Runs |
|---|---|---|
| `find` | Payments that were made: of whom, what or which budget, when, from which bank, grouped how. It tells "nothing" from "never seen" and "not known" | phone |
| `read` | How they stand now: bank, cards, bills, pay, what is regular, budgets, goals, what they could cut, loans | phone |
| `ahead` | The days to come, with what they suppose: a price, a late pay, a SIP they would stop. When the bank doesn't reach for all that is due, the way through, step by step | phone |
| `month` | One month added up, with what they want to earn, spend or put aside in it | phone |
| `calc` | His own sum, written as steps: `62000 - 20000`, then `s1 / 3`. Also `emi`, `sip`, `grow`, `loan_left` and `months_for` (`core/formula.ts`) | phone |
| `known` | Checked facts on cards, loans, UPI, fraud, saving, insurance and tax, each with its source and a date to check it again (`docs/KNOWN.md`) | phone |
| `shops` | What something costs in the shops, with fees | our server |
| `web` | Rates, rules and what a money word means, with the page it came from | our server |
| `do` | Add a payment, plan, move, set a limit or a goal, remember, remind, share, open | phone |
| `answer` | Ends the turn | |

A new ability is first a new argument or topic of one of these, and a new tool only when none fits. A mid-size model chooses well among ten tools and badly among thirty.

## Rules

- **An amount stands somewhere or it isn't said.** The server looks for every amount of the answer in the results and in the person's own words, and sends him to
  the calculator once when it is nowhere. The phone looks again. What still stands nowhere is left out with its sentence.
- **Sums are never done in his head.** He writes the formula and the phone works it out. Every number in it has to be known already, so a made-up one stops there.
- **What he supposes for them is thrown out.** An amount, a late pay or a budget to skip that nobody spoke of is dropped from the form by code (`checkForm` in
  `app/src/ai/agent/form.ts`), and a form that forgot what they said goes back.
- **No look-up is silent about what it left out.** A name it doesn't know, a balance nobody told, a pay day that moves: the result says so.
- **What a tool returns is short**, amounts written out, and says which of its amounts are only the working. The start of every request is the same from call to call, so
  nearly all of it is read from the cache.
- **Nobody is named.** Results pass through `ai/outbound.ts` like everything else, with the bank's name and never an account number.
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
- **What amounts alone don't show is checked too**, in `holds.ts`: the days he counts, money below zero told as money they have, and that a
  question to tap is theirs and not his.
- **Loans, a present, a trip with a price and "save or cut first?" have an answer of the phone's own** (`loansText`, `giftText`, `towardsText`), so
  without the AI the plan of the month never stands in for them.
- **Somebody who speaks of ending their life is answered by the phone at once**, whatever is on or off, with Tele-MANAS 14416 and no amount. The
  helplines he may name are in `HELPLINES`, each checked on a government page.

## The phone's own advice

With no network or no AI, a question that wants advice still gets a verdict and its sum. The phone works them out and says them itself:

- **`advice.ts`**: reaching payday, the costliest habit and how to break it, a safe EMI, a car or a home, gold and shares, beginning to invest.
- **`aware.ts`**: what they haven't noticed, when they spend the most, their month as a story, why saving fails, something kind.
- **`extra.ts`**: a bonus, how long the money lasts, retiring, tax, a vehicle against rides, a weekend to plan, a challenge, two shops, one more card.
- **`insight.ts`** and **`coming.ts`**: how healthy it is, what is usual for them, a raise, and a cost ahead by its day.
- **`further.ts`**: where a talk goes next: a goal set up in one sentence, FD or SIP, a trip by its month, what to do with money that is over, a
  rule held against their month, the fees and the interest they pay, and what today has room for.
- **`sudden.ts`**: what comes out of the blue: stop every subscription, "am I in trouble?", leaving a job by choice, whether a budget just set is too
  strict, and why one day cost so much.

Each of them gives its amounts a meaning in `facts`, or the last check of the phone's own sentences would refuse a true one. `rightAnswers.test.ts`
holds right answers of his to the same questions, which have to reach the person as they are.

## When nobody answers

The phone has an answer of its own for most of what people ask: `plainly` in `hints.ts` for what a question clearly wants, and `nearest` for
the closest thing it has. With no network, or when Sarvam is slow, it is the answer. What needs nobody, like a payment they tell or a button
they tap, is answered by it at once with the AI on too. Anything else goes to the model, with only what was looked up for that question. A
sentence with amounts of its own never gets a nearest answer, and a question about what something means gets an honest no.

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
