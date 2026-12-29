/** Who a bank message is from, by the name it is sent under: "VM-HDFCBK-S" is HDFC. A shop or a stranger is nobody here. */
const BANKS: [RegExp, string][] = [
  // The card companies first, because their names hold a bank's.
  [/^sbi(?:crd|card)/, 'SBI Card'], [/^bob(?:crd|card)|^bfsl/, 'BOBCARD'], [/^onec(?:rd|ard)/, 'OneCard'], [/^amex/, 'Amex'],
  [/^hdfcb/, 'HDFC'], [/^(?:atm|cbs|upi)?sbi|^sbyono/, 'SBI'], [/^icici/, 'ICICI'], [/^axis/, 'Axis'], [/^kotak/, 'Kotak'], [/^idfc/, 'IDFC First'],
  [/^bob|^barod/, 'Bank of Baroda'], [/^pnb/, 'PNB'], [/^can(?:bnk|ara)|^cnrb/, 'Canara'], [/^union|^ubi/, 'Union Bank'], [/^indus/, 'IndusInd'],
  [/^yesb/, 'Yes Bank'], [/^fed(?:b|fib|eral)/, 'Federal'], [/^au(?:bank|sfb|bsms)/, 'AU'], [/^rbl/, 'RBL'], [/^idbi/, 'IDBI'],
  [/^indb|^indian/, 'Indian Bank'], [/^boi/, 'Bank of India'], [/^cen(?:tbk|tral)|^cboi/, 'Central Bank'], [/^sc(?:bank|bnk|bl)|^stanc/, 'Standard Chartered'],
  [/^dbs/, 'DBS'], [/^hsbc/, 'HSBC'],
];
const CARDS_ONLY = ['SBI Card', 'BOBCARD', 'OneCard', 'Amex'];

const printedNames = new Map(BANKS.map(([, name]) => [name.toLowerCase(), name]));
printedNames.set('state bank of india', 'SBI');
printedNames.set('punjab national bank', 'PNB');
printedNames.set('american express', 'Amex');
const printedBank = new RegExp('\\b(' + [...printedNames.keys()].join('|') + ')\\b', 'i');

export function statementBank(title: string): string | undefined {
  const name = printedBank.exec(title.replace(/[ \t]+/g, ' '))?.[1];
  return name && printedNames.get(name.toLowerCase());
}

/** A statement can name a primary and an add-on card. Keep only the same suffix as a message. */
export function statementCard(bank: string, line: string) {
  const digits = line.match(/\bcard\s*(?:(?:no\.?|number|ending(?: in| with)?)\s*)?[:#-]?\s*((?:[\dx*][ -]?){3,18}\d)\b/i)?.[1].replace(/[ -]/g, '');
  const suffix = digits && /^(?:\d{4}|\d{12,19}|\d{0,6}[x*]+\d{2,6})$/i.test(digits) ? digits.slice(-2) : '';
  return accountIn('mail:' + bank, 'Credit Card ' + suffix);
}

/** Whether a message came as an email. */
export const byMail = (from: string) => from.startsWith('mail:');

/** Two letters for the network, the name, and one for the kind of message: "VM-HDFCBK-S". "-P" is an advert. */
export function bankFrom(from: string): string | undefined {
  // An email whose sender was already checked, in core/mail.ts.
  if (byMail(from)) return from.slice(5);
  const sender = from.trim().toLowerCase();
  if (/-p$/.test(sender)) return undefined;
  const name = sender.replace(/^[a-z]{2}-/, '').replace(/-[a-z]$/, '');
  return BANKS.find(([p]) => p.test(name))?.[1];
}

/** "Credit card statement for AUGUST 2026" names a month and not a card. */
// The first digits before a mask, as in "4315XXXXXXXX1234", are the network's and not the card's.
const DIGITS = String.raw`[^\d\n;]{0,24}?(?:\d{2,6}[\s-]?(?=[x*]))?[x*.\s-]*(?<!\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s',.-]*)(\d{2,6})(?!\d|[.,]\d|[\s-]?[x*]{2})`;
const CARD_NO = new RegExp(String.raw`\b(?:one|bob)?card\b${DIGITS}`, 'i');
const CREDIT_CARD = /\bcredit ?card\b|\bcc\b|\bonecard\b|\bbobcard\b|\b(?:avl|avbl|avail(?:able)?)\.? ?(?:credit )?(?:limit|lmt)\b/i;
const FROM_ACCOUNT = /\bdebit ?card\b|\b(?:a\/?c|acct|account|ac)\b/i;
/** "A/c XX316 debited towards your credit card" is the bank account's side of it. */
const LEFT_ACCOUNT = /\b(?:a\/?c|acct|account)\b[^;\n]{0,40}\bdebited\b|\bdebited\b[^;\n]{0,30}\b(?:a\/?c|acct|account)\b/i;

/**
 * The account a bank message is about. A bank is one account, "HDFC", and a credit card carries its last two digits,
 * "HDFC 82", because that is the least any bank prints. A debit card is the bank account behind it.
 */
export function accountIn(from: string, text: string): string | undefined {
  const bank = bankFrom(from);
  if (!bank) return undefined;
  // Some banks leave the word "credit" out: "Spent Rs 240 On HDFC Bank Card 4082".
  // "Spent ... From Bank Card ... Bal" is a debit card. A credit card gives a limit.
  const debit = /\bfrom\b[^;\n]{0,30}\bcard\b/i.test(text) && /\bbal(?:ance)?\b/i.test(text);
  const card = CARDS_ONLY.includes(bank) || (CREDIT_CARD.test(text) && !LEFT_ACCOUNT.test(text)) || (/\bspent\b[^;\n]*\bcard\b/i.test(text) && !debit && !FROM_ACCOUNT.test(text));
  if (!card) return bank;
  const no = text.match(CARD_NO)?.[1].slice(-2);
  return no ? `${bank} ${no}` : `${bank} card`;
}

/** Whether what is bought is paid for later. */
export const isCard = (account: string) => /(?: \d\d| card)$/.test(account);
/** "HDFC" for both the account and the card, to say where a number came from. */
export const bankOf = (account: string) => account.replace(/(?: \d\d| card)$/, '');
/** "HDFC card" is what a message without the digits is about, so it can be "HDFC 34". */
export const maybeSame = (a: string, b: string) => a === b || (isCard(a) && isCard(b) && bankOf(a) === bankOf(b) && (a.endsWith(' card') || b.endsWith(' card')));
