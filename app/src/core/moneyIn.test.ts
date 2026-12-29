import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyBook, tell } from './about.ts';
import { spendFromMessage, type Message } from './bankMessages.ts';
import { FIRST_READ_DAYS, firstLook } from './messageImport.ts';
import { creditFromMessage, noticeMoney } from './moneyIn.ts';

// Every message, company and person here is invented.
const NOW = new Date('2026-12-20T18:00:00');
const sms = (text: string, day = '2026-12-01', from = 'VM-DEMOBK-S'): Message => ({ from, text, at: new Date(`${day}T10:00:00`).getTime() });
const dmy = (day: string) => day.split('-').reverse().join('-');
const salary = (day: string, amount = '52,000.00') => sms(`INR ${amount} deposited in Demo Bank A/c XX1234 on ${dmy(day)} for SALARY. Avl bal INR 60,000.00`, day);
const neft = (day: string, sender = 'EXAMPLE TECHNOLOGIES PVT LTD', amount = '52,000.00') =>
  sms(`Update! INR ${amount} deposited in Demo Bank A/c XX1234 on ${dmy(day)} for NEFT Cr-DEMO0000001-${sender}-A PERSON-DEMON52026120112345.Avl bal INR 60,000.00`, day);
const sent = (to: string, amount: number, day: string, tail = '') => sms(`Sent Rs.${amount}.00 from Demo Bank AC X1234 to ${to} on ${dmy(day)}${tail}.`, day);
const seen = (...messages: Message[]) => noticeMoney(messages, NOW);
const values = (...messages: Message[]) => Object.fromEntries(seen(...messages).noticed.map((n) => [n.subject ?? n.key, [n.value, n.events]]));
const FIFTHS = ['2026-10-05', '2026-11-05', '2026-12-05'];

test('salary credits are read, and are never a spend', () => {
  const cases: [string, number, boolean][] = [
    ['INR 52,000.00 deposited in HDFC Bank A/c XX1234 on 01-DEC-26 for SALARY NOV. Avl bal INR 60,000.00', 52000, true],
    ['ICICI Bank Account XX123 credited:Rs. 1,05,000.00 on 01-Dec-26. Info NEFT-DEMON52026120112345-EXAMPLE SOFTWARE LTD. Available Balance is Rs. 1,20,000.00.', 105000, false],
    ['Dear Customer, INR 52,000.00 credited to your A/c No XX1234 on 01/12/2026 through NEFT with UTR DEMON52026120112345 by EXAMPLE TECH PVT LTD, INFO: SALARY -SBI', 52000, true],
    ['INR 52000 credited to A/c no. XX1234 on 01-12-26 at 10:12:13 IST. Info - SAL CR NOV26. Axis Bank', 52000, true],
    ['Your A/c XX1234 is credited with Rs 52,000 on 01-12-26 by ACH CR EXAMPLE SERVICES LTD', 52000, false],
  ];
  for (const [text, amount, named] of cases) {
    const c = creditFromMessage(sms(text));
    assert.deepEqual([c?.amount, c?.salary, c?.at.slice(0, 10)], [amount, named, '2026-12-01'], text);
    assert.equal(spendFromMessage(sms(text)), undefined);
  }
});

test('other money coming in is not pay', () => {
  const others = [
    'Refund of Rs.420.00 from EXAMPLE SERVICES LTD credited to your a/c XX1234 by NEFT.',
    'Rs 50 cashback credited to your a/c XX1234 by EXAMPLE SERVICES LTD via IMPS.',
    'Rs 312.00 credited to A/c XX1234 on 01-12-26 as interest. Info: INT PD.',
    'NEFT to EXAMPLE TECH LTD reversed. Rs 5,000 credited to A/c XX1234.',
    'FD maturity amount Rs 1,00,000 credited to A/c XX1234 on 01-12-26.',
    'Rs.500.00 credited to HDFC Bank A/c XX1234 on 01-12-26 from VPA friend@ybl (UPI 634512345678)',
    'Your Salary Account XX1234 is credited with Rs 5,000 by IMPS from RAVI KUMAR on 01-12-26.',
    'Rs 20,000 credited to a/c XX1234 by NEFT from EXAMPLE BROKING LTD.',
    'Get your salary early! Rs 50,000 loan credited to your bank a/c in minutes. Apply now.',
    'Your salary of Rs 52,000 will be credited to A/c XX1234 on 01-12-26.',
    'Rs 8,000 debited from A/c XX1234 on 01-12-26 to SUNITA for SALARY. UPI Ref 634512345678',
    'Payment of Rs 5,000 received on your Demo Bank Credit Card XX1234 by NEFT.',
  ];
  for (const text of others) assert.equal(creditFromMessage(sms(text)), undefined, text);
  assert.equal(creditFromMessage(sms('INR 52,000 credited to A/c XX1234 for SALARY', '2026-12-01', '+919900000000')), undefined);
});

test('one credit named salary is enough, and an unnamed one needs a second month', () => {
  assert.deepEqual(values(salary('2026-12-07')), { payday: [7, 1], pay: [52000, 1] });
  assert.deepEqual(values(neft('2026-12-07')), {});
  assert.deepEqual(values(neft('2026-11-10'), neft('2026-12-10')), { payday: [10, 2], pay: [52000, 2] });
  assert.deepEqual(values(neft('2026-11-10'), neft('2026-12-10', 'ANOTHER SOLUTIONS LTD')), {});
  assert.deepEqual(values(neft('2026-11-10'), neft('2026-12-10', undefined, '9,000.00')), {});
  assert.deepEqual(values(neft('2026-11-10', 'RAVI KUMAR'), neft('2026-12-10', 'RAVI KUMAR')), {});
});

test('payday sees through weekends', () => {
  const payday = (...days: string[]) => seen(...days.map((d) => salary(d))).noticed.find((n) => n.key === 'payday')?.value;
  // 25 October 2026 is a Sunday, so that pay came on Friday the 23rd.
  assert.equal(payday('2026-10-23', '2026-11-25'), 25);
  // The 6th, moved later, would fit too. Pay moves earlier more often.
  assert.equal(payday('2026-11-06', '2026-12-07'), 7);
  // 1 November 2026 is a Sunday. The pay came on Friday, in the month before.
  assert.equal(payday('2026-10-30', '2026-12-01'), 1);
  assert.equal(payday('2026-09-30', '2026-10-30', '2026-11-30'), 'last');
  assert.equal(payday('2026-10-03', '2026-11-17'), undefined);
});

test('an old job, two jobs and a bonus do not mislead', () => {
  assert.deepEqual(values(salary('2026-10-01')), {});
  assert.deepEqual(values(salary('2026-11-15'), salary('2026-12-01'), salary('2026-12-15')), {});
  assert.deepEqual(values(salary('2026-10-07'), salary('2026-11-07', '90,000.00'), salary('2026-12-07')).pay, [52000, 2]);
  // The same credit announced twice.
  assert.deepEqual(values(salary('2026-12-07'), salary('2026-12-07')).pay, [52000, 1]);
});

test('bills need the bank’s own word, or a payee that repeats every month', () => {
  assert.deepEqual(values(sent('RAMESH', 12000, '2026-12-05', ' for RENT')), { rent: [{ amount: 12000, day: 5 }, 1] });
  assert.deepEqual(values(...FIFTHS.map((d) => sent('RAMESH', 12000, d, ' for RENT'))), { rent: [{ amount: 12000, day: 5 }, 3] });
  const nach = (to: string, amount: number, day: string) => sms(`INR ${amount}.00 deducted from Demo Bank A/C No 1234 on ${dmy(day)} towards ${to} UMRN: DEMO0000001234567890`, day);
  assert.deepEqual(values(nach('LIC OF INDIA', 1500, '2026-12-05')), {});
  assert.deepEqual(values(...FIFTHS.slice(1).map((d) => nach('LIC OF INDIA', 1500, d))), { insurance: [{ amount: 1500, day: 5 }, 2] });
  const loans = [...FIFTHS.map((d) => nach('EXAMPLE FINANCE', 4200, d)), sms('Rs 3,000 debited from a/c XX1234 for EMI of loan on 10-12-26', '2026-12-10')];
  assert.deepEqual(values(...loans), { emi: [{ amount: 7200 }, 4] });
  assert.deepEqual(values(...FIFTHS.map((d) => nach('EXAMPLE MUTUAL FUND', 2000, d)), ...FIFTHS.map((d) => sent('MUMMY', 5000, d))), { sip: [{ amount: 2000, day: 5 }, 3], family: [{ amount: 5000, day: 5 }, 3] });
  assert.deepEqual(values(sms('INR 9000 spent on Demo Credit Card x1234 on 05-12-26 at CROMA. No cost EMI available.', '2026-12-05')), {});
  assert.deepEqual(values(sent('CITY BIKE RENT', 900, '2026-12-05')), {});
});

test('a rent that went up, or a new home, shows only the newest', () => {
  const rent = (to: string, amount: number, day: string) => sent(to, amount, day, ' for RENT');
  assert.deepEqual(values(rent('RAMESH', 12000, FIFTHS[0]), rent('RAMESH', 12000, FIFTHS[1]), rent('RAMESH', 13500, FIFTHS[2])).rent[0], { amount: 13500, day: 5 });
  assert.deepEqual(values(rent('RAMESH', 12000, FIFTHS[1]), rent('SURESH', 15000, FIFTHS[2])).rent[0], { amount: 15000, day: 5 });
});

test('a fixed monthly transfer is only a question, never a fact', () => {
  const { noticed, isThisRent } = seen(...FIFTHS.map((d) => sent('RAMESH', 12000, d)));
  assert.deepEqual(noticed, []);
  assert.deepEqual(isThisRent, [{ payee: 'Ramesh', ifYes: { key: 'bill', subject: 'rent', value: { amount: 12000, day: 5 } }, events: 3, dates: FIFTHS }]);
  assert.equal(tell(emptyBook, [isThisRent[0].ifYes], 'said', NOW).facts[0].from, 'said');
  const card = (d: string) => sms(`INR 2500 spent on Demo Credit Card x1234 on ${dmy(d)} at CITY GYM`, d);
  const none = [
    [sent('RAMESH', 12000, FIFTHS[2])],
    [sent('RAMESH', 12000, FIFTHS[0]), sent('RAMESH', 4000, FIFTHS[1]), sent('RAMESH', 700, FIFTHS[2])],
    FIFTHS.map((d) => sent('MILK MAN', 900, d)),
    FIFTHS.map(card),
    [...FIFTHS.map((d) => sent('RAMESH', 12000, d)), sent('SURESH', 15000, FIFTHS[2], ' for RENT')],
  ];
  for (const messages of none) assert.deepEqual(seen(...messages).isThisRent, []);
});

test('the first look reads six months and returns no message text', async () => {
  let asked = 0;
  const r = await firstLook(async (since) => { asked = since; return [salary('2026-12-07'), sent('RAMESH', 12000, '2026-12-05', ' for RENT')]; }, NOW.getTime());
  assert.equal(asked, NOW.getTime() - FIRST_READ_DAYS * 86_400_000);
  assert.deepEqual(r.noticed.map((n) => [n.key, n.dates]), [['payday', ['2026-12-07']], ['pay', ['2026-12-07']], ['bill', ['2026-12-05']]]);
  assert.doesNotMatch(JSON.stringify(r), /Demo|XX1234|SALARY/i);
});
