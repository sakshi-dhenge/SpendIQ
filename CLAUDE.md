# SpendIQ

A money companion for people in India who pay by UPI. It gets to know one person, works out what they would want to
see at this moment, and brings it to them before they go looking. They can simply talk to it.

## The goal

Our user is 22 to 30 and salaried. Their money moves through UPI, cards, bank accounts and quick-commerce apps, and
nothing makes sense of it in one place, so they hear about small spends after the money is gone. Success is that they
save, understand why, feel better about money, and slowly stop needing the app.

We are heading towards one place that understands all of that spending, helps compare, sets small goals, teaches a
little at the right moment, and takes money chores off the person's plate. What exists today is the sharpest proof of
the idea, the moment of spending:

1. **Catch:** a watched app opens, and the phone shows the budget in a small black capsule beside its camera.
2. **Talk:** "Biryani, paanch sau." The coach shows what is left, the cost in working hours, and the effect on the goal.
3. **Offer:** skip, wait 24 hours, or buy anyway. Skip is the main button. Buying takes one tap.
4. **Act:** a skipped amount moves the goal closer. Transfers are simulated and always labelled so.

Agreed scope around it: setup, spend logging (statements, UPI Lite screenshots, receipts, voice, bank SMS), category
goals, one main goal, calendar, wishlist, repeat charges, grocery comparison, and voice questions.

This is our entry for "Save More Money" in the Sarvam Year-End Hackathon, which closes at 12 AM IST on 30 December 2026.
Judges look at whether it works, how deeply it uses Sarvam, usefulness, originality and polish, so the moment above
has to work flawlessly before anything around it grows.

## How we decide

When a task leaves the choice to you, these settle it. The examples show the standard; new work should find its own.

- **Come to the person.** Show the right thing for this hour and this point in the month, with its reason above it.
  At 8 AM Home leads with "₹838 is comfortable today, up from ₹698 yesterday". At 11 PM it leads with the food budget,
  under "This is your usual ordering time". A screen that reads the same morning and night is unfinished.
- **Take it off their plate.** Do the working-out and offer the fix as one tap. An overspent budget comes with "Cover
  it from Shopping", never only a report. A repeat charge appears two days before it lands, while it can still be
  stopped. Before showing a number the person must act on, ask what the app could do for them instead.
- **Know them, and show the evidence.** The persona is built on the phone from the person's own ledger and keeps
  evolving. Every card says why it appeared, and every learned trait shows its evidence and can be removed. Cards and
  traits come from observed behaviour, typed and scored in `src/brain/`. A model may reword a card but never invents one.
- **Leave them happier about money.** The coach is a sharp, kind friend: short sentences, real numbers, no scolding,
  no lost streaks. "₹160 over", not "You failed your budget". It teaches one small thing when that helps the decision
  in front of them, such as a price in working hours, and never lectures.
- **Talking is the fastest way in.** Anything the app can do should be reachable by saying it in English, Hindi or
  Marathi, and equally by tapping or typing. Hindi and Marathi are written natively, not translated word for word.

**Be ambitious about what the person sees and feels, and keep the code beneath it plain.** The first idea that comes to
mind is usually what every finance app already does. Look for the one only an app that knows this person could do,
finish its natural follow-on and edge cases, and say so when you see a bolder version than the one asked for.

## Taste

The direction is light, calm and precise, with one black presence: the coach. The pill, the card it unfolds into,
the card that leads Home and the Ask screen are black, so black always means the coach is speaking. Use it for nothing
else. It looks and moves the same over another app, inside ours, and in the web demo.

Let the phone draw what sits at the top of the screen: a Live Update on Android 16 and later (a Live Alert on OnePlus),
the Dynamic Island on iPhone. It is aligned, animated and tapped like the phone's own. Don't draw around the camera
ourselves, because Android keeps other apps' windows under the status bar. Our own pill is only for older phones and
the web demo. The amount there must stay about six characters, such as "₹840", so it is never cut.

- **Never a template.** If a screen could sit in any finance app, it isn't done. The defaults to resist are a dashboard
  of equal cards, pie and donut charts, gradient heroes, emoji as icons, confetti, streaks and badges.
- **One idea leads each screen.** Show the answer first at large size, then the reason, then the one action.
- **Rich means detail that rewards attention, not decoration.** The month's chart moves the headline number under the finger. A goal's
  date can be dragged to see what it takes, said in the person's own dinner orders. Skipped rupees
  slide into the goal bar, bright against what was already saved, with a haptic. Prefer something the person can
  touch over a static chart. Motion explains a change, never delays a tap, and respects reduced motion.
- **Colour carries meaning:** green is money saved, amber is under 20% left. Everything else is ink on light grey.
- **Hand-built where it shows.** The chart, icons and voice bars are our own, with no chart or component library. Use
  the best tool for each job, and fork or write our own when a library would cap how a screen looks or feels.
- The icon is a ₹ whose top bar is our budget meter. `app/assets/icon.svg` is the drawing behind every size.
- Tokens live in `src/ui/tokens.ts`, and touch targets are at least 44 px. Look at every screen you change at
  390 × 844, with long Hindi text, ₹1,00,000 amounts, an empty month, an overspent budget and a slow network.

## Rules that keep it honest

- **The model understands; our code calculates.** Sarvam turns speech and documents into structured data. Every
  rupee, hour, day and date shown comes from `src/core/`. A model never produces a number we display, unless it read
  that number from the user's own words or document.
- **The ledger stays on the phone.** The server receives what the user said or uploaded, never balances, budgets or
  history. For a question, the model picks which answer is wanted and the app computes it.
- The Sarvam key lives only in the server's environment. An APK can be unpacked, so nothing in `app/` holds one.
- Every Sarvam call has a fallback. A slow or failed request never blocks the user from buying.
- One payment can arrive by SMS, statement and screenshot. Import through `mergeSpends` so it counts once.
- Product copy never claims money moved, a subscription was cancelled, or a sample price is live.
- The downloadable APK leaves out SMS permissions, because Google can block sideloaded apps that declare them.
- The demo month is made-up data with its own clock. Get the time from `now()` in the store, not `new Date()`.

## Build and check

- `app/` is one codebase for Android, iPhone and the web demo. Platform code sits behind an interface (`Guard`,
  `Coach`), and native code lives only in `modules/spend-guard/`.
- An iPhone never tells an app which app is open. The person makes a Shortcuts automation once, and it runs our "Show my
  budget" action, which starts a Live Activity. GitHub photographs it in a simulator (`.github/workflows/ios.yml`).
- `src/core/` and `src/brain/` stay pure TypeScript with no React Native imports, so their tests run in Node.
  `server/` is the only place that calls Sarvam, and it imports the parser and types from `app/src`.
- Every word the app shows or reads aloud to a screen reader lives in `src/i18n/`, typed so a line missing in Hindi or
  Marathi fails the typecheck. Write whole sentences per language, and get category names from `categoryWords()`.
- Expo needs Node 22.13 or newer, and Android builds need JDK 17. From `app/`: `npm test`, `npm run typecheck`,
  `npm run web`, `npm run android`. One test file: `node --test src/core/money.test.ts`. From `server/`: `npm test`,
  `npm run typecheck`, `npm run dev` (`SARVAM_MODE=mock` needs no key).
- Run the tests and typecheck before calling work done. For the pill or microphone, only a real phone proves it
  works, so say plainly when you haven't tested on one.
- `server/README.md` lists the Sarvam product behind each endpoint. Chosen but not built: `mayura:v1` to put names the
  user typed into their language, and `embeddinggemma-2` to match a grocery item across shops. Sarvam changes
  quickly, so read https://docs.sarvam.ai/llms.txt before writing a call, and trust it over memory.

## Working together

- **Propose improvements without being asked.** If the look, motion, copy, behaviour or flow could be better, say so,
  even when the task is about something else. Name the screen, what to change, why it helps the person, and the effort.
  If it is small and easy to undo, build it and show before and after. Our own designs and this file are open to it too.
- Sakshi owns product and design. Yogesh owns the build. For a change to the agreed flow, show it working, then ask.
- Two questions are open with them, so don't settle either in code or copy: whether the pill shows the total left
  or a daily amount, and how often nudges may be sent. Keep both answers a small change away, and ask.
- Work on a branch and keep commits small, with a message that says what changed for the user. Commit under your
  own name, without AI attribution lines.
- This repository is public. Keep out keys, real bank data, personal phone numbers and private notes.
- When a decision changes, update this file in the same commit.
