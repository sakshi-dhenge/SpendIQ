# Horizon, the design language

> 29 December: the look is still being chosen from several different designs, and Horizon is one of them. The app today has none
> of them yet. The questions, spacing, colour meanings and checks below hold for whichever wins.

For whoever draws or builds a screen on any of the four surfaces. [PRODUCT.md](PRODUCT.md) says what each screen is for. Values
live in `app/src/ui/tokens.ts`, the pieces in `app/src/ui/`, and `design.test.ts` fails when a page makes up a gap, a corner, a
text size or a colour. `TODO(values)` marks a value the new look hasn't fixed yet. Ask for it, and don't guess.

## The idea, and why

**Every page has one line. Above it is light, and one large number. Below it is the detail, on plain ground.** The line is the
money, and the light is time.

The app is about two things, money left and time passing, and the look is drawn from those two alone. So it can't be mistaken
for another app, and the number is still understood in a second. Every surface is the same page: what is learned on Home is read
again in Chanakya's answer, on the black card and in the phone's own alert.

## The page

| Part | What it is | What holds |
|---|---|---|
| Light | The top of the page, with one brightest spot | The spot stands as far across as today is through the month, and on Goals at the day they get there. Words on it are ink (`c.onSky`), because a colour can't be read there in both themes. `TODO(values)`: its colours and height |
| Number | The one answer of the page (`Total`) | One a page, with a few words under it that say what it is. No amount stands twice on a screen |
| Line | One solid bar from edge to edge (`Parts`) | The same height on every page, so moving between pages changes only what is on it. `TODO(values)`: height and thickness |
| Ground | The plain page (`c.page`) | The detail, in rows. Space and one hairline do the grouping. `TODO(values)`: whether `Panel` keeps a fill |

## The line

Dark is what is spent. Colour is the part that matters to the question on this page. A length is always an amount.

| Where | The whole line | Dark | Colour |
|---|---|---|---|
| Home | The month's budgets | Spent | What each budget has left, in its own colour. A tapped part becomes that budget's line |
| A budget | Its limit, or what is spent once that is more | Spent within the limit | Amber is what is left when it is little. Red is what is past the limit, after the dark part stops at it. A budget that is fine has none |
| Calendar | The day that is picked | `TODO(values)` | That day's payments, each in its budget's colour |
| Goals | The target | None | Green is saved, lighter green (`c.plan`) what the plan brings by itself. The handle stands at the day they get there and slides |
| Chanakya's answer | The budget the question is about | Spent | The amount they asked about, then what is left |
| Over other apps | The budget of the shop that is open | Grey, within the limit | Green, amber or red, as the number beside it |

- **One solid bar, everywhere.** Fine sticks are used in one place: while someone speaks, the line is their voice. Then it
  becomes the payments she reads, and then the answer. It is one object the whole time.
- **A mark is a payment.** In Chanakya and in the month's story each piece is a real payment, and the same pieces regroup when the
  question changes. One sentence above a picture says what it means. If it needs a legend, keep the sentence and drop the picture.

## Two questions every screen must answer without help

**What can I do here?** What something allows should be visible. **What happens if I tap it?** A label that needs a thought is
the wrong label.

| What they see | What it means | Never |
|---|---|---|
| Round ends, a soft corner | It can be pressed, it holds things | A round shape that does nothing, a card that looks like a button |
| A light capsule or circle on a line or a grey ground | It can be taken hold of and moved | |
| An arrow to the right, an arrow down | Opens its own page or sheet, opens right here | An arrow on a row that only tells |
| Words on a button | Does exactly that, now: "Go to cancel", since we can't cancel | "OK", "Submit", or a promise we don't keep |
| No mark at all | It only tells | |

- **One way in for each thing.** The microphone is the one door to talking or typing, on every page.
- **A tap brings the choice, never a wall of them.** A row shows one line of why and at most one small button, under its words.
  A payment opens a `Sheet` with one line of icons (`features/Choices.tsx`). What opens near the bottom moves into view.
- **Everything can be taken back** for six seconds (`justDid`), so "Are you sure?" is asked only before wiping the month.

## Type and icons

Figtree, with Anek Devanagari for Hindi and Marathi. Seven sizes, all from `T`, and a page never sets its own.

| Name | Size / line | For |
|---|---|---|
| `tiny`, `small` | 12 / 16, 14 / 20 | Names under icons and dates on a line, then labels and the second line of a row |
| `body` | 16 / 24 | Everything else |
| `big` | 18 / 24 | The title of a group, and Chanakya's first sentence |
| `h1`, `title` | 24 / 32, 32 / 40 | The name of a page with a back arrow, and of a main page |
| `hero` | 48 / 56 | The one number of a page. `TODO(values)`: the new look sets it larger |

- Regular is for reading, medium for names, semibold for amounts and titles. Devanagari gets more height inside `T`, so a bare
  `Text` is cut at the top. In a column, amounts use digits of one width (`COLUMN`), and two side by side share one size (`fitted`).
- A long amount is set smaller, and a title stays on one line. Nothing is cut, or wrapped into a lone word.
- **An outline is something to press** (`Icon`, 1.6 thick at any size). **Filled is a picture or where you are** (`Solid`): a
  budget, a kind of spending, the open tab. One drawing has one meaning, and all of them are hand-built.

## Colour, in light and in dark

One light theme and one dark, the same at every hour, both chosen and neither the other turned round. `useLook` follows the
phone or what they chose in More, `wear` puts the colours on, and `look.test.ts` fails when a word can't be read in either.

- **Ink on the ground:** `c.ink` for words, `c.sub` for the quiet line, `c.faint` for arrows only.
- **Green is saved** (`c.saved`). **Amber is low, or money that leaves within two days** (`c.low` for words, `c.fast` for a
  bar). **Red is over, on every surface** (`c.over`). Over other apps one colour says it all: green fine, amber under 20% left, red over.
- **A budget has one colour** (`partColour`), for its part of a line and its tile (`Badge`). A bank's colour (`bankColour`) is
  for its card in `Deck`. On the calendar a costlier day is a bigger, deeper mint bubble (`c.heat`), and its amount waits for a tap.
- **Black is for speaking over other apps** (`night`). The dark theme is a dark page, not that black. `useTone()` serves both.

## Space, corners and lines

Eight steps: **2, 4, 8, 12, 16, 24, 32, 48.** If a gap looks wrong, move one step and never between steps.

| Distance | Where |
|---|---|
| 12 `EDGE`, 16 `PAD`, 24 | Screen to a group, a group to what it holds, and between two groups |
| 28 `TEXT` | Where every word starts, on the light or on the ground, and the back arrow too |
| 8, then 4 and 2 | A label to its group or an icon to its word, then two parts of one thing |

- **Use the whole screen, from 360 to 430 wide.** The light, the number and the line keep their place and the ground takes the
  rest. A half-empty ground is missing its next step, and a crowded one has a row that belongs on another page.
- **Corners** (`radius`): `card` holds things, `inner` sits inside a group, `full` is for what can be pressed, and `night` is
  the black card's alone. A tap takes at least 44, even on something drawn smaller.
- **One hairline** (`Hair`), from where the words start. A shadow is only for what can be picked up: the undo line, the thumb of
  a choice, the handle on the Goals line.

## Numbers

- **A number says who told it and when:** "IDFC First, yesterday", "Counted from 25 Dec", or "about" with the usual rate under it.
- **Money that has a job isn't free.** The bank's number less the card, renewals, budgets and the goal is what can be saved.
- **Numbers shown together add up,** and a tap tells something new: the next question the number raises, never the number again.

## The pieces

| Need | Use |
|---|---|
| The page, its one number, the line or any bar in parts, how full one thing is | `Screen`, `Total`, `Parts`, `Level` |
| Rows, a named group, free content | `Row` inside `Panel`, `Section`, `Card` |
| One of a few, more or less of something | `Segments` for words, `Choices` for pictures, `Stepper` |
| The thing to do, a small one inside a row, an icon to press | `Button` (52 high, filled once per page), `Chip` (40 high), `Round` |
| A payment or anything to change without leaving, something that opens in place | `Sheet`, `Unfold` |
| One account of several, a day in front of a row, a budget's picture | `Deck` (swiped, with the page below about the one in front), `DayTile`, `Badge` |
| The month to look at, and that something was done | `MonthArrows` at the top right, `justDid(text, undo)` |

## Motion

Motion says where something came from and what changed. A page that is swapped for another feels like a website.

- **What was tapped becomes what opens.** A part of Home's line becomes the budget's line: the same thing, moved, never a copy.
- **Between pages the light and the line stay.** Only the number, what is on the line and the ground change.
- **The light arrives at today once,** as the app opens. `TODO(values)`: how long, and the one curve.
- **Each piece has its move:** `Rolling` turns an amount over and never counts through sums that aren't true, `Unfold` opens a row
  and the page follows, `Glide` brings a list from the side moved to, and a change waits until it can be seen (`useWhenSeen`).
- **How:** transforms and opacity on the UI thread, 150 to 500 ms to answer a tap, and longer only for the one or two moments
  worth filming. A finger can interrupt anything, and every movement comes to rest.
- **What stays still:** the height of the line, the light once it has arrived, words being read, and everything below what was
  tapped. Nothing loops. With reduced motion on (`useReducedMotion`), show the end and skip the way there.

## The four surfaces

**The app.** The four main pages share the light and the line, and other pages open over them. Home has three groups: the facts
never move, "To do" holds two things at most and only the first has a filled button, and "Good to know" has no buttons. A short
answer from the coach stays under the number. Home and the Calendar share the month, and one that is over asks for nothing:
Home becomes what went, how it compares and what stood out (`PastMonth`).

**Chanakya** opens out of the microphone, as the first run does. An answer reads from top to bottom (`features/talk/`): their
question, her first sentence at `big`, which has to stand alone, the line or the picture `figure.ts` chooses, at most two short
paragraphs of reason, what was done with Undo, one quiet line of where it came from, and two things to ask next at most. The
newest question moves to the top. While she works, one line says what she is doing. She speaks aloud only when they spoke.

**The card and banners over other apps** are the same page in black: one number in green, amber or red, a few words, the line
and one button. The banner is ours to draw (`bar` in `LiveBudget.kt`): the amount, what it was for, what is left, one even bar.

**The phone's own alert and widget.** Android lays the live alert out: two lines that never wrap, one colour for the icon and
every word, and our line in coloured parts (`parts` in `LiveBudget.kt`). Beside the camera it shows what this budget has paid
this month in about six characters, never a word like "Over". The phone draws that part (a Live Update on Android 16 and later,
the Dynamic Island on iPhone), and our own pill is for older phones and the web. The widget is the page made small.

## Before calling a screen done

1. `npm test` passes, the design and look checks with it.
2. Look at it at 360, 390 and 430 wide, in light and in dark, in English and in long Hindi, with ₹1,00,000, an empty month, an
   overspent one and a slow network.
3. Cover the words and ask what can be tapped. Cover the icons and ask what it will do. Tap everything twice, fast.
4. Say its row from [PRODUCT.md](PRODUCT.md), then take each point of view in [CLAUDE.md](../CLAUDE.md) in turn.
