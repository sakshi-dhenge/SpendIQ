import type { Look, Money } from '../../core/screen.ts';
import { kindsSaid } from '../../core/things.ts';
import { digits, pastIn, spelled } from '../../core/when.ts';
import { moneySaid } from '../../services/screenRead.ts';
import { guessCategory, numberWord, saidPrices } from '../../services/parse.ts';
import { filled, TIMES, usual, type Axis, type Form, type Spec } from './charts.ts';
import type { World } from './context.ts';
import type { Card, Turn } from './types.ts';
import { placeSaid } from './which.ts';

/**
 * How they want to see it, read on the phone from their own words in English, Hindi, Marathi and Hindi in English letters: "month on month", "kaunse din",
 * "table mein dikhao". It gives the look that has the money and the same small spec the model writes, so with or without AI there is one way to draw.
 */

export type Wish = { /** What to look up for it. Left out, the question is read as always. */ look?: Look; /** Every budget with what it has left, which no look at payments holds. */ left?: true; draw: Spec; /** They named the picture itself, so nothing else may be drawn. */ named?: true };

const FORMS_SAID: [Form, RegExp][] = [
  ['pie', /\bpie\b|\bdon?ut\b|पाई चार्ट|पाय चार्ट|(?:^|\s)पाई(?=\s)/],
  ['table', /\btables?\b(?! for)|\btabular\b|\btakt[ae]\b|टेबल|तालिका|तक्त/],
  ['calendar', /\bcalend[ae]r\b|कैलेंडर|कॅलेंडर/],
  ['line', /\blines?\b(?= (?:graph|chart|mein|me)\b|$)|\b(?:as|with|in) (?:a )?lines?\b|लाइन/],
  ['bars', /\bbars?\b(?= (?:graph|chart|mein|me|diagram)\b|$)|\b(?:as|with|in) (?:a )?bars?\b|बार (?:चार्ट|ग्राफ)/],
  ['list', /\bas a list\b|\blist mein\b/],
];
const JUST_WORDS = /\bjust (?:the |a |tell me the )?(?:number|amount|figure|total)\b|\b(?:only|sirf|bas|fakt) (?:the )?(?:number|amount|figure|aakda)\b|\bno (?:chart|graph|picture)s?\b|\b(?:just |only )?(?:a )?yes or no\b|\bhaa?n ya na\b|सिर्फ़? (?:नंबर|रकम|आंकड़ा)|हाँ या ना|फक्त (?:आकडा|रक्कम)/;
const MONTHLY = /\bmonth[- ]?(?:on|by|over|after|to)[- ]month\b|\bmonth[- ]?wise\b|\bmonthly\b|\b(?:each|every|per|by) months?\b(?! ?end)|\b(?:har|dar|prati) (?:ek )?mah[ie]e?n\w*|\bmahin\w* (?:ke hisaa?b|dar mahin\w*|wise|war)\b|\b(?:last|past|previous) (?:few )?(?:\w+ )?months\b|\bpichh?l[ei] \w+ mahin\w*\b|(?:हर|दर|प्रति) मह[ीि]न|मह[ीि]न[ेा] (?:के हिसाब|दर मह)|महिन्यानुसार|(?:पिछले|मागच्या|गेल्या) \S+ मह[ीि]न/;
/** Said like this it can only be about how the months compare. "Every month" may as well be about what leaves by itself. */
const FOR_SURE = /\bmonth[- ]?(?:on|by|over|after|to)[- ]month\b|\bmonth[- ]?wise\b|\bby months?\b(?! ?end)|\bmahin\w* (?:ke hisaa?b|wise|war|dar mahin\w*)\b|मह[ीि]न[ेा] (?:के हिसाब|दर मह)|महिन्यानुसार/;
const SPENDS = /\bspen[dt]\w*|\bkharch\w*|\bcost\w*|\border\w*|\bkitn\w*|\bkiti\b|\bhow much\b|\bshow\b|\bcompar\w*|\bdikha\w*|खर्च|कितन|किती|दिखा|दाखव/;
const TREND = /\bgoing (?:up|down)\b|\b(?:is|are|has|have) .*\b(?:increas|decreas|ris|grow|grown|fall)\w*|\btrends?\b|\bbadh (?:rah|ta|te)\w*|\bvadhat\b|बढ़? ?रह|बढ रह|वाढत/;
/** What goes out by itself every month is another question, and so is what could be kept. */
const NOT_MONTHS = /\bsav(?:e|ing)\w*|\bbills?\b|\bsubscri\w*|\bemis?\b|\bsips?\b|\brent\b|\bleft\b|\bbudget (?:of|for|is)\b|\bplan\b|\bsalary\b|\bbach\w*|\bcost me (?:every|each|a) month\b|\bstop\b|\bif i\b|\bagar\b|\bgoing out\b|\bkat\w*|\bgoal\b|\bset aside\b|बच|वाचव|किराय|भाड|कट|कापल|अलग रख|बाजूला|ईएमआ|एसआ/;
const WEEKLY = /\bweek[- ]?(?:on|by|over|after)[- ]week\b|\bweek[- ]?wise\b|\bweekly\b|\b(?:each|every|by|per) week\b(?! ?days?)|\b(?:har|dar) (?:haft\w*|aathavd\w*)|(?:हर|दर) (?:हफ़?्त|आठवड)/;
const WEEKDAYS = /\b(?:by|which|each|per|what) (?:week ?days?)\b|\bweek ?day ?wise\b|\bday of (?:the )?week\b|\bdays? of the week\b|\bweek ?days? (?:or|vs|versus|and) week ?ends?\b|\bweek ?ends?\b.*\b(?:or|ya|vs|versus|than|ki)\b.*\bweek ?days?\b|\bweek ?days?\b.*\b(?:or|ya|vs|versus|than|ki)\b.*\bweek ?ends?\b|\bweek ?days? ke hisaa?b\b|वार के हिसाब|वारा?नुसार|कोणत्या वारी|\b(?:kaun ?s[ei]|kis|konty?a) (?:din|divshi) .*\b(?:hot[aei]|karte|jat[aei])\b|(?:किस|कौन ?से) दिन .*(?:होता|जाता)|वीकेंड.*(?:या|की|किंवा).*वीकडे/;
const DATES = /\b(?:which|what) (?:days?|dates?)\b(?! (?:is|was|does|do i get|will|of the week))|\b(?:days?|date)[- ]?wise\b|\b(?:kaun ?s[ei]|kis|kin|konty?a) (?:din\w*|dates?|tari+kh\w*|divas\w*|divsh\w*)\b|\bdin ke hisaa?b\b|(?:किन|किस|कौन ?से|कौन ?सी|कोणत्या) (?:तारीख|दिन|दिवश|दिवस|तारख)/;
const TO_COME = /\b(?:will|next|due|coming|upcoming|leaves?|leaving|debited|charged|agl[aei]|kat[ae]?g[ai]|bills?|autopays?|emis?)\b|अगल|कटेग|कटने|पुढ|जाणार|कापल/;
const HOURS = /\btime of (?:the )?day\b|\b(?:what|which|kis|kaun ?s[ei]|konty?a) (?:time|hours?|samay|waqt|vel\w*)\b|\bby (?:the )?(?:hour|time)\b|\bhour(?:ly| ?wise)\b|\bkitne baje\b|\b(?:lunch ?time|morning|evening|afternoon|subah|shaam|dopahar)\b.*\b(?:or|ya|vs)\b.*\b(?:night|evening|morning|raat|shaam)\b|(?:किस|कोणत्या) (?:समय|वक़?्त|वेळ)|कितने बजे|(?:समय|वक़?्त) के हिसाब|वेळेनुसार/;
const PACE = /\bfaster\b(?!.*\b(?:goal|goa|reach|save)\b)|\bquicker than\b|\b(?:spending )?pace\b|\bcumulative\b|\brunning total\b|\badding up\b|\bday by day\b|\bjaldi\b.*\bkharch\b|\bkharch\b.*\bjaldi\b|\btez\b.*\bkharch|जल्दी.*खर्च|खर्च.*जल्दी|(?:लवकर|वेगाने).*खर्च/;
const AHEAD = /\bat this (?:rate|pace)\b|\b(?:by|till|at) (?:the )?(?:month ?end|end of (?:the |this )?month)\b.*|\bmonth ?end tak\b|\bmahin\w* ke (?:end|aa?khir|ant) (?:tak|me|mein)\b|\bais[ei] hi chal\w*|\bon track\b|\bon pace\b|\bkeep (?:this|spending like this|going like this)\b|महीने के (?:अंत|आख़?िर) (?:तक|में)|ऐसे ही चल|महिन्याच्या? (?:शेवट|अखेर)|असंच चाल/;
const ENDS = /\bspen[dt]\w*|\bkharch\w*|\bhow much will\b|\bho ja\w*|\bwhere will\b|\bbudgets?\b|\bon track\b|\bend up\b|\bland\b|\bcost\b|खर्च|हो जा|होईल/;
const WHY = /\bwhy\b|\bkyu+n?\b|\bky[ou]n?\b|\bwhat (?:has )?changed\b|\bwhat went up\b|क्यों|क्यूँ|का वाढ|का झाल|कशामुळे|काय बदल|क्या बदल/;
const UP = /\b(?:up|down|more|less|higher|lower|increas\w*|changed|zyada|jyada|badh\w*|bada|kam|vadh\w*|than)\b|ज़?्यादा|ज्यादा|बढ|वाढ|जास्त|कम|बदल/;
const SHARES = /\bshares?\b|\bhis+[ae]\b|\bproportions?\b|\bpercent(?:age)?s? of\b|\bwhat (?:part|fraction|percent\w*)\b|\band the rest\b|\bhow is .* (?:divided|split)\b|हिस्स|वाटा|किती टक्के/;
const TOP = /\btop\s+(\d+|[a-z]+)\b|(\d+|\S+) (?:सबसे बड़ी|सबसे बड़े|सर्वात मोठ[ेी]) (?:जगह|दुकान|ठिकाण)/;
const PLACES = /\bplaces?\b|\bshops?\b|\bstores?\b|\bapps?\b|\bmerchants?\b|\bkaha?n?\b|\bjagah\b|\bdukaa?n\w*|\brestaurants?\b|\bspends?\b|\bspending\b|\bbudgets?\b|\bcategor\w+|\bthings\b|जगह|दुकान|ठिकाण|कहाँ|कहां|कुठे|बजट/;
const RANK = /\bwhich (?:shop|store|place|app|merchant|restaurant)s?\b.*\b(?:most|biggest|highest)\b|\b(?:kis|kaun ?s[ei]) (?:dukaa?n|app|jagah)\b.*\bsabse\b|\brank\w*\b|\blargest to smallest\b|(?:किस|कोणत्या) (?:दुकान|जगह|ऐप|ॲप|ठिकाण).*(?:सबसे|सर्वात)/;
/** Two months or two shops held beside each other, without asking why. */
const COMPARE = /\bcompar\w*|\btulna\b|\bmuka?bl[ae]\b|\bvs\b|\bversus\b|तुलना|मुकाबल/;
const AVERAGE = /\b(?:on )?average\b|\bavg\b|\bausatan?\b|\bsarasari\b|\busually cost\b|औसत|सरासरी/;
const PER_TIME = /\b(?:per|a|each|every) (?:day|week|month)\b|\bdaily\b|\broz\b|\bhar (?:din|mahin\w*)\b|रोज|हर (?:दिन|मह)|दर मह/;
/** The dates on which something leaves, and not only the next one. */
const LEAVES = /\bkya kya kat\w*|\b(?:which|what) (?:date|day)s?\b.*\b(?:leav\w*|debit\w*|charged|go out)\b|(?:किस|किन) (?:तारीख|दिन).*(?:कटेग|कटें|जाए)|कोणत्या (?:तारख|दिव).*(?:कापल|जाणार|कटेल)/;
const PAYMENTS = /\b(?:payments?|transactions?|orders|rides)\b|पेमेंट|व्यवहार/;
const BY_BUDGET = /\bby (?:budget|category|categories)\b|\b(?:budget|category)[- ]?wise\b|(?:बजट|कैटेगरी) के हिसाब|बजेटनुसार/;
const BY_PLACE = /\bby (?:shop|place|store|merchant|app)s?\b|\b(?:shop|place|merchant|app)[- ]?wise\b|\b(?:jagah|dukaa?n) ke hisaa?b\b|(?:जगह|दुकान) के हिसाब|(?:ठिकाणा|दुकाना)नुसार/;
const MOST_LEFT = /\b(?:which|what|kis|kaun ?s[ae]|konty?a)\b.*\bbudgets?\b.*\b(?:left|bach\w*|remaining|baa?ki)\b|\bbudgets?\b.*\b(?:left|bach\w*|remaining|baa?ki)\b.*\b(?:most|order|sabse|each|all)\b|(?:किस|कौन ?से|कोणत्या) बज[टे].*(?:बच|बाकी|उर|शिल्लक)/;
const FEW = /\b(?:last|latest|recent|newest|aakh?ri) (\S+) (?:payments|transactions|orders|spends)\b|(?:पिछले|आखिरी|आख़िरी) (\S+) पेमेंट|शेवटचे (\S+) पेमेंट/;
/** Every single day, and not what a day comes to on average or may still cost. */
const EACH_DAY = /\b(?:each|every|per) day\b|\bdaily\b|\bday ?wise\b|\b(?:roz|rozana|dararoj|har din|har ek din|pratyek divas\w*)\b|हर दिन|हर रोज|रोज|दररोज|प्रत्येक दिवश/;
const DONE = /\bdid\b|\bspent\b|\bwent\b|\bthis month\b|\bis mahin\w*|\bya mahin\w*|\bhu[ae]\b|\bkiy[ae]\b|\bzala\b|\bjhala\b|\bshow\b|\bdikha\w*|\bdakhav\w*|इस मह|या मह|हुआ|हुए|किया|झाल|दिखा|दाखव/;
const MAY = /\bcan\b|\bshould\b|\bsafe\w*|\blimit\b|\bsak\w*|\bbudget\b|सक|शक|चाहिए|पाहिजे|बजट|बजेट/;
/** This month beside the one before it, both of them named. */
const BESIDE_LAST = /(?=.*(?:\b(?:last|previous) month\b|\bpi(?:ch)?h?l[ei] mahin\w*|\bmaag[ci]\w* mahin\w*|(?:पिछले|मागच्या|गेल्या) मह[ीि]न))(?=.*(?:\bthis month\b|\b(?:is|ya) mahin\w*|(?:इस|या) मह[ीि]न))/;
const AND = /\s(?:and|aur|ani|or|ya|vs|versus|against|with|to|और|या|आणि|की|किंवा)\s|\s?&\s?/;

/** Only how to show it, with nothing in it that names other money. */
const SHOWS = /\b(?:show|as|in|make|draw|give|see|plot|instead|dikha\w*|dikhao|bana\w*|kar\w*|dakhav\w*|chart|graph|wise|by|same|wahi|vahi|and|ab|what about|now)\b|दिखा|बना|दाखव|वही|अब|चार्ट|ग्राफ|तेच/;

const isTime = (x: Axis) => (TIMES as readonly Axis[]).includes(x);
const wordsIn = (heard: string) => `${digits(heard).toLowerCase()} ${spelled(heard)}`;
function numberIn(w: string | undefined): number | undefined {
  const n = w === undefined ? undefined : /^\d{1,2}$/.test(w) ? Number(w) : numberWord(w);
  return n !== undefined && n > 1 && n <= 12 ? n : undefined;
}
const formIn = (t: string) => FORMS_SAID.find(([, r]) => r.test(t))?.[0];
/** "Last six months", "pichhle 3 mahine". */
const monthsIn = (t: string) => numberIn(/\b(?:last|past|previous|pichh?l[ei])\s+(\S+)\s+(?:months|mahin\w*)/.exec(t)?.[1] ?? /(?:पिछले|मागच्या|गेल्या) (\S+) मह[ीि]न/.exec(t)?.[1]);
function axisIn(t: string): Axis | undefined {
  if (MONTHLY.test(t) || monthsIn(t)) return 'month';
  if (WEEKDAYS.test(t)) return 'weekday';
  if (HOURS.test(t)) return 'hour';
  if (WEEKLY.test(t)) return 'week';
  if (DATES.test(t)) return 'day';
  return BY_PLACE.test(t) ? 'place' : BY_BUDGET.test(t) ? 'budget' : undefined;
}

/** The look that holds this money in these steps. */
function lookBy(by: Axis, of: Money): Look {
  if (by === 'month') return { as: 'months', of };
  if (by === 'week') return { as: 'total', of };
  return { as: 'split', of, by: by === 'budget' && (of.budget || of.names) ? 'place' : by };
}
const drawBy = (by: Axis, form?: Form): Spec => ({ as: form ?? (by === 'day' ? 'calendar' : by === 'budget' || by === 'place' ? 'parts' : 'bars'), by });

/** The money they name, with this month when they name none. Nothing when a name in it isn't one of theirs. */
function moneyOf(heard: string, l: World, now: Date): Money | undefined {
  const of = moneySaid(heard, l, now);
  if (of.names?.some((n) => !('name' in placeSaid(n, l)))) return undefined;
  return of.names ? { ...of, names: of.names.map((n) => { const f = placeSaid(n, l); return 'name' in f ? f.name : n; }) } : of;
}
/** "Food and groceries": the two things they hold beside each other, each a budget or a shop of its own. */
function twoIn(heard: string, l: World, now: Date): [Money, Money] | undefined {
  const all = without(heard).split(AND).map((x) => moneyOf(x, l, now)).filter((x): x is Money => !!x && (!!x.budget || !!x.names));
  const names = all.length === 2 ? all.map((x) => x.names?.join() ?? x.budget) : [];
  return names.length === 2 && names[0] !== names[1] && all.every((x) => (x.names?.length ?? 1) === 1) ? [all[0], all[1]] : undefined;
}
/** Their words without the ones that say how to show it, so that "top five places" is never taken for a shop. */
const without = (heard: string) => `${cutOf(heard)} ${kindsSaid(digits(heard).toLowerCase()).filter((x) => !cutOf(heard).includes(x)).join(' ')}`.trim();
const cutOf = (heard: string) => [FEW, EACH_DAY, MONTHLY, WEEKLY, WEEKDAYS, DATES, HOURS, PACE, SHARES, TOP, RANK, PLACES, JUST_WORDS, ...FORMS_SAID.map(([, r]) => r)]
  .reduce((t, r) => t.replace(new RegExp(r.source, 'g'), ' '), digits(heard).toLowerCase()).replace(/\b(?:go(?:es|ing)?|up|down|show|chart|graph|day|whole|more|around|the rest|compare|per|as|we|order)\b|से अब तक/g, ' ').replace(/\s+/g, ' ').trim();

/** The last money that was on the screen, if the last answer was about their spending. */
function seenIn(turn: Turn | undefined): Extract<Card, { is: 'look' }> | undefined {
  const all = [...(turn?.cards ?? []), ...(turn?.basis ?? [])];
  return all.find((c): c is Extract<Card, { is: 'look' }> => c.is === 'look' && 'of' in c.look && !!c.look.of && c.look.as !== 'sum');
}
const LONGEST = 9;
/** "As a table", "pie chart dikhao", "by weekday", "last six months instead": the same money once more, shown that way. Nobody has to look anything up. */
export function shownAgain(heard: string, last: Turn | undefined, l: World, now: Date): Wish | undefined {
  const t = wordsIn(heard);
  const [form, by] = [formIn(t), axisIn(t)];
  const seen = seenIn(last);
  if (!seen || (!form && !by) || !SHOWS.test(t) || heard.trim().split(/\s+/).length > LONGEST || saidPrices(heard).some((n) => n > 12)) return undefined;
  const asked = without(heard);
  if (guessCategory(asked, l.categories) || moneySaid(asked, l, now).names?.some((n) => 'name' in placeSaid(n, l)) || (pastIn(asked, now).period && by !== 'month')) return undefined;
  const first = (seen.look as { of: Money }).of;
  // Two shops in one pie are both in it.
  const other = seen.look.as === 'versus' && typeof seen.look.than === 'object' ? seen.look.than : undefined;
  const of = other?.names && first.names && (form === 'pie' || form === 'list') ? { ...first, names: [...first.names, ...other.names] } : first;
  const top = monthsIn(t);
  // Two things stay two things, and a month beside the one before it stays that.
  if (by && isTime(by) && seen.look.as === 'versus' && seen.look.than !== 'last_month') return { look: seen.look, draw: drawBy(by, form), named: true };
  if (form && !by && form !== 'pie' && form !== 'list' && ((seen.look.as === 'versus' && seen.look.than === 'last_month') || seen.draw?.as === 'steps')) return { look: { as: 'versus', of, than: 'last_month' }, draw: { as: form, by: form === 'line' || form === 'calendar' ? 'day' : of.budget || of.names ? 'place' : 'budget', against: 'last_month' }, named: true };
  if (by) return { look: lookBy(by, of), draw: { ...drawBy(by, form), ...(top && { top }) }, named: true };
  const narrow = !!of.budget || !!of.names;
  // A pie needs parts, and a table of one amount is no table.
  const was = filled(seen.way ?? (seen.draw && seen.draw.as !== 'none' ? seen.draw : usual(seen.drawn)), seen.drawn, { narrow, two: false }).by;
  const step: Axis = form === 'calendar' ? 'day' : form === 'pie' && was !== 'place' ? (narrow ? 'place' : 'budget') : was && !(was === 'day' && form !== 'line') ? was : narrow ? 'place' : 'budget';
  return { look: form === 'list' ? { as: 'list', of, order: 'latest' } : seen.look.as === 'versus' && form !== 'pie' ? seen.look : lookBy(step, of), draw: { as: form!, ...(form !== 'list' && { by: step }) }, named: true };
}

/** How a whole question wants to be shown, and what to look up for it. `last` is the answer above, whose money a short question goes on about. */
export function wishIn(heard: string, last: Turn | undefined, l: World, now: Date): Wish | undefined {
  const t = wordsIn(heard);
  if (JUST_WORDS.test(t)) return { draw: { as: 'none' }, named: true };
  if (saidPrices(heard).some((n) => n >= 100) || /\bif i\b|\bagar\b|अगर|जर /.test(t)) return undefined;
  const form = formIn(t);
  const said = moneyOf(without(heard), l, now);
  const before = heard.trim().split(/\s+/).length <= LONGEST && !/\b(?:total|overall|everything|all my|kul|sab)\b|कुल|एकूण/.test(t) ? (seenIn(last)?.look as { of?: Money } | undefined)?.of : undefined;
  // Nothing named and only just asked: "which store was the biggest chunk?" is still about the groceries above.
  const own = said && before && !pastIn(digits(heard), now).period && !pastIn(digits(heard), now).span && Object.keys(said).length === 1 ? before : said;
  const month: Money = { period: 'this_month' };
  const plain = (of: Money | undefined): Money | undefined => { if (!of) return undefined; const { span: _, period: __, ...rest } = of; return { ...month, ...rest }; };
  const wish = (look: Look | undefined, draw: Spec): Wish | undefined => look && { look, draw: form ? { ...draw, as: form } : draw, ...(form && { named: true as const }) };
  const [spent, kept] = [plain(own), own];
  if (MOST_LEFT.test(t) && !said?.budget) return { left: true, draw: { as: 'bars', by: 'budget' } };
  if (LEAVES.test(t) && !/\bemis?\b|\bsips?\b|\bbills?\b|ईएमआ|एसआ|बिल/.test(t)) return { look: { as: 'repeats' }, draw: { as: 'calendar' } };
  if (AVERAGE.test(t) && !PER_TIME.test(t) && !WEEKDAYS.test(t) && !HOURS.test(t) && kept && (kept.names || kept.budget)) return wish({ as: 'total', of: kept, show: 'average' }, { as: 'none' });
  if (WHY.test(t) && UP.test(t)) return { ...(spent && !(said && (said.period !== 'this_month' || said.span)) && !/\b(?:october|november|september|than in)\b/.test(t) && { look: { as: 'versus' as const, of: spent, than: 'last_month' as const } }), draw: { as: 'steps' } };
  const few = FEW.exec(t);
  const count = numberIn(few?.[1] ?? few?.[2] ?? few?.[3]);
  if (count && kept) return wish({ as: 'list', of: kept, order: 'latest', top: count }, { as: 'list' });
  if (PACE.test(t) && spent) return wish({ as: 'total', of: spent }, { as: 'line', by: 'day', against: 'last_month' });
  if (AHEAD.test(t) && ENDS.test(t) && !/\bleft\b|\bbach\w*|\bsave\b|\bplan\b|\blast\b|\bcan i\b|\bsak\w*\b|बच|सक|शक|उर/.test(t) && spent) return wish({ as: 'forecast', of: spent }, { as: 'line', by: 'day' });
  if (TO_COME.test(t) && !MONTHLY.test(t)) return undefined;
  const by = WEEKDAYS.test(t) ? 'weekday' : HOURS.test(t) ? 'hour' : BY_PLACE.test(t) ? 'place' : BY_BUDGET.test(t) ? 'budget' : undefined;
  if (BESIDE_LAST.test(t) && spent && by) {
    const { days: _, time: __, ...of } = spent;
    return { look: { as: 'versus', of, than: 'last_month' }, draw: { as: form ?? 'bars', by: by === 'budget' && (of.budget || of.names) ? 'place' : by, against: 'last_month' } };
  }
  const two = MONTHLY.test(t) && !NOT_MONTHS.test(t) ? twoIn(heard, l, now) : undefined;
  if (two) return { look: { as: 'versus', of: { ...month, ...plain(two[0]) }, than: { ...month, ...plain(two[1]) } }, draw: { as: form ?? 'bars', by: 'month' } };
  if (EACH_DAY.test(t) && DONE.test(t) && !AVERAGE.test(t) && !MAY.test(t) && !NOT_MONTHS.test(t) && kept) return wish({ as: 'split', of: kept, by: 'day' }, { as: 'calendar', by: 'day' });
  if (WEEKDAYS.test(t) && kept) { const { days: _, ...of } = kept; return wish({ as: 'split', of, by: 'weekday' }, { as: 'bars', by: 'weekday' }); }
  if (HOURS.test(t) && kept) { const { time: _, ...of } = kept; return wish({ as: 'split', of, by: 'hour' }, { as: 'bars', by: 'hour' }); }
  if (spent && ((MONTHLY.test(t) && !NOT_MONTHS.test(t) && (FOR_SURE.test(t) || monthsIn(t) || SPENDS.test(t))) || (TREND.test(t) && (!!spent.budget || !!spent.names || /\bspen[dt]\w*|\bkharch\w*|\bexpenses?\b|खर्च/.test(t)) && !NOT_MONTHS.test(t) && !/\b(?:goal|savings?|market|price|gold)\b/.test(t)))) {
    const top = monthsIn(t);
    const things = BY_BUDGET.test(t) || (form === 'table' && !spent.budget && !spent.names);
    return things ? { look: { as: 'months', of: spent }, draw: { as: form ?? 'table', by: 'budget', split: 'month', ...(top && { top }) } } : wish({ as: 'months', of: spent }, { as: 'bars', by: 'month', ...(top && { top }) });
  }
  if (WEEKLY.test(t) && !NOT_MONTHS.test(t) && kept) return wish({ as: 'total', of: kept }, { as: 'bars', by: 'week' });
  if (DATES.test(t) && kept) return wish({ as: 'split', of: kept, by: 'day' }, { as: 'calendar', by: 'day' });
  const top = TOP.exec(t);
  const n = numberIn(top?.[1] ?? top?.[2]);
  if (((n && PLACES.test(t)) || RANK.test(t)) && !PAYMENTS.test(t) && !/\bleft\b/.test(t) && kept) {
    const by = /\bbudgets?\b|\bcategor|बजट/.test(t) && !kept.budget ? 'budget' : 'place';
    return wish({ as: 'split', of: kept, by }, { as: 'bars', by, ...(n && { top: n }) });
  }
  if (SHARES.test(t) && kept && !/\b(?:friends?|bill|owe|each)\b|दोस्त|मित्र|बिल/.test(t)) {
    const { names, ...of } = kept;
    const budget = of.budget ?? guessCategory(digits(heard).toLowerCase(), l.categories);
    const whole = names && !budget ? kept : { ...of, ...(budget && { budget }) };
    return wish({ as: 'split', of: whole, by: whole.budget || whole.names ? 'place' : 'budget' }, { as: 'parts' });
  }
  if (COMPARE.test(t) && !form) return { draw: { as: 'bars' } };
  // They named a picture, and the question itself says of what.
  if (form) {
    return kept && wish(form === 'list' ? { as: 'list', of: kept, order: 'latest' } : form === 'calendar' ? { as: 'split', of: kept, by: 'day' } : form === 'line' ? { as: 'months', of: kept } : lookBy('budget', kept), { as: form });
  }
  return undefined;
}

/** What the phone draws under its own words when they named no picture. One amount has said it all, and a whole month is worth seeing in its parts. */
export function ownSpec(card: Extract<Card, { is: 'look' }>): Spec | undefined {
  const d = card.drawn;
  if (d.as !== 'total') return undefined;
  const { period: _, span: __, ...only } = d.of;
  return d.show || Object.keys(only).length ? { as: 'none' } : { as: 'parts', by: 'budget' };
}
