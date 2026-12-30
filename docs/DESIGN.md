# The design language

The owner chose this look on 29 December, after seeing twenty others beside it. Improve it, and don't start another.

For whoever draws or builds a screen on any of the four surfaces. [PRODUCT.md](PRODUCT.md) says what each screen is for. Values
live in `app/src/ui/tokens.ts`, the pieces in `app/src/ui/`, and `design.test.ts` fails when a page makes up a gap, a corner, a
text size or a colour.

## The idea

**A calm evening sky, the answer in large type on it, and soft cards that hold the detail.** Each page answers one question. The
answer is read in a second, straight on the sky, and everything under it is there for whoever wants to know more.

| Part | What it is | What holds |
|---|---|---|
| Sky | One painted picture behind every page (`Backdrop`): evening in light, the same sky at night in dark | It ends in the page's own colour. It doesn't change with the hour. Its clouds glide in once and come to rest |
| Answer | The one number of the page (`Total`), or on Home the bank and the card side by side | A few words under it say what it is. No amount stands twice on a screen |
| Cards | `Panel`, a little see-through, 12 from the sides and from each other | One card holds one group. A name for it stands on the sky or as its first quiet line, never both |
| Bar | One solid bar in parts (`Parts`) | Dark is what is spent, and colour is the part that matters to the question. A length is always an amount |

- **One solid bar, everywhere.** Never a row of sticks or ticks. Fine sticks are used in one place: the voice, while someone speaks.
- **A picture answers one question** ([Chanakya's pictures](#chanakyas-pictures)). Its title says what it found, and a touch on any
  part opens the payments in it. If it needs a legend, keep the sentence and drop the picture.
- **Take away before adding.** The owner turns down anything heavy, busy or clever: glass, folded paper, engraving, ribbons.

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

Figtree, with Anek for the nine Indian alphabets. Nine sizes, all from `T`, and a page never sets its own. `ui/alphabets.ts` says how
much larger each alphabet is drawn, how tall its line is and how much room its signs need, so a page looks the same in all eleven
languages. The recap's display typefaces have Latin and Devanagari only, so its headlines in the other eight are Anek's SemiBold.

| Name | Size / line | For |
|---|---|---|
| `tiny`, `small` | 12 / 16, 14 / 20 | Names under icons and dates on a line, then labels and the second line of a row |
| `body` | 16 / 24 | Everything else |
| `big` | 18 / 24 | The title of a group |
| `say` | 20 / 28 | An answer of Chanakya's that needs more than two lines |
| `h1`, `title` | 24 / 32, 32 / 40 | The name of a page with a back arrow, and of a main page |
| `lead` | 42 / 44 | The amount that answers a question to Chanakya |
| `hero` | 48 / 56 | The one number of a page |

- Regular is for reading, medium for names, semibold for amounts and titles. Devanagari gets more height inside `T`, so a bare
  `Text` is cut at the top. In a column, amounts use digits of one width (`COLUMN`), and two side by side share one size (`fitted`).
- A long amount is set smaller, and a title stays on one line. Nothing is cut, or wrapped into a lone word: `T` keeps
  the last words together. Of several names, show the first and "+2".
- **An outline is something to press** (`Icon`, 1.6 thick at any size). **Filled is a picture or where you are** (`Solid`): a
  budget, a kind of spending, the open tab. One drawing has one meaning, and all of them are hand-built.

## Colour, in light and in dark

One light theme and one dark, the same at every hour, both chosen and neither the other turned round. Light is the default everywhere,
also when the phone is dark: dark and "As phone" are a choice in More (`useLook`). `wear` puts the colours on, and `look.test.ts` fails when a word can't be read in either, on
the page or on the sky. A change of look is done when every page has been opened in both.

- **Words:** `c.ink`, `c.sub` for the quiet line on a card, `c.onSky` for one straight on the sky, `c.faint` for arrows only.
- **Green is saved** (`c.saved`). **Amber is little left, under 20%, or money that leaves within two days** (`c.low` for
  words, `c.fast` for a bar). **Red is over a budget, or a month that is short** (`c.over`, in words and bars). Over other apps the
  same three hold, and green there means fine.
- **In a chat, blue is one thing: the sky** (`c.mine`). It is behind their own words, and on the days to come on which something leaves, in the calendar and before the row of
  that day in the list under it. The reason under an answer is a step quieter (`c.told`), and an amount in it stands out in ink.
- **A budget has one colour** (`partColour`), for its part of a bar and its tile (`Badge`). A bank's colour (`bankColour`) is
  for its card in `Deck`. On the calendar a costlier day is a bigger, deeper mint bubble (`c.heat`), and its amount waits for a tap.
- **Black is for speaking over other apps** (`night`). The dark theme is a dark page, not that black. `useTone()` serves both.

## Space, corners and lines

Eight steps: **2, 4, 8, 12, 16, 24, 32, 48.** If a gap looks wrong, move one step and never between steps.

| Distance | Where |
|---|---|
| 12 `EDGE`, 16 `PAD`, 24 | Screen to a group, a group to what it holds, and between two groups |
| 28 `TEXT` | Where every word starts, on the sky or on a card, and the back arrow too |
| 8, then 4 and 2 | A label to its group or an icon to its word, then two parts of one thing |

- **Use the whole screen, from 360 to 430 wide.** The answer keeps its place and a taller phone gets more air. A half-empty page
  is missing its next step, and a crowded one has a row that belongs on another page.
- **Corners** (`radius`): `card` holds things, `inner` sits inside a group, `full` is for what can be pressed, and `night` is
  the black card's alone. A tap takes at least 44, even on something drawn smaller.
- **One hairline** (`Hair`), from where the words start. A shadow is only for what can be picked up, the undo line and the thumb of
  a choice, and for what stands in a chat. There the ground is one calm colour, and white on it has no edge of its own, so `lifted` gives a
  thin rim and a soft shade: `near` for a question to press, `card` for a card, `over` for the field.

## Numbers

- **A number says who told it and when:** "IDFC First, yesterday", "Counted from 25 Dec", or "about" with the usual rate under it.
- **Money that has a job isn't free.** The bank's number less the cards, bills before the next pay, budgets, what they always keep and the virtual wallet is free to save. Only `FreeRow` and "Where your money is" draw it.
- **Numbers shown together add up,** and a tap tells something new: the next question the number raises, never the number again.

## The pieces

| Need | Use |
|---|---|
| The top of the four main pages | `TabTop`: one title size and one height, so what follows starts at the same place |
| The page, its one number, any bar in parts, how full one thing is | `Screen`, `Total`, `Parts`, `Level` |
| Rows, a named group, free content | `Row` inside `Panel`, `Section`, `Card` |
| One of a few, more or less of something | `Segments` for words, `Choices` for pictures, `Stepper` |
| The thing to do, a small one inside a row, an icon to press | `Button` (52 high, filled once per page), `Chip` (40 high), `Round` |
| A payment or anything to change without leaving, something that opens in place | `Sheet`, `Unfold` |
| Two answers to a question | `ChoicePair`: two chips, the suggested one filled and on the left |
| One account of several, a day in front of a row, a budget's picture | `Deck` (swiped, with the page below about the one in front), `DayTile`, `Badge` |
| The month to look at, and that something was done | `MonthArrows` at the top right, `justDid(text, undo)` |

## Motion

Motion says where something came from and what changed. A page that is swapped for another feels like a website.

- **What was tapped becomes what opens.** A row opens in place, and the page follows it.
- **Between the four main pages the sky and the bar stay still.** Only what is different moves.
- **Each piece has its move:** `Rolling` turns an amount over and never counts through sums that aren't true, `Unfold` opens a row
  and the page follows, `Glide` brings a list from the side moved to, and a change waits until it can be seen (`useWhenSeen`).
- **How:** transforms and opacity on the UI thread, 150 to 500 ms to answer a tap, and longer only for the one or two moments
  worth filming. A finger can interrupt anything, and every movement comes to rest.
- **What stays still:** the sky once its clouds have arrived, words being read, and everything below what was tapped. Nothing
  loops. With reduced motion on (`useReducedMotion`), show the end and skip the way there.

## The four surfaces

**The app.** The four main pages share one sky and one bar, and other pages open over them. A row is one line: a name, and
what matters at its right. What explains it shows when it is tapped, and a screen reader hears it from the start. A second
line stays only where the row would not be understood without it. Home is what can still be spent: the bank and the cards
side by side, then every budget with a slim bar as long as what is left in it, in the budget's own colour, amber when little
is left. One that is over has an empty bar and says by how much in red. Then one thing to do, never two, and what is good to know. A bill the
bank can't pay stands above the budgets, or what is left to spend would sound like good news. Goals is where the money is:
one slim level (`ui/BankLevel.tsx`) that divides the bank from top to bottom, each part as tall as its share, and always
adding up to it. Goals, "Where your money is" and a purchase Chanakya is asked about use it, and Home doesn't, so the two never look alike. A colour in it means the
same on both: the greys are needed, light green could be kept, green is kept. Putting money aside is one
tap, and the movement is the point: the parts change height and both amounts count over as one leaves and the other gets it.
Undo moves it back. Under it every goal is a row with its day and its bar,
and one at a time opens in place: the way there, drawn as Chanakya's lines are, solid up to today, dotted to the day, with the goal's amount as
the level it reaches (`features/goal/Line.tsx`), then what to put aside. Adding a goal is the small round button beside the title. "Bring it
closer" holds three changes at most, each with what it wins at the right. Tapping one moves the dots and the day in green, and what it showed is
the day they get when they do it. Every state, from just begun to past its day, keeps this shape (`goalPage`): with no day to reach, the dots go on
level, and without a bank balance there is no level. Home and the Calendar share the month, and one that is over asks for nothing:
Home becomes what went, how it compares and what stood out (`PastMonth`).

**Chanakya** opens out of the microphone, as the first run does. An answer has one order of attention (`features/talk/`):

1. The amount alone at `lead`, green when it is kept and red when it is over, and the rest of its sentence under it (`lead.ts`). It leads only when
   his sentence begins with it and we can prove it. Otherwise the whole sentence leads at `h1`, or at `say` when it is long. Where a card carries the large amount itself, as
   a split and a what-if do, his words are the quiet line over it, so nothing is said twice.
2. The reason, at reading size and a step quieter, in whole paragraphs of about six lines before "Show more". Its amounts stand out, so the eye finds them without
   reading. A list that the card under it holds too is left out.
3. The picture or the rows. All names and amounts are one size and stand in line, and the largest or best row is semibold.
4. Where it came from, and what to ask next, each question in a white pill that can be read in full.

Their own question is in the blue of the sky, on the right, at reading size, and its one squared corner points at them.

Paragraphs stand 12 apart, the parts of an answer 16, a question 24 from its answer and 48 from the answer before, so each pair reads as one piece. The sky is only at the top, and the page under it is
nearly white. The newest question moves to the top. While he works, one line says what he is looking at, and the answer takes its place word by word.
While they speak there is only the sky, their words, their voice and the one button that ends it. He speaks aloud only when they spoke.

**The card and banners over other apps** are the same page in black: one number in green, amber or red, a few words, the bar,
and on the card the two places that got the most and "Skip it". It drops out of the camera and floats over the open app, below the
phone's own bar, with our icon and "SpendIQ · now" first. It never takes room in somebody else's page. The demo draws the whole phone
around it, the time, the signal and the bank's message included, and follows the same rule: only what a real phone knows may change an alert. The banner is ours to draw (`bar` in `LiveBudget.kt`): the amount, what it was for, what is left, one even bar, and one button.

**The phone's own alert and widget.** Android lays the live alert out: two lines that never wrap, one colour for the icon and
every word, and our bar in coloured parts (`parts` in `LiveBudget.kt`). Beside the camera it shows what this budget has paid
this month in about six characters, never a word like "Over". The phone draws that part (a Live Update on Android 16 and later,
the Dynamic Island on iPhone). Our own pill is only for older phones, where it says the amount for four seconds and leaves,
because it covers the top of somebody else's app, and for the web. The widget is the page made small.

## Chanakya's pictures

A picture is there only when it says more than the sentence, and it is the simplest one that answers. Its sizes add up to the amount in the
sentence. When they can't, there is none. How one is chosen is in [AGENT.md](AGENT.md#words-or-a-picture).

| The question | The picture |
|---|---|
| How much on food, yes or no, advice, a meaning | None. The sentence has said it |
| Am I spending faster than last month | A line that climbs over last month's fainter one, with the gap named at today |
| Where the month may end | The same line, going on dashed to the likely amount |
| Where it went | One whole bar in the budgets' colours and a row for each part, the largest one semibold with its share beside it. Among shops only the largest has a colour |
| By day | The calendar in small tiles, a costlier day deeper, the costliest ringed. Up to a week is columns |
| Month on month, by week, weekday or hour | A few wide columns, one of them dark with its amount. The usual month is a dashed line, and what this month may still add is a dashed outline |
| What changed | Steps from last month's amount to this month's, each from where the one before it ended. Less is green, more is amber |
| The largest places | Lying bars, the largest first, and everything else as one |
| Several budgets over several months, or when they say table | A table with a sum at its foot |
| When they say pie | A pie with the names and shares beside it. It is only offered otherwise |
| Two shops | Two bars on one scale. What the larger has more is its own dark piece |
| What repeats, bills to come | The weeks to come with those days filled, amber when within two days, and each row's picture in the colour of its day |
| Can I buy it | The level of Goals: what it takes in the budget's colour, and what is left after it, large. What is missing is red. What another budget lends is a row under it |

- **A title, one number, one dark part.** The title says the finding, unless his words have, and leaves the amount to the picture. "Show it another way" stands at the foot. An amount in his sentence isn't
  said again when it can be helped.
- **One scale, from zero.** One very large column is drawn cut, and its row says so.
- **It draws itself once** (`useDraw`), in the order it is read, in about half a second. The same result is never drawn twice in one answer.

## Before calling a screen done

1. `npm test` passes, the design and look checks with it.
2. Look at it at 360, 390 and 430 wide, in light and in dark, in English and in long Hindi, with ₹1,00,000, an empty month, an
   overspent one and a slow network.
3. Cover the words and ask what can be tapped. Cover the icons and ask what it will do. Tap everything twice, fast.
4. Say its row from [PRODUCT.md](PRODUCT.md), then take each point of view in [CLAUDE.md](../CLAUDE.md) in turn.
