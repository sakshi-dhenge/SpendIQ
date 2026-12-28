import type { Message } from '../src/core/bankMessages.ts';
import type { GmailMessage } from '../src/core/mail.ts';
import type { Spend } from '../src/core/types.ts';
import { FIRST, type Paid, type Person } from './life.ts';
import { comma, sender, upi, type Account, type Bank } from './messages.ts';
import { randomFrom } from './random.ts';
import { shops } from './shops.ts';

const domain: Record<Bank, string> = {
  SBI: 'alerts.sbi.co.in', HDFC: 'hdfcbank.net', ICICI: 'icicibank.com', AXIS: 'axisbank.com',
  KOTAK: 'kotak.com', IDFC: 'idfcfirstbank.com', PNB: 'pnb.co.in', BOB: 'bankofbaroda.bank.in', CANARA: 'canarabank.com', UNION: 'unionbankofindia.bank.in',
  FEDERAL: 'federalbank.co.in', INDUSIND: 'indusind.com', INDIAN: 'indianbank.bank.in', YES: 'yes.bank.in', SBICARD: 'sbicard.com',
};
const day = (at: number) => new Date(at).toLocaleDateString('en-GB').replaceAll('/', '-');
const time = (at: number) => new Date(at).toTimeString().slice(0, 8);
const hour = 3_600_000;
const start = +new Date(FIRST + 'T00:00:00');
const morning = (d: number) => start + (24 * d + 6) * hour;

function email(id: string, at: number, bank: Bank, body: string, subject: string): GmailMessage {
  const host = domain[bank];
  const html = '<p>Dear Customer,</p><p>' + body.replaceAll('\n', '</p><p>') + '</p><p>Warm Regards,</p>';
  return { id, internalDate: String(at), payload: {
    mimeType: 'text/html', body: { data: Buffer.from(html).toString('base64url') },
    headers: [
      { name: 'From', value: 'Alerts <alerts@' + host + '>' }, { name: 'Subject', value: subject },
      { name: 'Authentication-Results', value: 'mx.google.com; dmarc=pass header.from=' + host },
    ],
  } };
}

/** The bank often writes the trading name on one alert and the legal name on the other. */
function alert(a: Account, p: Paid, to: string, when: string, ref?: string) {
  const n = comma(p.paid);
  const account = 'XX' + a.no;
  if (p.by === 'card') {
    const card = 'Credit Card ending XX' + a.card;
    if (a.bank === 'ICICI') return `Your ICICI Bank ${card} has been used for a transaction of INR ${n} on ${when}. Info: ${to}.`;
    if (a.bank === 'HDFC') return `Thank you for using your HDFC Bank ${card}. You made a transaction of Rs. ${n} at ${to} on ${when}.`;
    return `INR ${n} spent on your IDFC FIRST Bank ${card} at ${to} on ${when}.`;
  }
  if (p.by === 'debit') return `You have used your ${a.bank} Bank Debit Card ending XX${a.card} for INR ${n} at ${to} on ${when}.`;
  const rrn = ref ? `\nUPI transaction reference number is ${ref}.` : '';
  switch (a.bank) {
    case 'HDFC': return `Rs.${n} has been debited from account ${account} to VPA ${shops.get(p.place)?.vpa ?? 'demo@ybl'} (${to}) on ${when}.${rrn}`;
    case 'ICICI': return `You have successfully made a UPI payment of INR ${n} using the iMobile app to ${to}. The amount was debited from your account ${account}${ref ? ' through transaction ID ' + ref : ''} on ${when}.`;
    case 'AXIS': return `Amount Debited: INR ${n}\nAccount Number: ${account}\nDate &amp; Time: ${when}\n${ref ? 'Transaction Info: UPI/P2M/' + ref + '/' + to : 'Beneficiary: ' + to}`;
    case 'KOTAK': return `You have successfully made a UPI payment of Rs.${n} towards ${to} through the Kotak811 App.\nDate: ${when}${rrn}`;
    case 'SBI': return `Your A/C ${account} has been debited by Rs.${n} on ${when} for UPI transfer to ${to}.${rrn}`;
    default: return `INR ${n} has been debited from your ${a.bank} Bank A/c ${account} towards ${to} on ${when}.${rrn}`;
  }
}

/** A shop writes too, in the language its app is set to. Only a bank's word counts, so none of these may be read. */
export const shopLetters = (at: number): GmailMessage[] => [
  ['auto-confirm@amazon.in', 'आपका Amazon.in ऑर्डर', 'आपका ऑर्डर मिल गया। कुल रकम ₹1,299.00 का पेमेंट आपके HDFC Bank कार्ड से हो गया है।'],
  ['noreply@swiggy.in', 'तुमची ऑर्डर पोहोचली', 'तुमच्या ऑर्डरचे ₹412.00 भरले गेले. UPI Ref 612345678901. धन्यवाद!'],
].map(([from, subject, body], i) => ({ id: 'shop' + i, internalDate: String(at), payload: { mimeType: 'text/html', body: { data: Buffer.from(`<p>${body}</p>`).toString('base64url') }, headers: [
  { name: 'From', value: from }, { name: 'Subject', value: subject }, { name: 'Authentication-Results', value: `mx.google.com; dmarc=pass header.from=${from.split('@')[1]}` },
] } }));

export type Purchase = { paid: Paid; text?: Message; mail?: GmailMessage; statement?: Spend };
/** Track the bank and the card separately. The old text-only run uses illustrative balances and also lets people split bills. */
export function mailbox(person: Person) {
  const { main, credit } = person;
  const r = randomFrom(person.who + ' mail');
  const texts: Message[] = [], letters: GmailMessage[] = [], purchases: Purchase[] = [];
  const send = (a: Account, at: number, body: string, subject = 'Transaction alert') => {
    const m = email('e' + letters.length, at, a.bank, body, subject);
    letters.push(m);
    return m;
  };
  const sms = (a: Account, at: number, text: string) => {
    const m = { rowId: 't' + texts.length, from: sender(a.bank, r), at, text };
    texts.push(m);
    return m;
  };
  const entries: { at: number; change: number }[] = [];
  const balance = (at: number) => entries.reduce((n, e) => n + (e.at <= at ? e.change : 0), 180000);
  const paid = person.paid.filter((p) => p.seen === 'message');
  // Two identical orders three minutes apart, then two different friends at the same price.
  for (const [i, place] of ['Swiggy', 'Swiggy', 'MEERA DEMO', 'KAVYA DEMO'].entries()) {
    const at = morning(54) + i * 180_000;
    const ref = '6' + r.digits(11);
    const amount = i < 2 ? 325 : 275;
    const text = upi(main, { at: new Date(at), amount, to: i < 2 ? 'SWIGGY*ORDER' : place, vpa: i < 2 ? 'swiggy@ybl' : place.split(' ')[0] + '@ybl', ref, balance: 0 }, i >= 2);
    paid.push({ id: 'pair' + i, from: main, at, paid: amount, mine: amount, place, ref, by: 'upi', seen: 'message', named: true, part: i < 2 ? 'food' : 'people', budget: i < 2 ? 'food' : 'other', messages: [{ from: sender(main.bank, r), text, at: at + 8000, rowId: 'pair' + i }] });
  }
  for (const p of paid) {
    const a = p.from;
    const pair = p.id.startsWith('pair');
    const both = pair || !!p.order || !!p.refunded;
    const purchase: Purchase = { paid: p };
    purchases.push(purchase);
    const hasMail = both || (['upi', 'debit', 'card'].includes(p.by) && r.chance(0.78));
    if (!hasMail || both || p.paid > 500 || !r.chance(0.25)) {
      purchase.text = { ...p.messages[0] };
      texts.push(purchase.text);
    }
    if (hasMail) {
      const when = day(p.at) + (r.chance(0.48) ? ' ' + time(p.at) : '');
      const delay = r.chance(0.15) ? r.whole(15, 180) * 60_000 : r.whole(2, 130) * 1000;
      const to = pair && p.part === 'food' ? 'Swiggy Limited' : r.pick(shops.get(p.place)?.upi ?? [p.place]);
      purchase.mail = send(a, p.at + delay, alert(a, p, to, when, pair || r.chance(0.8) ? p.ref : undefined));
    }
    if (p.order) texts.push(p.order.message);
    if (p.order || pair || (p.ref && purchase.text && r.chance(0.28))) {
      purchase.statement = { id: 'line' + purchases.length, at: new Date(p.at).toLocaleDateString('sv-SE'), source: 'statement',
        merchant: p.place, amount: Math.round(p.paid), categoryId: p.budget, ...(p.ref && { ref: p.ref }) };
    }
    if (a === main) entries.push({ at: p.at, change: -Math.round(p.paid) });
    if (p.returned && p.refunded) {
      texts.push(p.returned);
      const account = a === main ? 'account XX' + a.no : 'Credit Card XX' + a.card;
      send(a, p.returned.at + 70_000, `Refund of INR ${comma(p.refunded)} from ${p.place} has been credited to your ${account} on ${day(p.returned.at)}. Original transaction date: ${day(p.at)}.`);
      if (a === main) entries.push({ at: p.returned.at, change: Math.round(p.refunded) });
    }
  }
  for (const m of person.moved) {
    if (!['came in', 'salary', 'UPI Lite load', 'to own account', 'wallet load', 'card bill'].includes(m.why)) continue;
    const n = comma(m.amount);
    const incoming = m.why === 'salary' || m.why === 'came in';
    entries.push({ at: m.at, change: incoming ? m.amount : -m.amount });
    texts.push(...m.messages);
    if (m.why === 'card bill' && credit) {
      const bill = morning(Math.floor((m.at - start) / (24 * hour)) - 12);
      send(credit, bill, `Your Credit Card XX${credit.card} statement is ready.\nTotal Amount Due: INR ${n}\nMinimum Amount Due: INR ${comma(Math.ceil(m.amount / 20))}\nPayment Due Date: ${day(m.at + 72 * hour)}`);
      send(credit, m.at + hour, `Payment of INR ${n} was received on your Credit Card ending XX${credit.card}.`);
      send(main, m.at + hour, `INR ${n} debited from account XX${main.no} towards credit card bill payment on ${day(m.at)}.`);
    } else if (incoming) {
      send(main, m.at + 80_000, `Your account XX${main.no} has been credited with INR ${n} on ${day(m.at)}.`);
    } else {
      const reason = m.why === 'to own account' ? 'your own account XX7788' : m.why;
      send(main, m.at + hour, `Your account XX${main.no} has been debited with INR ${n} towards ${reason} on ${day(m.at)}.`);
    }
  }
  // A fresh bill, paid in part, and purchases after it. All three amounts can be checked independently.
  const last = morning(82);
  const onCard = (from: number, until: number) => paid.filter((p) => p.from === credit && p.at > from && p.at <= until).reduce((n, p) => n + Math.round(p.paid) - Math.round(p.refunded ?? 0), 0);
  let due = 0;
  const deadline = last + 16 * 24 * hour;
  if (credit) {
    const bill = onCard(morning(62), last);
    const part = Math.floor(bill / 3);
    due = bill - part;
    const body = `Credit Card XX${credit.card} statement. Total Amount Due: INR ${comma(bill)}. Minimum Amount Due: INR ${comma(Math.ceil(bill / 20))}. Pay by ${day(deadline)}.`;
    sms(credit, last, body);
    send(credit, last + hour, body);
    const at = morning(85);
    entries.push({ at, change: -part });
    const debit = `INR ${comma(part)} debited from A/c XX${main.no} towards credit card bill payment on ${day(at)}.`;
    const receipt = `Payment of INR ${comma(part)} received on your Credit Card XX${credit.card}.`;
    sms(main, at, debit);
    sms(credit, at + 60_000, receipt);
    send(main, at + hour, debit);
    send(credit, at + 2 * hour, receipt);
  }
  for (const d of [1, 30, 59, 80]) {
    const at = morning(d);
    const body = `A/c XX${main.no} Available balance: INR ${comma(balance(at))}.`;
    sms(main, at, body);
    send(main, at + 60_000, body);
  }
  for (const { paid: p, text } of purchases) if (text && p.from === main) {
    text.text = text.text.replace(/((?:\b|avl)bal(?:ance)?(?: is)?[ :]*(?:Rs[.:]?|INR)?\s*)\d[\d,]*(?:\.\d+)?/i, '$1' + comma(balance(p.at)));
  }
  return { texts, letters, purchases, bank: balance(Infinity), due, deadline, owed: due + onCard(last, Infinity) };
}
