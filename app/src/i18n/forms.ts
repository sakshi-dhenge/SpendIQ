import { inEvery } from './every.ts';
import { mr as joined } from './words.ts';

/** What stands on the charts of `features/talk/charts/`, beside the titles in `pictures.ts`. Names come as they are written, so no line bends one. */
type Copy = {
  /** The step, day or place whose usual payment is the largest. */ dearest: (name: string) => string;
  /** The largest cell of a table. */ cell: (row: string, column: string) => string; topWeek: (week: string, times: boolean) => string;
  /** The months before this one, after what this one came to. */ monthsWere: (months: { name: string; amount: string }[]) => string;
  /** The budget with the most left. */ mostLeft: (budget: string) => string; /** The same, as the answer. */ mostLeftSay: (budget: string, amount: string) => string;
  spent: string; count: string; average: string; all: string;
  /** The step of a picture, where two of one form stand beside each other. It has a fifth of the card's width. */
  by: Record<'month' | 'week' | 'day' | 'weekday' | 'hour' | 'budget' | 'place', string>;
};
export const formCopy = inEvery<Copy>('formCopy', {
  'en-IN': {
    dearest: (name) => `Largest payments: ${name}`, cell: (row, column) => `The most was ${row} in ${column}`,
    mostLeft: (budget) => `${budget} has the most left`, mostLeftSay: (budget, amount) => `${budget} has the most left, **${amount}**.`,
    monthsWere: (all) => `${all.map((m, i) => (i ? `${m.name} ${m.amount}` : `${m.name} was ${m.amount}`)).join(' and ')}.`,
    topWeek: (week, times) => `${week} ${times ? 'had the most payments' : 'cost the most'}`,
    spent: 'Spent', count: 'Payments', average: 'Each', all: 'Total',
    by: { month: 'By month', week: 'By week', day: 'By day', weekday: 'By weekday', hour: 'By time', budget: 'By budget', place: 'By place' },
  },
  'hi-IN': {
    dearest: (name) => `सबसे बड़े पेमेंट: ${name}`, cell: (row, column) => `सबसे ज़्यादा: ${row}, ${column}`,
    mostLeft: (budget) => `सबसे ज़्यादा बाकी: ${budget}`, mostLeftSay: (budget, amount) => `${budget} में सबसे ज़्यादा बाकी है, **${amount}**।`,
    monthsWere: (all) => `${all.map((m) => `${m.name} में ${m.amount}`).join(' और ')} खर्च हुए थे।`,
    topWeek: (week, times) => `सबसे ज़्यादा ${times ? 'पेमेंट' : 'खर्च'}: ${week}`,
    spent: 'खर्च', count: 'पेमेंट', average: 'हर बार', all: 'कुल',
    by: { month: 'महीने', week: 'हफ़्ते', day: 'दिन', weekday: 'वार', hour: 'समय', budget: 'बजट', place: 'जगह' },
  },
  'mr-IN': {
    dearest: (name) => `सर्वात मोठे पेमेंट: ${name}`, cell: (row, column) => `सर्वात जास्त: ${row}, ${column}`,
    mostLeft: (budget) => `सर्वात जास्त शिल्लक: ${budget}`, mostLeftSay: (budget, amount) => `${budget}: सर्वात जास्त शिल्लक, **${amount}**.`,
    monthsWere: (all) => `${all.map((m) => `${joined(m.name, 'मध्ये')} ${m.amount}`).join(' आणि ')} खर्च झाले होते.`,
    topWeek: (week, times) => `सर्वात जास्त ${times ? 'पेमेंट' : 'खर्च'}: ${week}`,
    spent: 'खर्च', count: 'पेमेंट्स', average: 'दर वेळी', all: 'एकूण',
    by: { month: 'महिने', week: 'आठवडे', day: 'दिवस', weekday: 'वार', hour: 'वेळ', budget: 'बजेट', place: 'ठिकाण' },
  },
});
