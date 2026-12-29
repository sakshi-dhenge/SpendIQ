import { display } from './features.ts';
import type { BadgePage, DangerPage, GoalPage, HeadlinePage, LeakPage, LoyalPage, Page, Recap, VetoPage } from '../../brain/recap/index.ts';
import { count, monthName, rupees, weekdayName } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { itemWords } from '../items.ts';
import { skipAmount } from '../skips.ts';

/** The page's name, a headline of a few words, and one or two plain sentences, each on a line of its own where it helps. */
export type Words = { name: string; title: string; counted?: string; line: string };

/** A name longer than this goes into the line, because a headline has two lines at most. */
const SHORT = 16;
/** An item with a longer name than this would take the line it shares to a third one. */
const FITS = 18;
const isShort = (x: string) => x.length <= SHORT;
const big = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const lines = (...x: (string | false | undefined)[]) => x.filter(Boolean).join('\n');
const part = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;

/** The skip that cost most, when we know what it was. */
export function biggest({ skips }: VetoPage) {
  const [most] = [...skips].sort((a, b) => b.amount - a.amount);
  return most?.item ? { ...most, item: most.item } : undefined;
}
const named = (p: VetoPage) => { const most = biggest(p); return most && most.item.length <= FITS ? most : undefined; };

type Months = { month: string; before: string; soFar: boolean };
type Copy = {
  headline(p: HeadlinePage, m: Months): Words;
  danger(p: DangerPage): Words;
  loyal(p: LoyalPage): Words;
  leak(p: LeakPage): Words;
  veto(p: VetoPage): Words;
  goal(p: GoalPage): Words;
  badge(p: BadgePage, m: Months): Words;
};

const EN = 'en-IN';
const hourEn = (h: number) => (h === 12 ? 'noon' : `${h % 12} ${h < 12 ? 'am' : 'pm'}`);
const hoursEn = ({ from, to }: DangerPage) => (!from && to === 24 ? '' : !from ? `, before ${hourEn(to)}` : to === 24 ? `, ${from === 12 ? 'from noon on' : `after ${hourEn(from)}`}` : `, ${hourEn(from)} to ${hourEn(to)}`);
const badgeEn = ({ who, count: n, of }: BadgePage, { month, soFar }: Months) => {
  switch (who) {
    case 'slayer': return { title: 'The Subscription Slayer', line: `You cancelled ${count(n, 'plan')} in ${month}.` };
    case 'midnight': return { title: 'The Midnight Foodie', line: `${n} of ${of} food orders\ncame after 11 pm.` };
    case 'after8': return { title: 'The After-8 Foodie', line: `${n} of ${of} food orders\ncame after 8 pm.` };
    case 'minimalist': return { title: 'The Minimalist', line: `${n === 1 ? 'Your budget kept its limit' : `All ${n} budgets kept their limits`}, and you spent less than ${soFar ? 'by this day last month' : 'the month before'}.` };
    case 'sayer': return { title: 'The No-Sayer', line: `You said no ${count(n, 'time')} in ${month}.` };
    case 'tracker': return { title: 'The Tracker', line: `${count(n, 'payment')} in ${month}, all in one place.` };
  }
};
const en: Copy = {
  headline(p, { month, before, soFar }) {
    const than = soFar ? `by ${p.till} ${before}` : `in ${before}`;
    return { name: `Your ${month}${soFar ? ' so far' : ''}`, title: rupees(p.total), line: lines(`${count(p.count, 'payment')}.`, p.before && (p.before.way === 'same' ? `About the same as ${than}.` : `${p.before.percent}% ${p.before.way} than ${than}.`)) };
  },
  danger: (p) => ({ name: 'Your danger zone', title: `${weekdayName(p.weekday, EN)}s${hoursEn(p)}.`, line: `${rupees(p.spent)} went then, ${p.percent}% of your food and shopping money.` }),
  loyal(p) {
    const times = count(p.visits, p.food ? 'order' : 'time');
    const line = `${rupees(p.spent)} in all,\nabout ${rupees(p.each)} each time.`;
    return { name: 'Top merchant loyalty', ...(isShort(p.shop) ? { title: `${p.shop}, ${times}.`, line } : { title: `${big(times)}, one shop.`, line: `${p.shop}: ${line}` }) };
  },
  leak: (p) => ({ name: 'The silent leak', title: `${rupees(p.spent)} in small payments.`, line: `${count(p.count, 'payment')} under ${rupees(p.under)}.\nTravel isn’t counted.` }),
  veto(p) {
    const most = named(p);
    return { name: 'The veto trophy', title: `${big(skipAmount('en-IN', p))} not spent.`, line: lines(`You said no ${count(p.count, 'time')}.`, p.cancelled.length ? `${count(p.cancelled.length, 'plan')} cancelled.` : most && `The biggest: ${most.item}, ${skipAmount('en-IN', most)}.`) };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const moved = was === now ? now : `${was} to ${now}`;
    const from = lines(p.fromPlan > 0 && `${rupees(p.fromPlan)} from your plan${p.fromSkips > 0 ? ',' : '.'}`, p.fromSkips > 0 && `${rupees(p.fromSkips)} from saying no.`);
    return { name: 'Goal momentum', counted: `${rupees(p.saved)} of ${rupees(p.target)}`, ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}.`, line: from } : { title: was === now ? `${now} there.` : `From ${moved}.`, line: `${p.goal}.\n${from}` }) };
  },
  badge: (p, m) => ({ name: `Your ${m.month} badge`, ...badgeEn(p, m) }),
};

const HI = 'hi-IN';
const HOURS_HI: Record<number, string> = { 12: 'दोपहर 12', 17: 'शाम 5', 20: 'रात 8' };
const hoursHi = ({ from, to }: DangerPage) => (!from && to === 24 ? '' : !from ? `, ${HOURS_HI[to]} से पहले` : to === 24 ? `, ${HOURS_HI[from]} के बाद` : `, ${HOURS_HI[from]} से ${HOURS_HI[to]}`);
const badgeHi = ({ who, count: n, of }: BadgePage, { month, soFar }: Months) => {
  switch (who) {
    case 'slayer': return { title: 'सब्सक्रिप्शन के शिकारी', line: `${month} में ${n} प्लान बंद ${n === 1 ? 'किया' : 'किए'}।` };
    case 'midnight': return { title: 'आधी रात के फ़ूडी', line: `खाने के ${of} में से ${n} ऑर्डर\nरात 11 बजे के बाद आए।` };
    case 'after8': return { title: 'रात 8 के बाद के फ़ूडी', line: `खाने के ${of} में से ${n} ऑर्डर\nरात 8 बजे के बाद आए।` };
    case 'minimalist': return { title: 'कम में खुश', line: `${n === 1 ? 'बजट' : `सभी ${n} बजट`} सीमा में, और ${soFar ? 'पिछले महीने इसी तारीख़ तक से' : 'उससे पिछले महीने से'} कम खर्च।` };
    case 'sayer': return { title: 'ना कहने में पक्के', line: `${month} में ${n} बार ना कहा।` };
    case 'tracker': return { title: 'हिसाब के पक्के', line: `${month} के ${n} पेमेंट, सब एक जगह।` };
  }
};
const hi: Copy = {
  headline(p, { month, before, soFar }) {
    const than = soFar ? `${p.till} ${before} तक` : before;
    return { name: soFar ? `${month}, अब तक` : `आपका ${month}`, title: rupees(p.total), line: lines(`${p.count} पेमेंट।`, p.before && (p.before.way === 'same' ? `${than} जितना ही।` : `${than} के मुकाबले ${p.before.percent}% ${p.before.way === 'less' ? 'कम' : 'ज़्यादा'}।`)) };
  },
  danger: (p) => ({ name: 'आपका डेंजर ज़ोन', title: `${weekdayName(p.weekday, HI)}${hoursHi(p)}`, line: `इस समय ${rupees(p.spent)} गए, खाने और शॉपिंग के खर्च का ${p.percent}%।` }),
  loyal(p) {
    const times = p.food ? `${p.visits} ऑर्डर` : `${p.visits} बार`;
    const line = `कुल ${rupees(p.spent)},\nहर बार करीब ${rupees(p.each)}।`;
    return { name: 'सबसे ज़्यादा यहीं से', ...(isShort(p.shop) ? { title: `${p.shop}, ${times}`, line } : { title: `एक ही दुकान, ${times}`, line: `${p.shop}: ${line}` }) };
  },
  leak: (p) => ({ name: 'चुपचाप निकले पैसे', title: `छोटे पेमेंट में ${rupees(p.spent)}`, line: `${rupees(p.under)} से कम के ${p.count} पेमेंट।\nसफ़र का खर्च इसमें नहीं है।` }),
  veto(p) {
    const most = named(p);
    const plans = p.cancelled.length;
    return { name: 'ना कहने की ट्रॉफ़ी', title: `ना कहकर ${skipAmount(HI, p)} खर्च नहीं किए`, line: lines(`${p.count} बार ना कहा।`, plans ? `${plans} प्लान बंद ${plans === 1 ? 'किया' : 'किए'}।` : most && `सबसे बड़ी चीज़: ${itemWords(HI, most.item)}, ${skipAmount(HI, most)}।`) };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const moved = was === now ? now : `${was} से ${now}`;
    const from = lines(p.fromPlan > 0 && `${rupees(p.fromPlan)} आपके प्लान से${p.fromSkips > 0 ? ',' : '।'}`, p.fromSkips > 0 && `${rupees(p.fromSkips)} ना कहने से।`);
    return { name: 'लक्ष्य की रफ़्तार', counted: `${rupees(p.target)} में से ${rupees(p.saved)}`, ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}`, line: from } : { title: `${moved} तक`, line: `${p.goal}।\n${from}` }) };
  },
  badge: (p, m) => ({ name: `${m.month} का बैज`, ...badgeHi(p, m) }),
};

const MR = 'mr-IN';
const HOURS_MR: Record<number, string> = { 12: 'दुपारी 12', 17: 'संध्याकाळी 5', 20: 'रात्री 8' };
const hoursMr = ({ from, to }: DangerPage) => (!from && to === 24 ? '' : !from ? `, ${HOURS_MR[to]} पर्यंत` : to === 24 ? `, ${HOURS_MR[from]} नंतर` : `, ${HOURS_MR[from]} ते ${HOURS_MR[to]}`);
const badgeMr = ({ who, count: n, of }: BadgePage, { month, soFar }: Months) => {
  switch (who) {
    case 'slayer': return { title: 'सबस्क्रिप्शनचे शिकारी', line: `${month}मध्ये ${n} प्लॅन बंद ${n === 1 ? 'केला' : 'केले'}.` };
    case 'midnight': return { title: 'मध्यरात्रीचे फूडी', line: `जेवणाच्या ${of} पैकी ${n} ऑर्डर\nरात्री 11 नंतर आल्या.` };
    case 'after8': return { title: 'रात्री 8 नंतरचे फूडी', line: `जेवणाच्या ${of} पैकी ${n} ऑर्डर\nरात्री 8 नंतर आल्या.` };
    case 'minimalist': return { title: 'कमीत समाधानी', line: `${n === 1 ? 'बजेट' : `सगळी ${n} बजेट`} मर्यादेत, आणि ${soFar ? 'गेल्या महिन्यात याच तारखेपर्यंत होता त्यापेक्षा' : 'त्याआधीच्या महिन्यापेक्षा'} कमी खर्च.` };
    case 'sayer': return { title: 'नाही म्हणण्यात पक्के', line: `${month}मध्ये ${n} वेळा नाही म्हटलं.` };
    case 'tracker': return { title: 'हिशेबाचे पक्के', line: `${month}मधली ${n} पेमेंट, सगळी एका ठिकाणी.` };
  }
};
const mr: Copy = {
  headline(p, { month, before, soFar }) {
    const than = soFar ? `${p.till} ${before}पर्यंत` : before;
    return { name: soFar ? `${month}, आतापर्यंत` : `तुमचा ${month}`, title: rupees(p.total), line: lines(`${p.count} पेमेंट.`, p.before && (p.before.way === 'same' ? `${than}${soFar ? ' होता' : ''} तेवढाच खर्च.` : `${than}च्या तुलनेत ${p.before.percent}% ${p.before.way === 'less' ? 'कमी' : 'जास्त'}.`)) };
  },
  danger: (p) => ({ name: 'तुमचा डेंजर झोन', title: `${weekdayName(p.weekday, MR)}${hoursMr(p)}`, line: `या वेळेत ${rupees(p.spent)} गेले, जेवण आणि शॉपिंगच्या खर्चाचे ${p.percent}%.` }),
  loyal(p) {
    const times = p.food ? `${p.visits} ऑर्डर` : `${p.visits} वेळा`;
    const line = `एकूण ${rupees(p.spent)},\nदर वेळी साधारण ${rupees(p.each)}.`;
    return { name: 'सगळ्यात जास्त इथूनच', ...(isShort(p.shop) ? { title: `${p.shop}, ${times}`, line } : { title: `एकच दुकान, ${times}`, line: `${p.shop}: ${line}` }) };
  },
  leak: (p) => ({ name: 'नकळत गेलेले पैसे', title: `छोट्या पेमेंटमध्ये ${rupees(p.spent)}`, line: `${rupees(p.under)} पेक्षा कमी रकमेची ${p.count} पेमेंट.\nप्रवासाचा खर्च यात नाही.` }),
  veto(p) {
    const most = named(p);
    const plans = p.cancelled.length;
    return { name: 'नकाराची ट्रॉफी', title: `नकार देऊन ${skipAmount(MR, p)} खर्च केले नाहीत`, line: lines(`${p.count} वेळा नाही म्हटलं.`, plans ? `${plans} प्लॅन बंद ${plans === 1 ? 'केला' : 'केले'}.` : most && `सगळ्यात मोठी गोष्ट: ${itemWords(MR, most.item)}, ${skipAmount(MR, most)}.`) };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const moved = was === now ? now : `${was} ते ${now}`;
    const from = lines(p.fromPlan > 0 && `${rupees(p.fromPlan)} तुमच्या प्लॅनमधून${p.fromSkips > 0 ? ',' : '.'}`, p.fromSkips > 0 && `${rupees(p.fromSkips)} नकार देऊन.`);
    return { name: 'ध्येयाचा वेग', counted: `${rupees(p.target)} पैकी ${rupees(p.saved)}`, ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}`, line: from } : { title: `${moved} पर्यंत`, line: `${p.goal}.\n${from}` }) };
  },
  badge: (p, m) => ({ name: `${m.month}चा बॅज`, ...badgeMr(p, m) }),
};

const COPY: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };

function edited(words: Words, edit?: { title?: string; line?: string }): Words {
  if (!edit) return words;
  return { ...words, name: edit.title ?? words.name, line: edit.line ?? words.line, ...(edit.line && { counted: undefined }) };
}

export function storyWords(p: Page, { at, soFar }: Recap, lang: Lang): Words {
  const say = COPY[lang];
  const months: Months = { month: monthName(at, lang), before: monthName(new Date(at.getFullYear(), at.getMonth() - 1, 1), lang), soFar };
  switch (p.is) {
    case 'feature': {
      const d = display(p, at, lang);
      return { name: d.title, title: d.hero, line: d.line };
    }
    case 'headline': return say.headline(p, months);
    case 'danger': return edited(say.danger(p), p.edit);
    case 'loyal': return edited(say.loyal(p), p.edit);
    case 'leak': return edited(say.leak(p), p.edit);
    case 'veto': return edited(say.veto(p), p.edit);
    case 'goal': return edited(say.goal(p), p.edit);
    case 'badge': return say.badge(p, months);
  }
}
