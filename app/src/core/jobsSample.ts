import type { Price, Watch } from './jobs.ts';

const at = (day: number, time: string) => `2026-12-${String(day).padStart(2, '0')}T${time}:00`;

/** Invented for the sample month, and never shown to a person with their own spends. Prices agree with `core/shopSample.ts`, and there is one for each part of the sample day. */
const amazon = (day: number, time: string, price: number): Price => ({ at: at(day, time), price, shop: 'Amazon', sample: true });
const decathlon = (day: number, time: string, price: number): Price => ({ at: at(day, time), price, shop: 'Decathlon', sample: true });

export const sampleWatches: Watch[] = [
  {
    id: 'sample-headphones', item: { query: 'headphones' }, limit: { paise: 150_000, inclusive: true }, addedAt: at(17, '21:10'),
    seen: [amazon(17, '21:10', 199_900), amazon(22, '09:15', 189_900), amazon(26, '07:40', 149_900), amazon(26, '12:50', 149_900), amazon(26, '18:20', 149_900), amazon(26, '22:10', 149_900)],
  },
  {
    id: 'sample-shoes', item: { query: 'running shoes', size: '9' }, limit: { paise: 200_000, inclusive: false }, from: '2027-01-01', addedAt: at(25, '20:30'),
    seen: [decathlon(25, '20:30', 159_900), decathlon(26, '07:40', 159_900), decathlon(26, '12:50', 159_900), decathlon(26, '18:20', 159_900), decathlon(26, '21:05', 159_900)],
  },
];
