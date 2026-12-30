# SpendIQ

A money companion for people in India who pay by UPI. It gets to know one person, speaks up when they are about to
spend, and helps them put money into what is worth it to them and save the rest.

It is our entry for "Save More Money" in the Sarvam Year-End Hackathon, which closes at 12 AM IST on 30 December 2026.
Judges look at whether it works, how deeply it uses Sarvam, usefulness, originality and polish, mostly in a 60-second video.

| Read | Before | It holds |
|---|---|---|
| [docs/PRODUCT.md](docs/PRODUCT.md) | Adding or changing what the app does | The problem, the question each screen answers, what we leave out, what the judges score |
| [docs/DESIGN.md](docs/DESIGN.md) | Drawing or changing a screen, an alert or a movement | The design language: the sky, the answer, cards, type, colour, space, pieces, motion |
| [docs/LEARNINGS.md](docs/LEARNINGS.md) | Changing a screen or a sentence | The feedback we got and the mistakes we made. Add to it when either happens again |

## What we are aiming for

- **For the person:** they are 22 to 30, salaried, and hear about small spends after the money is gone. Success is that
  they save more, notice their own habits, change them, and need the app less over time.
- **For the product:** best in class, not good for a hackathon. Useful first, then elegant, calm and smooth. It feels
  alive because it is proactive, easy to talk to, and clearly built around this one person.
- **For the look:** somebody who has seen every money app says "I haven't seen that before", and still understands the number
  in a second. Polished, premium and well thought out in every detail, in light and in dark, and one language on all four
  surfaces: the app, Chanakya, the card and banners over other apps, and the phone's own alert and widget.
- **For the hackathon:** we are here to win this track. Research deeply, rebuild a part from scratch when it deserves it,
  and keep polishing past good enough. A version that works stays ready at every step, because a demo beats a promise.

The heart is the moment before paying: **catch** it as a shopping app opens, let them **talk**, help them **decide** with one
question, and **act** on the answer. It has to work flawlessly before anything around it grows.

## How it treats people

- **Come to them.** Show the right thing for this hour and this point in the month, with its reason above it. What a screen
  says changes with the hour. How it looks does not.
- **Do the work.** Offer the fix as one tap: "Cover it from Shopping", not a report that the budget is over.
- **Make them think, never feel judged.** One true consequence beats a list. Ask at most one question, and only when the
  answer matters. A planned treat is fine. Buying is always one tap, and so is walking away. Shame makes people avoid
  their money, and general advice gets ignored.
- **Know them.** Build the picture from their own words, choices and habits, on the phone. Show why we think each thing,
  and let them correct or remove it everywhere. Never guess a need from an hour, an app or a payday, and never say what they
  have at home, eat, need or are about to do. We see payments and nothing else.
- **A bargain is not a reason.** A lower price stays hidden until they have decided to buy, or it fits their month.
- **Grow better habits.** One small change at a time, chosen by them. Notice what they were glad to have bought, not only
  what they skipped.
- **Talking is the fastest way in.** Anything the app does can be said in English, Hindi or Marathi, and equally tapped
  or typed. The voice is calm and exact: short sentences, real numbers, no scolding, nothing cute or
  homely. If a line would look cheap in a bank's best app, cut it.
- **Silence is the default.** An alert carries the answer to where the person already is, and speaking up has to be earned.

## Take each point of view before calling a change done

One at a time, in this order. Each is a person with questions and a reason to say no. A change is done when none of them does.

1. **The person paying** is 22 to 30, pays by UPI, and has one thumb and a few seconds in a queue. Do I get the number without
   reading? Is the next tap under my thumb? They say no to a second look, a second question, or a line that judges or guesses.
2. **The product lead** asks whether this changes what happens before the money goes, and which row of
   [docs/PRODUCT.md](docs/PRODUCT.md) it serves. Does it use what the app already knows, say why, and learn from a no? They say
   no to something that only reports, and to growing the edges while the moment of paying has a rough spot.
3. **The UX designer** asks what is seen first, what the next tap is, and how it looks in an empty month, an overspent one and
   in Hindi at 360 wide. They say no when the first thing seen isn't the answer, or a tap repeats what was tapped.
4. **The visual designer** asks whether every size, gap, corner and colour is from the one scale, whether things line up, and
   whether the whole screen is used well from 360 to 430 wide, in light and in dark. They say no to a value made for one page.
5. **The motion designer** asks where it came from, where it goes, and whether a finger can interrupt it. They say no when
   something appears from nowhere, jumps, loops, or makes a tap wait.
6. **The engineer** asks whether it holds 120 Hz, keeps memory flat, gives each fact one home and a source, and is the simplest
   complete form. They say no to a sum done in two places, a second way to do one thing, and code for a case nobody has.
7. **The privacy-minded friend** asks what leaves the phone because of this, and whether every page that makes a promise still
   tells the truth. They say no to anything that goes round `outbound.ts`, or sounds better than it is.
8. **The judge** has 60 seconds. Does it work on screen, does Sarvam do something only it can, is it useful, original and
   polished, and is it clear as a still? They say no to a promise where a demo should be.

When you find a bolder idea that only an app that knows this person could have, say so. Keep the code beneath it plain.

## Taste

[docs/DESIGN.md](docs/DESIGN.md) is the one home of the look, and `design.test.ts` and `look.test.ts` check it. This is the feel.
The owner saw twenty other looks on 29 December and kept this one, so improve it and don't replace it.

Every page is a calm painted sky with the answer in large type on it, and soft cards below that hold the detail. In a bar, dark
is what is spent and colour is the part that matters. Over other apps the same page is black, with one number in green, amber or
red. There is one light theme and one dark, as the phone is set or as they choose in More.

- **Drawn from what only this app knows:** money left and time passing. If a screen could sit in any finance app, it isn't
  done. Charts, icons and marks are hand-built, and each mark is a real payment or a real amount.
- **One idea leads each screen:** the answer at large size, then the reason, then one action.
- **Clean before clever.** Show the fewest numbers that answer the question, and let a tap bring the rest. When a screen
  feels full, take something away before making it smaller.
- **Polish is consistency.** One scale, one left edge, one bar and one meaning for each colour, on every surface. When
  something is turned down, change every place it is used on the same day.
- **Alive.** Things move from where they were to where they belong, the page answers the finger, and everything comes to rest.
  Motion explains a change, never delays a tap, and respects reduced motion. Prefer what they can touch over a static chart.
- **Money is always the month's.** Say what is left this month, or what a purchase leaves. Never an amount for a day or a
  week, and never "days of money". `lang.test.ts` and `words.test.ts` fail if one comes back.
- **No minus or plus before an amount.** The words beside it say it was spent, left, over or skipped.
- **Colour carries meaning,** the same in the app and over other apps: green is saved or fine, amber is little left, red is over
  or short, and each budget has its own colour. Everything else is ink.
- **Alerts ask for nothing.** Each leads with a number that isn't already on the screen, in English in every language of the
  app, and only when a budget is low or over. `moment/nudge.ts` has every line. The pause at a shop's door is theirs to switch on.
- Look at every screen you change with the check at the end of [docs/DESIGN.md](docs/DESIGN.md).

## Rules that keep it honest

- **The model understands; our code calculates.** Every rupee, hour and date shown comes from `src/core/`, or was read
  from the person's own words or document.
- **Everything that leaves goes through `src/ai/outbound.ts`.** Once they turn AI on (`useAI`), a question goes to Sarvam with the names of
  what there is to look up, and then only with what was looked up for it: shops, dates, amounts, budgets, the goal, and the balance, card bills and pay, with the bank's name. A person's name, email, phone number, UPI ID,
  account or card digits never do.
  People, health places and payees we don't recognise go as tags, and the names come back on the phone. A recording, a receipt and a
  screenshot go whole, and the app says so. A bank statement goes only as the copy they approved. The server refuses `@` and long digits, and keeps nothing.
  `src/ai/canary.test.ts` fails when a name gets out or another file calls the server. A price search may carry only a usual
  pack or a shoe size (`MAY_LEAVE` in `core/about.ts`).
- **Shops are read-only.** We look up prices and open a page. We never fill a cart, order or pay.
- Every Sarvam call has a fallback, and a slow one never blocks buying. The Sarvam key lives only on the server.
- Never claim that money moved, a subscription was cancelled, or a sample price is live. Planned money is never called spent.
- One payment can arrive by statement, screenshot and voice. Import through `mergeSpends` so it counts once.
- The demo month has its own clock: use `now()` from the store, not `new Date()`.
- The APK we share asks for no SMS permission, because Google can block sideloaded apps that do. Only a build made with
  `SPENDIQ_SMS=1` at prebuild, installed by cable, reads bank messages. Their text never leaves the phone or gets logged.

## Build and check

- `app/` is one codebase for Android, iPhone and web. Platform code sits behind `Guard` and `Coach`, and native code
  lives only in `modules/spend-guard/`. `src/core/` and `src/brain/` are pure TypeScript, tested in Node.
- iPhone never says which app is open, so the person makes a Shortcuts automation once that runs our "Show my budget".
- Every word lives in `src/i18n/`, written natively as whole sentences. Category names come from `categoryWords()`.
- Colours and sizes come from `src/ui/tokens.ts`, and a part drawn both on black and in the app takes its colours from
  `useTone()`. The app's icon is `assets/icon.svg`.
- `server/` alone calls Sarvam. Its README lists the product behind each endpoint. Read https://docs.sarvam.ai/llms.txt
  before writing a call.
- Node 22.13 or newer, JDK 17 for Android. In `app/`: `npm test`, `npm run typecheck`, `npm run web`, `npm run android`.
  In `server/`: `npm test`, `npm run typecheck`, `npm run dev` (mock, no key).
- Run tests and typecheck before calling work done. Only a real phone proves the capsule and microphone, so say when you
  haven't used one.

## Working together

- Sakshi owns product and design. Yogesh owns the build. Ask when in doubt.
- **Major change to a screen or the flow:** show mocks, get approval, then build. Small and easy to undo: build it and
  show before and after. Suggest improvements without being asked.
- **Open, so don't settle it in code or copy:** how often nudges are sent.
- This repository is public: no keys, real bank data, phone numbers or private notes.
- Small commits on a branch, under your own name, with no AI attribution. Update this file when a decision changes.
- Each rule has one home. Put a new one where the table at the top says, with its reason, and link to it from the others.
