import { BANK_FEE, clean, FOREIGN, MONEY, type Message } from './bankMessages.ts';

/**
 * A bank's alert email, read into the same three parts as its SMS. Anyone can write a bank's name on an email, so the
 * sender is checked first. Only Gmail writes the line that says the bank's own server sent it.
 */

/** Only what we read of Gmail's answer to `messages.get`. */
type Part = { mimeType?: string; filename?: string; headers?: { name: string; value: string }[]; body?: { data?: string }; parts?: Part[] };
export type GmailMessage = { id: string; internalDate: string; payload: Part };

/** Where each bank writes from. All of these tell the world to refuse mail that isn't theirs (DMARC, looked up on 28 December 2026). */
const DOMAINS: Record<string, string[]> = {
  HDFC: ['hdfcbank.bank.in', 'hdfcbank.net', 'hdfcbank.com'], ICICI: ['icici.bank.in', 'icicibank.com'], Axis: ['axis.bank.in', 'axisbank.com'],
  SBI: ['sbi.bank.in', 'sbi.co.in'], 'SBI Card': ['sbicard.com'], Kotak: ['kotak.bank.in', 'kotak.com'], 'IDFC First': ['idfcfirst.bank.in', 'idfcfirstbank.com'],
  'Bank of Baroda': ['bankofbaroda.bank.in', 'bankofbaroda.com', 'bankofbaroda.co.in'], BOBCARD: ['bobcard.co.in'], PNB: ['pnb.bank.in', 'pnb.co.in'],
  Canara: ['canarabank.bank.in', 'canarabank.com'], 'Union Bank': ['unionbankofindia.bank.in', 'unionbankofindia.com'], IndusInd: ['indusind.bank.in', 'indusind.com'],
  'Yes Bank': ['yes.bank.in', 'yesbank.in'], Federal: ['federal.bank.in', 'federalbank.co.in'], AU: ['au.bank.in', 'aubank.in'], RBL: ['rbl.bank.in', 'rblbank.com'],
  IDBI: ['idbi.bank.in', 'idbibank.co.in'], 'Indian Bank': ['indianbank.bank.in'], 'Bank of India': ['bankofindia.bank.in'], 'Central Bank': ['centralbank.bank.in'],
  Amex: ['americanexpress.com', 'aexp.com'], OneCard: ['getonecard.app'], 'Standard Chartered': ['sc.com'], HSBC: ['hsbc.co.in'], DBS: ['dbs.com'],
};
const ALL = Object.entries(DOMAINS).flatMap(([bank, domains]) => domains.map((domain) => [domain, bank] as const));

/** The bank a domain belongs to. "alerts.sbi.co.in" is SBI, and "sbi.co.in.offers.example" is nobody. */
const bankAt = (domain: string) => ALL.find(([d]) => domain === d || domain.endsWith(`.${d}`))?.[1];

/** What Gmail is asked for: mail from banks since then, without the adverts it already put aside. Nothing else is opened. */
export const mailQuery = (since: number) => `from:(${ALL.map(([d]) => d).join(' OR ')}) -category:promotions after:${Math.floor(since / 1000)}`;

const headers = (m: GmailMessage, name: string) => (m.payload.headers ?? []).filter((h) => h.name.toLowerCase() === name).map((h) => h.value.trim());

/** The bank that really sent it, or nothing. */
export function sentBy(m: GmailMessage): string | undefined {
  const from = headers(m, 'from');
  // The name before the address can say anything, so only the address counts.
  const address = from.length === 1 ? from[0].match(/^[^<>]*<([^<>]+)>$/)?.[1] ?? from[0] : '';
  const domain = address.toLowerCase().match(/^[^\s@<>,;"]+@([a-z0-9.-]+)$/)?.[1];
  const bank = domain && bankAt(domain);
  if (!bank) return undefined;
  // Gmail puts its own line on top. A sender can write one too, further down.
  const checks = headers(m, 'authentication-results');
  if (!/^mx\.google\.com\s*;/i.test(checks[0] ?? '') || checks.filter((c) => /^mx\.google\.com\b/i.test(c)).length !== 1) return undefined;
  const dmarc = checks[0].replace(/\([^()]*\)/g, ' ').split(';').map((c) => c.trim().toLowerCase()).filter((c) => c.startsWith('dmarc='));
  return dmarc.length === 1 && /^dmarc=pass\b/.test(dmarc[0]) && dmarc[0].match(/\bheader\.from=([a-z0-9.-]+)/)?.[1] === domain ? bank : undefined;
}

const decode = (data: string) => new TextDecoder().decode(Uint8Array.from(atob(data.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
const flat = (p: Part): Part[] => [p, ...(p.parts ?? []).flatMap(flat)];

const NAMED: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: "'", lsquo: "'", rupee: '₹', zwnj: '', shy: '' };
const letters = (s: string) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (all, dec, hex, name) =>
  (name ? NAMED[name.toLowerCase()] ?? all : String.fromCodePoint(Math.min(0x10ffff, dec ? Number(dec) : parseInt(hex, 16)))));

/** The words of a page, with a new line where the page starts one. */
const words = (html: string) => letters(html
  .replace(/<!--[\s\S]*?-->|<(style|script|head|title)\b[\s\S]*?<\/\1\s*>/gi, ' ')
  .replace(/\s+/g, ' ')
  .replace(/<(?:br|\/tr|\/p|\/div|\/li|\/h\d|\/table)\b[^>]*>/gi, '\n')
  .replace(/<[^>]+>/g, ' '));

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
/**
 * Emails say the same things as texts in longer words. Each of these turns one general way of saying it into the way a
 * text does, so there is one reader for both.
 */
const PLAINLY: [RegExp, string][] = [
  [/\bdear [^,\n]{1,60},/gi, ' '],
  [/\b(?:thank you for (?:banking with|choosing) [^.\n]{1,40}|greetings from [^.!\n]{1,40})[.!]/gi, ' '],
  [/\b(?:as requested,?|(?:we (?:wish|would like)|this is) to inform you that)/gi, ' '],
  [/\brs\.? ?inr\b/gi, 'INR'],
  [/\bavailable balance on your card is\b/gi, 'Available limit:'],
  // "The available balance in your account is", and "Available Balance on 15-JAN-26 is".
  [/\b(?:the )?(?:total )?(?:available )?(balance|limit) (?:available )?(?:(?:in|on|of) your (a\/?c|account|card)\b[^\n;]{0,30}?|on \S+) is (?=(?:rs|inr|₹))/gi, 'Available $1: '],
  // Rows of a table that lost their line breaks.
  [/ (?=(?:merchant name|account number|date (?:& )?time|transaction (?:info|date|status)|available limit|total credit limit|beneficiary|umrn number|[a-z ]{0,16}credit card no)\b\s*[:.*])/gi, '\n'],
  // Who was paid, inside a bank's own code.
  [/\bupi\/(\d{12})\/[cd]r\//gi, 'UPI/P2M/$1/'],
  [/\bon account of (?:rtgs|neft|imps)\s*:\s*\w+\/(?:mrs?|ms)?\.? ?/gi, 'to '],
  [/\btowards nach\/ecs transaction as per details below\.?/gi, 'through NACH.'],
  [/\b(transaction of (?:rs|inr|₹)[.\s]*[\d,.]+) on (?=[a-z][^\n;]{1,40} using\b)/gi, '$1 at '],
  // A code that looks like a warning, and "is Approved" after a purchase.
  [/\bauthori[sz]ation code\s*(?:is|[:-]+)?\s*\w+\.?/gi, ' '],
  [/ is approved\b/gi, ''],
  // "December 5, 2026" and "5 Dec, 2026".
  [new RegExp(`\\b(${MONTH}) (\\d{1,2}),? (\\d{4})\\b`, 'gi'), '$2 $1 $3'],
  [new RegExp(`\\b(\\d{1,2} ${MONTH}), (\\d{4})\\b`, 'gi'), '$1 $2'],
  // Axis prints the headings of its bill first and the numbers after them.
  [/\btotal amount due[^\d]{0,100}\bdue date[^\d]{0,40}([\d,.]+)( cr)?(?: dr)?\s+([\d,.]+)(?: [cd]r)?\s+(\d\d\/\d\d\/\d{4})/gi, 'Total Amount Due: INR $1$2\nMinimum Amount Due: INR $3\nPayment Due Date: $4'],
  // A purchase as a table, without a verb: Axis, State Bank and OneCard.
  [/\btransaction amount\s*:?(?=[^;]*\bmerchant name\b)/gi, 'Spent'],
  [/\bterminal owner name\s*:?\s*([^\n]+?)\s+terminal id\b[^;]*?\bamount \(inr\)\s*:?\s*([\d,.]+)/gi, 'Spent INR $2 on your Debit Card at $1 .'],
  [/\bused to make a payment\b([^;]{0,70}?)\bamount\s*:/gi, 'used$1Spent'],
  [/\bmerchant\s*:/gi, 'Merchant name:'],
  // "… Card ending 1234 for INR 500", "… for a purchase worth", "has been used for a transaction of".
  [/\b((?:us(?:ed|ing)|transaction on)\b[^;\n]{0,70}?|card\b[^;\n]{0,50}? used )(?:for (?:a |an )?(?:[a-z]+ ){0,2}(?:worth |of |for )?)(?=(?:rs|inr|₹)[.\s]*\d)/gi, '$1spent '],
  // Money that came back, and money that came in, as a table under a sentence.
  [/\ba transaction reversal of ([^\n;]{3,24}?) has been initiated\b([^\n;]{0,60}?)\s+from merchant(?: name)?\s*:/gi, 'Refund of $1$2 from '],
  [/\bcredited for (?:neft|rtgs|imps) received\b([^;]{0,160}?)\bamount\s*:/gi, 'credited$1Credited with '],
  [/\breceived an? (?:upi|neft|rtgs|imps) credit\b([^;]{0,160}?)\bamount\s*:/gi, 'credited$1Credited with '],
  [/\bsent by\s*:/gi, 'From: '],
  // SBI Card's receipt for a bill that was paid.
  [/\bpayment amount \(rs\.? ?ps\.?\)\s*:?\s*([\d,.]+)/gi, 'Payment of INR $1 received'],
  [/\byour (?:neft|rtgs|imps) of (?=(?:rs|inr|₹))/gi, 'Your account is debited for '],
  [/\byou have (?:successfully )?made a upi payment of\b/gi, 'Your UPI account is debited for'],
  [/\byou have (?:successfully )?made an? (?:[\w-]+ ){0,6}payment of\b/gi, 'Your account is debited for'],
];
const plainly = (text: string) => PLAINLY.reduce((t, [said, short]) => t.replace(said, short), text);

const AMOUNT = new RegExp(MONEY + '|' + FOREIGN.source, 'i');
/** Where the bank stops telling and starts signing off, warning or selling. */
const SIGN_OFF = /\b(?:(?:warm |best |kind )?regards|sincerely|(?:if|in case) (?:you|this|the (?:above|transaction))\b.{0,40}\b(?:not|un)|not (?:done|authori[sz]ed|initiated|made) by you|(?:do|please) not (?:reply|share)|please note|never share|this is (?:a|an) (?:system|auto|computer)|for (?:any|more|further) (?:quer|assist|detail|info|clarif)|(?:toll[- ]free|customer care|phone ?banking)|click here|know more|disclaimer|terms (?:and|&) conditions|assuring you|thank(?:s| you) for (?:banking|being|choosing)|(?:download|update) (?:the|our|your)|safe banking|beware)/i;

/** A label that sits above its value, as in "Merchant Name:" and then "BLINKIT". */
const LABEL = /(?::\*?|\bno\.?|\bnumber|\bdue|\bdue date)$/i;
const NAMES = /^(?:(?:upi )?(?:mandate|auto[- ]?pay)|(?:nach|ecs|ach) debit|standing instruction|sip|asba|ipo)\b|\b(?:card|a\/?c|account)\b.*(?:\d{2}|x{2})|^(?:beneficiary|merchant name)\b|\bdue (?:by|on|date)\b/i;

/** The few lines that hold the money, in the bank's words. */
export function moneyLines(body: string): string {
  const lines = plainly(clean(body)).split('\n').map((l) => l.trim()).filter(Boolean)
    .reduce<string[]>((all, l) => (all.length && all[all.length - 1].length < 50 && LABEL.test(all[all.length - 1]) ? [...all.slice(0, -1), `${all[all.length - 1]} ${l}`] : [...all, l]), []);
  const first = lines.findIndex((l) => AMOUNT.test(l) && !SIGN_OFF.test(l.slice(0, l.search(AMOUNT))));
  if (first < 0) return '';
  // A line above can name the card, the day a bill is due or who was paid. Greetings and menus above don't matter.
  const said = [...lines.slice(Math.max(0, first - 12), first).filter((l) => NAMES.test(l) || BANK_FEE.test(l)).slice(-3), ...lines.slice(first)].join('\n');
  const end = said.search(SIGN_OFF);
  return (end < 0 ? said : said.slice(0, end)).slice(0, 700).trim();
}

/**
 * Which card an email is about, when only its subject says so. Axis prints the digits there and nowhere else, and HDFC
 * writes "HDFC Bank Card" for a credit card. Money is never read from a subject.
 */
function cardIn(subject: string, text: string): string {
  if (!text || !/\bcredit card\b/i.test(subject)) return text;
  const no = subject.match(/\bcard\b[^\d\n]{0,30}?[x*]+(\d{2,4})(?!\d)/i)?.[1];
  return `Credit Card${no ? ` ending XX${no}` : ''}\n${text}`;
}

/** The sender is a bank and Gmail vouches for it, or this is nothing. "mail:HDFC" can never be the name of an SMS sender. */
export function bankMail(m: GmailMessage): Message | undefined {
  const bank = sentBy(m);
  if (!bank) return undefined;
  const parts = flat(m.payload).filter((p) => p.body?.data && !p.filename);
  // Never both. They say the same thing twice, and the page keeps its rows apart.
  const page = parts.find((p) => p.mimeType === 'text/html') ?? parts.find((p) => p.mimeType === 'text/plain');
  const raw = page ? decode(page.body!.data!) : '';
  const text = moneyLines(page?.mimeType === 'text/html' ? words(raw) : raw.replace(/([^\n]{50,})\r?\n(?=\S)/g, '$1 '));
  const letter = headers(m, 'message-id')[0];
  return { rowId: m.id, from: `mail:${bank}`, text: cardIn(headers(m, 'subject')[0] ?? '', text), at: Number(m.internalDate), ...(letter && { letter }) };
}
