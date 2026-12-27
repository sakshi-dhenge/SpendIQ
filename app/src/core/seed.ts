import type { Category, Goal, Profile, Skip, Spend } from './types.ts';

/** Made-up December for the demo. Totals: food 5,160, shopping 2,350, groceries 4,100, travel 1,700. */
export const DEMO_NOW = '2026-12-26T23:04:00';

type Row = [day: number, merchant: string, categoryId: string, amount: number, time: string];
const ROWS: Row[] = [
  [1, 'Lunch thali', 'food', 180, '13:12'], [1, 'Milk and bread', 'groceries', 180, '19:40'], [1, 'Metro', 'travel', 60, '09:05'],
  [2, 'Tea and snacks', 'food', 120, '17:20'], [2, 'Metro', 'travel', 60, '09:02'],
  [4, 'Vegetables', 'groceries', 410, '19:55'], [4, 'Dinner order', 'food', 240, '21:10'],
  [5, 'Shirt', 'shopping', 899, '16:30'], [5, 'Lunch', 'food', 220, '13:45'], [5, 'Auto', 'travel', 121, '18:15'],
  [6, 'Weekly groceries', 'groceries', 640, '11:20'], [6, 'Dosa breakfast', 'food', 250, '09:30'],
  [7, 'Lunch', 'food', 150, '13:08'], [7, 'Metro', 'travel', 60, '09:04'],
  [8, 'Dinner order', 'food', 280, '20:50'], [8, 'Metro', 'travel', 60, '09:01'],
  [10, 'Groceries', 'groceries', 380, '19:30'], [10, 'Lunch', 'food', 180, '13:15'],
  [11, 'Dinner out', 'food', 620, '21:20'], [11, 'Cab', 'travel', 160, '23:05'],
  [12, 'Kurta', 'shopping', 951, '17:10'], [12, 'Lunch out', 'food', 359, '14:00'],
  [13, 'Weekly groceries', 'groceries', 720, '11:45'],
  [14, 'Lunch', 'food', 90, '13:10'], [14, 'Metro', 'travel', 60, '09:03'],
  [15, 'Dinner order', 'food', 200, '20:45'], [15, 'Metro', 'travel', 60, '09:06'],
  [17, 'Groceries', 'groceries', 230, '19:50'], [17, 'Lunch', 'food', 140, '13:20'], [17, 'Metro', 'travel', 60, '09:00'],
  [18, 'Pizza', 'food', 510, '20:30'], [18, 'Cab', 'travel', 180, '22:40'],
  [19, 'Groceries', 'groceries', 580, '12:10'], [19, 'Cab', 'travel', 380, '16:25'], [19, 'Breakfast', 'food', 160, '09:50'],
  [20, 'Phone cover', 'shopping', 500, '15:15'], [20, 'Dinner', 'food', 340, '20:40'],
  [21, 'Metro', 'travel', 60, '09:02'], [21, 'Tea', 'food', 30, '17:05'],
  [22, 'Groceries', 'groceries', 250, '19:35'], [22, 'Metro', 'travel', 60, '09:05'],
  [23, 'Dinner order', 'food', 281, '21:00'], [23, 'Cab', 'travel', 259, '19:10'],
  [24, 'Groceries', 'groceries', 400, '18:20'], [24, 'Dinner', 'food', 330, '21:15'],
  [25, 'Sweet shop', 'food', 480, '16:05'], [25, 'Groceries', 'groceries', 310, '11:30'], [25, 'Metro', 'travel', 60, '10:10'],
];

const day = (n: number, time: string) => `2026-12-${String(n).padStart(2, '0')}T${time}:00`;
const SOURCES = ['sms', 'statement', 'sms', 'upi_lite', 'receipt'] as const;

export const seedSpends: Spend[] = [
  ...ROWS.map(([d, merchant, categoryId, amount, time], i): Spend => ({
    id: `demo-${i}`,
    at: day(d, time),
    merchant,
    categoryId,
    amount,
    source: SOURCES[i % SOURCES.length],
    needsReview: merchant === 'Sweet shop',
    // Three flatmates bought this one together, so 580 is one part of it.
    ...(d === 19 && merchant === 'Groceries' && { shared: { paid: 1740, people: 3 } }),
  })),
  { id: 'demo-r1', at: '2026-11-27T08:00:00', merchant: 'Video streaming', categoryId: 'other', amount: 299, source: 'sms', repeats: true },
  { id: 'demo-r2', at: day(9, '08:00'), merchant: 'Music plan', categoryId: 'other', amount: 119, source: 'sms', repeats: true },
  { id: 'demo-r3', at: day(12, '08:00'), merchant: 'Gym membership', categoryId: 'other', amount: 1200, source: 'statement', repeats: true },
  { id: 'demo-r4', at: day(18, '08:00'), merchant: 'Cloud storage', categoryId: 'other', amount: 130, source: 'sms', repeats: true },
];

export const seedSkips: Skip[] = (
  [
    [3, 'Dinner order', 349, 'food'], [8, 'Dessert', 260, 'food'], [9, 'Coffee', 120, 'food'],
    [14, 'Snacks order', 299, 'food'], [16, 'Sunglasses', 799, 'shopping'], [21, 'Earphones case', 423, 'shopping'],
  ] as const
).map(([d, item, amount, categoryId], i) => ({ id: `demo-s${i}`, at: day(d, '21:00'), item, amount, categoryId }));

export const seedCategories: Category[] = [
  { id: 'food', name: 'Food', icon: 'food', limit: 6000, goal: { kind: 'limit' } },
  { id: 'shopping', name: 'Shopping', icon: 'shopping', limit: 4000, goal: { kind: 'limit' } },
  { id: 'groceries', name: 'Groceries', icon: 'groceries', limit: 5000, goal: { kind: 'save', amount: 1000, usual: 6000 } },
  { id: 'travel', name: 'Travel', icon: 'travel', limit: 2500, goal: { kind: 'limit' } },
];

export const seedGoal: Goal = { name: 'Goa trip', target: 22500, startedOn: '2026-11-28', planDays: 90, picture: 'sample:beach' };

export const seedProfile: Profile = {
  lang: 'en-IN',
  monthlyPay: 40000,
  monthlyHours: 176,
  watchedApps: ['in.swiggy.android', 'com.application.zomato', 'com.grofers.customerapp', 'in.amazon.mShop.android.shopping'],
};
