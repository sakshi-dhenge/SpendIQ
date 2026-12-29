import type { AheadPage, Bought, CabsPage, CoverPage, DecidePage, Fact, OrdersPage, Page, Recap, StoryPage, Thing, UnboughtPage } from '../../brain/recap/index.ts';
import { dayName, dueDay, longDate, monthName, onDate, rupees } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { mr as joined } from '../words.ts';

/** The month being told and the one before it. */
type In = { month: string; before: string; soFar: boolean; at: Date };
type AheadGoal = Extract<AheadPage['end'], { goal: string }>;
type Early = Extract<AheadPage['end'], { how: 'early' }>;

const en = {
  paper: (month: string) => `The ${month}`,
  sections: { story: 'The month so far', whole: 'The whole month', habit: 'The habit', unbought: 'Not bought', decide: 'Small ads', ahead: 'Where it leads' },
  edition: (soFar: boolean): string => (soFar ? 'So far' : 'The month'),
  from: (d: Date) => `1 to ${longDate(d, 'en-IN')} ${d.getFullYear()}`,
  on: (d: Date) => `${dayName(d, 'en-IN')}, ${longDate(d, 'en-IN')} ${d.getFullYear()}`,
  picture: 'File picture',
  weather: (over: number): string => (over ? 'Budget weather: some cloud' : 'Budget weather: fair'),
  budgets: (all: number, over: number) => (!over ? (all === 1 ? 'Your one budget is within its limit.' : `All ${small(all)} are within their limits.`) : `${Small(all - over)} of ${small(all)} ${all - over === 1 ? 'is within its limit' : 'are within their limits'}.`),

  payments: (n: number, total: number) => `${n} payment${n === 1 ? '' : 's'}, ${rupees(total)} in all`,

  bigBuy: { headphones: (m: string) => `${m} bought the headphones`, sunglasses: (m: string) => `${m} bought the sunglasses` },
  bigBill: (m: string) => `${m} paid one big bill`,
  explains: (p: StoryPage, x: In) => `${x.month} ${x.soFar ? 'is' : 'was'} ${rupees(p.less)} lower${x.soFar ? ' so far' : ''}, and one purchase explains it.`,
  paidAt: (b: Bought) => (b.item && b.item !== b.shop ? `${b.item}, from ${b.shop} on ${longDate(b.on, 'en-IN')}.` : `Paid at ${b.shop} on ${longDate(b.on, 'en-IN')}.`),
  thisExplains: (p: StoryPage, x: In) => `${x.month} ${x.soFar ? 'is' : 'was'} ${rupees(p.less)} lower${x.soFar ? ' so far' : ''}, and this explains it.`,

  lower: (n: number, x: In) => `${x.month} ${x.soFar ? 'is' : 'was'} ${rupees(n)} lower`,
  higher: (n: number, x: In) => `${x.month} ${x.soFar ? 'is' : 'was'} ${rupees(n)} higher`,
  against: (p: StoryPage, x: In) => `Against ${x.before}${x.soFar ? `, by the ${nth(p.till)}` : ''}. ${p.big.thing === 'headphones' || p.big.thing === 'sunglasses' ? `One pair of ${p.big.thing} explains it.` : 'One payment explains it.'}`,
  without: (p: StoryPage, x: In, fine: boolean) => `Against ${x.before} without ${p.big.thing === 'headphones' || p.big.thing === 'sunglasses' ? `its ${p.big.thing}` : 'that payment'}.${fine ? ' Still within every budget.' : ''}`,
  takeOut: (b: Bought) => (b.thing === 'headphones' || b.thing === 'sunglasses' ? `Take out the ${b.thing}` : 'Take out that payment'),
  putBack: (b: Bought): string => (b.thing === 'headphones' || b.thing === 'sunglasses' ? 'Put them back' : 'Put it back'),
  day: (n: number) => nth(n),
  regular: 'Regular payments are left out.',

  dinner: 'Dinner arrived by app',
  food: 'Food arrived by app',
  ordersLine: (p: OrdersPage) => (p.late === undefined ? `${Small(p.count)} orders.` : p.late === p.count ? `${Small(p.count)} orders, all after 8 pm.` : p.late ? `${Small(p.count)} orders, ${small(p.late)} after 8 pm.` : `${Small(p.count)} orders, none after 8 pm.`),
  after: 'After 8 pm',
  earlier: 'Before 8 pm',
  ordersText: (p: OrdersPage, x: In) => {
    const came = `They came to ${rupees(p.spent)}.`;
    if (!p.before?.count) return came;
    const [n, cost] = [p.count - p.before.count, p.spent - p.before.spent];
    const then = `${x.soFar ? `By this day in ${x.before}` : `In ${x.before}`}, ${small(p.before.count)} order${p.before.count === 1 ? '' : 's'} had cost ${rupees(p.before.spent)}.`;
    if (!cost) return `${came} ${then}`;
    const money = `${rupees(Math.abs(cost))} ${cost > 0 ? 'more' : 'less'}`;
    const orders = `${small(Math.abs(n))} ${n > 0 ? 'more' : 'fewer'} order${Math.abs(n) === 1 ? '' : 's'}`;
    return `${came} ${then} That is ${n ? `${orders}${n > 0 === cost > 0 ? ' and' : ', for'} ${money}` : `the same number, for ${money}`}.`;
  },
  cabs: (p: CabsPage) => `${Small(p.count)} cabs, ${small(p.metro.count)} metro rides`,
  cabsLine: 'The same city, two prices.',
  cab: 'By cab',
  metro: 'By metro',
  rides: (n: number) => (n === 1 ? 'One ride' : `${Small(n)} rides`),
  each: (n: number) => `About ${rupees(n)} a ride`,
  cabsText: (p: CabsPage) => `Taking the metro for ${small(p.swaps)} of the cab rides would keep about ${rupees(p.keeps)}.`,

  stays: { headphones: 'Headphones stay in the shop', sunglasses: 'Sunglasses stay in the shop', pizza: 'The pizza stays with the baker' },
  notThis: (item: string) => `${item}? Not this time`,
  left: 'Looked at, and left there',
  quiet: (days: number, x: In) => `No purchase was recorded on ${small(days)} days ${x.soFar ? 'this month' : `in ${x.month}`}. On each, you had said no to something.`,
  passed: (n: number, x: In) => `You said no to ${n === 1 ? 'one thing' : `${small(n)} things`} ${x.soFar ? 'this month' : `in ${x.month}`}.`,
  notWanted: 'Not wanted',
  /** There is room for a word or two. */
  ad: (item: string) => item.replace(/ order$/i, ''),
  refusals: (p: UnboughtPage, x: In) => `${Small(p.count)} refusal${p.count === 1 ? '' : 's'}${x.soFar ? ' so far' : ''}, ${rupees(p.amount)} in all.`,

  letGo: 'To let go',
  charge: (p: DecidePage) => `${p.charge.merchant}, ${rupees(p.charge.amount)}`,
  renews: (p: DecidePage) => `Renews ${dueDay(p.charge.inDays, p.charge.on, 'en-IN')}.${p.opened ? ` Last opened on ${longDate(p.opened, 'en-IN')}.` : ''}`,
  asking: 'Did you stop it?',
  kept: 'You are keeping it.',
  cancelled: 'You told us that you stopped it.',

  early: (e: Early) => `${place(e.goal)}, ${small(e.days)} days early`,
  onTrack: (e: AheadGoal) => `${place(e.goal)} is on its way`,
  leftFor: (n: number, x: In) => `${rupees(n)} left for ${x.month}`,
  likely: (e: AheadGoal, now: Date) => `Likely by ${far(e.on, now)}${e.how === 'early' ? ' now' : ''}.`,
  was: (e: Early) => `It was ${e.was.getMonth() === e.on.getMonth() ? `the ${nth(e.was.getDate())}` : longDate(e.was, 'en-IN')}, before your ${e.skips === 1 ? 'skip' : `${small(e.skips)} skips`}.`,
  fewer: (f: { count: number; keeps: number }) => `${Small(f.count)} fewer food orders a month would keep about ${rupees(f.keeps)}.`,
  end: (x: In) => `That was ${x.month}${x.soFar ? ', so far' : ''}.`,
};
export type PaperWords = typeof en;

const COUNTS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const small = (n: number) => COUNTS[n] ?? String(n);
const Small = (n: number) => { const w = small(n); return w[0].toUpperCase() + w.slice(1); };
const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
/** "Goa trip" is Goa in a headline. */
const place = (goal: string) => goal.replace(/ trip$/i, '') || goal;
const far = (d: Date, now: Date, lang: Lang = 'en-IN') => longDate(d, lang) + (+d - +now > 300 * 86_400_000 ? ` ${d.getFullYear()}` : '');

const HI = 'hi-IN';
const HI_COUNTS = ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस', 'ग्यारह', 'बारह'];
const hiN = (n: number) => HI_COUNTS[n] ?? String(n);
const HI_THING: Partial<Record<Thing, string>> = { headphones: 'हेडफ़ोन', sunglasses: 'चश्मा' };
const hiThing = (b: Bought) => (b.thing && HI_THING[b.thing]) || 'वह पेमेंट';
const hi: PaperWords = {
  paper: (m) => m,
  sections: { story: 'महीना, अब तक', whole: 'पूरा महीना', habit: 'आदत', unbought: 'जो नहीं लिया', decide: 'छोटे विज्ञापन', ahead: 'आगे क्या' },
  edition: (soFar) => (soFar ? 'अब तक' : 'पूरा महीना'),
  from: (d) => `1 से ${longDate(d, HI)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, HI)}, ${longDate(d, HI)} ${d.getFullYear()}`,
  picture: 'फ़ाइल फ़ोटो',
  weather: (over) => (over ? 'बजट का मौसम: थोड़े बादल' : 'बजट का मौसम: साफ़'),
  budgets: (all, over) => (over ? `${hiN(all)} में से ${hiN(all - over)} सीमा के अंदर ${all - over === 1 ? 'है' : 'हैं'}।` : all === 1 ? 'आपका एक बजट सीमा के अंदर है।' : `सभी ${hiN(all)} सीमा के अंदर हैं।`),
  payments: (n, total) => `${n} पेमेंट, कुल ${rupees(total)}`,

  bigBuy: { headphones: (m) => `${m} ने हेडफ़ोन ख़रीदे`, sunglasses: (m) => `${m} ने धूप का चश्मा ख़रीदा` },
  bigBill: (m) => `${m} का एक बड़ा बिल`,
  explains: (p, x) => `${x.month} ${x.soFar ? `अब तक ${rupees(p.less)} कम है` : `${rupees(p.less)} कम रहा`}, और वजह है एक ख़रीदारी।`,
  paidAt: (b) => (b.item && b.item !== b.shop ? `${b.item}, ${onDate(b.on, HI)} ${b.shop} से।` : `${onDate(b.on, HI)} ${b.shop} पर पेमेंट।`),
  thisExplains: (p, x) => `${x.month} ${x.soFar ? `अब तक ${rupees(p.less)} कम है` : `${rupees(p.less)} कम रहा`}, और वजह यही है।`,

  lower: (n, x) => `${x.month} में ${rupees(n)} कम ख़र्च`,
  higher: (n, x) => `${x.month} में ${rupees(n)} ज़्यादा ख़र्च`,
  against: (p, x) => `${x.soFar ? `${p.till} तारीख़ तक, ` : ''}${x.before} के मुक़ाबले। वजह है ${p.big.thing && HI_THING[p.big.thing] ? `एक ${HI_THING[p.big.thing]}` : 'एक पेमेंट'}।`,
  without: (p, x, fine) => `${hiThing(p.big)} हटाकर, ${x.before} के मुक़ाबले।${fine ? ' फिर भी हर बजट के अंदर।' : ''}`,
  takeOut: (b) => `${hiThing(b)} हटाकर देखें`,
  putBack: () => 'वापस जोड़ें',
  day: (n) => `${n} तारीख़`,
  regular: 'हर महीने के तय पेमेंट इसमें नहीं हैं।',

  dinner: 'डिनर ऐप से आया',
  food: 'खाना ऐप से आया',
  ordersLine: (p) => `${hiN(p.count)} ऑर्डर${p.late === undefined ? '' : p.late === p.count ? ', सब रात 8 के बाद' : p.late ? `, ${hiN(p.late)} रात 8 के बाद` : ', रात 8 के बाद एक भी नहीं'}।`,
  after: 'रात 8 के बाद',
  earlier: 'रात 8 से पहले',
  ordersText: (p, x) => {
    const came = `कुल ${rupees(p.spent)} लगे।`;
    if (!p.before?.count) return came;
    const [n, cost] = [p.count - p.before.count, p.spent - p.before.spent];
    const then = `${x.before} में ${x.soFar ? 'इस दिन तक ' : ''}${hiN(p.before.count)} ऑर्डर ${rupees(p.before.spent)} ${p.before.count === 1 ? 'का था' : 'के थे'}।`;
    if (!cost) return `${came} ${then}`;
    const [orders, money] = [`${hiN(Math.abs(n))} ऑर्डर`, rupees(Math.abs(cost))];
    const [more, less] = ['ज़्यादा', 'कम'];
    const end = !n ? `ऑर्डर उतने ही, पर ${money} ${cost > 0 ? more : less}` : n > 0 === cost > 0 ? `${orders} और ${money} ${cost > 0 ? more : less}` : `${orders} ${n > 0 ? more : less}, पर ${money} ${cost > 0 ? more : less}`;
    return `${came} ${then} यानी ${end}।`;
  },
  cabs: (p) => `${hiN(p.count)} बार कैब, ${hiN(p.metro.count)} बार मेट्रो`,
  cabsLine: 'शहर एक, किराए दो।',
  cab: 'कैब से',
  metro: 'मेट्रो से',
  rides: (n) => `${hiN(n)} बार`,
  each: (n) => `हर बार क़रीब ${rupees(n)}`,
  cabsText: (p) => `${hiN(p.swaps)} बार कैब की जगह मेट्रो लें, तो क़रीब ${rupees(p.keeps)} बचेंगे।`,

  stays: { headphones: 'हेडफ़ोन दुकान में ही रहे', sunglasses: 'चश्मा दुकान में ही रहा', pizza: 'पिज़्ज़ा दुकान में ही रहा' },
  notThis: (item) => `${item}? इस बार नहीं`,
  left: 'देखा, और वहीं छोड़ दिया',
  quiet: (days, x) => `${x.soFar ? 'इस महीने' : `${x.month} में`} ${hiN(days)} दिन कोई ख़रीदारी दर्ज नहीं हुई। उनमें से हर दिन आपने किसी चीज़ को ना कहा था।`,
  passed: (n, x) => `${x.soFar ? 'इस महीने' : `${x.month} में`} आपने ${n === 1 ? 'एक चीज़' : `${hiN(n)} चीज़ों`} को ना कहा।`,
  notWanted: 'नहीं चाहिए',
  ad: (item) => item.replace(/ order$/i, ''),
  refusals: (p, x) => `${x.soFar ? 'अब तक ' : ''}${hiN(p.count)} बार ना, कुल ${rupees(p.amount)}।`,

  letGo: 'छोड़ दें?',
  charge: (p) => `${p.charge.merchant}, ${rupees(p.charge.amount)}`,
  renews: (p) => `${dueDay(p.charge.inDays, p.charge.on, HI)} रिन्यू होगा।${p.opened ? ` आख़िरी बार ${onDate(p.opened, HI)} खोला था।` : ''}`,
  asking: 'क्या आपने इसे बंद कर दिया?',
  kept: 'यह चालू रहेगा।',
  cancelled: 'आपने बताया कि यह बंद हो गया।',

  early: (e) => `${place(e.goal)}, ${hiN(e.days)} दिन पहले`,
  onTrack: (e) => `${place(e.goal)} की राह सही है`,
  leftFor: (n, x) => `${x.month} के लिए ${rupees(n)} बाकी`,
  likely: (e, now) => `${e.how === 'early' ? 'अब ' : ''}${far(e.on, now, HI)} तक हो सकता है।`,
  was: (e) => `${e.skips === 1 ? 'एक चीज़' : `${hiN(e.skips)} चीज़ें`} छोड़ने से पहले तारीख़ ${longDate(e.was, HI)} थी।`,
  fewer: (f) => `महीने में ${hiN(f.count)} फ़ूड ऑर्डर कम करें, तो क़रीब ${rupees(f.keeps)} बचेंगे।`,
  end: (x) => `यह था ${x.month}${x.soFar ? ', अब तक' : ''}।`,
};

const MR = 'mr-IN';
const MR_COUNTS = ['शून्य', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ', 'दहा', 'अकरा', 'बारा'];
const mrN = (n: number) => MR_COUNTS[n] ?? String(n);
const MR_THING: Partial<Record<Thing, string>> = { headphones: 'हेडफोन', sunglasses: 'गॉगल' };
const mrThing = (b: Bought) => (b.thing && MR_THING[b.thing]) || 'ते पेमेंट';
const mrOrders = (n: number) => `${mrN(n)} ${n === 1 ? 'ऑर्डर' : 'ऑर्डर्स'}`;
const mr: PaperWords = {
  paper: (m) => m,
  sections: { story: 'महिना, आतापर्यंत', whole: 'पूर्ण महिना', habit: 'सवय', unbought: 'जे घेतलं नाही', decide: 'छोट्या जाहिराती', ahead: 'पुढे काय' },
  edition: (soFar) => (soFar ? 'आतापर्यंत' : 'पूर्ण महिना'),
  from: (d) => `1 ते ${longDate(d, MR)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, MR)}, ${longDate(d, MR)} ${d.getFullYear()}`,
  picture: 'संग्रहित छायाचित्र',
  weather: (over) => (over ? 'बजेटचं हवामान: थोडे ढग' : 'बजेटचं हवामान: स्वच्छ'),
  budgets: (all, over) => (over ? `${mrN(all)} पैकी ${mrN(all - over)} मर्यादेत ${all - over === 1 ? 'आहे' : 'आहेत'}.` : all === 1 ? 'तुमचं एक बजेट मर्यादेत आहे.' : `सगळी ${mrN(all)} मर्यादेत आहेत.`),
  payments: (n, total) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}, एकूण ${rupees(total)}`,

  bigBuy: { headphones: (m) => `${joined(m, 'ने')} हेडफोन घेतले`, sunglasses: (m) => `${joined(m, 'ने')} गॉगल घेतला` },
  bigBill: (m) => `${joined(m, 'चं')} एक मोठं बिल`,
  explains: (p, x) => `${x.month} ${x.soFar ? `आतापर्यंत ${rupees(p.less)} कमी आहे` : `${rupees(p.less)} कमी होता`}, आणि कारण एकच खरेदी.`,
  paidAt: (b) => (b.item && b.item !== b.shop ? `${b.item}, ${onDate(b.on, MR)} ${joined(b.shop, 'मधून')}.` : `${onDate(b.on, MR)} ${joined(b.shop, 'ला')} पेमेंट.`),
  thisExplains: (p, x) => `${x.month} ${x.soFar ? `आतापर्यंत ${rupees(p.less)} कमी आहे` : `${rupees(p.less)} कमी होता`}, आणि कारण हेच.`,

  lower: (n, x) => `${joined(x.month, 'मध्ये')} ${rupees(n)} कमी खर्च`,
  higher: (n, x) => `${joined(x.month, 'मध्ये')} ${rupees(n)} जास्त खर्च`,
  against: (p, x) => `${x.soFar ? `${p.till} तारखेपर्यंत, ` : ''}${joined(x.before, 'च्या')} तुलनेत. कारण ${p.big.thing && MR_THING[p.big.thing] ? `एक ${MR_THING[p.big.thing]}` : 'एक पेमेंट'}.`,
  without: (p, x, fine) => `${mrThing(p.big)} वगळून, ${joined(x.before, 'च्या')} तुलनेत.${fine ? ' तरीही प्रत्येक बजेटच्या आत.' : ''}`,
  takeOut: (b) => `${mrThing(b)} वगळून बघा`,
  putBack: () => 'परत जोडा',
  day: (n) => `${n} तारीख`,
  regular: 'दर महिन्याची ठरलेली पेमेंट्स यात नाहीत.',

  dinner: 'रात्रीचं जेवण ॲपवरून आलं',
  food: 'खाणं ॲपवरून आलं',
  ordersLine: (p) => `${mrOrders(p.count)}${p.late === undefined ? '' : p.late === p.count ? ', सगळ्या रात्री 8 नंतर' : p.late ? `, ${mrN(p.late)} रात्री 8 नंतर` : ', रात्री 8 नंतर एकही नाही'}.`,
  after: 'रात्री 8 नंतर',
  earlier: 'रात्री 8 च्या आधी',
  ordersText: (p, x) => {
    const came = `एकूण ${rupees(p.spent)} लागले.`;
    if (!p.before?.count) return came;
    const [n, cost] = [p.count - p.before.count, p.spent - p.before.spent];
    const then = `${joined(x.before, 'मध्ये')} ${x.soFar ? 'या दिवसापर्यंत ' : ''}${mrOrders(p.before.count)} ${rupees(p.before.spent)} ${p.before.count === 1 ? 'ची होती' : 'च्या होत्या'}.`;
    if (!cost) return `${came} ${then}`;
    const [orders, money] = [mrOrders(Math.abs(n)), rupees(Math.abs(cost))];
    const [more, less] = ['जास्त', 'कमी'];
    const end = !n ? `ऑर्डर्स तेवढ्याच, पण ${money} ${cost > 0 ? more : less}` : n > 0 === cost > 0 ? `${orders} आणि ${money} ${cost > 0 ? more : less}` : `${orders} ${n > 0 ? more : less}, पण ${money} ${cost > 0 ? more : less}`;
    return `${came} ${then} म्हणजे ${end}.`;
  },
  cabs: (p) => `${mrN(p.count)} वेळा कॅब, ${mrN(p.metro.count)} वेळा मेट्रो`,
  cabsLine: 'शहर एक, भाडी दोन.',
  cab: 'कॅबने',
  metro: 'मेट्रोने',
  rides: (n) => `${mrN(n)} वेळा`,
  each: (n) => `दर वेळी सुमारे ${rupees(n)}`,
  cabsText: (p) => `${mrN(p.swaps)} वेळा कॅबऐवजी मेट्रोने गेलात, तर सुमारे ${rupees(p.keeps)} वाचतील.`,

  stays: { headphones: 'हेडफोन दुकानातच राहिले', sunglasses: 'गॉगल दुकानातच राहिला', pizza: 'पिझ्झा दुकानातच राहिला' },
  notThis: (item) => `${item}? या वेळी नाही`,
  left: 'पाहिलं, आणि तिथेच सोडलं',
  quiet: (days, x) => `${x.soFar ? 'या महिन्यात' : joined(x.month, 'मध्ये')} ${mrN(days)} दिवस एकही खरेदी नोंदली गेली नाही. त्या प्रत्येक दिवशी तुम्ही कशाला तरी नाही म्हटलं होतं.`,
  passed: (n, x) => `${x.soFar ? 'या महिन्यात' : joined(x.month, 'मध्ये')} तुम्ही ${n === 1 ? 'एका गोष्टीला' : `${mrN(n)} गोष्टींना`} नाही म्हटलं.`,
  notWanted: 'नको आहे',
  ad: (item) => item.replace(/ order$/i, ''),
  refusals: (p, x) => `${x.soFar ? 'आतापर्यंत ' : ''}${mrN(p.count)} वेळा नाही, एकूण ${rupees(p.amount)}.`,

  letGo: 'सोडायचं का?',
  charge: (p) => `${p.charge.merchant}, ${rupees(p.charge.amount)}`,
  renews: (p) => `${dueDay(p.charge.inDays, p.charge.on, MR)} रिन्यू होईल.${p.opened ? ` शेवटचं ${onDate(p.opened, MR)} उघडलं होतं.` : ''}`,
  asking: 'तुम्ही हे बंद केलं का?',
  kept: 'हे चालू राहील.',
  cancelled: 'हे बंद केल्याचं तुम्ही सांगितलं.',

  early: (e) => `${place(e.goal)}, ${mrN(e.days)} दिवस आधी`,
  onTrack: (e) => `${place(e.goal)} मार्गावर आहे`,
  leftFor: (n, x) => `${joined(x.month, 'साठी')} ${rupees(n)} बाकी`,
  likely: (e, now) => `${e.how === 'early' ? 'आता ' : ''}${joined(far(e.on, now, MR), 'पर्यंत')} शक्य आहे.`,
  was: (e) => `${e.skips === 1 ? 'एक गोष्ट' : `${mrN(e.skips)} गोष्टी`} सोडण्याआधी तारीख ${longDate(e.was, MR)} होती.`,
  fewer: (f) => `महिन्यात ${mrN(f.count)} फूड ऑर्डर्स कमी केल्या, तर सुमारे ${rupees(f.keeps)} वाचतील.`,
  end: (x) => `हा होता ${x.month}${x.soFar ? ', आतापर्यंत' : ''}.`,
};

export const paperCopy: Record<Lang, PaperWords> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };

export const insideOf = (r: Recap, lang: Lang): In => ({ month: monthName(r.at, lang), before: monthName(new Date(r.at.getFullYear(), r.at.getMonth() - 1, 1), lang), soFar: r.soFar, at: r.at });
/** All of them within their limits, as the cover said. */
export const isFine = (r: Recap) => { const [first] = r.pages; return first.is === 'cover' && !!first.budgets && !first.budgets.over.length; };

type Told = { title: string; lines: string[] };
const goalLines = (p: AheadPage, t: PaperWords, x: In, now: Date): Told => {
  const { end, fewer } = p;
  const more = fewer ? [t.fewer(fewer)] : [];
  if (end.how === 'left') return { title: t.leftFor(end.left, x), lines: more };
  return { title: end.how === 'early' ? t.early(end) : t.onTrack(end), lines: [t.likely(end, now), ...(end.how === 'early' ? [t.was(end)] : []), ...more] };
};
const isDinner = (p: OrdersPage) => (p.late ?? 0) * 2 > p.count;

/** What a page says, in the order it is read. The drawing takes its words from here too, so Listen reads what is on the page. */
export function told(p: Page, r: Recap, lang: Lang, now = r.at): Told {
  const [t, x] = [paperCopy[lang], insideOf(r, lang)];
  switch (p.is) {
    case 'cover': return coverOf(p, r, lang, now);
    case 'story': return { title: t.lower(p.less, x), lines: [t.against(p, x)] };
    case 'habit': return p.of === 'orders' ? { title: isDinner(p) ? t.dinner : t.food, lines: [t.ordersLine(p), t.ordersText(p, x)] } : { title: t.cabs(p), lines: [t.cabsLine, t.cabsText(p)] };
    case 'unbought': {
      const { thing, item } = p.largest;
      const title = thing && thing in t.stays ? t.stays[thing as keyof typeof t.stays] : item ? t.notThis(item) : t.left;
      return { title, lines: [p.quiet.length ? t.quiet(p.quiet.length, x) : t.passed(p.count, x), t.refusals(p, x)] };
    }
    case 'decide': return { title: t.letGo, lines: [`${t.charge(p)}.`, t.renews(p)] };
    case 'ahead': return goalLines(p, t, x, now);
  }
}

/** The cover opens with the strongest fact. Only a purchase with its own picture is named in the headline. */
function coverOf({ lead }: CoverPage, r: Recap, lang: Lang, now: Date): Told {
  const [t, x] = [paperCopy[lang], insideOf(r, lang)];
  if (lead.is !== 'story') { const { title, lines } = told(lead, r, lang, now); return { title, lines: [lines[0]] }; }
  const { thing } = lead.big;
  if (thing && thing in t.bigBuy) return { title: t.bigBuy[thing as keyof typeof t.bigBuy](x.before), lines: [t.explains(lead, x)] };
  return { title: t.bigBill(x.before), lines: [t.paidAt(lead.big), t.thisExplains(lead, x)] };
}

/** The number drawn large when there is no picture for the fact. */
export function figureOf(f: Fact): string {
  switch (f.is) {
    case 'story': return rupees(f.big.amount);
    case 'habit': return f.of === 'orders' ? String(f.count) : rupees(f.spent);
    case 'unbought': return rupees(f.largest.amount);
    case 'decide': return rupees(f.charge.amount);
    case 'ahead': return f.end.how === 'left' ? rupees(f.end.left) : String(f.end.on.getDate());
  }
}

/** The same words as one text to be read aloud. */
export function saidOf(p: Page, r: Recap, lang: Lang, now?: Date): string {
  const t = paperCopy[lang];
  const { title, lines } = told(p, r, lang, now);
  const front = p.is === 'cover' ? [t.payments(p.count, p.total), ...(p.budgets ? [t.budgets(p.budgets.count, p.budgets.over.length)] : [])] : [];
  return [title, ...lines, ...front].map((x) => (/[.?!।]$/.test(x) ? x : `${x}${lang === 'hi-IN' ? '।' : '.'}`)).join(' ');
}
