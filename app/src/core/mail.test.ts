import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toldBy } from './accounts.ts';
import { paymentFromMessage, refundFromMessage, spendFromMessage } from './bankMessages.ts';
import { bankMail, mailQuery, sentBy, type GmailMessage } from './mail.ts';

// Every email here is invented, in the wording banks use. No real accounts, people or references.
const AT = new Date('2026-12-28T10:15:00').getTime();
const coded = (s: string) => Buffer.from(s, 'utf8').toString('base64url');
const proof = (domain: string, dmarc = 'pass') => `mx.google.com; dkim=${dmarc} header.i=@${domain} header.s=s1; spf=pass (google.com: domain of alerts@${domain} designates 203.0.113.5 as permitted sender) smtp.mailfrom=alerts@${domain}; dmarc=${dmarc} (p=REJECT sp=REJECT dis=NONE) header.from=${domain}`;
type Extra = { from?: string; checks?: string[]; more?: { name: string; value: string }[]; type?: string };
const mail = (domain: string, body: string, { from = `Alerts <alerts@${domain}>`, checks = [proof(domain)], more = [], type = 'text/html' }: Extra = {}): GmailMessage => ({
  id: '19b1', internalDate: String(AT),
  payload: { mimeType: 'multipart/alternative', headers: [...checks.map((value) => ({ name: 'Authentication-Results', value })), { name: 'From', value: from }, ...more], parts: [{ mimeType: type, body: { data: coded(body) } }] },
});
const page = (...rows: string[]) => `<html><head><style>.a{color:#fff}</style><title>Alert</title></head><body><p>Dear Customer,</p>${rows.map((r) => `<p>${r}</p>`).join('')}<p>If you did not authorize this transaction, please call 1800 1600 or SMS BLOCK. Rs.100 off on your next order.</p><p>Warm Regards,<br>Your Bank</p></body></html>`;
const table = (...rows: [string, string][]) => `<p>Dear Asha,</p><p>Here are the details of your transaction:</p><table>${rows.map(([a, b]) => `<tr><td>${a}</td>\n<td>${b}</td></tr>`).join('\n')}</table><p>If this transaction is not done by you, call us.</p>`;

type Case = [what: string, domain: string, html: string, merchant: string, amount: number, account: string, ref?: string];
const PAID: Case[] = [
  ['HDFC UPI', 'hdfcbank.bank.in', page('Rs.125.00 has been debited from account 1234 to VPA juicecorner@ybl JUICE CORNER on 28-12-26.', 'Your UPI transaction reference number is 634512345678.'), 'Juice Corner', 125, 'HDFC', '634512345678'],
  ['HDFC UPI, newer', 'hdfcbank.bank.in', page('Rs.60.00 is debited from your account ending 1234 towards VPA paytmqr2810@paytm (SHARMA TEA STALL) on 28-12-26.', 'UPI transaction reference no.: 634512345679'), 'Sharma Tea Stall', 60, 'HDFC', '634512345679'],
  ['HDFC credit card', 'hdfcbank.net', page('Thank you for using your HDFC Bank Credit Card ending in 1234 .You made a transaction of Rs. 422.00 at SWIGGY on 28-12-2026 09:18:47 . Authorization code: 012345'), 'Swiggy', 422, 'HDFC 34'],
  ['HDFC credit card, older', 'hdfcbank.net', page('Rs.1500.00 is debited from your HDFC Bank Credit Card ending 1234 towards MYNTRA DESIGNS on 28 Dec, 2026 at 10:10:00.'), 'Myntra', 1500, 'HDFC 34'],
  ['HDFC RuPay card on UPI', 'hdfcbank.bank.in', page('Rs.90.00 is debited from your HDFC Bank RuPay Credit Card ending 1234 and credited to VPA zepto.rzp@hdfcbank (ZEPTO MARKETPLACE PRIVATE LIMITED) on 28 Dec, 2026.', 'UPI transaction reference no.: 634512345670'), 'Zepto', 90, 'HDFC 34', '634512345670'],
  ['ICICI credit card', 'icicibank.com', page('Your ICICI Bank Credit Card XX3210 has been used for a transaction of INR 127.00 on Dec 28, 2026 at 10:12:41. Info: LINGAM VEGETABLES. The Available Credit Limit on your card is INR 1,50,321.18 and Total Credit Limit is INR 2,00,000.00.'), 'Lingam Vegetables', 127, 'ICICI 10'],
  ['ICICI UPI', 'icici.bank.in', page('You have successfully made a UPI payment of ₹1,000 using the iMobile app to RAVI KUMAR. The amount was debited from your account XX123 through transaction ID 634512345671 on Dec 28, 2026 at 09:44 PM.'), 'Ravi Kumar', 1000, 'ICICI', '634512345671'],
  ['ICICI net banking', 'icicibank.com', page('You have made an online payment of INR 799.00 towards Airtel from your Account XX214 on Dec 28, 2026 at 10:01 hours. The Transaction ID is 100234567.'), 'Airtel', 799, 'ICICI'],
  ['Axis UPI', 'axisbank.com', table(['Amount Debited:', 'INR 20.00'], ['Account Number:', 'XX3113'], ['Date &amp; Time:', '28-12-26, 09:12:55 IST'], ['Transaction Info:', 'UPI/P2M/634512345672/GUDDO STORES']), 'Guddo Stores', 20, 'Axis', '634512345672'],
  ['Axis credit card', 'axis.bank.in', table(['Transaction Amount:', 'INR 350.00'], ['Merchant Name:', 'BLINKIT'], ['Axis Bank Credit Card No.', 'XX4321'], ['Date &amp; Time:', '28-12-2026, 09:12:55 IST'], ['Available Limit*:', 'INR 80,000.00'], ['Total Credit Limit*:', 'INR 1,00,000.00']), 'Blinkit', 350, 'Axis 21'],
  ['IDFC First credit card', 'idfcfirstbank.com', page('INR 240.00 spent on your IDFC FIRST BANK Credit Card ending XX1234 at ZOMATO on 28 DEC 2026. Available Limit: INR 45,000.00'), 'Zomato', 240, 'IDFC First 34'],
  ['Kotak', 'kotak.com', page('Rs. 550.00 has been debited from your Account No. XX8293 on 28-DEC-26 towards online purchase vide Ref No. 634512345673 against merchant MYNTRA.'), 'Myntra', 550, 'Kotak', '634512345673'],
  ['AU credit card', 'aubank.in', page('INR 1,001.00 were spent on your AU Bank Credit Card xx5461 at IXIGOTRAIN on 28-12-2026 at 08:11:33 am. Available credit limit is INR 40,000.'), 'ixigo', 1001, 'AU 61'],
  ['HDFC card, no code asked', 'hdfcbank.net', page('Thank you for using HDFC Bank Card XX1005 for Rs. 649.0 at NETFLIX on 28-12-2026 07:00:12 Authorization code:- 123456 Please note that this transaction was conducted without OTP /PIN.'), 'Netflix', 649, 'HDFC'],
  ['Kotak UPI', 'kotak.bank.in', page('You have successfully made a UPI payment of Rs.250.00 towards SHREE STORES through the Kotak811 App.', 'UPI ID: shreestores@kotak', 'Date: 28/12/2026', 'UPI Reference Number: 634512345674'), 'Shree Stores', 250, 'Kotak', '634512345674'],
  ['Kotak auto-pay', 'kotak.com', page('Your account XXXXXXXX5678 has been debited towards NACH/ECS transaction as per details below.', 'Beneficiary: BAJAJ FINANCE LTD', 'UMRN Number: KKBK0000000000123456', 'Amount: Rs.2,400.00'), 'Bajaj Finance', 2400, 'Kotak'],
  ['State Bank debit card', 'alerts.sbi.co.in', table(['Terminal Owner Name', 'DMART'], ['Terminal Id', 'ABC00000'], ['Date &amp; Time', 'Dec 28, 2026, 09:58'], ['Transaction Number', '000000000000'], ['Amount (INR)', '1234.00'], ['Last 4 Digit of Card', 'X4321']), 'DMart', 1234, 'SBI'],
  ['IndusInd credit card', 'indusind.com', page('The transaction on your IndusInd Bank Credit Card ending 2468 for INR 120.00 on 28-12-2026 09:45:10 am at SWIGGY is Approved. Available Limit: INR 1,00,000.00.'), 'Swiggy', 120, 'IndusInd 68'],
  ['IndusInd UPI', 'indusind.bank.in', page('Your IndusInd Bank Account 1234XXXX5678 has been Debited for INR 250.00 towards UPI/634512345675/DR/RAVI KUM/HDFC/ravi.k@okhdfc. The balance available in your Account is INR 10,000.00.'), 'Ravi Kum', 250, 'IndusInd', '634512345675'],
  ['HSBC credit card', 'hsbc.co.in', page('your Credit card no ending with 1234,has been used for INR 1500.00 for payment to MYNTRA on 28 Dec 2026 at 10:10.'), 'Myntra', 1500, 'HSBC 34'],
  ['OneCard', 'getonecard.app', '<p>Your BOBCARD One Credit Card ending in 1234 was used to make a payment.</p>' + table(['Amount:', 'INR 500.00'], ['Merchant:', 'ZOMATO'], ['Date:', '28/12/2026'], ['Time:', '09:30:00']), 'Zomato', 500, 'OneCard 34'],
  ['Yes Bank RTGS', 'yes.bank.in', page('An amount of INR 12,345.00 has been debited to your A/C. No. XX0000 on 28-DEC-2026 10:10:30 on account of RTGS:YESBR9999010100000000/Mr RAVI DEMO Available Balance on 28-DEC-26 is INR 23,456.78 and Total available balance (including linked deposits and Limit) is INR 23,456.78.'), 'Ravi Demo', 12345, 'Yes Bank'],
];

test('payments in bank emails are read like the ones in texts', () => {
  for (const [what, domain, html, merchant, amount, account, ref] of PAID) {
    const m = bankMail(mail(domain, html));
    const s = m && spendFromMessage(m);
    assert.deepEqual([s?.merchant, s?.amount, s?.account, s?.ref], [merchant, amount, account, ref], `${what}: ${m?.text}`);
    assert.equal(s?.at.slice(0, 10), '2026-12-28', what);
    assert.equal(s?.id, 'mail-19b1', what);
  }
});

test('a card bill, a limit, a balance, a refund and money coming in are read too', () => {
  const told = (domain: string, html: string) => toldBy(bankMail(mail(domain, html))!);
  const bill = told('sbicard.com', page('Your SBI Card Monthly Statement for card ending XX82 is ready.') + table(['Total Amount Due', '₹ 6,320.00'], ['Minimum Amount Due', '₹ 320.00'], ['Payment Due Date', '05 Jan 2027']));
  assert.deepEqual(bill.map((t) => [t.kind, t.account, t.amount, t.least, t.due, t.via]), [['bill', 'SBI Card 82', 6320, 320, '2027-01-05', 'mail']]);
  // Axis prints its headings first, and ICICI the month before the day.
  assert.deepEqual(told('axisbank.com', page('Please find enclosed your credit card statement for DECEMBER 2026.', 'Total Amount Due INR Minimum Amount Due (INR) Payment Due Date (DD-MM-YYYY) 2735.62 Dr 137 Dr 07/01/2027')).map((t) => [t.kind, t.amount, t.least, t.due]), [['bill', 2736, 137, '2027-01-07']]);
  assert.deepEqual(told('icici.bank.in', page('Payment due by January 9, 2027', 'ICICI Bank Credit Card XX7319', 'Minimum Amount Due: ₹1,140.00', 'Total Amount Due: ₹22,764.35')).map((t) => [t.kind, t.account, t.amount, t.least, t.due]), [['bill', 'ICICI 19', 22764, 1140, '2027-01-09']]);
  assert.deepEqual(told('indusind.com', page('Your IndusInd Bank Account 1234XXXX5678 has been Credited for INR 15,000.00 towards N/DEMON52026122812345/HDFC0001234/DEMO TRADERS. The balance available in your Account is INR 25,000.00.')).map((t) => [t.kind, t.amount]), [['balance', 25000]]);
  assert.deepEqual(told('icicibank.com', PAID[5][2]).map((t) => [t.kind, t.account, t.amount]), [['limit', 'ICICI 10', 150321]]);
  assert.deepEqual(told('axis.bank.in', PAID[9][2]).map((t) => [t.kind, t.account, t.amount]), [['limit', 'Axis 21', 80000]]);
  assert.deepEqual(told('hdfcbank.bank.in', page('Amount received: INR 25,000.00', 'Account: XX1234', 'Date: 28-DEC-2026', 'Reference Details: NEFT Cr-YESB0000001-DEMO PAYROLL-ASHA-YESBN62026122800', 'Available Balance: INR 41,200.50')).map((t) => [t.kind, t.account, t.amount]), [['balance', 'HDFC', 41201]]);
  assert.deepEqual(told('hdfcbank.bank.in', page('Rs.500.00 has been credited to account 1234 from VPA ravi@ybl RAVI KUMAR on 28-12-26.')).map((t) => [t.kind, t.amount]), [['in', 500]]);
  assert.deepEqual(told('idfcfirstbank.com', page('Payment of Rs. 1,234.56 was received on your FIRST Wealth Credit Card ending with XX1234 on 28 Dec 2026.')).map((t) => [t.kind, t.account, t.amount]), [['paid', 'IDFC First 34', 1235]]);
  assert.equal(refundFromMessage(bankMail(mail('icicibank.com', page('We have received merchant credit refund on your ICICI Bank Credit Card XX3210 for INR 300.00 on December 28, 2026 from MYNTRA.')))!)?.amount, 300);
});

test('the subject says which card an email is about, and never how much', () => {
  const read = (domain: string, subject: string, body: string) => bankMail(mail(domain, body, { more: [{ name: 'Subject', value: subject }] }))!;
  const [axis, hdfc] = [PAID[9][2], page('Thank you for using HDFC Bank Card XX1005 for Rs. 649.0 at NETFLIX on 28-12-2026 07:00:12')];
  // Axis prints the digits in the subject alone, so the bill meets the purchases on the same card.
  const bill = page('Please find enclosed your credit card statement for DECEMBER 2026.', 'Total Amount Due INR Minimum Amount Due (INR) Payment Due Date (DD-MM-YYYY) 2735.62 Dr 137 Dr 07/01/2027');
  assert.equal(toldBy(read('axis.bank.in', 'Your Axis Bank Select Credit Card Statement ending XX21 - December 2026', bill))[0].account, spendFromMessage(read('axis.bank.in', 'Transaction alert on your Axis Bank Credit Card', axis))!.account);
  // Without a subject the month is still not a card.
  assert.equal(toldBy(bankMail(mail('axis.bank.in', bill))!)[0].account, 'Axis card');
  assert.equal(spendFromMessage(read('hdfcbank.bank.in', 'Alert : Update on your HDFC Bank Credit Card', hdfc))?.account, 'HDFC 05');
  assert.equal(spendFromMessage(read('hdfcbank.bank.in', 'Rs.649.00 debited via Debit Card **1005', hdfc))?.account, 'HDFC');
  assert.equal(read('hdfcbank.bank.in', 'Rs.900.00 spent on your Credit Card', page('Watch out for fraud this festive season.')).text, '');
});

test('a card bill that was paid is taken off, however the bank thanks them', () => {
  const PAYMENTS: [string, string, string, string, number][] = [
    ['aubank.in', 'AU Bank Credit Card Payment Alert', page('Payment of Rs.163.00 was credited to your Card xx5461 on 28/12/2026.'), 'AU 61', 163],
    ['kotak.com', '', page('Thank you for your payment of Rs.2537.75 for your Kotak Credit Card ending with xx7291 on 28-Dec-2026. Available credit limit is Rs.85000'), 'Kotak 91', 2538],
    ['hsbc.co.in', '', page('We have received credits of ₹ 5,000.00 on your HSBC credit card ending with 1234 on 28/12/2026.'), 'HSBC 34', 5000],
    ['sbicard.com', '', table(['Card No :', 'xxxx xxxx xxxx 1234'], ['Payment Amount (Rs Ps) :', '5,000.00'], ['Payment Date :', '28th Dec 2026']), 'SBI Card 34', 5000],
  ];
  for (const [domain, subject, body, account, amount] of PAYMENTS) {
    const paid = toldBy(bankMail(mail(domain, body, { more: [{ name: 'Subject', value: subject }] }))!).filter((t) => t.kind !== 'limit');
    assert.deepEqual(paid.map((t) => [t.kind, t.account, t.amount]), [['paid', account, amount]], domain);
  }
});

test('money that comes in or comes back under a table is read', () => {
  const read = (domain: string, body: string) => bankMail(mail(domain, body))!;
  const neft = read('alerts.sbi.co.in', table(['Your account has been credited for NEFT received as per the details given below', ''], ['Credited to Your A/c:', 'XX7316'], ['Amount:', 'INR 18,500.00'], ['UTR No.:', 'N123456789012345'], ['Sent by:', 'DEMO TRADERS']));
  const upi = read('kotak.com', table(['You’ve received a UPI Credit in your Kotak A/c (XX9999).', 'Here is the summary:'], ['Date:', '28-Dec-26'], ['Amount:', '₹2500.50'], ['Sender:', 'RAVI DEMO']));
  assert.deepEqual([neft, upi].map((m) => toldBy(m).map((t) => [t.kind, t.account, t.amount])), [[['in', 'SBI', 18500]], [['in', 'Kotak', 2501]]]);
  const back = refundFromMessage(read('hdfcbank.bank.in', page('A transaction reversal of Rs. 84.00 has been initiated to your HDFC Bank Credit Card ending 1005', 'From Merchant: MYNTRA', 'Date Time: 28 Dec, 2026 at 09:00:01', 'Please allow up to 48 hours')));
  assert.deepEqual([back?.amount, back?.merchant], [84, 'Myntra']);
});

test('a masked card number is known by its last digits, and an advert or a summary is not a payment', () => {
  const read = (body: string) => paymentFromMessage(bankMail(mail('hdfcbank.bank.in', page(body)))!)?.spend;
  assert.equal(read('Rs.900.00 is debited from your HDFC Bank Credit Card 4315XXXXXXXX1234 towards MYNTRA on 28 Dec, 2026 at 10:10:00.')?.account, 'HDFC 34');
  assert.equal(read('Rs.900.00 is debited from your HDFC Bank Credit Card 4315 XXXX XXXX 1234 towards MYNTRA on 28 Dec, 2026 at 10:10:00.')?.account, 'HDFC 34');
  assert.equal(read('Rs.5,000 spent on your HDFC Bank Credit Card earns 10X points. Valid till 31-12-2026.'), undefined);
  assert.equal(read('Total debited: Rs.45,000.00 from account 1234 in December.'), undefined);
});

test('an email that only sells, warns or announces is not a payment', () => {
  for (const body of ['Get flat Rs.500 off at MYNTRA with your HDFC Bank Credit Card. Offer valid till 31 Dec.', 'Rs.4,999 will be debited from your account on 02-01-2027 towards Netflix mandate.',
    'Your OTP for a transaction of Rs.900 at AMAZON is 123456.', 'You are pre-approved for a loan of Rs.5,00,000. Apply now.', 'Your transaction of Rs.250.00 at SWIGGY was declined.', 'Watch out for fraud this festive season.']) {
    const m = bankMail(mail('hdfcbank.bank.in', page(body)))!;
    assert.equal(paymentFromMessage(m), undefined, body);
    assert.deepEqual(toldBy(m).filter((t) => t.kind !== 'limit'), [], body);
  }
});

test('only a bank that Gmail vouches for is believed', () => {
  const body = PAID[0][2];
  const good = 'hdfcbank.bank.in';
  assert.equal(sentBy(mail(good, body)), 'HDFC');
  assert.equal(sentBy(mail('alerts.sbi.co.in', body)), 'SBI');
  const forged: [string, GmailMessage][] = [
    ['another domain, checked and fine', mail('evil.example', body)],
    ['a bank’s name before another address', mail('evil.example', body, { from: `"alerts@${good}" <offers@evil.example>` })],
    ['a domain that only starts like the bank’s', mail(`${good}.evil.example`, body)],
    ['a domain that only ends like the bank’s', mail('nothdfcbank.net', body)],
    ['the check failed', mail(good, body, { checks: [proof(good, 'fail')] })],
    ['no check', mail(good, body, { checks: [] })],
    ['a check the sender wrote', mail(good, body, { checks: [proof(good).replace('mx.google.com', 'mx.evil.example'), proof(good)] })],
    ['the sender’s check under the real one', mail(good, body, { checks: [proof(good, 'fail'), proof(good)] })],
    ['a pass hidden in a comment', mail(good, body, { checks: [`mx.google.com; spf=pass (dmarc=pass header.from=${good}); dmarc=fail header.from=${good}`] })],
    ['a second result slipped into the envelope', mail(good, body, { checks: [`mx.google.com; spf=pass smtp.mailfrom="a; dmarc=pass header.from=${good};"@evil.example; dmarc=fail header.from=${good}`] })],
    ['a pass for someone else', mail(good, body, { checks: [proof('evil.example')] })],
    ['two senders', mail(good, body, { more: [{ name: 'From', value: 'x@evil.example' }] })],
    ['two addresses in one line', mail(good, body, { from: `a@${good}, b@evil.example` })],
  ];
  for (const [why, m] of forged) {
    assert.equal(sentBy(m), undefined, why);
    assert.equal(bankMail(m), undefined, why);
  }
});

test('Gmail is asked for bank mail only, from a moment on', () => {
  const q = mailQuery(AT);
  assert.match(q, /^from:\(hdfcbank\.bank\.in OR /);
  assert.match(q, new RegExp(`after:${AT / 1000}$`));
  assert.ok(q.length < 1500);
});

test('a fee heading or a mandate status in the row before the amount changes what the bank meant', () => {
  const read = (...lines: string[]) => spendFromMessage(bankMail(mail('hdfcbank.bank.in', page(...lines)))!);
  const fee = read('Finance charges', 'INR 310.00 billed to your credit card XX1234.');
  assert.deepEqual([fee?.merchant, fee?.amount], ['Bank charges, finance charges', 310]);
  assert.equal(read('Finance charges', 'INR 310.00 will be billed to your credit card XX1234.'), undefined);
  assert.equal(read('UPI mandate registered successfully', 'Transaction amount: INR 310', 'Merchant Name: LIC', 'Account number: XX1234'), undefined);
  assert.equal(read('Mandate registered successfully', 'Transaction amount: INR 310', 'Merchant Name: LIC', 'Account number: XX1234'), undefined);
  assert.equal(read('NACH debit failed', 'Transaction amount: INR 310', 'Merchant Name: LIC', 'Account number: XX1234'), undefined);
  assert.equal(read('NACH debit successful', 'Transaction amount: INR 310', 'Merchant Name: LIC', 'Account number: XX1234')?.purpose, 'insurance');
});

test('mail can report a card purchase without any rupee amount', () => {
  const message = bankMail(mail('icicibank.com', page('USD 9.99 spent using ICICI Bank Card XX8018 on 28-Dec-26 on DEMO APP.')))!;
  assert.equal(spendFromMessage(message), undefined);
  assert.deepEqual(toldBy(message).map((r) => [r.kind, r.account, r.currency, r.amount]), [['foreign', 'ICICI 18', 'USD', 9.99]]);
});
