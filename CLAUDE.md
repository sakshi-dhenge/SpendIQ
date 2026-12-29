# SpendIQ

A money companion for people in India who pay by UPI. It gets to know one person, speaks up when they are about to
spend, and helps them put money into what is worth it to them and save the rest.

It is our entry for "Save More Money" in the Sarvam Year-End Hackathon, which closes at 12 AM IST on 30 December 2026.
Judges look at whether it works, how deeply it uses Sarvam, usefulness, originality and polish.

Read [docs/LEARNINGS.md](docs/LEARNINGS.md) before changing a screen. It holds the feedback we got and the mistakes we made.
Add to it when either happens again.

## What we are aiming for

- **For the person:** they are 22 to 30, salaried, and hear about small spends after the money is gone. Success is that
  they save more, notice their own habits, change them, and need the app less over time.
- **For the product:** best in class, not good for a hackathon. Useful first, then elegant, calm and smooth. It feels
  alive because it is proactive, easy to talk to, and clearly built around this one person.
- **For the look:** somebody who has seen every money app says "I haven't seen that before", and still understands the number
  in a second. Rich and premium, in light and in dark, and one language on all four surfaces: the app, Savvy, the
  card and banners over other apps, and the phone's own alert and widget. [docs/DESIGN.md](docs/DESIGN.md) is that language.
- **For the hackathon:** we are here to win this track. Research deeply, rebuild a part from scratch when it deserves it,
  and keep polishing past good enough. A version that works stays ready at every step, because a demo beats a promise.

The heart is the moment of spending. It has to work flawlessly before anything around it grows:

1. **Catch:** a shopping app opens, and the phone shows what is already spent on that this month, in a small black capsule beside
   its camera.
2. **Talk:** "Biryani, paanch sau." The card shows what that leaves for the month.
3. **Decide:** it asks one thing, planned or just felt like it. Planned gets a plain yes or no. Felt like it also gets the
   goal, and a day to wait. What fits the month is never questioned.
4. **Act:** a skipped amount moves the goal closer, and the next tap leaves the shopping app. Transfers are simulated and
   always labelled so.

Around it: a first run that finds pay and bills in bank messages, spend logging (statements, UPI Lite screenshots,
receipts, voice), one main goal, calendar, repeat charges and how to cancel them, and voice questions.

**The shopping helper** works for them between those moments. It compares a list they give with fees counted, and
watches a price they set. It speaks up on Home once, when there is something to decide.

## How it treats people

- **Come to them.** Show the right thing for this hour and this point in the month, with its reason above it. A screen
  that reads the same morning and night is unfinished.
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

## Look at every change from six sides

1. **The person:** what they feel at this moment, and which habit this helps. It must never shame, nag or tempt.
2. **The screen:** one idea, understood in three seconds, used with one thumb.
3. **Speed and motion:** a tap answers at once, nothing stutters, and any movement can be interrupted.
4. **Outside the app:** the live alert, notifications and widget carry the answer to where the person already is, each with
   something to do there. Silence is the default, and speaking up has to be earned.
5. **Intelligence:** it uses what every other part knows, acts first when it can help, says why, and learns from a no.
6. **Data:** each fact has one home and a source, and a new skill plugs in without changing the others.

When you find a bolder idea that only an app that knows this person could have, say so. Keep the code beneath it plain.

## Taste

Sizes, corners, rows and buttons are in [docs/DESIGN.md](docs/DESIGN.md), and `design.test.ts` checks them. This is the feel.

Airy and precise, under one sky. The sky of this part of the day (morning, afternoon, evening or night) lies behind every
page, and stays still while the four main pages change over it. On Home they can talk to the coach right there: a short
answer stays under the amount. The chat with Savvy and the first run open out of the microphone. Black is only for speaking over
something else: the capsule, its card, the live alert and notifications.

- **Money is always the month's.** Say what is left this month, or what a purchase leaves. Never an amount for a day or a
  week, and never "days of money". `lang.test.ts` and `words.test.ts` fail if one comes back.
- **Never a template.** If a screen could sit in any finance app, it isn't done. No grids of equal cards, pie charts,
  emoji icons, confetti, streaks or badges.
- **One idea leads each screen:** the answer at large size, then the reason, then one action.
- **Clean before clever.** Show the fewest numbers that answer the question, and let a tap bring the rest. When a screen
  feels full, take something away before making it smaller.
- **Two layers, everywhere:** the page's name, its one big number and its labels sit straight on the sky in ink. What can be
  tapped sits on a white card (`Panel`, or `Section` with its label). Colour is never used for words on the sky, because at
  night green and amber can't be read there.
- **A tap brings the choice, never a wall of them.** A row shows one line of why and at most one small button. A payment opens
  a sheet (`ui/Sheet.tsx`) with one line of icons (`features/Choices.tsx`). What opens near the bottom moves into view.
- **No minus or plus before an amount.** The words beside it say it was spent, left, over or skipped.
- **Motion explains a change.** It is smooth and springy, moves one thing into the next, never delays a tap, and respects
  reduced motion. Prefer something the person can touch over a static chart. Animate transforms and
  opacity on the UI thread, let every movement come to rest, and let changes be seen: a spend said out loud leaves the number
  on Home as the page comes back (`useWhenSeen`).
- **A mark is a payment.** Each piece of a bar is a real payment, and the same pieces regroup when the question changes.
  Fine sticks are the voice, and move only while someone speaks or she is working. One sentence above a picture says what it means.
- **Colour carries meaning:** green is saved, amber is under 20% left. On the calendar a costlier day is a bigger, deeper
  mint bubble, and its amount waits for a tap. "Where it went" gives food, groceries, shopping and travel a colour each
  (`partColour`) and greys to the rest. A payment or a budget has a solid icon on a light tile of the same colour
  (`Badge`). Everything else is ink. No dark or heavy colour blocks.
- **The phone draws what sits at the top:** a Live Update on Android 16 and later, the Dynamic Island on iPhone. Never
  draw around the camera ourselves. The amount there stays about six characters. Our own pill is for older phones and web.
  It shows only what this budget has already paid this month, never a word like "Over": green, amber under 20% left, red once
  over. The icon and all its words take that colour. Opened, it gives the limit and the difference. No bar there: the phone
  draws its own as two sticks. The banner has our type and one even bar (`LiveBudget.kt`). Planned money is never called
  spent. It is in English in every language of the app. It interrupts only when low or over: a banner once a day per app,
  again as a payment app opens, and once the bank's text says the money left (`moment/nudge.ts` has every line). Each leads with a
  number that isn't already on the screen, and none asks anything. The pause at a shop's door is theirs to switch on.
- Type is Figtree, with Anek Devanagari for Hindi and Marathi. Charts, icons and ticks are hand-built. Tokens are in
  `src/ui/tokens.ts`, the icon in `assets/icon.svg`. What the coach is made of takes its colours from `useTone()`, so the same
  part works on black and on the sky.
- Look at every screen you change at 390 × 844 with long Hindi text, ₹1,00,000, an empty month, an overspent budget and
  a slow network. Touch targets are at least 44 px.

## Rules that keep it honest

- **The model understands; our code calculates.** Every rupee, hour and date shown comes from `src/core/`, or was read
  from the person's own words or document.
- **Everything that leaves goes through `src/ai/outbound.ts`.** Shops, dates, amounts, budgets and the goal may go, once they
  turn AI on (`useAI`), and a balance, card bill or pay when the question needs it. A person's name, email, phone number, UPI ID,
  account or card digits never do.
  People, health places and payees we don't recognise go as tags, and the names come back on the phone. A recording and an
  uploaded file go whole, and the app says so. The server refuses `@` and long digits, and keeps nothing.
  `src/ai/canary.test.ts` fails when a name gets out or another file calls the server. A price search may carry only a usual
  pack or a shoe size (`MAY_LEAVE` in `core/about.ts`).
- **Shops are read-only.** We look up prices and open a page. We never fill a cart, order or pay.
- Every Sarvam call has a fallback, and a slow one never blocks buying. The Sarvam key lives only on the server.
- Never claim that money moved, a subscription was cancelled, or a sample price is live.
- One payment can arrive by statement, screenshot and voice. Import through `mergeSpends` so it counts once.
- The demo month has its own clock: use `now()` from the store, not `new Date()`.
- The APK we share asks for no SMS permission, because Google can block sideloaded apps that do. Only a build made with
  `SPENDIQ_SMS=1` at prebuild, installed by cable, reads bank messages. Their text never leaves the phone or gets logged.

## Build and check

- `app/` is one codebase for Android, iPhone and web. Platform code sits behind `Guard` and `Coach`, and native code
  lives only in `modules/spend-guard/`. `src/core/` and `src/brain/` are pure TypeScript, tested in Node.
- iPhone never says which app is open, so the person makes a Shortcuts automation once that runs our "Show my budget".
- Every word lives in `src/i18n/`, written natively as whole sentences. Category names come from `categoryWords()`.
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
