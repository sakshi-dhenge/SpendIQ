import type { Lang } from '../../core/types.ts';
import { dueDay, longDate, onDate, rupees } from '../../core/format.ts';
import { mr } from '../words.ts';

/** A headline is a few short lines, set as large as they fit. Under it stand one or two plain sentences. */
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = (n: number) => NUMBER[n] ?? String(n);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Inside an English sentence, unless it is written in capitals. */
const low = (s: string) => (/^[A-Z][^A-Z]*$/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const EN = 'en-IN', HI = 'hi-IN', MR = 'mr-IN';

type Big = { item?: string; shop: string; amount: number; on: Date };
type Months = { now: string; before: string; soFar: boolean };

const en = {
  /** Small, by the picture: it is ours, and not of what they bought. */
  credit: 'File picture',
  /** The month in one line, on the cover. */
  all: (n: number, total: number) => [`${n} ${n === 1 ? 'payment' : 'payments'},`, `${rupees(total)} in all`],
  blame: ['Blame the', 'headphones'],
  blamed: (amount: number, less: number, m: Months) => `${m.before}’s pair cost ${rupees(amount)}. It’s why ${m.now} ${m.soFar ? 'is' : 'was'} ${rupees(less)} lower${m.soFar ? ' so far' : ''}.`,
  onePayment: ['One', 'payment'],
  paidOnce: (x: Big, less: number, m: Months) => `${x.item ? `${x.item}, ` : ''}${x.shop}, ${longDate(x.on, EN)}. It’s why ${m.now} ${m.soFar ? 'is' : 'was'} ${rupees(less)} lower${m.soFar ? ' so far' : ''}.`,
  more: 'more',
  without: (x: Big, m: Months) => `That is ${m.now} against ${m.before} without its ${rupees(x.amount)} payment${x.item ? ` for ${low(x.item)}` : ` to ${x.shop}`}.`,
  dinner: ['Dinner', 'by app'],
  food: ['Food', 'by app'],
  orders: (n: number, m: Months) => `${n} food orders in ${m.now}${m.soFar ? ' so far' : ''}.`,
  late: (n: number) => `${n} of them came after 8 pm.`,
  foodOrders: ['food', 'orders'],
  sum: (n: number) => `${rupees(n)} in all.`,
  /** On the cover, where another total already stands. */
  cameTo: (n: number, cabs: boolean) => `${cabs ? 'Cabs' : 'Food orders'} came to ${rupees(n)}.`,
  cabs: ['cab', 'rides'],
  metro: (n: number, spent: number) => `${n} metro ${n === 1 ? 'ride' : 'rides'} cost ${rupees(spent)}.`,
  saidNo: ['You', 'said', 'no.'],
  refused: (item: string | undefined, amount: number, on: Date, quiet: boolean) => (quiet ? `${item ? `${item}, ` : ''}${rupees(amount)}. You bought nothing at all that day, ${longDate(on, EN)}.` : `${item ? `${item}, ` : ''}${rupees(amount)}, ${onDate(on, EN)}.`),
  oneOf: (n: number) => `One of ${word(n)} things you passed on.`,
  passedOn: (n: number) => (n === 1 ? ['thing not', 'bought'] : ['things not', 'bought']),
  passedLine: (m: Months) => `You passed on ${m.soFar ? 'them so far' : 'them'} in ${m.now}.`,
  keep: ['Keep', 'it?'],
  keeping: ['You’re', 'keeping', 'it.'],
  stopped: ['You', 'stopped', 'it.'],
  renews: (what: string, amount: number, inDays: number, on: Date) => `${what} renews ${dueDay(inDays, on, EN)}: ${rupees(amount)}.`,
  opened: (on: Date) => `You last opened it ${onDate(on, EN)}.`,
  early: (days: number) => [word(days), days === 1 ? 'day early' : 'days early'],
  onTrack: ['on track'],
  arrives: (on: string, skips: number) => `Likely by ${on}, after ${word(skips)} ${skips === 1 ? 'skip' : 'skips'}.`,
  likely: (on: string) => `Likely by ${on}.`,
  left: ['left'],
  inBudgets: (month: string) => `In your budgets for ${month}.`,
  fewer: (n: number, keeps: number) => `${capital(word(n))} fewer food ${n === 1 ? 'order' : 'orders'} a month would keep about ${rupees(keeps)} more.`,
  points: {
    dinner: 'Dinner by app',
    food: 'Food by app',
    cabs: 'Cabs and the metro',
    left: (item: string | undefined) => (item ? `${item} you left` : 'What you passed on'),
    ahead: (goal: string, days: number) => `${goal}, ${word(days)} ${days === 1 ? 'day' : 'days'} early`,
  },
};
export type MagazineCopy = typeof en;

const hi: MagazineCopy = {
  credit: 'सांकेतिक तस्वीर',
  all: (n, total) => [`${n} पेमेंट,`, `कुल ${rupees(total)}`],
  blame: ['सारा दोष', 'हेडफ़ोन का'],
  blamed: (amount, less, m) => `${m.before} के हेडफ़ोन ${rupees(amount)} के थे। इसी वजह से ${m.now} ${m.soFar ? 'अब तक ' : ''}${rupees(less)} कम ${m.soFar ? 'है' : 'रहा'}।`,
  onePayment: ['बस एक', 'पेमेंट'],
  paidOnce: (x, less, m) => `${x.item ? `${x.item}, ` : ''}${x.shop}, ${longDate(x.on, HI)}। इसी वजह से ${m.now} ${m.soFar ? 'अब तक ' : ''}${rupees(less)} कम ${m.soFar ? 'है' : 'रहा'}।`,
  more: 'ज़्यादा',
  without: (x, m) => `${m.before} से ${rupees(x.amount)} का वह पेमेंट (${x.item ?? x.shop}) हटा दें, तो ${m.now} आगे है।`,
  dinner: ['डिनर', 'ऐप से'],
  food: ['खाना', 'ऐप से'],
  orders: (n, m) => `${m.now} में ${m.soFar ? 'अब तक ' : ''}${n} फ़ूड ऑर्डर।`,
  late: (n) => `इनमें से ${n} रात 8 बजे के बाद।`,
  foodOrders: ['फ़ूड', 'ऑर्डर'],
  sum: (n) => `कुल ${rupees(n)}।`,
  cameTo: (n, cabs) => `${cabs ? 'कैब' : 'फ़ूड ऑर्डर'} पर ${rupees(n)} लगे।`,
  cabs: ['बार', 'कैब'],
  metro: (n, spent) => `मेट्रो के ${n} सफ़र ${rupees(spent)} में हुए।`,
  saidNo: ['आपने', 'मना', 'किया।'],
  refused: (item, amount, on, quiet) => (quiet ? `${item ? `${item}, ` : ''}${rupees(amount)}। उस दिन, ${onDate(on, HI)}, आपने कुछ भी नहीं खरीदा।` : `${item ? `${item}, ` : ''}${rupees(amount)}, ${onDate(on, HI)}।`),
  oneOf: (n) => `आपने कुल ${n} चीज़ें छोड़ीं, यह उनमें से एक है।`,
  passedOn: () => ['बार मना', 'किया'],
  passedLine: (m) => `${m.now} में ${m.soFar ? 'अब तक ' : ''}आपने इतनी बार खरीदने से मना किया।`,
  keep: ['चालू', 'रखें?'],
  keeping: ['चालू', 'रहेगा।'],
  stopped: ['आपने', 'बंद', 'किया।'],
  renews: (what, amount, inDays, on) => `${what} के ${rupees(amount)} ${dueDay(inDays, on, HI)} जाएँगे।`,
  opened: (on) => `आपने इसे पिछली बार ${onDate(on, HI)} खोला था।`,
  early: (days) => [`${days} दिन`, 'पहले'],
  onTrack: ['सही चल', 'रहा है'],
  arrives: (on, skips) => `${skips} बार मना करने से, अब ${on} तक मुमकिन है।`,
  likely: (on) => `${on} तक मुमकिन है।`,
  left: ['बाकी'],
  inBudgets: (month) => `${month} के आपके बजट में।`,
  fewer: (n, keeps) => `महीने में ${n} फ़ूड ऑर्डर कम हों, तो करीब ${rupees(keeps)} और बचेंगे।`,
  points: { dinner: 'डिनर ऐप से', food: 'खाना ऐप से', cabs: 'कैब और मेट्रो', left: (item) => (item ? `${item} छोड़ा` : 'जो आपने नहीं खरीदा'), ahead: (goal, days) => `${goal}, ${days} दिन पहले` },
};

const mrCopy: MagazineCopy = {
  credit: 'प्रातिनिधिक चित्र',
  all: (n, total) => [`${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'},`, `एकूण ${rupees(total)}`],
  blame: ['सगळा दोष', 'हेडफोनचा'],
  blamed: (amount, less, m) => `${mr(m.before, 'मधले')} हेडफोन ${rupees(amount)} चे होते. म्हणूनच ${m.now} ${m.soFar ? 'आतापर्यंत ' : ''}${rupees(less)} ने कमी ${m.soFar ? 'आहे' : 'राहिला'}.`,
  onePayment: ['फक्त एक', 'पेमेंट'],
  paidOnce: (x, less, m) => `${x.item ? `${x.item}, ` : ''}${x.shop}, ${longDate(x.on, MR)}. म्हणूनच ${m.now} ${m.soFar ? 'आतापर्यंत ' : ''}${rupees(less)} ने कमी ${m.soFar ? 'आहे' : 'राहिला'}.`,
  more: 'जास्त',
  without: (x, m) => `${mr(m.before, 'मधलं')} ${rupees(x.amount)} चं ते पेमेंट (${x.item ?? x.shop}) वगळलं, तर ${m.now} पुढे आहे.`,
  dinner: ['जेवण', 'ॲपवरून'],
  food: ['खाणं', 'ॲपवरून'],
  orders: (n, m) => `${mr(m.now, 'मध्ये')} ${m.soFar ? 'आतापर्यंत ' : ''}${n} फूड ऑर्डर.`,
  late: (n) => `त्यातल्या ${n} रात्री 8 नंतरच्या.`,
  foodOrders: ['फूड', 'ऑर्डर'],
  sum: (n) => `एकूण ${rupees(n)}.`,
  cameTo: (n, cabs) => `${cabs ? 'कॅबला' : 'फूड ऑर्डरला'} ${rupees(n)} लागले.`,
  cabs: ['वेळा', 'कॅब'],
  metro: (n, spent) => `मेट्रोचे ${n} प्रवास ${rupees(spent)} मध्ये झाले.`,
  saidNo: ['नाही', 'म्हणालात.'],
  refused: (item, amount, on, quiet) => (quiet ? `${item ? `${item}, ` : ''}${rupees(amount)}. त्या दिवशी, ${onDate(on, MR)}, तुम्ही काहीच विकत घेतलं नाही.` : `${item ? `${item}, ` : ''}${rupees(amount)}, ${onDate(on, MR)}.`),
  oneOf: (n) => `तुम्ही एकूण ${n} गोष्टी सोडल्या, त्यातली ही एक.`,
  passedOn: () => ['वेळा नाही', 'म्हणालात'],
  passedLine: (m) => `${mr(m.now, 'मध्ये')} ${m.soFar ? 'आतापर्यंत ' : ''}इतक्या वेळा तुम्ही खरेदी टाळली.`,
  keep: ['चालू', 'ठेवायचं?'],
  keeping: ['चालू', 'राहील.'],
  stopped: ['तुम्ही', 'बंद', 'केलं.'],
  renews: (what, amount, inDays, on) => `${mr(what, 'चे')} ${rupees(amount)} ${dueDay(inDays, on, MR)} जातील.`,
  opened: (on) => `तुम्ही हे याआधी ${onDate(on, MR)} उघडलं होतं.`,
  early: (days) => [`${days} दिवस`, 'आधी'],
  onTrack: ['नीट', 'चाललंय'],
  arrives: (on, skips) => `${skips} वेळा नाही म्हटल्यामुळे, आता ${mr(on, 'पर्यंत')} शक्य आहे.`,
  likely: (on) => `${mr(on, 'पर्यंत')} शक्य आहे.`,
  left: ['बाकी'],
  inBudgets: (month) => `${mr(month, 'च्या')} तुमच्या बजेटमध्ये.`,
  fewer: (n, keeps) => `महिन्याला ${n} फूड ऑर्डर कमी केल्या, तर साधारण ${rupees(keeps)} आणखी वाचतील.`,
  points: { dinner: 'जेवण ॲपवरून', food: 'खाणं ॲपवरून', cabs: 'कॅब आणि मेट्रो', left: (item) => (item ? `${item} सोडला` : 'जे तुम्ही घेतलं नाही'), ahead: (goal, days) => `${goal}, ${days} दिवस आधी` },
};

export const magazineCopy: Record<Lang, MagazineCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
