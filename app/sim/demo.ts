import { WATCHABLE } from '../src/core/apps.ts';
import type { Goal, Skip, Spend, Visit, WalletRow } from '../src/core/types.ts';
import { Life, type Paid, type Person } from './life.ts';
import { days, plan } from './people.ts';

/**
 * The people the live demo opens as. The ones in `people.ts` and `more.ts` test the reader and are full of accidents. These three
 * are fitted for somebody who reads every number: October and November are what is usual for them, and December is written out.
 */
export type Demo = {
  id: 'student' | 'emis' | 'family';
  person: Person;
  /** What they usually spend in a month, from their October and November. */
  budgets: Record<'food' | 'shopping' | 'groceries' | 'travel', number>;
  goal: Goal;
  /** Another goal, fed by what they invest every month. */
  invests?: Goal;
  /** One payment for the goal, with the balances the bank told after it that much lower. */
  paidFor?: Pick<Spend, 'at' | 'merchant' | 'item' | 'amount'>;
  /** What they put in its virtual wallet, and when. */
  wallet: WalletRow[];
  skips: Skip[];
  nudges: Visit[];
  visits: Visit[];
  /** All their EMIs in a month. The first look had seen too little to know each of them. */
  emi?: number;
};

type Row = [date: number, time: string, shop: string, amount: number, how: 'upi' | 'card' | 'debit', more?: 'nudged' | { order: string }];
type Left = [date: number, time: string, shop: string, item: string, amount: number];
type Look = [date: number, time: string, shop: string];

/** A life without the messages that come late, come twice or fail. Those test the reader, and here they would only look like mistakes. */
function lifeOf(...a: ConstructorParameters<typeof Life>) {
  const l = new Life(...a);
  const { chance } = l.r;
  l.r.chance = (p) => chance(p) && p > 0.03;
  l.finance = true;
  return l;
}

/** Day 0 is 28 September. */
const inDecember = (date: number) => 63 + date;
const at = (date: number, time: string) => Date.parse(`2026-12-${String(date).padStart(2, '0')}T${time}:00`);
const MINUTE = 60_000;

function december(l: Life, rows: Row[]) {
  return rows.map(([date, time, shop, exact, how, more]) => {
    const [hour, minute] = time.split(':').map(Number);
    return { of: l.pay(inDecember(date), hour, shop, 0, how, { exact, minute, ...(typeof more === 'object' && more) }), nudged: more === 'nudged' };
  });
}
/**
 * What the phone would have counted: an order means its app was open a little before, and so does a skip. `looks` are the
 * times they opened a shop and left without either, and `quietly` the ones that got no banner.
 */
function phone(paid: { of: Paid; nudged: boolean }[], left: Left[], looks: Look[], quietly: Look[]): Pick<Demo, 'skips' | 'nudges' | 'visits'> {
  const app = (shop: string) => WATCHABLE.find((a) => a.name === shop);
  const visit = (shop: string, t: number): Visit => ({ pkg: app(shop)!.pkg, at: t });
  const skips = left.map(([date, time, shop, item, amount], i): Skip => ({ id: `skip-${i + 1}`, at: new Date(at(date, time)).toISOString(), item, amount, categoryId: app(shop)!.categoryId, shop, goal: 0 }));
  const orders = paid.filter((p) => app(p.of.place)).map((p, i) => ({ ...p, visit: visit(p.of.place, Math.floor(p.of.at / MINUTE) * MINUTE - (7 + (i * 5) % 9) * MINUTE) }));
  const shown = [...orders.filter((o) => o.nudged).map((o) => o.visit), ...skips.map((s) => visit(s.shop!, Date.parse(s.at) - 2 * MINUTE)), ...looks.map(([date, time, shop]) => visit(shop, at(date, time)))];
  const inOrder = (list: Visit[]) => [...list].sort((a, b) => a.at - b.at);
  return { skips, nudges: inOrder(shown), visits: inOrder([...shown, ...orders.filter((o) => !o.nudged).map((o) => o.visit), ...quietly.map(([date, time, shop]) => visit(shop, at(date, time)))]) };
}

/** The same, with what they put in the goal's wallet: on the days money came, and the first of the skips with each of these names. */
function saving(rows: [at: string, amount: number, by: 'pay' | 'free'][], items: string[], ...seen: Parameters<typeof phone>) {
  const { skips, ...rest } = phone(...seen);
  const sent = items.map((item) => skips.find((s) => s.item === item)!);
  const wallet: WalletRow[] = [...rows.map(([at, amount, by]) => ({ id: `${by}-${at.slice(0, 10)}`, at: new Date(at).toISOString(), amount, by })), ...sent.map(({ id, at, amount }) => ({ id, at, amount, by: 'skip' as const }))];
  return { ...rest, wallet, skips: skips.map((s) => (sent.includes(s) ? { ...s, goal: s.amount } : s)) };
}

/** Three EMIs, two pay-later apps, and a card bill that is never paid whole. */
function emis(): Demo {
  const l = lifeOf('Paying EMIs', { bank: 'AXIS', no: '5507', card: '9043', opens: 3500 }, { bank: 'YES', no: '4471', card: '4471', opens: 60000 });
  const { r } = l;
  const card = l.credit!;
  // What was on the card before the first message we can read.
  l.slip(l.at(0, 0, 1), 2600, '', '', '', card);
  const paid = december(l, [
    [2, '21:06', 'Swiggy', 284, 'card'], [3, '13:22', 'Anna Tiffin Centre', 70, 'upi'], [4, '20:48', 'Zomato', 326, 'card'], [5, '18:10', 'Ratnadeep Supermarket', 612, 'card'],
    [6, '20:31', 'Swiggy', 418, 'card', 'nudged'], [8, '13:18', 'Anna Tiffin Centre', 80, 'upi'], [9, '21:14', 'Swiggy', 263, 'card'], [10, '19:05', 'Zepto', 248, 'card'],
    [11, '20:57', 'Swiggy', 297, 'card', 'nudged'], [12, '16:40', 'Meesho', 598, 'card'], [12, '18:25', 'Ratnadeep Supermarket', 534, 'card'], [13, '20:22', 'Zomato', 455, 'card'],
    [15, '13:20', 'Anna Tiffin Centre', 70, 'upi'], [16, '21:09', 'Swiggy', 312, 'card', 'nudged'], [17, '19:30', 'Zepto', 196, 'card'], [18, '13:11', 'Anna Tiffin Centre', 80, 'upi'],
    [19, '20:36', 'Swiggy', 389, 'card', 'nudged'], [20, '11:45', 'Ratnadeep Supermarket', 447, 'card'], [22, '21:02', 'Swiggy', 276, 'card'], [23, '13:25', 'Anna Tiffin Centre', 70, 'upi'],
    [25, '20:18', 'Swiggy', 464, 'card', 'nudged'],
  ]);
  for (const day of [inDecember(-29), inDecember(1)]) l.fee(day, 500, 'Late payment fee', () => 'Late Payment Fee of INR 500.00 has been charged to your YES BANK Credit Card X4471. Pay on time to avoid charges.', card);
  l.fee(inDecember(12), 362, 'Finance charges', () => 'Finance Charges of INR 362.00 has been charged to your YES BANK Credit Card X4471.', card);
  for (const d of days(l)) {
    l.noise(d.i);
    const past = d.i < inDecember(1);
    if (d.date === 1) l.salary(d.i, 42000, 'DEMO CARE BPO PVT LTD');
    if (d.date === 2) l.apartByMandate(d.i, 3420, 'loan', 'BAJAJ FINANCE LTD', { from: 'VM-BAJAJF-S', text: 'We have received your EMI payment of Rs.3420 for loan account XXXX2207. Bajaj Finance' });
    if (d.date === 3) l.person(d.i, 9, 'SRINIVAS REDDY', 9500);
    if (d.date === 4) l.person(d.i, 19, 'SAVITRI REDDY', 12000);
    if (d.date === 5) l.apartByMandate(d.i, 5150, 'loan', 'HDB FINANCIAL SERVICES', { from: 'VM-HDBFSL-S', text: 'Dear Customer, EMI of Rs. 5150 for loan XXXX9032 is received. HDB Financial Services' });
    if (d.date === 10) l.apartByMandate(d.i, 2310, 'loan', 'HOME CREDIT INDIA FINANCE', { from: 'VM-HCINDI-S', text: 'Payment of Rs 2310 received for your Home Credit loan XXXX118. Thank you.' });
    if (d.date === 15) l.apartByUpi(d.i, [1380, 1615, 1490][d.month - 9], 'loan', 'LAZYPAY', 'lazypay.payu@hdfcbank', { from: 'VM-LZYPAY-S', text: 'Your LazyPay bill is paid. Your credit limit is restored.' });
    if (d.date === 16) l.apartByUpi(d.i, [742, 688, 815][d.month - 9], 'loan', 'SIMPL PAY LATER', 'simpl@ybl', { from: 'VM-SMPLPL-S', text: 'Simpl bill cleared. Thank you for paying on time.' });
    if (d.date === 12) l.pay(d.i, 20, 'TGSPDCL', 0, 'upi', { exact: [934, 871, 846][d.month - 9] });
    if (d.date === 7) l.pay(d.i, 11, 'Airtel', 0, 'upi', { exact: 299, order: 'number 98000XXXXX' });
    if (d.date === 9) l.cash(d.i, 18, 1000, 'KUKATPALLY');
    if (!d.weekend) l.pay(d.i, 9, 'Rapido', past ? 60 : 50, 'upi');
    if (past) {
      if ([3, 7, 11, 14, 19, 23, 26, 30].includes(d.date)) l.pay(d.i, 21, r.pick(['Swiggy', 'Zomato', 'Swiggy']), 310, 'card');
      if ([5, 12, 17, 21, 27].includes(d.date)) l.pay(d.i, 19, r.pick(['Ratnadeep Supermarket', 'Zepto']), 430, 'card');
      if ([1, 6, 9, 13, 20, 24, 28].includes(d.date)) l.pay(d.i, 14, 'Anna Tiffin Centre', 75, 'upi');
      if ([4, 18].includes(d.date)) l.pay(d.i, 16, 'Meesho', 480, 'card');
    }
    plan(l, d, 28, 'JioHotstar', 149, 'auto');
    // The bill is due on the 30th, and pay comes on the 1st. So a part of it is paid two days late, with a fee.
    if (d.date === 12) l.statement(d.i, 18);
    if (d.date === 2 && d.i > 25) l.payCard(d.i, 'bank', card, l.main, 3000);
  }
  l.balance(inDecember(26), 10);
  return {
    id: 'emis',
    person: l.done({ lang: 'en-IN', pay: 42000, payday: 1, rent: 9500 }),
    budgets: { food: 3500, shopping: 1000, groceries: 2300, travel: 1500 },
    emi: 3420 + 5150 + 2310,
    goal: { name: 'Emergency money', target: 4000, startedOn: '2026-10-31', planDays: 152 },
    paidFor: { at: '2026-12-14T18:42:00', merchant: 'Sri Sai Clinic', item: 'Doctor', amount: 600 },
    ...saving([['2026-11-01T19:30:00', 500, 'pay'], ['2026-12-01T20:05:00', 500, 'pay']], ['Biryani'],paid,
      [[8, '21:12', 'Swiggy', 'Dinner order', 310], [21, '21:03', 'Swiggy', 'Biryani', 340], [24, '20:51', 'Swiggy', 'Dinner order', 290]],
      [[14, '20:44', 'Zomato'], [17, '21:20', 'Zomato'], [26, '20:15', 'Swiggy']], [[23, '20:40', 'Swiggy']]),
  };
}

/** Money from home on the 2nd, a room, the metro to college and many small payments. No pay and no card. */
function student(): Demo {
  const l = lifeOf('Student', { bank: 'SBI', no: '4417', card: '2210', opens: 2450 });
  const { r } = l;
  const paid = december(l, [
    [1, '13:12', 'Malnad Meals', 90, 'upi'], [2, '11:05', 'Sai Juice Corner', 30, 'upi'], [3, '13:20', 'Anna Tiffin Centre', 75, 'upi'], [3, '16:52', 'Zomato', 238, 'upi'],
    [4, '16:35', 'Sai Juice Corner', 25, 'upi'], [5, '20:40', 'Swiggy', 279, 'upi', 'nudged'], [6, '18:15', 'Sri Lakshmi Provision Stores', 164, 'upi'], [7, '13:08', 'Malnad Meals', 95, 'upi'],
    [8, '11:10', 'Sai Juice Corner', 30, 'upi'], [8, '15:40', 'Vidya Book Depot', 240, 'upi'], [9, '13:15', 'Anna Tiffin Centre', 80, 'upi'], [10, '21:22', 'Zomato', 246, 'upi', 'nudged'], [11, '16:42', 'Sai Juice Corner', 25, 'upi'],
    [12, '19:05', 'Uber', 142, 'upi'], [12, '20:55', 'Domino’s', 389, 'upi'], [14, '13:18', 'Malnad Meals', 90, 'upi'], [15, '11:08', 'Sai Juice Corner', 30, 'upi'], [15, '21:15', 'Swiggy', 264, 'upi'],
    [16, '13:11', 'Anna Tiffin Centre', 75, 'upi'], [17, '16:38', 'Sai Juice Corner', 25, 'upi'], [18, '20:47', 'Zomato', 312, 'upi', 'nudged'], [19, '18:30', 'Sri Lakshmi Provision Stores', 148, 'upi'], [20, '13:46', 'Swiggy', 296, 'upi'],
    [21, '13:14', 'Malnad Meals', 95, 'upi'], [22, '11:06', 'Sai Juice Corner', 30, 'upi'], [23, '21:10', 'Zomato', 258, 'upi', 'nudged'], [24, '13:22', 'Anna Tiffin Centre', 80, 'upi'], [25, '20:33', 'Swiggy', 274, 'upi'],
    [26, '17:12', 'Sai Juice Corner', 25, 'upi'],
  ]);
  for (const d of days(l)) {
    l.noise(d.i);
    const past = d.i < inDecember(1);
    // College closes for Diwali and at Christmas.
    const college = !d.weekend && !(d.month === 10 && d.date >= 5 && d.date <= 11) && !(d.month === 11 && d.date === 25);
    if (d.date === 2) l.from(d.i, 10, 'SUNITA PATIL', 14000);
    if (d.date === 2) l.person(d.i, 18, 'KAMALA REDDY', 6500);
    if (d.date === 5) l.pay(d.i, 10, 'Jio', 0, 'upi', { exact: 299, order: 'number 90000XXXXX' });
    if (d.date === 9) l.cash(d.i, 17, 500, 'RT NAGAR');
    if (college) { l.pay(d.i, 8, 'Namma Metro', 0, 'upi', { exact: 35 }); l.pay(d.i, 17, 'Namma Metro', 0, 'upi', { exact: 35 }); }
    if (past) {
      if ([2, 4, 6, 9, 11, 13, 17, 20, 23, 26, 30].includes(d.date)) l.pay(d.i, 11, 'Sai Juice Corner', 0, 'upi', { exact: r.pick([25, 30]) });
      if ([1, 5, 7, 12, 14, 19, 21, 27, 29].includes(d.date)) l.pay(d.i, 13, r.pick(['Anna Tiffin Centre', 'Malnad Meals']), 85, 'upi');
      if ([3, 8, 12, 16, 21, 24, 28].includes(d.date)) l.pay(d.i, 21, r.pick(['Swiggy', 'Zomato']), 250, 'upi');
      if ([10, 25].includes(d.date)) l.pay(d.i, 19, 'Sri Lakshmi Provision Stores', 190, 'upi');
      if (d.date === 15) l.pay(d.i, 16, 'Vidya Book Depot', 260, 'upi');
      if (d.date === 18) l.pay(d.i, 15, 'Myntra', 0, 'debit', { exact: d.month === 9 ? 649 : 799 });
    }
    plan(l, d, 28, 'Spotify', 59, 'auto');
  }
  l.balance(inDecember(26), 18);
  return {
    id: 'student',
    person: l.done({ lang: 'en-IN', rent: 6500 }),
    budgets: { food: 3000, shopping: 900, groceries: 500, travel: 1600 },
    goal: { name: 'Headphones', target: 6000, startedOn: '2026-11-01', planDays: 210 },
    ...saving([['2026-11-02T18:10:00', 400, 'free'], ['2026-12-02T18:35:00', 400, 'free']], ['Dinner order'],paid,
      [[7, '21:06', 'Zomato', 'Dinner order', 240], [13, '20:35', 'Swiggy', 'Pizza', 320], [17, '19:48', 'Myntra', 'T-shirt', 499], [22, '21:12', 'Zomato', 'Dinner order', 230]],
      [[16, '20:20', 'Myntra'], [21, '21:18', 'Zomato']], [[24, '20:52', 'Zomato'], [26, '21:05', 'Zomato']]),
  };
}

/** Two parents and a child: school, help at home, many small grocery orders, and a card they clear every month. */
function family(): Demo {
  const l = lifeOf('Family of three', { bank: 'CANARA', no: '6643', card: '5120', opens: 11600 }, { bank: 'SBICARD', no: '2752', card: '2752', opens: 150000 });
  const { r } = l;
  const paid = december(l, [
    [2, '09:20', 'Blinkit', 214, 'upi'], [3, '08:10', 'Country Delight', 96, 'upi'], [4, '10:35', 'Zepto', 186, 'upi'], [4, '18:20', 'Hindustan Petroleum', 300, 'upi'],
    [5, '18:05', 'DMart', 2386, 'card'], [6, '08:15', 'Country Delight', 88, 'upi'], [6, '20:24', 'Zomato', 486, 'card', 'nudged'], [7, '19:42', 'Blinkit', 243, 'upi'],
    [8, '18:30', 'Green Basket Vegetables', 340, 'upi'], [8, '21:10', 'FirstCry', 899, 'card'], [9, '10:15', 'Swiggy Instamart', 198, 'upi'], [10, '08:05', 'Country Delight', 92, 'upi'],
    [10, '19:25', 'MedPlus', 386, 'upi'], [11, '19:20', 'Blinkit', 176, 'upi'], [12, '08:12', 'Country Delight', 96, 'upi'], [12, '19:45', 'Haldiram’s', 365, 'card'],
    [13, '17:50', 'DMart', 1948, 'card'], [14, '09:45', 'Zepto', 229, 'upi'], [14, '18:05', 'Hindustan Petroleum', 350, 'upi'], [15, '08:08', 'Country Delight', 88, 'upi'],
    [15, '21:32', 'Amazon', 649, 'card', 'nudged'], [16, '19:36', 'Blinkit', 261, 'upi'], [17, '17:15', 'Ola', 168, 'upi'], [18, '08:14', 'Country Delight', 92, 'upi'],
    [18, '10:20', 'Swiggy Instamart', 152, 'upi'], [18, '20:10', 'Domino’s', 520, 'card'], [19, '11:05', 'Apollo Pharmacy', 245, 'upi'], [19, '18:15', 'DMart', 2214, 'card'],
    [20, '11:30', 'Green Basket Vegetables', 365, 'upi'], [20, '20:38', 'Zomato', 412, 'card', 'nudged'], [21, '19:28', 'Blinkit', 238, 'upi', 'nudged'], [22, '08:11', 'Country Delight', 96, 'upi'],
    [22, '18:25', 'Hindustan Petroleum', 300, 'upi'], [23, '10:08', 'Zepto', 207, 'upi'], [23, '18:50', 'Haldiram’s', 310, 'card'], [24, '08:09', 'Country Delight', 92, 'upi'],
    [24, '16:30', 'Myntra', 1199, 'card'], [25, '12:20', 'Reliance Smart', 1276, 'card'], [25, '20:15', 'Zomato', 538, 'card', 'nudged'],
  ]);
  for (const d of days(l)) {
    l.noise(d.i);
    if (d.date === 1) l.salary(d.i, 64000, 'DEMO AGRO FOODS LTD');
    if (d.date === 2) l.person(d.i, 9, 'SUNITA SHINDE', 2500);
    if (d.date === 3) l.person(d.i, 10, 'SAVITRI SHARMA', 8000);
    if (d.date === 4) l.person(d.i, 10, 'MAHESH VERMA', 15500);
    if (d.date === 5) l.apartByMandate(d.i, 3000, 'invest', 'SBI MUTUAL FUND', { from: 'VM-SBIMFS-S', text: 'Your SIP Purchase in Folio 91XXXX12 for Rs. 3,000.00 has been processed at the applicable NAV.' });
    if (d.date === 6) l.pay(d.i, 11, 'Aamravan Vidyalaya', 0, 'upi', { exact: 4200 });
    if (d.date === 9) l.apartByMandate(d.i, 1845, 'insurance', 'NIVA BUPA HEALTH INSURANCE', { from: 'VM-NIVABP-S', text: 'We have received your premium of Rs. 1845 for policy XXXX7741. Niva Bupa' });
    if (d.date === 10) l.pay(d.i, 20, 'MP Vidyut', 0, 'upi', { exact: [1486, 1172, 1094][d.month - 9] });
    if (d.date === 19) l.pay(d.i, 12, 'HP Gas', 0, 'upi', { exact: 871 });
    if (d.date === 15) l.pay(d.i, 18, 'Airtel', 0, 'upi', { exact: 379, order: 'number 98000XXXXX' });
    if (d.i < inDecember(1)) {
      if ([2, 5, 8, 11, 15, 18, 20, 24, 27, 30].includes(d.date)) l.pay(d.i, 19, r.pick(['Blinkit', 'Zepto', 'Swiggy Instamart']), 215, 'upi');
      if (d.date % 4 === 1) l.pay(d.i, 8, 'Country Delight', 92, 'upi');
      if ([3, 10, 17, 25].includes(d.date)) l.pay(d.i, 18, r.pick(['DMart', 'DMart', 'Reliance Smart']), 1600, 'card');
      if ([7, 21].includes(d.date)) l.pay(d.i, 18, 'Green Basket Vegetables', 340, 'upi');
      if ([4, 11, 16, 22, 28].includes(d.date)) l.pay(d.i, 20, r.pick(['Zomato', 'Haldiram’s', 'Zomato', 'Domino’s']), 520, 'card');
      if ([6, 14, 23, 29].includes(d.date)) l.pay(d.i, 17, 'Hindustan Petroleum', 330, 'upi');
      if ([9, 26].includes(d.date)) l.pay(d.i, 19, r.pick(['MedPlus', 'Apollo Pharmacy']), 340, 'upi');
      if ([1, 13, 29].includes(d.date)) l.pay(d.i, 16, r.pick(['FirstCry', 'Amazon', 'Myntra']), 1250, 'card');
    }
    plan(l, d, 27, 'Netflix', 199, 'card');
    plan(l, d, 18, 'JioHotstar', 149, 'card');
    // The bill comes on the 20th and is due on the 7th. They pay all of it.
    if (d.date === 20) l.statement(d.i, 18);
    if (d.date === 6 && d.i > 25) l.payCard(d.i, 'bank');
  }
  l.balance(inDecember(26), 11);
  return {
    id: 'family',
    person: l.done({ lang: 'en-IN', pay: 64000, payday: 1, rent: 15500 }),
    budgets: { food: 3000, shopping: 4000, groceries: 10800, travel: 1800 },
    goal: { name: 'School fees', target: 24000, startedOn: '2026-10-31', planDays: 151 },
    invests: { id: 'safety', name: 'Emergency money', target: 48000, startedOn: '2026-10-01', planDays: 456, wallet: [] },
    paidFor: { at: '2026-11-20T11:15:00', merchant: 'Aamravan Vidyalaya', item: 'First part of the fee', amount: 5000 },
    ...saving([['2026-11-01T20:15:00', 5000, 'pay'], ['2026-12-01T20:40:00', 5000, 'pay']], ['Kitchen scale'],paid,
      [[13, '21:25', 'Amazon', 'Kitchen scale', 799], [23, '20:42', 'Zomato', 'Dinner order', 480]],
      [[26, '19:54', 'Zomato']], [[22, '19:33', 'Blinkit']]),
  };
}

export const demos = { emis, student, family };
