# SpendIQ

A voice-first money coach for people in India who pay by UPI. It shows what you have left at the moment
you are about to spend, helps you decide by talking, and turns skipped spends into progress on a goal.

It is our entry for "Save More Money" in the Sarvam Year-End Hackathon, which closes at 12 AM IST on
30 December 2026. Judges look at whether it works, how deeply it uses Sarvam, usefulness, originality and
polish. Be ambitious: handle the edge cases and finish the natural follow-on, not the smallest version.

Our user is 22 to 30 and salaried. They lose track of small spends and hear about it only after the money
is gone. Success is that they save, understand why, and slowly stop needing the app.

## The moment everything serves

1. **Catch:** a watched app opens, and a small black pill at the top of the screen shows the budget.
2. **Talk:** "Biryani, paanch sau." The coach shows what that leaves, its cost in working hours, and what
   it does to the goal.
3. **Offer:** skip, wait 24 hours, or buy anyway. Skip is the main button. Buying takes one tap.
4. **Act:** a skipped amount moves the goal closer. Transfers are simulated and always labelled so.

Around it: setup, spend logging (statements, UPI Lite screenshots, receipts, voice, bank SMS), category
goals, one main goal, calendar, wishlist, repeat charges, grocery comparison, and voice questions.
If a feature doesn't make that moment smarter or its result clearer, leave it out.

## Layout

- `app/`: Expo SDK 58, React Native 0.88, TypeScript. One codebase for Android, the web demo, and iOS later.
  - `src/core/`: money maths and types. Pure TypeScript with no React Native imports, so tests run in Node.
  - `src/brain/`: what to show now, and what the app has learned about the person. Pure, on-device, tested.
  - `src/state/`: the on-device ledger. `src/services/`: the `Coach` interface to our server, with a mock.
  - `src/guard/`: the `Guard` interface that detects watched apps. Each platform implements it separately.
  - `src/moment/`: the talk and decide card. `src/ui/`: tokens and components. `src/app/`: Expo Router screens.
  - `modules/spend-guard/`: Kotlin for the pill and app detection. Only this folder may be Android-specific.
- `server/`: TypeScript with Hono, for Node and Cloudflare Workers. The only place that calls Sarvam. It imports the
  parser and types from `app/src`. `SARVAM_MODE=mock` needs no key.

## Commands

Expo needs Node 22.13 or newer. Android builds need JDK 17.

- App, from `app/`: `npm test`, `npm run typecheck`, `npm run web`, `npm run android`
- One test file: `node --test src/core/money.test.ts`
- Server, from `server/`: `npm test`, `npm run typecheck`, `npm run dev`

Run the tests and typecheck before calling work done. For a screen, also look at it at 390 × 844. For the
pill or microphone, only a real phone proves it works, so say plainly when you haven't tested on one.

## Rules that shape the code

- **The model understands; our code calculates.** Sarvam turns speech and documents into structured data.
  Every rupee, hour, day and date shown comes from `src/core/`. A model never produces a number we display,
  unless it read that number from the user's own words or document.
- **The ledger stays on the phone.** The server receives what the user said or uploaded, never balances,
  budgets or history. For a question, the model picks which answer is wanted and the app computes it.
- **The app adapts from evidence.** `nowCards()` in `src/brain/` scores typed cards by time and ledger, and Home leads
  with the best one. Every card says why it appeared, and every learned trait shows its evidence and can be removed.
  A model may reword a card but never invents one.
- When a budget runs over, offer a way to absorb it, such as covering it from a budget with room. Never only report it.
- The Sarvam key lives only in the server's environment. An APK can be unpacked, so nothing in `app/` holds one.
- Every voice step also works by tapping or typing, and every Sarvam call has a fallback. A slow or failed
  request never blocks the user from buying.
- One payment can arrive by SMS, statement and screenshot. Import through `mergeSpends` so it counts once.
- Real product copy never claims money moved, a subscription was cancelled, or a sample price is live.
- The downloadable APK leaves out SMS permissions, because Google can block sideloaded apps that declare them.
- The demo month is made-up data with its own clock. Get the time from `now()` in the store, not `new Date()`.

## Sarvam products

| Job | Use |
|---|---|
| Spoken purchase to item, amount and category | Dictate with `output_rules` |
| Spoken question to text | `saaras:v4` |
| Choosing which answer or tool a question needs; explaining a money choice | `sarvam-105b-conversations` with tools |
| Category, need or impulse, and whether to ask the user | `sarvam-prism`; ask when confidence is low |
| Statements, UPI Lite screenshots, receipts | Document AI Extract with a schema |
| Speaking back | `bulbul:v4-flash` |
| Names the user typed, into the chosen language | `mayura:v1` |
| Matching the same grocery item across shops | `embeddinggemma-2` |

Sarvam changes quickly. Read https://docs.sarvam.ai/llms.txt before writing a call, and trust it over memory.

## Design

The direction is light, calm and precise, with one black element: the pill. It is the coach's presence, so it
looks and moves the same over another app, inside ours, and in the web demo.

- **It should feel alive, not like a template.** Screens respond to the moment: the time, how close a limit is,
  what just happened. Prefer a visual the user can touch or scrub over a static chart or a grid of equal cards.
- **One idea leads each screen.** Show the answer first at large size, then the reason. Motion explains a change,
  such as a skipped amount travelling into the goal. It never delays a tap, and it respects reduced motion.
- **Colour carries meaning:** green is money saved, amber is under 20% left. Everything else is ink on light grey.
- Tokens live in `src/ui/tokens.ts`. Inter for Latin, Noto Sans Devanagari for Hindi and Marathi, tabular figures.
  Touch targets are at least 44 px.
- Check each screen with long Hindi text, ₹1,00,000 amounts, an empty month, an overspent budget and slow network.
- **Voice of the product:** a sharp, kind friend. Short sentences, real numbers, no scolding, no lost streaks.
  Say "₹160 over", not "You failed your budget". Hindi and Marathi are written natively, not translated word for word.

## Working together

- Sakshi owns product and design. Yogesh owns the build. Ask before changing the agreed flow or a locked screen.
- Work on a branch and keep commits small, with a message that says what changed for the user. Commit under your
  own name, without AI attribution lines.
- This repository is public. Keep out keys, real bank data, personal phone numbers and private notes.
- When a decision changes, update this file in the same commit.
