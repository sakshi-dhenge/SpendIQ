import { accountIn, bankFrom, byMail } from './banks.ts';
import { detailsIn } from './details.ts';
import { dayKey, type Payment } from './money.ts';
import { billerIn, isFinance, knownPayee, mandate, NO_BUDGET, paymentPlace, placeOf, type Purpose } from './merchants.ts';
import type { Spend } from './types.ts';

/** One message as it arrived. An SMS today; an email receipt has the same three parts. */
export type Message = {
  rowId?: string;
  /** An SMS header such as "VM-HDFCBK-S", or an email address. */
  from: string;
  text: string;
  /** When it arrived, in epoch milliseconds. */
  at: number;
  /** An email's own id, which stays the same when it is forwarded to another account. */
  letter?: string;
};

/** Banks and shops send under a name. A sender without a letter is a phone number, so a person. "-P" marks an advert. */
const fromBusiness = (from: string) => /[a-z]/i.test(from) && !/-P$/i.test(from.trim());

/**
 * What follows the payment itself: who to call, what is left, and warnings. It holds phone numbers and other amounts,
 * so nothing is read from it.
 */
const HELP = /\b(?:if not (?:you|u|done)|not (?:you|u)\b|(?:txn|trxn|transaction)\.? not done|(?:to )?(?:report|dispute)|for dispute|call \+?\d|call us|sms block|to manage,? visit|(?:never|do not|don'?t) share|small txns)/i;
// Banks append financing offers even to a completed card purchase.
const PITCH = /\b(?:can be converted|(?:to )?convert(?: this| your)?|avail|get|apply for|pre[- ]?approved|(?:you are )?eligible|enjoy|now pay|easy emi|no[- ]?cost emi|need a loan)\b(?=[^;\n]{0,72}\b(?:emis?|loans?)\b)/i;
const BALANCE = /\b(?:avl|avbl|aval|avail(?:able)?|total avail|updated|clear|closing)\.?\s*(?:bal|balance|lmt|limit|credit)|\bavlbal|\b(?:bal|balance)\b(?! (?:ch|fee))/i;
const before = (text: string, tail: RegExp) => text.slice(0, text.search(tail) === -1 ? undefined : text.search(tail));

/** Any of these means no money has moved, or that we can't be sure. */
const VERIFICATION = /\botp\b|one[- ]?time (?:password|passcode|pin)|verification code/;
const NOT_A_PAYMENT = [
  VERIFICATION,
  /\b(?:will|shall|would|to|may|can) (?:be|get) (?:auto[- ]?)?(?:debited|deducted|charged|paid|sent|presented|processed|collected|transferred)/,
  /\b(?:upcoming|scheduled|reminder|did not go through|not (?:be |been )?(?:done|executed|paid|debited|deducted|charged|billed)|being processed|under process|no (?:debit|payment) (?:has been )?made)\b/,
  /\b(?:will|may|shall|to) be (?:billed|posted|levied|opened|booked)\b|\b(?:auto[- ]?renewed|renewed automatically)\b/,
  /^(?!.*\b(?:spent|debited|deducted)\b).*\b(?:presented|waived|waiver)\b/,
  // A hold may be called a successfully executed mandate. Only an actual allotment debit leaves the account.
  /\b(?:unblocked|lien released|hold released|block released|amount blocked|blocked amount)\b/,
  /^(?=.*\b(?:ipo|asba)\b)(?!.*\b(?:debited|deducted)\b)/,
  /\b(?:mandate|auto[- ]?pay|standing instruction|si|sip)\b.{0,50}\b(?:registration|setup|creation|revocation|cancellation) (?:is |was )?(?:successful|complete)/,
  // An executed debit may say which instalment was due.
  /^(?!.*\b(?:debited|deducted|paid successfully|payment successful)\b).*\b(?:is due|due (?:today|tomorrow|shortly|in|on|date|by|amount)|(?:total|min(?:imum)?) (?:amt |amount )?due)\b/,
  /\bfail(?:ed|ure|s)?\b|\bdeclined\b|\bunsuccessful|\bnot (?:been )?(?:successful|processed|completed)|could ?n[o']t|\bcancelled\b|\brevers(?:ed|al)\b|\binsufficient|\brejected\b|\bpending\b/,
  /\brefund|\b(?:for processing|yet to be|to be presented|pending execution|keep sufficient|maintain sufficient|would be|will process|due for debit)\b/,
  /\b(?:will|shall|to|going to) (?:be )?(?:auto[- ]?)?(?:debit|deduct|charge|execute)\b|\b(?:to be executed|will be executed|execution due|presented for payment|awaiting|authori[zs]ation|dishonou?r|returned|unpaid)\b/,
  /\b(?:returned unpaid|bounced|not honoured|not honored|dishonou?red|pre[- ]?debit|debit intimation|on hold|funds? blocked|lien marked)\b/,
  /\brequested\b|\brequesting\b|\bis asking\b|\b(?:collect|payment|money) request|\brequest (?:of|from|for)\b|\bapprove\b|\bon approv|\bpay now\b/,
  /\d ?% ?(?:off|cash ?back)|\bflat (?:rs|inr|₹|\d)|\bup ?to (?:rs|inr|₹|\d)|\boffers?\b|t&c|\bpre-?approved|\bapply now\b|\bspend (?:rs|inr|₹|\d|more)|\bmilestone\b/,
  /\b(?:this|last) (?:week|month|quarter|year)\b|\bso far\b/,
  /\bearns?\b[^.\n]{0,40}\b(?:points?|cash ?back|rewards?|miles)\b/,
  /\b(?:can|eligible|convert(?:ed)?)\b[^.]{0,40}\bemis?\b/,
  // Setting up a repeat payment, or holding money for one, isn't paying.
  /^(?!.*(?:has been debited|successfully executed|payment .*(?:processed successfully|successfully processed))).*\b(?:mandate|auto[- ]?pay|standing instruction|sip|si)\b.*\b(?:created|registered|set ?up|activated|approved|revoked|paused|modified|cancelled)\b|\bblocked for\b/,
  // The toll comes out of money already moved to the tag, and that top-up is counted.
  /fastag.*\b(?:toll|plaza)\b|\b(?:toll|plaza)\b.*fastag/,
];

const NUMBER = '([\\d,]*\\d(?:\\.\\d{1,2})?)(?![\\d,]*\\d)';
export const MONEY = `(?:rs|inr|₹|rupees)(?! \\.\\d)[.:\\s]*${NUMBER}(?:\\s*/-)?`;
export const FOREIGN = new RegExp(String.raw`\b(usd|eur|gbp|thb|aed|sgd|cad|aud|jpy|hkd|myr|idr|npr|lkr|vnd|sar|qar|chf|cny|krw)\s*${NUMBER}\s+(?:was )?spent\b`, 'i');

/** Keep the original units. A rupee limit on the same alert is not an exchange rate. */
export function foreignPurchase(line: string) {
  const m = FOREIGN.exec(line);
  if (!m || NOT_A_PAYMENT.some((p) => p.test(line))) return;
  const amount = Number(m[2].replace(/,/g, ''));
  if (amount > 0) return { amount, currency: m[1].toUpperCase() };
}

const HARD = 'debited|deducted|withdrawn|spent|charged|dr\\.?(?= from| a\\/c)';
const SOFT = 'sent|paid|transferred';
/** Text between an amount and its verb: short, inside one sentence, and with no second amount. */
const NEAR = '(?:(?!rs[.\\s\\d]|inr|₹|bal|limit|lmt|credited|received)[^;\\n]){0,40}?';

/** A fee needs its own posting, not a rate in the small print of a purchase. */
export const BANK_FEE = /\b(?:(?:forex|foreign currency|foreign exchange|cross[- ]border) mark[- ]?up(?: (?:fee|charges?))?|fuel surcharge|(?:late(?: payment)?|over[- ]?limit|finance|interest|cash advance|(?:card )?annual(?: membership)?|renewal|joining|foreclosure|pre[- ]?closure|emi processing|(?:nach |ecs |ach |emi |cheque |chq )?(?:bounce|return|dishonou?r)|sms|atm(?: txn)?|min(?:imum)? bal(?:ance)?) (?:charges?|chrgs?|chgs?|fees?))\b/i;
const POSTED_FEE = new RegExp(String.raw`${BANK_FEE.source}[: -]*(?:of |for )?${MONEY}(?: (?:\+|plus|incl\.?) ?gst)? (?:has been |have been |was |were |is )?(?:billed|levied|charged|debited|deducted|posted)\b`);
const DEPOSIT = '(?:(?:fixed|term|recurring) deposit|e-?fd|fd|rd)';

type Clause = { pattern: RegExp; soft?: boolean };
const CLAUSES: Clause[] = [
  { pattern: POSTED_FEE },
  { pattern: new RegExp(String.raw`${MONEY} (?:has been |was )?(?:billed|levied|posted)\b.{0,45}?\b(?:as|for|towards) ${BANK_FEE.source}`) },
  { pattern: new RegExp(String.raw`\b${DEPOSIT}(?: account)? (?:of |for )?${MONEY} (?:has been |is |was )?(?:successfully )?(?:opened|booked)\b`) },
  { pattern: new RegExp(String.raw`\b${DEPOSIT}(?: account)? (?:has been |is |was )?(?:successfully )?(?:opened|booked) (?:with|for) ${MONEY}`) },
  { pattern: new RegExp(String.raw`${MONEY} (?:has been |was )?(?:loaded|added) (?:to|into) (?:your )?(?:upi[- ]?lite|(?:\w+ ){0,2}wallet)\b`), soft: true },
  { pattern: new RegExp(String.raw`\b(?:debit(?:ed| entry| transaction| alert| amount)?|deducted|dr\.?)\s*[:\-]?\s*(?:(?:from )?(?:your )?(?:a\/?c|acct|account) (?:no\.? )?[\dx*]+ )?(?:by |for |of |with |amount )?${MONEY}`) },
  { pattern: new RegExp(String.raw`\b(?:emi|instal+ment)\b.{0,35}?${MONEY}\s+(?:has been |is |was )?(?:posted|billed|charged|deducted|debited)\b`) },
  { pattern: new RegExp(`\\b(?:${HARD}|debit|dr\\.?)!?\\s+(?:for|by transfer of|by|with|of)?\\s*(?:(?:a )?sum of |an amount of )?${MONEY}`) },
  // State Bank writes "debited by 60.0", with no currency.
  { pattern: /\bdebited by (\d[\d,]*\.\d{1,2})(?!\d)/ },
  // Axis cards put the card's number between the two.
  { pattern: new RegExp(`\\bspent\\s+(?:\\S+ )?card no\\.? \\S+\\s+${MONEY}`) },
  { pattern: new RegExp(`${MONEY}${NEAR}\\b(?:${HARD})`) },
  { pattern: new RegExp(`\\b(?:txn|transaction|tranx|purchase)\\b(?: number \\S+)?\\s*(?:of|for)?\\s*${MONEY}\\s*(?:on|by|using|via|at|done|has|was|is)\\b`) },
  { pattern: new RegExp(`\\bbill of ${MONEY} at .{2,60} cleared with\\b`) },
  { pattern: new RegExp(`\\bprocessed the payment of ${MONEY}`), soft: true },
  { pattern: new RegExp(`\\b(?:${SOFT})\\s+${MONEY}`), soft: true },
  { pattern: new RegExp(`${MONEY}\\s*(?:has been |have been |was |is )?(?:successfully )?(?:${SOFT})\\b(?! by)`), soft: true },
  { pattern: new RegExp(`\\bmoney transfer\\s*:?\\s*${MONEY}`), soft: true },
  { pattern: new RegExp(`\\b(?:payment|autopay|mandate) (?:of|for) ${MONEY}.{0,80}\\bsuccess`), soft: true },
];

const ACCOUNT = /\b(?:neft|rtgs|imps|fd|rd|e-?fd|(?:fixed|recurring|term) deposit)\b|\ba\/?c\b|\bacct\b|\baccount\b|\b(?:one|bob)?card\b|\bupi\b|\bvpa\b|\bwallet\b|\b(?:nach|ach|ecs|umrn|e-?nach|e-?mandate|standing instruction|bbps|auto-?pay|ech|si)\b|\bnet ?banking\b|\bbank\b|\batm\b|\b(?:spent|withdrawn) ?@/;
/** "Paid Rs 420 for your order" may come from the shop, for a payment the bank reports too. These name the account it left. */
const OWN_ACCOUNT = /\bsent via upi\b|\bpaid (?:thru|through) (?:your )?(?:a\/?c|account|acct)\b|\b(?:via|through|using|by) (?:bbps|ecs|nach|ach|e-?mandate|standing instruction)\b|\b(?:from|using|via|on)\b[^;]{0,40}?(?:\ba\/?c\b|\bac\b|\bacct\b|\baccount\b|\bbank\b|\bwallet\b|\bcard\b|\bupi lite\b)/;

const rupeeAmount = new RegExp(MONEY);
const POSTED = /\b(?:executed|processed|collected|paid successfully|payment successful|payment done|debit successful)\b/;
const ENTRY = /\b(?:dr|debited|deducted|debit(?! card))\b/;
const RECEIPT = /\b(?:emi|instal+ment|repayment|sip|insurance premium|policy premium)\b/;

/** The amount in a standing-instruction confirmation can be on either side of the biller or account.
 * A mandate request and a later allotment notice are not additional payments. */
function collection(line: string) {
  const text = before(line, BALANCE);
  const amount = rupeeAmount.exec(text);
  if (!amount || /\b(?:credited|dividend|cashback|salary|disburs\w*|allot\w*|redemption|units|nav|request|registered successfully|registration|received (?:into|in (?:your|(?:bank )?account|a\/?c)|by you|from)|(?:you|you've) (?:have )?received|application)\b/.test(text)) return;
  if (rupeeAmount.test(text.slice(amount.index + amount[0].length))) return;
  const instruction = mandate.test(text) || /\b(?:bbps|si|sihub|recurring|bill payment|card payment)\b/.test(text) || /\bpayment\b.*\b(?:mandate\w*|card)\b/.test(text);
  if (instruction && (POSTED.test(text) || ENTRY.test(text)) && !/\breceived\b/.test(text)) return amount;
  const transfer = /\b(?:neft|imps|rtgs)\b/.test(text) && /\bfrom (?:your |a |the )?(?:\w+ ){0,3}(?:account|a\/?c|acct)\b/.test(text);
  if (/\b(?:lazypay|simpl)\b/.test(text) && /\b(?:bill|repayment|dues)\b/.test(text) && /\b(?:received|collected)\b/.test(text) && paymentPlace(text)?.kind === 'loan') return amount;
  if ((RECEIPT.test(text) || transfer) && /\b(?:received|collected)\b/.test(text) && isFinance(paymentPlace(text)?.kind)) return amount;
}

/** Keep paise until the payee is known. A plan price needs an exact match. */
function amountOut(line: string): number {
  if (NOT_A_PAYMENT.some((p) => p.test(line))) return 0;
  const collected = collection(line);
  if (collected) return Number(collected[1].replace(/,/g, ''));
  if (!ACCOUNT.test(line)) return 0;
  for (const { pattern, soft } of CLAUSES) {
    const m = pattern.exec(line);
    if (!m) continue;
    // "Credited" ahead of the payment, or anywhere beside a word like "sent", means the money came in.
    const incoming = /\bcredited\b|\breceived\b|\bdeposited\b/;
    if (incoming.test(soft ? line : line.slice(0, m.index))) return 0;
    if (soft && !OWN_ACCOUNT.test(line)) return 0;
    return Number(m[1].replace(/,/g, ''));
  }
  return 0;
}

/** Only a 12-digit UPI or IMPS reference, or a bank's UTR, as statements print it. Account and mandate numbers look alike. */
export function refIn(text: string): string | undefined {
  // A UMRN or UPI mandate ID is reused every month, unlike a UPI transaction reference.
  text = text.replace(/\b(?:upi )?(?:mandate|umrn|umn|folio|policy|loan account)\s*(?:id|ref|no|number)?[\s:#.-]*[a-z0-9]*\d{6,}\b/gi, '');
  const digits = text.match(/(?:\bupi\b|\brrn\b|\bref(?:no|erence)?\b|\bimps\b|\bneft\b|\butr\b|\btransaction id\b)[^\d\n]{0,14}(?<!\d)(\d{12})(?!\d)/i) ?? text.match(/\bupi\/[a-z0-9]{2,3}\/(\d{12})(?!\d)/i);
  if (digits) return digits[1];
  return text.match(/\b(?:utr|ref(?:no|erence)?|neft|rtgs)\b[\s.:#-]*(?:no|number|id)?[\s.:#-]*([a-z]{4}(?=[a-z0-9]*\d{6})[a-z0-9]{8,18})\b/i)?.[1].toUpperCase();
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const NAMED = MONTHS.join('|');
const DATES = [
  /(?<!\d)(?<y>\d{4})[-/](?<m>\d{1,2})[-/](?<d>\d{1,2})(?!\d)/,
  /(?<!\d)(?<d>\d{1,2})[-/.](?<m>\d{1,2})[-/.](?<y>\d{4}|\d{2})(?!\d)/,
  new RegExp(`(?<!\\d)(?<d>\\d{1,2})[-/ ]?(?<m>${NAMED})[a-z]*[-/, ]*(?<y>\\d{4}|\\d{2})(?![\\d:])`, 'i'),
  /\bon (?<d>\d{1,2})[-/](?<m>\d{1,2})(?![-/\d])/i,
];
/** A bank can be days late, but an older or later date than this is something else, or misread. */
const LATE_DAYS = 10;

const two = (n: number) => String(n).padStart(2, '0');
/** Local time without a zone, so the day is right wherever only the first ten characters are read. */
const stamp = (d: Date) => `${dayKey(d)}T${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;

/** A printed transaction time beats delivery time. A date alone only changes the day. */
export function paidAt(text: string, at: number): string {
  return printedTime(text, at, LATE_DAYS) ?? stamp(new Date(at));
}

export function printedTime(text: string, at: number, days = LATE_DAYS) {
  const arrived = new Date(at);
  const date = DATES.map((d) => text.match(d)).find(Boolean);
  const p = date?.groups;
  if (!p) return;
  const month = Number(p.m) || MONTHS.indexOf(p.m.toLowerCase()) + 1;
  const year = p.y ? Number(p.y) + (p.y.length === 2 ? 2000 : 0) : arrived.getFullYear() - (month > arrived.getMonth() + 1 ? 1 : 0);
  const time = text.replace(date[0], ' ').match(/(?<!\d)([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?(?:\s*([ap])m\b)?/i);
  const hour = time ? (time[4] ? (Number(time[1]) % 12) + (time[4].toLowerCase() === 'p' ? 12 : 0) : Number(time[1])) : 12;
  const paid = new Date(year, month - 1, Number(p.d), hour, time ? Number(time[2]) : 0, Number(time?.[3] ?? 0));
  const real = paid.getMonth() === month - 1 && paid.getDate() === Number(p.d);
  const age = Math.round((new Date(arrived).setHours(0, 0, 0, 0) - new Date(paid).setHours(0, 0, 0, 0)) / 86_400_000);
  if (!real || age < 0 || age > days) return;
  if (age === 0) return stamp(time && paid <= arrived ? paid : arrived);
  paid.setSeconds(0);
  return stamp(paid);
}

/** Where a payee's name stops. */
const END = String.raw`(?=\s*(?:[;\n(]|[.,](?:\s|$)|\.?\s*\b(?:upi|imps|ref(?:no|erence)?|rrn|retrieval|umrn|umn|utr|dated|thru|from|via|by (?:upi|si|e-?mandate|mandate)|using|through|autopay|e?-?mandate|has been|(?:is|was) (?:executed|processed|successful)|is reversed|success(?:ful(?:ly)?)?|against|for)\b|\s+on (?:date |your |(?:credit|debit) card\b|\d)|\s-\s|$))`;
const NAME = String.raw`([\p{L}\p{N}+*][^;\n(]{1,60}?)`;
const payee = (lead: string) => new RegExp(`${lead}\\s*:?\\s*${NAME}${END}`, 'giu');
const PAYEES = [
  // HDFC's email: "towards VPA paytmqr28@ptys (SHARMA TEA STALL)" and "to VPA juice@ybl JUICE CORNER on 28-12-26".
  /\bvpa \S+@\S+ \(([^()\n]*\p{L}{2}[^()\n]*)\)/giu,
  /\bvpa \S+@[a-z]+ (?!on\b|via\b|ref\b|upi\b)([\p{L}][^;\n(]{1,60}?)(?= on \d)/giu,
  // Bank narrations: "UPI/P2M/634512345678/ZOMATO", "IMPS-634512345678-RAVI".
  /\bupi\/[a-z0-9]{2,3}\/\d+\/([^/\n]+)/giu,
  /\b(?:upi|imps|neft)[-/]\d{12}[-/]([^/\n.-]+)/giu,
  /\b(?:imps|neft|rtgs)\/\s*[a-z0-9]{10,24}\/([^/\n.]+)/giu,
  // Automated collections often use a short narration in place of “to” or “towards”.
  /\b(?:e-?nach|nach|ach|ecs|ech|si|bbps|bil|billdesk)(?:[ /:-]+(?:d|dr|debit))?[ /:*-]+(?:[a-z\d]*\d{4,}[a-z\d]*[ /:*-]+)?(?!d\b|dr\b|debit\b|of\b|rs\b|inr\b|from\b|on\b|for\b|to\b|towards\b|payment\b)([\p{L}][^;\n/]{1,55}?)(?=\s*(?:[.;\n/*]|[- ]\d|\bumrn\b|\bref\b|\bon\b|$))/giu,
  // Yes Bank: "spent on YES BANK Card X1234 @UPI_MYNTRA 12-12-2026".
  /(?:spent|card \S+) ?@ ?([^@;\n]+?)\s+(?:on\s+)?\d{1,2}[-/ ]?\w{2,3}[-/ ]?\d{2}/giu,
  // ICICI: "debited for Rs 240 on 12-Dec-26; SWIGGY credited."
  /;\s*([^;\n]{2,60}?)\s+credited\b/giu,
  // ICICI's email: "Info: LINGAM VEGETABLES." A narration with slashes or stars is read by the others.
  /\binfo:\s*(?![^\s.]*[*/:\d-])([\p{L}][^;\n*/]{1,60}?)(?=\.(?:\s|$)|\n|$)/giu,
  /\binfo:?\s*(?:bil|vin|vps|inb|onl|mmt|iin)[*/](?:[^*/\n]*[*/])*([^*/.\n]*\p{L}[^*/.\n]*)/giu,
  payee(String.raw`\b(?:against merchant|merchant name)`),
  payee(String.raw`\b(?:trf to|to vpa|credited to a\/?c of|cr\.? to|towards|fvg|in favou?r of|favouring|biller(?: name)?|beneficiary(?: name)?|registered against)`),
  payee(String.raw`\bto\b(?!\s+(?:your|a\/?c|avoid|block|report|call|be)\b)`),
  payee(String.raw`\bon\s+\d{1,2}[-/ ]?(?:\w{3}|\d{2})[-/ ]?\d{2,4}\s+(?:on|at)(?!\s+\d{1,2}:)`),
  payee(String.raw`\bat\b(?!\s+\d{1,2}[:.])`),
  payee(String.raw`\bfor\b(?!\s+(?:rs|inr|₹|your|txn|a\s|upi|autopay|using|\d))`),
  // Axis puts the payee alone on the line under the date and time.
  /\d{1,2}:\d{2}(?::\d{2})?(?: ist)?\s*\n\s*([^\n]{2,60})/giu,
];
/** The person's own account, or a leftover of the sentence, is never who was paid. */
const NOT_A_PAYEE = /^(?:your|our|neft|imps|rtgs|the|a|an|a\/?c|ac|acct|account|vpa|upi|bank|card|debit card|credit card|avl|not|sms|call|mandate|autopay|date|payment|purchase|txn|transaction|merchant|net ?banking|dear|rs|inr)\b|\b(?:bank|savings|current) (?:a\/?c|acct|account|card|credit card|debit card)\b/i;

/** Without phone, account and terminal numbers. "SHARMA TEA STALL" reads better as "Sharma Tea Stall". */
function tidy(raw: string): string {
  const name = raw
    .replace(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g, ' ')
    .replace(/[\p{L}\p{N}]*\p{Nd}(?:[\s-]?\p{Nd}){3,}[\p{L}\p{N}]*/gu, ' ')
    .replace(/\b(?:x{2,}|\*{2,})\S*/giu, ' ')
    .replace(/[\s/|*_]+/g, ' ')
    .replace(/^[\s:,.#+&-]+|[\s:,.#+&-]+$/g, '')
    .slice(0, 40)
    .trim();
  if (!/\p{L}{2}/u.test(name)) return '';
  return /[a-z]/.test(name) ? name : name.toLowerCase().replace(/(^|[\s.&-])\p{L}/gu, (l) => l.toUpperCase());
}

/** Payment companies' own handles, which say nothing about the shop: "paytmqr2810@paytm", "gpay-112@okbizaxis". */
const HANDLE_NOISE = /^(?:paytm|gpay|bharatpe|phonepe|vyapar|razorpay|q|bqr|merchant|pay)[a-z]{0,3}$/i;

function payeeIn(text: string, patterns = PAYEES): string {
  for (const pattern of patterns) {
    for (const [, found] of text.matchAll(pattern)) {
      const raw = found.trim().replace(/^upi[-_]/i, '');
      if (NOT_A_PAYEE.test(raw)) continue;
      const handle = raw.match(/^(\S+)@\S+$/)?.[1];
      if (!handle) {
        const name = tidy(raw.replace(/\S+@\S+/g, ' '));
        if (name) return name;
        continue;
      }
      const known = knownPayee(handle);
      if (known) return known.name;
      // "asha.patil75" is Asha Patil. The digits only made the address free to take.
      const name = tidy(handle.replace(/[._-]+/g, ' ').replace(/(\p{L}{2})\d{1,3}(?=\s|$)/gu, '$1'));
      return !name || HANDLE_NOISE.test(name.replace(/\s/g, '')) ? '' : name[0].toUpperCase() + name.slice(1);
    }
  }
  return '';
}

const LITE_TOP_UP = /\b(?:to|into|in|for|towards|load(?:ed)?)\s+(?:your |the )?upi[- ]?lite\b|\bupi[- ]?lite\b.{0,24}\b(?:top[- ]?up|load(?:ed)?|recharged?)\b/i;
const CASH = /\bwithdrawn\b|\bcash wdl\b|\batm\b.*\b(?:wdl|withdrawal)\b/i;
const BY_CARD = /\b(?:card|pos|ecom)\b/i;

/**
 * Money that left one place of theirs for another. A card's bill is left out because each thing bought on the card is
 * already counted, and a wallet because what it pays for is.
 */
type Moved = 'card bill' | 'own account' | 'wallet';
const MOVED: [Moved, RegExp][] = [
  ['card bill', /\b(?:credit ?card|cc) (?:bill|dues|outstanding|payment|autopay)\b|\bdues on\b.*\bcredit ?card\b|\b(?:towards|for) (?:(?!on\b|at\b|using\b|from\b|via\b)[\w.]+ ){0,4}credit ?card\b/],
  ['own account', /\bown (?:bank )?(?:a\/?c|acct|account)\b|\bto self\b|\bself credited\b/],
  ['wallet', /^(?!.*fastag).*(?:\b(?:to|into|towards|for) (?:(?!from\b|using\b|via\b|with\b)\w+ ){0,3}wallet\b|\b(?:to|into|towards) (?:your )?(?:amazon )?pay balance\b|\b(?:wallet|pay balance) (?:load|top[- ]?up|recharge))/],
];
const CARD_BILL_PAYEE = /^(?:cred(?: ?club)?|sbi ?cards?(?: ?(?:and|&) ?pay\w*)?|onecard|amex|american ?express)$|\bcredit ?card\b/i;

function movedTo(text: string, merchant: string): Moved | undefined {
  if (LITE_TOP_UP.test(text)) return 'wallet';
  if (/\b(?:house rent|rent payment|school fees?)\b/i.test(text)) return;
  if (/\b(?:onecard|slice card|one credit card) (?:bill|dues|repayment|payment)\b/i.test(text)) return 'card bill';
  if (/\b(?:credit ?card|cc) emi\b|\bemi\b.{0,32}\b(?:billed|posted) (?:to|on) (?:your )?(?:\w+ )?credit ?card\b/i.test(text) && !/\b(?:bill payment|card bill|dues)\b/i.test(text)) return;
  if (/\bpayment\b.*\b(?:on|using|via|with)\b.*\bcard\b.*\bprocessed\b/i.test(text) && !/\b(?:bill|dues|outstanding)\b/i.test(text)) return;
  if (CARD_BILL_PAYEE.test(merchant)) return 'card bill';
  if (/^self$/i.test(merchant)) return 'own account';
  const line = text.replace(/\s+/g, ' ').toLowerCase();
  return /\bspent\b/.test(line) ? undefined : MOVED.find(([, pattern]) => pattern.test(line))?.[0];
}

const PRODUCT: [RegExp, string][] = [
  [/\b(?:ppf|public provident fund)\b/i, 'PPF'], [/\bapy\b/i, 'Atal Pension Yojana'], [/\bssy\b/i, 'SSY'], [/\bnps\b/i, 'NPS'],
  [/\b(?:fixed deposit|e?-?fd)\b/i, 'Fixed deposit'], [/\b(?:recurring deposit|rd)\b/i, 'Recurring deposit'],
  [/\bdigital gold\b/i, 'Digital gold'], [/\bsip\b/i, 'SIP'], [/\bemi\b/i, 'EMI'],
];
const GENERIC: Record<Purpose, string> = { invest: 'Investment', loan: 'Loan repayment', insurance: 'Insurance premium', bills: 'Bill' };

/** Who was paid, which budget it belongs to, and whether the person should check. */
function whoFor(text: string, amount: number, merchant: string): Pick<Spend, 'merchant' | 'categoryId' | 'needsReview' | 'purpose'> {
  // Cash hasn't been spent yet, and only the person knows what it goes on.
  if (CASH.test(text)) return { merchant: 'ATM cash', categoryId: NO_BUDGET, needsReview: true };
  // Named, so the fee can be pointed out and asked back. With another payee in the message, "late fee" is only a warning.
  const fee = text.match(BANK_FEE)?.[0];
  if (fee && (!merchant || BANK_FEE.test(merchant) || fee.toLowerCase().startsWith(merchant.toLowerCase()) ||
    /(?:bounce|return|dishonou?r)/i.test(fee) && /\b(?:for|towards|as)\s*$/i.test(text.slice(0, text.indexOf(fee))))) {
    return { merchant: `Bank charges, ${fee.toLowerCase()}`, categoryId: NO_BUDGET };
  }
  // Google collects for many products. Only this exact UPI plan has a known price here.
  if (amount === 149 && /^google india digital(?: services)?$/i.test(merchant) && /\bupi\b/i.test(text) && mandate.test(text)) {
    return { merchant: 'YouTube', categoryId: NO_BUDGET };
  }
  const place = placeOf(merchant);
  const detail = paymentPlace(text);
  if (!detail && (mandate.test(text) || /\b(?:bbps|bil|billdesk|si|biller)\b|\/[^/]+\//i.test(text))) {
    const biller = billerIn(text);
    if (biller) return { merchant: biller, categoryId: NO_BUDGET, purpose: 'bills' };
  }
  if (detail?.kind === 'loan' && /\bspent\b/i.test(text) && !/\b(?:emi (?:paid|posted|payment|billed|instal+ment)|loan repayment)\b/i.test(text) && place && !isFinance(place.kind)) {
    return { merchant: place.name, categoryId: place.categoryId, ...(!place.sure && { needsReview: true }) };
  }
  if (detail && (isFinance(detail.kind) || detail.kind === 'bills')) {
    const purpose = detail.kind;
    const product = PRODUCT.find(([word]) => word.test(text))?.[1];
    const named = merchant && !/^(?:opening|for|payment|your|policy|loan a c|nach|ecs|ach|emi of|sip of|premium for|ppf|ssy|nps|apy|fd|rd)\b/i.test(merchant);
    const name = detail.sure ? detail.name : place?.sure && place.kind === purpose ? place.name : (named && merchant) || product || GENERIC[purpose];
    return { merchant: name, categoryId: NO_BUDGET, purpose };
  }
  // A name the rules only guess at stays as the bank wrote it, so better rules and AI can read it later.
  return { merchant: (place?.sure ? place.name : merchant) || 'Unknown payee', categoryId: place?.categoryId ?? NO_BUDGET, ...(!place?.sure && { needsReview: true }) };
}

/** Shops that write about an order, by the name they send under. */
const SHOPS: [RegExp, string][] = [
  [/amazon|amzn/, 'Amazon'], [/flpkrt|flipkr?t|fkrt/, 'Flipkart'], [/myntra/, 'Myntra'], [/swiggy/, 'Swiggy'], [/zomato/, 'Zomato'],
  [/bli?nkit/, 'Blinkit'], [/zepto/, 'Zepto'], [/bms|bookmy/, 'BookMyShow'], [/ajio/, 'AJIO'], [/nykaa/, 'Nykaa'], [/meesho/, 'Meesho'],
];
const shopFrom = (from: string) => SHOPS.find(([p]) => p.test(from.toLowerCase()))?.[1];
export const clean = (text: string) => text.replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' ');

/**
 * What a bank or shop says about money, without the helpline, balance and warnings after it. Nothing for a person's
 * message, an advert, or money that hasn't moved.
 */
export function moneyText({ from, text }: Message): string | undefined {
  if (!fromBusiness(from)) return undefined;
  const said = before(before(before(clean(text), HELP), PITCH), BALANCE);
  const line = said.toLowerCase();
  return ACCOUNT.test(line) && !NOT_A_PAYMENT.some((p) => p.test(line)) ? said : undefined;
}

/** Money that left the bank, and where to when it was only moved. */
export function paymentFromMessage({ rowId, from, text, at }: Message): { spend: Payment; moved?: Moved } | undefined {
  // A shop writes about a payment the bank reports too, unless it came from a balance kept with the shop.
  if (!fromBusiness(from) || (shopFrom(from) && !/\bwallet\b|\bpay balance\b/i.test(text))) return undefined;
  const said = before(before(clean(text), HELP), PITCH);
  // A failed instruction and a separate posted return charge can arrive in the same alert.
  const line = said.replace(/\s+/g, ' ').toLowerCase();
  const fee = line.match(POSTED_FEE);
  const afterFailure = fee && /\b(?:bounced|failed|returned unpaid)\b[^.;]{0,60}[.;] $/.test(line.slice(0, fee.index)) && !VERIFICATION.test(line);
  const alert = afterFailure ? line.slice(fee.index) : said;
  const exact = amountOut(afterFailure ? alert : line);
  const amount = Math.round(exact);
  if (!amount) return undefined;
  const ref = refIn(alert);
  const payment = before(alert, BALANCE);
  const cash = CASH.test(payment);
  const raw = cash ? '' : payeeIn(payment);
  const who = whoFor(payment, exact, raw);
  // An advert and a monthly summary can both say "spent". A real one names the place, the day or a reference.
  if (byMail(from) && who.merchant === 'Unknown payee' && !ref && !DATES.some((d) => d.test(payment))) return undefined;
  const moved = movedTo(alert, who.merchant);
  const account = accountIn(from, said);
  const when = paidAt(payment, at);
  // Noon is only a placeholder for a previous day. Keep delivery time for pairing the bank's alerts.
  const dateOnly = when.endsWith('T12:00:00') && !/\d:\d\d/.test(payment) && when.slice(0, 10) !== dayKey(new Date(at));
  return {
    spend: {
      // The same message read twice gets the same id.
      id: byMail(from) ? `mail-${rowId}` : `sms-${at}-${amount}${rowId ? `-row-${rowId}` : ''}${ref ? `-${ref}` : ''}`,
      at: when,
      ...(dateOnly && { deliveredAt: at }),
      ...who,
      amount,
      source: 'sms',
      ...(ref && { ref }),
      ...(account && { account }),
      ...(BY_CARD.test(payment) && { card: true as const }),
      ...detailsIn(payment, { merchant: who.merchant, account, raw, cash, card: BY_CARD.test(payment), stops: /\bblock ?upi\b/i.test(text) }),
      ...(mandate.test(payment) && !/\bfastag\b/i.test(payment) && !who.merchant.startsWith('Bank charges,') && { repeats: true }),
      ...(isFinance(who.purpose) && /\b(?:received|collected)\b/i.test(payment) && !/\b(?:debited|spent|deducted)\b/i.test(payment) && { collection: true as const }),
    },
    ...(moved && { moved }),
  };
}

// Keep one-off investments too. Spending and reminders are separate decisions.
export function spendFromMessage(message: Message): Spend | undefined {
  const paid = paymentFromMessage(message);
  return paid?.moved ? undefined : paid?.spend;
}

const orderIdIn = (text: string) => text.match(/\border\s*(?:id|no\.?|number|#)\s*[:#-]?\s*((?=[a-z\d-]*\d)[a-z\d][a-z\d-]{3,35})\b/i)?.[1].toUpperCase();
const QUOTED = /["“]([^"”]{3,60})["”]/;

export type Refund = { shop?: true; orderId?: string; item?: string; at: number; amount: number; merchant: string; ref?: string; original?: string; /** Told by an email. */ mail?: true };
const BACK = /\brefund(?:ed)?\b|\brevers(?:ed|al)\b/;
const NOT_BACK_YET = /\b(?:initiated|pending|not (?:yet |been )?credited|will|shall|to be|request(?:ed)?|raised|within|failed|otp|excess)\b/;
const BACK_FROM = [
  /^(?!(?:policy |insurance )?premium refund\b)([^.\n]{2,60}?) refund of\b/giu,
  /\bfor your (\S+(?: \S+)?) order\b/giu,
  payee(String.raw`\b(?:from vpa|from|by)`),
  ...PAYEES,
];

/** Money that came back for something bought: the bank says so, or a shop we know sent it. */
export function refundFromMessage({ from, text, at }: Message): Refund | undefined {
  if (!fromBusiness(from)) return undefined;
  const said = before(before(before(clean(text), HELP), PITCH), BALANCE);
  const line = said.replace(/\s+/g, ' ').toLowerCase();
  const amount = Math.round(Number(line.match(new RegExp(MONEY))?.[1].replace(/,/g, '') ?? 0));
  if (!amount || NOT_BACK_YET.test(line)) return undefined;
  const merchant = payeeIn(said, BACK_FROM);
  if (!BACK.test(line)) {
    if (/\b(?:dividends?|salary|payroll|redemption|maturity|interest|cash ?back|debited|credit card)\b/.test(line)) return undefined;
    // "Received" on a biller's receipt means the biller got paid, not the customer.
    if (!bankFrom(from) || !/\b(?:credited|received)\b/.test(line) || !/\bfrom\b/.test(line) || isFinance(placeOf(merchant)?.kind) || !knownPayee(merchant)) return undefined;
  }
  const ref = refIn(said);
  const place = placeOf(merchant);
  const original = line.match(/\boriginal (?:transaction|purchase|txn) (?:date|on)\s*:?\s*(.+)/)?.[1];
  const day = original && printedTime(original, at, 60)?.slice(0, 10);
  const orderId = orderIdIn(said);
  const item = said.match(QUOTED)?.[1];
  const shop = shopFrom(from);
  return { at, amount, merchant: shop ?? (place?.sure ? place.name : merchant), ...(shop && { shop: true as const }), ...(orderId && { orderId }), ...(item && { item }), ...(day && { original: day }), ...(ref && { ref }), ...(byMail(from) && { mail: true as const }) };
}

/** Money that arrived in an account of theirs. With the reference of a payment, it is that same money. */
export function arrivalFromMessage(message: Message): { ref: string; amount: number } | undefined {
  if (!fromBusiness(message.from) || /\brefund/i.test(message.text) || paymentFromMessage(message)) return undefined;
  const said = before(before(clean(message.text), HELP), BALANCE);
  const line = said.replace(/\s+/g, ' ').toLowerCase();
  const ref = refIn(said);
  const amount = Math.round(Number(line.match(new RegExp(MONEY))?.[1].replace(/,/g, '') ?? 0));
  // The bank also says when the money reached the person they paid.
  return ref && amount && /\b(?:credited|received|reversed|reversal)\b/.test(line) && !/\bbeneficiary\b/.test(line) && !NOT_BACK_YET.test(line) ? { ref, amount } : undefined;
}

export type Order = { shop: string; item?: string; orderId?: string; amount?: number; at: number };
const ORDERED = /\b(?:placed|received|confirmed|packed|shipped|dispatched|delivered|delivery|arriving|on its way)\b/i;
const NOT_AN_ORDER = /\b(?:cancel\w*|refund\w*|return\w*|failed|otp|offers?|sale|off)\b/i;
const THING_ENDS = String.raw`(?=\s+(?:worth|amounting|from|with order|has been|have been|is|was|will|and is|(?:for|of) (?:rs|inr|₹))\b|[(;,]|\.(?:\s|$)|$)`;
const THINGS = [
  QUOTED,
  /\btickets? for (.+?)(?= (?:at|on)\b|[,.]|$)/i,
  new RegExp(String.raw`\border (?:of|for) (.+?)${THING_ENDS}`, 'i'),
  new RegExp(String.raw`^(?:delivered|shipped|dispatched|out for delivery)\s*:\s*(?:your )?(.+?)${THING_ENDS}`, 'i'),
  /\byour (.+?) (?:has been|was|is) (?:packed|shipped|dispatched|delivered|out for)/i,
];
const NOT_A_THING = /^(?:the|an?|your|rs|inr|₹|\d+ (?:items?|products?|packages?)|items?)(?![\p{L}\p{N}])|\b(?:order|package|parcel|shipment)\b|\d{6}/iu;

/** What a shop says was bought. It is only ever a name for a payment the bank reported, never a payment. */
export function orderFromMessage({ from, text, at }: Message): Order | undefined {
  const shop = shopFrom(from);
  const said = clean(text).replace(/\s+/g, ' ').trim();
  if (!shop || !fromBusiness(from) || !ORDERED.test(said) || NOT_AN_ORDER.test(said)) return undefined;
  const item = THINGS.map((p) => said.match(p)?.[1].replace(/^\d+ ?x /i, '').trim()).find((x) => x && x.length > 2 && !NOT_A_THING.test(x))?.slice(0, 60).trim();
  const amount = said.toLowerCase().match(new RegExp(MONEY))?.[1];
  const orderId = orderIdIn(said);
  return item || (orderId && amount) ? { shop: shop === 'Swiggy' && /instamart/i.test(said) ? 'Swiggy Instamart' : shop, item, at, ...(orderId && { orderId }), ...(amount && { amount: Math.round(Number(amount.replace(/,/g, ''))) }) } : undefined;
}
