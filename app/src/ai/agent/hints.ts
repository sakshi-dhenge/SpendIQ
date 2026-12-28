import { bookOf } from '../../core/book.ts';
import { hasGoal } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import type { Look, Money, Screen } from '../../core/screen.ts';
import { dayIn, digits, spelled } from '../../core/when.ts';
import { setsAside } from '../../services/paid.ts';
import { ASKS, isLimit } from './payments.ts';
import { onlyReads, phoneReads, type Read } from './phone.ts';
import { look, type LookArgs } from './tools/look.ts';
import { status, type StatusArgs } from './tools/status.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import { placeSaid } from './which.ts';
import type { World } from './context.ts';
import { brandIn } from '../../core/where.ts';

/**
 * What the answer will probably rest on, looked up before the model is asked, so that most questions need it once. A hint only
 * saves a round: the model may look at anything else, and nothing is drawn because of a hint alone.
 */

const SAVE = /\bsav(?:e|ing|ings)\b|\btips?\b|\badvice\b|\bcut\b|\breduce\b|\bspend less\b|\bwast\w*|\bwrong\b|\bchange\b|\bhabits?\b|\bbacha\w*|\bkam (?:kar|ho)|\bvacha?v\w*|बचा|बचत|कम (?:कर|हो)|वाचव|कमी|फ़?िजूल|सल्ला|सलाह|बदल/i;
const FREE = /\bsurplus\b|\bextra\b|\bcarry\b|\bleft ?over\b|\bspare\b|\blying\b|\benough\b|\bafford\b|\bbroke\b|\blast (?:me )?till?\b|\bpay ?day\b|\bsalary\b|\bbalance\b|\bin (?:the|my) bank\b|\bcan i (?:buy|get|spend|take)\b|\bshould i (?:buy|get)\b|\bshort\b|\bworr\w*|\b(?:kharid|khareed|le) (?:sakt[aei]|lu|loon|lun)\b|\bpagar\b|\binvest\w*|\bfd\b|\bsip\b|सैलरी|पगार|तनख्वाह|बैंक|बँक|खरीद|ख़रीद|ले सकत|घेऊ शक|परवड|पुरेल|पुरतील|चलेग|निवेश|गुंतव|एफ ?डी|एसआईपी/i;
const NEXT = /\bplan\b|\bmonth ?end\b|\bend of (?:the |every )?month\b|\bmahin\w* ke (?:aa?khir|end)\b|महीने के (?:आखिर|आख़िर|अंत|अन्त)|महिन्याच्या (?:शेवट|अखेर)|\balways\b|\bbroke\b|\bnext month\b|\bagl[ea] mahin\w*|\bpudh\w* mahin\w*|अगले महीन|पुढ(?:च्या|ील) महिन|प्लान|प्लॅन|नियोजन|\b(?:january|february|march|april|may|june|july|august|september|october|november|december) (?:plan|budget)\b/i;
/** They want the month laid out, and not only something to save on. */
const PLAN = /\bplan\b|\bmonth ?end\b|\bend of (?:the |every )?month\b|\bmahin\w* ke (?:aa?khir|end)\b|महीने के (?:आखिर|आख़िर|अंत|अन्त)|महिन्याच्या (?:शेवट|अखेर)|\balways\b|\bbroke\b|\bbudget\b|प्लान|प्लॅन|नियोजन|पुर[ेत]ल|पुरतील|चलेग/i;
/** A month laid out with its limits, which the app draws. */
export const asksPlan = (heard: string) => NEXT.test(heard) && /\bplan\b|\bbudgets?\b|प्लान|प्लॅन|नियोजन|बजट|बजेट/i.test(heard);
const REPEATS = /\bsubscri\w*|\bcancel\b|\bauto ?pay\b|\bmandates?\b|\bevery month\b|सब्सक्रि|सबस्क्रि|\bband kar|बंद कर/i;
const BILLS = /\bbills?\b|\bdue\b|\bemis?\b|\bloans?\b|\bkist\b|ईएमआई|ईएमआय|किस्त|हप्त|लोन|कर्ज|बिल/i;
const CARD = /\bcard\b|\bminimum\b|\bcredit\b|कार्ड/i;
const WHICH = /\bwhich\b|\bkaun ?s[aei]\b|\bkons[aei]\b|\bkont[aei]\w*|\bbest\b|कौन ?स|कोणत/i;
const PUT = /\binvest\w*|\bfd\b|\bsip\b|\blying\b|निवेश|गुंतव|एफ ?डी|एसआईपी/i;
const GOAL = /\bgoals?\b|\btarget\b|लक्ष्य|ध्येय/i;
const BUDGET = /\bbudgets?\b|\bover ?spen\w*|\blimits?\b|बजट|बजेट/i;
const WHY = /\bwhy\b|\bcostlier\b|\bmore than (?:last|usual|before)\b|\btoo much\b|\bcompar\w*|\bincreas\w*|\bvs\b|\bkyu+n?\b|\bky[ou]n\b|क्यों|तुलना|(?<!सब)से ज़?्यादा|(?<!सब)से ज्यादा|पेक्षा जास्त/i;
const SPENT = /\bspen[dt]\w*|\bkharch\w*|\bgay[aei]\b|खर्च|गय[ाे]|गेल[ेा]/i;
const DELIVERY = /\bdeliver\w*|\bfood (?:orders?|apps?)\b|\bordering\b|डिली?व्?ह?री|डिलिव्हरी|ऑर्डर/i;
const TIME = /\btime of (?:the )?day\b|\bwhat time\b|\bwhich hour\b|\bkis (?:samay|time|waqt)\b|किस (?:समय|वक़?्त)|कोणत्या वेळ/i;
/** "How much can I save": what is there already is part of it. */
const CAN_SAVE = /\bhow much (?:can|could) (?:i|we) save\b|\bkitn[aei] (?:\w+ ){0,2}bach|कितन.*बच|\bkiti\b.*\bvach|किती.*वाचव/i;
/** Rates, prices and offers of today, which nothing on the phone can answer. */
const PUBLIC = /\b(?:interest|fd|rd|repo|loans?|gold|silver|ppf|epf|nps|petrol|diesel|inflation|market)\b.*\b(?:rates?|prices?|returns?)\b|\brates? (?:of|on|for|now|today|right now)\b|\b(?:good|best|current|latest|today'?s) (?:\w+ ){0,2}(?:rates?|prices?|offers?)\b|\boffers? (?:on|for|at|from|now|today)\b|(?:ब्याज|व्याज)\s*दर|(?:सोने|गोल्ड|एफ ?डी)\S* .*(?:दर|भाव|रेट)|\b(?:rate|bhav|offer) (?:kya|kitna|kiti|kay)\b/i;
/** Looking for something to buy. The shops or a page answer it, and what is in the bank doesn't. */
const BUY = /\bcheap(?:est|er)\b|\bbest price\b|\blowest price\b|\bwhere (?:can|do|should|to) (?:i |we )?(?:get|buy|find)\b|\bsabse sast\w*|सबसे सस्त|सर्वात स्वस्त|कहाँ (?:से )?(?:मिल|ख़?रीद)|कुठे (?:मिळ|स्वस्त)/i;
const OWN = /\b(?:my|mine|mera|meri|mere|majh\w*)\b|मेर[ाेी]|माझ/i;
/** "How could I spend less on this?": the phone has an answer of its own when nobody else can give one. */
export const spendsLess = (heard: string) => /\bspend less\b|\bsave more\b|\bkharch\w* .*\bkam\b|खर्च .*कम/i.test(heard);
const LOAN = /\bemis?\b|\bloans?\b|\binstal?lments?\b|ईएमआई|ईएमआय|लोन|कर्ज|किस्त|हप्त/i;
const CHANGES = ['log', 'move', 'quiet', 'shop', 'price', 'did'];
const LONGEST_PLAN = 16;
const SMALL = /\b(?:tiny|small|little|chh?ot[aeiy]\w*)\b.*\b(?:payments?|upi|spends?|kharch\w*|amounts?)\b|छोटे.*(?:पेमेंट|खर्च)|(?:छोट|लहान|किरकोळ).*(?:पेमेंट|खर्च)/i;
const ODD = /\bdouble\b|\btwice\b|\bduplicate\b|\bodd\b|\bstrange\b|\bunusual\b|\bsuspicious\b|\bdo baar\b|\bdon ?da\b|दो बार|डबल|दोनदा|गड़बड़|विचित्र|अजीब/i;
/** Money to keep for bad days is counted in months of their own spending. */
const CUSHION = /\bemergency\b|\brainy day\b|\bcushion\b|आपातकाल|आपत्काल|इमरजेंसी|इमर्जन्सी|मुश्किल वक़?्त/i;
const MOST = 4;

const matches = (name: string, brand: string) => name.toLowerCase().includes(brand.toLowerCase());
/** An amount to put by is no purchase. */
const KEEPS = /\bsav(?:e|ing)\b|\bbacha\w*|\bvacha?v\w*|बचा|बचत|वाचव/i;
const planIn = ({ looks }: Screen, heard: string) => (looks.length === 1 && looks[0].as === 'route' && looks[0].route.kind === 'plan' && !LOAN.test(heard) && !KEEPS.test(heard) && !isLimit(heard) ? looks[0] : undefined);
/** "I want to spend 3000 on a concert on the 31st" asks for nothing but the plan, and the phone has all of it. */
export const plansOne = (screen: Screen, heard: string, now: Date): boolean =>
  !!planIn(screen, heard) && !ASKS.test(heard) && heard.trim().split(/\s+/).length <= LONGEST_PLAN && saidPrices(dayIn(digits(heard), now).rest).length === 1;

export const readStatus = (of: StatusArgs['of'], place?: string): Read => { const args = { of, ...(place && { place }) }; return { name: 'status', args, run: (ctx) => status.run(args as never, ctx) }; };
const seen = (args: LookArgs): Read => ({ name: 'look', args, run: (ctx) => look.run(args as never, ctx) });

/** Looks that name only what they have really paid or budgeted. "Over" is not a shop. */
export function trusted({ looks }: Screen, l: World): boolean {
  const known = (of?: Money) => [...(of?.names ?? []), ...(of?.without ?? [])].every((n) => !('near' in placeSaid(n, l)));
  return looks.every((x) => (x.as === 'route' ? !('names' in x.route && x.route.names) || known({ period: 'this_month', names: x.route.names }) : known('of' in x ? x.of : undefined) && (x.as !== 'versus' || x.than === 'last_month' || known(x.than))));
}
/** "Rapid" is Rapido to everybody, on the picture too. */
export function named({ looks }: Screen, l: World): Screen {
  const right = <T extends Money>(of: T): T => (of.names ? { ...of, names: of.names.map((n) => { const f = placeSaid(n, l); return 'name' in f ? f.name : n; }) } : of);
  return { looks: looks.map((x) => (x.as === 'versus' ? { ...x, of: right(x.of), ...(x.than !== 'last_month' && { than: right(x.than) }) } : 'of' in x && x.of ? { ...x, of: right(x.of) } : x) as Look) };
}
const BOTH = /\bboth\b|\ball together\b|\btogether\b|\bcombined\b|\bdono\b|\bdonhi\b|\bmila ?kar\b|दोनों|मिलाकर|दोन्ही|मिळून/i;
/** "How much is that together?" is about the last two they asked for, and says neither. */
export function together(heard: string, before: Look[]): Read | undefined {
  if (!BOTH.test(heard) || saidPrices(heard).length) return;
  const asked = before.flatMap((x) => (x.as === 'total' && x.of.names?.length === 1 ? [x.of] : [])).slice(-2);
  const [a, b] = asked;
  return b && a.names![0] !== b.names![0] && a.period === b.period && !a.span && !b.span ? seen({ as: 'total', period: b.period, names: [a.names![0], b.names![0]] }) : undefined;
}
const spending = (x: Look) => x.as === 'total' || x.as === 'split' || x.as === 'versus' || x.as === 'list' || x.as === 'months';

/** `screen` is the phone's own reading, `sure` or not. */
export function hintsFor(heard: string, screen: Screen, sure: boolean, l: World, now: Date): Read[] {
  const t = `${heard} ${spelled(heard)}`;
  if (PUBLIC.test(t) && !OWN.test(t) && !saidPrices(heard).some((n) => n >= 100)) return [];
  if (BUY.test(t) && !sure) return [];
  // Something to do that wasn't read for sure is the model's to do, and looking around first only slows it.
  if (!sure && screen.looks.some((x) => x.as === 'route' && CHANGES.includes(x.route.kind))) return [];
  const plan = !setsAside(heard) && planIn(screen, heard);
  const goal = hasGoal(l.goal) && (GOAL.test(t) || PUT.test(t) || l.goal.name.toLowerCase().split(/\s+/).some((w) => w.length > 2 && !/^(?:trip|the|for|new)$/.test(w) && heard.toLowerCase().includes(w)));
  const delivery = [...new Set(bookOf(l.spends).rows.flatMap((e) => (e.kind === 'food_app' && e.paid ? [e.name] : [])))].slice(0, 4);
  const time = TIME.test(t);
  const looks = trusted(screen, l) && !time ? screen.looks.filter(spending) : [];
  // Of an unsure reading, what is only read can still help.
  const about = screen.looks.filter((x) => x.as === 'route' && ['money', 'goal', 'next_debit'].includes(x.route.kind));
  const mine = sure ? phoneReads(screen, heard) : phoneReads({ looks: [...looks.slice(0, 2), ...about] }, heard).filter(onlyReads);
  const of = looks.flatMap((x) => ('of' in x && x.of ? [x.of] : []))[0];
  const budget = of?.budget ?? (of?.names ? undefined : guessCategory(heard, l.categories) ?? (/किरा[नण]/.test(heard) ? l.categories.find((c) => c.id === 'groceries')?.id : undefined));
  const brand = looks.length || time ? undefined : brandIn(heard);
  const shop = brand && bookOf(l.spends).rows.some((e) => e.paid && matches(e.name, brand)) ? brand : undefined;
  // Both say what could change, each with sums of its own, so only one of them is read.
  const month = NEXT.test(t) && (PLAN.test(t) || !SAVE.test(t));
  const compares = WHY.test(t) && !month && !screen.looks.some((x) => x.as === 'versus');
  const all: (Read | false)[] = [
    ...(plan ? phoneReads({ looks: [plan] }, heard) : []), ...mine,
    DELIVERY.test(t) && !of?.names && delivery.length > 0 && seen({ as: 'total', period: 'this_month', names: delivery }),
    time && seen({ as: 'split', period: 'this_month', by: 'hour' }),
    !!shop && !(CARD.test(t) && WHICH.test(t)) && seen({ as: 'total', period: 'this_month', names: [shop] }),
    !looks.length && !shop && !time && !!budget && seen({ as: 'total', period: 'this_month', budget }),
    !looks.length && !shop && !time && !budget && !compares && SPENT.test(t) && seen({ as: 'split', period: 'this_month', by: 'budget' }),
    SMALL.test(t) && readStatus('small'),
    ODD.test(t) && seen({ as: 'odd', period: 'this_month' }),
    CUSHION.test(t) && seen({ as: 'months', period: 'this_month' }),
    month && readStatus('next_month'),
    BUDGET.test(t) && readStatus('left'),
    REPEATS.test(t) && (!shop || running(l.spends, now, l.choices).some((u) => matches(u.merchant, shop))) && seen({ as: 'repeats', period: 'this_month' }),
    goal && readStatus('goal'),
    compares && seen({ as: 'versus', period: 'this_month', ...(budget && { budget }), ...(of?.names && { names: of.names }) }),
    CARD.test(t) && (WHICH.test(t) ? readStatus('which_card', brandIn(heard)) : readStatus('card')),
    (FREE.test(t) || CAN_SAVE.test(t)) && readStatus('free'),
    SAVE.test(t) && !month && readStatus('ways'),
    BILLS.test(t) && !CARD.test(t) && readStatus('bills'),
  ];
  const own = new Set(mine);
  const out = all.filter((x) => !!x).map((x) => (own.has(x) || x.name === 'do' ? x : { ...x, guess: true as const }));
  return out.filter((x, i) => out.findIndex((y) => JSON.stringify([y.name, y.args]) === JSON.stringify([x.name, x.args])) === i).slice(0, MOST);
}
