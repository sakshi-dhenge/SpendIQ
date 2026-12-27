import type { Random } from './random.ts';

/**
 * The wording of messages from Indian banks, shops and phone companies, written from how such messages look and not from
 * our reader's rules. Every number, person and link in them is invented.
 */
export type Bank = 'HDFC' | 'ICICI' | 'SBI' | 'AXIS' | 'KOTAK' | 'IDFC' | 'PNB';
export type Text = { from: string; text: string };

const SENDER: Record<Bank, string> = { HDFC: 'HDFCBK', ICICI: 'ICICIT', SBI: 'SBIUPI', AXIS: 'AXISBK', KOTAK: 'KOTAKB', IDFC: 'IDFCFB', PNB: 'PNBSMS' };
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');
const parts = (d: Date) => ({ d: two(d.getDate()), m: two(d.getMonth() + 1), mon: MONTH[d.getMonth()], y: String(d.getFullYear()), t: `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}` });
/** 1,23,456.00 */
export const comma = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const plain = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const HELP = '18000000000';

export type Account = { bank: Bank; no: string; card?: string };
/** `to` is a name, except at Kotak, which writes the UPI address. */
export type Paid = { at: Date; amount: number; to: string; vpa: string; ref: string; balance: number };

export function sender(bank: Bank, r: Random, kind = 'S') { return `${r.pick(['VM', 'JD', 'AX', 'VK', 'BZ'])}-${SENDER[bank]}-${kind}`; }

export function upi(a: Account, p: Paid, toPerson: boolean): string {
  const { d, m, mon, y, t } = parts(p.at);
  const yy = y.slice(2);
  switch (a.bank) {
    case 'HDFC': return `Sent Rs.${p.amount.toFixed(2)}\nFrom HDFC Bank A/C *${a.no}\nTo ${p.to}\nOn ${d}/${m}/${yy}\nRef ${p.ref}\nNot You?\nCall ${HELP}/SMS BLOCK UPI to 7300000000`;
    case 'ICICI': return `ICICI Bank Acct XX${a.no.slice(1)} debited for Rs ${comma(p.amount)} on ${d}-${mon}-${yy}; ${p.to} credited. UPI:${p.ref}. Call ${HELP} for dispute. SMS BLOCK ${a.no.slice(1)} to 9200000000.`;
    case 'SBI': return `Dear UPI user A/C X${a.no} debited by ${p.amount.toFixed(1)} on date ${d}${mon}${yy} trf to ${p.to} Refno ${p.ref}. If not u? call ${HELP}. -SBI`;
    case 'AXIS': return `INR ${p.amount.toFixed(2)} debited\nA/c no. XX${a.no}\n${d}-${m}-${yy}, ${t}\nUPI/${toPerson ? 'P2A' : 'P2M'}/${p.ref}/${p.to}\nNot you? SMS BLOCKUPI Cust ID to 919900000000\nAxis Bank`;
    case 'KOTAK': return `Sent Rs.${p.amount.toFixed(2)} from Kotak Bank AC X${a.no} to ${p.vpa} on ${d}-${m}-${yy}.UPI Ref ${p.ref}. Not you, https://example.com/KBANKT/Fraud`;
    case 'IDFC': return `Your A/C XXXXXXX${a.no} is debited by INR ${comma(p.amount)} on ${d}/${m}/${yy} for UPI to ${p.to}. UPI Ref ${p.ref}. New Bal: INR ${comma(p.balance)}. Not you? Call ${HELP}. Team IDFC FIRST Bank`;
    case 'PNB': return `Your A/c XXXXXX${a.no} is debited for Rs.${p.amount.toFixed(2)} on ${d}-${m}-${yy} trf to ${p.to} (UPI Ref no ${p.ref}). If not you, call ${HELP}-PNB`;
  }
}

export function debitCard(a: Account, p: Paid): string {
  const { d, m, mon, y, t } = parts(p.at);
  switch (a.bank) {
    case 'HDFC': return `Spent Rs.${plain(p.amount)} From HDFC Bank Card x${a.card} At ${p.to} On ${y}-${m}-${d}:${t} Bal Rs.${plain(p.balance)} Not You? Call ${HELP}/SMS BLOCK DC ${a.card} to 7300000000`;
    case 'SBI': return `Dear Customer, transaction number ${p.ref} for Rs.${p.amount.toFixed(2)} by SBI Debit Card X${a.card} done at ${p.to} on ${d}${mon}${y.slice(2)} at ${t}. Your updated available balance is Rs.${plain(p.balance)}. If not done by you, forward this SMS to 7400000000 or call ${HELP}.`;
    case 'KOTAK': return `Rs.${comma(p.amount)} spent via Kotak Debit Card XX${a.card} at ${p.to} on ${d}/${m}/${y}. Avl bal Rs.${comma(p.balance)} Not you? Tap https://example.com/k`;
    default: return `Your ${a.bank} Bank Debit Card XX${a.card} was used for a purchase of Rs ${comma(p.amount)} at ${p.to} on ${d}-${m}-${y.slice(2)} ${t}. Avl Bal Rs ${comma(p.balance)}. Not you? Call ${HELP}`;
  }
}

export function creditCard(a: Account, p: Paid): string {
  const { d, m, mon, y, t } = parts(p.at);
  switch (a.bank) {
    case 'ICICI': return `INR ${comma(p.amount)} spent using ICICI Bank Card XX${a.card} on ${d}-${mon}-${y.slice(2)} on ${p.to}. Avl Limit: INR ${comma(p.balance)}. If not you, call ${HELP}/SMS BLOCK ${a.card} to 9200000000.`;
    case 'HDFC': return `Spent Rs.${plain(p.amount)} On HDFC Bank Card ${a.card} At ${p.to} On ${y}-${m}-${d}:${t}.Not You? To Block+Reissue Call ${HELP}/SMS BLOCK CC ${a.card} to 7300000000`;
    case 'AXIS': return `Spent INR ${plain(p.amount)}\nAxis Bank Card no. XX${a.card}\n${d}-${m}-${y.slice(2)} ${t} IST\n${p.to}\nAvl Limit: INR ${plain(p.balance)}\nNot you? SMS BLOCK ${a.card} to 919900000000`;
    default: return `Transaction Successful! INR ${comma(p.amount)} spent on your IDFC FIRST Bank Credit Card ending XX${a.card} at ${p.to} on ${d} ${mon.toUpperCase()} ${y} at ${t.slice(0, 5)} Avbl Limit: INR ${comma(p.balance)}. If not done by you, call ${HELP}`;
  }
}

export function atm(a: Account, p: Paid): string {
  const { d, m, mon, y, t } = parts(p.at);
  switch (a.bank) {
    case 'HDFC': return `Withdrawn Rs.${plain(p.amount)} From HDFC Bank Card x${a.card} At +${p.to} On ${y}-${m}-${d}:${t} Bal Rs.${plain(p.balance)} Not You? Call ${HELP}`;
    case 'SBI': return `Rs.${plain(p.amount)} withdrawn at SBI ATM S1BW000${a.card} from A/cX${a.no} on ${d}${mon}${y.slice(2)} Transaction Number ${p.ref.slice(0, 4)}. Available Balance INR ${plain(p.balance)}. If not withdrawn by you, call ${HELP}`;
    case 'PNB': return `Dear Customer, Rs ${comma(p.amount)} withdrawn from your A/c XX${a.no} at ATM ${p.to} on ${d}-${m}-${y} ${t}. Avl Bal Rs ${comma(p.balance)}. Not you? Call ${HELP}-PNB`;
    default: return `Dear Customer, INR ${comma(p.amount)} has been withdrawn from A/c XX${a.no} at ${p.to} ATM on ${d}-${mon}-${y.slice(2)}. Avl Bal INR ${comma(p.balance)}`;
  }
}

/** A plan that charges by itself. */
export function autopay(a: Account, p: Paid): string {
  const { d, m, mon, y } = parts(p.at);
  switch (a.bank) {
    case 'HDFC': return `UPI Mandate: Sent Rs.${p.amount.toFixed(2)} from HDFC Bank A/c ${a.no} To ${p.to} ${d}/${m}/${y.slice(2)} Ref ${p.ref} Not You? Call ${HELP}`;
    case 'ICICI': return `Your account has been successfully debited with Rs ${comma(p.amount)} on ${d}-${mon}-${y.slice(2)} towards ${p.to} for UPI Mandate AutoPay, RRN ${p.ref}-ICICI Bank.`;
    default: return `Your UPI AutoPay mandate for ${p.to} was executed. Rs.${p.amount.toFixed(2)} debited from A/c XX${a.no} on ${d}-${m}-${y.slice(2)}. Ref ${p.ref}`;
  }
}

/** A loan, an investment or insurance by standing instruction. */
export function standing(a: Account, p: Paid): string {
  const { d, m, mon, y } = parts(p.at);
  switch (a.bank) {
    case 'HDFC': return `PAYMENT ALERT!\nINR ${p.amount.toFixed(2)} deducted from HDFC Bank A/C No ${a.no} towards ${p.to} UMRN: HDFC7000000${a.no}`;
    case 'PNB': return `Your A/c XXXXXX${a.no} is debited for Rs.${comma(p.amount)} on ${d}-${m}-${y} towards ${p.to}. Avl Bal Rs.${comma(p.balance)}-PNB`;
    default: return `Your a/c XX${a.no} has been debited with INR ${comma(p.amount)} on ${d}-${mon}-${y.slice(2)} towards ACH ${p.to}. Avl Bal INR ${comma(p.balance)}`;
  }
}

export function credited(a: Account, p: Paid): string {
  const { d, m, mon, y } = parts(p.at);
  switch (a.bank) {
    case 'HDFC': return `Credit Alert!\nRs.${p.amount.toFixed(2)} credited to HDFC Bank A/c XX${a.no} on ${d}-${m}-${y.slice(2)} from VPA ${p.vpa} (UPI ${p.ref})`;
    case 'SBI': return `Dear SBI User, your A/c X${a.no}-credited by Rs.${plain(p.amount)} on ${d}${mon}${y.slice(2)} transfer from ${p.to} Ref No ${p.ref} -SBI`;
    case 'KOTAK': return `Received Rs.${p.amount.toFixed(2)} in your Kotak Bank AC X${a.no} from ${p.vpa} on ${d}-${m}-${y.slice(2)}.UPI Ref:${p.ref}.`;
    default: return `INR ${p.amount.toFixed(2)} credited\nA/c no. XX${a.no}\n${d}-${m}-${y.slice(2)} IST\nUPI/P2A/${p.ref}/${p.to}\n${a.bank} Bank`;
  }
}

export function salary(a: Account, p: Paid): string {
  const { d, mon, y } = parts(p.at);
  return a.bank === 'HDFC'
    ? `Update! INR ${comma(p.amount)} deposited in HDFC Bank A/c XX${a.no} on ${d}-${mon.toUpperCase()}-${y.slice(2)} for NEFT Cr-CITI0000001-${p.to}-SALARY ${mon.toUpperCase()} ${y}-CITIN26${p.ref}.Avl bal INR ${comma(p.balance)}. Cheque deposits in A/C are subject to clearing`
    : `Your A/c XX${a.no} is credited with INR ${comma(p.amount)} on ${d}-${mon}-${y.slice(2)} by NEFT from ${p.to} towards SALARY. Avl Bal INR ${comma(p.balance)}`;
}

/** Money that came back for a payment that failed after it left. */
export function reversed(a: Account, p: Paid): string {
  const { d, m, mon, y } = parts(p.at);
  if (a.bank === 'ICICI') return `Your account XX${a.no.slice(1)} is credited with Rs ${comma(p.amount)} on ${d}-${mon}-${y.slice(2)} as reversal of transaction with UPI: ${p.ref}.-ICICI Bank`;
  if (a.bank === 'SBI') return `Dear SBI UPI User, ur A/cX${a.no} credited by Rs${plain(p.amount)} on ${d}${mon}${y.slice(2)} by (Ref no ${p.ref}) -SBI`;
  return `Rs.${p.amount.toFixed(2)} credited to your A/c XX${a.no} on ${d}-${m}-${y.slice(2)} towards reversal of UPI Ref ${p.ref}. ${a.bank} Bank`;
}

export function failed(p: Paid, bank: Bank): string {
  return bank === 'SBI'
    ? `Dear UPI user, your transaction of Rs ${plain(p.amount)} to ${p.to} could not be completed due to beneficiary bank being down. Amount not debited. Ref ${p.ref} -SBI`
    : `UPI txn of Rs.${p.amount.toFixed(2)} to ${p.to} has failed (Ref ${p.ref}). If money was debited, it will be returned within 3 working days. -${bank} Bank`;
}

export function refund(a: Account, p: Paid, byCard: boolean): string {
  const { d, m, mon, y } = parts(p.at);
  if (byCard && a.bank === 'ICICI') return `Dear Customer, refund of INR ${comma(p.amount)} from ${p.to} has been credited to your ICICI Bank Credit Card XX${a.card} on ${d}-${mon.toUpperCase()}-${y.slice(2)}.`;
  if (byCard) return `Alert! Rs. ${plain(p.amount)} refunded by ${p.to} on ${d}/${mon.toUpperCase()}/${y} & adjusted against ${a.bank} Bank Credit Card ${a.card}`;
  return `Credit Alert! Rs.${p.amount.toFixed(2)} credited to ${a.bank} Bank A/c XX${a.no} on ${d}-${m}-${y.slice(2)} from VPA ${p.vpa} (UPI ${p.ref})`;
}

/** The bank's own balance line, codes and offers, which hold amounts and shop names but no payment. */
export function noise(a: Account, at: Date, r: Random): Text {
  const { d, mon, y } = parts(at);
  const rs = r.whole(120, 4800);
  const store = r.pick(['AMAZON', 'Swiggy', 'MYNTRA', 'BigBasket', 'IRCTC']);
  const ad = (from: string, text: string): Text => ({ from: `${r.pick(['VM', 'JD', 'AD'])}-${from}`, text });
  return r.pick<() => Text>([
    () => ({ from: sender(a.bank, r), text: `${r.digits(6)} is the OTP for your txn of INR ${comma(rs)} at ${store} on ${a.bank} Bank card ending ${a.card ?? a.no}. Valid for 10 mins. Do not share it with anyone.` }),
    () => ({ from: sender(a.bank, r), text: `Available balance in your ${a.bank} Bank A/c XX${a.no} as on ${d}-${mon}-${y.slice(2)} is INR ${comma(rs * 7)}. Subject to clearing.` }),
    () => ({ from: sender(a.bank, r, r.pick(['P', 'S'])), text: `Pre-approved loan of Rs.${comma(rs * 100)} is waiting for you! Get it in your ${a.bank} Bank A/c in 10 seconds. Apply: https://example.com/l T&C` }),
    () => ad(r.pick(['SWIGGY-P', 'SWIGGY-S']), `Hungry? Flat Rs.${r.pick([100, 120, 150])} OFF on orders above Rs.${r.pick([249, 299, 399])}! Use code TRYNEW. Order now https://example.com/s`),
    () => ad(r.pick(['MYNTRA-P', 'AMAZON-P', 'NYKAA-S']), `The big festive sale is LIVE! Up to 70% off. Extra Rs.${r.pick([300, 500])} cashback on orders worth Rs.1,999. Shop https://example.com/m`),
    () => ad('BLNKIT-S', `Your order #${r.digits(6)} is out for delivery and will reach you in 8 minutes. Track: https://example.com/b`),
    () => ad('DLHVRY-S', `Your shipment from ${store} will be delivered today by 9 PM. Pay Rs.${rs} by cash or UPI at delivery if not already paid. OTP ${r.digits(4)}`),
    () => ad('AIRTEL-S', `You have used 90% of your daily 1.5GB data. Recharge with Rs.${r.pick([29, 49])} for 2GB more. https://example.com/a`),
    () => ad('EPFOHO-S', `Dear member, contribution of Rs. ${comma(rs)} for due month ${mon}-${y} has been received in your PF account.`),
  ])();
}
