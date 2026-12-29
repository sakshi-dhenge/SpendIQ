import type { FeaturePage } from '../../brain/recap/types.ts';
import { rupees as money, shortDate } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { inEvery } from '../every.ts';

export type Display = { title: string; line: string; hero: string; rows?: [string, string][]; running?: number[] };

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
};
export const featureCopy = inEvery<FeatureCopy>('featureCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });

export function display({ fact: f }: FeaturePage, at: Date, lang: Lang): Display {
  const t = featureCopy[lang];
  const date = (n: number) => shortDate(new Date(at.getFullYear(), at.getMonth(), n), lang);
  const pair = (say: FeatureCopy['clock'], a: number, b: number): Display => {
    const ahead = a >= b ? 'a' : 'b';
    return { hero: money(Math.max(a, b)), rows: [[say.a, money(a)], [say.b, money(b)]], line: say.more[ahead](money(Math.abs(a - b))), title: say[ahead] };
  };
  switch (f.id) {
    case 'clock': return pair(t.clock, f.morning, f.night);
    case 'baskets': return pair(t.baskets, f.quick, f.grocery);
    case 'orders': return pair(t.orders, f.delivery, f.out);
    case 'weekend': return pair(t.weekend, f.weekends, f.weekdays);
    case 'busy': return { title: t.busy.title, hero: date(f.day), line: t.busy.line(f.count, f.places) };
    case 'gap': return { title: t.gap.title, hero: t.gap.days(f.days), line: t.gap.line(date(f.from), date(f.to)) };
    case 'journeys': return { title: t.journeys.title, hero: money(f.spent), line: t.journeys.line(f.count, money(f.spent / f.count)) };
    case 'repeat': return { title: t.repeat.title, hero: money(f.spent), line: f.place ? t.repeat.named(f.place, money(f.amount), f.times) : t.repeat.line(money(f.amount), f.times) };
    case 'three': return { title: t.three.title, hero: `${f.percent}%`, rows: f.amounts.map((n, i) => [String(i + 1), money(n)]), line: t.three.line };
    case 'halfway': return { title: t.halfway.title, hero: date(f.day), running: f.running, line: t.halfway.line(f.day, f.running.length - f.day) };
  }
}

export const dataLabel = (lang: Lang) => featureCopy[lang].label;
export const spokenRows = (d: Display) => d.rows?.map(([name, amount]) => `${name}, ${amount}`) ?? [];
