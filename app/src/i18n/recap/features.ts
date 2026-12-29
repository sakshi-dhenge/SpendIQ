import type { FeaturePage, Inside } from '../../brain/recap/types.ts';
import { rupees as money, shortDate } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';

type Caption = { title: string; line: string };
export type Display = Caption & { hero: string; rows?: [string, string][]; running?: number[] };

/** Two sums side by side are named by the larger one, and `more` says by how much it is ahead of the other. */
const en = {
  label: 'In figures',
  clock: { a: 'Before noon', b: 'After 9 pm', more: { a: (by: string) => `${by} more than after 9 at night.`, b: (by: string) => `${by} more than before noon.` } },
  baskets: { a: 'Quick delivery', b: 'Grocery shops', more: { a: (by: string) => `${by} more than at grocery shops.`, b: (by: string) => `${by} more than on quick delivery apps.` } },
  orders: { a: 'Food apps', b: 'Restaurants', more: { a: (by: string) => `${by} more than at restaurants.`, b: (by: string) => `${by} more than on food apps.` } },
  weekend: { a: 'Weekends', b: 'Weekdays', more: { a: (by: string) => `${by} more than all the weekdays together.`, b: (by: string) => `${by} more than all the weekends together.` } },
  busy: { title: 'The busiest day', line: (count: number, places: number) => `${count} payments at ${places} places in one day.` },
  gap: { title: 'The longest break', days: (n: number) => `${n} days`, line: (from: string, to: string) => `Nothing was paid to a food app from ${from} to ${to}.` },
  journeys: { title: 'Cabs, all together', line: (count: number, each: string) => `${count} payments, about ${each} each time.` },
  repeat: {
    title: 'Same place, same price', line: (amount: string, times: number) => `${amount} at the same place, ${times} times.`,
    named: (place: string, amount: string, times: number) => `${amount} at ${place}, ${times} times.`,
  },
  three: { title: 'The biggest three', line: 'That much of your spending at shops was in just these payments.' },
  halfway: { title: 'Half of it, gone by', line: (days: number, rest: number) => `The first half of your shop spending took ${days} days. The rest took ${rest}.` },
  /** Pages with words of their own. These are what the AI may word again. */
  danger: { title: 'Peak hours', line: (spent: string, of: string) => `${spent} of ${of} on food and shopping went in these hours.` },
  loyal: { title: 'Return visits', line: (spent: string, each: string) => `${spent} in all, about ${each} each time.` },
  leak: { title: 'Small payments', line: (count: number, under: string) => `${count} payments under ${under}, excluding travel.` },
  veto: { title: 'Not spent', line: (count: number) => `You said no ${count === 1 ? 'once' : `${count} times`} this month.` },
  goal: { title: 'Towards the goal', line: (there: string, of: string) => `${there} of ${of} is there now.` },
};
export type FeatureCopy = typeof en;

const hi: FeatureCopy = {
  label: 'आँकड़े',
  clock: { a: 'सुबह से दोपहर', b: 'रात 9 के बाद', more: { a: (by) => `रात 9 के बाद के खर्च से ${by} ज़्यादा।`, b: (by) => `सुबह से दोपहर तक के खर्च से ${by} ज़्यादा।` } },
  baskets: { a: 'झटपट डिलीवरी', b: 'किराना दुकानें', more: { a: (by) => `किराना दुकानों से ${by} ज़्यादा।`, b: (by) => `झटपट डिलीवरी ऐप से ${by} ज़्यादा।` } },
  orders: { a: 'फ़ूड ऐप', b: 'रेस्तराँ', more: { a: (by) => `रेस्तराँ से ${by} ज़्यादा।`, b: (by) => `फ़ूड ऐप से ${by} ज़्यादा।` } },
  weekend: { a: 'शनिवार-रविवार', b: 'बाकी दिन', more: { a: (by) => `बाकी सारे दिनों के कुल खर्च से ${by} ज़्यादा।`, b: (by) => `सारे शनिवार-रविवार के कुल खर्च से ${by} ज़्यादा।` } },
  busy: { title: 'सबसे व्यस्त दिन', line: (count, places) => `एक ही दिन में ${places} जगहों पर ${count} पेमेंट।` },
  gap: { title: 'सबसे लंबा ब्रेक', days: (n) => `${n} दिन`, line: (from, to) => `${from} से ${to} तक फ़ूड ऐप को कोई पेमेंट नहीं।` },
  journeys: { title: 'कैब का कुल खर्च', line: (count, each) => `${count} पेमेंट, हर बार करीब ${each}।` },
  repeat: { title: 'वही जगह, वही रकम', line: (amount, times) => `एक ही जगह ${amount}, ${times} बार।`, named: (place, amount, times) => `${place} पर ${amount}, ${times} बार।` },
  three: { title: 'तीन सबसे बड़े पेमेंट', line: 'दुकानों पर हुए खर्च का इतना हिस्सा बस इन्हीं पेमेंट में था।' },
  halfway: { title: 'आधा खर्च इस दिन तक', line: (days, rest) => `दुकानों का आधा खर्च ${days} दिन में हुआ, बाकी आधा ${rest} दिन में।` },
  danger: { title: 'सबसे ज़्यादा खर्च कब', line: (spent, of) => `खाने और शॉपिंग के ${of} में से ${spent} इन्हीं घंटों में खर्च हुए।` },
  loyal: { title: 'बार-बार यहाँ', line: (spent, each) => `कुल ${spent}, हर बार करीब ${each}।` },
  leak: { title: 'छोटे पेमेंट', line: (count, under) => `सफ़र को छोड़कर ${under} से कम के ${count} पेमेंट।` },
  veto: { title: 'खर्च नहीं हुए', line: (count) => `आपने इस महीने ${count} बार मना किया।` },
  goal: { title: 'लक्ष्य की ओर', line: (there, of) => `${of} में से ${there} अब मौजूद हैं।` },
};

const mr: FeatureCopy = {
  label: 'आकडे',
  clock: { a: 'सकाळ ते दुपार', b: 'रात्री 9 नंतर', more: { a: (by) => `रात्री 9 नंतरच्या खर्चापेक्षा ${by} जास्त.`, b: (by) => `सकाळ ते दुपारच्या खर्चापेक्षा ${by} जास्त.` } },
  baskets: { a: 'झटपट डिलिव्हरी', b: 'किराणा दुकानं', more: { a: (by) => `किराणा दुकानांपेक्षा ${by} जास्त.`, b: (by) => `झटपट डिलिव्हरी ॲपपेक्षा ${by} जास्त.` } },
  orders: { a: 'फूड ॲप', b: 'रेस्टॉरंट', more: { a: (by) => `रेस्टॉरंटपेक्षा ${by} जास्त.`, b: (by) => `फूड ॲपपेक्षा ${by} जास्त.` } },
  weekend: { a: 'शनिवार-रविवार', b: 'इतर दिवस', more: { a: (by) => `इतर सगळ्या दिवसांच्या एकूण खर्चापेक्षा ${by} जास्त.`, b: (by) => `सगळ्या शनिवार-रविवारच्या एकूण खर्चापेक्षा ${by} जास्त.` } },
  busy: { title: 'सगळ्यात धावपळीचा दिवस', line: (count, places) => `एकाच दिवशी ${places} ठिकाणी ${count} पेमेंट्स.` },
  gap: { title: 'सगळ्यात मोठा ब्रेक', days: (n) => `${n} दिवस`, line: (from, to) => `${from} ते ${to} फूड ॲपला एकही पेमेंट नाही.` },
  journeys: { title: 'कॅबचा एकूण खर्च', line: (count, each) => `${count} पेमेंट्स, दर वेळी साधारण ${each}.` },
  repeat: { title: 'तीच जागा, तीच रक्कम', line: (amount, times) => `एकाच ठिकाणी ${amount}, ${times} वेळा.`, named: (place, amount, times) => `${place}: ${amount}, ${times} वेळा.` },
  three: { title: 'तीन सगळ्यात मोठी पेमेंट्स', line: 'दुकानांवरच्या खर्चाचा एवढा वाटा फक्त या पेमेंट्सचा होता.' },
  halfway: { title: 'निम्मा खर्च या दिवसापर्यंत', line: (days, rest) => `दुकानांवरचा निम्मा खर्च ${days} दिवसांत झाला, उरलेला ${rest} दिवसांत.` },
  danger: { title: 'सगळ्यात जास्त खर्च कधी', line: (spent, of) => `जेवण आणि खरेदीच्या ${of} पैकी ${spent} याच वेळेत खर्च झाले.` },
  loyal: { title: 'पुन्हा इथे', line: (spent, each) => `एकूण ${spent}, दर वेळी साधारण ${each}.` },
  leak: { title: 'लहान पेमेंट्स', line: (count, under) => `प्रवास वगळता ${under} पेक्षा कमी रकमेची ${count} पेमेंट्स.` },
  veto: { title: 'खर्च झाले नाहीत', line: (count) => `तुम्ही या महिन्यात ${count} वेळा नाही म्हटलं.` },
  goal: { title: 'ध्येयाकडे', line: (there, of) => `${of} पैकी ${there} आता आहेत.` },
};
export const featureCopy: Record<Lang, FeatureCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };

/** The labels and the drawing stay on the phone, even when a different headline is chosen. */
export function display({ fact: f, edit }: FeaturePage & { edit?: Partial<Caption> }, at: Date, lang: Lang): Display {
  const t = featureCopy[lang];
  const date = (n: number) => shortDate(new Date(at.getFullYear(), at.getMonth(), n), lang);
  const pair = (say: FeatureCopy['clock'], a: number, b: number): Display => {
    const ahead = a >= b ? 'a' : 'b';
    // Its title names the sum above the line, so no other one can stand there.
    return { hero: money(Math.max(a, b)), rows: [[say.a, money(a)], [say.b, money(b)]], line: say.more[ahead](money(Math.abs(a - b))), ...edit, title: say[ahead] };
  };
  switch (f.id) {
    case 'clock': return pair(t.clock, f.morning, f.night);
    case 'baskets': return pair(t.baskets, f.quick, f.grocery);
    case 'orders': return pair(t.orders, f.delivery, f.out);
    case 'weekend': return pair(t.weekend, f.weekends, f.weekdays);
    case 'busy': return { title: t.busy.title, hero: date(f.day), line: t.busy.line(f.count, f.places), ...edit };
    case 'gap': return { title: t.gap.title, hero: t.gap.days(f.days), line: t.gap.line(date(f.from), date(f.to)), ...edit };
    case 'journeys': return { title: t.journeys.title, hero: money(f.spent), line: t.journeys.line(f.count, money(f.spent / f.count)), ...edit };
    case 'repeat': return {
      title: t.repeat.title, hero: money(f.spent), line: t.repeat.line(money(f.amount), f.times), ...edit,
      // The place is only ever named here, on the phone. Words from outside don't know it, so they don't replace this line.
      ...(f.place && { line: t.repeat.named(f.place, money(f.amount), f.times) }),
    };
    case 'three': return { title: t.three.title, hero: `${f.percent}%`, rows: f.amounts.map((n, i) => [String(i + 1), money(n)]), line: t.three.line, ...edit };
    case 'halfway': return { title: t.halfway.title, hero: date(f.day), running: f.running, line: t.halfway.line(f.day, f.running.length - f.day), ...edit };
  }
}

/** Only fixed words and figures, never the name of a shop, goal or skipped item. */
export function caption(p: Inside, at: Date, lang: Lang): Caption & { focus: string } {
  const t = featureCopy[lang];
  switch (p.is) {
    case 'feature': {
      const fact = p.fact.id === 'repeat' ? { ...p.fact, place: undefined } : p.fact;
      const { hero, title, line, rows } = display({ is: 'feature', fact }, at, lang);
      return { title, line, focus: fact.id === 'three' ? hero : [hero, ...(rows ?? []).map((r) => r.join(' '))].join(' · ') };
    }
    case 'danger': return { title: t.danger.title, focus: `${p.percent}%`, line: t.danger.line(money(p.spent), money(p.of)) };
    case 'loyal': return { title: t.loyal.title, focus: String(p.visits), line: t.loyal.line(money(p.spent), money(p.each)) };
    case 'leak': return { title: t.leak.title, focus: money(p.spent), line: t.leak.line(p.count, money(p.under)) };
    case 'veto': return { title: t.veto.title, focus: String(p.count), line: t.veto.line(p.count) };
    case 'goal': return { title: t.goal.title, focus: money(p.target), line: t.goal.line(money(p.saved), money(p.target)) };
  }
}

export const dataLabel = (lang: Lang) => featureCopy[lang].label;
export const spokenRows = (d: Display) => d.rows?.map(([name, amount]) => `${name}, ${amount}`) ?? [];
