import { DAYS, JOINED, Life, type Paid, type Person } from './life.ts';
import { more } from './more.ts';

export type Day = { i: number; date: number; month: number; weekend: boolean; diwali: boolean };
export function days(l: Life): Day[] {
  return Array.from({ length: DAYS }, (_, i) => {
    const d = l.at(i, 12);
    return { i, date: d.getDate(), month: d.getMonth(), weekend: d.getDay() % 6 === 0, diwali: d.getMonth() === 10 && d.getDate() <= 8 || d.getMonth() === 9 && d.getDate() >= 28 };
  });
}
export const plan = (l: Life, d: Day, on: number, name: string, amount: number, how: 'auto' | 'card') => {
  if (d.date === on - 1) l.soon(d.i, name, amount);
  if (d.date === on) l.pay(d.i, 7, name, 0, how, { exact: amount });
};

/** Small payments all day, many by UPI Lite, and money from home. */
function student(): Person {
  const l = new Life('Student, SBI and UPI Lite', { bank: 'SBI', no: '4417', card: '2210' });
  const { r } = l;
  for (const d of days(l)) {
    l.noise(d.i);
    if (d.date === 2) { l.from(d.i, 10, 'SUNITA DEMO', 9000); l.person(d.i, 18, 'KAMALA PG OWNER', 5500); }
    if (!d.weekend) { l.pay(d.i, 8, 'Namma Metro', 35, r.chance(0.6) ? 'lite' : 'upi'); l.pay(d.i, 17, 'Namma Metro', 35, 'lite'); }
    if (r.chance(0.8)) l.pay(d.i, 11, 'Sai Juice Corner', 25, 'lite');
    if (r.chance(0.6)) l.pay(d.i, 13, r.pick(['Anna Tiffin Centre', 'Malnad Meals']), 80, 'upi');
    if (r.chance(d.weekend ? 0.7 : 0.25)) l.pay(d.i, 21, r.pick(['Swiggy', 'Zomato', 'Domino’s']), 210, 'upi', r.chance(0.15) ? { back: 40 } : {});
    if (r.chance(0.12)) l.pay(d.i, 19, 'Sri Lakshmi Provision Stores', 160, 'upi');
    if (r.chance(0.12)) l.person(d.i, 20, r.pick(['ARJUN M', 'FARHAN DEMO', 'NIKHIL KUMAR R']), r.pick([50, 120, 200]));
    if (r.chance(0.05)) l.pay(d.i, 16, 'Vidya Book Depot', 260, 'upi');
    if (d.i % 24 === 5) l.pay(d.i, 15, r.pick(['Myntra', 'Flipkart']), 700, 'debit', { order: 'Campus Backpack 30L', ...(d.i === 53 && { back: 'all' as const }) });
    if (d.i % 6 === 0) l.loadLite(d.i, 500);
    if (d.i % 28 === 10) l.pay(d.i, 10, 'Jio', 0, 'upi', { exact: 299, order: 'number 90000XXXXX' });
    if (d.i % 20 === 12) l.cash(d.i, 17, 500, 'RT NAGAR');
    plan(l, d, 14, 'Spotify', 59, 'auto');
    if (d.i % 14 === 13) l.act({ do: 'lite', from: +l.at(Math.max(JOINED, d.i - 16), 0), to: +l.at(d.i, 20, 0), at: +l.at(d.i, 20, 5) });
  }
  const seen = l.paid.filter((p) => p.seen === 'message');
  l.act({ do: 'move', place: 'Vidya Book Depot', to: 'other', at: +l.at(44, 21, 0) });
  const friend = seen.find((p) => p.part === 'people' && p.paid < 300 && p.at > +l.at(40, 0))!;
  l.act({ do: 'one', of: friend, to: 'food', at: friend.at + 5 * 3_600_000 });
  return l.done({ lang: 'hi-IN' });
}

/** A steady month: pay on the last day, rent, a SIP, a credit card and its bill. */
function salaried(finance: boolean): Person {
  const l = new Life('Salaried in Bengaluru, HDFC and ICICI card', { bank: 'HDFC', no: '4321', card: '8801' }, { bank: 'ICICI', no: '9005', card: '9005' });
  l.finance = finance;
  const { r } = l;
  let onCard = 0;
  const card = (p: Paid) => { onCard += p.paid - (p.refunded ?? 0); return p; };
  const orders: Paid[] = [];
  for (const d of days(l)) {
    l.noise(d.i);
    if (r.chance(0.5)) l.noise(d.i);
    if (d.date === 30) l.salary(d.i, 82000, 'DEMO LABS PVT LTD');
    if (d.date === 3) l.person(d.i, 9, 'VENKATESH RAO', 21000);
    if (d.date === 5) l.invest(d.i, 5000, 'INDIAN CLEARING CORP');
    if (d.date === 7) l.toSelf(d.i, 10000, 'ASHA DEMO');
    if (d.date === 16) { l.cardBill(d.i, Math.round(onCard) || 9400, r.chance(0.5) ? 'CRED' : 'bank'); onCard = 0; }
    if (!d.weekend) { l.pay(d.i, 9, r.pick(['Namma Metro', 'Rapido']), 70, 'upi'); if (r.chance(0.75)) l.pay(d.i, 18, r.pick(['Uber', 'Rapido', 'Ola']), 190, 'upi'); }
    if (!d.weekend && r.chance(0.7)) l.pay(d.i, 13, r.pick(['Sri Krishna Bhavan', 'Malnad Meals', 'Third Wave Coffee']), 170, 'upi');
    if (r.chance(d.weekend ? 0.8 : 0.4)) { const p = card(l.pay(d.i, d.weekend ? 20 : 21, r.pick(['Swiggy', 'Zomato', 'Domino’s', 'McDonald’s']), 420, 'card', r.chance(0.08) ? { back: 90 } : {})); orders.push(p); }
    if (r.chance(0.4)) l.pay(d.i, 19, r.pick(['Blinkit', 'Zepto', 'Swiggy Instamart']), 340, 'upi');
    if (d.weekend && r.chance(0.5)) card(l.pay(d.i, 12, r.pick(['DMart', 'BigBasket']), 1700, 'card'));
    if (d.weekend && r.chance(0.35)) card(l.pay(d.i, 17, r.pick(['BookMyShow', 'PVR INOX']), 620, 'card'));
    if (r.chance(d.diwali ? 0.45 : 0.1)) card(l.pay(d.i, 16, r.pick(['Amazon', 'Myntra', 'Decathlon', 'Croma', 'Nykaa', 'Lakshmi Silks']), d.diwali ? 2600 : 1300, 'card'));
    if (d.i === 22) card(l.pay(d.i, 15, 'Amazon', 0, 'card', { exact: 2499, order: 'Puma Running Shoes', back: 'all' }));
    if (d.i === 61) card(l.pay(d.i, 15, 'Myntra', 0, 'card', { exact: 1899, order: 'Roadster Denim Jacket', back: 600 }));
    if (r.chance(0.05)) l.pay(d.i, 18, r.pick(['Apollo Pharmacy', 'Dentique']), 480, 'debit');
    if (d.date === 11) l.pay(d.i, 20, 'BESCOM', 1100, 'upi', { order: 'account 45XXXXXX' });
    if (d.date === 13) l.pay(d.i, 20, 'ACT Fibernet', 0, 'upi', { exact: 826 });
    if (d.i % 30 === 17) l.pay(d.i, 18, 'Trimly Salon', 450, 'debit');
    if (d.diwali && r.chance(0.3)) l.person(d.i, 11, r.pick(['LAKSHMI DEVI', 'RAVI DEMO']), r.pick([500, 1000]));
    if (d.i % 25 === 8) l.cash(d.i, 11, 2000, 'KORAMANGALA 5TH BLOCK');
    plan(l, d, 9, 'Netflix', 649, 'card');
    plan(l, d, 21, 'YouTube', 149, 'auto');
  }
  for (const p of orders.filter((_, i) => i % 5 === 0)) l.act({ do: 'buy', item: r.pick(['Biryani', 'Dinner', 'Pizza']), of: p, at: p.at - r.whole(1, 3) * 60_000 });
  l.act({ do: 'move', place: 'Third Wave Coffee', to: 'groceries', at: +l.at(41, 21, 30) });
  l.act({ do: 'resize', budget: 'food', by: 1500, at: +l.at(47, 22, 0) });
  l.act({ do: 'statement', from: +l.at(35, 0), to: +l.at(64, 23), at: +l.at(66, 21, 0) });
  // Added last, so everything before stays the same with and without it.
  if (finance) for (const d of days(l)) {
    if (d.date === 2) l.apartByMandate(d.i, 2083, 'loan', 'BAJAJ FINANCE LTD', { from: 'VM-BAJAJF-S', text: 'We have received your EMI payment of Rs.2083 for loan account XXXX8812. Bajaj Finance' });
    if (d.date === 12) l.apartByMandate(d.i, 1187, 'insurance', 'TATA AIA LIFE INSURANCE', { from: 'VM-TATAIA-S', text: 'We have received premium of Rs. 1187/- for policy no. UXXXXXX12. Thank you. Tata AIA Life' });
  }
  return l.done({ lang: 'en-IN', pay: 82000, payday: 30, rent: 21000 });
}

/** Clients pay when they like. Kotak names only UPI addresses. They talk to the app in Marathi. */
function freelancer(finance: boolean): Person {
  const l = new Life('Freelancer in Pune, Kotak and IDFC card', { bank: 'KOTAK', no: '6120', card: '3344' }, { bank: 'IDFC', no: '7702', card: '7702' });
  l.finance = finance;
  const { r } = l;
  let onCard = 0;
  const card = (p: Paid) => { onCard += p.paid; return p; };
  for (const d of days(l)) {
    l.noise(d.i);
    if ([4, 11, 39, 58, 63, 80].includes(d.i)) l.from(d.i, 15, r.pick(['KALPAK STUDIO', 'MIHIR DESHPANDE']), r.pick([12000, 18500, 32000]));
    if (d.date === 5) l.person(d.i, 10, 'SHUBHANGI PATIL', 14000);
    if (d.date === 10) l.invest(d.i, 2000, 'GROWW MUTUAL FUND');
    if (d.date === 18) { l.cardBill(d.i, Math.round(onCard) || 5200, 'CRED'); onCard = 0; }
    if (r.chance(0.6)) {
      const tea = l.pay(d.i, 10, 'Ganesh Amruttulya', 30, r.chance(0.4) ? 'cash' : 'upi');
      if (r.chance(0.6)) l.tell(tea, r.pick([`चहाचे ${tea.paid} रुपये दिले`, `चहा ${tea.paid}`]));
    }
    if (r.chance(0.4)) l.pay(d.i, 14, r.pick(['Kolhapuri Katta', 'Sri Krishna Bhavan']), 190, 'upi');
    if (r.chance(0.35)) { const veg = l.pay(d.i, 19, r.pick(['Om Sai Kirana', 'Gokul Dairy', 'Green Basket Vegetables']), 140, r.chance(0.25) ? 'cash' : 'upi'); if (r.chance(0.4)) l.tell(veg, `भाजीला ${veg.paid} रुपये दिले`, 4); }
    if (r.chance(0.25)) card(l.pay(d.i, 21, r.pick(['Zomato', 'Swiggy']), 330, 'card'));
    if (r.chance(0.3)) l.pay(d.i, 12, r.pick(['Rapido', 'Uber', 'Balaji Fuels']), 180, 'upi');
    if (r.chance(d.diwali ? 0.35 : 0.06)) card(l.pay(d.i, 16, r.pick(['Amazon', 'Flipkart', 'Quillory']), 1500, 'card'));
    if (r.chance(0.06)) l.person(d.i, 18, r.pick(['SAGAR JADHAV', 'POOJA K']), r.pick([150, 300, 750]));
    if (d.date === 12) l.pay(d.i, 20, 'Mahavitaran', 1350, 'upi', { order: 'consumer 17XXXXXX' });
    if (d.i % 28 === 6) l.pay(d.i, 11, 'Airtel', 0, 'upi', { exact: 349, order: 'number 98000XXXXX' });
    if (d.i % 30 === 20) l.pay(d.i, 17, 'Sri Sai Medicals', 380, 'upi');
    plan(l, d, 24, 'JioHotstar', 149, 'card');
  }
  l.act({ do: 'move', place: 'Kolhapuri Katta', to: 'groceries', at: +l.at(52, 22, 0) });
  if (finance) {
    l.apartByUpi(48, 15300, 'invest', 'PPFAS MUTUAL FUND', 'ppfas.mf@validicici', { from: 'VM-PPFASM-S', text: 'Your Purchase in Folio 1882XXXX for Rs. 15,300.00 has been processed. Units will be allotted at the applicable NAV. PPFAS Mutual Fund' });
    l.apartByUpi(57, 7412, 'insurance', 'STAR HEALTH INSURANCE', 'starhealth.insurance@hdfcbank', { from: 'VM-STARHL-S', text: 'We have received Rs.7,412 towards premium of your Star Health policy P/XXXX/01. Thank you.' });
  }
  return l.done({ lang: 'mr-IN', rent: 14000 });
}

/** Two flatmates. One pays the rent and the other the shared shopping, and each sends the other half. */
function flatmates(): Person[] {
  const a = new Life('Flatmate A, Axis', { bank: 'AXIS', no: '5531', card: '6602' });
  const b = new Life('Flatmate B, ICICI and HDFC card', { bank: 'ICICI', no: '0288', card: '1190' }, { bank: 'HDFC', no: '3378', card: '3378' });
  const split = (l: Life, p: Paid) => {
    if (p.at < +l.at(JOINED, 12, 0)) return;
    p.people = 2;
    p.mine = Math.round((Math.round(p.paid) - Math.round(p.refunded ?? 0)) / 2);
    l.act({ do: 'share', of: p, people: 2, at: p.at + 2 * 3_600_000 });
  };
  for (const d of days(a)) {
    for (const l of [a, b]) {
      const { r } = l;
      l.noise(d.i);
      if (!d.weekend) l.pay(d.i, 9, r.pick(['Namma Metro', 'Rapido', 'Uber']), 90, 'upi');
      if (r.chance(0.6)) l.pay(d.i, 13, r.pick(['Malnad Meals', 'Anna Tiffin Centre', 'Baker Lane', 'Sri Krishna Bhavan']), 150, 'upi');
      if (r.chance(d.weekend ? 0.6 : 0.25)) l.pay(d.i, 20, r.pick(['Swiggy', 'Zomato', 'McDonald’s']), 330, l.credit ? 'card' : 'upi');
      if (r.chance(d.diwali ? 0.3 : 0.07)) l.pay(d.i, 15, r.pick(['Myntra', 'Flipkart', 'Amazon', 'Nykaa']), 1100, l.credit ? 'card' : 'debit');
    }
    if (d.date === 1) { a.salary(d.i, 46000, 'NIRMAAN DEMO SERVICES'); b.salary(d.i, 58000, 'ORBIT DEMO SOFTWARE'); }
    if (d.date === 4) { split(b, b.person(d.i, 9, 'MOHAN SHETTY', 26000)); a.person(d.i, 10, 'TANVI DEMO', 13000); b.from(d.i, 10, 'ISHITA DEMO', 13000); }
    if (d.i % 7 === 5) {
      const big = a.pay(d.i, 11, a.r.pick(['BigBasket', 'Blinkit', 'DMart']), 1500, a.r.chance(0.5) ? 'debit' : 'upi');
      split(a, big);
      const half = Math.round(big.paid / 2);
      a.from(d.i, 21, 'TANVI DEMO', half);
      b.person(d.i, 21, 'ISHITA DEMO', half);
    }
    if (d.date === 9) split(a, a.pay(d.i, 19, 'BESCOM', 1600, 'upi'));
    if (d.date === 15) { b.cardBill(d.i, 7800 + d.i, 'bank'); b.wallet(d.i, 500); }
    if (d.date === 20) b.invest(d.i, 3000, 'ZERODHA BROKING LTD');
    if (d.weekend && a.r.chance(0.2)) a.pay(d.i, 18, 'BookMyShow', 520, 'upi', { order: '2 tickets' });
    plan(b, d, 17, 'Netflix', 199, 'auto');
    if (d.i === 12) b.pay(d.i, 8, 'IRCTC', 1240, 'card');
    if (d.i === 70) a.pay(d.i, 8, 'IRCTC', 1240, 'debit');
  }
  a.act({ do: 'move', place: 'Baker Lane', to: 'groceries', at: +a.at(50, 22, 0) });
  b.act({ do: 'resize', budget: 'travel', by: -500, at: +b.at(55, 22, 0) });
  return [a.done({ lang: 'en-IN', pay: 46000, payday: 1 }), b.done({ lang: 'hi-IN', pay: 58000, payday: 1, rent: 26000 })];
}

/** Takes cash out each week, pays with it everywhere, and tells the app about some of it. A home loan takes the rest. */
function cash(finance: boolean): Person {
  const l = new Life('Mostly cash with a home loan, PNB', { bank: 'PNB', no: '9274', card: '4056' });
  l.finance = finance;
  const { r } = l;
  for (const d of days(l)) {
    if (r.chance(0.6)) l.noise(d.i);
    if (d.date === 1) l.salary(d.i, 54000, 'DEMO TEXTILE MILLS');
    if (d.date === 5) l.owed(d.i, 18450, 'GRIHA DEMO HOME FINANCE HOME LOAN EMI', 'Griha Demo Home Finance', 'loan');
    if (d.date === 8 && d.month !== 9) l.owed(d.i, 2140, 'LIC PREMIUM', 'LIC', 'insurance');
    if (d.i % 6 === 1) l.cash(d.i, 18, r.pick([2000, 3000, 5000]), 'MG ROAD NASHIK');
    if (r.chance(0.7)) { const veg = l.pay(d.i, 9, r.pick(['Green Basket Vegetables', 'Gokul Dairy']), 110, 'cash'); if (r.chance(0.3)) l.tell(veg, `sabzi ke ${veg.paid} diye`); }
    if (r.chance(0.5)) { const eat = l.pay(d.i, 14, 'Anna Tiffin Centre', 90, 'cash'); if (r.chance(0.3)) l.tell(eat, `lunch ${eat.paid}`); }
    if (r.chance(0.15)) l.pay(d.i, 19, r.pick(['Om Sai Kirana', 'Sri Sai Medicals']), 420, 'upi');
    if (r.chance(0.08)) l.pay(d.i, 11, 'IndianOil', 500, 'debit');
    if (d.i % 28 === 9) l.pay(d.i, 11, 'Airtel', 0, 'upi', { exact: 299, order: 'number 97000XXXXX' });
    if (d.date === 14) l.pay(d.i, 18, 'Mahavitaran', 1900, 'upi');
    if (d.diwali && r.chance(0.25)) l.pay(d.i, 17, 'Lakshmi Silks', 2400, 'debit');
  }
  return l.done({ lang: 'hi-IN', pay: 54000, payday: 1 });
}

export const everyone = (finance: boolean): Person[] => [student(), salaried(finance), freelancer(finance), ...flatmates(), cash(finance), ...more()];
