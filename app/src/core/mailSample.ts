import type { GmailMessage } from './mail.ts';
import type { Mailbox } from './readMail.ts';

/**
 * The inbox of the sample month, in the shape Gmail sends. It goes through the same check and the same reader as a real one.
 * Most of these tell what a text already told, three tell something new, and one only pretends to be a bank.
 */
type Row = { id: string; at: string; domain: string; body: string; fake?: true; /** The email this one is a forwarded copy of. */ copy?: string };
const paid = (amount: string, at: string, time: string, ref: string, to: string) =>
  `Your A/C XXXXXXX4471 has been debited by INR ${amount} on ${at.slice(8, 10)}-${at.slice(5, 7)}-${at.slice(0, 4)} ${time} vide UPI payment reference ${ref} paid to ${to}.`;
const bank = (id: string, at: string, amount: string, ref: string, to: string): Row => ({ id, at, domain: 'idfcfirst.bank.in', body: paid(amount, at, `${at.slice(11)}:00`, ref, to) });
const card = (id: string, at: string, amount: string, shop: string): Row => ({ id, at, domain: 'sbicard.com', body: `Rs.${amount} spent on your SBI Credit Card ending 1182 at ${shop} on ${at.slice(8, 10)}/12/26.` });
const ROWS: Row[] = [
  bank('s1', '2026-12-25T11:30', '310.00', '636012340101', 'BLINKIT'),
  bank('s2', '2026-12-24T21:15', '330.00', '635912340102', 'ZOMATO'),
  card('s3', '2026-12-24T18:20', '400.00', 'ZEPTO'),
  bank('s4', '2026-12-24T10:22', '35.00', '635912340103', 'FRESH JUICE CORNER'),
  { id: 's5', at: '2026-12-24T09:41', domain: 'hdfcbank.net', body: 'Rs.9,999.00 has been debited from your account 0000. If this was not you, open the link below at once.', fake: true },
  bank('s6', '2026-12-23T21:00', '281.00', '635812340104', 'SWIGGY'),
  bank('s7', '2026-12-23T17:46', '20.00', '635812340105', 'SHARMA TEA STALL'),
  bank('s8', '2026-12-22T09:12', '45.00', '635712340106', 'RAPIDO'),
  card('s9', '2026-12-19T12:10', '1,740.00', 'BIGBASKET'),
  { id: 's10', at: '2026-12-18T09:10', domain: 'sbicard.com', body: 'Your SBI Credit Card statement for the card ending 1182 is ready.</p><p>Total Amount Due: Rs. 6,320.00</p><p>Minimum Amount Due: Rs. 320.00</p><p>Payment Due Date: 05 Jan 2027' },
];

/** A second account, where only the card writes. One of its two was forwarded from the first. */
const MORE: Row[] = [card('t1', '2026-12-20T19:32', '240.00', 'BOOKMYSHOW'), { ...card('t2', '2026-12-19T12:10', '1,740.00', 'BIGBASKET'), copy: 's9' }];
export const SAMPLES = ['asha@example.com', 'asha.k@example.com', 'asha.old@example.com'];
const rowsOf = (account: string) => (account === SAMPLES[0] ? ROWS : account === SAMPLES[1] ? MORE : []);

const coded = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_');
const email = ({ id, at, domain, body, fake, copy }: Row): GmailMessage => ({
  id: `sample-${id}`, internalDate: String(new Date(at).getTime()),
  payload: {
    mimeType: 'text/html', body: { data: coded(`<p>Dear Customer,</p><p>${body}</p><p>Regards,</p>`) },
    headers: [
      { name: 'Authentication-Results', value: `mx.google.com; dmarc=${fake ? 'fail' : 'pass'} (p=REJECT) header.from=${domain}` },
      { name: 'From', value: `Alerts <alerts@${domain}>` },
      { name: 'Message-ID', value: `<${copy ?? id}@${domain}>` },
    ],
  },
});

/** It takes about as long as a real one, so the page can be seen filling. */
export function sampleBox(account: string, now: Date, wait = 420): Mailbox & { address(): Promise<string> } {
  const later = <T>(x: T) => new Promise<T>((r) => setTimeout(() => r(x), wait));
  return {
    address: () => later(account),
    list: async (q) => { const since = Number(q.match(/after:(\d+)/)?.[1] ?? 0) * 1000; return later({ ids: rowsOf(account).filter((r) => { const at = new Date(r.at).getTime(); return at >= since && at <= now.getTime(); }).map((r) => `sample-${r.id}`) }); },
    get: (id) => later(email(rowsOf(account).find((r) => `sample-${r.id}` === id)!)),
  };
}
