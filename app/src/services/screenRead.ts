import type { AskRoute } from '../core/ask.ts';
import { MOST_LOOKS, monthsBack, type By, type Look, type Money, type Screen } from '../core/screen.ts';
import { financeWord, isThing } from '../core/things.ts';
import { planCopy, type Period } from '../i18n/plan.ts';
import { digits, pastIn, spelled, wordsOf, type Span } from '../core/when.ts';
import { brandIn } from '../core/where.ts';
import { budgetIn, namesIn, theirs } from './asked.ts';
import { saysPaid } from './paid.ts';
import { readAmount, saidPrices } from './parse.ts';
import { refused, routesOffline, settle } from './route.ts';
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
const BY_WEEKDAY = /(^| )वारा?नुसार|वार के हिसाब|\bweekends\b|\bweekdays?\b|\b(only|just|sirf|fakta?|har|every) weekends?\b|\bday of the week\b|(सिर्फ|फक्त|हर|दर) (वीकेंड|विकेंड|वीकएंड)|(वीकेंड|विकेंड) (vs|बनाम)/;
const BY_HOUR = /\bby (the )?(hour|time)\b|\bhour(ly| ?wise)\b|\b(ghante|time|samay) ke hisaa?b\b|(घंटे|समय|वक्त) के हिसाब|(तासा|वेळे)नुसार|\b(what|which|kis|kya|konti?y?a?) (time|samay|waqt|vel\w*)\b|\btime of (the )?day\b|\bkitne baje\b|\b(late|at) night\b|\braat (ko|mein|me|ke time)\b|\bratri\b|(किस|कोणत्या) (समय|वक्त|टाइम|वेळ)|कितने बजे|रात (को|में)|रात्री/;
const LIST = /\blist\b.*\b(spen\w+|expenses|kharch\w*)\b|\b(show|see|which|what|all|my|dikha\w*|kaun ?s[ei]|saa?re|dakhav\w*)\b.*\b(payments?|transactions?|orders)\b|\b(payments?|transactions?|orders)\b.*\b(dikha\w*|dakhav\w*|batao)\b|\b(top|biggest|largest|latest|recent|last) (\S+ )?(payments|transactions|spends|expenses|orders)\b|(कौन ?से|सारे|कोणत[ेी]|सगळ[ेी]) (पेमेंट|खर्च|व्यवहार)|(पेमेंट|व्यवहार|लेन ?देन).*(दिखा|दाखव|बता|सांग)/;
const ASKS_IF = /^(did|have|has|do|kya|क्या|काय)( |$)/;
const EACH = /\b(payments?|transactions?|orders)\b|पेमेंट/;
const PAYMENTS = /\b(payments?|transactions?|orders|spends|kharch\w*)\b|पेमेंट|खर्च/;
const LATEST = /\b(latest|recent|newest|last|naye|abhi)\b|हाल|नए|नये|ताज|नवीन|अलीकड/;
const LAST_MONTH = /\b(last|previous|prev|pichh?l[aei]|pichh?ley|gelya|magchya|magil) (month|mahin\w*)\b|पिछल[ाेी] (महीन|माह)[\u0900-\u097f]*|(मागच्या|मागील|गेल्या) महिन[\u0900-\u097f]*/;
const THIS_MONTH = /\b(this|is|iss|ya|hya) (month|mahin\w*)\b|(^| )(इस|या|ह्या) (महीन|महिन)/;
const WHY = /\bwhy\b|\b(kyu|kyun|kyon|kyo|ka?sa ?kay)\b|क्यो|क्यू|(^| )का( |$)|कशामुळे|वजह|कारण/;
const MORE = /\b(more|high(?:er)?|increas\w*|so much|zyaa?da|jyaa?da|jaa?st|itn[aei]|badh\w*|bad[hd]a|vadh\w*|evdh[aei])\b|ज्यादा|जास्त|इतन|बढ|वाढ|एवढ|इतक/;
const LESS = /\b(less|lower|kam|kami|decreas\w*|ghat\w*)\b|(^| )कमी?( |$)|घट/;
const THAN = /\b(than|compar\w*|versus|vs|muka?ble|tulnet?|peksha|difference|fark|changed?|badl[aei])\b|तुलन|मुकाबल|पेक्षा|फर्क|फरक|बदल/;
/** "Than November" names the month to hold it against, and "in November" the one they mean. */
const THAN_IT = /\b(than|vs|versus|with|to|se|peksha)\b|(^| )से( |$)|पेक्षा/;
const ALL = /\b(total|overall|altogether|everything|sab kuch|sab|kul|sagla|sagle|all my spending)\b|(^| )(कुल|सब|सबकुछ|एकूण|सगळ[ेंा]|सगळं)( |$)/;
const LEFT = /\b(left|remaining|bach[aie]|baki|baaki|url[aei])\b|बच(ा|े|ी)( |$)|बाकी|उरल|शिल्लक/;
const AND = /^(and|aur|also|or|what about|ani|और|आणि|ani|फिर|मग)( |$)/;

const AFTER_IT = /\b(?:without|except(?: for)?|excluding|other than|apart from|leaving out|not counting)\b/;
const BEFORE_IT = /(?:^| )(?:(?:ke|ka) (?:bina|bagair|alawa|alaava|siva\w*)|(?:ko )?(?:chhod|chod|hata|nikal)(?: ?ke| ?kar| ?kr)?|shivaa?y|sodun|vaglun|kadhun|(?:के|का) (?:बिना|बगैर|अलावा|सिवा[\u0900-\u097f]*)|(?:को )?(?:छोड|हटा|निकाल)(?: ?के| ?कर)|शिवाय|सोडून|वगळून|काढून)(?= |$)/;
/** Where a threshold ends, for the words before it: "500 se upar", "पाचशेच्या वर". */
const OVER_IT = /(?: ?(?:se|च्या|से) (?:upar|uper|zyaa?da|jyaa?da|bad[ae]|ऊपर|ज्यादा|बड[ेी])| ?(?:chya|च्या) (?:var|वर[\u0900-\u097f]*)| ?(?:peksha|पेक्षा) (?:jaa?st|moth[ey]|जास्त|मोठ[\u0900-\u097f]*)|(?:च्या|पेक्षा) (?:वर|जास्त|मोठ)[\u0900-\u097f]*| or more)(?= |$)/;
const OVER = /\b(?:above|over|more than|greater than|bigger than|larger than)(?= )/;

type Cut = { text: string };
const join = (words: string[]) => words.join(' ').trim();

/** "Payments above 500": the amount, and the words without it. */
function aboveIn(text: string): Cut & { above?: number } {
  const [after, before] = [OVER.exec(text), OVER_IT.exec(text)];
  if (after) {
    const words = text.slice(after.index + after[0].length).trim().split(' ');
    for (const n of [4, 3, 2, 1]) if (n <= words.length && readAmount(join(words.slice(0, n))) && /[\d\p{L}]/u.test(words[n - 1])) {
      const least = [1, 2, 3, 4].find((k) => readAmount(join(words.slice(0, k))) === readAmount(join(words.slice(0, n))))!;
      return { above: readAmount(join(words.slice(0, n))), text: join([text.slice(0, after.index).trim(), ...words.slice(least)]) };
    }
  }
  if (before) {
    const words = text.slice(0, before.index).trim().split(' ');
    for (const n of [4, 3, 2, 1]) if (n <= words.length && readAmount(join(words.slice(-n)))) {
      const amount = readAmount(join(words.slice(-n)));
      const least = [1, 2, 3, 4].find((k) => readAmount(join(words.slice(-k))) === amount)!;
      return { above: amount, text: join([...words.slice(0, -least), text.slice(before.index + before[0].length).trim()]) };
    }
  }
  return { text };
}

/** "Without Swiggy and Zomato", "किराने के बिना": what to leave out, and the words without it. */
function withoutIn(text: string, heard: string, now: Date, cats: CategoryHint[]): Cut & { without?: string[] } {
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

/** What a sentence says about which payments. Left out is left unsaid, so that a follow-up can keep it. */
type Said = Partial<Money> & { text: string; when: boolean; subject: boolean; /** "Did I spend more than 5,000?" The total answers it. */ asksIf: boolean };
function moneyIn(heard: string, now: Date, cats: CategoryHint[]): Said {
  const t = join(wordsOf(heard));
  const limit = aboveIn(t);
  const asksIf = !!limit.above && ASKS_IF.test(t) && !EACH.test(t);
  const over = asksIf ? { text: limit.text } : limit;
  const rest = withoutIn(over.text, heard, now, cats);
  // "Weekends" is a way to look, and not the last one.
  const past = pastIn(BY_WEEKDAY.test(rest.text) ? rest.text.replace(/\S*(weekend|weekday|वीकेंड|विकेंड|वीकएंड)\S*/g, ' ') : rest.text, now);
  const budget = budgetIn(past.rest, cats);
  const names = namesIn(past.rest, cats).filter((n) => brandIn(n) || n.split(' ').some(isThing)).map((n) => theirs(n, heard));
  return {
    text: rest.text, asksIf, when: !!(past.period || past.span), subject: !!(budget || names.length),
    ...(past.period && { period: past.period }), ...(past.span && { period: 'this_month', span: past.span }),
    ...(names.length ? { names } : budget && { budget }), ...(rest.without && { without: rest.without }), ...(over.above && { above: over.above }),
  };
}

/** What was said, on top of what the last screen was about. */
function onTopOf(said: Said, before: Money | undefined): Money {
  const { period, span, budget, names, without, above } = said;
  const time = said.when || !before ? { period: period ?? 'this_month', ...(span && { span }) } : { period: before.period, ...(before.span && { span: before.span }) };
  const about = said.subject || !before ? { ...(budget && { budget }), ...(names && { names }) } : { ...(before.budget && { budget: before.budget }), ...(before.names && { names: before.names }) };
  // What they left out of food says nothing about shopping.
  const out = [...new Set([...((!said.subject && before?.without) || []), ...(without ?? [])])].slice(0, 4);
  const over = above ?? before?.above;
  return { ...time, ...about, ...(out.length && { without: out }), ...(over && { above: over }) };
}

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
const isVague = (r: AskRoute, t: string) => r.kind === 'unknown' || ((r.kind === 'category_left' || r.kind === 'left' || r.kind === 'today') && !LEFT.test(t)) || r.kind === 'biggest' || r.kind === 'price';

/** The month a comparison is about, when that is what they asked for. */
function comparedIn(t: string, of: Money, said: Said, kept: Money | undefined, now: Date): Money | undefined {
  const [why, unlike] = [WHY.test(t), MORE.test(t) || LESS.test(t)];
  const named = said.span && monthsBack(of, now);
  if (LAST_MONTH.test(t)) {
    // "Kis pe zyada gaya pichhle mahine" asks about that month, and "pichhle mahine se zyada" about this one.
    if (!(why || THIS_MONTH.test(t) || THAN.test(t) || /\b(more|less)\b/.test(t) || /(mahin\w*|महीन[\u0900-\u097f]*) (se|से) /.test(t))) return undefined;
    return { ...of, period: 'this_month', span: undefined };
  }
  if (!THAN.test(t) && !(why && unlike) && !(named && unlike && THAN_IT.test(t))) return undefined;
  if (named && THAN_IT.test(t)) return kept && monthsBack(kept, now) === named - 1 ? { ...of, period: kept.period, span: kept.span } : named === 1 ? { ...of, period: 'this_month', span: undefined } : undefined;
  return why || ((said.names?.length ?? 0) < 2 && (THIS_MONTH.test(t) || !said.when)) ? of : undefined;
}

/** How they want to see it. Empty when they didn't say. */
function waysIn(t: string, of: Money, said: Said, kept: Money | undefined, now: Date): Look[] {
  const compared = comparedIn(t, of, said, kept, now);
  if (compared) {
    const { span, ...rest } = compared;
    const month: Money = { ...rest, ...(span && { span }) };
    // A week or a day has no month before it, so what it is made of is the reason.
    return [monthsBack(month, now) === undefined ? { as: 'split', of: month, by: 'place' } : { as: 'versus', of: month, than: 'last_month' }];
  }
  const by: By | undefined = BY_WEEKDAY.test(t) ? 'weekday' : BY_DAY.test(t) ? 'day' : BY_HOUR.test(t.replace(/last night/g, '')) ? 'hour' : BY_PLACE.test(t) ? 'place' : undefined;
  const list: Look[] = LIST.test(t) ? [{ as: 'list', of, order: LATEST.test(t.replace(LAST_MONTH, '').replace(/last (week|night)/g, '')) ? 'latest' : 'largest' }] : [];
  const sum: Look[] = SUM.test(t) ? [{ as: 'total', of }] : [];
  if (by) return [...sum, { as: 'split', of, by }, ...list];
  if (list.length) return list;
  const narrow = !!(of.budget || of.names);
  if (WHERE.test(t) || SPLIT.test(t)) {
    if (narrow && HOW_MUCH.test(t)) return [{ as: 'total', of }, ...whereIn(of)];
    return [...sum, ...whereIn(of).slice(0, WHERE.test(t) ? 2 : 1)];
  }
  // "How much on Swiggy and Zomato?"
  if (said.names && !said.names.some(financeWord) && HOW_MUCH.test(t) && !LEFT.test(t)) return [said.names.length > 1 ? { as: 'split', of, by: 'place' } : { as: 'total', of }];
  return said.above && !HOW_MUCH.test(t) ? [{ as: 'list', of, order: 'largest' }] : [];
}

/** The same looks at other payments. */
function again(last: Screen, of: Money): Look[] {
  const look = last.looks.find((x) => x.as !== 'route');
  if (!look) return [];
  const month = !of.span && (of.period === 'this_month' || of.period === 'last_month');
  if (look.as === 'versus' && !month) return [{ as: 'total', of }];
  return [{ ...look, of, ...(look.as === 'split' && look.by === 'budget' && (of.budget || of.names) && { by: 'place' as const }) } as Look];
}

/** What to show for a question, read without a model. `last` is the screen it may be about. */
export function readScreen(said: string, last: Screen | undefined, { categories }: Budgets, now: Date): Screen {
  const heard = digits(said);
  const t = join(wordsOf(heard));
  const seen = last?.looks.find((x) => x.as !== 'route');
  const before = seen?.of;
  const lead = last?.looks[0];
  // What `settle` calls the last question.
  const lastRoute: AskRoute | undefined = before ? { kind: 'spent', period: before.period, ...(before.span && { span: before.span }), ...(before.budget && { categoryId: before.budget }), ...(before.names && { names: before.names }) }
    : lead?.as === 'route' ? lead.route : undefined;
  const mine = moneyIn(heard, now, categories);
  // "Payments above 500" has an amount, and nothing was paid or planned.
  const isLimit = (r: AskRoute) => (r.kind === 'log' || r.kind === 'plan') && r.amount === mine.above && PAYMENTS.test(t) && !saysPaid(heard);
  const read = routesOffline(heard, categories);
  // Of two questions, `settle` would read the second one into both.
  const isWhole = (r: AskRoute) => read.length > 1 && r.kind === 'category_left' && LEFT.test(t);
  const routes = read.map((r) => isWhole(r) ? r : settle(isLimit(r) ? { kind: 'unknown' } : r, heard, lastRoute, now, categories));
  const asksMoney = MONEY.test(t) || HOW_MUCH.test(t);
  // A whole question of its own starts afresh. "And", or half a question, goes on from the last one.
  const fresh = !AND.test(t) && (ALL.test(t) || (asksMoney && (mine.when || mine.subject)));
  const kept = fresh ? undefined : before;
  const of = onTopOf(mine, ALL.test(t) && !mine.subject ? kept && { period: kept.period, ...(kept.span && { span: kept.span }) } : kept);
  const why = WHY.test(t);
  const cued = asksMoney || kept || mine.subject || mine.when || SPLIT.test(t) || LIST.test(t) || mine.above || mine.without;
  const ways = cued ? waysIn(mine.text, of, mine, kept, now) : [];
  const changes = mine.when || mine.subject || !!mine.above || !!mine.without;

  const looks = (): Look[] => {
    // "And groceries?" could be for the shops, but not in the middle of a talk about spending.
    if (kept && routes[0].kind === 'shop' && AND.test(t) && mine.subject && t.split(' ').length <= 3) return again(last!, of);
    const spending = routes.some(isSpending);
    if (!spending && !routes.every((r) => isVague(r, t))) {
      // "How much is left for food, and where did it go?"
      const leftAnd = routes.every((r) => r.kind === 'left' || r.kind === 'category_left') ? ways.filter((x) => x.as !== 'total') : [];
      return [...routes.flatMap((r) => lookFor(r)), ...leftAnd];
    }
    if (routes.some(isWhole) && routes.some(isSpending)) return routes.flatMap((r) => lookFor(r));
    const firm = routes.filter((r) => !isSpending(r) && !isVague(r, t)).map((route): Look => ({ as: 'route', route }));
    // Something they paid or planned comes first when they said it first.
    const beside = (x: Look[]) => (firm.length && routes[0] === (firm[0] as { route?: AskRoute }).route ? [...firm, ...x] : [...x, ...firm]);
    if (ways.length) return beside(ways);
    if (kept && why && t.split(' ').length <= 3) return beside(waysIn(`${mine.text} more`, of, mine, kept, now));
    if (kept && (changes || spending) && t.split(' ').length <= (AND.test(t) ? 8 : 6)) return beside(again(last!, of));
    if (mine.asksIf || ((mine.without || mine.above) && (spending || asksMoney))) return beside([{ as: 'total', of }]);
    return routes.flatMap((r) => lookFor(r, of));
  };
  return { looks: looks().slice(0, MOST_LOOKS) };
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** Whether an object has these keys and no others. */
const only = (x: Record<string, unknown>, needed: string[], also: string[] = []) => needed.every((k) => x[k] !== undefined) && Object.keys(x).every((k) => needed.includes(k) || also.includes(k));
const same = (a: Span, b: Span) => a.from === b.from && a.to === b.to;
/** What each route has to hold, and what it may. */
const ROUTES: Record<AskRoute['kind'], [needed: string[], also?: string[]]> = {
  goal: [[]], left: [[]], saved: [[]], did: [[]], today: [[]], shop: [[]], unknown: [[]], category_left: [['categoryId']], plan: [['amount'], ['categoryId', 'item', 'on']], log: [['amount'], ['categoryId', 'item', 'yesterday', 'loose']],
  move: [['amount', 'from', 'to']], spent: [['period'], ['span', 'categoryId', 'names']], biggest: [['period'], ['span', 'categoryId']], money: [['of']], talk: [['about']], price: [['item'], ['categoryId']], quiet: [['about']], top_category: [[], ['all']], next_debit: [[], ['name']],
};

/**
 * A plan from outside, used only when every part of it is known and was really said, in this question or in the one it goes on
 * from. The days are read again here, because only the phone knows its own clock. Routes still go through `settle`.
 */
export function checkScreen(value: unknown, heard: string, categories: CategoryHint[], last?: Screen, now = new Date()): Screen | undefined {
  if (!isObject(value) || !only(value, ['looks']) || !Array.isArray(value.looks) || !value.looks.length || value.looks.length > MOST_LOOKS) return undefined;
  const earlier = last?.looks.flatMap((x) => (x.as === 'route' ? [] : [x.of])) ?? [];
  const words = wordsOf(heard);
  const past = pastIn(digits(heard), now);
  const isBudget = (id: unknown) => categories.some((c) => c.id === id);
  const isPeriod = (p: unknown): p is Period => typeof p === 'string' && p in planCopy['en-IN'].periods;
  const wasSaid = (n: string) => wordsOf(n).every((w) => words.some((h) => h === w || (/[\u0900-\u097f]{3}/.test(w) && h.startsWith(w)))) || words.some((w) => brandIn(w) === n) || earlier.some((x) => [...(x.names ?? []), ...(x.without ?? [])].includes(n));
  const areNames = (x: unknown): x is string[] => Array.isArray(x) && x.length > 0 && x.length <= 4 && x.every((n) => typeof n === 'string' && wordsOf(n).length > 0 && wasSaid(n));

  const money = (x: unknown, versus: boolean): Money | undefined => {
    if (!isObject(x) || !only(x, ['period'], ['span', 'budget', 'names', 'without', 'above']) || !isPeriod(x.period)) return undefined;
    const { period, budget, names, without, above } = x;
    if ((budget !== undefined && !isBudget(budget)) || (without !== undefined && !areNames(without))) return undefined;
    if (names !== undefined && (!areNames(names) || names.some((n) => budgetIn(spelled(n), categories)))) return undefined;
    if (above !== undefined && !saidPrices(past.rest).includes(above as number) && !earlier.some((e) => e.above === above)) return undefined;
    const span = x.span as Span | undefined;
    const known = [past.span, ...earlier.map((e) => e.span)].find((s) => s && span && same(s, span));
    const time = past.span && !versus ? { period, span: past.span } : span && past.period ? { period: past.period } : known ? { period, span: known } : !span && { period };
    if (!time) return undefined;
    return { ...time, ...(budget !== undefined && { budget: budget as string }), ...(names !== undefined && { names: names as string[] }), ...(without !== undefined && { without: without as string[] }), ...(above !== undefined && { above: above as number }) };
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
    const of = money(x.of, x.as === 'versus');
    if (!of) return undefined;
    if (x.as === 'total' && only(x, ['as', 'of'])) {
      const kind = of.names?.length === 1 ? financeWord(of.names[0]) : undefined;
      return kind ? { as: 'route', route: { kind: 'spent', period: of.period, ...(of.span && { span: of.span }), names: [kind] } } : { as: 'total', of };
    }
    if (x.as === 'split' && only(x, ['as', 'of', 'by']) && ['budget', 'place', 'day', 'weekday', 'hour'].includes(x.by as By)) return { as: 'split', of, by: x.by as By };
    if (x.as === 'list' && only(x, ['as', 'of', 'order']) && (x.order === 'largest' || x.order === 'latest')) return { as: 'list', of, order: x.order };
    if (x.as === 'versus' && only(x, ['as', 'of', 'than']) && x.than === 'last_month' && monthsBack(of, now) !== undefined) return { as: 'versus', of, than: 'last_month' };
    return undefined;
  };
  const looks = value.looks.map(look);
  return looks.every((x) => x !== undefined) ? { looks } : undefined;
}
