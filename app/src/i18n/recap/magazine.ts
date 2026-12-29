import type { HeadlinePage, Persona } from '../../brain/recap/index.ts';
import type { Lang } from '../../core/types.ts';
import { rupees } from '../../core/format.ts';
import { mr } from '../words.ts';

/** `now` is the month told, `before` the one before it, and `till` the day of the month it is told up to, while it is still going on. */
export type Months = { now: string; before: string; till?: number };
type Before = NonNullable<HeadlinePage['before']>;

const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Inside an English sentence, unless it is written in capitals. */
const low = (s: string) => (/^[A-Z][^A-Z]*$/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const list = (of: string[], and: string) => (of.length > 1 ? `${of.slice(0, -1).join(', ')} ${and} ${of.at(-1)}` : of.join(''));

const hourEn = (h: number) => (h === 12 ? 'noon' : `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`);
const hourHi = (h: number) => `${h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात'} ${h % 12 || 12}`;
const hourMr = (h: number) => `${h < 12 ? 'सकाळी' : h < 16 ? 'दुपारी' : h < 20 ? 'संध्याकाळी' : 'रात्री'} ${h % 12 || 12}`;

/** `name` is what the badge calls them, on two lines, and `mark` stands inside it, under the number. */
type Badge = { name: string[]; mark: string; why: string };

const en = {
  /** Small, by a picture of something they paid for or save for: it is ours, and not of theirs. */
  credit: 'File picture',
  payments: (n: number) => counted(n, 'payment', 'payments'),
  versus: (b: Before | undefined, m: Months) => {
    const than = m.till ? `by ${m.till} ${m.before}` : m.before;
    const said = !b ? undefined : b.way === 'same' ? `about the same as ${than}` : `${b.percent}% ${b.way} than ${than}`;
    if (m.till) return said ? `So far, ${said}.` : `So far, up to ${m.till} ${m.now}.`;
    return said ? `${capital(said)}.` : 'That was the whole month.';
  },
  danger: 'Your danger zone',
  weekday: (day: string) => `${day}s`,
  hours: (from: number, to: number) => (to === 24 ? (from ? `after ${hourEn(from)}` : 'all day') : from ? `${hourEn(from)} to ${hourEn(to)}` : `before ${hourEn(to)}`),
  part: (percent: number) => `${percent}% of your food and shopping money.`,
  partOf: (spent: number, of: number) => `${rupees(spent)} of ${rupees(of)}.`,
  loyal: 'Most loyal to',
  visits: (n: number, food: boolean) => (food ? counted(n, 'order', 'orders') : counted(n, 'visit', 'visits')),
  each: (spent: number, each: number) => `${rupees(spent)} in all, about ${rupees(each)} each time.`,
  leak: 'The silent leak',
  drip: 'Drip, drip',
  small: (n: number, under: number) => `${counted(n, 'payment', 'payments')} under ${rupees(under)} each.`,
  places: (names: string[]) => `Most often ${list(names, 'and')}. Travel is left out.`,
  noTravel: 'Travel is left out.',
  veto: 'The veto trophy',
  unspent: 'not spent',
  saidNo: (n: number) => (n === 1 ? 'You said no once.' : `You said no ${n} times.`),
  largest: (item: string, amount: number) => `The largest was ${low(item)}, ${rupees(amount)}.`,
  cancelled: (names: string[]) => `You cancelled ${list(names, 'and')}.`,
  goal: 'Goal momentum',
  there: (percent: number) => `${percent}% there`,
  saved: (saved: number, target: number) => `${rupees(saved)} of ${rupees(target)}.`,
  from: (plan: number, skips: number) => `${capital([plan ? `${rupees(plan)} by your plan` : '', skips ? `${rupees(skips)} by saying no` : ''].filter(Boolean).join(', '))}.`,
  badge: (month: string) => `Your ${month} badge`,
  who: (who: Persona, n: number, of: number): Badge => ({
    slayer: { name: ['The Subscription', 'Slayer'], mark: 'cancelled', why: `You cancelled ${counted(n, 'plan', 'plans')}.` },
    midnight: { name: ['The Midnight', 'Foodie'], mark: `of ${of}`, why: `${n} of ${counted(of, 'food order', 'food orders')} came after 11 pm.` },
    after8: { name: ['The After-8', 'Foodie'], mark: `of ${of}`, why: `${n} of ${counted(of, 'food order', 'food orders')} came after 8 pm.` },
    minimalist: { name: ['The', 'Minimalist'], mark: n === 1 ? 'budget' : 'budgets', why: 'Every budget within its limit, and less spent than last month.' },
    sayer: { name: ['The', 'No-Sayer'], mark: n === 1 ? 'no' : 'times no', why: `You said no ${counted(n, 'time', 'times')}.` },
    tracker: { name: ['The', 'Tracker'], mark: n === 1 ? 'payment' : 'payments', why: `${counted(n, 'payment', 'payments')}, all in one place.` },
  })[who],
};
export type MagazineCopy = typeof en;

const hi: MagazineCopy = {
  credit: 'सांकेतिक तस्वीर',
  payments: (n) => `${n} पेमेंट`,
  versus: (b, m) => {
    const than = m.till ? `${m.till} ${m.before} तक` : m.before;
    const said = !b ? undefined : b.way === 'same' ? `लगभग ${than} जितना` : `${than} के मुकाबले ${b.percent}% ${b.way === 'less' ? 'कम' : 'ज़्यादा'}`;
    if (m.till) return said ? `अब तक, ${said}।` : `${m.till} ${m.now} तक।`;
    return said ? `${said}।` : 'यह पूरे महीने का खर्च है।';
  },
  danger: 'आपका डेंजर ज़ोन',
  weekday: (day) => day,
  hours: (from, to) => (to === 24 ? (from ? `${hourHi(from)} के बाद` : 'पूरे दिन') : from ? `${hourHi(from)} से ${hourHi(to)}` : `${hourHi(to)} से पहले`),
  part: (percent) => `खाने और शॉपिंग का ${percent}% पैसा इसी समय गया।`,
  partOf: (spent, of) => `${rupees(of)} में से ${rupees(spent)}।`,
  loyal: 'आपका पक्का ठिकाना',
  visits: (n, food) => (food ? `${n} ऑर्डर` : `${n} बार`),
  each: (spent, each) => `कुल ${rupees(spent)}, हर बार करीब ${rupees(each)}।`,
  leak: 'चुपचाप टपकता पैसा',
  drip: 'टप, टप',
  small: (n, under) => `${n} पेमेंट, हर एक ${rupees(under)} से कम का।`,
  places: (names) => `सबसे ज़्यादा बार ${list(names, 'और')}। सफ़र इसमें नहीं है।`,
  noTravel: 'सफ़र इसमें नहीं है।',
  veto: 'वीटो ट्रॉफ़ी',
  unspent: 'बच गए',
  saidNo: (n) => `आपने ${n} बार मना किया।`,
  largest: (item, amount) => `सबसे बड़ी चीज़: ${item}, ${rupees(amount)}।`,
  cancelled: (names) => `आपने ${list(names, 'और')} बंद किया।`,
  goal: 'लक्ष्य की रफ़्तार',
  there: (percent) => `${percent}% पूरा`,
  saved: (saved, target) => `${rupees(target)} में से ${rupees(saved)}।`,
  from: (plan, skips) => `${[plan ? `${rupees(plan)} आपके प्लान से` : '', skips ? `${rupees(skips)} मना करने से` : ''].filter(Boolean).join(', ')}।`,
  badge: (month) => `${month} का आपका बैज`,
  who: (who, n, of) => ({
    slayer: { name: ['सब्सक्रिप्शन', 'विजेता'], mark: 'बंद', why: `आपने ${n} प्लान बंद किए।` },
    midnight: { name: ['मिडनाइट', 'फ़ूडी'], mark: `/ ${of}`, why: `${of} में से ${n} फ़ूड ऑर्डर रात 11 बजे के बाद आए।` },
    after8: { name: ['आफ़्टर-8', 'फ़ूडी'], mark: `/ ${of}`, why: `${of} में से ${n} फ़ूड ऑर्डर रात 8 बजे के बाद आए।` },
    minimalist: { name: ['सादगी में', 'माहिर'], mark: 'बजट', why: 'हर बजट अपनी सीमा में, और खर्च पिछले महीने से कम।' },
    sayer: { name: ['ना कहने में', 'माहिर'], mark: 'बार ना', why: `आपने ${n} बार मना किया।` },
    tracker: { name: ['पाई-पाई', 'का हिसाब'], mark: 'पेमेंट', why: `${n} पेमेंट, सब एक जगह।` },
  })[who],
};

const mrCopy: MagazineCopy = {
  credit: 'प्रातिनिधिक चित्र',
  payments: (n) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}`,
  versus: (b, m) => {
    const than = m.till ? `${m.till} ${mr(m.before, 'पर्यंतच्या')} खर्चा` : mr(m.before, 'च्या खर्चा');
    const said = !b ? undefined : b.way === 'same' ? `साधारण ${than}इतकाच` : `${than}पेक्षा ${b.percent}% ${b.way === 'less' ? 'कमी' : 'जास्त'}`;
    if (m.till) return said ? `आतापर्यंत, ${said}.` : `${m.till} ${mr(m.now, 'पर्यंत')}.`;
    return said ? `${said}.` : 'हा पूर्ण महिन्याचा खर्च आहे.';
  },
  danger: 'तुमचा डेंजर झोन',
  weekday: (day) => day,
  hours: (from, to) => (to === 24 ? (from ? `${hourMr(from)} नंतर` : 'दिवसभर') : from ? `${hourMr(from)} ते ${hourMr(to)}` : `${hourMr(to)} आधी`),
  part: (percent) => `खाण्यावरचे आणि शॉपिंगचे ${percent}% पैसे याच वेळेत गेले.`,
  partOf: (spent, of) => `${rupees(of)} पैकी ${rupees(spent)}.`,
  loyal: 'तुमचं पक्कं ठिकाण',
  visits: (n, food) => (food ? `${n} ऑर्डर` : `${n} वेळा`),
  each: (spent, each) => `एकूण ${rupees(spent)}, दर वेळी साधारण ${rupees(each)}.`,
  leak: 'गुपचूप गळती',
  drip: 'टप, टप',
  small: (n, under) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}, प्रत्येक ${rupees(under)} पेक्षा कमी.`,
  places: (names) => `सर्वात जास्त वेळा ${list(names, 'आणि')}. प्रवास यात नाही.`,
  noTravel: 'प्रवास यात नाही.',
  veto: 'व्हेटो ट्रॉफी',
  unspent: 'वाचले',
  saidNo: (n) => `तुम्ही ${n} वेळा नाही म्हणालात.`,
  largest: (item, amount) => `सर्वात मोठी गोष्ट: ${item}, ${rupees(amount)}.`,
  cancelled: (names) => `तुम्ही ${list(names, 'आणि')} बंद केलं.`,
  goal: 'ध्येयाचा वेग',
  there: (percent) => `${percent}% पूर्ण`,
  saved: (saved, target) => `${rupees(target)} पैकी ${rupees(saved)}.`,
  from: (plan, skips) => `${[plan ? `${rupees(plan)} तुमच्या प्लॅनमधून` : '', skips ? `${rupees(skips)} नाही म्हटल्यामुळे` : ''].filter(Boolean).join(', ')}.`,
  badge: (month) => `${mr(month, 'चा')} तुमचा बॅज`,
  who: (who, n, of) => ({
    slayer: { name: ['सबस्क्रिप्शन', 'विजेता'], mark: 'बंद', why: `तुम्ही ${n} प्लॅन बंद केले.` },
    midnight: { name: ['मिडनाइट', 'फूडी'], mark: `/ ${of}`, why: `${of} पैकी ${n} फूड ऑर्डर रात्री 11 नंतरच्या.` },
    after8: { name: ['आफ्टर-8', 'फूडी'], mark: `/ ${of}`, why: `${of} पैकी ${n} फूड ऑर्डर रात्री 8 नंतरच्या.` },
    minimalist: { name: ['साधेपणात', 'पटाईत'], mark: 'बजेट', why: 'प्रत्येक बजेट मर्यादेत, आणि खर्च मागच्या महिन्यापेक्षा कमी.' },
    sayer: { name: ['नाही म्हणण्यात', 'पटाईत'], mark: 'वेळा नाही', why: `तुम्ही ${n} वेळा नाही म्हणालात.` },
    tracker: { name: ['पै-पैचा', 'हिशोब'], mark: 'पेमेंट्स', why: `${n} पेमेंट्स, सगळी एकाच ठिकाणी.` },
  })[who],
};

export const magazineCopy: Record<Lang, MagazineCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
