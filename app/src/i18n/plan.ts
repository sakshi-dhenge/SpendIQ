import { dayName, longDate, monthName, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import type { Span } from '../core/when.ts';
import { low } from './items.ts';
import { mr, type CategoryWords as W } from './words.ts';
import { inEvery } from './every.ts';


/** What the app says when it makes a plan with someone, and when it keeps it. */
const en = {
  /** The whole answer in one sentence: yes, and what is left after it. */
  fits: (left: number, w: W, month?: string) => (left ? `Yes, with ${rupees(left)} left ${w.for} after it${month ? ` in ${month}` : ''}.` : `Yes, and it uses up your ${w.budgetOf} for ${month ?? 'this month'}.`),
  room: (n: number) => (n === 1 ? 'Yes, with one change.' : `Yes, with ${n} changes.`), roomFrom: (n: number, w: W) => `Yes, if ${rupees(n)} moves from ${w.inline}.`,
  tight: 'Yes, but the month gets tight.',
  waits: 'Not this month.',
  never: 'That’s more than a whole month.',
  /** The drawing of the budget: what is spent, what this takes and what stays. */
  bar: { spent: (n: number) => `${rupees(n)} spent`, takes: (n: number, what: string) => `${rupees(n)} ${what}`, stays: (n: number) => `${rupees(n)} left`, budget: (n: number) => `${rupees(n)} budget`, over: (n: number) => `${rupees(n)} over`, saved: (n: number) => `${rupees(n)} saved`, toGo: (n: number) => `${rupees(n)} to go` },
  /** The month to come, laid out: what goes whatever they do, a limit for each budget, and what stays. */
  month: {
    leaves: (month: string, n: number) => `${month} leaves ${rupees(n)}`, short: (month: string, n: number) => `${month} is ${rupees(n)} short`, takes: (month: string, n: number) => `${month} takes ${rupees(n)}`,
    anyway: 'Goes out anyway', usual: (n: number) => `${rupees(n)} in a usual month`,
    bar: { anyway: (n: number) => `${rupees(n)} goes anyway`, budgets: (n: number) => `${rupees(n)} in budgets`, stays: (n: number) => `${rupees(n)} stays`, pay: (n: number) => `${rupees(n)} pay`, missing: (n: number) => `${rupees(n)} missing` },
    start: (date: string) => `Start these on ${date}`, set: (date: string) => `These budgets start on ${date}`,
  },
  /** The goal with an amount put in once. */
  goalPut: { after: (name: string, n: number) => `to go for ${name} after ${rupees(n)}`, this: (n: number) => `${rupees(n)} now`, text: (on: string, was: string) => `At today’s pace that is ${on}, not ${was}.`, all: (n: number, over: number) => `${rupees(n)} would cover all of it${over ? `, with ${rupees(over)} to spare` : ''}.` },
  goalStays: (name: string, date: string) => `${name} stays on ${date}.`,
  gap: (n: number) => `Without that, it would go ${rupees(n)} over.`,
  leaves: (left: number, w: W, month?: string) => (left ? `That leaves ${rupees(left)} ${w.for} ${month ? `in ${month}` : 'this month'}.` : `That uses up your ${w.budgetOf} for ${month ?? 'this month'}.`),
  waitsText: (n: number, date: string) => `Your other budgets can’t spare the ${rupees(n)} it still needs. It fits from ${date}.`,
  /** No budget has room, and the bank does. It is said plainly, with what it would leave. */
  outside: 'Not from your budgets.',
  outsideText: (short: number, extra: number, left: number, date?: string) => `They are ${rupees(short)} short. ${rupees(extra)} is extra in your bank, so you could pay from that and still have ${rupees(left)} of it.${date ? ` Or it fits from ${date}.` : ''}`,
  neverText: (limit: number, w: W) => `You keep ${rupees(limit)} a month ${w.for}. Saving for it as a goal would get you there.`,
  move: (n: number, from: W) => `${rupees(n)} moves from ${from.name}`,
  movedOne: (n: number, from: W) => `${rupees(n)} moved from ${from.name}`,
  /** `rest` is the everyday budget that gets the money, because its other days would run low without it. */
  moveNote: (leaves: number, rest?: W) => `${rupees(leaves)} stays there${rest ? `, and ${rest.inline} still has enough for the rest of the month` : ''}`,
  hold: (item: string, date: string) => `${item} can wait till ${date}`,
  holdNote: 'I’ll tell you when there’s room',
  /** `what` is a whole phrase, "for dinner", so that no language has to bend a word it doesn't know. */
  aside: (n: number, what: string) => `${rupees(n)} set aside ${what}`,
  /** `name` for a person, who keeps the capital they were given. */
  forItem: (item: string, name = false) => `for ${name ? item : low(item)}`,
  doIt: 'Make these changes',
  keepIt: 'Set it aside',
  done: 'Done. I’ll keep it for you.',
  undone: 'Everything is back as it was.',
  undo: 'Undo',
  /** On the day, and the morning after. */
  day: { why: 'You planned this', title: (n: number, what: string) => `${rupees(n)} is ready ${what} today.`, body: 'It’s already counted in your budget.', off: 'It’s off' },
  after: { why: 'You planned this', title: (item?: string) => `What did ${item ? low(item) : 'it'} come to?`, body: (n: number) => `I had set aside ${rupees(n)}.`, same: (n: number) => rupees(n), less: 'Something else', no: 'Didn’t happen', save: 'That’s it', back: 'Back' },
  /** After a skip, that evening and the next morning: where the money is now. It asks for nothing. */
  kept: {
    today: 'Today', lastNight: 'Last night', yesterday: 'Yesterday', title: (n: string) => `You kept ${n}.`,
    goal: (name: string, date: string, days: number) => `${name} is ${date} now, ${days === 1 ? 'a day' : `${days} days`} sooner.`,
    budget: (w: W | undefined, lastDay: boolean) => `It’s still in your ${w?.budgetOf ?? 'budget'}${lastDay ? '' : ' for the days ahead'}.`,
    /** When it went both ways. */
    sent: (n: number, name: string) => `${rupees(n)} went to ${name}.`, rest: (n: string) => `${n.charAt(0).toUpperCase()}${n.slice(1)} is still in your budget.`,
  },
  saved: (n: number, goal: string) => `${rupees(n)} went to ${goal}`,
  moved: (n: number, from: W, to: W) => `${rupees(n)} moved from ${from.inline} to ${to.inline}.`,
  movedText: (to: number, w: W, from: number, v: W) => `${w.name} has ${rupees(to)} now, and ${v.inline} has ${rupees(from)}.`,
  cantMove: (n: number, w: W) => `${w.name} only has ${rupees(n)} left to give.`,
  hushed: (w: string | W) => `Okay, no more about ${typeof w === 'string' ? w : w.inline}.`,
  hushedText: 'I’ll still answer when you ask. You can turn it back on in What I know about you.',
  /** They said they paid for something, and it was added. `what` is a whole phrase, "for auto". */
  log: {
    added: (n: number, what: string, yesterday: boolean) => `${yesterday ? 'Added to yesterday: ' : 'Added '}${rupees(n)} ${what}.`,
    left: (n: number, w: W) => `${rupees(n)} left ${w.for} this month.`,
    none: (w: W) => `Your ${w.budgetOf} is used up for this month.`,
    over: (n: number, w: W) => `Your ${w.budgetOf} is ${rupees(n)} over this month.`,
    inBudget: (w: W) => `It’s in your ${w.budgetOf}.`,
  },
  /** They named a payment that we haven't seen repeat, so this lists the ones we have. */
  noRepeat: { title: (name: string) => `I don’t see ${name} repeating. These do:`, line: (merchant: string, n: number, when: string) => `${merchant}, ${rupees(n)}, ${when}` },
  /** On the page about them: what they asked us to stop saying. */
  asked: { title: 'You asked me', quiet: (w: string) => `${w}: not bringing it up`, again: 'Bring it up', back: (w: string) => `Okay, ${low(w)} can come up again.` },
  /** Said about a payment that no budget covers. */
  loose: 'It’s counted as spent but in no budget, so what’s left this month stays the same.',
  and: ' and ',
  /** The days a question was about, when they have no everyday name. */
  oneDay: (day: string, date: string) => `on ${day}, ${date}`, wholeMonth: (month: string) => `in ${month}`, lastDays: (n: number) => `in the last ${n} days`, between: (from: string, to: string) => `from ${from} to ${to}`,
  each: (name: string, n: number, count: number) => `${name} ${rupees(n)}, ${count === 1 ? 'one payment' : `${count} payments`}`,
  notSeen: { title: (what: string, when: string) => `I don’t see any payment for ${what} ${when}.`, all: (n: number, w: W) => `Everything ${w.on} comes to ${rupees(n)}.`, add: 'If you paid it another way, tell me the amount and I’ll add it.' },
  left: { after: 'left this month', over: 'over this month',
    tight: (w: W, n: number, till: string) => `${w.name} is the tight one: ${rupees(n)} ${till}.`, usedUp: (w: W) => `${w.name} is used up.`, overOne: (w: W, n: number) => `${w.name} is ${rupees(n)} over.`,
    most: (w: W, n: number) => `${w.name} is furthest over, by ${rupees(n)}.`, covered: (n: number) => `Your bank covers it: ${rupees(n)} is still extra there after your bills.`,
    of: (spent: number, limit: number) => `${rupees(spent)} is spent, and the budget is ${rupees(limit)}.`, spare: (w: W, n: number) => `${w.name} has ${rupees(n)} to spare.`,
    easy: (till: string) => `It has to last ${till}, and no budget is tight.` },
  savedNow: { after: 'not spent this month, by skipping', none: 'Nothing skipped yet this month.', /** `n` is said as well as it is known: "about ₹400". */ text: (count: number, top: string, n: string) => (count === 1 ? `It was ${low(top)}, ${n}.` : `${count} things. The largest was ${low(top)}, ${n}.`), goal: (name: string, saved: number, target: number) => `${name} is at ${rupees(saved)} of ${rupees(target)}, simulated.` },
  biggest: { after: (w: W | undefined, when: string) => `was your biggest payment ${w ? `${w.on} ` : ''}${when}`, regular: 'Regular payments are left out.', monthly: (n: string, what: string) => `It goes every month. Apart from that, it was ${n}: ${what}.` },
  price: { title: (item: string) => `How much for the ${low(item)}?`, text: (n: number, w: W) => `You have ${rupees(Math.max(0, n))} ${w.for} this month. Say the price, and I’ll show what stays.` },
  spent: (w: W | undefined, when: string) => `spent ${w ? `${w.on} ` : ''}${when}`,
  spentText: (count: number, top?: string) => (count ? (count === 1 ? `One payment${top ? `: ${top}` : ''}.` : `${count} payments${top ? `. The largest was ${top}` : ''}.`) : 'I haven’t seen any payments there.'),
  periods: { today: 'today', yesterday: 'yesterday', this_week: 'this week', last_week: 'last week', this_month: 'this month', last_month: 'last month' },
  did: { some: (n: number) => (n === 1 ? 'One thing this week.' : `${n} things this week.`), none: 'Nothing yet this week.', noneText: 'Ask me to make room for something, compare prices, or watch one, and it shows up here.' },
};
export type PlanCopy = typeof en;
export type Period = keyof typeof en.periods;

const hi: PlanCopy = {
  fits: (left, w, month) => `हाँ, इसके बाद ${month ? `${month} में ` : ''}${left ? `${w.for} ${rupees(left)} बचेंगे` : `${w.budget} पूरा हो जाएगा`}।`,
  room: (n) => (n === 1 ? 'हाँ, एक बदलाव के साथ।' : `हाँ, ${n} बदलावों के साथ।`), roomFrom: (n, w) => `हाँ, अगर ${rupees(n)} ${w.budgetOf} से लें।`,
  tight: 'हाँ, पर बाकी महीने के लिए कम बचेगा।',
  waits: 'इस महीने नहीं।',
  never: 'यह पूरे महीने की रकम से ज़्यादा है।',
  bar: { spent: (n) => `${rupees(n)} खर्च`, takes: (n, what) => `${what} ${rupees(n)}`, stays: (n) => `${rupees(n)} बाकी`, budget: (n) => `${rupees(n)} का बजट`, over: (n) => `${rupees(n)} ज़्यादा`, saved: (n) => `${rupees(n)} जुड़े`, toGo: (n) => `${rupees(n)} और` },
  month: {
    leaves: (month, n) => `${month} में ${rupees(n)} बचेंगे`, short: (month, n) => `${month} में ${rupees(n)} कम पड़ेंगे`, takes: (month, n) => `${month} में ${rupees(n)} लगेंगे`,
    anyway: 'ये तो जाएँगे ही', usual: (n) => `आम महीने में ${rupees(n)}`,
    bar: { anyway: (n) => `${rupees(n)} जाएँगे ही`, budgets: (n) => `${rupees(n)} बजट में`, stays: (n) => `${rupees(n)} बचेंगे`, pay: (n) => `${rupees(n)} सैलरी`, missing: (n) => `${rupees(n)} कम` },
    start: (date) => `${date} से शुरू करें`, set: (date) => `ये बजट ${date} से शुरू होंगे`,
  },
  goalPut: { after: (name, n) => `${name} के लिए और, ${rupees(n)} डालने के बाद`, this: (n) => `${rupees(n)} अभी`, text: (on, was) => `इसी रफ़्तार से ${was} की जगह ${on} तक पूरा।`, all: (n, over) => `${rupees(n)} से यह पूरा हो जाएगा${over ? `, और ${rupees(over)} बचेंगे` : ''}।` },
  goalStays: (name, date) => `${name} की तारीख ${date} ही रहेगी।`,
  gap: (n) => `इसके बिना ${rupees(n)} कम पड़ेंगे।`,
  leaves: (left, w, month) => `${month ? `${month} में` : 'इस महीने'} ${left ? `${w.for} ${rupees(left)} बचेंगे` : `${w.budget} पूरा हो जाएगा`}।`,
  waitsText: (n, date) => `${rupees(n)} और चाहिए, और बाकी बजट में इतनी जगह नहीं है। ${date} से यह हो जाएगा।`,
  outside: 'आपके बजट से नहीं।',
  outsideText: (short, extra, left, date) => `बजट में ${rupees(short)} कम पड़ेंगे। बैंक में ${rupees(extra)} अतिरिक्त हैं, उनसे देंगे तो भी ${rupees(left)} बचेंगे।${date ? ` या ${date} से यह बजट में हो जाएगा।` : ''}`,
  neverText: (limit, w) => `${w.for} महीने के ${rupees(limit)} हैं। इसे लक्ष्य बनाकर बचाएँ तो हो जाएगा।`,
  move: (n, from) => `${rupees(n)} ${from.budgetOf} से आएँगे`,
  movedOne: (n, from) => `${rupees(n)} ${from.budgetOf} से लिए`,
  moveNote: (leaves, rest) => `वहाँ ${rupees(leaves)} रहेंगे${rest ? `, और ${rest.for} बाकी महीने के पैसे बचे रहेंगे` : ''}`,
  hold: (item, date) => `${item} के लिए ${date} तक रुकना ठीक रहेगा`,
  holdNote: 'बजट में जगह होते ही बता दूँगी',
  aside: (n, what) => `${what} ${rupees(n)} अलग`,
  forItem: (item) => `${item} के लिए`,
  doIt: 'ये बदलाव कर दीजिए',
  keepIt: 'अलग रख दीजिए',
  done: 'हो गया। यह रकम अलग रखी है।',
  undone: 'सब पहले जैसा कर दिया।',
  undo: 'वापस लें',
  day: { why: 'यह पहले से तय था', title: (n, what) => `आज ${what} ${rupees(n)} तैयार हैं।`, body: 'यह बजट में पहले ही गिन लिया है।', off: 'अब नहीं हो रहा' },
  after: { why: 'यह पहले से तय था', title: (item) => `${item ? `${item} में` : 'इसमें'} कितना लगा?`, body: (n) => `${rupees(n)} अलग रखे थे।`, same: (n) => rupees(n), less: 'कुछ और', no: 'नहीं हुआ', save: 'इतना ही', back: 'वापस' },
  kept: {
    today: 'आज', lastNight: 'कल रात', yesterday: 'कल', title: (n) => `${n} बच गए।`,
    goal: (name, date, days) => `${name} अब ${date} को, ${days} दिन पहले।`,
    budget: (w, lastDay) => `यह रकम ${lastDay ? '' : 'आने वाले दिनों के लिए '}${w?.budgetOf ?? 'बजट'} में ही है।`,
    sent: (n, name) => `${rupees(n)} ${name} में गए।`, rest: (n) => `${n} अब भी बजट में हैं।`,
  },
  saved: (n, goal) => `${rupees(n)} ${goal} में गए`,
  moved: (n, from, to) => `${rupees(n)} ${from.budgetOf} से ${to.budgetOf} में आ गए।`,
  movedText: (to, w, from, v) => `अब ${w.for} ${rupees(to)} हैं, और ${v.for} ${rupees(from)}।`,
  cantMove: (n, w) => `${w.budgetOf} में देने के लिए सिर्फ़ ${rupees(n)} हैं।`,
  hushed: (w) => `ठीक है, ${typeof w === 'string' ? w : w.owner} की बात अब नहीं छेड़ूँगी।`,
  hushedText: 'पूछने पर जवाब मिलता रहेगा। इसे "आपके बारे में" वाले पेज से फिर चालू कर सकते हैं।',
  log: {
    added: (n, what, yesterday) => `${yesterday ? 'कल के' : 'आज के'} खर्च में ${what} ${rupees(n)} जोड़ दिए।`,
    left: (n, w) => `इस महीने ${w.for} ${rupees(n)} बाकी हैं।`,
    none: (w) => `इस महीने ${w.budget} ख़त्म हो गया।`,
    over: (n, w) => `इस महीने ${w.budget} ${rupees(n)} ज़्यादा हो गया।`,
    inBudget: (w) => `यह ${w.budgetOf} में गिना है।`,
  },
  noRepeat: { title: (name) => `${name} बार-बार कटता नहीं दिखा। ये कटते हैं:`, line: (m, n, when) => `${m}, ${rupees(n)}, ${when}` },
  asked: { title: 'आपने कहा था', quiet: (w) => `${w}: इस पर नहीं बोलूँगी`, again: 'फिर बताएँ', back: (w) => `ठीक है, ${w} फिर से दिखाऊँगी।` },
  loose: 'यह खर्च में गिना है, पर किसी बजट में नहीं। इस महीने के बाकी पैसे उतने ही रहेंगे।',
  and: ' और ',
  oneDay: (day, date) => `${day}, ${date} को`, wholeMonth: (month) => `${month} में`, lastDays: (n) => `पिछले ${n} दिनों में`, between: (from, to) => `${from} से ${to} तक`,
  each: (name, n, count) => `${name} ${rupees(n)}, ${count} पेमेंट`,
  notSeen: { title: (what, when) => `${when} ${what} का कोई पेमेंट नहीं दिखा।`, all: (n, w) => `${w.on} कुल ${rupees(n)} खर्च हुए हैं।`, add: 'किसी और तरीके से दिए हों तो रकम बता दीजिए, जोड़ दूँगी।' },
  left: { after: 'इस महीने बाकी हैं', over: 'इस महीने ज़्यादा खर्च हुए',
    tight: (w, n, till) => `सबसे कम ${w.budgetOf} में है: ${till} ${rupees(n)}।`, usedUp: (w) => `${w.budget} ख़त्म हो गया है।`, overOne: (w, n) => `${w.budget} ${rupees(n)} ज़्यादा हो गया है।`,
    most: (w, n) => `सबसे ज़्यादा ${w.budget} पार हुआ है: ${rupees(n)}।`, covered: (n) => `बैंक में इतना है: बिल के बाद भी ${rupees(n)} अतिरिक्त हैं।`,
    of: (spent, limit) => `${rupees(spent)} खर्च हुए, और बजट ${rupees(limit)} का है।`, spare: (w, n) => `${w.budgetOf} में ${rupees(n)} बाकी हैं।`,
    easy: (till) => `यह ${till} चलाना है, और अभी कोई बजट कम नहीं पड़ रहा।` },
  savedNow: { after: 'इस महीने चीज़ें छोड़कर खर्च नहीं हुए', none: 'इस महीने अभी कुछ नहीं छोड़ा।', text: (count, top, n) => (count === 1 ? `${top}, ${n}।` : `${count} चीज़ें। सबसे बड़ी ${top}, ${n}।`), goal: (name, saved, target) => `${name} के लिए ${rupees(target)} में से ${rupees(saved)} हुए, सिर्फ़ हिसाब में।` },
  biggest: { after: (w, when) => `${when} ${w ? `${w.on} ` : ''}सबसे बड़ा पेमेंट`, regular: 'हर महीने कटने वाले पेमेंट इसमें नहीं हैं।', monthly: (n, what) => `यह हर महीने जाता है। इसके अलावा सबसे बड़ा ${n} का: ${what}।` },
  price: { title: (item) => `${item} कितने का है?`, text: (n, w) => `इस महीने ${w.for} ${rupees(Math.max(0, n))} बाकी हैं। दाम बताइए, फिर दिखा दूँगी कि कितना बचेगा।` },
  spent: (w, when) => `${when} ${w ? `${w.on} ` : ''}खर्च`,
  spentText: (count, top) => (count ? (count === 1 ? `1 पेमेंट${top ? `: ${top}` : ''}।` : `${count} पेमेंट${top ? `। सबसे बड़ा ${top}` : ''}।`) : 'वहाँ कोई पेमेंट नहीं दिखा।'),
  periods: { today: 'आज', yesterday: 'कल', this_week: 'इस हफ़्ते', last_week: 'पिछले हफ़्ते', this_month: 'इस महीने', last_month: 'पिछले महीने' },
  did: { some: (n) => `इस हफ़्ते ${n} काम हुए।`, none: 'इस हफ़्ते अभी कुछ नहीं।', noneText: 'किसी चीज़ के लिए जगह बनाने, दाम मिलाने या किसी दाम पर नज़र रखने को कहिए, सब यहाँ दिखेगा।' },
};

const mrCopy: PlanCopy = {
  fits: (left, w, month) => `हो, यानंतर ${month ? `${mr(month, 'मध्ये')} ` : ''}${left ? `${w.for} ${rupees(left)} उरतील` : `${w.budget} पूर्ण वापरलं जाईल`}.`,
  room: (n) => (n === 1 ? 'हो, एका बदलाने.' : `हो, ${n} बदलांनी.`), roomFrom: (n, w) => `हो, ${rupees(n)} ${w.budgetOf}मधून घेतले तर.`,
  tight: 'हो, पण उरलेल्या महिन्यासाठी कमी राहतील.',
  waits: 'या महिन्यात नाही.',
  never: 'हे पूर्ण महिन्याच्या रकमेपेक्षा जास्त आहे.',
  bar: { spent: (n) => `${rupees(n)} खर्च`, takes: (n, what) => `${what} ${rupees(n)}`, stays: (n) => `${rupees(n)} बाकी`, budget: (n) => `${rupees(n)} चं बजेट`, over: (n) => `${rupees(n)} जास्त`, saved: (n) => `${rupees(n)} जमले`, toGo: (n) => `${rupees(n)} आणखी` },
  month: {
    leaves: (month, n) => `${mr(month, 'मध्ये')} ${rupees(n)} उरतील`, short: (month, n) => `${mr(month, 'मध्ये')} ${rupees(n)} कमी पडतील`, takes: (month, n) => `${mr(month, 'मध्ये')} ${rupees(n)} लागतील`,
    anyway: 'हे तर जाणारच', usual: (n) => `नेहमीच्या महिन्यात ${rupees(n)}`,
    bar: { anyway: (n) => `${rupees(n)} जाणारच`, budgets: (n) => `${rupees(n)} बजेटमध्ये`, stays: (n) => `${rupees(n)} उरतील`, pay: (n) => `${rupees(n)} पगार`, missing: (n) => `${rupees(n)} कमी` },
    start: (date) => `${mr(date, 'पासून')} सुरू करा`, set: (date) => `ही बजेट्स ${mr(date, 'पासून')} सुरू होतील`,
  },
  goalPut: { after: (name, n) => `${mr(name, 'साठी')} अजून, ${rupees(n)} टाकल्यावर`, this: (n) => `${rupees(n)} आता`, text: (on, was) => `याच वेगाने ${was} ऐवजी ${on} पर्यंत पूर्ण.`, all: (n, over) => `${rupees(n)} मध्ये हे पूर्ण होईल${over ? `, आणि ${rupees(over)} उरतील` : ''}.` },
  goalStays: (name, date) => `${mr(name, 'ची')} तारीख ${date} हीच राहील.`,
  gap: (n) => `त्याशिवाय ${rupees(n)} कमी पडतील.`,
  leaves: (left, w, month) => `${month ? mr(month, 'मध्ये') : 'या महिन्यात'} ${left ? `${w.for} ${rupees(left)} उरतील` : `${w.budget} पूर्ण वापरलं जाईल`}.`,
  waitsText: (n, date) => `अजून ${rupees(n)} लागतील, आणि बाकी बजेटमध्ये तेवढी जागा नाही. ${mr(date, 'पासून')} हे जमेल.`,
  outside: 'तुमच्या बजेटमधून नाही.',
  outsideText: (short, extra, left, date) => `बजेटमध्ये ${rupees(short)} कमी पडतील. बँकेत ${rupees(extra)} जास्तीचे आहेत, त्यातून दिले तरी ${rupees(left)} उरतील.${date ? ` किंवा ${mr(date, 'पासून')} हे बजेटमध्ये बसेल.` : ''}`,
  neverText: (limit, w) => `${w.for} महिन्याचे ${rupees(limit)} आहेत. हे ध्येय म्हणून साठवलं तर जमेल.`,
  move: (n, from) => `${rupees(n)} ${from.budgetOf}मधून येतील`,
  movedOne: (n, from) => `${rupees(n)} ${from.budgetOf}मधून घेतले`,
  moveNote: (leaves, rest) => `तिथे ${rupees(leaves)} राहतील${rest ? `, आणि ${rest.for} उरलेल्या महिन्याचे पैसे राहतील` : ''}`,
  hold: (item, date) => `${mr(item, 'साठी')} ${mr(date, 'पर्यंत')} थांबता येईल`,
  holdNote: 'बजेटमध्ये जागा झाली की सांगेन',
  aside: (n, what) => `${what} ${rupees(n)} वेगळे`,
  forItem: (item) => mr(item, 'साठी'),
  doIt: 'हे बदल करा',
  keepIt: 'वेगळे ठेवा',
  done: 'झालं. ही रक्कम वेगळी ठेवली आहे.',
  undone: 'सगळं आधीसारखं केलं.',
  undo: 'मागे घ्या',
  day: { why: 'हे आधीच ठरलं होतं', title: (n, what) => `आज ${what} ${rupees(n)} तयार आहेत.`, body: 'हे बजेटमध्ये आधीच धरलं आहे.', off: 'आता होणार नाही' },
  after: { why: 'हे आधीच ठरलं होतं', title: (item) => `${item ? mr(item, 'ला') : 'याला'} किती लागले?`, body: (n) => `${rupees(n)} वेगळे ठेवले होते.`, same: (n) => rupees(n), less: 'वेगळी रक्कम', no: 'झालं नाही', save: 'एवढेच', back: 'मागे' },
  kept: {
    today: 'आज', lastNight: 'काल रात्री', yesterday: 'काल', title: (n) => `${n} वाचले.`,
    goal: (name, date, days) => `${name} आता ${date}, ${days} दिवस आधी.`,
    budget: (w, lastDay) => `ही रक्कम ${lastDay ? '' : 'पुढच्या दिवसांसाठी '}${w?.budgetOf ?? 'बजेट'}मध्येच आहे.`,
    sent: (n, name) => `${rupees(n)} ${mr(name, 'मध्ये')} गेले.`, rest: (n) => `${n} अजून बजेटमध्येच आहेत.`,
  },
  saved: (n, goal) => `${rupees(n)} ${mr(goal, 'मध्ये')} गेले`,
  moved: (n, from, to) => `${rupees(n)} ${from.budgetOf}मधून ${to.budgetOf}मध्ये आले.`,
  movedText: (to, w, from, v) => `आता ${w.for} ${rupees(to)} आहेत, आणि ${v.for} ${rupees(from)}.`,
  cantMove: (n, w) => `${w.budgetOf}मध्ये देण्यासाठी फक्त ${rupees(n)} आहेत.`,
  hushed: (w) => `ठीक आहे, ${typeof w === 'string' ? mr(w, 'बद्दल') : `${w.budgetOf}बद्दल`} आता बोलणार नाही.`,
  hushedText: 'विचारलं तर उत्तर मिळत राहील. "तुमच्याबद्दल" पानावर हे परत सुरू करता येईल.',
  log: {
    added: (n, what, yesterday) => `${yesterday ? 'कालच्या' : 'आजच्या'} खर्चात ${what} ${rupees(n)} जोडले.`,
    left: (n, w) => `या महिन्यात ${w.for} ${rupees(n)} बाकी आहेत.`,
    none: (w) => `${w.budget} या महिन्यापुरतं संपलं.`,
    over: (n, w) => `या महिन्यात ${w.budget} ${rupees(n)} जास्त झालं.`,
    inBudget: (w) => `हे ${w.budgetOf}मध्ये मोजलं आहे.`,
  },
  noRepeat: { title: (name) => `${name} पुन्हा पुन्हा कापलं जाताना दिसलं नाही. हे कापले जातात:`, line: (m, n, when) => `${m}, ${rupees(n)}, ${when}` },
  asked: { title: 'तुम्ही सांगितलं होतं', quiet: (w) => `${w}: यावर बोलणार नाही`, again: 'परत सांगा', back: (w) => `ठीक आहे, ${w} हा विषय परत निघेल.` },
  loose: 'हे खर्चात मोजलं आहे, पण कोणत्याही बजेटमध्ये नाही. या महिन्याचे बाकी पैसे तेवढेच राहतील.',
  and: ' आणि ',
  oneDay: (day, date) => `${day}, ${mr(date, 'ला')}`, wholeMonth: (month) => mr(month, 'मध्ये'), lastDays: (n) => `गेल्या ${n} दिवसांत`, between: (from, to) => `${from} ते ${to}`,
  each: (name, n, count) => `${name} ${rupees(n)}, ${count} ${count === 1 ? 'पेमेंट' : 'पेमेंट्स'}`,
  notSeen: { title: (what, when) => `${when} ${mr(what, 'साठी')} एकही पेमेंट दिसलं नाही.`, all: (n, w) => `${w.on} एकूण ${rupees(n)} खर्च झाले आहेत.`, add: 'दुसऱ्या मार्गाने दिले असतील तर रक्कम सांगा, जोडून टाकेन.' },
  left: { after: 'या महिन्यात बाकी आहेत', over: 'या महिन्यात जास्त खर्च झाले',
    tight: (w, n, till) => `सगळ्यात कमी ${w.budgetOf}मध्ये आहे: ${till} ${rupees(n)}.`, usedUp: (w) => `${w.budget} संपलं आहे.`, overOne: (w, n) => `${w.budget} ${rupees(n)} जास्त झालं आहे.`,
    most: (w, n) => `सगळ्यात जास्त ${w.budget} ओलांडलं आहे: ${rupees(n)}.`, covered: (n) => `बँकेत तेवढे आहेत: बिलांनंतरही ${rupees(n)} जास्तीचे आहेत.`,
    of: (spent, limit) => `${rupees(spent)} खर्च झाले, आणि बजेट ${rupees(limit)} चं आहे.`, spare: (w, n) => `${w.budgetOf}मध्ये ${rupees(n)} बाकी आहेत.`,
    easy: (till) => `हे ${till} पुरवायचे आहेत, आणि सध्या कोणतंच बजेट कमी पडत नाही.` },
  savedNow: { after: 'या महिन्यात गोष्टी सोडून खर्च झाले नाहीत', none: 'या महिन्यात अजून काही सोडलं नाही.', text: (count, top, n) => (count === 1 ? `${top}, ${n}.` : `${count} गोष्टी. सगळ्यात मोठी ${top}, ${n}.`), goal: (name, saved, target) => `${mr(name, 'साठी')} ${rupees(target)} पैकी ${rupees(saved)} झाले, फक्त हिशोबात.` },
  biggest: { after: (w, when) => `${when} ${w ? `${w.on} ` : ''}सगळ्यात मोठं पेमेंट`, regular: 'दर महिन्याची ठरलेली पेमेंट्स यात नाहीत.', monthly: (n, what) => `हे दर महिन्याला जातं. त्याशिवाय सगळ्यात मोठं ${n} चं: ${what}.` },
  price: { title: (item) => `${item} केवढ्याला आहे?`, text: (n, w) => `या महिन्यात ${w.for} ${rupees(Math.max(0, n))} बाकी आहेत. किंमत सांगा, मग किती बाकी राहील ते दाखवेन.` },
  spent: (w, when) => `${when} ${w ? `${w.on} ` : ''}खर्च`,
  spentText: (count, top) => (count ? (count === 1 ? `1 पेमेंट${top ? `: ${top}` : ''}.` : `${count} पेमेंट्स${top ? `. सगळ्यात मोठं ${top}` : ''}.`) : 'तिथे एकही पेमेंट दिसलं नाही.'),
  periods: { today: 'आज', yesterday: 'काल', this_week: 'या आठवड्यात', last_week: 'मागच्या आठवड्यात', this_month: 'या महिन्यात', last_month: 'मागच्या महिन्यात' },
  did: { some: (n) => `या आठवड्यात ${n} ${n === 1 ? 'काम झालं' : 'कामं झाली'}.`, none: 'या आठवड्यात अजून काही नाही.', noneText: 'कशासाठी तरी जागा करायला, किमती तपासायला किंवा एखाद्या किमतीवर लक्ष ठेवायला सांगा, सगळं इथे दिसेल.' },
};

export const planCopy = inEvery<PlanCopy>('planCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });

/** The days a question was about, as part of a sentence: "yesterday", "on Saturday, 19 December". */
export function whenWords(period: Period, span: Span | undefined, lang: Lang): string {
  const say = planCopy[lang];
  if (!span) return say.periods[period];
  if (span.days) return say.lastDays(span.days);
  const [from, to] = [span.from, span.to].map((key) => new Date(`${key}T00:00:00`));
  if (span.from === span.to) return say.oneDay(dayName(from, lang), longDate(from, lang));
  const last = new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate();
  const oneMonth = from.getMonth() === to.getMonth();
  if (oneMonth && from.getDate() === 1 && to.getDate() === last) return say.wholeMonth(monthName(from, lang));
  return say.between(oneMonth ? String(from.getDate()) : longDate(from, lang), longDate(to, lang));
}
