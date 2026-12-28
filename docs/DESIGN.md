# The design system

One page for whoever draws or builds a screen. The values live in `app/src/ui/tokens.ts`, the pieces in `app/src/ui/`, and
`app/src/ui/design.test.ts` fails when a page makes up a gap, a corner, a text size or a colour of its own.

It exists because we counted. Before it, the app had 22 gaps, 41 corner sizes, 29 text sizes, 15 border colours, six button
shapes, and words that started on four different lines.

## Two questions every screen must answer without help

**What can I do here?** (Norman: what something allows should be visible.) **What will happen if I tap it?** (Krug: a
label that needs a thought is the wrong label.) The rest of this page follows from them.

| What they see | What it means | Never |
|---|---|---|
| Round ends | It can be pressed | A round shape that does nothing |
| A soft corner | It holds things | A card that looks like a button |
| A white capsule or circle on a line or a grey ground | It can be taken hold of and moved | |
| Arrow to the right | Opens its own page or sheet | An arrow on a row that only tells |
| Arrow down | Opens right here | |
| Words on a button | Does exactly that, now | "OK", "Submit", or a label that promises more than we do |
| No mark at all | It only tells | |

- **One way in for each thing.** The black microphone is the one door to talking or typing, on every page. Home once had a
  second one.
- **Home has three groups.** The facts never move. "To do" holds two things at most, and only the first has a black button. "Good to
  know" has no buttons: a date, a line and where it lives. What is already said by a fact isn't said again under it.
- **One pair of arrows turns the month**, at the top right of every page that is about one (`MonthArrows`). Home and the Calendar
  share the month, and a page opened from them starts on it. A month that is over asks for nothing: Home becomes what went, how it
  compares, and what stood out (`PastMonth`). Bank balances and limits stay out of it, because we don't know what they were.
- **A button in a list goes under its words.** Going by their length put it beside one row and under the next.
- **Two amounts side by side share one size.** The longer one decides it (`fitted` in `ui/Rolling.tsx`).
- **Say what the tap does.** We can't cancel a subscription, so the button says "Go to cancel" or "How to stop it".
- **Everything can be taken back.** After anything is done, one line at the bottom says what happened and offers Undo for six
  seconds (`justDid`). So we don't ask "Are you sure?" except before wiping the month.
- **Mark the exception, not the rule.** A budget that is fine is plain ink. Amber is for the one that isn't.

## Space

Eight steps: **2, 4, 8, 12, 16, 24, 32, 48.**

| Distance | Where |
|---|---|
| 12 `EDGE` | Screen to card, and between two cards |
| 16 `PAD` | Card to what it holds |
| 28 `TEXT` | Where every word starts, on a card or on the sky, and the back arrow too |
| 24 | Between two groups |
| 8 | A label to its card, an icon to its word |
| 4 and 2 | Two parts of one thing |

What belongs together is closer than what doesn't. If a gap looks wrong, move one step and never between steps.

## Corners and lines

`radius.card` 24 for cards, `sheet` 32, `inner` 16 for a field or a picture inside a card, `mark` 8 for a highlight, `full`
for what can be pressed. `night` 34 belongs to the black card alone.

There is one hairline (`Hair`), and it starts where the words start, so the icons read as one column. Cards have no border and
no shadow: white on the sky is enough. Only two things float, the undo line and the thumb of a choice. A field that is being typed in has a
1.5 line in ink (`RING`).

## Text

Seven sizes, all from `T`. A page never sets its own.

| Name | Size / line | For |
|---|---|---|
| `tiny` | 12 / 16 | Names under icons, dates on a line |
| `small` | 14 / 20 | The second line of a row, labels |
| `body` | 16 / 24 | Everything else |
| `big` | 18 / 24 | The title of a card |
| `h1` | 24 / 32 | The name of a page with a back arrow |
| `title` | 32 / 40 | The name of a main page, and what the coach says |
| `hero` | 48 / 56 | The one number of a page |

Three weights: regular for reading, medium for names, semibold for amounts and titles. Devanagari gets more height inside
`T`, so never use a bare `Text`. In a column, amounts use digits of one width (`COLUMN`). Big sizes are set a little tighter
(1.2 at `hero`, 0.6 at `title`), reading sizes not at all, because tight small text is hard to read.

## Icons

- **Outline is something to press.** Every outline is 1.6 thick on the screen at any size, so a small icon never looks fainter
  than a large one beside it. `Icon` works this out, and a page can't set its own.
- **Filled is a picture or where you are.** A budget, a kind of spending, and the tab that is open now.
- **One drawing, one meaning.** The paper plane sends, the folded page adds a file, three lines are More, three dots are Other.
  A card about one budget wears that budget's picture.

## Numbers

- **A number says who told it and when.** "IDFC First, yesterday" is the bank's own. "Counted from 25 Dec" is worked out.
- **Money that has a job isn't free.** The bank's number less the card, renewals, budgets and the goal is what can be saved.
- Numbers shown together add up, and the sheet behind them shows the sum.
- **A tap tells something new.** Behind a number is the next question it raises, and never the same number again. Behind the bank
  is what leaves next and what is left after it. Behind the card is what to pay, by when, and what paying less would cost.
- An amount we worked out from a usual rate says "about", and the rate is written under it.

## Talking to Savvy

One question and its answer read from top to bottom, always in this order. The parts are in `features/talk/`.

| Part | What it is |
|---|---|
| Their question | A grey bubble on their side, with a small microphone when it was spoken |
| The answer | Her first sentence, at `big`. It has to stand alone |
| The reason | At most two short paragraphs. An amount in bold opens the payments it was made of |
| The picture | One of five, in `Figure.tsx`: rows with a bar for each part, columns for time, two amounts side by side, one bar of named parts, or the payments. `figure.ts` chooses, so a new kind of question needs no new drawing |
| What was done | A row with a tick and Undo |
| Where it came from | One quiet line: "From 30 payments, your bank and cards, sbi.co.in". The sheet behind it has the sum, the payments and the pages |
| What to ask next | Two at most, under the newest answer only |

- **A part of a bar is a payment.** A bar of eleven rides shows eleven pieces, so a big one can be seen among small ones.
- **The newest question moves to the top** and its answer grows under it. Older answers scroll under the header.
- **While she works,** a small voice of sticks moves above one line that says what she is doing.
- **She speaks aloud only when they spoke.** A typed question gets a silent answer.

## The pieces

| Need | Use |
|---|---|
| Rows | `Row` inside `Panel` |
| Free content on white | `Card` |
| A named group | `Section` |
| One of a few | `Segments` for words, `Choices` for pictures |
| More or less of something | `Stepper` |
| The thing to do | `Button` (52 high), black once per page |
| A small thing to do, inside a row | `Chip` (40 high) |
| An icon to press | `Round` |
| A payment, or anything to change without leaving | `Sheet` |
| Something that opens in place | `Unfold` |
| One account of several | `Deck`, swiped, with the page below about the one in front |
| A day in front of a row | `DayTile` |
| It has been done | `justDid(text, undo)` |

Everything to press takes a tap over at least 44, even when it is drawn smaller.

## Colour

Ink on white, and the sky behind. Green means saved. Amber means low, over, or money that leaves within two days. A budget has its own colour, used for
its tile and its part of a bar and nothing else. Words on the sky are always ink. A bank's own colour
(`bankColour`) is for its card in `Deck` alone, and says whose account it is. Black areas belong to the capsule and card
that speak over other apps.

## Before calling a screen done

1. `npm test` passes, the design check with it.
2. Look at it in English at 390 wide and in Hindi at 360 wide, at night, and with a month that is overspent.
3. Cover the words and ask what can be tapped. Then cover the icons and ask what it will do.
