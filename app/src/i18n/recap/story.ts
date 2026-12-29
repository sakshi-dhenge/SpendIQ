import type { AheadPage, CoverPage, DecidePage, HabitPage, Page, Recap, StoryPage, UnboughtPage } from '../../brain/recap/index.ts';
import { count, dueDay, longDate, monthName, onDate, rupees } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { itemWords } from '../items.ts';

/** A headline of a few words, and at most one plain line. */
export type Words = { title: string; /** How many payments, and what they came to. */ counted?: string; line: string };

/** A name longer than this goes into the line, because a headline has two lines at most. */
const SHORT = 16;
const isShort = (x: string) => x.length <= SHORT;
const big = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const mostlyLate = (p: HabitPage) => p.of === 'orders' && p.late !== undefined && p.late * 2 >= p.count;

type Copy = {
  cover(p: CoverPage, r: Recap): Words;
  story(p: StoryPage, r: Recap): Words;
  habit(p: HabitPage, r: Recap): Words;
  unbought(p: UnboughtPage, r: Recap): Words;
  decide(p: DecidePage, r: Recap): Words;
  ahead(p: AheadPage, r: Recap): Words;
  decided(p: DecidePage, how: 'kept' | 'cancelled'): Words;
};
const monthsOf = (r: Recap, lang: Lang) => ({ month: monthName(r.at, lang), before: monthName(new Date(r.at.getFullYear(), r.at.getMonth() - 1, 1), lang) });

const EN = 'en-IN';
const en: Copy = {
  cover: (p, r) => ({ title: `Your ${monthsOf(r, EN).month}`, counted: `${count(p.count, 'payment')}, ${rupees(p.total)} in all`, line: r.soFar ? `Up to ${longDate(r.at, EN)}.` : '' }),
  story(p, r) {
    const { month, before } = monthsOf(r, EN);
    return { title: `One big buy in ${before}.`, line: `${big(p.big.item ?? p.big.shop)}, ${rupees(p.big.amount)}. Leave it out, and ${month}${r.soFar ? ' so far' : ''} is ${rupees(p.without.more)} higher.` };
  },
  habit(p, r) {
    if (p.of === 'cabs') return { title: `${p.count} cabs, ${count(p.metro.count, 'metro ride')}.`, line: `${rupees(p.spent)} by cab, and ${rupees(p.metro.spent)} by metro.` };
    if (mostlyLate(p)) return { title: 'Dinner came to your door.', line: p.late === p.count ? `${p.count} food orders, all after 8 pm.` : `${p.count} food orders, and ${p.late} came after 8 pm.` };
    return { title: `${p.count} food orders.`, line: `${rupees(p.spent)} in all.${p.before ? ` ${monthsOf(r, EN).before} had ${p.before.count}${r.soFar ? ' by the same day' : ''}.` : ''}` };
  },
  unbought(p) {
    const { item, amount, on, budget, thing } = p.largest;
    return {
      title: budget === 'shopping' || thing === 'sunglasses' ? 'Left in the shop.' : 'You passed on this.',
      line: `${item ? `${big(item)}, ${rupees(amount)}` : `${rupees(amount)} not spent`}, ${onDate(on, EN)}.${p.count > 1 ? ` One of ${p.count} things you skipped.` : ''}`,
    };
  },
  decide({ charge, opened }) {
    const goes = `${rupees(charge.amount)} leaves ${dueDay(charge.inDays, charge.on, EN)}.${opened ? ` Last opened ${onDate(opened, EN)}.` : ''}`;
    return isShort(charge.merchant) ? { title: `${charge.merchant}: keep it?`, line: goes } : { title: 'Keep it, or stop it?', line: `${charge.merchant}: ${goes}` };
  },
  ahead({ end }) {
    if (end.how === 'left') return { title: `${rupees(end.left)} left this month.`, line: 'That is across all your budgets.' };
    const by = `Likely by ${longDate(end.on, EN)}.`;
    if (end.how === 'on_track') return isShort(end.goal) ? { title: `${end.goal} is on track.`, line: by } : { title: 'Your goal is on track.', line: `${end.goal}. ${by}` };
    const days = `${count(end.days, 'day')} early`;
    const line = `${by} You skipped ${count(end.skips, 'thing')}.`;
    return isShort(end.goal) ? { title: `${end.goal}, ${days}.`, line } : { title: `${big(days)}.`, line: `${end.goal}. ${line}` };
  },
  decided: ({ charge }, how) => ({ title: how === 'kept' ? 'You’re keeping it.' : 'You cancelled it.', line: `${charge.merchant}, ${rupees(charge.amount)}.` }),
};

const HI = 'hi-IN';
const hi: Copy = {
  cover: (p, r) => ({ title: `आपका ${monthsOf(r, HI).month}`, counted: `${p.count} पेमेंट, कुल ${rupees(p.total)}`, line: r.soFar ? `${longDate(r.at, HI)} तक।` : '' }),
  story(p, r) {
    const { month, before } = monthsOf(r, HI);
    return { title: `${before} की एक बड़ी ख़रीद`, line: `${p.big.item ? itemWords(HI, p.big.item) : p.big.shop}, ${rupees(p.big.amount)}। इसे हटा दें, तो ${month}${r.soFar ? ' अब तक' : ''} ${rupees(p.without.more)} ज़्यादा है।` };
  },
  habit(p, r) {
    if (p.of === 'cabs') return { title: `${p.count} कैब, ${p.metro.count} मेट्रो`, line: `कैब में ${rupees(p.spent)}, और मेट्रो में ${rupees(p.metro.spent)}।` };
    if (mostlyLate(p)) return { title: 'रात का खाना घर आया', line: p.late === p.count ? `खाने के ${p.count} ऑर्डर, सब रात 8 बजे के बाद।` : `खाने के ${p.count} ऑर्डर, इनमें से ${p.late} रात 8 बजे के बाद।` };
    return { title: `खाने के ${p.count} ऑर्डर`, line: `कुल ${rupees(p.spent)}।${p.before ? ` ${monthsOf(r, HI).before} में ${r.soFar ? 'इसी तारीख़ तक ' : ''}${p.before.count} थे।` : ''}` };
  },
  unbought(p) {
    const { item, amount, on, budget, thing } = p.largest;
    return {
      title: budget === 'shopping' || thing === 'sunglasses' ? 'दुकान में ही छोड़ आए' : 'यह नहीं लिया',
      line: `${item ? `${itemWords(HI, item)}, ${rupees(amount)}` : `${rupees(amount)} खर्च नहीं हुए`}, ${longDate(on, HI)}।${p.count > 1 ? ` ऐसी ${p.count} चीज़ें नहीं लीं।` : ''}`,
    };
  },
  decide({ charge, opened }) {
    const goes = `${rupees(charge.amount)} ${dueDay(charge.inDays, charge.on, HI)} जाएँगे।${opened ? ` पिछली बार ${onDate(opened, HI)} खोला था।` : ''}`;
    return isShort(charge.merchant) ? { title: `${charge.merchant}: रखना है?`, line: goes } : { title: 'रखना है या बंद करना है?', line: `${charge.merchant}: ${goes}` };
  },
  ahead({ end }) {
    if (end.how === 'left') return { title: `इस महीने ${rupees(end.left)} बाकी`, line: 'सारे बजट मिलाकर।' };
    const by = `${longDate(end.on, HI)} तक पूरा हो सकता है।`;
    if (end.how === 'on_track') return isShort(end.goal) ? { title: `${end.goal}: सही राह पर`, line: by } : { title: 'लक्ष्य सही राह पर है', line: `${end.goal}। ${by}` };
    const days = `${end.days} दिन पहले`;
    const line = `${by} आपने ${end.skips} चीज़ें नहीं लीं।`;
    return isShort(end.goal) ? { title: `${end.goal}, ${days}`, line } : { title: days, line: `${end.goal}। ${line}` };
  },
  decided: ({ charge }, how) => ({ title: how === 'kept' ? 'इसे रख रहे हैं' : 'आपने बंद कर दिया', line: `${charge.merchant}, ${rupees(charge.amount)}।` }),
};

const MR = 'mr-IN';
const mr: Copy = {
  cover: (p, r) => ({ title: `तुमचा ${monthsOf(r, MR).month}`, counted: `${p.count} पेमेंट, एकूण ${rupees(p.total)}`, line: r.soFar ? `${longDate(r.at, MR)}पर्यंत.` : '' }),
  story(p, r) {
    const { month, before } = monthsOf(r, MR);
    return { title: `${before}मधली एक मोठी खरेदी`, line: `${p.big.item ? itemWords(MR, p.big.item) : p.big.shop}, ${rupees(p.big.amount)}. ती वगळली, तर ${month}${r.soFar ? ' आतापर्यंत' : ''} ${rupees(p.without.more)} जास्त आहे.` };
  },
  habit(p, r) {
    if (p.of === 'cabs') return { title: `${p.count} कॅब, ${p.metro.count} मेट्रो`, line: `कॅबला ${rupees(p.spent)}, आणि मेट्रोला ${rupees(p.metro.spent)}.` };
    if (mostlyLate(p)) return { title: 'रात्रीचं जेवण घरी आलं', line: p.late === p.count ? `जेवणाच्या ${p.count} ऑर्डर, सगळ्या रात्री 8 नंतर.` : `जेवणाच्या ${p.count} ऑर्डर, त्यातल्या ${p.late} रात्री 8 नंतर.` };
    return { title: `जेवणाच्या ${p.count} ऑर्डर`, line: `एकूण ${rupees(p.spent)}.${p.before ? ` ${monthsOf(r, MR).before}मध्ये ${r.soFar ? 'याच तारखेपर्यंत ' : ''}${p.before.count} होत्या.` : ''}` };
  },
  unbought(p) {
    const { item, amount, on, budget, thing } = p.largest;
    return {
      title: budget === 'shopping' || thing === 'sunglasses' ? 'दुकानातच राहिलं' : 'हे घेतलं नाही',
      line: `${item ? `${itemWords(MR, item)}, ${rupees(amount)}` : `${rupees(amount)} खर्च झाले नाहीत`}, ${longDate(on, MR)}.${p.count > 1 ? ` अशा ${p.count} गोष्टी घेतल्या नाहीत.` : ''}`,
    };
  },
  decide({ charge, opened }) {
    const goes = `${rupees(charge.amount)} ${dueDay(charge.inDays, charge.on, MR)} जातील.${opened ? ` शेवटचं ${onDate(opened, MR)} उघडलं होतं.` : ''}`;
    return isShort(charge.merchant) ? { title: `${charge.merchant}: ठेवायचं?`, line: goes } : { title: 'ठेवायचं की बंद करायचं?', line: `${charge.merchant}: ${goes}` };
  },
  ahead({ end }) {
    if (end.how === 'left') return { title: `या महिन्यात ${rupees(end.left)} शिल्लक`, line: 'सगळी बजेट मिळून.' };
    const by = `${longDate(end.on, MR)}पर्यंत पूर्ण होऊ शकतं.`;
    if (end.how === 'on_track') return isShort(end.goal) ? { title: `${end.goal}: योग्य मार्गावर`, line: by } : { title: 'ध्येय योग्य मार्गावर आहे', line: `${end.goal}. ${by}` };
    const days = `${end.days} दिवस आधी`;
    const line = `${by} तुम्ही ${end.skips} गोष्टी घेतल्या नाहीत.`;
    return isShort(end.goal) ? { title: `${end.goal}, ${days}`, line } : { title: days, line: `${end.goal}. ${line}` };
  },
  decided: ({ charge }, how) => ({ title: how === 'kept' ? 'हे ठेवताय' : 'तुम्ही बंद केलं', line: `${charge.merchant}, ${rupees(charge.amount)}.` }),
};

export const storyCopy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };

export function storyWords(p: Page, r: Recap, lang: Lang): Words {
  const say = storyCopy[lang];
  switch (p.is) {
    case 'cover': return say.cover(p, r);
    case 'story': return say.story(p, r);
    case 'habit': return say.habit(p, r);
    case 'unbought': return say.unbought(p, r);
    case 'decide': return say.decide(p, r);
    case 'ahead': return say.ahead(p, r);
  }
}
