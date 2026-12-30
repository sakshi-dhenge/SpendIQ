# What we learned

Feedback from using the app, and mistakes that cost us time. Read it before changing a screen, and add to it when something
new comes up: what happened in one line, then the rule. [CLAUDE.md](../CLAUDE.md) holds the goals and the taste. This file
holds the reasons.

## Feedback on the app

| What was said | The rule now |
|---|---|
| "Why is there a − in amounts? It is obvious they are spends." | No minus signs. An amount says what it is in words: "₹840 left", "₹3,400 over". A bare number gets read as money spent. |
| "The move to options take too much space. Be smart about what matters." | Never a wall of chips. Show the four or five likely choices as one line of icons, with the current one marked. The rest wait under "Other". |
| "Home doesn't feel cohesive or elegant." | One look for every page: the same light, number, line and ground, and the same coloured icon for a budget everywhere it appears. A page with its own style looks like another app. The monthly recap is the one exception, and Sakshi approved it: it is opened once a month to be enjoyed, so it may look like a newspaper, an illustrated story or a magazine. Which one a month gets follows from the person and the month, so every browser shows the same. A look keeps its own colours in dark mode, because a newspaper stays paper, and its colours and sizes live in its own `style.ts`. The row that opens it looks like the rest of the app. The recap is also the only place that may give a badge, which Sakshi decided too: one, on its last page, for something their own payments show. Streaks, confetti and cheering stay out everywhere. |
| "The clicks in the calendar aren't polished." | A tap needs an answer the eye can follow. The ring travels to the day, the list comes from the side you moved to, and nothing below it jumps. Sliding a finger works wherever tapping does. |
| "This for today, cost numbers… cringe to read." | Money is always the month's. No amount per day or per week. Only when somebody asks for a daily average do they get one, with the month beside it. |
| "Why ask the user and burden them?" "The more work we take off their plate the better." | Sort and guess first, and let them correct it. One correction covers every later payment to that place. Do every step except the last one: ordering and paying stay with them. |
| "Showing just 'Over' does not make any sense." | The live alert shows the amount spent this month, coloured green, amber or red. The limit and how far over are one tap away. A verdict without its number tells nobody anything. |
| "Don't add Hindi in live alerts. It should be visible and nudge." | Alerts over other apps are English only. They get louder with the budget: green only sits there, amber and red also drop down with two soft buzzes, and speak once more before paying. The card a tap opens leads with the same number in the same colour. |
| "'There's dal at home' is the most stupid thing ever, and really cringe. This is a premium app." "We can never assume or judge what somebody has or doesn't have, in groceries or food." | Words left for yourself were our favourite idea, and in the first pitch. Shown over a food app they read as a cheap joke about somebody's kitchen. "Milk, eggs and bread are due", "About to order?" and "You usually order around now" were guesses from old payments. All of it is gone, from the card, the alert, the widget, Chanakya and the pitch, and none of it comes back in another form. The app sees payments and nothing else. It says what was paid and what is left, watches only what it was asked to watch, and when somebody asks what they need or should cook, it says it can't see that. |
| "We won't have such cheap statements." | Cut every line that cheers, coaxes or tries to be your friend: "so enjoy it", "while the habit is warm", "if the urge has passed", "it happens", "the way you'd tell a friend". Say the fact and the next step: "Already counted in your budget." Read every line aloud and ask if a bank's best app would print it. |
| "The sticks progress bar can be better. Keep the notification clean, the sizes polished, and the alert's icon and text fully red or green." "Can't the alert show it as a picture too? Colours, clean, premium, the same through the app." | Android draws its own bar as a thick stick beside a thin one, so we first gave the live alert no bar, and it read like a text message. The phone does let an app colour each part of that bar itself (`parts` in `LiveBudget.kt`). The alert now carries the same line as the app, with its icon and every word in one colour, so what is learned in one place is read in the others. Before deciding the phone won't allow something, try setting it part by part. The banner is ours to draw: three sizes of type with one job each, over one even bar that is darker past the budget. |
| "Remove 'I'm buying' and 'Not now' from the notification. People won't do the whole journey of what they are buying. How do we make them more aware?" | An alert asks for nothing. In the few seconds before paying, a nudge has to work for somebody who never taps it, so awareness comes without a tap: one new fact as the shop opens, the total before paying, what changed after. A line that never changes stops being seen, so the fact is another one each day. Talking it through stays one tap away. Stopping somebody is stronger, so the pause is theirs to switch on, and the way past it is one tap. |
| "The buying thing, we had decided to remove it, right?" | We had taken it off the notification and left it on the card one tap behind. A decision about words or buttons holds for every place they stand, so search for them all the same day. The card now shows where the month went, and offers one way out. |
| "The live alert is not well placed." | During a call the phone gives the place beside the camera to the call, and our own pill then sat on the shop's address bar, shrunk to a ring that said nothing. Where the phone can draw it, only the phone draws it. During a call a banner speaks instead. Test over a real app, in a call too. |
| "The notification text is not well formatted. It looks chaotic, not elegant." | The phone sets the first line of a live alert in large type, about 26 letters wide. Ours wrapped and left one word alone, over two more lines with three amounts. Now it is two lines that never wrap: what is spent, then what is left or how far over. Test an alert on the real phone, with real five-digit amounts and not only the tidy sample ones. |
| "Why double, and the same info given twice?" | Two things on one screen never say the same number. The total is beside the camera, so the banner leads with the difference. The bank has just said what was paid, so the line after paying leads with where that leaves the month. Before adding a line, look at what is already on the screen, including what other apps put there. |
| "I don't like this stick bar design. I have told you many times." | We had fixed it each time only where it was pointed at, and it lived on in the black card, Home, the widget and a budget's page. When something is turned down, find every place it is used and every close relative, and change them all that day. A budget is one solid bar everywhere: what is spent, then in colour the one amount that matters. Fine sticks stay in one place: as the voice, while someone speaks. |
| "Jars don't look rich." "The watch dial looks off." "The goal theme is biased." Then: "Nothing cheap, nothing that looks like a template. Something they haven't seen in any app, and still easy to read." | No pictures standing in for data, and no theme built on one person's goal. A tidy screen isn't a memorable one either. The look has to come from what only this app is about, money left and time passing, and do something on every surface. Then check the other half: is the number understood in a second, with no legend? |
| "It should feel live: smooth animations and transitions." | Things move from where they were to where they belong, the page answers the finger, and everything comes to rest. A page that is swapped for another feels like a website. |
| "I want light and dark mode." Then: "Drop the 4 different time thing, and keep one dark and one light mode overall theme only." | One light theme and one dark, the same at every hour, both chosen and neither turned round. Every colour has a value for each in `ui/tokens.ts`, and `look.test.ts` checks that words can be read in both. We had drawn a sky for each part of the day, and green and amber words that read well by day had a contrast of 1.8 at night. Words on the light are ink, and every screen is looked at in both themes. |
| "I don't like the dark pill in the app." | Black is only for speaking over other apps: the live alert, its card and notifications. The dark theme is a dark page, and not that black. |
| "Over budget should be red on Home too. One styling language across the board." | We had kept red for alerts and used amber in the app for both "little left" and "over", so the two looked the same and the app disagreed with its own alert. One meaning, one colour, on every surface. |
| "The blue colours look bad. Use green." | Few colours, each with one meaning. Green is saved or a calm day, amber is over or nearly over. |
| "Too much clutter on the screen." | Before adding something, take something away. |
| "Audit all the design elements. Look at margins, padding and borders." | "It feels inconsistent" became a list once we counted: 22 gaps, 41 corner sizes, 29 text sizes, 15 border colours, six button shapes and four left edges. One system is written down in [DESIGN.md](DESIGN.md), and the same count is a test, so it can't creep back. Pages take their sizes from it and never add their own. |
| "Looks good but not enough polished and consistent." "Spacing and formatting and having screen awareness." | The right idea is half of it. After it, go over every screen for the same things: one scale, one left edge, the line at the same height, nothing wrapped into a lone word, and the whole screen used well from 360 to 430 wide. The font, the pieces and the background belong to the language too, on all four surfaces. |
| "Not just thinking from the visualisation angle but also product and user experience and usefulness. Let's have such persons and aspects in md files." "Keep in mind the problem statement, and the goal of winning this hackathon and what matters for that." | A change that looks right can still do nothing for the person. [CLAUDE.md](../CLAUDE.md) names eight people to look as, one at a time, and [PRODUCT.md](PRODUCT.md) has the question each screen answers and what the judges score. Write a screen's question before drawing it. |
| "The graph bar on Home seems useless. I don't know what to interpret from it." | A picture on Home has to answer the question they came with: what would this purchase leave me? A record of the days gone by belongs on the Calendar. If it needs a sentence to explain it, keep the sentence and drop the picture. |
| "None of the four options feels useful. What else would I like to see to understand my money?" | We had drawn the same number four ways. Before redrawing, list what the person wants to know and what the screen is missing. Here it was the bank balance and the card bill. |
| "The bank and card page is really poor. The visuals and the information can be much better." | The tap repeated the number that was tapped, over a plain table. A tap has to answer the next question, and an account should look like the card in their wallet. |
| "Home should have a summary, action items and things to be aware of." | Three groups, always in this order: the facts, what there is to do (two at most, each with its button), and what is good to know (it asks for nothing). A quiet day says so. Each thing's detail stays on its own page, and Home borrows it only while it can be acted on or is news. |
| "How will email and SMS get my statement and card bill? Is it free?" | Say where every number comes from, and what it costs, before asking for a permission. The page that asks also says what Google is about to say. |
| "Not over engineered. The main things should be smooth and work." | Finish the main paths before any rare case. |
| "The bars and sticks we use to show the data are really awful", about the first talk screen, and "the sticks, the blocks and the transitions look good", about the second. | In the first they were decoration. In the second each one is a real payment, and the same ones regroup to answer the next question. A mark has to mean something. |
| "These round things look pathetic." | We replaced a picture that was already liked, because we read a comment about the older version as if it were about both. Match each comment to the version it was made on, and improve what is liked instead of starting over. |
| "Dates and shops can go to the AI. The person's name, email or phone number should not." | Hide who, not what. People get a stand-in name on the phone before anything is sent, in one place, and the page that shows what AI sees stays true. |
| "Say aap, with respect." | The voice was going to say "tum", like a friend. Respect comes first: aap in Hindi, tumhi in Marathi, always, even to someone who is casual with us. |
| "Give it a name. Warm, young, helps, teaches, builds good habits." | One character, written once and used by every prompt and every sentence of the phone. He offers one small habit at a time, as a try, and a slip costs nothing. |
| "Not a person's name. Something about money. Only English." | We offered women's names, then Hindi words, and settled on an English one. On 29 December the owner chose Chanakya instead. A name is theirs to change: it stands in one place in the app and one on the server, so changing it takes minutes. |
| "Chanakya is he." | Chanakya is a man’s name, so he speaks as a man in every language. Decide a character’s gender when choosing the name. |
| "These four options are very similar, what's the point?" "These are too heavy." "This is even more complex. No way." | First we showed one layout in four colours. Then we answered with rich materials: folded paper, glass, engraving, ribbons. Each was an idea about decoration, and each filled the screen. What helped was taking things away: one number, four budgets, one thing to do, and one movement on a page. |
| "This page isn't looking good", with a picture of pale words on a pale sky. | We added dark mode to the words and cards and left the painted skies light, so on a phone in dark mode nothing could be read. The test only checked colours against the plain page. Now it checks every colour behind the words, and a look is finished only when each page has been opened in both. |
| "Let's keep today's design only." | After twenty options the one they kept was the one they already had. Its layout had been shaped by their own comments for days. Improve what is liked first, and offer a new look only when asked for one. |
| "Also give options by evolving the current app." | We only offered new beginnings. Always put today's design, improved, beside them, with a picture of how it is now. People choose by comparing. |
| "Keep the mic open, and I press it again to shut it." | It stopped by itself after a short silence, so a pause to think cut people off. Now it stays open until the second tap, and "Tap when you’re done" stands over it. Only the card over another app still ends by itself, because it also opens by itself. |
| "Is this using AI or what?" | Every typed question had been answered by the phone alone. AI was offered only on the microphone, so someone who typed was never asked and never got it. The first question of either kind now asks. |
| "And if I want to split rapid with 3 of my friends": "this did not answer my query." "It didn't answer my question, right?" | It understood Rapido, showed the whole travel split, and told the person to divide it themselves. An answer that shows something near the question is a wrong answer, and so is "you would have to add the two". The model may not do sums, and nobody had given it a way to ask for one. Now it writes the sum, `{total}/4`, and the phone works it out (`core/sum.ts`). Chanakya has tools for sums, lookups, the web, shops and actions, and he goes round until the question itself is answered. A shop they misspelt is found by its name in the month. |
| "I can't scroll up to what I asked before, and my chats are gone when I come back." | A talk is one page: the newest answer has the screen and the last one peeks above it. Chats are kept on the phone, by day, and a chat goes on if you return within half an hour. |
| "The Chanakya screen is not good. The question and its answer are not easy to understand. See how ChatGPT does it." | We had invented our own way to read an answer: an amount floating in one place, words in another, and the question somewhere below. People already know how to read a chat. Keep that order (question, one clear sentence, reason, picture, sources) and spend originality on what only we have: a picture made of their own payments. |
| "I asked for tips and what I can carry into next month. The answer wasn't clear at all." | Two questions got one paragraph that answered neither first. The first sentence answers in the words of the question and has to stand alone. A second question gets its own answer. Each idea carries the amount it would keep. |
| "I liked that it mentions its sources." | One quiet line under every answer: how many payments, which bank, which site. A tap shows all of it. |
| "Balances and pay can go too, so it can find something useful." | A promise changed, so every place that made it had to change on the same day: the page of what AI sees, the sheet behind an answer, the first run, the README and its picture, PRIVACY, DATA and the test. The first run still said balances are ignored, and the README's picture still said "No names. No rupees. No dates." |
| "Can we get richer information from the email or from the SMS, so the user has a bit more context of where the transaction is coming from?" | A list stays quiet and the payment's own page is complete. A row says the two most useful things its picture and heading don't, whole or not at all. A payment to nobody is called by how it was paid, such as "UPI payment". Only what the bank said is shown, so a row can be missing, but never guessed. |
| "Club the page into categories. Give a toggle at category and app level. Detect new apps, and by default all will be selected in food and shopping." | One card for each budget, with a switch for all of it and one for each app. Ask only where the answer isn't obvious: shops are on from the start, a new one needs nothing, and we save only what somebody changed. |
| "In onboarding there can be no rent, or rent can be 0 as well." | The row for rent opened with ₹8,000 already in it, so passing it by meant agreeing to a rent. A field about somebody's life starts empty, and "None" is an answer with its own button, in every language and by voice. |
| "Make the demo a journey into our product. Explain the features on the side and let people really use the phone. No need for morning, afternoon." | The page beside the phone had controls for us. A visitor needs a reason to touch the phone, so it now explains one thing at a time, takes the phone there, and lets go. Nothing asks for a choice before something has been seen. |
| "The live words looked janky, and once they didn't show up on time. It should be consistent." | Two pieces of the page drew the same sentence, and each wrote over the other. One card owns the words, they only grow, and a word that was shown never jumps back. |
| "The whole point of Document AI is the document understanding Sarvam has. I just don't want personal data to leave the device." | We had answered a question about privacy by using Sarvam less. Privacy is what goes out, and not who reads it: the phone covers every private thing in a copy of the page, the person sees that copy, Sarvam reads it, and the phone checks the sums. |
| "How generic is the statement reading, and how many types can it handle?" | It knew five layouts, and we only noticed when asked. Read a table by what its columns mean, never by whose it is, and keep an invented example of every layout with a test that nothing private is in the copy that leaves the phone. |
| "Use the real Swiggy, with its logo and name." | An invented food app needed explaining, and a real one is understood at once. The sample shows the app people know, with one quiet line that says it is a demo and orders nothing. |
| "Name it virtual wallet, and let me keep a cushion that always stays in my account." | Setting money aside is a promise about the balance, so it needs a name people already have a picture of. The free amount leaves out the wallet, the bills to come and the cushion, and is the same number on every page. |
| "This goal page is very confusing. It should be simple: how far we are from the goal, and why and how we will reach it." | It had seven amounts before the first scroll and cut one sum in two ways, with a legend and a line that explained our counting. A page answers the questions its reader has, in their order, each once. What we know beyond that waits behind one row. Our own terms are explained where they are used, here where money is put aside. |
| "Goals should have multiple goal support as well. Clear actionable tips. Intuitive, elegant, premium looking, with visualisations where it makes sense to reduce text overload." | The page was clear and plain. One line that reaches a level said how far, how fast and when, so three sentences could go. A picture earns its place when words leave for it. A tip has to keep what it showed: "23 days sooner" that left the day where it was, was a promise broken by the next screen. And two goals share one bank: the money, and what a month leaves, go to the sooner one first. |
| "He should be smart about any money question, and not answer random things like coding." | The prompt had no line about it, so he wrote essays. What is his is written once, for the prompt, and the phone holds the same line for a search and without the AI. A no is one kind sentence, then something useful of their month. |
| "Why this same visualisation? We should make it dynamic, based on the need, and the model should know which to choose and when." | "Month on month on food" got the line of this month over the last, as nearly every question did. The model chose the money and never the picture, and one fixed drawing hung on each kind of result. Which money and how to show it are two choices now. The model, the phone's reader and the person all make the second one in the same few words, and one amount gets no picture at all. |
| "How changing the cart can update SpendIQ's alert, that is just wrong." | We let the demo's alert follow the cart, because the demo could. A real phone never sees a cart, so everybody who knows phones saw a trick. A demo does only what the product can: the shop opened, a payment page opened, the bank's message came. |
| "It doesn't look like a live alert or a notification. Not at all realistic to a phone." | It was a white box pushed into the shop's page, without a status bar or a name. An alert floats, comes out of the camera, says who speaks and when, and the phone around it has its time and battery. Compare with a real phone's picture before showing it. |
| "Someone seeing this first will have no idea what this is." | The first page began with a shop's logo and three equal buttons. It starts with what the app does in one sentence now, shows it at work on a phone, and has one filled button. |
| "Chanakya is he." | We had made the voice before the name. A name brings its own person, so the words, the voice and the prompts follow it in every language. |
| "Crystal clear. Any new user should not feel too much complexity in understanding the page." | Pages had grown by adding: the limit stood three times on a budget's page, a yearly sum beside the monthly one, a second total under the first. A number appears once, history and sources wait behind a tap, and a link that says "See them" opens exactly those. |
| On the real model, "which day do I spend most on eating out" got bars of all spending, and Swiggy against Zomato showed "Zomato: ₹0". | A picture is checked against its sentence like an amount is: the same money, or no picture. Our own score had passed the first one, because it looked at the kind of chart and not at whose money was in it. |
| "The add goal button does not need to take so much space", and "There is no place where we can see the virtual wallet. The concept of virtual money and keeping things aside was a really strong concept." | Several goals had turned the page into a shelf of cards, with the rarest action as the biggest tile and the strongest idea in a row behind a tap. The idea a page exists for is what it draws first, and putting money aside is seen to move. A thing done once a year is a small button. |
| "Put the light mode as the default mode everywhere." | The look followed the phone, so a judge with a dark phone never saw the page as it was drawn first. | Light is what everybody sees first, in the app, the demo and the download page. Dark is a choice in More. |
| "It should go top to bottom, so I can see what I have and what gets subtracted." Then: "Not polished or elegant or clean." | Free, wallet and bills were boxes side by side. The first try at layers put boxes with outlines inside another box. | One slim level beside plain lines. When a group already has a card, nothing inside it gets a box or an outline. |
| "Reduce text and visual overload." | Rows had an icon tile, a name, a second line and an arrow, on every page. | One line for each thing. The second line waits until the row is tapped. One thing to do on Home, not two. |
| "Home looks similar to Goals." | A good drawing was used on both pages for the sake of consistency. | One language, but each page has its own main drawing, because each answers another question. |

## How we work

- **Judge answers with the same questions every time.** 24 questions, asked as people ask them, are answered and then marked by
  another model on whether they answer, are clear, true and useful. Reading a few by hand had told us it was fine: 2 of 24 were
  good on every mark (`npm run judge`). The same version moves by two or so from run to run, so a small change proves nothing.
- **True isn't the same as worth saying.** The first patterns Chanakya noticed by himself were proven and dull: "groceries in the
  morning". He now looks only at what people choose to spend on, and the next thing to ask is how to spend less on it.

- **The person using it outranks a review.** Our reviewers scored Home 9 out of 10 on the same day it was called "not elegant".
  A score says a screen has no obvious fault. It doesn't say it feels right.
- **Show something that can be touched, early.** A still picture hid that the calendar felt rough. For a change of look, make a
  small prototype with real motion before rebuilding pages.
- **For a new look, show several finished directions and build none of them.** Different designers draw the same screens with the same
  real numbers, moving, without seeing each other's work. People can say what they like about a picture, and rarely about a
  plan. Give the designers the freedom that was given to us: our first brief asked for mismatches in today's screens and could
  only have led back to them. Put all of them on one page to open in a browser: each with a name and a number to answer with,
  the same screen side by side, every movement named, in light and in dark. Shown one after another, they couldn't be compared.
- **Open the live page while it is being published.** For some seconds after a publish, one place on the network has the new page and
  not yet its code. Our address answered for a missing file with the page itself, told the browser to keep it for a year, and that
  visitor had a blank app for good. A missing file is now a 404 that nobody keeps, and the page tries again by itself.
- **Leave the laptop usable.** One heavy job at a time, two test browsers at most, and servers and build daemons stopped when
  they aren't needed.
- **Show the AI's calls, don't describe them.** The phone draws the picture before the AI answers, so nobody could tell whether
  it was used at all. The page for trying the app lists each call with what was sent and what came back (`server/dev/dev.html`).
- **Tests are silent.** The page tests read every answer aloud on the laptop somebody was working at. Scripts switch the voice
  off before they open a page.
- **Test the bad month.** Our sample month behaves well, so every picture looked fine. A real first month has guessed budgets,
  several of them overspent, and payments with odd names. Look at each screen in that state too (`home` overspent, an empty
  month, long Hindi words, a small phone).
- **When every budget is over, the budgets are wrong.** Say that our first guess was off and offer what they usually spend.
- **Open the last row on the page.** Its buttons came up underneath the bar, where nobody would find them.
- **Numbers shown together must add up.** "12 months" and ₹7,340 a month came to ₹1,920 less than the ₹90,000 goal beside them.
  Multiply out every pair of numbers on a screen, because a judge will.
- **Follow a sum to its end before showing it.** "Free to save" first left out card purchases after the bill, and then the money
  already put aside for the goal. Spending from a budget must not make it go up either. A test holds that now.
- **One question, one sum.** Home said "Free to save ₹247" in green, and "Your money", one tap away, said ₹5,129 more was needed: one stopped
  at the end of the month, and the other counted the rent on the 2nd. How much is spare is worked out once, in `core/moneyNow.ts`, up to
  the next pay and not the end of the month, and every page shows it with the same row. `brain/free.test.ts` holds that.
- **One fact, one wording.** The same renewal was certain on Home and only likely on its own page.
- **Undo takes back one change, never the whole month.** Ours put back a saved copy, which also threw away a payment that came in
  meanwhile. Reverse only what that tap did.
- **Look for the same thing done twice.** Home had two microphones and three ways to undo. Each was fine alone.
- **Change shared pieces, not pages.** When one page is restyled alone, the app falls apart into styles.
- **A rule has one home.** `CLAUDE.md` said the live alert has no bar after it had one, because the rule stood in two places
  and was changed in one. `CLAUDE.md` holds what every session needs, `PRODUCT.md` what the app is for, `DESIGN.md` how it looks
  and moves, and this file the reasons. Write a rule once, with its reason, and link to it. Guides that grow get followed less.
- **An offer never pushes out something due.** The card for bank emails took the place of a renewal leaving the next day. Offers
  wait for a quiet day.
- **Try a reader on wordings someone else collected.** Ours read all of its own test emails and 73 of 89 new ones. The misses
  were a few general ways of speaking, so we turned those into the short words a text uses (`core/mail.ts`) and kept one reader.
- **Name the model that did the work only after checking it.** A helper we labelled as one model had run on a weaker one. Set it
  every time, and check again what the weaker one said.
- **Say what is not done.** "Tested on the web" and "tested on a phone" are different claims.

## Traps in the code

- **A height handed back to `auto` after an animation sticks on Android.** The row that grew stays under the next one. Keep the
  measured height and let it follow its content (`ui/Unfold.tsx`).
- **Reanimated's `*_SYNCHRONOUSLY_UPDATE_UI_PROPS` flags stay off.** They can make a `Pressable` inside a moving view drop taps.
- **Reanimated's `entering` on the web takes a view out of the layout**, so its parent shrinks. Use `Rise` in `ui/night.tsx`.
- **Animate transforms and opacity, not width or height.** A hundred ticks are one path under a sliding window for this reason.
- **A page that stays mounted under another one keeps its Back handler.** Register it only while the page is focused.
- **Loops that never end keep the screen drawing.** Every movement comes to rest.
- **Devanagari sits higher than Latin and is cut at the top.** `T` in `ui/kit.tsx` corrects both, so never use a bare `Text`.
- **The Devanagari font draws no middle dot.** "··82" lost its dots in Hindi and Marathi. Use "••82", and look at every sign in all three languages.
- **A disabled button needs to look disabled.** The press animation once overwrote its opacity.
- **A mouse click follows a drag on the web.** A finger that slid across the calendar chose the first day again when it was let
  go (`features/MonthGrid.tsx`).

- **A bank's name on an email proves nothing.** Read the address, not the name before it, and trust only the first
  `Authentication-Results` line, because a sender can write one too (`core/mail.ts`).
- **A text and an email about one payment arrive seconds apart, so two equal payments minutes apart have two of each.** Pair each
  email with the nearest text, and let a payment take only one (`core/money.ts`).
- **The order in which things arrive must not change the ledger.** Our tests always read texts before emails, so 88 of 1,055
  payments were counted twice when the emails or a statement came first. `npm run sim` now tells one quarter in six orders and
  asks for the same ledger, balances and card dues each time (`sim/once.ts`).
- **Without `SELECT_ACCOUNT`, Google hands back the account it already knows**, so a second one can never be added
  (`MailAccess.kt`). And two accounts can hold one email: compare the email's own Message-ID, never Gmail's id.
- **Gmail says "too fast" and "not allowed" with the same 403.** Only the first is worth waiting for (`services/gmail.ts`).
- **"They closed the screen" and "it failed" must never look the same.** We treated every answer from Google's account picker that
  had no key as a change of mind, so a missing setup step looked like a dead button. Every way out now says something, with
  Google's error number (`state/mail.ts`).
- **Read an email's subject for which card it is, and never for how much.** Axis prints the card's digits only there. Without it a
  bill for "AUGUST 2026" went to a card ending 26 (`core/mail.ts`).
- **Open old emails before new ones.** Newest first showed payments sooner, but a refund was read before the thing it was for, and
  was lost for good (`core/readMail.ts`).
- **A promise about privacy covers the voice too.** Emails never went to AI, but an answer that named a shop from one was sent to
  be read aloud (`features/useTalk.ts`).
- **A page about privacy names every way out, not only the new one.** The first draft of "What AI sees" said "no names" and left out
  that spoken words, uploads and unplaced shop names do go to Sarvam (`app/sees.tsx`).
- **Send words from a list, not text with things taken out.** Taking names out of a sentence misses some. What the phone writes
  for the model is built from the names it recognises as shops, so a person it doesn't know can't slip in (`ai/names.ts`).
- **Remember a sum by the list it came from, never by a timer.** The stores replace a list on every edit, so a sum kept beside the
  list can't go stale. Home went from 159 to 27 ms and the hourly read from 2 s to 0.1 s with 1,500 payments, and
  `node scripts/bench.mjs` measures it. A list handed out this way is shared: copy it before sorting it.
- **Hold a month only against another whole one.** A month still running, or first seen on the 18th, always looks cheap.
  `monthsOf` says which months were seen from start to end, and only those are compared (`core/months.ts`).
- **A sample with one month hides half the app.** Nothing about earlier months could be seen, tried or shown to anyone until the
  sample had an October and a November (`core/seedEarlier.ts`).
- **A run while the app is closed starts `index.ts` too.** Anything started there runs every hour, so price lookups and the
  on-open reads wait until the app is really open (`guard/whileClosed.ts`).
- **"Remove what it added" includes what it changed.** Payments went, and refunds taken off other payments stayed
  (`core/messageImport.ts`).
- **An insight was right on paper and wrong in life.** "Less on food than usual" was said while a third of that food was still waiting to be sorted, and "more needed by the 1st" was said the day before pay. A sentence about a budget now stays silent while unsorted money could explain more than a quarter of it, and one about running short looks at payday first. Thirteen invented people check every sentence against the truth: `npm run sim`.
- **Two meanings of "unsorted".** The first version of that check counted a gym membership and a phone EMI as unknown, because it had its own idea of the word. `isUnsorted` in `core/where.ts` is the only one.
- **The answer sheet can be wrong too.** Joining HP Pay with Hindustan Petroleum failed the simulation, which called the same pump by its app. Before fixing the app or the sheet, find out which one is true.
- **Try a fix on days it never saw.** The ledger fixes passed the usual simulation, and `SEED=3 npm run sim` still counted a rent of ₹14,000 twice: the email came at once, the text three hours later. One text and one email for the same payee, account and day are now one payment from ₹2,000 up.
- **Identical isn't always a repeat.** Two equal card texts are one payment only when the limit left after them is equal too. A real second swipe changes it.
- **Dollars aren't rupees.** A card used abroad tells no rupee amount, so "less on travel than usual" was said in the middle of a trip. Months with such a payment aren't compared.
- **A repeat is not a subscription.** Ways to save told a student to stop paying their landlord, and a couple to stop paying their house help. Only a subscription we recognise is ever offered to stop (`mayStop` in `core/repeats.ts`). A person or an unknown payee is a standing cost.
- **A budget is a plan, and the bank is the money.** "Can I buy it?" said yes with ₹5,990 in the bank and a card bill of ₹28,845 due. Every offer and every yes now asks `comesFirst` in `core/moneyNow.ts`, which stays silent when no balance is known or the last one is two weeks old.
- **An amount worked out from a plan isn't in the bank.** The goal's simulated money made somebody ₹15,667 more "short" than they were. Nothing is simulated now. A goal is what they paid for it and what its virtual wallet holds, and the wallet never shows more than the bank has left after cards, bills, budgets and what they always keep. The story takes the same number, nothing is offered to take out while the bank is short, and a reason is named only when it is large enough to explain what is missing.
- **A white flash on the web.** Expo Router loads each page's code on its first visit, so every new page opened blank for a moment. All pages together are small, so `asyncRoutes` is off for the web in `app.json`. It only showed when we filmed the app frame by frame.
- **When someone asks for advice, the number isn't the answer.** "SIP or FD for my trip?" was answered with "₹24,333 to go" in large type and the advice in small. Chanakya now says which of the two leads, his words or the picture.
- **"I can't choose for you" is not help.** He may say which kind fits and why (money needed in three months doesn't belong in a fund). He never names a fund, share or policy.
- **A mask can hide too much.** `40000-15667` looked like somebody's number, was replaced by a tag, and the server refused the whole question. What the phone itself checked to be digits and signs isn't masked.
- **One AI, not two.** "Tips from AI" was a second, weaker one from before Chanakya, with its own prompt, its own switch and its own page about privacy. It is gone, 700 lines with it. Ways to save now leads into the chat.
- **What he starts with is already known, so it is said at once.** A tapped notification opened the chat, showed "Thinking" for four seconds and then left out the offer that was in the notification. The phone writes the opening now, with no model, and checks the amounts again in case the tap came late (`ai/agent/opener.ts`).
- **Two parts of the app give one answer.** The Calendar said Sundays cost the most and Chanakya said Thursdays, because one took the middle day and the other the average. Whatever a page claims, he must find with the same sum.
- **Say what went wrong, not what is polite.** "I didn't catch that" was also said when the connection had dropped, so people spoke louder at a dead line.
- **A cost in working days scolds.** "Or 11.5 working days" beside the repeat charges was true and unkind. It is gone.
- **An answer outlives the payments in it.** Undo took three payments away while they were on the screen, and the page crashed. A saved chat has the same risk. A picture whose payments are gone goes too, and the card says "Taken back" for good (`state/chats.ts`).
- **One word doesn't choose the language.** Speech comes back mixed, so "चाय twenty, auto eighty" was answered in Hindi. A question is in the language most of it is in (`core/replyLang.ts`).
- **After adding a payment, say what is left.** "Added ₹60 for Auto" is a receipt. "₹64 left for travel this month" is why the app exists.
- **Two written amounts never overlap.** Where they would, the larger one stays (`readable` in `core/marks.ts`).
- **A shortcut needs its opposite tested.** To answer a plan at once, the phone took "Set my food budget to ₹10,500" for a
  purchase of ₹10,500. No unit test knew that sentence. `npm run talk` found it in a minute, so run it after changing what
  the phone answers alone.
- **What the phone can work out, the phone draws.** Asked to plan a month, the model wrote every budget twice. The plan is a
  card now. Its parts add up to the pay, one tap starts it on the 1st, and he only says what matters in it.
- **What a sentence counts, the picture must hold.** "6 small grocery deliveries" stood over two marks, because marks were
  joined alike everywhere. Only the grey ones share a mark now, and a sentence names no more budgets than can be drawn one by one.
- **A payment towards a bill nobody saw isn't for this month.** It was taken off this month's card purchases, so Home said ₹0
  on a card with ₹18,833 bought on it.
- **A card asks the log whether it was done.** It remembered that by itself, so a chat opened again offered the same plan twice.
- **Money set aside isn't free.** Keeping ₹1,200 for a dinner made "Free to save" go up, because the budget had let go of it.
- **"Split Rapido" is one ride, and "split that" is what's on the screen.** Nobody shares a month of rides. An uneven share keeps
  its paise, so the shares add up to what was paid.
- **The nearest answer must be near.** With no AI the phone now answers from the words it knows. Its first try answered "Dinner was
  1260 plus 90 delivery, split between 3" with the month's total. A sentence with its own amounts gets its own sum or an honest no.
- **Try the live link as a stranger, with no server.** It is what most people will open, and we had only ever tested with one running.
- **Show the app, not a description of it.** The download page was a list of links. The app itself runs on it now, at the one moment
  that explains everything.

- **A picture the phone is sure of never waits for words.** "What if I skipped Swiggy?" showed "Thinking" for ten seconds while
  the phone already had the answer. Its card is there at once now, and his words take the thinking line's place above it.
  We measured first. When the phone was sure of its own reading, he ended with that same picture 11 times out of 11, and otherwise
  8 out of 15. So only the sure ones come early. "How can I save more?" had the same wait on an empty page while the phone held
  the whole list. Its rows come at once now, he adds which one to start with, and a list written by a model can't leave one out.
- **Say what an amount is measured against.** "₹1,565 kept a month" stood over two payments of ₹788. It was right, because it is
  the average of the last months, but nobody could know. The card says so now, and names the month its payments are from.
- **Test Hindi against Marathi with our own copy.** "जानेवारीचं प्लॅन कर" was answered in Hindi, because the phone knew only a few
  Marathi words. Each word now counts for one of the two. All 2,577 Hindi and Marathi lines in `src/i18n` are a ready test set.
- **Rent is not news.** The largest part of "where did my money go?" was ₹21,000 to one person, and Chanakya said just that. The
  phone now tells him what comes every month by itself, so he names it in passing and goes on to what they chose. "Your biggest
  expense" names it and then says the largest besides it.
- **"Most went on food" needs the picture of the whole.** The breakdown was drawn only when his words said its total. A part of it
  counts now too.
- **An answer should finish the job.** "Split my last Uber ride" gave a number, and the rest was left to them. Its card now has the
  people to change, the message to send, and one switch that counts only their share, so the budget gets the rest back.
- **"Undo" said aloud is a command, and "do not undo that" is not.** "इसे वापस लो" added another payment, because only the button
  knew how to undo. The words for it are read first now. Then "do not undo that" and "how do I undo that?" did undo. Anything
  that changes money at a word needs its refusals and its questions as tests, beside its commands.
- **Undo means the newest thing, however it was done.** They logged a ride, tapped "Set it aside" on a plan, and "undo that" took
  the ride. What was said and what was tapped are now compared by when they happened.
- **A card changed by hand has to change his sentence.** The card said ₹80 each and the words above it ₹60, and after reopening the
  card had forgotten too. The change is kept with the answer, the words are written again, and the next question starts from it.
- **A short second question leans on the card before it.** "Make it five", "we also paid 90 for parking", "no, the ride before
  that", "and for Swiggy?", "no, the auto was 80", "how many times did I pay them?" and "both together?" name almost nothing.
  `ai/agent/followUps.ts` reads them against that card, also when there is no AI.
- **"How much can I still spend?" had two answers.** English gave what the budgets had left and Hindi what was spare in the bank.
  One question has to lead to one number in every language, so each is tested in all three.
- **When the model may call a tool only one way, the phone has to follow the same rule.** The phone sent a SIP without a rate, which
  the server refuses, and the question failed without a word. Every conversation test now puts what the phone sends through the
  server's own rules.
- **Say where an answer comes from, and only that.** "What is a SIP?" claimed to come from their bank, because the phone had looked
  something up in case.

- **The first question of our track had the thinnest answer.** "How can I save more?" said "Stop Netflix: ₹649" and nothing else, for someone
  who eats out 27 times a month, because ways to save only knew three special cases. It now comes from what the person
  chooses most (`brain/habits.ts`), and Home, the page and Chanakya read the same list.
- **Say a change the way people live it.** "Two fewer meals out a week" can be pictured. "Nine fewer a month" and "spend 25% less" can't.
  It is never more than half of what they do now, and three cups of tea are left alone.
- **A model will promise things about your app.** Asked "Do you support Kannada?", it said yes. The app knows what it can do, so the phone
  answers questions about the app itself, with AI on or off (`aboutApp` in `ai/agent/plainWords.ts`).
- **Try the second question, not only the first.** "Should I buy shoes?" was answered well, and "2500" after it was not understood. People ask
  first and give the price, the day or "remind me" afterwards, so every answer has to leave behind what it was about (`talk.last`).
- **An average is wrong for a fixed price.** A ₹299 plan that began last month was said to keep ₹150, because two months were averaged.
- **"Not this month" can be untrue.** The budgets had no room for headphones, and the bank had ₹23,920 to spare. Say both, with what stays.
- **After an amount is added, the name has to change too.** "₹330 for Uber" was wrong once the parking was in it.
- **A rule about one language, told to the model for all of them, brings that language back.** The English story came out in Hindi. Each
  language gets only its own rule.

- **An answer about a goal has to draw the amount they named.** "20,000 for Goa" stood beside a card that still said ₹24,333 to go. The card now
  shows the 20,000 in it, and the ₹4,333 left.
- **"Every rupee you skip brings next month closer to normal" said nothing.** A month that is over now names the budget that did it, by how
  much, and whether the bank covers it.

- **Try the plain questions first, not the clever ones.** "What is my rent?", "will my money last till payday?" and "am I spending too much on
  food?" had no answer without the AI, while "what if I halve Swiggy" did. Rent, pay and whether it lasts are now answered on the phone
  (`ai/agent/plainFacts.ts`), and "how much did I earn" no longer says "₹0 on earn".
- **One missing spelling turns a question into another one.** The phone knew "किराणा" and not "किराने", so "किराने पर कितना बचा है" gave what was
  spent. "Bhai, kitna uda diya?" was answered with a hello.

- **The README's picture is part of the promise.** It still said "No names. No rupees. No dates." after amounts and dates began to go. When
  what we send changes, look for every page and picture that speaks of it.
- **Ask it the way people do at a festival or in a hurry.** "How much on Diwali?" said ₹0 because Diwali was read as a shop, "over Christmas" as
  something called "over", and "tell me when food passes 9000" as a purchase of ₹9,000. A wrong ₹0 is worse than no answer.
- **Don't ask the model for a fact it may not have.** It was told to close with what a usual month leaves, so without the pay it said "Your
  usual month's pay leftover is not known".
- **A model capitalises.** A tag for a person came back as "Payee_1" at the start of a suggested question and was shown as it was. Names are now put
  back whatever the capitals.
- **Let somebody else ask.** After a hundred questions of our own nearly all were right. A reviewer who had never seen the app asked 83 new
  ones without the AI, and 42 were wrong or unclear: a dinner saved under Shopping, "set my budget to 3,000" read as a purchase, "how much
  was on my card?" answered with ₹0. All of them are in `ai/agent/alone.test.ts` now, and new ones belong there too.
- **"Can you" is manners, not a question.** Strip it before reading a request, or the budget is never set (`ai/agent/plainWords.ts`).
- **"Biryani, 500" is said before paying.** With no verb and ₹200 or more on food or shopping, show what it would leave, and offer "I paid it".
- **Show the best moment at any hour.** Something that came up only after 9 pm was never seen by anyone who tried the pretend food app at lunch.

- **A true amount can still answer another question.** "What is the minimum due?" gave the whole bill, and "how much do I owe on HDFC?" gave the
  SBI card. Before an answer goes out, check that it names the same card, day and kind of amount as the question (`cardFacts.ts`, `plainFacts.ts`).
- "460, actually sorry, it was 640" is one payment of 640. People put themselves right in the same breath (`plainWords.ts`).
- "Add 300 for petrol on 23 December" belongs to the 23rd. It had been kept as a plan for next year.
- **"Almost paid" is not paid.** "I almost paid 850 for shoes but put them back" was written down as money spent. A sentence that has a paid
  word and an amount can still be about something they left (`leftIt` in `paid.ts`), or a bill for three people. Read those first.
- **Answer the part that was asked.** "What was the target?", "which card was that?", "what is the last date?" and "how much a month?" all got
  the same summary. Each has its own number in front now (`goalFacts.ts`, `thatOne.ts`, `cardFacts.ts`).
- "Yes, with one change" hides the change. Say it: "Yes, if ₹615 moves from shopping."
- **Answer in the letters they typed.** Hindi typed in English letters got English back. Every sentence is still written once, in Devanagari,
  and `core/roman.ts` spells it. Add a word there when it reads oddly.
- Nothing to buy is offered from 10 pm to 6 am. A price for headphones came right after somebody had skipped a biryani.
- When somebody walks away from a purchase, say what they still have. The food app closed without a word.
- A public demo without a server has to say what the AI would do there, and that it did not do it. Judges could not see where Sarvam came in.
- **A price while they are deciding is never a payment.** "Chalo, 250 wali" after "should I order biryani for 450?" was written down as money
  spent. Until they say it was bought, a new price asks the question again. "Ok, bought it" then adds it at the price on the screen
  (`ai/agent/deciding.ts`).
- **Every way of adding needs the same way back.** "Sorry, 500 tha" worked after one kind of card and added a second payment after another. A
  card that adds something now carries the rows it added, so a correction finds them whatever added them.
- **People ask an assistant about itself first.** Are you an AI, which model, who made you, is it free, will you steal my data. All five got "that
  needs my AI". They have written answers now, and the demo says plainly that it runs without the models.
- **"No" belongs to a word, not to the sentence.** "Lunch 180, swiggy nahi canteen" and "emi pe nahi, cash" were refused, because any "nahi" beside a
  payment meant it wasn't paid. The guard reads the sentence after it was made plain.
- **Deciding against it is the moment the app exists for.** "Nahi lena", "leave it" and "I'll skip it" after "can I buy it?" got "nothing was changed". They
  keep the money now, count towards the goal, and can be undone.
- **Say what is missing, not that something is.** "That needs my AI" was the answer to a language we don't speak, a price in a shop, the gold rate and
  "why should I use this?". Each has its own honest sentence now, and says what the full app does there. "Send 500 to Aman" was
  told that the demo has no AI, as if the AI could pay: say what he never does.
- **"I'll remember that" has to say what.** A salary, the rent and a goal all got the same words, so nobody could tell whether they were understood.
  The card names the fact now: "Rent: ₹12,000 a month".
- **Look at who spent it.** "My friend spent 500 on pizza" took ₹500 out of the food budget.
- **What nobody could pay for isn't money kept.** Walking away from a ₹55,000 console with ₹32,730 in the bank saves nothing.
- **"Ok" and "hmm" ask nothing.** They got "that needs my AI". A short word back is enough.
- **Money borrowed is neither spent nor earned.** "Udhar 500 liya" became a payment of ₹500.
- **A kind of place is wider than the word they used.** "The electricity bill" added the phone, the gas and the school fee, since all of them are
  bills. The word they said now picks among them (`core/things.ts`).
- **Give the reason that comes first.** "The card bill comes first" was said about a ₹55,000 console with ₹32,730 in the bank. The bank not having it
  is the reason, with or without a bill.
- **Fix the kind of question, not the sentence.** Four blind rounds by three different models found faults in about half of all answers each time,
  though every fault of the round before was fixed. New testers use new words. After a round, ask twenty more questions of the same kind yourself. We did that
  after the fourth, and the fifth found faults in one answer of five.
- **A minus sign is not a detail.** Tidying took the minus off every amount, so an account below zero was read out as money in the bank. What a result
  means goes in its words, "overdrawn", and an answer that says such an amount without them is sent back.
- **Half-read is not known.** A new email reader starts again from the oldest email, and until it ended, an old balance less every payment since was told as
  today's. It changed with every question. Until everything is read, the app says it is still reading and gives no amount. A balance that counting takes below
  zero isn't known either: money came in that we never saw.
- **"What if I earn nothing" is a question about no pay.** The answer still counted the usual pay. What they suppose comes before what we know.

## Machines and phones

- `expo lint` installs ESLint and changes `package.json` when it isn't set up. Don't run it here.

- Two of us merge to `main`. Fetch it before starting something large, and merge it before pushing.
- Keep scripts, seeds and pictures out of `/tmp`. A restart deleted all of ours.
- Never run tests beside an Android build on a 16 GB Mac. Both slow to a crawl, and the build can die.
- On someone's own phone, open and read only SpendIQ. Don't dump the system's own screens: it can restart the display.
- Wireless debugging takes a new port after a restart, so look the phone up again before saying it is unreachable.
- Add files to a commit one by one while a helper is working in the same folder. A folder swept in its half-finished file, and the push was refused.
- A route file that imports something not written yet breaks the whole web page, not only its own. Keep unfinished screens out of `src/app`.
- A helper process that stays open all evening needs a limit. The laptop stand-in kept every question it was asked and reached 4 GB. It is replaced every few questions now, and stops when nobody asks (`server/dev/codex.ts`).
- A page that reloads while you test looks like a bug: the microphone starts again and the question is cut off. Test with hot reload switched off.
- **The keyboard hides scrolling faults.** On a phone the page grew after it had scrolled, because the keyboard was still closing, so the
  third question stayed half way down. No browser test could show it. Ask three questions in a row on Android before calling chat done.
- **A grey page on the emulator can be the test's own doing.** Enter sent from a computer counts as a keyboard, and Android then shades
  what has the focus. Tap the button on the screen instead.
- **An "off" nobody can see is a bug.** One tap on Stop in the notification switched the budget alerts off for good, every permission still said
  Allowed, and the app had no switch to bring them back. Whatever can be switched off outside the app must show as off inside it, come back with
  one tap, and a button that is easy to hit by mistake should only pause.
- **Build for a phone with `npm run phone`, never by hand.** A hand-made build had version number 1 and no SMS reading, and Android refused it as
  older than the one installed. Never uninstall to get past that: it deletes their data.
- **A library that builds in a debug app can still break the release.** The PDF reader refers to a picture decoder that isn't in the app, and only the
  release build, which removes unused code, stops at that. Its `consumer-rules.pro` says so now. Build the release after adding anything native.
- **Read the exit code of the build, not of the command after it.** A failed Android build looked finished, because the last command in the line was `tail`.
- **`git apply --unidiff-zero` puts a change at the wrong line** once an earlier change in the same file is left out. Build the staged file from the old one
  line by line instead, and test the commit in a clean copy, which is how we noticed.

## The real model

- **A paid call needs a yes first.** We ran a check that cost about a rupee right after getting the key, before the owner had said when it may be used. Say what will run, how many
  calls and what it costs, then wait. The two evals that ask many questions stop at `MAX_CALLS`.
- **Judge the whole app, not the model alone.** With canned results 12 answers of 12 failed our checks. In the app, where the phone looks things up
  first and checks every number, 27 of 34 were good. `npm run eval:app` tests it that way.
- **A model repeats a mistake at temperature 0.** Asked again for a sum with no rate, it sent the same call and the person got an error. The third try may
  only answer now, so what is missing becomes a question to them.
- **Put small slips right instead of asking again.** It listed every shop when it meant all spending, and looked up what it already had. Each cost a
  round. `mended()` and `inTheirIds()` fix those without a call.
- **"EMI on ₹40,000?" is a sum, not something to buy.** A question with a rate, a loan or a deposit in it is never read as a purchase.
- **Their tap ends the sentence.** Waiting for a second of silence after it only adds a second to every question.
- **What the README claims must be true of the app.** It said he listens live, and only the server could. Check each claim against the app that people install.
- **Open the web page and ask one question before every push.** An import with its `.ts` ending gave the browser the phone's listening code, so every
  question on the public demo failed while all tests passed. `ui/web.test.ts` catches that import now.
- **In a call the microphone is silent, and nothing says so.** "It's not registering my voice, and then it breaks off." Android gives other apps pure silence
  while a call has the microphone, without an error. Sound that is exactly zero for a second now makes the app ask who has it, and say so.
- **Say which thing went wrong.** No internet, a fault of ours and a used-up limit all said "try again". Each has its own words now, and what they said is
  kept until it is written down.
- **Another alphabet is more than another font.** Its signs stand above and below the line and are cut at the edge of the text, its words are up to
  twice as wide, and capitals don't exist. Each alphabet has its own height, line and room in `ui/alphabets.ts`. Look at the largest and the
  smallest text of a page in Tamil, Malayalam and Telugu before calling it done.
- **A list of languages hides in many places.** Hindi and Marathi were named in prompts, voices, digits, names to hide, amounts and tests. One table
  each for how a language is written (`ai/inLanguage.ts`) and which there are (`core/langs.ts`) now feeds all of them.
- **Let it choose, and keep our own sentence.** For a day Sarvam also reworded what it had chosen for Home and the month's pages. We guarded that with
  a hundred lines of word rules in three languages, half of the replies still came back empty, and one line read "in the2 months". Now it returns ids
  only: a tenth of the output, every sentence as we tested it, and the same in every language.
- **Look at every page as a stranger, and put a fault right where all pages share it.** Lone last words, cut names and two orders of the same two buttons were
  each one fault in a shared piece. An answer to "Can I?" starts with yes or no, and a number somebody can multiply is the number that was used.
- **A free limit can be too tight to do anything.** Sarvam's managed agent spends about 11,000 tokens on its own instructions, so our limit of 8,000 ended the
  turn before it searched, and the reply said nothing was found. Look at the raw events once before trusting an empty answer.
- **Take a figure from where it is made.** A page about a fund's price or the dollar can be weeks old. Both have a free source, so it goes ahead of the pages.
- **A real model writes what the stand-in refuses.** Sarvam's own model wrote a false rent receipt that the stand-in had turned down. What must never
  happen is stopped in code before a model is asked, and an answer's words of size, days and balances are checked as its amounts are.
- **A build server keeps its own packages.** The web build failed for want of fonts that only the lock file knew. Install again when the lock file changes.
- **A page that adds its own step for Back has to wait for its address.** Opened straight on the payment page, the demo shop added the step before the router
  had written the page, so paying went back out of the shop and the bank's message never came. Walk every link that opens a page in the middle.
- **One thing to look at first.** Chanakya's answers were calm but every line had the same size, so nobody knew where to look. Now one amount leads, its words
  sit under it, and the rest is smaller, quieter or closed until touched. The next drawing had the order right and too much air: space is there to group
  things, so what belongs together sits close and an ordinary answer fits one screen.
- **A row that opens has to close.** The demo's rows folded out as they moved the phone, so the arrow that looked like "close" played the feature again. Now
  every feature says what it is all the time, a tap goes there, and one button brings Home back.
- **Let a visitor start as a user does.** The demo opened in the middle of somebody else's month. Now it asks what they earn and what they save for, and makes
  the month around that. Only the bank balance is worked out backwards, from the same sum the app shows, so no page can disagree with another.
- **An empty bar reads as a broken one.** The bar on a budget shows what is left, so an overspent budget drew nothing, and it looked like a bug. Now it
  is full and red. Look at every picture in the state where its number is zero or worse.
- **Never ask what the person can't answer.** Home asked whether "Unknown payee and Unknown payee", five months ago, were one payment. A question now has
  to be recent, and has to say enough to tell the two apart.
- **Measure where the visitor is.** The demo opened in 2 seconds from a machine next to our host, and up to 9 from a home in India, because the free plan
  answers many Indian connections from Europe. Its first files now come from a network with servers in India, each checked against a fingerprint, with our own
  copy when that fails. Time a page from the reader's own connection before calling it fast.
- **One missing bank hides nothing that is known.** Making totals strict took the whole bank amount off Home when a second bank never sends its balance. What is
  known now stays, under its own bank's name, and nobody is told they are short while a bank is missing.
- **A number that exists isn't a number that is right.** The check only asked whether an amount stood in some result, so "₹24,500 is in your bank" passed when the
  bank was ₹24,500 below zero. Every figure now carries what it means, whose it is and its month, and a sentence has to say the same (`ai/agent/meaning.ts`).
- **Test a check with sentences written after it was finished.** Ours caught every one of 468 swapped figures, and then only 27 of 45 false sentences nobody had tuned
  it for. Longer lists of words didn't close that. A rule did: what can't be read is said again in our own words (`ai/agent/unseen.test.ts`).
- **Break every step on purpose.** Tests that sent wrong figures, lost connections and late replies found three ways out that no reading of the code had shown.
- **An amount in a text of ours needs a meaning as well.** A tool that gives one without fails `meaning.test.ts`, and not somebody's answer.
- **Count the true answers a check refuses, not only the false ones it stops.** On real replies it sent back 29 of 94, and 16 of those were right: a sum he had
  done well, or a plain word it couldn't read. Replaying recorded replies costs nothing and shows both numbers (`ai/agent/answers.test.ts`).
- **A model reads a correction aloud.** Told "₹299 is a regular payment", it answered with that. So a note says what to write and never what a figure is, and the
  same question is asked afresh at the same moment, without a word of the fault.
- **Take out the false sentence and keep the answer.** A line of the phone about something else is worse than his answer without one clause.
- **Read the real model's answers, not the stand-in's.** The stand-in is slower, reasons, and refused some of our prompts, so its scores moved for
  reasons that had nothing to do with the prompt. It is good for proving that the runner works and for nothing else (`server/evals/advice`).
- **This model copies its examples word for word.** An amount, a date and a closing sentence from the prompt's examples came back in answers to other
  people. Examples carry placeholders now, and an example is the strongest way to teach it a way of answering, stronger than a rule.
- **"Say nothing the results don't show" made him stop at the amount.** The rule is for their money only. How money works in general he says from what
  he knows, and an answer owes one line on what the amount means and what to do about it.
- **A hidden first field does the thinking it can't do.** The model can't reason before it writes, so `asked` makes it state the whole question, what
  they suppose and what is new against its last answer before the words. It stays on the server.
- **A check that fails a right answer hides the real faults.** Nine failures in one run were spellings and scripts: "Card" in a Hindi sentence, "byaaj",
  "पता नहीं". Read every failure of a new check against real answers before trusting its score.
- **A repair is often worse than the first answer.** Sent back, the model recites the note it was sent. Fewer and truer send-backs help more than a
  better note.
- **Keep a group of questions nobody tuned for.** Written after the prompt was final and asked once (`--part unseen`). Its figures are read from the
  sample by code, because a hand-typed figure in a check is one more thing that can be wrong.
- **A verdict that is worked out beats a pile of figures.** Given everything about their month, the model picked one budget and reasoned from that. Given
  "yes, on time, because it takes X a month", it said so, warmly. What decides an answer is a sum, so the phone does it (`advice.ts`, `extra.ts`).
- **Write some questions and don't look at what they bring.** The ones we had worked on came out well, and the fresh ones showed the gap was a general
  one: advice about nothing we had thought of. That became a brief of the month for every such question, and not twenty more patches.
- **A true sentence that is refused is as bad as a false one that passes.** It costs a second call, and the second answer is mostly thinner. For every
  worked answer, say the right reply in three natural ways and see that each one stands.
- **Handles didn't work.** Letting the model write `{bank.now}` and filling the figure in afterwards broke sentences in every language with cases, and
  it wrote handles that don't exist. Figures in words, checked afterwards, read better and were as safe.
- **The larger and the thinking model weren't better here.** On the same questions both scored a little lower than the conversations model and took longer.
- **Ask what a stranger types first.** Not "how much is left in Food", but "tell me something I don't know", "am I doing okay?" and "are you better than
  ChatGPT?". Fifty such talks, read by eye, found more than any score.
- **"Plan my weekend" isn't an order.** One word made the app put money aside when it was asked for help. Something is only done when the thing it is for
  was named.
- **No average for a day, not even inside a worked answer.** Weekends are told as a share of the spending and of the days.
- **Try every worked answer on every person of the demo, not only the first.** The sample month has money left, so everything read well there. Somebody
  whose card falls two days before the pay was told to put aside more than the bank had. The right answer was a plan: the minimum now, the rest on
  payday, inside the three days in which no late fee may be charged.
- **One thing may only be counted once.** "Stop Netflix" and "keep one streaming plan" both counted the same subscription, so a sum of savings was too
  high. When two changes touch the same payment, one of them speaks.
- **What comes every month is their income, whoever sends it.** A student's money from home counted for the goal and not for advice, so the same person
  was known on one page and unknown in the chat.
- **A wrong worked answer is worse than none.** "Can I retire at 45?" was read as a thing for ₹45, and a sum built on the wrong reading is said with full
  confidence. Before adding an answer, ask who else could say these words and mean something different.
- **Preview what the phone prepares before paying for the model.** Most bad answers were already bad in the text the model was given. Printing that text for
  ten kinds of people is free and takes a second.
- **What is prepared is the answer, not advice on how to answer.** "If they want a third: …" and "The other good use: …" came back word for word, and two uses
  of the same money became one plan that spends it twice. One verdict, its reason, one step.
- **Fewer figures read better and hold better.** A muddled answer nearly always had five amounts to choose from. What the next question may need can wait for it.
- **One amount, one source.** A new goal's part of every month was worked out beside the Goals page and came to another figure. It now asks the goal itself.
- **The follow-up is half of the question.** "What should I cut first?" after losing a job is about what leaves by itself, and not about ordering food less.
  Ask every fresh question with the one a person types next.
- **A small fault is mended on the phone.** One word in the wrong language, or a right sentence too many, needs no second call to the model.
- **"Why?" asks for the reason, not for a comparison.** After advice it brought up this month against the last. What the answer stood on is now read again,
  with the note to give one reason. "Why not?" is a question too, and no "no".
- **Two answers in one talk have to come from one sum.** "In about 6 months" and then "in 9 months" for the same phone were both right by their own rule,
  and together they were wrong. A follow-up now starts from the figures of the answer before it.
- **A good answer can end in a loop.** In Hindi the model once wrote the whole answer and then "।  ।  ।" until its room was used up. The answer was thrown
  away as too long, twice, and one bare line of the phone stood there. What repeats is now cut, and what came before it is kept.
- **Money that will be there is not money that is there.** "₹35,500 in the bank, so you are above zero" was told to somebody ₹4,500 below it, because the
  prepared answer had marked the balance after payday as the bank's.
- **What stays after the bills has the bills off already.** "₹18,398 is left, and ₹7,998 of bills goes out of it" and "₹13,731 is free, less the ₹6,320 bill"
  were both true amounts in a false sum. Nothing that was taken off may come off again, and the check now knows what was.
- **After every release, ask the live app a few questions and read the answers.** Two of the first four had a fault that no test had.
- **What the phone asks itself has to pass the server too.** Its title for a sum was six words and the server takes five, so "and in a year?" always
  ended in "The answer didn't arrive". A test now sends every such call through the same rule, in every language.
- **A "why?" or a "too strict?" in between is not a new subject.** "Make it 5,500" after it was read as something to buy for ₹5,500.
- **A usual amount is not what was spent.** "₹645 was spent on cabs this month" passed the check, because a usual month was close enough in kind. A claim
  with a month in it now needs a figure of that month.
- **Leave a minute between paid runs, and tell the range.** Two runs back to back met the limit of requests a minute, and the phone's own answers were
  counted as the model's. The same version scored 81 and 87 of 95 on two runs, so the best run is never the number to quote.
- **The same model is no judge of itself.** Asked to look over its own answer, it passed the wrong ones and changed the right ones.

## Rebuilding how Chanakya reads their money

Asked fresh questions by somebody who hadn't seen him, the version that was live gave a wrong main answer to 40 of 63. After this change it was 10 of 63, and
15 of 50 on talks it had never been tried on. The round after that, with the last six points below, got 10 of 52 wrong on another set nobody had looked at.

- **Show the names of what there is, not the figures.** Sixty lines about their money went with every question. The right row was in it, and the model took its
  neighbour. A map without one amount, and a look-up for exactly what was asked, took away most of the wrong figures.
- **Understand first, in a step of its own.** One short call turns "aur november me?" into a whole question, says what kind it is and what to look up. Half of the wrong
  answers before had been good answers to another question.
- **A guide for each kind of question, read last.** What makes a good answer to "can I buy it?" stands right before he answers, and the other thirteen kinds stay out of his sight.
- **The first line of a result answers.** `VERDICT: no, ₹3,270 is missing` is repeated rightly. The same figure in the fourth line of six was not.
- **The step that understands makes things up as well.** It added a late salary, or named eleven shops for "the wedding". Whatever nobody said is dropped by code, and the thing
  itself is asked for.
- **Check whether an amount stands somewhere, and stop there.** A cleverer check, which judged what every amount meant, sent back fifteen answers in two runs. It was right
  about four, and it replaced several true answers by something else. Read what a check threw away before trusting it.
- **Never put another answer in the place of a missing one.** "You haven't picked a goal yet" stood under a question about rent, because that was the nearest thing the phone had.
- **He writes the sum and the phone does it.** A small formula language with named steps, where every number has to be known already, gives a model all the arithmetic it
  needs and leaves it nowhere to invent.
- **Count wrong main answers apart from wrong remarks.** Every extra sentence can be wrong, so a longer answer always scored worse. Short answers fixed more than any rule.
- **Tune on one set and believe another.** The set that was worked on said 26% when fresh talks said 32%. Only a cause that would help every question of its kind goes in.
- **No "if" in a guide.** A model of this size does what an "if" says also when it isn't so: "if they gave an OTP, call the bank" was told to somebody who asked "and now?".
  Code knows which case it is, so each guide says only what holds.
- **Name the sum while understanding the question.** Asked for six months of both EMIs, he took the nearest figure that stood there. Now the step that understands writes "(both EMIs) x 6",
  and he has to do it with the calculator before he may answer.
- **What a question names is looked up, whatever the model picks.** "How many subscriptions do I have?" was once searched for in all payments, which says that there are none.
- **A look-up never ignores what it doesn't know.** "Without my SIP" was dropped in silence, and the answer spoke as if it were in the sum. A tool says what it left out.
- **"What should I do first?" needs a way the bank can pay.** The minimum today, the EMI on its day, time asked for the rent, the rest on payday. "₹14,280 is due" to somebody with ₹5,230 is no advice.
- **Look for what the harness lost before blaming the model.** After a price of ₹2,10,000 the next question lost all its context: six digits in a row were held back as if they were
  a phone number. It looked like a model that forgets.
- **Two paid runs side by side break each other.** Together they passed 60 requests a minute, and ten answers of 118 were lost to that alone.
- **Change the list and never the sum.** `ahead` began with "free" and added a correction for each thing supposed: a late pay, a skipped budget, a purchase. Each correction was right alone, and 25 of
  the mixtures were wrong. Now what is supposed changes a dated list of payments, and every sentence reads its figure from that.
- **Refine, don't strip.** Asked for a chat that is cleaner and easier to read, one version left out the charts and the lists. It was clean and it was worse. What helped was
  the same content with more order: one text column, one size for all amounts of a list, a question that is clearly theirs, more room between two questions than inside one.
- **White on nearly white has no edge.** Cards and pills looked unfinished on the calm ground of the chat, though the same ones look right on the sky. A rim of half a point and a soft
  shade were enough. The rim is part of the shade, so it moves no word.
- **A colour links two places or it goes.** The day in the calendar and the picture of its row in the list are the same blue, so nobody has to match the dates.
- **Two names for one thing are two figures.** "Everyday spending" and "all that was paid" were both called spending, and each was right. Now both are said, each by its name.
- **Where two readings are possible, give none.** "max(60,340)" was read as one number of five digits. The calculator now takes a reading only when no other one works, and
  otherwise asks for it to be written again.
- **Check with a calculator that shares no code.** The tests passed while 25 mixtures of `ahead` were wrong, because they came from the same head as the code. A second program, written from the raw
  payments by somebody else, compared 44,000 figures in half an hour and named the cause of each difference.

### One form instead of many rules

Harder questions, written by others about the people of the demo, got 72 of 144 right. For weeks every wrong answer had got its own rule, and the score stood still.

- **Three rounds of the same score mean that the design is wrong.** Each rule put one question right and another one wrong. We stopped, read all 72 wrong answers for their cause, and only then drew the next
  design. Look for the cause of the whole pile before mending the first thing on it.
- **Let him fill in a form.** Choosing look-ups with their arguments, writing a sentence about a sum and doing the sum later were three chances to go wrong. Now one form holds the figures, the days,
  the sum and what is supposed. Code can check a form as a whole, and nobody can check a sentence.
- **He never does a sum.** The phone works the form out, and the result says what the figure means: "So ₹2,300 is missing." A share as "0.3" and a price that is "less than nothing" were both read wrongly by him.
- **Give the record and not the figure.** "₹6,320 is due" led to the next question without its day. Each figure now brings what belongs to it.
- **What can't be worked out is said.** A form that still lacks something after three tries was used as if it were whole. The result now says what isn't counted.
- **A name that isn't found must not turn into everything.** With its only name struck out, "what went to Blinkit?" became the total of all payments.
- **Test the examples you teach with.** One of our 45 examples broke our own check, so the model was sent back whenever it did what it was shown.
- **Know a question you wrote yourself.** The app offers seventeen of them. They carry their finished form, so they can't be misread.
- **Audit the test as well.** Somebody who hadn't written it read every mark. Most were fair, five expected answers were wrong, and between two runs of the same version up to 11 answers of 144 differ by chance.
- **Count first questions and follow-ups apart.** 62% and 41% were hidden behind one "50%", and only the second needed a new idea.
- **One line may call itself the answer.** Six look-ups gave six lines that began with RESULT, and he picked one. The phone now picks it.
- **Look at the answers that were thrown away.** "₹548 a day" was right and was asked for, and our own rule "never a daily amount" replaced it with a card about something else. A rule about taste gives way when they ask for just that.
- **Ask the live link the most obvious questions yourself.** After two test sets, "What if I skip 4 food orders?" still gave the whole month's food, and "Which days did I spend the most?" gave one large payment. Hard questions don't cover the easy ones.
- **Keep some questions that nobody working on it has seen.** 76% on the known ones was 73% on 60 new ones. Once they are read they are known, and the next honest number needs new ones.
