import { dayKey } from './money.ts';
import { knownPayee, NO_BUDGET } from './merchants.ts';
import type { Spend } from './types.ts';

/** One message as it arrived. An SMS today; an email receipt has the same three parts. */
export type Message = {
  /** An SMS header such as "VM-HDFCBK-S", or an email address. */
  from: string;
  text: string;
  /** When it arrived, in epoch milliseconds. */
  at: number;
};

/** Banks and shops send under a name. A sender without a letter is a phone number, so a person. "-P" marks an advert. */
const fromBusiness = (from: string) => /[a-z]/i.test(from) && !/-P$/i.test(from.trim());

/**
 * What follows the payment itself: who to call, what is left, and warnings. It holds phone numbers and other amounts,
 * so nothing is read from it.
 */
const HELP = /\b(?:if not (?:you|u|done)|not (?:you|u)\b|(?:txn|trxn|transaction)\.? not done|(?:to )?(?:report|dispute)|for dispute|call \+?\d|call us|sms block|(?:never|do not|don'?t) share|small txns)/i;
const BALANCE = /\b(?:avl|avbl|aval|avail(?:able)?|total avail|updated|clear|closing)\.?\s*(?:bal|balance|lmt|limit|credit)|\bavlbal|\b(?:bal|balance)\b/i;
const before = (text: string, tail: RegExp) => text.slice(0, text.search(tail) === -1 ? undefined : text.search(tail));

/** Any of these means no money has moved, or that we can't be sure. */
const NOT_A_PAYMENT = [
  /\botp\b|one[- ]?time (?:password|passcode|pin)|verification code/,
  /\b(?:will|shall|would|to|may|can) (?:be|get) (?:auto[- ]?)?(?:debited|deducted|charged|paid|sent|presented|processed|collected|transferred)/,
  /\bis due\b|\bdue (?:on|date|by|amount)|\b(?:total|min(?:imum)?) (?:amt |amount )?due|\bupcoming\b|\bscheduled\b|\breminder\b/,
  /\bfail(?:ed|ure|s)?\b|\bdeclined\b|\bunsuccessful|\bnot (?:been )?(?:successful|processed|completed|debited)|could ?n[o']t|\bcancelled\b|\brevers(?:ed|al)\b|\binsufficient|\brejected\b|\bpending\b/,
  /\brefund/,
  /\brequested\b|\brequesting\b|\bis asking\b|\b(?:collect|payment|money) request|\brequest (?:of|from|for)\b|\bapprove\b|\bon approv|\bpay now\b/,
  /\d ?% ?(?:off|cash ?back)|\bflat (?:rs|inr|₹|\d)|\bup ?to (?:rs|inr|₹|\d)|\boffers?\b|t&c|\bpre-?approved|\bapply now\b|\bspend (?:rs|inr|₹|\d|more)|\bmilestone\b/,
  /\b(?:this|last) (?:week|month|quarter|year)\b|\bso far\b/,
  /\b(?:can|eligible|convert(?:ed)?)\b[^.]{0,40}\bemis?\b/,
  // Setting up a repeat payment, or holding money for one, isn't paying.
  /\b(?:mandate|autopay|auto-pay)\b.*\b(?:created|registered|set ?up|activated|approved|revoked|paused|modified|cancelled)\b|\bblocked for\b/,
  // The toll comes out of money already moved to the tag, and that top-up is counted.
  /fastag.*\b(?:toll|plaza)\b|\b(?:toll|plaza)\b.*fastag/,
];

const NUMBER = '([\\d,]*\\d(?:\\.\\d{1,2})?)(?![\\d,]*\\d)';
export const MONEY = `(?:rs|inr|₹|rupees)[.:\\s]*${NUMBER}(?:\\s*/-)?`;
const HARD = 'debited|deducted|withdrawn|spent|charged|dr\\.?(?= from)';
const SOFT = 'sent|paid|transferred';
/** Text between an amount and its verb: short, inside one sentence, and with no second amount. */
const NEAR = '(?:(?!rs[.\\s\\d]|inr|₹|bal|limit|lmt|credited|received)[^;\\n]){0,40}?';

type Clause = { pattern: RegExp; soft?: boolean };
const CLAUSES: Clause[] = [
  { pattern: new RegExp(`\\b(?:${HARD}|debit)\\s+(?:for|by|with|of)?\\s*(?:(?:a )?sum of |an amount of )?${MONEY}`) },
  // State Bank writes "debited by 60.0", with no currency.
  { pattern: /\bdebited by (\d[\d,]*\.\d{1,2})(?!\d)/ },
  // Axis cards put the card's number between the two.
  { pattern: new RegExp(`\\bspent\\s+(?:\\S+ )?card no\\.? \\S+\\s+${MONEY}`) },
  { pattern: new RegExp(`${MONEY}${NEAR}\\b(?:${HARD})`) },
  { pattern: new RegExp(`\\b(?:txn|transaction|tranx|purchase)\\b(?: number \\S+)?\\s*(?:of|for)?\\s*${MONEY}\\s*(?:on|by|using|via|at|done|has|was|is)\\b`) },
  { pattern: new RegExp(`\\b(?:${SOFT})\\s+${MONEY}`), soft: true },
  { pattern: new RegExp(`${MONEY}\\s*(?:has been |have been |was |is )?(?:successfully )?(?:${SOFT})\\b(?! by)`), soft: true },
  { pattern: new RegExp(`\\bmoney transfer\\s*:?\\s*${MONEY}`), soft: true },
  { pattern: new RegExp(`\\b(?:payment|autopay|mandate) (?:of|for) ${MONEY}.{0,80}\\bsuccess`), soft: true },
];

const ACCOUNT = /\ba\/?c\b|\bacct\b|\baccount\b|\b(?:one)?card\b|\bupi\b|\bvpa\b|\bwallet\b|\bnet ?banking\b|\bbank\b|\batm\b/;
/** "Paid Rs 420 for your order" may come from the shop, for a payment the bank reports too. These name the account it left. */
const OWN_ACCOUNT = /\b(?:from|using|via|on)\b[^;]{0,40}?(?:\ba\/?c\b|\bac\b|\bacct\b|\baccount\b|\bbank\b|\bwallet\b|\bcard\b|\bupi lite\b)/;

/** The whole-rupee amount that left, or 0. */
function amountOut(line: string): number {
  if (!ACCOUNT.test(line) || NOT_A_PAYMENT.some((p) => p.test(line))) return 0;
  for (const { pattern, soft } of CLAUSES) {
    const m = pattern.exec(line);
    if (!m) continue;
    // "Credited" ahead of the payment, or anywhere beside a word like "sent", means the money came in.
    const incoming = /\bcredited\b|\breceived\b|\bdeposited\b/;
    if (incoming.test(soft ? line : line.slice(0, m.index))) return 0;
    if (soft && !OWN_ACCOUNT.test(line)) return 0;
    return Math.round(Number(m[1].replace(/,/g, '')));
  }
  return 0;
}

/** Only a 12-digit UPI or IMPS reference, or a bank's UTR, as statements print it. Account and mandate numbers look alike. */
function refIn(text: string): string | undefined {
  const digits = text.match(/(?:\bupi\b|\brrn\b|\bref(?:no|erence)?\b|\bimps\b|\bneft\b|\butr\b)[^\d\n]{0,14}(?<!\d)(\d{12})(?!\d)/i) ?? text.match(/\bupi\/[a-z0-9]{2,3}\/(\d{12})(?!\d)/i);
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

/** The message's own time, unless it names an earlier day. */
export function paidAt(text: string, at: number): string {
  const arrived = new Date(at);
  const p = DATES.map((d) => text.match(d)?.groups).find(Boolean);
  if (!p) return stamp(arrived);
  const month = Number(p.m) || MONTHS.indexOf(p.m.toLowerCase()) + 1;
  const year = p.y ? Number(p.y) + (p.y.length === 2 ? 2000 : 0) : arrived.getFullYear() - (month > arrived.getMonth() + 1 ? 1 : 0);
  const time = text.match(/(?<!\d)([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?(?:\s*([ap])m\b)?/i);
  const hour = time ? (time[3] ? (Number(time[1]) % 12) + (time[3].toLowerCase() === 'p' ? 12 : 0) : Number(time[1])) : 12;
  const paid = new Date(year, month - 1, Number(p.d), hour, time ? Number(time[2]) : 0);
  const real = paid.getMonth() === month - 1 && paid.getDate() === Number(p.d);
  const age = Math.round((new Date(arrived).setHours(0, 0, 0, 0) - new Date(paid).setHours(0, 0, 0, 0)) / 86_400_000);
  return real && age > 0 && age <= LATE_DAYS ? stamp(paid) : stamp(arrived);
}

/** Where a payee's name stops. */
const END = String.raw`(?=\s*(?:[;\n(]|[.,](?:\s|$)|\.?\s*\b(?:upi|imps|ref(?:no|erence)?|rrn|retrieval|umrn|umn|utr|dated|thru|from|via|by upi|using|autopay|e?-?mandate|has been|is success|was success|success|for)\b|\s+on (?:date |your |\d)|\s-\s|$))`;
const NAME = String.raw`([\p{L}\p{N}+*][^;\n(]{1,60}?)`;
const payee = (lead: string) => new RegExp(`${lead}\\s*:?\\s*${NAME}${END}`, 'giu');
const PAYEES = [
  // Bank narrations: "UPI/P2M/634512345678/ZOMATO", "IMPS-634512345678-RAVI".
  /\bupi\/[a-z0-9]{2,3}\/\d+\/([^/\n]+)/giu,
  /\b(?:upi|imps|neft)[-/]\d{12}[-/]([^/\n.-]+)/giu,
  // ICICI: "debited for Rs 240 on 12-Dec-26; SWIGGY credited."
  /;\s*([^;\n]{2,60}?)\s+credited\b/giu,
  /\binfo:?\s*(?:bil|vin|vps|inb|onl|mmt|iin)[*/](?:[^*/\n]*[*/])*([^*/.\n]*\p{L}[^*/.\n]*)/giu,
  payee(String.raw`\b(?:trf to|to vpa|credited to a\/?c of|cr\.? to|towards)`),
  payee(String.raw`\bto(?!\s+(?:your|a\/?c|block|report|call|be)\b)`),
  payee(String.raw`\bon\s+\d{1,2}[-/ ]?(?:\w{3}|\d{2})[-/ ]?\d{2,4}\s+(?:on|at)`),
  payee(String.raw`\bat(?!\s+\d{1,2}[:.])`),
  payee(String.raw`\bfor(?!\s+(?:rs|inr|₹|your|txn|a\s|upi|autopay|using|\d))`),
  // Axis puts the payee alone on the line under the date and time.
  /\d{1,2}:\d{2}(?::\d{2})?(?: ist)?\s*\n\s*([^\n]{2,60})/giu,
];
/** The person's own account, or a leftover of the sentence, is never who was paid. */
const NOT_A_PAYEE = /^(?:your|the|a|an|a\/?c|ac|acct|account|vpa|upi|bank|card|debit card|credit card|avl|not|sms|call|mandate|autopay|date|payment|purchase|txn|transaction|merchant|net ?banking|dear|rs|inr)\b|\b(?:bank|savings|current) (?:a\/?c|acct|account|card|credit card|debit card)\b/i;

/** Without phone, account and terminal numbers. "SHARMA TEA STALL" reads better as "Sharma Tea Stall". */
function tidy(raw: string): string {
  const name = raw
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

function payeeIn(text: string): string {
  for (const pattern of PAYEES) {
    for (const [, found] of text.matchAll(pattern)) {
      const raw = found.trim();
      if (NOT_A_PAYEE.test(raw)) continue;
      const handle = raw.match(/^(\S+)@\S+$/)?.[1];
      if (!handle) {
        const name = tidy(raw.replace(/\S+@\S+/g, ' '));
        if (name) return name;
        continue;
      }
      const known = knownPayee(handle);
      if (known) return known.name;
      const name = tidy(handle.replace(/[._-]+/g, ' '));
      return !name || HANDLE_NOISE.test(name.replace(/\s/g, '')) ? '' : name[0].toUpperCase() + name.slice(1);
    }
  }
  return '';
}

const LITE_TOP_UP = /\b(?:to|into|in|for|towards|load(?:ed)?)\s+(?:your |the )?upi[- ]?lite\b|\bupi[- ]?lite\b.{0,24}\b(?:top[- ]?up|load(?:ed)?|recharged?)\b/i;
const CASH = /\bwithdrawn\b|\bcash wdl\b|\batm\b.*\b(?:wdl|withdrawal)\b/i;
const REPEATS = /\bauto[- ]?pay\b|\be?-?mandate\b|\bumrn\b|\bstanding instruction\b|\bnach\b/i;

/** Who was paid, which budget it belongs to, and whether the person should check. */
function whoFor(text: string): Pick<Spend, 'merchant' | 'categoryId' | 'needsReview'> {
  // Neither has been spent yet, so no budget is charged: UPI Lite has its own history, and only the person knows about cash.
  if (LITE_TOP_UP.test(text)) return { merchant: 'UPI Lite top-up', categoryId: NO_BUDGET, needsReview: true };
  if (CASH.test(text)) return { merchant: 'ATM cash', categoryId: NO_BUDGET, needsReview: true };
  const merchant = payeeIn(text);
  const known = knownPayee(merchant);
  return known ? { merchant, categoryId: known.categoryId } : { merchant: merchant || 'Unknown payee', categoryId: NO_BUDGET, needsReview: true };
}

/**
 * What a bank or shop says about money, without the helpline, balance and warnings after it. Nothing for a person's
 * message, an advert, or money that hasn't moved.
 */
export function moneyText({ from, text }: Message): string | undefined {
  if (!fromBusiness(from)) return undefined;
  const said = before(before(text.replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' '), HELP), BALANCE);
  const line = said.toLowerCase();
  return ACCOUNT.test(line) && !NOT_A_PAYMENT.some((p) => p.test(line)) ? said : undefined;
}

/** The payment a bank message reports, or nothing when no money left or we can't be sure. */
export function spendFromMessage({ from, text, at }: Message): Spend | undefined {
  if (!fromBusiness(from)) return undefined;
  const said = before(text.replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' '), HELP);
  const amount = amountOut(said.replace(/\s+/g, ' ').toLowerCase());
  if (!amount) return undefined;
  const ref = refIn(said);
  const payment = before(said, BALANCE);
  return {
    // The same message read twice gets the same id.
    id: `sms-${at}-${amount}`,
    at: paidAt(payment, at),
    ...whoFor(payment),
    amount,
    source: 'sms',
    ...(ref && { ref }),
    ...(REPEATS.test(payment) && !LITE_TOP_UP.test(payment) && { repeats: true }),
  };
}

export const MINUTE = 60_000;
export const gap = (a: Spend, b: Spend) => new Date(a.at).getTime() - new Date(b.at).getTime();
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** A bank sometimes sends two messages for one payment. Two payments have two references. */
export const sameMessage = (a: Spend, b: Spend) => {
  if (a.source !== 'sms' || b.source !== 'sms') return false;
  if (a.id === b.id) return true;
  if ((a.ref && b.ref) || a.amount !== b.amount || Math.abs(gap(a, b)) > 5 * MINUTE) return false;
  const [x, y] = [plain(a.merchant), plain(b.merchant)];
  return x.includes(y) || y.includes(x);
};
