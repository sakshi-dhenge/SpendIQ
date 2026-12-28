import { DAYS, Life, type Person } from './life.ts';
import type { Account } from './messages.ts';
import { days, plan } from './people.ts';

/**
 * Seven people the first six leave out, in banks they don't have. Each also carries a few of the messy things that happen to
 * real people, and what an insight should find for them. Day 0 is 28 September, 34 is 1 November and 64 is 1 December.
 */

/** Paid every night by a delivery app, and lives on what came in yesterday. His account runs dry the day the bike's EMI is due. */
function rider(): Person {
  const l = new Life('Delivery rider in Chennai, Indian Bank', { bank: 'INDIAN', no: '3382', card: '7710', opens: 9000 });
  l.finance = true;
  const { r } = l;
  for (const d of days(l)) {
    if (r.chance(0.5)) l.noise(d.i);
    const works = r.chance(0.88);
    if (works) {
      l.from(d.i, 23, 'BUNDL RIDER PAYOUT', r.whole(720, 1180));
      l.pay(d.i, 10, r.pick(['Hindustan Petroleum', 'IndianOil']), 170, 'upi');
      l.pay(d.i, 13, 'Saravana Mess', 80, 'upi');
    }
    l.pay(d.i, 8, 'Sri Murugan Tea Stall', 18, 'upi');
    if (r.chance(0.6)) l.pay(d.i, 17, 'Sri Murugan Tea Stall', 22, 'upi');
    if (d.date === 5) l.person(d.i, 19, 'GANESAN LODGE', 3200);
    if (d.i % 7 === 6) l.person(d.i, 20, 'SELVI DEMO', d.i === 69 ? 7400 : 2200);
    if (d.i % 28 === 4) l.pay(d.i, 18, 'Jio', 0, 'upi', { exact: 349, order: 'number 91000XXXXX' });
    if (d.i % 40 === 22) l.pay(d.i, 12, 'Sri Balaji Bike Works', 850, 'upi');
    if (r.chance(0.06)) l.pay(d.i, 19, 'Meesho', 340, 'upi');
    if (d.date === 7 && d.i !== 70) l.apartByMandate(d.i, 2890, 'loan', 'TVS CREDIT SERVICES', { from: 'VM-TVSCRD-S', text: 'Thank you! We have received your EMI of Rs.2890 for loan TNXXXX4410. TVS Credit' });
  }
  // The bank says his balance the evening before, and in the morning the EMI finds too little.
  l.balance(69, 21);
  l.returned(70, 2890, 'TVS CREDIT SERVICES');
  l.fee(71, 295, 'NACH return charges', (left, on) => `A/c *3382 debited Rs. 295.00 on ${on} towards NACH RETURN CHARGES INCL GST. Avl Bal Rs. ${left.toFixed(2)} - Indian Bank`);
  l.expect('short', 'the EMI the account can’t pay', 65, 70, { bank: 'Indian Bank', by: '2026-12-07' });
  l.expect('fees', 'what the bank took for the EMI that bounced', 71, 85, { all: 295, count: 1 });
  // Fills his own bike and a friend's, a minute apart. Both are real.
  l.pay(47, 11, 'Hindustan Petroleum', 0, 'upi', { exact: 200, minute: 10 });
  l.pay(47, 11, 'Hindustan Petroleum', 0, 'upi', { exact: 200, minute: 11 });
  return l.done({ lang: 'hi-IN', textsOnly: true });
}

/** One phone for the family's money: school, medicine, help at home, and a card both of them use. */
function family(): Person {
  const l = new Life('Couple with a child in Indore, Canara and SBI Card', { bank: 'CANARA', no: '6643', card: '5120', opens: 71000 }, { bank: 'SBICARD', no: '2752', card: '2752', opens: 150000 });
  l.finance = true;
  const { r } = l;
  // What happens once comes first, because a bill holds only what is already written.
  // The washing machine broke, and shopping was fine until then.
  for (const i of [66, 69]) l.pay(i, 17, 'Zudio', 0, 'card', { exact: i * 4 });
  l.pay(76, 13, 'Vijay Sales', 0, 'card', { exact: 15990 });
  const uniform = l.pay(58, 15, 'FirstCry', 0, 'card', { exact: 1799 });
  l.pay(48, 13, 'Amazon', 0, 'card', { exact: 1249, order: 'Steel Lunch Box' });
  l.giveBack(uniform, 1799, l.credit!, 'FIRSTCRY', '', 2);
  for (const d of days(l)) {
    l.noise(d.i);
    if (d.date === 1) l.salary(d.i, 88000, 'DEMO AGRO FOODS LTD');
    if (d.date === 2) { l.person(d.i, 9, 'KAMLA BAI', 2500); l.person(d.i, 9, 'SAVITRI DEMO', 3500); }
    if (d.date === 4) l.person(d.i, 10, 'MAHESH PATIDAR', 15500);
    if (d.date === 6) l.pay(d.i, 11, 'Sunrise Demo Public School', 0, 'upi', { exact: 1400 });
    if (d.i === 12) l.pay(d.i, 11, 'Sunrise Demo Public School', 0, 'upi', { exact: 18500 });
    if (d.date === 9) l.apartByMandate(d.i, 1845, 'insurance', 'NIVA BUPA HEALTH INSURANCE', { from: 'VM-NIVABP-S', text: 'We have received your premium of Rs. 1845 for policy XXXX7741. Niva Bupa' });
    if (d.date === 10) l.pay(d.i, 20, 'MP Vidyut', 1300, 'upi');
    if (d.date === 19) l.pay(d.i, 12, 'HP Gas', 0, 'upi', { exact: 871 });
    if (d.i % 28 === 15) l.pay(d.i, 18, 'Airtel', 0, 'upi', { exact: 379, order: 'number 98000XXXXX' });
    if (r.chance(0.38)) l.pay(d.i, 9, r.pick(['Blinkit', 'Zepto', 'Swiggy Instamart']), 190, 'upi');
    if (r.chance(0.3)) l.pay(d.i, 8, 'Country Delight', 90, 'upi');
    if (d.weekend && r.chance(0.5)) l.pay(d.i, 18, r.pick(['DMart', 'Reliance Smart']), 1900, 'card');
    if (r.chance(0.12)) l.pay(d.i, 19, r.pick(['MedPlus', 'Tata 1mg', 'Apollo Pharmacy']), 420, 'upi');
    if (r.chance(d.weekend ? 0.45 : 0.08)) l.pay(d.i, 20, r.pick(['Haldiram’s', 'Domino’s', 'KFC', 'Zomato']), 560, 'card');
    if (r.chance(0.2)) l.pay(d.i, 17, 'Hindustan Petroleum', 300, 'upi');
    if (r.chance(d.diwali ? 0.35 : 0.06)) l.pay(d.i, 16, r.pick(['Zudio', 'FirstCry', 'Meesho', 'Amazon']), d.diwali ? 1500 : 700, 'card');
    plan(l, d, 12, 'Netflix', 199, 'card');
    plan(l, d, 18, 'JioHotstar', 149, 'card');
    // The bill comes on the 20th and is due on the 8th. They clear it.
    if (d.date === 20) l.statement(d.i, 18);
    if (d.date === 6 && d.i > 25) l.payCard(d.i, 'bank');
  }
  l.expect('big_one', 'the washing machine', 76, 89, { place: 'Vijay Sales', amount: 15990 });
  l.expect('twice', 'Netflix and JioHotstar', 45, 89, { job: 'video', count: 2, all: 348, saves: 149 });
  l.expect('baskets', 'many small grocery orders', 50, 89);
  l.expect('refund', 'the uniform that went back', 60, 66, { amount: 1799, place: 'FirstCry' });
  l.sentAgain(l.pay(55, 19, 'MedPlus', 0, 'upi', { exact: 642 }), 95);
  l.act({ do: 'goal', name: 'Goa', target: 45000, days: 180, at: +l.at(42, 21, 0) });
  return l.done({ lang: 'hi-IN', pay: 88000, payday: 1, rent: 15500 });
}

/** Six SIPs, a broker, an IPO that takes nothing in the end, and dividends. Most of what leaves her bank is still hers. */
function investor(): Person {
  const l = new Life('Investor in Mumbai, IndusInd and Axis card', { bank: 'INDUSIND', no: '8846', card: '3071', opens: 210000 }, { bank: 'AXIS', no: '6614', card: '6614', opens: 300000 });
  l.finance = true;
  const { r } = l;
  const sips: [number, number, string, string][] = [[3, 10000, 'HDFC MUTUAL FUND', 'HDFCMF'], [5, 7500, 'SBI MUTUAL FUND', 'SBIMFS'], [7, 10000, 'PPFAS MUTUAL FUND', 'PPFASM'], [10, 5000, 'NIPPON INDIA MUTUAL FUND', 'NIPMFS'], [15, 5000, 'MIRAE ASSET MUTUAL FUND', 'MIRAEM'], [20, 2500, 'INDIAN CLEARING CORP', 'BSESTR']];
  for (const d of days(l)) {
    l.noise(d.i);
    if (d.date === 30) l.salary(d.i, 172000, 'DEMO CAPITAL SERVICES PVT LTD');
    for (const [on, amount, to, from] of sips) if (d.date === on) l.apartByMandate(d.i, amount, 'invest', to, { from: `VM-${from}-S`, text: `Your SIP Purchase in Folio 91XXXX12 for Rs. ${amount.toLocaleString('en-IN')}.00 has been processed at the applicable NAV.` });
    if (d.date === 4) l.person(d.i, 10, 'FARIDA DEMO', 41000);
    if (d.date === 9) l.pay(d.i, 20, 'Adani Electricity', 1900, 'upi');
    if (!d.weekend) { l.pay(d.i, 9, 'Mumbai Metro', 40, 'upi'); if (r.chance(0.8)) l.pay(d.i, 19, r.pick(['Mumbai Metro', 'Uber', 'Ola']), 130, 'upi'); }
    if (!d.weekend && r.chance(0.6)) l.pay(d.i, 13, r.pick(['Theobroma', 'Chaayos', 'Malnad Meals']), 240, 'upi');
    if (r.chance(d.weekend ? 0.6 : 0.2)) l.pay(d.i, 21, r.pick(['Zomato', 'Swiggy', 'Behrouz Biryani']), 520, 'card');
    if (r.chance(0.25)) l.pay(d.i, 20, r.pick(['Zepto', 'BigBasket', 'Licious']), 620, 'card');
    if (r.chance(d.diwali ? 0.4 : 0.07)) l.pay(d.i, 16, r.pick(['Amazon', 'Nykaa', 'Lenskart']), 2100, 'card');
    plan(l, d, 8, 'ChatGPT', 1999, 'card');
    plan(l, d, 22, 'Claude', 1950, 'card');
    // Netflix costs more from December.
    plan(l, d, 6, 'Netflix', d.i < 64 ? 499 : 649, 'card');
    if (d.date === 25) l.statement(d.i, 18);
    if (d.date === 11 && d.i > 25) l.payCard(d.i, 'CRED');
    if ([18, 49, 74].includes(d.i)) l.from(d.i, 11, 'DEMO BEVERAGES DIVIDEND', r.whole(180, 900));
  }
  l.apartByUpi(43, 25000, 'invest', 'ZERODHA BROKING LTD', 'zerodhabroking@hdfcbank', { from: 'VM-ZERODH-S', text: 'Funds of Rs. 25,000.00 added to your Zerodha account XX1290.' });
  l.apartByUpi(71, 12000, 'invest', 'GROWW INVEST TECH', 'groww.brk@validicici', { from: 'VM-GROWWZ-S', text: 'Rs.12,000 has been added to your Groww balance.' });
  // An IPO holds the money in her own account, and lets it go when she gets no shares.
  l.send(l.at(50, 14), { from: 'VM-INDUSB-S', text: 'Your UPI mandate request for Rs.14,850.00 towards DEMO FOODS IPO is approved. Amount is blocked in A/C *XX8846 and will be debited only on allotment. - IndusInd Bank' });
  l.send(l.at(56, 14), { from: 'VM-INDUSB-S', text: 'Rs.14,850.00 blocked in A/C *XX8846 towards DEMO FOODS IPO has been released as the mandate is revoked. - IndusInd Bank' });
  l.expect('price_up', 'Netflix', 70, 89, { name: 'Netflix', was: 499, now: 649, more: 150 });
  l.expect('twice', 'ChatGPT and Claude', 60, 89, { job: 'ai', count: 2, all: 3949, saves: 1950 });
  l.act({ do: 'goal', name: 'Ladakh', target: 90000, days: 240, at: +l.at(42, 21, 0) });
  return l.done({ lang: 'mr-IN', pay: 172000, payday: 30, rent: 41000 });
}

/** Three EMIs, two pay-later apps, and a card where only the least is paid. */
function indebted(): Person {
  const l = new Life('Deep in EMIs in Hyderabad, Union Bank and Yes card', { bank: 'UNION', no: '5507', card: '9043', opens: 6000 }, { bank: 'YES', no: '4471', card: '4471', opens: 60000 });
  l.finance = true;
  const { r } = l;
  const card = l.credit!;
  l.fee(72, 750, 'Late payment fee', () => 'Late Payment Fee of INR 750.00 has been charged to your YES BANK Credit Card X4471. Pay on time to avoid charges.', card);
  l.fee(73, 236, 'SMS and minimum balance charges', (left, on) => `A/c *5507 Debited for Rs:236.00 on ${on} 11:20:14 by MIN BAL CHRG INCL GST Avl Bal Rs:${left.toFixed(2)} -Union Bank of India`);
  for (const d of days(l)) {
    l.noise(d.i);
    if (d.date === 1) l.salary(d.i, 46000, 'DEMO CARE BPO PVT LTD');
    if (d.date === 2) l.apartByMandate(d.i, 3420, 'loan', 'BAJAJ FINANCE LTD', { from: 'VM-BAJAJF-S', text: 'We have received your EMI payment of Rs.3420 for loan account XXXX2207. Bajaj Finance' });
    if (d.date === 3) l.person(d.i, 9, 'SRINIVAS REDDY', 9500);
    if (d.date === 4) l.person(d.i, 19, 'LAKSHMAMMA DEMO', 19000);
    if (d.date === 5) l.apartByMandate(d.i, 5150, 'loan', 'HDB FINANCIAL SERVICES', { from: 'VM-HDBFSL-S', text: 'Dear Customer, EMI of Rs. 5150 for loan XXXX9032 is received. HDB Financial Services' });
    if (d.date === 10) l.apartByMandate(d.i, 2310, 'loan', 'HOME CREDIT INDIA FINANCE', { from: 'VM-HCINDI-S', text: 'Payment of Rs 2310 received for your Home Credit loan XXXX118. Thank you.' });
    if (d.date === 15) l.apartByUpi(d.i, 1200 + d.i * 9, 'loan', 'LAZYPAY', 'lazypay.payu@hdfcbank', { from: 'VM-LZYPAY-S', text: 'Your LazyPay bill is paid. Your credit limit is restored.' });
    if (d.date === 16) l.apartByUpi(d.i, 640 + d.i * 7, 'loan', 'SIMPL PAY LATER', 'simpl@ybl', { from: 'VM-SMPLPL-S', text: 'Simpl bill cleared. Thank you for paying on time.' });
    if (d.date === 12) l.pay(d.i, 20, 'TGSPDCL', 900, 'upi');
    if (r.chance(d.weekend ? 0.7 : 0.4)) l.pay(d.i, 21, r.pick(['Swiggy', 'Zomato', 'Swiggy']), 290, 'card');
    if (!d.weekend) l.pay(d.i, 9, r.pick(['Rapido', 'Rapido', 'Uber']), 60, 'upi');
    if (r.chance(0.3)) l.pay(d.i, 19, r.pick(['Ratnadeep Supermarket', 'Zepto']), 240, 'card');
    if (r.chance(0.25)) l.pay(d.i, 14, 'Anna Tiffin Centre', 70, 'upi');
    if (r.chance(d.diwali ? 0.3 : 0.08)) l.pay(d.i, 16, r.pick(['Meesho', 'Flipkart', 'Zudio']), 800, 'card');
    // The bill comes on the 24th and is due on the 12th. She pays the least it takes.
    if (d.date === 24) l.statement(d.i, 18);
    if (d.date === 11 && d.i > 25) l.payCard(d.i, 'bank', card, l.main, Math.round(l.bills.at(-1)!.amount / 20));
  }
  const bill = l.bills.at(-2)!;
  l.expect('part_paid', 'the card, paid at the least', 74, 85, { left: bill.amount - bill.paid[0].amount, card: 'Yes Bank 71' });
  l.expect('fees', 'a late fee and a balance charge', 73, 89, { all: 986, count: 2 });
  l.expect('orders', 'food by app', 50, 63);
  l.expect('short', 'the card bill, more than she has', 70, 74, { bank: 'Union Bank', by: '2026-12-12' });
  return l.done({ lang: 'hi-IN', pay: 46000, payday: 1, rent: 9500 });
}

/** A pension, deposits, medicine and one big premium. A few messages a week. */
function retired(): Person {
  const l = new Life('Retired in Nashik, Bank of Baroda', { bank: 'BOB', no: '1175', card: '6208', opens: 186000 });
  l.finance = true;
  const { r } = l;
  for (const d of days(l)) {
    if (r.chance(0.25)) l.noise(d.i);
    if (d.date === 1) l.salary(d.i, 34800, 'STATE PENSION TREASURY');
    if (d.date === 3 || d.date === 17) l.cash(d.i, 11, 5000, 'COLLEGE ROAD NASHIK');
    if (d.date === 5) l.pay(d.i, 11, 'Shanti Society Maintenance', 0, 'upi', { exact: 2200 });
    if (d.date === 6) l.pay(d.i, 10, 'Sri Sai Medicals', 2300, 'upi');
    if (d.date === 21) l.pay(d.i, 10, 'Sri Sai Medicals', 700, 'upi');
    if (d.date === 13) l.pay(d.i, 17, 'Mahavitaran', 1050, 'upi');
    if (d.i % 45 === 20) l.pay(d.i, 12, 'HP Gas', 0, 'upi', { exact: 856 });
    if (d.i % 30 === 11) l.pay(d.i, 10, 'Shree Sai Clinic', 500, 'upi');
    if (d.weekend && r.chance(0.4)) l.pay(d.i, 9, r.pick(['Gokul Dairy', 'Green Basket Vegetables']), 220, 'upi');
    if (d.i % 28 === 3) l.pay(d.i, 12, 'Jio', 0, 'upi', { exact: 299, order: 'number 94000XXXXX' });
  }
  l.apartByMandate(71, 24310, 'insurance', 'LIC OF INDIA PREMIUM', { from: 'VM-LICIND-S', text: 'Premium of Rs.24310 received under policy 9XXXXXX40. LIC of India' });
  const at = l.at(52, 12);
  const fd = l.slip(at, 100000, '', '', '');
  l.keptApart(at, 100000, 'invest', () => `Rs.1,00,000.00 debited from A/C XX1175 towards opening of Fixed Deposit XXXX4402 on ${at.toLocaleDateString('en-GB').replaceAll('/', '-')}. AvlBal:Rs${fd.balance.toFixed(2)} -BOB`);
  l.person(40, 12, 'AARAV DEMO', 5001);
  l.comesLate(l.pay(59, 18, 'Sri Sai Medicals', 0, 'upi', { exact: 1340 }), 27);
  l.sentAgain(l.pay(66, 11, 'Shree Sai Clinic', 0, 'upi', { exact: 650 }), 4000);
  return l.done({ lang: 'mr-IN', pay: 34800, payday: 1, textsOnly: true });
}

/** A new phone, so there are eight days of messages and no month to compare with. */
function newcomer(): Person {
  const l = new Life('New user with eight days of messages, Federal Bank', { bank: 'FEDERAL', no: '2294', card: '8135', opens: 23500 }, undefined, [], DAYS - 5);
  const { r } = l;
  for (const d of days(l).filter((x) => x.i >= DAYS - 8)) {
    l.noise(d.i);
    l.pay(d.i, 9, r.pick(['Rapido', 'Uber']), 110, 'upi');
    if (r.chance(0.8)) l.pay(d.i, 13, r.pick(['Malnad Meals', 'Chaayos']), 150, 'upi');
    if (r.chance(0.7)) l.pay(d.i, 21, r.pick(['Swiggy', 'Zomato', 'KFC']), 310, 'upi');
    if (r.chance(0.5)) l.pay(d.i, 19, r.pick(['Zepto', 'Blinkit']), 260, 'upi');
  }
  l.pay(DAYS - 4, 16, 'Amazon', 0, 'upi', { exact: 2149 });
  l.person(DAYS - 6, 20, 'ANJU DEMO', 800);
  return l.done({ lang: 'en-IN' });
}

/** Pay lands in one bank, bills leave from another, and savings sit in a third. Then a holiday in Thailand, on two cards. */
function mover(): Person {
  const sbi: Account = { bank: 'SBI', no: '7059', card: '4410', opens: 38000 };
  const federal: Account = { bank: 'FEDERAL', no: '1386', card: '2077', opens: 92000 };
  const sbiCard: Account = { bank: 'SBICARD', no: '5539', card: '5539', opens: 200000 };
  const l = new Life('Three banks, two cards and a trip, Axis, SBI, Federal, ICICI card and SBI Card', { bank: 'AXIS', no: '9921', card: '5083', opens: 54000 }, { bank: 'ICICI', no: '8018', card: '8018', opens: 240000 }, [sbi, federal, sbiCard]);
  l.finance = true;
  const { r } = l;
  const own = 'KABIR DEMO';
  // Both seats are cancelled, and the money comes back in two parts, days apart.
  const seats = l.pay(39, 21, 'MakeMyTrip', 0, 'card', { exact: 21480 });
  l.giveBack(seats, 11200, l.credit!, 'MAKEMYTRIP', '', 4);
  l.giveBack(seats, 6450, l.credit!, 'MAKEMYTRIP', '', 9);
  l.pay(50, 21, 'IndiGo', 0, 'card', { exact: 23910 });
  // Baht on a card. The bank's text never says what it came to in rupees.
  const baht = 2.71;
  const abroad: [number, number, string, number, Account][] = [[76, 15, 'Agoda', 8450, l.credit!], [77, 13, 'Baan Thai Kitchen', 640, l.credit!], [78, 11, '7-Eleven Thailand', 215, sbiCard], [79, 20, 'Baan Thai Kitchen', 880, sbiCard], [80, 12, 'Grab', 320, l.credit!]];
  for (const [i, hour, place, thb, from] of abroad) l.pay(i, hour, place, 0, 'card', { exact: Math.round(thb * baht), from, foreign: { code: 'THB', amount: thb } });
  // The bill, and then the same dinner with the tip in it. The first one is let go.
  const dinner = l.pay(61, 21, 'The Copper Ladle', 0, 'card', { exact: 2640, minute: 40 });
  l.replaced(dinner, 2400, 3);
  for (const d of days(l)) {
    const away = d.i >= 76 && d.i <= 81;
    l.noise(d.i);
    if (d.date === 1) { l.salary(d.i, 138000, 'DEMO CLOUD SYSTEMS PVT LTD'); }
    if (d.date === 2) { l.between(d.i, 10, 45000, l.main, sbi, 'IMPS', own); l.between(d.i, 11, 20000, l.main, federal, 'UPI', own); }
    if (d.date === 3) l.person(d.i, 9, 'NEELAM CHAWLA', 32000, sbi);
    if (d.date === 14) l.between(d.i, 13, 5000, federal, sbi, 'UPI', own);
    if (d.date === 20) l.apartByUpi(d.i, 10000, 'invest', 'ZERODHA BROKING LTD', 'zerodhabroking@hdfcbank', { from: 'VM-ZERODH-S', text: 'Funds of Rs. 10,000.00 added to your Zerodha account XX8811.' });
    if (!away) {
      if (!d.weekend) { l.pay(d.i, 9, 'Delhi Metro', 45, 'upi', { from: sbi }); if (r.chance(0.7)) l.pay(d.i, 19, r.pick(['Uber', 'Ola', 'Rapido']), 260, 'upi'); }
      if (r.chance(0.5)) l.pay(d.i, 13, r.pick(['Haldiram’s', 'Chaayos', 'Burger King']), 260, 'upi', { from: r.pick([l.main, sbi]) });
      if (r.chance(d.weekend ? 0.5 : 0.2)) l.pay(d.i, 21, r.pick(['Zomato', 'Swiggy']), 480, 'card', { from: r.pick([l.credit!, sbiCard]) });
      if (r.chance(0.3)) l.pay(d.i, 20, r.pick(['Blinkit', 'Zepto', 'BigBasket']), 540, 'card', { from: sbiCard });
      if (r.chance(d.diwali ? 0.35 : 0.05)) l.pay(d.i, 16, r.pick(['Amazon', 'Myntra', 'Lenskart']), 2300, 'card');
    }
    if (d.date === 9) l.pay(d.i, 18, 'ACT Fibernet', 0, 'upi', { exact: 943, from: sbi });
    plan(l, d, 11, 'Spotify', 119, 'auto');
    plan(l, d, 16, 'JioSaavn', 99, 'auto');
    // One card is paid from its own bank's rival, and the other through CRED.
    if (d.date === 21) l.statement(d.i, 18, sbiCard);
    if (d.date === 23) l.statement(d.i, 18);
    if (d.date === 7 && d.i > 25) l.payCard(d.i, 'CRED', sbiCard, l.main);
    if (d.date === 8 && d.i > 25) l.payCard(d.i, 'bank', l.credit!, sbi);
  }
  l.expect('refund', 'the first part for the flights', 43, 47, { amount: 11200, place: 'MakeMyTrip' });
  l.expect('refund', 'the second part for the flights', 48, 54, { amount: 6450, place: 'MakeMyTrip' });
  l.pay(62, 17, 'Decathlon', 0, 'upi', { exact: 1799, minute: 20 });
  l.pay(62, 17, 'Decathlon', 0, 'upi', { exact: 1799, minute: 22 });
  l.expect('double', 'the shoes that were paid for twice', 62, 75, { place: 'Decathlon', amount: 1799 });
  l.expect('twice', 'Spotify and JioSaavn', 55, 89, { job: 'music', count: 2, all: 218, saves: 99 });
  // The mailbox knows one bank and one card.
  return l.done({ lang: 'en-IN', pay: 138000, payday: 1, rent: 32000, textsOnly: true });
}

export const more = (): Person[] => [rider(), family(), investor(), indebted(), retired(), newcomer(), mover()];
