import type { AskRoute } from '../core/ask.ts';
import { DAY_PARTS, edited, MOST_LOOKS, monthsBack, sameMoney, type By, type Edit, type Look, type Money, type Screen, type Show } from '../core/screen.ts';
import { financeWord, isThing } from '../core/things.ts';
import { planCopy, type Period } from '../i18n/plan.ts';
import { dayIn, digits, pastIn, spelled, wordsOf, type Past, type Span } from '../core/when.ts';
import { brandIn } from '../core/where.ts';
import { budgetIn, namesIn, theirs } from './asked.ts';
import { aboveIn, guessCategory, saidPrices } from './parse.ts';
import { refused, routesOffline, settle } from './route.ts';
import { maySum } from '../core/sum.ts';
import type { CategoryHint } from './types.ts';

/** The phone's own reading of a question into looks. Only the budgets are needed, so the server's mock uses it too. */
export type Budgets = { categories: CategoryHint[] };

/** Every test below reads `spelled` words, where "ज़्यादा" is "ज्यादा". */
const MONEY = /\b(spen[dt]\w*|spending|paid|money|salary|went|gone|cost|expenses?|kharch\w*|pais[ae]|gay[aei]|gaye|udaya|laga|lage)\b|खर्च|पैस|पगार|सैलरी|(गय|गए|गेल|लग|उड)[\u0900-\u097f]*/;
const HOW_MUCH = /\bhow much\b|\btotal\b|\bkitn\w*|\bkiti\b|कितन|किती|एकूण/;
const SUM = /\btotal\b|(^| )(कुल|एकूण)( |$)/;
const WHERE = /\bwhere\b|\b(kaha?n?|kidhar|kuthe)\b|\bon what\b|\bkis (cheez|chiz|pe|par)\b|कहा|किधर|कुठे|किस (चीज|पर|पे)|कशावर/;
const SPLIT = /\bsplit\b|\bbreak ?(up|down)\b|\bbifurcat\w*|\b(category|budget) ?wise\b|\bhisaa?b\b|\bhishob\b|\bbatwaa?ra\b|स्प्लिट|ब्रेकअप|ब्रेकडाउन|ब[ंँ]टवार|हिसाब|हिशोब|हिशेब|विभागणी/;
const BY_PLACE = /\b(jagah|dukaa?n|shop|place)s? ke hisaa?b\b|(जगह|दुकान) के हिसाब|(दुकान|ठिकाण)ा?नुसार|\b(shop|place|merchant|app)s? ?wise\b|\b(by|which|kaun ?s[ei]|kis|kont(ya|i)) (shops?|places?|apps?|dukaa?n)\b|(किस|कौन ?सी|कोणत्या) (दुकान|जगह|ऐप|ॲप|ठिकाण)/;
const BY_DAY = /\bwhich (days?|dates?)\b|\b(day|date) ?wise\b|\b(by|each|every|per) (day|date)\b|\bdin ke hisaa?b\b|दिन के हिसाब|\bdaily\b|\b(kis|kaun ?se|har|konta|kontya|roz ke?) (din|divas\w*)\b|\broz ka\b|(किस|कौन ?से|हर|कोणत्या) (दिन|दिवश)|रोज का|दिवसानुसार/;
const BY_WEEKDAY = /(^| )वारा?नुसार|वार के हिसाब|\bday of the week\b|\b(by|which|each|per|kaun ?s[aei]) weekdays?\b|\bweekday ?wise\b/;
const BY_HOUR = /\bby (the )?(hour|time)\b|\bhour(ly| ?wise)\b|\b(ghante|time|samay) ke hisaa?b\b|(घंटे|समय|वक्त) के हिसाब|(तासा|वेळे)नुसार|\b(what|which|kis|kya|konti?y?a?) (time|samay|waqt|vel\w*)\b|\btime of (the )?day\b|\bkitne baje\b|(किस|कोणत्या) (समय|वक्त|टाइम|वेळ)|कितने बजे/;
const LIST = /\blist\b.*\b(spen\w+|expenses|kharch\w*)\b|\b(show|see|which|what|all|my|dikha\w*|kaun ?s[ei]|saa?re|dakhav\w*)\b.*\b(payments?|transactions?|orders)\b|\b(payments?|transactions?|orders)\b.*\b(dikha\w*|dakhav\w*|batao)\b|\b(top|biggest|largest|latest|recent|last) (\S+ )?(payments|transactions|spends|expenses|orders)\b|(कौन ?से|सारे|कोणत[ेी]|सगळ[ेी]) (पेमेंट|खर्च|व्यवहार)|(पेमेंट|व्यवहार|लेन ?देन).*(दिखा|दाखव|बता|सांग)/;
const ASKS_IF = /^(did|have|has|do|kya|क्या|काय)( |$)/;
const EACH = /\b(payments?|transactions?|orders)\b|पेमेंट/;
const LATEST = /\b(latest|recent|newest|last|naye|abhi)\b|हाल|नए|नये|ताज|नवीन|अलीकड/;
const LAST_MONTH = /\b(last|previous|prev|pichh?l[aei]|pichh?ley|gelya|magchya|magil) (month|mahin\w*)\b|पिछल[ाेी] (महीन|माह)[\u0900-\u097f]*|(मागच्या|मागील|गेल्या) महिन[\u0900-\u097f]*/;
const THIS_MONTH = /\b(this|is|iss|ya|hya) (month|mahin\w*)\b|(^| )(इस|या|ह्या) (महीन|महिन)/;
const WHY = /\bwhy\b|\b(kyu|kyun|kyon|kyo|ka?sa ?kay)\b|क्यो|क्यू|(^|(जास्त|कमी|झाला|झाली|गेले|इतक\S*|एवढ\S*) )का( |$)|खर्च का (झाल|वाढ|जास्त|कमी)|कशामुळे|वजह|कारण/;
const MORE = /\b(more|high(?:er)?|increas\w*|so much|zyaa?da|jyaa?da|jaa?st|itn[aei]|badh\w*|bad[hd]a|vadh\w*|evdh[aei])\b|ज्यादा|जास्त|इतन|बढ|वाढ|एवढ|इतक/;
const LESS = /\b(less|lower|kam|kami|decreas\w*|ghat\w*)\b|(^| )कमी?( |$)|घट/;
const THAN = /\b(than|compar\w*|versus|vs|muka?ble|tulnet?|peksha|difference|fark|changed?|badl[aei])\b|तुलन|मुकाबल|पेक्षा|फर्क|फरक|बदल/;
/** "Than November" names the month to hold it against, and "in November" the one they mean. */
const THAN_IT = /\b(than|vs|versus|with|to|se|peksha)\b|(^| )से( |$)|पेक्षा/;
const ALL = /\b(total|overall|altogether|everything|sab kuch|sab|kul|sagla|sagle|all my spending)\b|(^| )(कुल|सब|सबकुछ|एकूण|सगळ[ेंा]|सगळं)( |$)/;
const LEFT = /\b(left|remaining|bach[aie]|baki|baaki|url[aei])\b|बच(ा|े|ी)( |$)|बाकी|उरल|शिल्लक/;
/** How many, and not how much. */
const TIMES = /\bhow (many times|often)\b|\bhow many (payments?|orders?|transactions?|rides?|trips?)\b|\b(kitni|kitne) (baar|bar|dafa|orders?|payments?|rides?)\b|\bkiti (vela|wela|orders?|payments?)\b|कितनी (बार|दफा)|कितने (ऑर्डर|पेमेंट)|किती (वेळा|ऑर्डर|पेमेंट)/;
/** Two things are to stand beside each other: "Swiggy vs Zomato", "Swiggy pe zyada ya Zomato pe". */
const OR = /\b(or|ya|kiwa)\b|(^| )(या|किंवा)( |$)/;
const AND = /^(and|aur|also|or|what about|ani|और|आणि|ani|फिर|मग)( |$)/;

const AFTER_IT = /\b(?:without|except(?: for)?|excluding|other than|apart from|leaving out|not counting)\b/;
const BEFORE_IT = /(?:^| )(?:(?:ke|ka) (?:bina|bagair|alawa|alaava|siva\w*)|(?:ko )?(?:chhod|chod|hata|nikal)(?: ?ke| ?kar| ?kr)?|shivaa?y|sodun|vaglun|kadhun|(?:के|का) (?:बिना|बगैर|अलावा|सिवा[\u0900-\u097f]*)|(?:को )?(?:छोड|हटा|निकाल)(?: ?के| ?कर)|शिवाय|सोडून|वगळून|काढून)(?= |$)/;
const join = (words: string[]) => words.join(' ').trim();
type Hour = NonNullable<Money['time']>;
type Days = NonNullable<Money['days']>;
const ONLY = '(?:(?:only|just|sirf|bas|fakta?|har|every|सिर्फ|बस|फक्त|हर|दर) )';
const AT = '(?:(?:in|at|on|during|late) (?:the )?)';
const THEN = '(?: (?:ko|mein|me|pe|ke (?:time|samay|din)|la|को|में|मे|पर|के (?:समय|वक्त|दिन)|ला)(?= |$))?';
const said = (words: string) => new RegExp(`(?<=^| )(?<!(?:last|previous|pichh?l[aei]|पिछल[ाेी]) )${ONLY}*${AT}?(?:${words})(?= |$)${THEN}`, 'g');
const HOURS: [Hour, RegExp][] = [
  ['morning', said('mornings?|subah|savere|sakali|sakal(?:chya)?|सुबह|सवेरे|सकाळ[\\u0900-\\u097f]*')],
  ['afternoon', said('afternoons?|dopahar|dophar|dupar[iy]?\\w*|दोपहर|दुपार[\\u0900-\\u097f]*')],
  ['evening', said('evenings?|shaam|sham|sandhyakal\\w*|शाम|संध्याकाळ[\\u0900-\\u097f]*')],
  ['night', said('(?:late )?nights?|raat(?:on)?|ratri(?:chya)?|रात|रातों|रात्री[\\u0900-\\u097f]*')],
];
/** "Weekend pe" is the last one that came. "Weekends" and "sirf weekend" are every one in the month. */
const WEEKEND = '(?:weekend|(?:वीकेंड|विकेंड|वीकएंड)[\\u0900-\\u097f]*)';
const WEEKDAY = '(?:weekday|(?:वीकडे|वर्किंग डे)[\\u0900-\\u097f]*)';
const every = (one: string, more: string) => [said(`${one}s|${more}`), new RegExp(`(?<=^| )${ONLY}+${AT}?${one}(?= |$)${THEN}`, 'g')];
const DAYS: [Days, RegExp[], RegExp][] = [
  ['weekends', every(WEEKEND, 'saturdays? and sundays?|वीकेंड्स'), said(`${WEEKEND}s?`)],
  ['weekdays', every(WEEKDAY, 'work(?:ing)? days|kaam ke din|monday to friday|som(?:var|waar) se shukra(?:var|waar)|काम के दिन|कामकाजी दिन(?:ों)?|कामाच्या दिव[\\u0900-\\u097f]*|सोमवार (?:से|ते) शुक्रवार'), said(`${WEEKDAY}s?`)],
];

/** Every part of the day and kind of day they named, and the words without them. */
function hoursIn(text: string): { text: string; hours: Hour[]; days: Days[] } {
  let rest = text;
  const cut = (r: RegExp) => { const next = join(rest.replace(r, ' ').split(' ').filter(Boolean)); const found = next !== rest; rest = next; return found; };
  const first = (r: RegExp) => text.search(new RegExp(r.source));
  const hours = [...HOURS].sort(([, a], [, b]) => first(a) - first(b)).filter(([, r]) => cut(r)).map(([k]) => k);
  if (BY_WEEKDAY.test(text)) return { text: rest, hours, days: [] };
  const both = DAYS.every(([, , r]) => new RegExp(r.source).test(rest));
  return { hours, days: [...DAYS].sort(([, , a], [, , b]) => first(a) - first(b)).filter(([, all, one]) => (both ? cut(one) || all.some(cut) : all.map(cut).some(Boolean))).map(([k]) => k), text: rest };
}

/** "Without Swiggy and Zomato", "किराने के बिना": what to leave out, and the words without it. */
function withoutIn(text: string, heard: string, now: Date, cats: CategoryHint[]): { text: string; without?: string[] } {
  const [after, before] = [AFTER_IT.exec(text), BEFORE_IT.exec(text)];
  // Marathi joins it to the name: "स्विगीशिवाय".
  const joined = !after && !before && /([\u0900-\u097f]+)शिवाय(?= |$)/.exec(text);
  if (joined) return withoutIn(text.replace(joined[0], `${joined[1]} शिवाय`), heard, now, cats);
  const cue = after ?? before;
  if (!cue) return { text };
  const [left, right] = [text.slice(0, cue.index).trim(), text.slice(cue.index + cue[0].length).trim()];
  const part = pastIn(after ? right : left, now).rest;
  const budget = part.split(' ').filter((w) => budgetIn(w, cats));
  const names = namesIn(part, cats);
  const out = names.length ? names : budget.slice(after ? 0 : -1, after ? 1 : undefined);
  if (!out.length) return { text };
  const gone = new Set(out.flatMap((n) => part.split(' ').filter((w) => n.toLowerCase().split(' ').includes(w) || brandIn(w) === n)));
  const kept = (after ? right : left).split(' ').filter((w) => !gone.has(w));
  return { without: out.map((n) => theirs(n, heard)), text: join(after ? [left, ...kept] : [...kept, right]) };
}

/** Two things to put side by side, each as what it changes in the money they are asking about. */
type Pair = [Edit, Edit];
/** What a sentence says about which payments. */
type Said = {
  but: Edit; when: boolean; subject: boolean; pair?: Pair;
  /** Their words without the limits, and then without the days and the shops too: what nothing here has used yet. */
  text: string; left: string;
  /** "Did I spend more than 5,000?" The total answers it. */
  asksIf: boolean;
};
const spanOf = (p: Past): Edit => (p.span ? { period: 'this_month', span: p.span } : { period: p.period });

function moneyIn(heard: string, now: Date, cats: CategoryHint[]): Said {
  const t = join(wordsOf(heard));
  const limit = aboveIn(t);
  const asksIf = !!limit.above && ASKS_IF.test(t) && !EACH.test(t);
  const { hours, days, text } = hoursIn(limit.text);
  const rest = withoutIn(text, heard, now, cats);
  const past = pastIn(rest.text, now);
  const budgets = [...new Set(past.rest.split(' ').flatMap((w) => budgetIn(w, cats) ?? []))];
  const names = namesIn(past.rest, cats).filter((n) => brandIn(n) || n.split(' ').some(isThing)).map((n) => theirs(n, heard));
  const sides = THAN.test(t) || (OR.test(t) && (MORE.test(t) || LESS.test(t)));
  const pairOf = <T>(two: T[], edit: (x: T) => Edit): Pair | undefined => (two.length === 2 ? [edit(two[0]), edit(two[1])] : undefined);
  const pair = pairOf(days, (x) => ({ days: x })) ?? pairOf(hours, (time) => ({ time })) ?? (sides && !LAST_MONTH.test(t) ? pairOf(names, (n) => ({ budget: null, names: [n] })) ?? (names.length ? undefined : pairOf(budgets, (budget) => ({ budget }))) : undefined);
  return {
    text: rest.text, left: past.rest, asksIf, when: !!(past.period || past.span), subject: !!(budgets.length || names.length), pair,
    but: {
      ...((past.period || past.span) && spanOf(past)), ...(names.length ? { budget: null, names } : budgets.length && { budget: budgets[0] }),
      ...(rest.without && { without: rest.without }), ...(limit.above && !asksIf && { above: limit.above }), ...(hours.length === 1 && { time: hours[0] }), ...(days.length === 1 && { days: days[0] }),
    },
  };
}

/** What was said, on top of what the last screen was about. What they left out of food says nothing about shopping. */
const onTopOf = ({ but, subject }: Said, before: Money | undefined): Money =>
  edited(before ?? { period: 'this_month' }, but.without && before?.without && !subject ? { ...but, without: [...new Set([...before.without, ...but.without])].slice(0, 4) } : but);

/** Where it went: the budgets, and then the shops. One budget has only shops in it. */
const whereIn = (of: Money): Look[] => [...(of.budget || of.names ? [] : [{ as: 'split', of, by: 'budget' } as const]), { as: 'split', of, by: 'place' }];

/** A route about past spending, as the look that shows at least as much. */
function lookFor(route: AskRoute, about: Money = { period: 'this_month' }): Look[] {
  if (route.kind === 'top_category') return whereIn(about);
  if (route.kind !== 'spent' || route.names?.some(financeWord)) return [{ as: 'route', route }];
  const { period, span, categoryId, names } = route;
  const of: Money = { period, ...(span && { span }), ...(names ? { names } : categoryId && { budget: categoryId }) };
  return [names && names.length > 1 ? { as: 'split', of, by: 'place' } : { as: 'total', of }];
}
const isSpending = (r: AskRoute) => r.kind === 'spent' || r.kind === 'top_category';
/** Read when nothing firmer was: a guess at what is left, or at something to buy. */
const isVague = (r: AskRoute, t: string) => r.kind === 'unknown' || ((r.kind === 'category_left' || r.kind === 'left' || r.kind === 'today') && !LEFT.test(t)) || r.kind === 'biggest' || r.kind === 'price' || (r.kind === 'shop' && TIMES.test(t));

/** The month a comparison is about, when that is what they asked for. */
function comparedIn(t: string, of: Money, said: Said, kept: Money | undefined, now: Date): Money | undefined {
  const [why, unlike] = [WHY.test(t), MORE.test(t) || LESS.test(t)];
  const named = said.but.span ? monthsBack(of, now) : undefined;
  if (LAST_MONTH.test(t)) {
    // "Kis pe zyada gaya pichhle mahine" asks about that month, and "pichhle mahine se zyada" about this one.
    if (!(why || THIS_MONTH.test(t) || THAN.test(t) || /\b(more|less)\b/.test(t) || /(mahin\w*|महीन[\u0900-\u097f]*) (se|से) /.test(t))) return undefined;
    return edited(of, { period: 'this_month' });
  }
  if (!THAN.test(t) && !(why && unlike) && !(named && unlike && THAN_IT.test(t))) return undefined;
  if (named && THAN_IT.test(t)) return kept && monthsBack(kept, now) === named - 1 ? edited(of, { period: kept.period, ...(kept.span && { span: kept.span }) }) : named === 1 ? edited(of, { period: 'this_month' }) : undefined;
  return why || ((said.but.names?.length ?? 0) < 2 && (THIS_MONTH.test(t) || !said.when)) ? of : undefined;
}

/** How they want to see it. Empty when they didn't say. */
function waysIn(t: string, of: Money, said: Said, kept: Money | undefined, now: Date): Look[] {
  if (said.pair && !SPLIT.test(t) && !WHERE.test(t)) return [{ as: 'versus', of: edited(of, said.pair[0]), than: edited(of, said.pair[1]) }];
  const month = comparedIn(t, of, said, kept, now);
  if (month) {
    // A week or a day has no month before it, so what it is made of is the reason.
    return [monthsBack(month, now) === undefined ? { as: 'split', of: month, by: 'place' } : { as: 'versus', of: month, than: 'last_month' }];
  }
  // "December vs October": two times that don't follow each other.
  const other = said.when && THAN.test(t) ? pastIn(said.left, now) : undefined;
  const than = other && (other.period || other.span) && edited(of, spanOf(other));
  if (than && !sameMoney(of, than)) return [{ as: 'versus', of, than }];
  const by: By | undefined = BY_WEEKDAY.test(t) ? 'weekday' : BY_DAY.test(t) ? 'day' : BY_HOUR.test(t) ? 'hour' : BY_PLACE.test(t) ? 'place' : undefined;
  const list: Look[] = LIST.test(t) ? [{ as: 'list', of, order: LATEST.test(t.replace(LAST_MONTH, '').replace(/last (week|night)/g, '')) ? 'latest' : 'largest' }] : [];
  const sum: Look[] = SUM.test(t) ? [{ as: 'total', of }] : [];
  if (by) return [...sum, { as: 'split', of, by }, ...list];
  if (list.length) return list;
  const { names, above } = said.but;
  const narrow = !!(of.budget || of.names);
  if (WHERE.test(t) || SPLIT.test(t)) {
    if (narrow && HOW_MUCH.test(t)) return [{ as: 'total', of }, ...whereIn(of)];
    return [...sum, ...whereIn(of).slice(0, WHERE.test(t) ? 2 : 1)];
  }
  // "How much on Swiggy and Zomato?"
  if (names && !names.some(financeWord) && (HOW_MUCH.test(t) || TIMES.test(t)) && !LEFT.test(t)) return [names.length > 1 ? { as: 'split', of, by: 'place' } : { as: 'total', of }];
  if (TIMES.test(t)) return [{ as: 'total', of }];
  return above && !HOW_MUCH.test(t) ? [{ as: 'list', of, order: 'largest' }] : [];
}

const slicesOf = (x: Look): Money[] => (x.as === 'versus' && x.than !== 'last_month' ? [x.of, x.than] : 'of' in x && x.of ? [x.of] : []);
/** What the last screen showed of their spending. A total beside a split of the same money is part of that split. */
const looksOf = (last: Screen | undefined) => (last?.looks ?? []).filter((x, i, all) => {
  const next = all[i + 1];
  return x.as !== 'route' && x.as !== 'picked' && !(x.as === 'total' && next?.as === 'split' && sameMoney(x.of, next.of));
}) as Exclude<Look, { as: 'route' | 'picked' }>[];

/** The same looks at other payments. */
function again(last: Screen, of: Money, but: Edit, now: Date): Look[] {
  const looks = looksOf(last).map((look): Look => {
    if (look.as === 'versus') {
      const than = look.than === 'last_month' ? look.than : edited(look.than, but);
      const alone = than === 'last_month' ? monthsBack(of, now) === undefined : sameMoney(of, than);
      return alone ? { as: 'total', of, ...(look.show && { show: look.show }) } : { ...look, of, than };
    }
    return { ...look, of, ...(look.as === 'split' && look.by === 'budget' && (of.budget || of.names) && { by: 'place' as const }) } as Look;
  });
  return looks.filter((x, i) => looks.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i);
}

/** "Sab dikhao", "show everything": the same picture without its filters. */
const SHOW_ALL = /^(?:(?:and|aur|ok|now|ab|please|show|see|me|ani|और|अब|आणि|मुझे|मला|mujhe|mala) )*(?:it all|all|everything|sab(?: ?kuch)?|saara|sagl[aeo]|सब(?: ?कुछ)?|सारा|सगळ[\u0900-\u097f]*)(?: (?:of it|dikha\w*|dakhav\w*|batao|do|na|दिखा[\u0900-\u097f]*|दाखव[\u0900-\u097f]*|दो|बता[\u0900-\u097f]*))*$/;
const NO_FILTERS: Edit = { budget: null, names: null, without: null, above: null, days: null, time: null };

/** `sure` is true only when every word that carries meaning was used, so the picture can be drawn before anyone else is asked. */
export type Read = { screen: Screen; sure: boolean };
/** What to show for a question, read without a model. `last` is the screen it may be about. */
export function readScreen(said: string, last: Screen | undefined, { categories }: Budgets, now: Date): Read {
  const heard = digits(said);
  const t = join(wordsOf(heard));
  const before = looksOf(last)[0]?.of;
  const lead = last?.looks[0];
  // What `settle` calls the last question.
  const lastRoute: AskRoute | undefined = before ? { kind: 'spent', period: before.period, ...(before.span && { span: before.span }), ...(before.budget && { categoryId: before.budget }), ...(before.names && { names: before.names }) }
    : lead?.as === 'route' ? lead.route : undefined;
  if (before && SHOW_ALL.test(t)) return { screen: { looks: again(last!, edited(before, NO_FILTERS), NO_FILTERS, now) }, sure: true };
  const mine = moneyIn(heard, now, categories);
  const { but } = mine;
  const read = routesOffline(heard, categories);
  // Of two questions, `settle` would read the second one into both.
  const isWhole = (r: AskRoute) => read.length > 1 && r.kind === 'category_left' && LEFT.test(t);
  const routes = read.map((r) => (isWhole(r) ? r : settle(r, heard, lastRoute, now, categories)));
  const asksMoney = MONEY.test(t) || HOW_MUCH.test(t) || TIMES.test(t);
  // A whole question of its own starts afresh. "And", or half a question, goes on from the last one.
  const fresh = !AND.test(t) && (ALL.test(t) || (asksMoney && (mine.when || mine.subject)));
  const kept = fresh ? undefined : before;
  // "Get me the split of food" keeps the month and drops the weekends.
  const whole = mine.subject ? !AND.test(t) && (SPLIT.test(t) || LIST.test(t)) : ALL.test(t);
  const of = onTopOf(mine, whole ? kept && edited(kept, NO_FILTERS) : kept);
  const why = WHY.test(t);
  const changes = Object.keys(but).length > 0;
  const cued = asksMoney || kept || changes || mine.pair || SPLIT.test(t) || LIST.test(t);
  const ways = cued ? waysIn(mine.text, of, mine, kept, now) : [];

  const looks = (): Look[] => {
    const words = t.split(' ').length;
    // "And groceries?" could be for the shops, but not in the middle of a talk about spending.
    if (kept && routes[0].kind === 'shop' && AND.test(t) && mine.subject && words <= 3) return again(last!, of, but, now);
    const spending = routes.some(isSpending);
    if (!spending && !routes.every((r) => isVague(r, t))) {
      // "How much is left for food, and where did it go?"
      const leftAnd = routes.every((r) => r.kind === 'left' || r.kind === 'category_left') ? ways.filter((x) => x.as !== 'total') : [];
      return [...routes.flatMap((r) => lookFor(r)), ...leftAnd];
    }
    if (routes.some(isWhole) && spending) return routes.flatMap((r) => lookFor(r));
    const firm = routes.filter((r) => !isSpending(r) && !isVague(r, t)).map((route): Look => ({ as: 'route', route }));
    // Something they paid or planned comes first when they said it first.
    const beside = (x: Look[]) => (firm.length && routes[0] === (firm[0] as { route?: AskRoute }).route ? [...firm, ...x] : [...x, ...firm]);
    if (kept && TIMES.test(t) && !changes && words <= 5) return beside(again(last!, of, but, now));
    if (ways.length) return beside(ways);
    if (kept && why && words <= 3) return beside(waysIn(`${mine.text} more`, of, mine, kept, now));
    if (kept && (changes || spending) && words <= (AND.test(t) ? 8 : 6)) return beside(again(last!, of, but, now));
    if (mine.asksIf || ((but.without || but.above || but.days || but.time) && (spending || asksMoney || words <= 3))) return beside([{ as: 'total', of }]);
    // "How much on food this month?" asks what went. Only "left" asks what is left.
    if ((asksMoney || mine.when) && !LEFT.test(t) && routes.every((r) => r.kind === 'category_left')) return [{ as: 'total', of }];
    return routes.flatMap((r) => lookFor(r, of));
  };
  const counted = (x: Look): Look => (TIMES.test(t) && (x.as === 'total' || x.as === 'split' || x.as === 'versus') ? { ...x, show: 'times' } : x);
  const all = looks().map(counted);
  const screen = { looks: all.slice(0, MOST_LOOKS) };
  // After payments the model picked out, only a whole new question can be read.
  // And of two things side by side, only the first is carried on.
  const lost = last ? !fresh && (lead?.as === 'picked' || (lead?.as === 'versus' && lead.than !== 'last_month' && !screen.looks.some((x) => x.as === 'versus' && x.than !== 'last_month'))) : AND.test(t);
  return { screen, sure: all.length <= MOST_LOOKS && !lost && usedAll(heard, mine, screen.looks, categories, now) };
}

/** Words that change nothing about the answer. */
const GLUE = new RegExp(`^(${[
  'how|much|did|do|does|have|has|had|i|im|ive|we|my|me|our|us|the|a|an|this|that|it|its|is|was|were|are|be|been|on|at|to|for|from|in|of|with|by|so|far|just|only|please|tell|show|see|give|get|got|spen[dt]|spending|spends|expenses?|paid|pay|cost|costs|went|gone|go|goes|going|money|cash|amount|rupees?|rs|up|out|about|and|also|what|whats|hey|ok|okay|now|total|altogether|till|until|yet|s',
  'kitn[aei]|kya|hai|hain|h|ho|hu[aei]|hota|hoti|mera|mere|meri|maine|mene|main|mein|mai|me|mujhe|hum|humne|ne|ko|ka|ke|ki|pe|par|per|se|tak|liye|wal[aei]|tha|the|thi|gay[aei]|gya|jaa?t[aei]|kiy[ae]|kar|karke|kart[aei]|diy[aei]|lag[aei]|laga|ud[ai]\\w*|kharch\\w*|pais[ae]|rupay[ae]?|kul|aur|ab|bhai|yaar|wo|woh|ye|yeh|poora|pura|saar[aei]|batao|bata|bataiye|dikha\\w*|de|do|na|toh|to|bhi|hi|sirf|bas|is|iss|us',
  'kiti|zal[aei]|jhal[aei]|gel[aei]|kel[aei]|majh[aei]|mi|mala|aahe|ahe|aahet|var|madhe|sathi|ani|sang\\w*|dakhav\\w*|fakta?|hya',
  'कितन.*|क्या|है|हैं|हो|हुआ|हुई|हुए|मेर.*|मैंने|मैने|मैं|में|मे|मुझे|हम|हमने|ने|को|का|के|की|पर|पे|से|तक|लिए|वाल.*|था|थे|थी|गय.*|गए|गई|जात.*|किय.*|किए|दिय.*|दिए|लगा|लगे|लगी|उड.*|खर्च.*|पैस.*|रुप.*|और|अब|यह|ये|वो|पूरा|कुल|बता.*|दिखा.*|दो|भी|ही|तो|सिर्फ|बस',
  'किती|माझ.*|मी|मला|आम्ही|झाल.*|गेल.*|केल.*|दिल.*|लागल.*|आहे|आहेत|वर|वरचे|वरची|मध्ये|साठी|ला|ची|चा|चे|चं|च्या|आणि|एकूण|सांग.*|दाखव.*|तर|पण|हे|ते|तो|ती|होत.*|फक्त',
].join('|')})$`);
const ASKS = /\b(when|kab|kadhi)\b|कब|कधी/;

/** Whether the looks account for every word that isn't glue, and for every question in it. */
function usedAll(heard: string, said: Said, looks: Look[], cats: CategoryHint[], now: Date): boolean {
  const has = (f: (x: Look) => boolean) => looks.some(f);
  const versus = has((x) => x.as === 'versus');
  const money = looks.flatMap(slicesOf);
  const routes = looks.flatMap((x) => (x.as === 'route' ? [x.route] : []));
  const isRoute = (...kinds: AskRoute['kind'][]) => routes.some((r) => kinds.includes(r.kind));
  const split = (...by: By[]) => has((x) => x.as === 'split' && (!by.length || by.includes(x.by)));
  const listed = (order?: string) => has((x) => x.as === 'list' && (!order || x.order === order));
  // A greeting or a joke has nothing to get wrong. The rest of these are better answered by someone who understands.
  if (routes.some((r) => (r.kind === 'talk' && !['hi', 'thanks', 'joke', 'who'].includes(r.about)) || ['unknown', 'shop', 'price', 'move', 'quiet', 'did'].includes(r.kind))) return false;
  if (isRoute('about')) return looks.length === 1;
  if (isRoute('talk')) return looks.length === 1 && wordsOf(heard).length <= 4;

  const { but } = said;
  // Shops, a part of the day or a limit, and an answer that isn't about spending.
  if (!money.length && (but.without || but.above || but.days || but.time || said.pair)) return false;
  const plan = routes.find((r) => r.kind === 'plan');
  const log = routes.find((r) => r.kind === 'log');
  const monthly = isRoute('left', 'category_left', 'saved', 'money') && but.period === 'this_month' && !but.span;
  if (!money.length && said.when && !plan && !monthly && !isRoute('spent', 'biggest') && !(log && (but.period === 'today' || (but.period === 'yesterday' && log.yesterday))) && !(isRoute('today') && but.period === 'today')) return false;

  let rest = plan ? dayIn(heard, now).rest : said.left;
  // The other month of a comparison was read apart from the first.
  const other = pastIn(rest, now);
  if (versus && (other.period || other.span)) {
    const back = monthsBack(edited({ period: 'this_month' }, spanOf(other)), now);
    if (looks.some((x) => x.as === 'versus' && (x.than === 'last_month' ? back !== undefined && [0, 1].includes(back - monthsBack(x.of, now)!) : sameMoney(x.than, edited(x.of, spanOf(other)))))) rest = other.rest;
  }
  const names = money.flatMap((x) => [...(x.names ?? []), ...(x.without ?? [])]).concat(routes.flatMap((r) => ('names' in r && r.names) || ('name' in r && r.name ? [r.name] : [])));
  const budgets = [...money.flatMap((x) => x.budget ?? []), ...routes.flatMap((r) => ('categoryId' in r && r.categoryId) || [])];
  const isNamed = (w: string) => names.some((n) => (brandIn(w) === n || spelled(n).split(' ').some((x) => w === x || (x.length > 2 && w.startsWith(x)))) && (!!brandIn(n) || isThing(w))) || (!!financeWord(w) && names.includes(financeWord(w)!));
  const isBudget = (w: string) => { const id = guessCategory(w, cats); return !!id && budgets.includes(id) && (!!budgetIn(w, cats) || !!log || !!plan); };
  const most = split() || listed('largest') || isRoute('biggest');
  const USED: [RegExp, boolean][] = [
    [WHY, versus], [THAN, versus || said.asksIf], [WHERE, split()], [SPLIT, split()], [/^(wise|hisaa?b)$|नुसार$|^हिसाब$/, split()], [OR, versus],
    [/^(most|highest|sabse|sarvat)$|^(सबसे|सगळ्यात|सर्वात)$/, most], [MORE, versus || said.asksIf || (most && /most|sabse|sarvat|सबसे|सगळ्यात|सर्वात|zyaa?da|jaa?st|ज्यादा|जास्त/.test(said.text))], [LESS, versus],
    [/^(biggest|largest|top|bad[aei]|expensive|costliest)$|^(बड|मोठ)/, listed('largest') || isRoute('biggest')], [LATEST, listed('latest')],
    [/^(shops?|places?|apps?|merchants?|jagah|dukaa?no?|जगह|दुकान.*|ठिकाण.*|ऐप|ॲप)$/, split('place')], [/^(days?|dates?|daily|din|divas\w*|roz|दिन|दिवस.*|दिवश.*|रोज)$/, split('day')],
    [/^(hour|hourly|time|day|baje|ghante|samay|waqt|vel\w*|समय|वक्त|वेळ.*|घंटे|बजे)$/, split('hour')], [/^(weekdays?|week|day)$|^(वार|वारानुसार)$/, split('weekday')],
    [/^(which|kaun|kaunse|kaunsa|kis|kont\w*|कौन|किस|कोणत.*)$/, split() || listed()], [/^(payments?|transactions?|list|पेमेंट.*|व्यवहार)$/, listed() || has((x) => 'show' in x && !!x.show)],
    [/^(orders?|ordered|rides?|trips?|ऑर्डर)$/, money.length > 0], [/^(many|times|often|baar|bar|dafa|vela|बार|वेळा)$/, has((x) => 'show' in x && !!x.show)], [ALL, money.length > 0],
    [/^(more|than|\d+)$/, said.asksIf], [LEFT, isRoute('left', 'category_left')], [/^budget|बजट|बजेट/, isRoute('left', 'category_left')], [/^(today|aaj|आज)$/, isRoute('today')],
    [/^(goa|goal|trip|far|door|dur|गोवा|दूर|लक्ष्य|ध्येय|ट्रिप)$/, isRoute('goal')], [/^(saved?|bacha\w*|बचा.*|वाचव.*)$/, isRoute('saved')],
    [/^(balance|bank|account|card|credit|bill|due|क्रेडिट|बैंक|बँक.*|खात.*|कार्ड.*|बिल|बैलेंस|बॅलन्स)$/, isRoute('money')], [/^(next|debit|autopay|agla|agli|katega|when|kab|अगला|कब|कटेगा)$/, isRoute('next_debit')],
    [/^(₹?\d[\d.]*|can|afford|buy|sakt[aei]|sakta|le|hoon|hun|सकत.*|ले|हूं|gave|bought|khaya|liy[aei]|लिय.*)$/, !!plan || !!log],
  ];
  const item = plan?.item ?? log?.item ?? '';
  const fits = (w: string) => { if (w === 'का') return versus || !WHY.test(said.text); const rows = USED.filter(([r]) => r.test(w)); return rows.length ? rows.some(([, used]) => used) : GLUE.test(w) || isNamed(w) || isBudget(w) || spelled(item).split(' ').includes(w); };
  // "HDFC 82" may be a payment, or part of something they read out.
  if (log && !log.categoryId && !log.loose) return false;
  if (money.some((x) => x.without?.some((n) => !brandIn(n) && !wordsOf(n).some((w) => isThing(w) || budgetIn(w, cats))))) return false;
  if (!wordsOf(rest).every(fits)) return false;
  // "What did I buy?" and "how much, and how much on travel?" ask for more than one amount.
  const clauses = heard.split(/[?।;]+(?=\s|$)|,\s|\s(?:and|aur|और|आणि|ani)\s/i).map((x) => join(wordsOf(x))).filter((x) => [HOW_MUCH, WHERE, WHY, SPLIT, LIST, LEFT, ASKS].some((r) => r.test(x)));
  return clauses.length <= Math.max(1, looks.length);
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** A few words from the model, with no number of its own in them. */
const isTitle = (x: unknown): x is string => typeof x === 'string' && !!x.trim() && x.length <= 40 && /\p{L}/u.test(x) && !/[\p{N}₹@{}\r\n]/u.test(x.replace(/(?:person|health|payee)_\d+/g, ''));
/** Whether an object has these keys and no others. */
const only = (x: Record<string, unknown>, needed: string[], also: string[] = []) => needed.every((k) => x[k] !== undefined) && Object.keys(x).every((k) => needed.includes(k) || also.includes(k));
const same = (a: Span, b: Span) => a.from === b.from && a.to === b.to;
/** What each route has to hold, and what it may. */
const ROUTES: Record<AskRoute['kind'], [needed: string[], also?: string[]]> = {
  goal: [[]], left: [[]], saved: [[]], did: [[]], about: [[]], today: [[]], shop: [[]], unknown: [[]], category_left: [['categoryId']], plan: [['amount'], ['categoryId', 'item', 'on']], log: [['amount'], ['categoryId', 'item', 'yesterday', 'loose']],
  move: [['amount', 'from', 'to']], spent: [['period'], ['span', 'categoryId', 'names']], biggest: [['period'], ['span', 'categoryId']], money: [['of']], talk: [['about']], price: [['item'], ['categoryId']], quiet: [['about']], top_category: [[], ['all']], next_debit: [[], ['name']],
};

/**
 * A plan from outside, used only when every part of it is known and was really said, in this question or in the one it goes on
 * from. A name may also be one of `known`, which are places they paid: people misspell them, and so do microphones. The days are read again here, because only the phone knows its own clock. Routes still go through `settle`.
 */
export function checkScreen(value: unknown, heard: string, categories: CategoryHint[], last?: Screen, now = new Date(), known: string[] = []): Screen | undefined {
  if (!isObject(value) || !only(value, ['looks']) || !Array.isArray(value.looks) || !value.looks.length || value.looks.length > MOST_LOOKS) return undefined;
  const earlier = last?.looks.flatMap(slicesOf) ?? [];
  const words = wordsOf(heard);
  const past = pastIn(hoursIn(join(wordsOf(digits(heard)))).text, now);
  const isBudget = (id: unknown) => categories.some((c) => c.id === id);
  const isPeriod = (p: unknown): p is Period => typeof p === 'string' && p in planCopy['en-IN'].periods;
  const wasSaid = (n: string) => known.includes(n) || wordsOf(n).every((w) => words.some((h) => h === w || (/[\u0900-\u097f]{3}/.test(w) && h.startsWith(w)))) || words.some((w) => brandIn(w) === n) || earlier.some((x) => [...(x.names ?? []), ...(x.without ?? [])].includes(n));
  const areNames = (x: unknown): x is string[] => Array.isArray(x) && x.length > 0 && x.length <= 4 && x.every((n) => typeof n === 'string' && wordsOf(n).length > 0 && wasSaid(n));

  const money = (x: unknown, versus: boolean): Money | undefined => {
    if (!isObject(x) || !only(x, ['period'], ['span', 'budget', 'names', 'without', 'above', 'days', 'time']) || !isPeriod(x.period)) return undefined;
    const { period, budget, names, without, above, days, time: hour } = x;
    if ((days !== undefined && days !== 'weekdays' && days !== 'weekends') || (hour !== undefined && (hour === 'no_time' || !DAY_PARTS.includes(hour as Hour)))) return undefined;
    if ((budget !== undefined && !isBudget(budget)) || (without !== undefined && !areNames(without))) return undefined;
    if (names !== undefined && (!areNames(names) || names.some((n) => budgetIn(spelled(n), categories)))) return undefined;
    if (above !== undefined && !saidPrices(past.rest).includes(above as number) && !earlier.some((e) => e.above === above)) return undefined;
    const span = x.span as Span | undefined;
    const stretch = [past.span, pastIn(past.rest, now).span, ...earlier.map((e) => e.span)].find((s) => s && span && same(s, span));
    const time = past.span && !versus ? { period, span: past.span } : versus && stretch ? { period, span: stretch } : span && past.period ? { period: past.period } : stretch ? { period, span: stretch } : !span && { period };
    if (!time) return undefined;
    return { ...time, ...(budget !== undefined && { budget: budget as string }), ...(names !== undefined && { names: names as string[] }), ...(without !== undefined && { without: without as string[] }), ...(above !== undefined && { above: above as number }), ...(days !== undefined && { days: days as Days }), ...(hour !== undefined && { time: hour as Hour }) };
  };
  const route = (x: unknown): AskRoute | undefined => {
    if (!isObject(x) || typeof x.kind !== 'string' || !Object.hasOwn(ROUTES, x.kind)) return undefined;
    const [needed, also] = ROUTES[x.kind as AskRoute['kind']];
    if (!only(x, ['kind', ...needed], also) || ['categoryId', 'from', 'to'].some((k) => x[k] !== undefined && !isBudget(x[k]))) return undefined;
    if (x.amount !== undefined && !(Number.isInteger(x.amount) && (x.amount as number) > 0)) return undefined;
    if (x.period !== undefined && !isPeriod(x.period)) return undefined;
    return refused(x as AskRoute, heard) ? undefined : (x as AskRoute);
  };
  const look = (x: unknown): Look | undefined => {
    if (!isObject(x)) return undefined;
    if (x.as === 'route') { const r = only(x, ['as', 'route']) && route(x.route); return r ? { as: 'route', route: r } : undefined; }
    if (x.as === 'sum') {
      const of = x.of === undefined ? undefined : money(x.of, false);
      const sums = last?.looks.flatMap((l) => (l.as === 'sum' ? [l.sum] : [])) ?? [];
      if (!only(x, ['as', 'sum', 'title'], ['of', 'unit']) || (x.of !== undefined && !of) || typeof x.sum !== 'string' || !maySum(x.sum, digits(heard), sums) || !isTitle(x.title) || (x.unit !== undefined && x.unit !== 'number')) return undefined;
      return { as: 'sum', ...(of && { of }), sum: x.sum, title: x.title.trim(), ...(x.unit && { unit: 'number' as const }) };
    }
    const of = money(x.of, x.as === 'versus');
    if (!of) return undefined;
    if (x.show !== undefined && x.show !== 'times') return undefined;
    const show = x.show && { show: x.show as Show };
    if (x.as === 'total' && only(x, ['as', 'of'], ['show'])) {
      const kind = of.names?.length === 1 ? financeWord(of.names[0]) : undefined;
      return kind ? { as: 'route', route: { kind: 'spent', period: of.period, ...(of.span && { span: of.span }), names: [kind] } } : { as: 'total', of, ...show };
    }
    if (x.as === 'split' && only(x, ['as', 'of', 'by'], ['show']) && ['budget', 'place', 'day', 'weekday', 'hour'].includes(x.by as By)) return { as: 'split', of, by: x.by as By, ...show };
    if (x.as === 'list' && only(x, ['as', 'of', 'order']) && (x.order === 'largest' || x.order === 'latest')) return { as: 'list', of, order: x.order };
    if (x.as === 'versus' && only(x, ['as', 'of', 'than'], ['show'])) {
      const than = x.than === 'last_month' ? (monthsBack(of, now) === undefined ? undefined : x.than) : money(x.than, true);
      return than && (than === 'last_month' || !sameMoney(of, than)) ? { as: 'versus', of, than, ...show } : undefined;
    }
    return undefined;
  };
  const looks = value.looks.map(look);
  return looks.every((x) => x !== undefined) ? { looks } : undefined;
}
