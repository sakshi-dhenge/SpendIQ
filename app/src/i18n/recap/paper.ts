import { caption, display, spokenRows } from './features.ts';
import type { BadgePage, DangerPage, GoalPage, HeadlinePage, LeakPage, LoyalPage, Page, PageOf, Persona, Recap, VetoPage } from '../../brain/recap/index.ts';
import { dayName, longDate, monthName, rupees, weekdayName } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { itemWords } from '../items.ts';
import { skipAmount } from '../skips.ts';
import { mr as joined } from '../words.ts';

/** The month being told and the one before it. */
type In = { month: string; before: string; soFar: boolean };
type Spoken = { count: number; of?: number };
/** Short words that stay on one line. */
const whole = (words: string) => (words.length < 24 ? words.replaceAll(' ', '\u00a0') : words);

const en = {
  paper: (month: string) => `The ${month}`,
  sections: { danger: 'Your danger zone', loyal: 'Most loyal to', leak: 'The silent leak', veto: 'The veto trophy', goal: 'Goal momentum', badge: 'Monthly badge' },
  edition: (soFar: boolean): string => (soFar ? 'So far' : 'The month'),
  from: (d: Date) => `1 to ${longDate(d, 'en-IN')} ${d.getFullYear()}`,
  on: (d: Date) => `${dayName(d, 'en-IN')}, ${longDate(d, 'en-IN')} ${d.getFullYear()}`,

  less: (percent: number, x: In) => `${x.month} ${x.soFar ? 'spends' : 'spent'} ${percent}% less`,
  more: (percent: number, x: In) => `${x.month} ${x.soFar ? 'spends' : 'spent'} ${percent}% more`,
  same: (x: In) => `${x.month} keeps pace with ${x.before}`,
  alone: (x: In) => `What ${x.month} came to`,
  payments: (p: HeadlinePage, x: In) => `Spent${x.soFar ? ' so far' : ''}, in ${p.count} payment${p.count === 1 ? '' : 's'}.`,
  then: (n: number, x: In) => (x.soFar ? `By this day in ${x.before}: ${rupees(n)}.` : `In ${x.before}: ${rupees(n)}.`),
  regular: 'Regular payments are left out.',

  warning: 'Weather warning',
  hours: (p: DangerPage) => `${weekdayName(p.weekday, 'en-IN')}s, ${span(p.from, p.to)}`,
  share: (p: DangerPage) => `of your food and shopping money: ${rupees(p.spent)} of ${rupees(p.of)}.`,

  regularAt: (shop: string) => `A regular at ${shop}`,
  visits: (p: LoyalPage) => `${Small(p.visits)} ${p.food ? 'order' : 'visit'}${p.visits === 1 ? '' : 's'}`,
  each: (n: number) => `About ${rupees(n)} each time`,

  drops: (n: number) => `${rupees(n)}, drop by drop`,
  small: (p: LeakPage) => `${Small(p.count)} payments, each under ${rupees(p.under)}. Travel is left out.`,
  often: (names: string[]) => `Most often: ${names.map(whole).join(', ')}.`,

  noes: (n: number): string => (n === 1 ? 'not spent, by saying no once' : `not spent, by saying no ${n === 2 ? 'twice' : `${small(n)} times`}`),
  largest: (item: string, n: string) => `The largest no: ${item}, ${n}.`,
  stopped: (name: string, n: number) => `You told us that you stopped ${name}, ${rupees(n)}.`,

  packed: (goal: string, percent: number, isTrip: boolean) => `${goal}, ${percent}% ${isTrip ? 'packed' : 'there'}`,
  of: (p: GoalPage) => `${rupees(p.saved)} of ${rupees(p.target)}`,
  sources: (p: GoalPage) => (p.fromPlan && p.fromSkips ? `${rupees(p.fromPlan)} from your plan, ${whole(`${rupees(p.fromSkips)} from saying no.`)}` : p.fromSkips ? 'All of it from saying no.' : 'All of it from your plan.'),
  began: (percent: number, x: In) => `${x.month} began at ${percent}%`,

  winner: (x: In) => `${x.month}’s prize winner`,
  who: { slayer: 'The Subscription Slayer', midnight: 'The Midnight Muncher', after8: 'The After-8 Foodie', minimalist: 'The Minimalist', sayer: 'The No-Sayer', tracker: 'The Steady Tracker' } as Record<Persona, string>,
  why: {
    slayer: ({ count }) => (count === 1 ? 'You told us that you stopped a plan.' : `You told us that you stopped ${small(count)} plans.`),
    midnight: ({ count, of }) => `${Small(count)} of ${small(of!)} food orders came ${whole('after 11 pm.')}`,
    after8: ({ count, of }) => `${Small(count)} of ${small(of!)} food orders came ${whole('after 8 pm.')}`,
    minimalist: ({ count }, x) => `${count === 1 ? 'Within your budget' : `Within all ${small(count)} budgets`}, and less spent than in ${x.before}.`,
    sayer: ({ count }) => `You said no ${small(count)} times.`,
    tracker: ({ count }) => `${count} payment${count === 1 ? '' : 's'}, all in one place.`,
  } as Record<Persona, (n: Spoken, x: In) => string>,
  outOf: (n: number) => `of ${n}`,
  end: '.',
};
export type PaperWords = typeof en;

const COUNTS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const small = (n: number) => COUNTS[n] ?? String(n);
const Small = (n: number) => { const w = small(n); return w[0].toUpperCase() + w.slice(1); };
const NOON = 12;
const hour = (h: number) => (h === NOON ? 'noon' : h < NOON ? `${h} am` : `${h - NOON} pm`);
/** Hours of a day, from 0 to 24. */
const span = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'all day' : `before ${hour(to)}`) : to >= 24 ? `after ${hour(from)}` : `${hour(from)} to ${hour(to)}`);

const HI = 'hi-IN';
const HI_COUNTS = ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस', 'ग्यारह', 'बारह'];
const hiN = (n: number) => HI_COUNTS[n] ?? String(n);
const hiHour = (h: number) => (h < NOON ? `सुबह ${h}` : h < 16 ? `दोपहर ${h === NOON ? h : h - NOON}` : h < 20 ? `शाम ${h - NOON}` : `रात ${h - NOON}`);
const hiSpan = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'पूरे दिन' : `${hiHour(to)} से पहले`) : to >= 24 ? `${hiHour(from)} के बाद` : `${hiHour(from)} से ${hiHour(to)}`);
const hi: PaperWords = {
  paper: (m) => m,
  sections: { danger: 'आपका डेंजर ज़ोन', loyal: 'सबसे पसंदीदा दुकान', leak: 'चुपचाप रिसाव', veto: 'ना की ट्रॉफ़ी', goal: 'लक्ष्य की रफ़्तार', badge: 'महीने का बैज' },
  edition: (soFar) => (soFar ? 'अब तक' : 'पूरा महीना'),
  from: (d) => `1 से ${longDate(d, HI)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, HI)}, ${longDate(d, HI)} ${d.getFullYear()}`,

  less: (n, x) => `${x.month} में ${n}% कम ख़र्च`,
  more: (n, x) => `${x.month} में ${n}% ज़्यादा ख़र्च`,
  same: (x) => `${x.month} और ${x.before} बराबर`,
  alone: (x) => `${x.month} का कुल ख़र्च`,
  payments: (p, x) => `${x.soFar ? 'अब तक का ख़र्च' : 'पूरे महीने का ख़र्च'}, ${p.count} पेमेंट में।`,
  then: (n, x) => `${x.before} में ${x.soFar ? 'इस दिन तक ' : ''}${rupees(n)} था।`,
  regular: 'हर महीने के तय पेमेंट इसमें नहीं हैं।',

  warning: 'मौसम की चेतावनी',
  hours: (p) => `${weekdayName(p.weekday, HI)}, ${hiSpan(p.from, p.to)}`,
  share: (p) => `खाने और शॉपिंग का हिस्सा: ${rupees(p.of)} में से ${rupees(p.spent)}।`,

  regularAt: (shop) => `${shop} के पक्के ग्राहक`,
  visits: (p) => `${hiN(p.visits)} ${p.food ? 'ऑर्डर' : 'बार'}`,
  each: (n) => `हर बार क़रीब ${rupees(n)}`,

  drops: (n) => `बूँद-बूँद करके ${rupees(n)}`,
  small: (p) => `${hiN(p.count)} पेमेंट, हर एक ${rupees(p.under)} से कम। सफ़र इसमें नहीं है।`,
  often: (names) => `सबसे ज़्यादा बार: ${names.map(whole).join(', ')}।`,

  noes: (n) => `${hiN(n)} बार ना कहकर खर्च नहीं हुए`,
  largest: (item, n) => `सबसे बड़ी ना: ${item}, ${n}।`,
  stopped: (name, n) => `आपने बताया कि ${name} बंद किया, ${rupees(n)}।`,

  packed: (goal, n) => `${goal}, ${n}% तैयार`,
  of: (p) => `${rupees(p.target)} में से ${rupees(p.saved)}`,
  sources: (p) => (p.fromPlan && p.fromSkips ? `${rupees(p.fromPlan)} प्लान से, ${whole(`${rupees(p.fromSkips)} ना कहने से।`)}` : p.fromSkips ? 'सारे पैसे ना कहने से।' : 'सारे पैसे प्लान से।'),
  began: (n, x) => `${x.month} की शुरुआत में ${n}%`,

  winner: (x) => `${x.month} का इनाम`,
  who: { slayer: 'प्लान की छुट्टी', midnight: 'मिडनाइट फ़ूडी', after8: 'आफ़्टर-8 फ़ूडी', minimalist: 'थोड़े में ख़ुश', sayer: 'ना कहने में माहिर', tracker: 'पक्का हिसाब' },
  why: {
    slayer: ({ count }) => `आपने बताया कि ${hiN(count)} प्लान बंद ${count === 1 ? 'किया' : 'किए'}।`,
    midnight: ({ count, of }) => `${hiN(of!)} में से ${hiN(count)} फ़ूड ऑर्डर रात 11 के बाद आए।`,
    after8: ({ count, of }) => `${hiN(of!)} में से ${hiN(count)} फ़ूड ऑर्डर रात 8 के बाद आए।`,
    minimalist: ({ count }, x) => `${count === 1 ? 'बजट के अंदर' : `${hiN(count)} बजट, सब सीमा के अंदर`}, और ${x.before} से कम ख़र्च।`,
    sayer: ({ count }) => `आपने ${hiN(count)} बार ना कहा।`,
    tracker: ({ count }) => `${count} पेमेंट, सब एक जगह।`,
  },
  outOf: (n) => `${n} में से`,
  end: '।',
};

const MR = 'mr-IN';
const MR_COUNTS = ['शून्य', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ', 'दहा', 'अकरा', 'बारा'];
const mrN = (n: number) => MR_COUNTS[n] ?? String(n);
const mrHour = (h: number) => (h < NOON ? `सकाळी ${h}` : h < 16 ? `दुपारी ${h === NOON ? h : h - NOON}` : h < 20 ? `संध्याकाळी ${h - NOON}` : `रात्री ${h - NOON}`);
const mrSpan = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'दिवसभर' : `${mrHour(to)} च्या आधी`) : to >= 24 ? `${mrHour(from)} नंतर` : `${mrHour(from)} ते ${mrHour(to)}`);
const mr: PaperWords = {
  paper: (m) => m,
  sections: { danger: 'तुमचा डेंजर झोन', loyal: 'सर्वात आवडतं दुकान', leak: 'गुपचूप गळती', veto: 'नकाराची ट्रॉफी', goal: 'ध्येयाचा वेग', badge: 'महिन्याचा बॅज' },
  edition: (soFar) => (soFar ? 'आतापर्यंत' : 'पूर्ण महिना'),
  from: (d) => `1 ते ${longDate(d, MR)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, MR)}, ${longDate(d, MR)} ${d.getFullYear()}`,

  less: (n, x) => `${joined(x.month, 'मध्ये')} ${n}% कमी खर्च`,
  more: (n, x) => `${joined(x.month, 'मध्ये')} ${n}% जास्त खर्च`,
  same: (x) => `${x.month} आणि ${x.before} सारखेच`,
  alone: (x) => `${joined(x.month, 'चा')} एकूण खर्च`,
  payments: (p, x) => `${x.soFar ? 'आतापर्यंतचा खर्च' : 'पूर्ण महिन्याचा खर्च'}, ${p.count} ${p.count === 1 ? 'पेमेंटमध्ये' : 'पेमेंट्समध्ये'}.`,
  then: (n, x) => `${joined(x.before, 'मध्ये')} ${x.soFar ? 'या दिवसापर्यंत ' : ''}${rupees(n)} होता.`,
  regular: 'दर महिन्याची ठरलेली पेमेंट्स यात नाहीत.',

  warning: 'हवामानाचा इशारा',
  hours: (p) => `${weekdayName(p.weekday, MR)}, ${mrSpan(p.from, p.to)}`,
  share: (p) => `खाणं आणि शॉपिंगचा वाटा: ${rupees(p.of)} पैकी ${rupees(p.spent)}.`,

  regularAt: (shop) => `${joined(shop, 'चे')} नेहमीचे ग्राहक`,
  visits: (p) => `${mrN(p.visits)} ${p.food ? 'ऑर्डर्स' : 'वेळा'}`,
  each: (n) => `दर वेळी सुमारे ${rupees(n)}`,

  drops: (n) => `थेंब थेंब करत ${rupees(n)}`,
  small: (p) => `${mrN(p.count)} पेमेंट्स, प्रत्येक ${joined(rupees(p.under), 'पेक्षा')} कमी. प्रवास यात नाही.`,
  often: (names) => `सर्वात जास्त वेळा: ${names.map(whole).join(', ')}.`,

  noes: (n) => `${mrN(n)} वेळा नाही म्हणून खर्च झाले नाहीत`,
  largest: (item, n) => `सर्वात मोठा नकार: ${item}, ${n}.`,
  stopped: (name, n) => `${name} बंद केल्याचं तुम्ही सांगितलं, ${rupees(n)}.`,

  packed: (goal, n) => `${goal}, ${n}% तयार`,
  of: (p) => `${rupees(p.target)} पैकी ${rupees(p.saved)}`,
  sources: (p) => (p.fromPlan && p.fromSkips ? `${rupees(p.fromPlan)} प्लॅनमधून, ${whole(`${rupees(p.fromSkips)} नाही म्हटल्यामुळे.`)}` : p.fromSkips ? 'सगळे पैसे नाही म्हटल्यामुळे.' : 'सगळे पैसे प्लॅनमधून.'),
  began: (n, x) => `${joined(x.month, 'च्या')} सुरुवातीला ${n}%`,

  winner: (x) => `${joined(x.month, 'चं')} बक्षीस`,
  who: { slayer: 'प्लॅनला रामराम', midnight: 'मिडनाइट फूडी', after8: 'आफ्टर-8 फूडी', minimalist: 'मोजकं आणि पुरेसं', sayer: 'नाही म्हणण्यात तरबेज', tracker: 'चोख हिशोब' },
  why: {
    slayer: ({ count }) => `${count === 1 ? 'एक प्लॅन' : `${mrN(count)} प्लॅन्स`} बंद केल्याचं तुम्ही सांगितलं.`,
    midnight: ({ count, of }) => `${mrN(of!)} पैकी ${mrN(count)} फूड ऑर्डर्स रात्री 11 नंतर आल्या.`,
    after8: ({ count, of }) => `${mrN(of!)} पैकी ${mrN(count)} फूड ऑर्डर्स रात्री 8 नंतर आल्या.`,
    minimalist: ({ count }, x) => `${count === 1 ? 'बजेटच्या आत' : `${mrN(count)} बजेट, सगळी मर्यादेत`}, आणि ${joined(x.before, 'पेक्षा')} कमी खर्च.`,
    sayer: ({ count }) => `तुम्ही ${mrN(count)} वेळा नाही म्हटलं.`,
    tracker: ({ count }) => `${count} पेमेंट्स, सगळी एकाच जागी.`,
  },
  outOf: (n) => `${n} पैकी`,
  end: '.',
};

export const paperCopy: Record<Lang, PaperWords> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };

export const insideOf = (r: Recap, lang: Lang): In => ({ month: monthName(r.at, lang), before: monthName(new Date(r.at.getFullYear(), r.at.getMonth() - 1, 1), lang), soFar: r.soFar });
export const percentOf = (share: number) => Math.round(share * 100);

type Told = { title: string; lines: string[] };
const headline = (p: HeadlinePage, t: PaperWords, x: In): Told => ({
  title: p.before ? (p.before.way === 'same' ? t.same(x) : t[p.before.way](p.before.percent, x)) : t.alone(x),
  lines: [t.payments(p, x), ...(p.before ? [t.then(p.before.total, x)] : [])],
});
/** The amount on the trophy is the beginning of its sentence. */
function veto(p: VetoPage, t: PaperWords, lang: Lang): Told {
  const [stopped] = p.cancelled;
  const named = p.skips.filter((s) => s.item).reduce<VetoPage['skips'][number] | undefined>((a, b) => (!a || b.amount > a.amount ? b : a), undefined);
  return { title: t.noes(p.count), lines: stopped ? [t.stopped(stopped.name, stopped.amount)] : named && p.count > 1 ? [t.largest(itemWords(lang, named.item!), skipAmount(lang, named))] : [] };
}

/** What a page says, in the order it is read. The drawing takes its words from here too, so Listen reads what is on the page. */
export function told<K extends Page['is']>(p: PageOf<K>, r: Recap, lang: Lang): Told;
export function told(p: Page, r: Recap, lang: Lang): Told {
  const [t, x] = [paperCopy[lang], insideOf(r, lang)];
  switch (p.is) {
    case 'feature': {
      const d = display(p, r.at, lang);
      return { title: d.title, lines: [d.hero, ...spokenRows(d), d.line] };
    }
    case 'headline': return headline(p, t, x);
    case 'danger': return { title: t.hours(p), lines: [p.edit?.line ?? t.share(p)] };
    case 'loyal': return { title: t.regularAt(p.shop), lines: [t.visits(p), p.edit?.line ?? t.each(p.each)] };
    case 'leak': return { title: t.drops(p.spent), lines: [p.edit?.line ?? t.small(p), ...(p.places.length ? [t.often(p.places.map((s) => s.name))] : [])] };
    case 'veto': return p.edit?.line ? { title: caption(p, r.at, lang).title, lines: [p.edit.line] } : veto(p, t, lang);
    case 'goal': return { title: t.packed(p.goal, percentOf(p.now), p.thing === 'trip'), lines: [p.edit?.line ?? t.of(p), t.sources(p)] };
    case 'badge': return { title: t.who[p.who], lines: [t.why[p.who](p as BadgePage, x)] };
  }
}

/** The numbers that stand in the pictures belong in front of the words when they are heard. */
function aloud(p: Page, { title, lines }: Told, t: PaperWords, lang: Lang): string[] {
  switch (p.is) {
    case 'headline': return [title, rupees(p.total), ...lines];
    case 'danger': return [title, `${p.percent}% ${lines[0]}`];
    case 'loyal': return [title, p.edit?.line ? lines[0] : `${lines[0]}, ${rupees(p.spent)}`, lines[1]];
    case 'veto': return [`${skipAmount(lang, p)} ${title}`, ...lines];
    default: return [title, ...lines];
  }
}
export function saidOf(p: Page, r: Recap, lang: Lang): string {
  const t = paperCopy[lang];
  return aloud(p, told(p, r, lang), t, lang).map((x) => (/[.?!।]$/.test(x) ? x : `${x}${t.end}`)).join(' ');
}
