import { inEvery } from './every.ts';

/** What stands on the charts of `features/talk/charts/`, beside the titles in `pictures.ts`. Names come as they are written, so no line bends one. */
type Copy = {
  /** The step, day or place whose usual payment is the largest. */ dearest: (name: string) => string;
  /** The largest cell of a table. */ cell: (row: string, column: string) => string; topWeek: (week: string, times: boolean) => string;
  spent: string; count: string; average: string; all: string;
  /** The step of a picture, where two of one form stand beside each other. */
  by: Record<'month' | 'week' | 'day' | 'weekday' | 'hour' | 'budget' | 'place', string>;
};
export const formCopy = inEvery<Copy>('formCopy', {
  'en-IN': {
    dearest: (name) => `Largest payments: ${name}`, cell: (row, column) => `The most: ${row}, ${column}`,
    topWeek: (week, times) => `${week} ${times ? 'had the most payments' : 'cost the most'}`,
    spent: 'Spent', count: 'Payments', average: 'Each', all: 'Total',
    by: { month: 'Month by month', week: 'Week by week', day: 'Day by day', weekday: 'By weekday', hour: 'By time of day', budget: 'By budget', place: 'By place' },
  },
  'hi-IN': {
    dearest: (name) => `सबसे बड़े पेमेंट: ${name}`, cell: (row, column) => `सबसे ज़्यादा: ${row}, ${column}`,
    topWeek: (week, times) => `सबसे ज़्यादा ${times ? 'पेमेंट' : 'खर्च'}: ${week}`,
    spent: 'खर्च', count: 'पेमेंट', average: 'हर बार', all: 'कुल',
    by: { month: 'महीने के हिसाब से', week: 'हफ़्ते के हिसाब से', day: 'दिन के हिसाब से', weekday: 'वार के हिसाब से', hour: 'समय के हिसाब से', budget: 'बजट के हिसाब से', place: 'जगह के हिसाब से' },
  },
  'mr-IN': {
    dearest: (name) => `सर्वात मोठे पेमेंट: ${name}`, cell: (row, column) => `सर्वात जास्त: ${row}, ${column}`,
    topWeek: (week, times) => `सर्वात जास्त ${times ? 'पेमेंट' : 'खर्च'}: ${week}`,
    spent: 'खर्च', count: 'पेमेंट्स', average: 'दर वेळी', all: 'एकूण',
    by: { month: 'महिन्यानुसार', week: 'आठवड्यानुसार', day: 'दिवसानुसार', weekday: 'वारानुसार', hour: 'वेळेनुसार', budget: 'बजेटनुसार', place: 'ठिकाणानुसार' },
  },
});
