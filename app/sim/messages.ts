import type { Random } from './random.ts';

/**
 * The wording of messages from Indian banks, shops and phone companies, written from how such messages look and not from
 * our reader's rules. Every number, person and link in them is invented.
 */
export type Bank = 'HDFC' | 'ICICI' | 'SBI' | 'AXIS' | 'KOTAK' | 'IDFC' | 'PNB' | 'BOB' | 'CANARA' | 'UNION' | 'FEDERAL' | 'INDUSIND' | 'INDIAN' | 'YES' | 'SBICARD';
export type Text = { from: string; text: string };

const SENDER: Record<Bank, string> = { HDFC: 'HDFCBK', ICICI: 'ICICIT', SBI: 'SBIUPI', AXIS: 'AXISBK', KOTAK: 'KOTAKB', IDFC: 'IDFCFB', PNB: 'PNBSMS', BOB: 'BOBSMS', CANARA: 'CANBNK', UNION: 'UNIONB', FEDERAL: 'FEDBNK', INDUSIND: 'INDUSB', INDIAN: 'INDBNK', YES: 'YESBNK', SBICARD: 'SBICRD' };
const CALLED: Partial<Record<Bank, string>> = { BOB: 'Bank of Baroda', CANARA: 'Canara Bank', UNION: 'Union Bank of India', FEDERAL: 'Federal Bank', INDUSIND: 'IndusInd Bank', INDIAN: 'Indian Bank', YES: 'YES BANK', SBICARD: 'SBI Card' };
const called = (b: Bank) => CALLED[b] ?? `${b} Bank`;
/** These write the UPI address and not the name. Union Bank writes neither. */
export const BY_ADDRESS: Bank[] = ['KOTAK', 'BOB', 'FEDERAL', 'INDUSIND'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');
const parts = (d: Date) => ({ d: two(d.getDate()), m: two(d.getMonth() + 1), mon: MONTH[d.getMonth()], y: String(d.getFullYear()), t: `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}` });
/** 1,23,456.00 */
export const comma = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const plain = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const HELP = '18000000000';

export type Account = { bank: Bank; no: string; card?: string; /** What was in it on the first day, or a card's limit. */ opens?: number };
/** `to` is a name, and `vpa` the UPI address some banks write instead. `foreign` is what a card abroad was charged in. */
export type Paid = { at: Date; amount: number; to: string; vpa: string; ref: string; balance: number; foreign?: { code: string; amount: number } };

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
    case 'BOB': return `Rs.${p.amount.toFixed(2)} Dr. from A/C XXXXXX${a.no} and Cr. to ${p.vpa}. Ref:${p.ref}. AvlBal:Rs${p.balance.toFixed(2)}(${y}:${m}:${d} ${t}). Not you? Call ${HELP}-BOB`;
    case 'CANARA': return `Rs.${p.amount.toFixed(2)} paid thru A/C XX${a.no} on ${d}-${m}-${yy} ${t} to ${p.to}, UPI Ref ${p.ref}. If not done, SMS BLOCKUPI to 9900000000.-Canara Bank`;
    case 'UNION': return `A/c *${a.no} Debited for Rs:${p.amount.toFixed(2)} on ${d}-${m}-${y} ${t} by Mob Bk ref no ${p.ref} Avl Bal Rs:${p.balance.toFixed(2)}.If not you, Call ${HELP} -Union Bank of India`;
    case 'FEDERAL': return `Rs ${p.amount.toFixed(2)} debited via UPI on ${d}-${m}-${y} ${t} to VPA ${p.vpa}.Ref No ${p.ref}.Small txns?Use UPI Lite!-Federal Bank`;
    case 'INDUSIND': return `A/C *XX${a.no} debited by Rs ${p.amount.toFixed(2)} towards ${p.vpa}. RRN:${p.ref}. Avl Bal:${p.balance.toFixed(2)}. Not you? Call ${HELP} - IndusInd Bank.`;
    case 'INDIAN': return `A/c *${a.no} debited Rs. ${p.amount.toFixed(2)} on ${d}-${m}-${yy} to ${p.to}. UPI:${p.ref}. Not you? SMS BLOCK to 9200000000, Dial 1930 for Cyber Fraud - Indian Bank`;
    case 'YES': case 'SBICARD': throw Error(`${a.bank} is only a card here`);
  }
}

export function debitCard(a: Account, p: Paid): string {
  const { d, m, mon, y, t } = parts(p.at);
  switch (a.bank) {
    case 'HDFC': return `Spent Rs.${plain(p.amount)} From HDFC Bank Card x${a.card} At ${p.to} On ${y}-${m}-${d}:${t} Bal Rs.${plain(p.balance)} Not You? Call ${HELP}/SMS BLOCK DC ${a.card} to 7300000000`;
    case 'SBI': return `Dear Customer, transaction number ${p.ref} for Rs.${p.amount.toFixed(2)} by SBI Debit Card X${a.card} done at ${p.to} on ${d}${mon}${y.slice(2)} at ${t}. Your updated available balance is Rs.${plain(p.balance)}. If not done by you, forward this SMS to 7400000000 or call ${HELP}.`;
    case 'KOTAK': return `Rs.${comma(p.amount)} spent via Kotak Debit Card XX${a.card} at ${p.to} on ${d}/${m}/${y}. Avl bal Rs.${comma(p.balance)} Not you? Tap https://example.com/k`;
    default: return `Your ${called(a.bank)} Debit Card XX${a.card} was used for a purchase of Rs ${comma(p.amount)} at ${p.to} on ${d}-${m}-${y.slice(2)} ${t}. Avl Bal Rs ${comma(p.balance)}. Not you? Call ${HELP}`;
  }
}

export function creditCard(a: Account, p: Paid): string {
  const { d, m, mon, y, t } = parts(p.at);
  const sum = p.foreign ? `${p.foreign.code} ${comma(p.foreign.amount)}` : undefined;
  switch (a.bank) {
    case 'SBICARD': return `${sum ?? `Rs.${comma(p.amount)}`} spent on your SBI Credit Card ending ${a.card} at ${p.to} on ${d}/${m}/${y.slice(2)}. Trxn. not done by you? Report at https://example.com/Dispute`;
    case 'YES': return `INR ${comma(p.amount)} spent on YES BANK Card X${a.card} @${p.to} ${d}-${m}-${y} ${t}. Avl Lmt INR ${comma(p.balance)}. SMS BLKCC ${a.card} to 9800000000 if not you`;
    case 'ICICI': if (sum) return `${sum} spent using ICICI Bank Card XX${a.card} on ${d}-${mon}-${y.slice(2)} on ${p.to}. Avl Limit: INR ${comma(p.balance)}. If not you, call ${HELP}/SMS BLOCK ${a.card} to 9200000000.`; return `INR ${comma(p.amount)} spent using ICICI Bank Card XX${a.card} on ${d}-${mon}-${y.slice(2)} on ${p.to}. Avl Limit: INR ${comma(p.balance)}. If not you, call ${HELP}/SMS BLOCK ${a.card} to 9200000000.`;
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
    case 'BOB': return `Rs.${plain(p.amount)} withdrawn from A/C XX${a.no} at ATM ${p.to} on ${d}-${m}-${y} ${t}. AvlBal:Rs${p.balance.toFixed(2)}. Not you? Call ${HELP}-BOB`;
    default: return `Dear Customer, INR ${comma(p.amount)} has been withdrawn from A/c XX${a.no} at ${p.to} ATM on ${d}-${mon}-${y.slice(2)}. Avl Bal INR ${comma(p.balance)}`;
  }
}

/** A plan that charges by itself. */
export function autopay(a: Account, p: Paid): string {
  const { d, m, mon, y } = parts(p.at);
  switch (a.bank) {
    case 'HDFC': return `UPI Mandate: Sent Rs.${p.amount.toFixed(2)} from HDFC Bank A/c ${a.no} To ${p.to} ${d}/${m}/${y.slice(2)} Ref ${p.ref} Not You? Call ${HELP}`;
    case 'ICICI': return `Your account has been successfully debited with Rs ${comma(p.amount)} on ${d}-${mon}-${y.slice(2)} towards ${p.to} for UPI Mandate AutoPay, RRN ${p.ref}-ICICI Bank.`;
    case 'FEDERAL': return `Hi, payment of INR ${p.amount.toFixed(2)} for ${p.to} via e-mandate ID: LI789GHI456 on Federal Bank Debit Card ${a.card} is processed successfully. To manage, visit: https://example.com/managesi T&CA - Federal Bank`;
    default: return `Your UPI AutoPay mandate for ${p.to} was executed. Rs.${p.amount.toFixed(2)} debited from A/c XX${a.no} on ${d}-${m}-${y.slice(2)}. Ref ${p.ref}`;
  }
}

/** A loan, an investment or insurance by standing instruction. */
export function standing(a: Account, p: Paid): string {
  const { d, m, mon, y } = parts(p.at);
  switch (a.bank) {
    case 'HDFC': return `PAYMENT ALERT!\nINR ${p.amount.toFixed(2)} deducted from HDFC Bank A/C No ${a.no} towards ${p.to} UMRN: HDFC7000000${a.no}`;
    case 'PNB': return `Your A/c XXXXXX${a.no} is debited for Rs.${comma(p.amount)} on ${d}-${m}-${y} towards ${p.to}. Avl Bal Rs.${comma(p.balance)}-PNB`;
    case 'CANARA': return `An amount of INR ${comma(p.amount)} has been DEBITED to your account XXX${a.no.slice(1)} on ${d}/${m}/${y} towards ${p.to}. Total Avail.bal INR ${comma(p.balance)}.Dial 1930 to report cyber fraud - Canara Bank`;
    case 'UNION': return `A/c *${a.no} Debited for Rs:${p.amount.toFixed(2)} on ${d}-${m}-${y} ${parts(p.at).t} by NACH ${p.to} ref no ${p.ref} Avl Bal Rs:${p.balance.toFixed(2)}.If not you, Call ${HELP} -Union Bank of India`;
    case 'INDUSIND': return `IndusInd A/C Debited; INR ${comma(p.amount)} Ref-ACH DR INW PAY/0000WD2CEFDT2Z58B${y}${m}${d}0001/${p.to}.Bal INR ${comma(p.balance)}.Dispute-Call ${HELP}-IndusInd Bank.`;
    case 'INDIAN': return `A/c *${a.no} debited Rs. ${p.amount.toFixed(2)} on ${d}-${m}-${y.slice(2)} towards NACH ${p.to}. Avl Bal Rs. ${p.balance.toFixed(2)} - Indian Bank`;
    case 'BOB': return `Rs.${p.amount.toFixed(2)} transferred from A/c ...${a.no} to:${p.to}. Total Bal:Rs.${p.balance.toFixed(2)}CR. Avlbl Amt:Rs.${p.balance.toFixed(2)}(${d}-${m}-${y} ${parts(p.at).t}) - Bank of Baroda`;
    default: return `Your a/c XX${a.no} has been debited with INR ${comma(p.amount)} on ${d}-${mon}-${y.slice(2)} towards ACH ${p.to}. Avl Bal INR ${comma(p.balance)}`;
  }
}

export function credited(a: Account, p: Paid): string {
  const { d, m, mon, y } = parts(p.at);
  switch (a.bank) {
    case 'HDFC': return `Credit Alert!\nRs.${p.amount.toFixed(2)} credited to HDFC Bank A/c XX${a.no} on ${d}-${m}-${y.slice(2)} from VPA ${p.vpa} (UPI ${p.ref})`;
    case 'SBI': return `Dear SBI User, your A/c X${a.no}-credited by Rs.${plain(p.amount)} on ${d}${mon}${y.slice(2)} transfer from ${p.to} Ref No ${p.ref} -SBI`;
    case 'KOTAK': return `Received Rs.${p.amount.toFixed(2)} in your Kotak Bank AC X${a.no} from ${p.vpa} on ${d}-${m}-${y.slice(2)}.UPI Ref:${p.ref}.`;
    case 'BOB': return `Dear BOB UPI User: Your account is credited with INR ${p.amount.toFixed(2)} on ${y}-${m}-${d} ${parts(p.at).t} by UPI Ref No ${p.ref}; AvlBal: Rs${p.balance.toFixed(2)} - BOB`;
    case 'UNION': return `A/c *${a.no} Credited for Rs:${p.amount.toFixed(2)} on ${d}-${m}-${y} ${parts(p.at).t} by Mob Bk ref no ${p.ref} Avl Bal Rs:${p.balance.toFixed(2)} -Union Bank of India`;
    case 'CANARA': return `An amount of INR ${comma(p.amount)} has been CREDITED to XXXX${a.no} on ${d}/${m}/${y} towards UPI/${p.ref}/${p.to}. Total Avail.bal INR ${comma(p.balance)} - Canara Bank`;
    case 'FEDERAL': return `Rs ${p.amount.toFixed(2)} credited to your A/c XX${a.no} via UPI on ${d}-${m}-${y} ${parts(p.at).t} from VPA ${p.vpa}.Ref No ${p.ref} -Federal Bank`;
    case 'INDUSIND': return `A/C *XX${a.no} credited by Rs ${p.amount.toFixed(2)} from ${p.vpa}. RRN:${p.ref}. Avl Bal:${p.balance.toFixed(2)}. Not you? Call ${HELP} - IndusInd Bank.`;
    case 'INDIAN': return `Rs.${p.amount.toFixed(2)} credited to a/c *${a.no} on ${d}/${m}/${y} by a/c linked to VPA ${p.vpa} (UPI Ref no ${p.ref}).Dial 1930 for Cyber Fraud - Indian Bank`;
    default: return `INR ${p.amount.toFixed(2)} credited\nA/c no. XX${a.no}\n${d}-${m}-${y.slice(2)} IST\nUPI/P2A/${p.ref}/${p.to}\n${a.bank} Bank`;
  }
}

export function salary(a: Account, p: Paid): string {
  const { d, mon, y } = parts(p.at);
  return a.bank === 'HDFC'
    ? `Update! INR ${comma(p.amount)} deposited in HDFC Bank A/c XX${a.no} on ${d}-${mon.toUpperCase()}-${y.slice(2)} for NEFT Cr-CITI0000001-${p.to}-SALARY ${mon.toUpperCase()} ${y}-CITIN26${p.ref}.Avl bal INR ${comma(p.balance)}. Cheque deposits in A/C are subject to clearing`
    : `Your A/c XX${a.no} is credited with INR ${comma(p.amount)} on ${d}-${mon}-${y.slice(2)} by NEFT from ${p.to} towards SALARY. Avl Bal INR ${comma(p.balance)}`;
}

/** A card's bill. SBI Card gives the total first, and ICICI Bank puts both in one sentence. */
export function statement(a: Account, amount: number, due: Date): string {
  const { d, m, mon, y } = parts(due);
  const least = Math.round(amount / 20);
  switch (a.bank) {
    case 'SBICARD': return `E-statement of SBI Credit Card ending XX${a.card!.slice(2)} has been mailed. Total Amt Due Rs ${plain(amount)}; Min Amt Due Rs ${plain(least)}; Payable by ${d}/${m}/${y}. View at https://example.com/e`;
    case 'ICICI': return `ICICI Bank Credit Card XX${a.card} Statement is sent to your email. Total of Rs ${comma(amount)} or minimum of Rs ${comma(least)} is due by ${d}-${mon.toUpperCase()}-${y.slice(2)}.`;
    default: return `Your ${called(a.bank)} Credit Card XX${a.card} statement is generated. Total Amount Due: INR ${comma(amount)}. Minimum Amount Due: INR ${comma(least)}. Payment Due Date: ${d}-${m}-${y}.`;
  }
}
export function cardPaid(a: Account, amount: number, at: Date, left: number): string {
  const { d, m, y } = parts(at);
  switch (a.bank) {
    case 'SBICARD': return `We have received payment of Rs.${comma(amount)} via BBPS & the same has been credited to your SBI Credit Card. Your available limit is Rs.${comma(left)}.`;
    case 'ICICI': return `Dear Customer, Payment of Rs ${comma(amount)} has been received on your ICICI Bank Credit Card XX${a.card} through Bharat Bill Payment System on ${d}-${m}-${y}.`;
    default: return `Payment of INR ${comma(amount)} has been received towards your ${called(a.bank)} Credit Card XX${a.card} on ${d}-${m}-${y}.`;
  }
}

/** Money that came back for a payment that failed after it left. */
export function reversed(a: Account, p: Paid): string {
  const { d, m, mon, y } = parts(p.at);
  if (a.bank === 'ICICI') return `Your account XX${a.no.slice(1)} is credited with Rs ${comma(p.amount)} on ${d}-${mon}-${y.slice(2)} as reversal of transaction with UPI: ${p.ref}.-ICICI Bank`;
  if (a.bank === 'SBI') return `Dear SBI UPI User, ur A/cX${a.no} credited by Rs${plain(p.amount)} on ${d}${mon}${y.slice(2)} by (Ref no ${p.ref}) -SBI`;
  return `Rs.${p.amount.toFixed(2)} credited to your A/c XX${a.no} on ${d}-${m}-${y.slice(2)} towards reversal of UPI Ref ${p.ref}. ${called(a.bank)}`;
}

export function failed(p: Paid, bank: Bank): string {
  return bank === 'SBI'
    ? `Dear UPI user, your transaction of Rs ${plain(p.amount)} to ${p.to} could not be completed due to beneficiary bank being down. Amount not debited. Ref ${p.ref} -SBI`
    : `UPI txn of Rs.${p.amount.toFixed(2)} to ${p.to} has failed (Ref ${p.ref}). If money was debited, it will be returned within 3 working days. -${called(bank)}`;
}

export function refund(a: Account, p: Paid, byCard: boolean): string {
  const { d, m, mon, y } = parts(p.at);
  if (byCard && a.bank === 'SBICARD') return `Refund of Rs.${comma(p.amount)} from ${p.to} has been credited to your SBI Credit Card ending ${a.card} on ${d}/${m}/${y.slice(2)}.`;
  if (byCard && a.bank === 'ICICI') return `Dear Customer, refund of INR ${comma(p.amount)} from ${p.to} has been credited to your ICICI Bank Credit Card XX${a.card} on ${d}-${mon.toUpperCase()}-${y.slice(2)}.`;
  if (byCard) return `Alert! Rs. ${plain(p.amount)} refunded by ${p.to} on ${d}/${mon.toUpperCase()}/${y} & adjusted against ${a.bank === 'SBICARD' ? 'SBI' : called(a.bank)} Credit Card ${a.card}`;
  return `Credit Alert! Rs.${p.amount.toFixed(2)} credited to ${called(a.bank)} A/c XX${a.no} on ${d}-${m}-${y.slice(2)} from VPA ${p.vpa} (UPI ${p.ref})`;
}

/** The bank's own balance line, codes and offers, which hold amounts and shop names but no payment. */
export function noise(a: Account, main: Account, at: Date, r: Random): { from: string; text: string | ((balance: number) => string) } {
  const { d, mon, y } = parts(at);
  const rs = r.whole(120, 4800);
  const store = r.pick(['AMAZON', 'Swiggy', 'MYNTRA', 'BigBasket', 'IRCTC']);
  const ad = (from: string, text: string): Text => ({ from: `${r.pick(['VM', 'JD', 'AD'])}-${from}`, text });
  return r.pick<() => ReturnType<typeof noise>>([
    () => ({ from: sender(a.bank, r), text: `${r.digits(6)} is the OTP for your txn of INR ${comma(rs)} at ${store} on ${called(a.bank)} card ending ${a.card ?? a.no}. Valid for 10 mins. Do not share it with anyone.` }),
    () => ({ from: sender(main.bank, r), text: (balance) => `Available balance in your ${called(main.bank)} A/c XX${main.no} as on ${d}-${mon}-${y.slice(2)} is INR ${comma(balance)}. Subject to clearing.` }),
    () => ({ from: sender(a.bank, r, r.pick(['P', 'S'])), text: `Pre-approved loan of Rs.${comma(rs * 100)} is waiting for you! Get it in your ${called(a.bank)} A/c in 10 seconds. Apply: https://example.com/l T&C` }),
    () => ad(r.pick(['SWIGGY-P', 'SWIGGY-S']), `Hungry? Flat Rs.${r.pick([100, 120, 150])} OFF on orders above Rs.${r.pick([249, 299, 399])}! Use code TRYNEW. Order now https://example.com/s`),
    () => ad(r.pick(['MYNTRA-P', 'AMAZON-P', 'NYKAA-S']), `The big festive sale is LIVE! Up to 70% off. Extra Rs.${r.pick([300, 500])} cashback on orders worth Rs.1,999. Shop https://example.com/m`),
    () => ad('BLNKIT-S', `Your order #${r.digits(6)} is out for delivery and will reach you in 8 minutes. Track: https://example.com/b`),
    () => ad('DLHVRY-S', `Your shipment from ${store} will be delivered today by 9 PM. Pay Rs.${rs} by cash or UPI at delivery if not already paid. OTP ${r.digits(4)}`),
    () => ad('AIRTEL-S', `You have used 90% of your daily 1.5GB data. Recharge with Rs.${r.pick([29, 49])} for 2GB more. https://example.com/a`),
    () => ad('EPFOHO-S', `Dear member, contribution of Rs. ${comma(rs)} for due month ${mon}-${y} has been received in your PF account.`),
  ])();
}
