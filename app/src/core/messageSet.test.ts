import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orderFromMessage, refundFromMessage, spendFromMessage } from './bankMessages.ts';
import { keptApart, placeOf } from './merchants.ts';

/**
 * A labelled set in the wording Indian banks, wallets and shops use. Every message is invented: no real account, person,
 * reference or order. The label says what a person would: money spent, money back, something bought, or nothing.
 */
type Kind = 'kept apart' | 'spent' | 'not spending' | 'money back' | 'bought';
type Labelled = [kind: Kind, who: string, from: string, text: string, says: string];

const SET: Labelled[] = [
  // Money spent: "amount, who, budget".
  ['spent', 'HDFC card', 'VM-HDFCBK-S', 'Rs.569 spent on HDFC Bank Card x1234 at RAZ*Swiggy on 2026-12-12:14:30:12.Not you? Call 18000000000', '569, Swiggy, food'],
  ['spent', 'HDFC debit card', 'VM-HDFCBK-S', 'Spent Rs.3000 From HDFC Bank Card x1234 At DECATHLON SPORTS On 2026-12-12:14:30:12 Bal Rs.8142.26 Not You? Call 18000000000', '3000, Decathlon, shopping'],
  ['spent', 'HDFC account to account', 'VM-HDFCBK-S', 'HDFC Bank: Rs. 850.00 debited from a/c *1234 on 12/12/26 to a/c **5678 (UPI Ref No. 634512345678). Not you? Call on 18000000000 to report', '850, Unknown payee, other'],
  ['spent', 'HDFC net banking', 'VM-HDFCBK-S', 'Amt Deducted! Rs.12345.67 from your HDFC Bank A/c XX1234 for NEFT txn via HDFC Bank Online Banking Not you?Call 18000000000', '12346, Unknown payee, other'],
  ['spent', 'ICICI card on UPI', 'VM-ICICIT-S', 'ICICI Bank Credit Card XX1234 debited for INR 310.00 on 12-Dec-26 for UPI-634512345678-Zepto. To dispute call 18000000000/SMS BLOCK 1234 to 9200000000', '310, Zepto, groceries'],
  ['spent', 'ICICI cash', 'VM-ICICIT-S', 'ICICI Bank Acc XX123 debited Rs. 2,000.00 on 12-Dec-26 NFS*CASH WDL*12.Avl Bal Rs. 9,000.00.To dispute call 18000000000', '2000, ATM cash, other'],
  ['spent', 'ICICI AutoPay', 'VM-ICICIT-S', 'Your account has been successfully debited with Rs 119.00 on 12-Dec-26 towards Spotify India for UPI Mandate AutoPay, RRN 634512345678-ICICI Bank.', '119, Spotify, other'],
  ['spent', 'ICICI standing instruction', 'VM-ICICIT-S', 'We have successfully processed the payment of INR 649.00 for Netflix, as per the Standing Instruction set on your ICICI Bank Debit Card XX1234.', '649, Netflix, other'],
  ['spent', 'SBI by transfer', 'VM-SBIINB-S', 'Dear Customer, Your A/C XXXXX1234 has a debit by transfer of Rs 1,200.00 on 12/12/26. Avl Bal Rs 9,000.00-SBI', '1200, Unknown payee, other'],
  ['spent', 'SBI UPI', 'VM-SBIUPI-S', 'Dear UPI user A/C X1234 debited by 250.00 on date 12Dec26 trf to RAPIDO Refno 634512345678 If not u? call-1800000000 for other services-SBI', '250, Rapido, travel'],
  ['spent', 'SBI Card e-mandate', 'VM-SBICRD-S', 'Transaction of Rs.299.00 at JioHotstar against E-mandate (SiHub ID - AbC12dEf) registered by you at merchant has been debited to your SBI Credit Card ending 1234 on 12-12-26.', '299, JioHotstar, other'],
  ['spent', 'Axis card', 'VM-AXISBK-S', 'Spent INR 1234 using Axis Bank Credit Card no. XX1234 on 12-12-26 19:53:18 IST at NYKAA. Avl Limit: INR 99,999.99 Not you? SMS BLOCK 1234 to 919900000000', '1234, Nykaa, shopping'],
  ['spent', 'Axis UPI to a person', 'VM-AXISBK-S', 'INR 726.00 debited\nA/c no. XX1234\n12-12-26, 10:19:49\nUPI/P2A/634512345678/RAHUL DEMO\nNot you? SMS BLOCKUPI Cust ID to 919900000000\nAxis Bank', '726, Rahul Demo, other'],
  ['spent', 'Kotak debit card', 'VM-KOTAKB-S', 'Rs.1,499.00 spent via Kotak Debit Card XX1234 at CROMA on 12/12/2026. Avl bal Rs.20,000.00 Not you? Tap example.com', '1499, Croma, shopping'],
  ['spent', 'Kotak UPI', 'VM-KOTAKB-S', 'Sent Rs.500.00 from Kotak Bank A/c X1234 to RAMESH DEMO on 12-12-26. UPI ref 634512345678. Not you, call 18000000000', '500, Ramesh Demo, other'],
  ['spent', 'IDFC First card', 'VM-IDFCFB-S', 'Transaction Successful! INR 370.80 spent on your IDFC FIRST Bank Credit Card ending XX1234 at ZOMATO LTD on 12 DEC 2026 at 08:10 PM Avbl Limit: INR 99999.9 If not done by you, call 180000000', '371, Zomato, food'],
  ['spent', 'IDFC First account', 'VM-IDFCFB-S', 'Spent Rs.448.00 from A/C XX1234 at INSTAMART on 12/12/26. Not you? Call 180000000/SMS BLOCK 1234 IDFC FIRST Bank', '448, Swiggy Instamart, groceries'],
  ['spent', 'Yes Bank card', 'VM-YESBNK-S', 'INR 900.00 spent on YES BANK Card X1234 @UPI_MYNTRA 12-12-2026 02:30:12 pm. Avl Lmt INR 50,000.00. SMS BLKCC 1234 to 9800000000 if not you', '900, Myntra, shopping'],
  ['spent', 'PNB', 'VM-PNBSMS-S', 'Your A/c XXXXXX1234 is debited for Rs.340.00 on 12-12-26 trf to BLINKIT (UPI Ref no 634512345678). If not you, call 18000000000-PNB', '340, Blinkit, groceries'],
  ['spent', 'Bank of Baroda', 'VM-BOBSMS-S', 'Rs.230.00 Dr. from A/C XXXXXX1234 and Cr. to uberrides@hdfcbank. Ref:634512345678. AvlBal:Rs618.85(2026:12:12 09:56:33). Not you? Call 18000000000-BOB', '230, Uber, travel'],
  ['spent', 'BOBCARD', 'VM-BOBCRD-S', 'ALERT: INR 1,000.00 is spent on your BOBCARD ending 1234 at Upi-AJIO on 12-12-2026. Available credit limit is Rs 99,000.00, Current outstanding is Rs 0.00. Not you? Call 18000000', '1000, AJIO, shopping'],
  ['spent', 'Canara', 'VM-CANBNK-S', 'Acct XXXX1234 Dr. INR 70.00 on 12/12/26 to ANAND TEA HOUSE; UPI: 634512345678; Bal INR 900.00. Not you? Call 18000000000-Canara Bank', '70, Anand Tea House, food'],
  ['spent', 'Union', 'VM-UNIONB-S', 'A/c *1234 Debited Rs:151.00 on 12-12-2026 20:15:22 by Mob Bk ref no 634512345678, Fvg: BIGBASKET Avl Bal Rs:900.00. If not you, call 18000000000', '151, BigBasket, groceries'],
  ['spent', 'Federal UPI', 'VM-FEDBNK-S', 'Rs 100.00 sent via UPI on 12-12-2026 at 10:30:00 to RAVI DEMO.Ref:634512345678.Not you? Call 18000000000/SMS BLOCKUPI to 9800000000 -Federal Bank', '100, Ravi Demo, other'],
  ['spent', 'Federal debit', 'VM-FEDBNK-S', 'Debited Rs 240.00 from a/c X1234 on 12Dec26 10:30 via UPI to Chaayos. Ref 634512345678. Bal Rs 900.00 -Federal Bank', '240, Chaayos, food'],
  ['spent', 'Federal card online', 'VM-FEDBNK-S', 'Rs.1230 debited by ECOM Txn using your card XX1234 at FLIPKART on 12Dec2026 10:30. Avl Bal Rs 900.00 -Federal Bank', '1230, Flipkart, shopping'],
  ['spent', 'Federal mandate run', 'VM-FEDBNK-S', 'Your mandate XXXXab12@fifederal registered against YouTube for Rs 149.00 is successfully executed on 12-12-2026 -Federal Bank', '149, YouTube, other'],
  ['spent', 'Indian Bank', 'VM-INDBNK-S', 'Sent Rs.180.00 from A/c *1234 on 12-12-26 to PARADISE MEDICAL.RRN 634512345678.Avl Bal Rs.9000.25.Not you?SMS BLOCK to 9900000000-Indian Bank', '180, Paradise Medical, other'],
  ['spent', 'OneCard', 'VM-ONECRD-S', 'Your bill of Rs. 780.00 at BookMyShow has been cleared with your BOBCARD One Credit Card ending in XX1234. If not you, call 18000000000', '780, BookMyShow, other'],
  ['spent', 'PhonePe', 'VM-PHONPE-S', 'Paid Rs.600 to Blinkit successfully using your UPI account XX1234. UPI Ref 634512345678', '600, Blinkit, groceries'],
  ['spent', 'Paytm wallet', 'VM-PAYTMB-S', 'Paid Rs.60 to Sharma Bakery from your Paytm Wallet on 12-12-2026. Order ID 1234.', '60, Sharma Bakery, food'],
  ['spent', 'PhonePe wallet', 'VM-PHONPE-S', 'Paid Rs.90 to Rapido from wallet on 12-12-2026. Txn ID T2612121234.', '90, Rapido, travel'],
  ['spent', 'Amazon Pay balance', 'VM-AMZPAY-S', 'Rs.250.00 paid to Dominos using your Amazon Pay balance wallet on 12-12-2026.', '250, Domino’s, food'],
  ['spent', 'rent by IMPS', 'VM-IDFCFB-S', 'Your A/c XX1234 has been debited by Rs. 12,345.00 on 12-12-2026. Info: NEFT/ IDFB0000123456/ASHA DEMO. New bal: Rs. 980.89. Team IDFC FIRST Bank', '12345, Asha Demo, other'],
  ['kept apart', 'loan EMI', 'VM-SBIINB-S', 'Your A/c XX1234 is debited for Rs 8,200.00 on 12-12-26 towards DEMO HOME FINANCE for EMI. Avl Bal Rs 9,000.00-SBI', '8200, Demo Home Finance, other'],

  // Money that only moved.
  ['not spending', 'card bill, account side', 'VM-HDFCBK-S', 'Rs.18,400.00 debited from HDFC Bank A/c XX1234 on 12-12-26 towards Credit Card bill payment. Ref 634512345678. Avl bal Rs.9,000.00', ''],
  ['not spending', 'card bill by auto-debit', 'VM-ICICIT-S', 'Your ICICI Bank Savings Account XX123 has been debited with Rs 9,250.00 for outstanding dues on ICICI Bank Credit Card XX1234 on 12-Dec-26.', ''],
  ['not spending', 'card bill through CRED', 'VM-HDFCBK-S', 'Sent Rs.18400.00\nFrom HDFC Bank A/C *1234\nTo CRED Club\nOn 12/12/26\nRef 634512345678\nNot You?\nCall 18000000000', ''],
  ['not spending', 'card bill to SBI Card', 'VM-AXISBK-S', 'INR 7200.00 debited\nA/c no. XX1234\n12-12-26, 10:19:49\nUPI/P2M/634512345678/SBI CARD\nNot you? SMS BLOCKUPI Cust ID to 919900000000\nAxis Bank', ''],
  ['not spending', 'card bill, HDFC card side', 'VM-HDFCBK-S', 'DEAR HDFCBANK CARDMEMBER, PAYMENT OF Rs. 18400.00 RECEIVED TOWARDS YOUR CREDIT CARD ENDING WITH 1234 ON 12-12-2026.YOUR AVAILABLE LIMIT IS RS. 90000.00', ''],
  ['not spending', 'card bill, HDFC online', 'VM-HDFCBK-S', 'HDFC Bank Cardmember, Online Payment of Rs.5000 vide Ref# 634512345678 was credited to your card ending 1234 On 12/DEC/2026', ''],
  ['not spending', 'card bill, SBI card side', 'VM-SBICRD-S', 'We have received payment of Rs.12,345.00 via UPI & the same has been credited to your SBI Credit Card. Your available limit is Rs.99,999.99.', ''],
  ['not spending', 'card bill, OneCard', 'VM-ONECRD-S', 'We have received payment against your OneCard for Rs. 4,300.00 on 12 Dec 2026.', ''],
  ['not spending', 'card bill, IDFC First', 'VM-IDFCFB-S', 'Thank you for payment of INR 3,000.00 towards your FIRST Wealth Credit Card XX1234 on 12 Dec 2026. IDFC FIRST Bank', ''],
  ['not spending', 'card bill, slice', 'VM-SLICEI-S', 'Your slice UPI credit card bill of Rs 2,100 has been paid successfully via autopay.', ''],
  ['not spending', 'to own account', 'VM-ICICIT-S', 'ICICI Bank Acct XX123 debited for Rs 10,000.00 on 12-Dec-26; SELF credited. IMPS:634512345678. Call 18000000000 for dispute.', ''],
  ['not spending', 'to own account, in words', 'VM-KOTAKB-S', 'Rs 25,000.00 transferred from your Kotak Bank A/c XX1234 to your own account XX5678 on 12-12-26.', ''],
  ['kept apart', 'PPF', 'VM-HDFCBK-S', 'Alert! Rs. 50,000.00 transferred to your PPF/SSY A/c No. XX1234 via HDFC Bank Online Banking. Not you?Call 18000000000', '50000, PPF, other'],
  ['not spending', 'Paytm wallet load', 'VM-HDFCBK-S', 'Rs.1000.00 debited from HDFC Bank A/c XX1234 on 12-12-26 to Paytm Wallet load. UPI Ref 634512345678', ''],
  ['not spending', 'wallet, its own side', 'VM-PAYTMB-S', 'Rs.1000 added to your Paytm Wallet from your bank account XX1234 on 12-12-2026. Updated balance Rs.1200.', ''],
  ['not spending', 'Amazon Pay load', 'VM-ICICIT-S', 'ICICI Bank Acct XX123 debited for Rs 2,000.00 on 12-Dec-26 towards Amazon Pay balance top-up. UPI:634512345678.', ''],
  ['not spending', 'UPI Lite load', 'VM-SBIUPI-S', 'Rs.500.00 loaded to UPI LITE from your SBI A/c X1234 on 12-12-26. Ref No 634512345678', ''],
  ['kept apart', 'fixed deposit', 'VM-AXISBK-S', 'Rs 50,000.00 debited from A/c no. XX1234 on 12-12-26 for opening of Fixed Deposit 9200XXXX. Axis Bank', '50000, Fixed deposit, other'],
  ['kept apart', 'recurring deposit', 'VM-SBIINB-S', 'Your A/C XXXXX1234 has been debited by Rs 2,000.00 on 12/12/26 towards Recurring Deposit installment. -SBI', '2000, Recurring Deposit installment, other'],
  ['kept apart', 'broker', 'VM-HDFCBK-S', 'Sent Rs.5000.00\nFrom HDFC Bank A/C *1234\nTo ZERODHA BROKING LTD\nOn 12/12/26\nRef 634512345678\nNot You?\nCall 18000000000', '5000, Zerodha, other'],
  ['kept apart', 'mutual fund', 'VM-KOTAKB-S', 'Sent Rs.3000.00 from Kotak Bank AC X1234 to groww@hdfcbank on 12-12-26.UPI Ref 634512345678. Not you, example.com', '3000, Groww, other'],
  ['not spending', 'failed, not debited', 'VM-ICICIT-S', 'Dear Customer, your UPI transaction of Rs 420.00 to Swiggy was not completed. Your account is not debited. ICICI Bank', ''],
  ['not spending', 'balance', 'VM-CANBNK-S', 'Your a/c XX1234 has an available balance of Rs 9,000.00 as on 12-12-26. Canara Bank', ''],
  ['not spending', 'mandate made', 'VM-FEDBNK-S', 'Your UPI mandate for Rs 199.00 towards Netflix is successfully created from a/c XX1234. -Federal Bank', ''],
  ['not spending', 'refund on its way', 'VM-AMAZON-S', 'Refund of Rs.499 has been initiated for your Amazon order and will be credited to your bank account in 3-5 days.', ''],
  ['not spending', 'bill reminder', 'VM-BOBCRD-S', 'Statement for BOBCARD **1234 for DEC26 is generated. Pay Total: Rs 1000.00 or Min Due: Rs 20.00 by 02-01-27.', ''],

  // Money back: "amount, who, reference".
  ['money back', 'HDFC card', 'VM-HDFCBK-S', 'Alert! Rs. 262.56 refunded by Myntra BANGALORE IN on 12/DEC/2026 & adjusted against HDFC Bank Credit Card 1234 View updated balance here: https://example.com', '263, Myntra, '],
  ['money back', 'HDFC card reversal', 'VM-HDFCBK-S', 'Transaction Reversed!On HDFC Bank CREDIT Card xx1234 Amt: Rs.649 By BOOKMYSHOW On 2026-12-12:17:23:32', '649, BookMyShow, '],
  ['money back', 'ICICI card', 'VM-ICICIT-S', 'AMAZON PAY INDIA refund of Rs 1,249.00 credited to your ICICI Bank Credit Card XX1234 on 12-DEC-26.', '1249, Amazon, '],
  ['money back', 'ICICI card reversal', 'VM-ICICIT-S', 'Dear Customer, your transaction of INR 420.00 on ICICI Bank Credit Card XX1234 at SWIGGY dated 12-Dec-26 at 18:12:17 PM has been reversed. Available Credit limit is INR 9,99,999.99.', '420, Swiggy, '],
  ['money back', 'ICICI UPI', 'VM-ICICIT-S', 'Your account XX123 is credited with Rs 340.00 on 12-Dec-26 as reversal of transaction with UPI: 634512345678.-ICICI Bank', '340, , 634512345678'],
  ['money back', 'SBI Card', 'VM-SBICRD-S', 'Rs. 899 has been credited to your SBI Credit Card xxxx1234, towards reversal/cashback from FLIPKART INTERNET for trxn. dated 12/12/2026', '899, Flipkart, '],
  ['money back', 'Axis card', 'VM-AXISBK-S', 'Txn reversal of INR 2499 at DECATHLON was successful.\nCard no. XX1234\n12-12-26 19:53:18 IST\nAvl Limit: INR 99,999.99\nAxis Bank', '2499, Decathlon, '],
  ['money back', 'IDFC First card', 'VM-IDFCFB-S', 'Transaction of INR 90.00 at BLINKIT is reversed to your FIRST Wealth Credit Card XX1234 on 12 DEC 2026. Please refer to our email for details. IDFC FIRST Bank', '90, Blinkit, '],
  ['money back', 'OneCard', 'VM-ONECRD-S', "You've received a reversal of your transaction of Rs. 123.00 done at ZEPTO on 12 Dec with your OneCard.", '123, Zepto, '],
  ['money back', 'Federal UPI', 'VM-FEDBNK-S', 'Rs 1000.00 reversed to your XXXX1234 on 12-12-2026 for UPI Txn to demo@okaxis. UPI Ref No 634512345678 -Federal Bank', '1000, Demo, 634512345678'],
  ['money back', 'debit that came back', 'VM-HDFCBK-S', 'Rs.420.00 debited from A/c XX1234 on 12-12-26 has been reversed. UPI Ref 634512345678', '420, , 634512345678'],
  ['money back', 'shop to account', 'VM-HDFCBK-S', 'Credit Alert! Rs.499.00 credited to HDFC Bank A/c XX1234 on 12-12-26 from VPA flipkart@axisbank (UPI 634512345678)', '499, Flipkart, 634512345678'],
  ['money back', 'Swiggy to bank', 'VM-SWIGGY-S', 'Refund of Rs.120 for your Swiggy order has been processed to your bank account.', '120, Swiggy, '],

  // Something bought: "shop, thing, amount".
  ['bought', 'Amazon placed', 'VM-AMAZON-S', 'Your order for Puma Running Shoes worth Rs.2,499 has been placed. Track at example.com', 'Amazon, Puma Running Shoes, 2499'],
  ['bought', 'Amazon shipped', 'VM-AMAZON-S', 'Out for delivery: Your package with "boAt Airdopes 141" will be delivered today by 8 PM. Track at example.com', 'Amazon, boAt Airdopes 141, '],
  ['bought', 'Amazon delivered', 'VM-AMAZON-S', 'Delivered: Milton Steel Bottle 1L from Amazon was handed to resident. Rate it at example.com', 'Amazon, Milton Steel Bottle 1L, '],
  ['bought', 'Flipkart placed', 'VM-FLPKRT-S', 'Order Placed: Your order for Redmi 20W Charger with order ID OD123456789012 amounting to Rs.799 has been received.', 'Flipkart, Redmi 20W Charger, 799'],
  ['bought', 'Flipkart shipped', 'VM-FLPKRT-S', 'Shipped: Your Prestige Pressure Cooker with order ID OD123456789012 has been shipped.', 'Flipkart, Prestige Pressure Cooker, '],
  ['bought', 'Flipkart, no thing named', 'VM-FLPKRT-S', 'Delivered: Your Flipkart order OD123456789012 has been delivered. Rate your experience.', ''],
  ['bought', 'Myntra', 'VM-MYNTRA-S', 'Your order of Roadster Denim Jacket for Rs.1,299 has been placed successfully.', 'Myntra, Roadster Denim Jacket, 1299'],
  ['bought', 'Zomato', 'VM-ZOMATO-S', 'Your order of 1 x Paneer Biryani for Rs.320 has been placed.', 'Zomato, Paneer Biryani, 320'],
  ['bought', 'Swiggy, no thing named', 'VM-SWIGGY-S', 'Your order of Rs.420 has been placed. It will reach you in 30 minutes.', ''],
  ['bought', 'Blinkit, a count only', 'VM-BLNKIT-S', 'Your order of 6 items worth Rs.540 has been delivered.', ''],
  ['bought', 'BookMyShow', 'VM-BMSHOW-S', 'Booking confirmed! 2 tickets for Demo Movie at PVR Phoenix on 12 Dec, 7:30 PM. Booking ID ABCD123. Amount paid Rs.780.', 'BookMyShow, Demo Movie, 780'],
  ['bought', 'an advert', 'VM-AMAZON-S', 'Great sale! Your favourite headphones at up to Rs.1,000 off. Order now.', ''],
];

const AT = new Date('2026-12-12T20:16:00').getTime();
const named = (merchant: string) => placeOf(merchant)?.name ?? merchant;

function outcome(from: string, text: string): string {
  const message = { from, text, at: AT };
  const spend = spendFromMessage(message), back = refundFromMessage(message), order = orderFromMessage(message);
  // One message is never two of them.
  if ([spend, back, order].filter(Boolean).length > 1) return 'more than one';
  if (spend) return `${spend.amount}, ${named(spend.merchant)}, ${spend.categoryId}`;
  if (back) return `${back.amount}, ${named(back.merchant)}, ${back.ref ?? ''}`;
  return order ? `${order.shop}, ${order.item}, ${order.amount ?? ''}` : '';
}

test('the labelled set is read as a person would', () => {
  const wrong: string[] = [];
  const score = new Map<Kind, [right: number, all: number]>();
  for (const [kind, who, from, text, says] of SET) {
    const got = outcome(from, text);
    if (kind === 'kept apart') assert.ok(keptApart(spendFromMessage({ from, text, at: AT })!), who);
    const s = score.get(kind) ?? [0, 0];
    score.set(kind, [s[0] + Number(got === says), s[1] + 1]);
    if (got !== says) wrong.push(`${kind}, ${who}: ${got || 'nothing'} (should be ${says || 'nothing'})`);
  }
  if (process.env.SCORE) console.log([...score].map(([k, [n, all]]) => `${k} ${n}/${all}`).join('\n'), '\n', wrong.join('\n '));
  assert.deepEqual(wrong, []);
});
