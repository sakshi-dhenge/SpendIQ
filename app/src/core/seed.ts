import type { Category, Goal, Profile, Skip, Spend, Told, Visit } from './types.ts';

/** Made-up December for the demo. Totals: food 5,160, shopping 2,350, groceries 4,100, travel 1,700. */
export const DEMO_NOW = '2026-12-26T23:04:00';

type Row = [day: number, merchant: string, categoryId: string, amount: number, time: string, item?: string];
const ROWS: Row[] = [
  [1, 'Udupi Café', 'food', 180, '13:12', 'Lunch thali'], [1, 'Shree Kirana', 'groceries', 180, '19:40', 'Milk and bread'], [1, 'Metro', 'travel', 60, '09:05'],
  [2, 'Tea stall', 'food', 120, '17:20', 'Tea and snacks'], [2, 'Metro', 'travel', 60, '09:02'],
  [4, 'Vegetable market', 'groceries', 410, '19:55'], [4, 'Swiggy', 'food', 240, '21:10', 'Dinner'],
  // Two places no rule knows and no budget covers, for the AI step to sort.
  [5, 'Smilecraftblr', 'other', 600, '11:30'], [5, 'Myntra', 'shopping', 899, '16:30', 'Shirt'], [5, 'Zomato', 'food', 220, '13:45', 'Lunch'], [5, 'Rapido', 'travel', 121, '18:15', 'Auto'],
  [6, 'DMart', 'groceries', 640, '11:20', 'Weekly groceries'], [6, 'Dosa Corner', 'food', 250, '09:30', 'Breakfast'],
  [7, 'Zomato', 'food', 150, '13:08', 'Lunch'], [7, 'Metro', 'travel', 60, '09:04'],
  [8, 'Swiggy', 'food', 280, '20:50', 'Dinner'], [8, 'Metro', 'travel', 60, '09:01'],
  [10, 'Blinkit', 'groceries', 380, '19:30'], [10, 'Swiggy', 'food', 180, '13:15', 'Lunch'],
  [11, 'Punjabi Dhaba', 'food', 620, '21:20', 'Dinner out'], [11, 'Uber', 'travel', 160, '23:05'],
  [12, 'AJIO', 'shopping', 951, '17:10', 'Kurta'], [12, 'Burger King', 'food', 359, '14:00', 'Lunch out'],
  [13, 'Trimtalesindirana', 'other', 350, '17:40'], [13, 'DMart', 'groceries', 720, '11:45', 'Weekly groceries'],
  [14, 'Udupi Café', 'food', 90, '13:10', 'Lunch'], [14, 'Metro', 'travel', 60, '09:03'],
  [15, 'Zomato', 'food', 200, '20:45', 'Dinner'], [15, 'Metro', 'travel', 60, '09:06'],
  [17, 'Blinkit', 'groceries', 230, '19:50'], [17, 'Udupi Café', 'food', 140, '13:20', 'Lunch'], [17, 'Metro', 'travel', 60, '09:00'],
  [18, 'Swiggy', 'food', 510, '20:30', 'Pizza'], [18, 'Uber', 'travel', 180, '22:40'],
  [19, 'BigBasket', 'groceries', 580, '12:10'], [19, 'Ola', 'travel', 380, '16:25'], [19, 'Dosa Corner', 'food', 160, '09:50', 'Breakfast'],
  [20, 'Amazon', 'shopping', 500, '15:15', 'Phone cover'], [20, 'Swiggy', 'food', 340, '20:40', 'Dinner'],
  [21, 'Metro', 'travel', 60, '09:02'], [21, 'Tea stall', 'food', 30, '17:05'],
  [22, 'Blinkit', 'groceries', 250, '19:35'], [22, 'Metro', 'travel', 60, '09:05'],
  [23, 'Swiggy', 'food', 281, '21:00', 'Dinner'], [23, 'Uber', 'travel', 259, '19:10'],
  [24, 'Zepto', 'groceries', 400, '18:20'], [24, 'Zomato', 'food', 330, '21:15', 'Dinner'],
  [25, 'Sweet shop', 'food', 480, '16:05'], [25, 'Blinkit', 'groceries', 310, '11:30'], [25, 'Metro', 'travel', 60, '10:10'],
];

const day = (n: number, time: string) => `2026-12-${String(n).padStart(2, '0')}T${time}:00`;
const SOURCES = ['sms', 'statement', 'sms', 'upi_lite', 'receipt'] as const;

/** One card whose bank says which it is, and one they are asked about once. */
const SAMPLE_CARD = 'SBI Card 82';
export const SAMPLE_BANK = 'IDFC First';
export const OTHER_SAMPLE_CARD = 'HDFC 34';
/** What a bank says of these besides the amount: the name it knows them by, where they stand, and the service in between. */
const SAID: Record<string, Pick<Spend, 'written' | 'where' | 'via'>> = {
  Metro: { written: 'Bangalore Metro Rail Corporation' }, DMart: { written: 'Avenue Supermarts Limited', where: 'Bengaluru' }, 'Burger King': { written: 'Restaurant Brands Asia', where: 'Bengaluru' },
  Rapido: { written: 'Roppen Transportation Services' }, Myntra: { via: 'Razorpay' }, 'Tea stall': { via: 'BharatPe' }, 'Udupi Café': { via: 'Paytm' }, 'Dosa Corner': { via: 'PhonePe' },
};
export const SAMPLE_GOAL = 'goa';
export const SAMPLE_SAFETY = 'safety';
const ON_CARD = ['DMart', 'Burger King', 'Smilecraftblr', 'Trimtalesindirana'];

/** The last balance came with the last payment, so nothing has to be worked out. The bill and what was bought after it make 8,460. */
export const seedTold: Told[] = [
  { kind: 'came', account: SAMPLE_BANK, at: '2026-11-01T09:12:00', amount: 40_000, pay: 'said' },
  { kind: 'came', account: SAMPLE_BANK, at: day(1, '08:55'), amount: 40_000, pay: 'said' },
  { kind: 'balance', account: SAMPLE_BANK, at: day(25, '16:05'), amount: 32_730 },
  { kind: 'bill', account: SAMPLE_CARD, at: day(18, '09:10'), amount: 6320, least: 320, due: '2027-01-05' },
  { kind: 'limit', account: SAMPLE_CARD, at: day(24, '18:20'), amount: 91_540 },
  { kind: 'name', account: SAMPLE_CARD, at: day(24, '18:20'), amount: 0, card: 'sbi_cashback' },
  // November's headphones, billed and paid, so nothing is owed on this one.
  { kind: 'bill', account: OTHER_SAMPLE_CARD, at: day(2, '10:00'), amount: 3499, least: 180, due: '2026-12-20' },
  { kind: 'limit', account: OTHER_SAMPLE_CARD, at: day(16, '11:05'), amount: 60_000 },
  { kind: 'bill paid', account: SAMPLE_BANK, at: day(16, '11:00'), amount: 3499 },
];

export const seedSpends: Spend[] = [
  ...ROWS.map(([d, merchant, categoryId, amount, time, item], i): Spend => ({
    id: `demo-${i}`,
    at: day(d, time),
    merchant,
    categoryId,
    amount,
    source: SOURCES[i % SOURCES.length],
    ...(SOURCES[i % SOURCES.length] === 'sms' && { card: true as const }),
    ...(item && { item }),
    how: SOURCES[i % SOURCES.length] === 'upi_lite' ? 'upi_lite' : [19, 24].includes(d) && ['BigBasket', 'Zepto'].includes(merchant) ? 'credit' : ON_CARD.includes(merchant) ? 'debit' : 'upi',
    ...SAID[merchant],
    ...(merchant === 'Sweet shop' && { needsReview: true }),
    // Bought on the card after its bill came. The rest left the bank.
    account: (d === 19 && merchant === 'BigBasket') || (d === 24 && merchant === 'Zepto') ? SAMPLE_CARD : SAMPLE_BANK,
    // Three flatmates bought this one together, so 580 is one part of it.
    ...(d === 19 && merchant === 'BigBasket' && { shared: { paid: 1740, people: 3 } }),
  })),
  { id: 'demo-sip', at: day(5, '08:00'), merchant: 'HDFC Mutual Fund', item: 'SIP', categoryId: 'other', amount: 3000, source: 'sms', how: 'autopay', goal: SAMPLE_SAFETY },
  { id: 'demo-emi', at: day(7, '08:00'), merchant: 'Bajaj Finance', item: 'Phone EMI', categoryId: 'other', amount: 2400, source: 'sms', how: 'autopay' },
  { id: 'demo-cover', at: day(15, '08:00'), merchant: 'HDFC Life', item: 'Term insurance', categoryId: 'other', amount: 850, source: 'sms', how: 'autopay' },
  { id: 'demo-r1', at: '2026-11-27T08:00:00', merchant: 'Video streaming', categoryId: 'other', amount: 299, source: 'sms', how: 'autopay', repeats: true },
  { id: 'demo-r2', at: day(9, '08:00'), merchant: 'Music plan', categoryId: 'other', amount: 119, source: 'sms', how: 'autopay', repeats: true },
  { id: 'demo-r3', at: day(12, '08:00'), merchant: 'Gym membership', categoryId: 'other', amount: 1200, source: 'statement', how: 'autopay', repeats: true },
  { id: 'demo-r4', at: day(18, '08:00'), merchant: 'Cloud storage', categoryId: 'other', amount: 130, source: 'sms', how: 'autopay', repeats: true },
];

export const seedSkips: Skip[] = (
  [
    [3, 'Dinner order', 349, 'food', 'Swiggy'], [8, 'Dessert', 260, 'food', 'Zomato'], [9, 'Coffee', 120, 'food'],
    [14, 'Snacks order', 299, 'food', 'Zomato'], [16, 'Sunglasses', 799, 'shopping', 'Amazon'], [21, 'Earphones case', 423, 'shopping', 'Amazon'],
  ] as const
).map(([d, item, amount, categoryId, shop], i) => ({ id: `demo-s${i}`, at: day(d, '21:00'), item, amount, categoryId, goal: amount, ...(shop && { shop }) }));

export const seedCategories: Category[] = [
  { id: 'food', name: 'Food', icon: 'food', limit: 6000, goal: { kind: 'limit' } },
  { id: 'shopping', name: 'Shopping', icon: 'shopping', limit: 4000, goal: { kind: 'limit' } },
  { id: 'groceries', name: 'Groceries', icon: 'groceries', limit: 5000, goal: { kind: 'save', amount: 1000, usual: 6000 } },
  { id: 'travel', name: 'Travel', icon: 'travel', limit: 2500, goal: { kind: 'limit' } },
];

/** Put in on two paydays and after each skip. The flight, a payment of November, came out of it. */
export const seedGoal: Goal = {
  id: SAMPLE_GOAL, name: 'Goa trip', target: 22500, startedOn: '2026-10-29', planDays: 120, picture: 'sample:beach',
  wallet: [
    { id: 'pay-2026-11-01', at: '2026-11-01T09:40:00', amount: 3500, by: 'pay' }, { id: 'pay-2026-12-01', at: day(1, '19:20'), amount: 3500, by: 'pay' },
    ...seedSkips.map(({ id, at, amount }) => ({ id, at, amount, by: 'skip' as const })),
  ],
};

/** Fed by the monthly mutual fund, so it takes nothing from what is free. */
export const seedOtherGoals: Goal[] = [{ id: SAMPLE_SAFETY, name: 'Emergency money', target: 50000, startedOn: '2026-10-01', planDays: 364, wallet: [] }];

export const seedProfile: Profile = {
  lang: 'en-IN',
  monthlyPay: 40000,
};

/** Five looks at one app in the sample's last week. Two of them ended in an order. */
export const seedVisits: Visit[] = ['19T21:05', '20T20:32', '22T13:10', '23T20:51', '25T22:18'].map((at) => ({ pkg: 'in.swiggy.android', at: Date.parse(`2026-12-${at}:00`) }));

/** Banners the sample month was shown. Five ended in the skips above, four in the orders of that evening, and two in neither. */
export const seedNudges: Visit[] = (
  [
    ['in.swiggy.android', '03T20:58'], ['com.application.zomato', '08T20:58'], ['com.application.zomato', '14T20:58'], ['in.amazon.mShop.android.shopping', '16T20:58'],
    ['in.swiggy.android', '18T20:21'], ['in.swiggy.android', '20T20:32'], ['in.amazon.mShop.android.shopping', '21T20:58'], ['in.swiggy.android', '22T13:10'],
    ['in.swiggy.android', '23T20:51'], ['com.application.zomato', '24T21:06'], ['in.swiggy.android', '25T22:18'],
  ] as const
).map(([pkg, at]) => ({ pkg, at: Date.parse(`2026-12-${at}:00`) }));
