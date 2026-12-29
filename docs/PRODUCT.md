# The product

What SpendIQ is for, who it is for, and what each screen has to answer. [CLAUDE.md](../CLAUDE.md) holds how the app treats
people and how we work, [DESIGN.md](DESIGN.md) how it looks and moves, [FEATURES.md](FEATURES.md) everything it does, and the
[README](../README.md) what is true today.

## The problem

People who pay by UPI hear about a small spend after the money is gone: in a bank text, or in a chart at the end of the month.
By then the answer can't change anything. No app speaks at the one moment when it still can, which is before they pay.

SpendIQ gets to know one person, speaks up when they are about to spend, and helps them put money into what is worth it to them
and save the rest. It is our entry for "Save More Money" in the Sarvam Year-End Hackathon.

## Who it is for

Someone aged 22 to 30, salaried, in India, who pays by UPI. They open the app with one thumb, in a queue, with little attention
to give. They speak English and one or two of ten Indian languages, often both in one sentence.

Success is that they save more, notice their own habits, change them, and need the app less over time.

## The one moment everything serves

The moment before paying. It has to work flawlessly before anything around it grows.

1. **Catch:** a shopping app opens, and the phone shows what is already spent on that this month, in a small black capsule
   beside its camera.
2. **Talk:** a tap opens a card with the month, and from there Chanakya. "Biryani, paanch sau" gets what that leaves for the
   month. The card itself never asks what they are buying.
3. **Decide:** it asks one thing, planned or just felt like it. Planned gets a plain yes or no. Felt like it also gets the goal,
   and a day to wait. What fits the month is never questioned.
4. **Act:** "Skip it" asks about how much it was, in one tap, and the next tap leaves the shopping app. The month keeps the list, and
   each skip can be changed or removed. A skip adds nothing to a goal by itself. One tap adds it to the goal's virtual wallet, while that budget still has the money.

Around it: a first run that finds pay and bills in bank messages, spend logging (statements, UPI Lite screenshots, receipts,
voice), up to four goals, the calendar, repeat charges and how to cancel them, and voice questions.

**The shopping helper** works for them between those moments. It compares a list they give with fees counted, and watches a
price they set. It speaks up on Home once, when there is something to decide.

## What each surface is for

Each one has a question the person brings, an answer they should have in three seconds, and something to do next. Fill in this
row before drawing a screen. A screen that can't fill it isn't ready to be drawn.

| Surface | The question they bring | The answer in three seconds | What they can do next |
|---|---|---|---|
| The capsule beside the camera | "How much has gone on this already?" | What this budget has paid this month, in green, amber or red | Nothing, or open it for the limit and the difference |
| A banner, when low or over | "Does this one matter?" | How little is left or how far over, and one fact from their own month | Nothing is asked. "Skip it" notes the skip, and a tap opens the card |
| The black card over a shop | "Where has it all gone?" | The amount, how far over or what is left, and the two places that got the most | "Skip it", or ask Chanakya aloud. Nothing is asked before a tap |
| After "Skip it" | "Do I have to work it out?" | Three amounts from what they usually pay there | One tap, type it, or leave it out. Then Undo, or leave the shop |
| The pause, if they switched it on | "Do I still want this?" | How far over, and what the goal still needs | "Not today", or one tap beside it to go in |
| The line after paying | "What did that do?" | Where the payment leaves the month | Nothing |
| Home | "Where does my month stand?" | What is left to spend | Two things to do at most, a budget, the microphone |
| A budget | "How is this one doing?" | What is left, or how far over | Its payments, and the months before |
| Skips, from Home or a past month | "Do I ever really stop?" | How many this month, about how much together, and how many banners ended in one | Change the amount or remove one, with Undo |
| Calendar | "What did that day cost?" | The day's amount | Another day by tap or slide, or a payment |
| Goals | "What is set aside, and when do I get there?" | The bank as what is free, what the virtual wallet holds and what bills and budgets need, then every goal as a row with its day | Put money aside in one tap and watch it move, open a goal for its line, or try what would bring the day closer |
| Where your money is | "How much can I really use?" | Every rupee of the bank in one place, and what is free | Add to the wallet, or choose what always stays in the bank |
| Chanakya | Anything, said or typed | His first sentence, which stands alone | One button, Undo, or the next question |
| Bank and cards | "What leaves next, and what is left after it?" | The account in front, with what it owes and by when | Swipe to another account |
| Ways to save | "How can I save more?" | One figure for what they could keep a month | Start one change, or talk it over |
| The month's recap, once there is enough to tell | "What happened this month?" | One thing at a time, from their own payments | Plan the next month, or ways to save |
| The widget | "What is left?", without opening the app | What is left this month | Open the app |
| The first run | "How much do I have to type?" | Their pay and bills, found in bank messages | Correct what is wrong |
| More | "What does it know, and what leaves my phone?" | What AI sees, what it knows about them, light or dark, alerts | Change or remove each one |

Alerts interrupt only when a budget is low or over. Today's build sends a banner once a day for each app, once more as a
payment app opens, and one line after the bank's text. How often is still open, so treat those counts as today's and not as
settled.

## What we leave out, and why

- **Paying, ordering, filling a cart, moving money.** We do every step except the last one, and the last tap is theirs. A goal's
  virtual wallet is a count of money that stays in their bank, and the app says so.
- **Guessing what they have, need or are about to do.** We see payments and nothing else. A line about somebody's kitchen read
  as a cheap joke, and a guess from an hour, an app or a payday is the same mistake.
- **Amounts for a day or a week, and costs in working days.** Money is the month's. Smaller units scold.
- **Streaks, badges, confetti and cheering.** Shame makes people avoid their money. One true consequence does more. The one badge
  is on the last page of the month's recap ([LEARNINGS.md](LEARNINGS.md) says why).
- **A bargain as a reason to buy.** A lower price waits until they have decided to buy, or it fits their month.
- **A question inside an alert.** In the seconds before paying, a nudge has to work for somebody who never taps it. Its one button,
  "Skip it", is there to use or not. How much it was is asked on our card, after that tap.
- **"Saved you ₹400".** A skip is money not spent that day, and nobody knows if it was spent the next. We say "₹400 or so, not spent".
- **Other languages in alerts over other apps.** They are English in every language of the app.
- **The name of a fund, share or policy.** Chanakya says which kind fits and why.
- **A second AI.** One Chanakya, with one prompt, one switch and one page about privacy.
- **Reading bank messages in the app we share.** Google can block a sideloaded app that asks for it.
- **A different look for each hour.** One light theme and one dark, the same all day.
- **Rare cases.** The main paths are finished and smooth first.

## How we know it works

Nobody's saving can be measured in a hackathon, so we check what leads to it.

| What has to hold | How it is checked |
|---|---|
| The moment before paying | On a real phone. Only that proves the capsule and the microphone, so say when you haven't used one |
| Every sum, and every sentence about money | `npm run sim`: thirteen invented people live 90 days, and each sentence is held against the truth |
| Chanakya answers the question that was asked | `npm run judge` marks 24 questions, `npm run talk` runs whole conversations, and `alone.test.ts` keeps the questions strangers asked |
| Nothing private leaves | `canary.test.ts` sends an invented person, clinic, phone number and UPI ID through every call |
| The look holds | `design.test.ts` and `look.test.ts`, then the check at the end of [DESIGN.md](DESIGN.md) |
| A hard month | Each screen with an overspent month, an empty one, long Hindi and a small phone |
| A stranger can use it | The live link, opened with no server and no explanation |

`npm run check` in `app/` runs the types, every test and the 90 days before a push. What is not yet proven is listed under
"Where it stands" in the README. Keep that list true.

## What the judges score, and what we show

Entries close at 12 AM IST on 30 December 2026. The judges see mostly a 60-second video, so each thing below has to be visible
there and make sense as a still.

| They score | What we show |
|---|---|
| It works | The live link and the APK. Every Sarvam call has a fallback, so nothing blocks buying. A demo beats a promise |
| How deeply it uses Sarvam | Each Sarvam product has a job only it does: hearing mixed speech, the agent with tools, reading a sentence into amounts, sorting, the voice, documents. "How Sarvam does this" under an answer shows it. The README table has each call |
| Useful | The answer comes before the money goes, and the fix is one tap. "How can I save more?" is answered from their own habits |
| Original | It speaks over the shop itself. Pictures are made of their own payments and regroup with the question. The phone does every sum and checks every number he says |
| Polished | One language on all four surfaces, in light and in dark, with motion that explains |
| Clear in 60 seconds | One story: a shop opens, the capsule shows the month, "Biryani, paanch sau", the answer, a skip, and the goal moves |
