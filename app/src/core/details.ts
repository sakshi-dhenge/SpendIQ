import { isCard } from './banks.ts';
import { isFinance, mandate, placeOf, type Kind } from './merchants.ts';
import { readName, withoutEndings } from './payeeName.ts';
import { plain } from './subscriptions.ts';
import type { Spend, Way } from './types.ts';

/**
 * What a bank's message says about a payment besides who, when and how much. Each fact is there only when the bank said it.
 * No UPI ID, phone number or email is ever part of one: of an ID only the service it is with is kept.
 */
export type Details = Pick<Spend, 'how' | 'via' | 'app' | 'where' | 'written'>;
const FIELDS = ['how', 'via', 'app', 'where', 'written'] as const;

/** An address someone is paid at. Yes Bank also puts an @ before a shop's name, after a space. */
const ADDRESS = /(?<![\w.@-])([\w.-]{2,})@([a-z]{2,})(?![\w.-]*\.[a-z])/i;
const UPI = /\b(?:upi(?![a-z])|vpa\b)/i;

/** The first that fits. A mandate can run on UPI or on a card, and UPI on a credit card, so the wider word waits. */
const WAYS: [Way, RegExp][] = [
  ['upi_lite', /\bupi[- ]?lite\b/i],
  ['autopay', mandate],
  ['wallet', /\b(?:from|using|via|through|by)\b[^.;\n]{0,30}\b(?:wallet|pay balance)\b/i],
  ['netbanking', /\b(?:net|internet) ?banking\b/i],
  ['upi', new RegExp(`${UPI.source}|${ADDRESS.source}`, 'i')],
];

const GATEWAYS: [RegExp, string][] = [
  [/razorpay|(?<![a-z])rzp|\braz\*/i, 'Razorpay'], [/(?<![a-z])payu(?![a-z])|\bpyu\*/i, 'PayU'], [/billdesk/i, 'BillDesk'], [/cashfree/i, 'Cashfree'],
  [/\bcc ?avenue|\bccav(?![a-z])/i, 'CCAvenue'], [/\bpaytm\*/i, 'Paytm'], [/\bphonepe\*/i, 'PhonePe'],
];
/** A shop's printed code says whose it is, whatever bank stands behind it. */
const CODES: [RegExp, string][] = [[/^paytm(?:qr|[.-])/i, 'Paytm'], [/^bharatpe/i, 'BharatPe'], [/^gpay-/i, 'Google Pay']];
/** The endings only one app hands out. An ending of a bank, such as "@icici", says nothing. */
const ENDINGS: [RegExp, string][] = [
  [/^ok(?:axis|hdfc|icici|sbi|biz)/, 'Google Pay'], [/^(?:ybl|ibl|axl)$/, 'PhonePe'], [/^(?:paytm|pty(?:e?s)|ptaxis|pthdfc|ptsbi)$/, 'Paytm'],
  [/^(?:apl|yapl|rapl)$/, 'Amazon Pay'], [/^wa(?:icici|axis|hdfcbank|sbi)$/, 'WhatsApp'], [/^upi$/, 'BHIM'],
];
/** Services that stand between a shop and the bank. The others are the app a payee's UPI ID is with. */
export const isGateway = (via: string) => ['Razorpay', 'PayU', 'BillDesk', 'Cashfree', 'CCAvenue'].includes(via);

function serviceIn(text: string): string | undefined {
  const between = GATEWAYS.find(([p]) => p.test(text))?.[1];
  if (between) return between;
  const [, name, ending] = ADDRESS.exec(text) ?? [];
  return name ? (CODES.find(([p]) => p.test(name)) ?? ENDINGS.find(([p]) => p.test(ending.toLowerCase())))?.[1] : undefined;
}

const APPS: [RegExp, string][] = [
  [/^imobile/i, 'iMobile'], [/^kotak ?811/i, 'Kotak811'], [/^phonepe/i, 'PhonePe'], [/^g(?:oogle )?pay/i, 'Google Pay'], [/^paytm/i, 'Paytm'],
  [/^cred$/i, 'CRED'], [/^bhim/i, 'BHIM'], [/^amazon pay/i, 'Amazon Pay'], [/^yono/i, 'YONO'], [/^payzapp/i, 'PayZapp'],
];
/** The app they paid in. Only a few banks name it: "using the iMobile app", "for rent via CRED". */
const appIn = (text: string) => {
  const said = text.match(/\b(?:using|through|via) (?:the |your )?(imobile|kotak ?811|phonepe|google pay|gpay|paytm|cred|bhim|amazon pay|yono|payzapp)\b/i)?.[1];
  return said && APPS.find(([p]) => p.test(said))?.[1];
};

const capitals = (s: string) => s.toLowerCase().replace(/(^|[\s.&-])\p{L}/gu, (l) => l.toUpperCase());

const MACHINE = /\bat\s+\+?\s*([^;\n.]{3,48}?)\s+(?:on|from)\b/i;
/** Where the machine stands. Its number and the bank's own name are no place. */
function machineIn(text: string): string | undefined {
  const left = text.match(MACHINE)?.[1].replace(/\b(?:atm|(?:state )?bank(?: of india)?|ltd|limited|sbi|hdfc|icici|axis|kotak|pnb|idfc first|idfc|canara|union|federal|indusind|yes|your|the)\b/gi, ' ')
    .replace(/\S*\d{3}\S*/g, ' ').replace(/[^\p{L}\p{M}\d\s.&-]+/gu, ' ').replace(/\s+/g, ' ').trim();
  return left && /\p{L}{3}/u.test(left) ? capitals(left) : undefined;
}

const CITIES = new Set(('mumbai pune delhi gurgaon gurugram noida ghaziabad faridabad bangalore bengaluru hyderabad secunderabad chennai kolkata ahmedabad surat vadodara rajkot jaipur jodhpur udaipur lucknow kanpur agra varanasi '
  + 'nagpur nashik aurangabad thane kolhapur solapur indore bhopal raipur patna ranchi bhubaneswar guwahati chandigarh mohali ludhiana amritsar dehradun kochi ernakulam trivandrum thiruvananthapuram kozhikode coimbatore madurai mysore '
  + 'mysuru mangalore mangaluru hubli vijayawada visakhapatnam vizag goa panaji').split(' '));
/** Shops that stand somewhere. A card at an app or a website carries the city of the company's office. */
const STANDS = new Set<Kind>(['eating_out', 'grocery', 'store', 'fuel', 'health', 'fun', 'local']);
/** The city at the end of the name on a card machine, which the shop's own name leaves out: "DMART KOTHRUD PUNE". */
function cityIn(raw: string, shown: string, kind?: Kind): string | undefined {
  const words = plain(raw).split(' ');
  const last = words.at(-1)!;
  return kind && STANDS.has(kind) && words.length > 1 && CITIES.has(last) && !plain(shown).includes(last) ? capitals(last) : undefined;
}

export const isNameless = (name: string) => /^(?:unknown payee|this purchase)$/i.test(name.trim());
const bare = (name: string) => withoutEndings(plain(name).replaceAll(' ', ''));
/** Left over from a sentence, and not what anybody is called. */
const NO_NAME = /^(?:loan|emi|premium|policy|payment)\b|^(?:sip|insurance|bill|recharge|rent|mandate|autopay)$/i;
/**
 * The name the bank wrote, when somebody looking for it in the bank's own list would not find the one we show. A person's is
 * never kept twice, and a payee that could be a person counts as one. `sure` is for a shop we recognised, or a card.
 */
export function writtenAs(raw: string | undefined, shown: string, sure = false): string | undefined {
  if (!raw || isNameless(raw) || /@|\d{4}/.test(raw) || NO_NAME.test(raw) || /^(?:atm cash$|bank charges\b)/i.test(raw)) return undefined;
  const kind = placeOf(raw)?.kind;
  if (kind === 'person' || kind === 'cash' || (!kind && !sure) || readName(raw).person) return undefined;
  const [a, b] = [bare(raw), bare(shown)];
  // "Swiggy Limited Bangalore" is found by looking for Swiggy. "Avenue Supermarts" isn't found by looking for DMart.
  return !a || a.includes(b) || b.includes(a) ? undefined : raw;
}

type Read = Pick<Spend, 'merchant' | 'account'> & { /** The payee as the bank wrote it. */ raw?: string; cash?: boolean; card?: boolean; /** Its last line says how to stop more like it: "SMS BLOCK UPI". HDFC's says UPI nowhere else. */ stops?: boolean };
/** Reads the part of a message that is about the payment, without its helpline, balance and warnings. */
export function detailsIn(text: string, { merchant, account, raw, cash, card, stops }: Read): Details {
  const place = placeOf(raw || merchant);
  const credit = account ? isCard(account) : /\bcredit ?card\b/i.test(text);
  const how: Way | undefined = cash ? 'cash' : WAYS.find(([, p]) => p.test(text))?.[0]
    ?? (stops ? 'upi' : card ? (credit ? 'credit' : account || /\bdebit ?card\b/i.test(text) ? 'debit' : undefined) : /\b(?:neft|imps|rtgs)\b/i.test(text) ? 'transfer' : undefined);
  const service = cash ? undefined : serviceIn(text);
  const app = appIn(text);
  const where = cash ? machineIn(text) : raw && cityIn(raw, merchant, place?.kind);
  const written = cash ? undefined : writtenAs(raw, merchant, !!place?.sure || isFinance(place?.kind) || !!card);
  return {
    ...(how && { how }), ...(service && plain(service) !== plain(merchant) && { via: service }), ...(app && plain(app) !== plain(merchant) && { app }),
    ...(where && { where }), ...(written && { written }),
  };
}

/** What one telling of a payment left out, from another telling of it. The same row comes back when that is nothing. */
export function filled<T extends Spend>(keep: T, other: Spend): T {
  const add: Details = Object.fromEntries(FIELDS.filter((f) => keep[f] === undefined && other[f] !== undefined).map((f) => [f, other[f]]));
  // One alert says UPI and the other that it went by itself, over UPI.
  if (keep.how && keep.how !== 'autopay' && other.how === 'autopay') add.how = 'autopay';
  return Object.keys(add).length ? { ...keep, ...add } : keep;
}

/** How it was paid, also for a row from a file or from before this was read. */
export const wayOf = (s: Spend): Way | undefined => s.how ?? (s.source === 'upi_lite' ? 'upi_lite' : s.merchant === 'ATM cash' ? 'cash' : s.account && isCard(s.account) ? 'credit' : undefined);

/** A message that came later with only a day in it is kept as noon exactly, and a file's row as the day alone. */
export const hasTime = (s: Pick<Spend, 'at'>) => s.at.length > 10 && !/T12:00(?::00)?$/.test(s.at);

export type Teller = 'text' | 'mail' | 'statement' | 'receipt' | 'upi_lite' | 'you';
const TELLERS: Record<Exclude<Spend['source'], 'sms' | 'plan'>, Teller> = { statement: 'statement', receipt: 'receipt', upi_lite: 'upi_lite', voice: 'you', manual: 'you', moment: 'you' };
/** Everyone who told of it, the bank first. */
export function toldOf(s: Spend & { matchedIds?: string[] }): Teller[] {
  const all = new Set([`${s.source}:${s.id}`, ...(s.matchedIds ?? [])].map((id) => id.startsWith('sms:') ? (id.startsWith('sms:mail-') ? 'mail' : 'text') : TELLERS[id.split(':')[0] as keyof typeof TELLERS]));
  return (['text', 'mail', 'statement', 'receipt', 'upi_lite', 'you'] as const).filter((t) => all.has(t));
}

export type BillFor = 'power' | 'gas' | 'water' | 'internet' | 'tv' | 'phone';
const BILLS: [BillFor, RegExp][] = [
  ['tv', /\b(?:dish tv|tata play$|d2h|sun direct|digital tv|dth)\b/i],
  ['internet', /broadband|fiber|\b(?:xstream|hathway|excitel|railwire|kfon)\b/i],
  ['phone', /^(?:airtel|jio|vodafone idea|bsnl|mahanagar telephone nigam)$/i],
  ['gas', /\bgas\b|^(?:bharatgas|indane|mngl)$/i],
  ['water', /\bwater\b|\bjal board\b|^bwssb$/i],
  ['power', /electricity|\bpower\b|\bvidyut\b|^(?:bescom|mahavitaran|cesc|kesco|tangedco|bses(?: \w+)?|[a-z]*(?:pdcl|sedcl|pcl|vvnl|bvnl|vcl|bvn|escom|odl|seb|sebl|edl|apdcl))$/i],
];
/** What a company that sends bills sells, when its name leaves no doubt: few people know what TGSPDCL is. */
export const billFor = (name: string): BillFor | undefined => BILLS.find(([, p]) => p.test(name))?.[0];
export const isPharmacy = (name: string) => /pharm|medicals?\b|chemist|medicos|medicine|druggist|\b(?:tata )?1 ?mg\b|netmeds|औषध|मेडिकल/i.test(name);
