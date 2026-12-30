import { billerNames } from './names/billers.ts';
import { moneyNames, peerLenders } from './names/money.ts';
import { shopNames } from './names/shops.ts';
import { readName, SHOP_WORDS, withoutEndings } from './payeeName.ts';
import { plain, serviceFor } from './subscriptions.ts';
import type { Spend } from './types.ts';

/** Money that left but fits none of the starting budgets: bills, cash, people. It never counts against one. */
export const NO_BUDGET = 'other';

export type Finance = 'invest' | 'loan' | 'insurance';
export type Purpose = Finance | 'bills';
export type Apart = Finance | 'subscription' | 'goal';
export const isFinance = (kind?: Kind): kind is Finance => kind === 'invest' || kind === 'loan' || kind === 'insurance';

export type Kind = 'food_app' | 'eating_out' | 'quick' | 'grocery' | 'online' | 'store' | 'cab' | 'travel' | 'fuel' | 'health'
  | 'fun' | 'subscription' | Purpose | 'person' | 'cash' | 'local';
/** A brand or company, and every other way a bank may write it. */
export type Named<K extends Kind = Kind> = [kind: K, name: string, ...aliases: string[]];
export type Place = { name: string; kind: Kind; categoryId: string; sure: boolean };

const budgets: Partial<Record<Kind, string>> = {
  food_app: 'food', eating_out: 'food', quick: 'groceries', grocery: 'groceries',
  online: 'shopping', store: 'shopping', cab: 'travel', travel: 'travel', fuel: 'travel',
};

const institutions = moneyNames.flatMap(([kind, name, ...aliases]) =>
  [name, ...aliases].map((alias) => ({ alias: plain(alias), firm: { kind, name } })));
const institutionNames = new Map(institutions.map(({ alias, firm }) => [alias.replaceAll(' ', ''), firm]));
const peers = peerLenders.map(([name, ...aliases]) => ({ name, pattern: new RegExp('\\b(?:' + [name, ...aliases].join('|') + ')\\b', 'i') }));

// Card terminals join words and clip names. A distinctive prefix plus a legal or product suffix is
// useful, but a partial match on “Angel”, “Max”, “Capital” or a bank's name is not.
const STATEMENT_END = /(?:clients?(?:bank)?(?:account|ac)?|collections?|sip|mandate|pay(?:ments?)?|prem(?:ium)?|emi|upi|autopay|india|online|funds|rzp|cybs|\d+|(?:life|general|gen|health)?ins(?:u(?:r(?:a(?:n(?:ce?)?)?)?)?)?(?:co)?|broking|securities|mutualfund|amc|ltd|limited)$/;
const SHOP = /\b(?:clinic|hospital|pharmacy|medicals?|camera|cafe|bakery|restaurant|dine|dining|foods?|fashion|electronics|school|stationery|jewellers?|colony|road|store|shop|supermarket|general stores?|motors garage|hardware|furniture|traders|books?|appliances|mart|garments|textiles|departmental|kitchen|garages?|sports|tailors?|salon|repair|tea|shoes|grocery|mobile shop|mobiles|studio|gym|fitness|hotel|lodge|sweets?|snacks|juice|bakers|caterers|dhaba|bar|lounge|spa|boutique|sarees?|laundry|opticals?|petrol|motors)\b/;
const clipped = new Map<string, { name: string; kind: Finance } | null>();
for (const { alias, firm } of institutions) {
  const key = alias.replaceAll(' ', '');
  for (let i = 10; i < key.length; i++) {
    if (key.slice(0, i).endsWith('bank') || key.slice(0, i).endsWith('bankl')) continue;
    const prefix = key.slice(0, i);
    const previous = clipped.get(prefix);
    clipped.set(prefix, previous === null || previous && previous.name !== firm.name ? null : firm);
  }
}

// A complete shorter name is not a clipped company. “Narayana Health” also runs hospitals.
for (const { alias } of institutions) {
  const words = alias.split(' ');
  while (words.length > 1) {
    words.pop();
    clipped.delete(words.join(''));
  }
}

function institution(said: string, masked = false) {
  if (SHOP.test(said.replace(/\btata motors finance\b/g, ''))) return;
  const peer = peers.find((p) => p.pattern.test(said));
  if (peer) {
    if (/\b(?:repayment|emi|loan)\b/.test(said)) return { name: peer.name, kind: 'loan' as const };
    if (/\b(?:invest(?:ment)?|lending)\b/.test(said)) return { name: peer.name, kind: 'invest' as const };
  }
  const words = said.split(' ');
  const descriptor = words.join('');
  let best: { kind: Finance; name: string } | undefined;
  let length = 0;
  for (let i = 0; i < words.length; i++) {
    let joined = '';
    for (const word of words.slice(i, i + 7)) {
      joined += word;
      if (joined.length <= length) continue;
      const bare = withoutEndings(joined);
      const key = bare.replace(STATEMENT_END, '');
      const found = institutionNames.get(joined) ?? institutionNames.get(bare) ?? institutionNames.get(key) ??
        (masked || (i === 0 && joined === descriptor || word.length >= 12) && bare.length >= 12 ? clipped.get(bare) : undefined);
      if (!found) continue;
      if (found.name === 'Dhan' && !/\b(?:client|broker|trading|securities|demat)\b/.test(said)) continue;
      if (found.name === 'Simpl' && bare !== 'onesigmatechnologies' && !/\b(?:simpl|getsimpl)(?:pay|credit|bill|repay|$)|\b(?:repayment|bill|dues|autopay|mandate|nach)\b/.test(said)) continue;
      best = found;
      length = joined.length;
    }
  }
  return best;
}

/** A collection rail alone says nothing about what was paid. */
export const mandate = /\b(?:auto[- ]?pay|auto[- ]?debit|(?:e[- ]?)?mandate|umrn|standing instructions?|recurring payment|si[- /](?:dr|debit|payment|transfer|id|on)|sihub|(?:e[- ]?)?nach|ach|ecs|ech)\b/i;
const LENDER = /\b(?:finance|finserv|fincorp|nbfc|financial services)\b/;
export const possibleLender = (name: string) => LENDER.test(plain(name)) && !/\b(?:bank|small finance|capital market|securities|broking|insurance)\b/.test(plain(name));

// Product words must refer to this payment. “Premium” can be a subscription and “SIP” a café.
const OFFER = /\b(?:no cost emi|emi (?:available|option|facility|offers?|eligible|conversion|music|records)|convert (?:to|into) emi|(?:bounce|return|brokerage) charges?|processing fee)\b/;
const PURPOSES: [Purpose, RegExp][] = [
  ['loan', /\b(?:paytm postpaid|(?:pre ?closure|foreclosure) (?:of )?(?:your )?(?:loan|emi)|loan (?:pre ?closure|foreclosure))\b/],
  ['invest', /\b(?:ipo allotment|ipo (?:shares?|debit)|(?:fd|rd|term deposit) (?:of|opened|booked)|(?:apy|epf|vpf) (?:contribution|deposit|payment|instal+ment)|employees? provident fund|chit fund instal+ment)\b/],
  ['bills', /\b(?:e ?challan|traffic challan|gst (?:challan|tax payment)|income tax|e pay tax|self assessment tax|house rent|rent payment|payment of rent|rent paid|rent (?:via|by|using) (?:cred|credit card)|credit card for rent)\b/],
  ['loan', /\b(?:equated monthly instal+ment|(?:home|housing|vehicle|auto|car|personal|education|student|gold|consumer|business|two wheeler|mobile|phone) loans?|(?:housing|home) finance)\b/],
  ['loan', /\b(?:loans? (?:a c|ac|account|no|number|id|emi|repay\w*|instal+ment|payment|recovery|closure|prepayment)|(?:repayment|instal+ment|payment) (?:of |for )?(?:your )?loan|(?:bnpl|pay ?later) (?:dues?|repay\w*|payment|bill)|(?:repayment|payment) (?:for |to )?(?:bnpl|pay ?later))\b/],
  ['loan', /\b(?:emi(?:s|\d+)?|loanemi|loanrepayment|loanac|loanaccount|paylater|bnpl)\b|कर्जाचा हप्ता|ईएमआई|ईएमआय|किस्त/],
  ['insurance', /\b(?:insurance|(?:life|general|gen|health|motor|car|term|medical) (?:ins(?:u?r(?:ance)?)?|assurance)|policy (?:no|number|premium|renewal|id)|(?:term|mediclaim|policy|life|health|motor) premium|premium (?:for|against|of) (?:your )?policy|mediclaim)\b/],
  ['insurance', /(?:life|general|gen|health|motor)ins(?:ur\w*|co\w*)?\b|insurance(?:brok\w*|co\w*|premium|renewal|ltd|limited)\b|(?:^| )(?:बीमा|विमा)(?: |$)/],
  ['invest', /\b(?:mutual ?funds?|asset management (?:co|company|ltd|limited)|systematic investment plan|(?:sip|folio) (?:of|no|number|instal+ment|debit|payment|purchase|amount|id|units?|investment)|folio [a-z]*\d+)\b/],
  ['invest', /\b(?:(?:monthly|mf|fund|towards|for|to) sip(?:$| (?=of|in |on |for |to |via |from |umrn|ref|rs|inr|\d))|(?:flexi|multi|large|small|mid) cap fund|(?:index|equity|elss|liquid|debt|hybrid|arbitrage) fund)\b/],
  ['invest', /\b(?:(?:stock|share) ?brok(?:ing|ers?)|(?:trading|demat) (?:account|a c|ac)|(?:shares?|stocks?|units?) purchase|purchase of (?:shares?|stocks?|units?)|securities (?:ltd|limited|client)|(?:broker|broking) client)\b/],
  ['invest', /(?:securities|stockbroking|mutualfund|assetmanagement|clearingcorp(?:oration)?)(?:ltd|limited|pvt|priv\w*|sip|clients?\w*|upi|india|payments?)?\b/],
  ['invest', /\b(?:(?:fixed|recurring|term) deposits?|(?:e ?fd|fd|rd|ppf|ssy|nps) (?:trust|a c|account|ac|instal+ment|opening|booking|payment|contribution|deposit|investment|scheme|tier)|(?:to|towards|for|opening|open|your) (?:e ?fd|fd|rd|ppf|ssy|nps|apy)(?:$| (?=on|ref|via|from|umrn|rs|inr|\d)))\b/],
  ['invest', /^sip [a-z]{2,}\b|[a-z]{2,} sip$/],
  ['invest', /\b(?:public provident fund|sukanya samriddhi|digital gold|sovereign gold bonds?|gold (?:etf|savings? scheme|investment)|national pension (?:system|scheme)|nps ?trust|nps ?contribution)\b|^(?:sip|ppf|nps|fd|rd|ssy)$|म्यूचुअल फंड|म्युच्युअल फंड|एसआयपी|एसआईपी/],
  ['bills', /\b(?:(?:electricity|water|gas|phone|mobile|internet|wifi|broadband|dth|postpaid|utility|landline|telecom) bills?|electricity|power distribution|water supply|jal board|gas distribution|piped gas|lpg (?:refill|cylinder)|broadband|recharge|dth|postpaid|prepaid mobile|vidyut (?:vitran|vitaran)|discom)\b/],
  ['bills', /\b(?:(?:income|property|municipal|professional|advance|road|house|water) tax|gst payment|tax payment|municipal corporation|(?:school|college|tuition|university|education|exam|admission|semester|institution|academic|course) fees?|(?:tuition|fees?) (?:payment|for (?:school|college|university))|(?:school|college|university) (?:of|fee collection)|(?:society|apartment|housing|monthly) maintenance|(?:housing|residents? welfare) (?:society|association)|(?:co op|co operative) hsg soc|hsg (?:soc|society)|chs(?:l| ltd| limited)|rwa (?:dues|fees?)|society dues|maintenance charges?)\b/],
  ['bills', /\b(?:(?:public|high|international|primary|secondary|senior|central|english|grammar|convent) school|(?:engineering|degree|medical|junior) college|(?:school|college) (?:tuition|admission)|(?:school|college|society) (?:payment|dues))\b(?! (?:road|rd|canteen|uniforms?|books?|stores?|stationery|supplies|shop)\b)/],
  ['bills', /(?:schoolfees?|collegefees?|electricitybill|broadband|propertytax|societymaintenance|gasbill|waterbill|mobilerecharge)\b/],
];

function purposeIn(s: string): Purpose | undefined {
  // A toll tag is travel, though it is paid like a phone recharge.
  if (OFFER.test(s) || /\bfastag\b/.test(s)) return;
  if (/\b(?:school|college|university|housing society|chs|hsg soc)(?:$| (?=ref|on \d|via|upi|bill|nach|ltd|school fees|fees?|tuition))/.test(s) && !/\b(?:shop|canteen|stores?|road|uniforms?|books?|stationery)\b/.test(s)) return 'bills';
  if (/\b(?:emi|bnpl|home finance|paylater)\b/.test(s) && (SHOP.test(s) || /\bemi (?:enterprises|motors)\b/.test(s)) && !/\b(?:emi (?:paid|instal+ment|billed|payment)|loan (?:repayment|a c|account))\b/.test(s)) return;
  return PURPOSES.find(([, pattern]) => pattern.test(s))?.[0];
}

/** Payee descriptors in both statements and bank messages. */
export function paymentPlace(text: string): Place | undefined {
  const said = plain(text);
  // Narrations such as NEFT/<ref>/<name>/PPF can name the account holder before the scheme.
  const product = /\/\s*(?:ppf|ssy|nps|rd|fd|sip|mf|mutual funds?|elss|pension fund|nps tier [12])\s*(?:\/|$|[;.]|\b(?:ref|on|ac|a\/c)\b)/i.test(text);
  const purpose = product ? 'invest' : purposeIn(said);
  const firm = institution(said, /\*[x*\d]{3,}/i.test(text));
  if (purpose && purpose !== firm?.kind) return place(text, purpose, false);
  if (firm) return place(firm.name, firm.kind, true);
}

const payees = [...shopNames, ...billerNames].map(([kind, name, ...aliases]) => ({
  kind, name, keys: [name, ...aliases].map((s) => plain(s).replaceAll(' ', '')),
}));

/** Every key with the first company that has it, and the starts of long keys, for names that were cut. */
const byKey = new Map<string, number>();
const byStart = new Map<string, { key: string; at: number }>();
payees.forEach((b, at) => b.keys.forEach((key) => {
  if (!byKey.has(key)) byKey.set(key, at);
  for (let n = 12; n < key.length; n++) {
    const start = key.slice(0, n);
    if (key.length > (byStart.get(start)?.key.length ?? 0)) byStart.set(start, { key, at });
  }
}));

export const budgetOfKind = (kind: Kind): string => budgets[kind] ?? NO_BUDGET;

function place(name: string, kind: Kind, sure: boolean): Place {
  return { name, kind, categoryId: budgetOfKind(kind), sure };
}

/** What may follow a short brand in a joined name. Without it, "Olavakkodstores" would be Ola. */
const FOLLOWS = /^(?:india|systems?|technolog|digital|online|orders?|upi|pay|payments?|pvt|priv|ltd|limited|cabs?|rides?|trips?|eats|money|e?retail|marketplace|tech|services?|web|internet|mobile|tourism|hotels?|flights?|trains?|bus|restaurants?|cinemas?|rooms|recharge|prepaid|postpaid|foods?|stores?|outlet|showroom|\d)/;
/** Longer brands that also start ordinary words or people's names: "Handmade", "Tanishqsharma". */
const ORDINARY = new Set(['subway', 'porter', 'indigo', 'handm', 'playo', 'audible', 'tanishq', 'ratnadeep']);

function startsBrand(joined: string, key: string) {
  const rest = joined.slice(key.length);
  return !rest || FOLLOWS.test(rest) || (key.length >= 5 && !ORDINARY.has(key));
}

// Match whole words or whole runs ("D MART", "bigbasket"), then the start of a name that was joined or cut.
function brandOf(said: string) {
  const words = said.split(' ');
  const keys = new Set<string>();
  for (let i = 0; i < words.length; i++) {
    let key = '';
    for (const word of words.slice(i, i + 5)) {
      key += word;
      keys.add(key);
      keys.add(key.replace(/(?:upi|online|orders?|payments?|(?:india)?pvtltd|limited|india)\d*$/, ''));
    }
  }
  const joined = withoutEndings(words.join(''));
  let first = payees.length;
  for (const key of keys) first = Math.min(first, byKey.get(key) ?? first);
  if (first < payees.length) return payees[first];
  const cut = byStart.get(joined);
  if (cut) return payees[cut.at];
  for (let n = joined.length; n > 0; n--) {
    const at = byKey.get(joined.slice(0, n));
    if (at !== undefined && startsBrand(joined, joined.slice(0, n))) return payees[at];
  }
}

/** A biller may follow several slash-separated references. Keep full bank messages out of the payee cache. */
export function billerIn(text: string) {
  const brand = brandOf(plain(text));
  return brand?.kind === 'bills' && !/\bpayments? bank\b/i.test(text) ? brand.name : undefined;
}

// Surround Devanagari words with spaces too. JavaScript's \b only works for ASCII here.
const shops: [Kind, RegExp][] = [
  ['health', / (?:मेडिकल्स|मेडिकल|औषधालय|दवाखाना|अस्पताल|रुग्णालय|फार्मसी|हॉस्पिटल) /],
  ['health', / (?:eye|skin|health|heart) (?:care|clinic|hospital|institute|cent(?:re|er)) /],
  ['health', /^ dr (?=\S+ \S)|^ dr\S* (?:\S+ )?(?:agarwal|agrawal|desai|deshmukh|deshpande|gupta|iyer|jain|joshi|kulkarni|mehta|patel|patil|rao|reddy|shah|sharma|singh|verma) /],
  ['fuel', / (?:पेट्रोल|पेट्रोलपंप|डिझेल|डीजल) /],
  ['eating_out', / (?:pa?av bhaji|pani puri) /],
  ['travel', / boutique hotel /],
  ['grocery', / (?:super market|mini market|dry fruits?|general stores?|किराना|किराणा|जनरल स्टोअर्स|डेअरी|दूध|सब्जी|भाजीपाला|भाजी) /],
  ['food_app', / (?:(?:lunch|dinner|food|snacks) (?:delivery|order)) /],
  ['eating_out', / (?:tea|ice cream|fast food|pure veg|café|चाय|चहा|अमृततुल्य|ढाबा|मिठाई|स्वीट्स|खानावळ|नाश्ता|भोजनालय|बेकरी|वडापाव|उपहारगृह|हॉटेल) /],
  ['cab', / (?:cabs?|taxi|(?:auto ?)?rickshaw|रिक्षा|रिक्शा|टॅक्सी) /],
  ['travel', / (?:guest house|service apartments?|bus ticket|toll plaza|मेट्रो|रेल्वे|पार्किंग) /],
  ['bills', / (?:gas agency|वीज बिल|बिजली बिल|रिचार्ज) /],
  ['subscription', / (?:subscription|video streaming|music plan|cloud storage) /],
  ...SHOP_WORDS.map(([kind, words]): [Kind, RegExp] => [kind, new RegExp(` (?:${words.replaceAll(' ', '|')}) `)]),
  // In India "Hotel" on a sign is a place to eat about three times in four.
  ['travel', / hotel .*(?:inn|grand|international|regency|suites|stay) | (?:inn|stays?) /],
  ['eating_out', / hotels? /],
  ['eating_out', / (?:veg|hut) /],
  ['store', / (?:कपड़े|कापड|मोबाइल शॉप|इलेक्ट्रॉनिक्स) /],
  ['fun', / (?:सिनेमा|चित्रपटगृह) /],

  ['local', / (?:beauty parlou?r|pvt|ltd|limited|सैलून|सलून|दुकान|स्टोअर्स|स्टोर|लॉन्ड्री) /],
];

const FIRST = /^(?:ravi|rahul|asha|ramesh|suresh|priya|sneha|anjali|amit|rohit|pooja|neha|vikas|aakash|akash|aditya|arjun|रवि|रवी|अमित|अंजली|प्रिया|राहुल)(?: [\p{L}\p{M}]+){0,2}$/u;
const PERSON = /^(?:mr|mrs|ms|smt|श्रीमती) | (?:singh|shah|patel|patil|kumar|kumari|sharma|reddy|iyer|joshi|verma|das|gupta|mehta|jain|more|khan|nair|kulkarni|deshmukh|jadhav|shinde|pawar|चौधरी|पाटील|शर्मा|सिंह|शिंदे|मोरे|जोशी|कुमार)$/;
const QR = /\b(?:paytm[-.]|paytmqr|bharatpe[.-]|gpay-|phonepeqr|q\d{4,}|bqr\d)\S*|@(?:okbizaxis|paytmmerchant|pnbmerchant)\b/i;
const GATEWAY = /^(?:(?:raz|razorpay|payu|pyu|ccavenue|paytm|cashfree)[*\/\s-]+)+/i;

/** Brands that are also ordinary words or first names, and trades none of them is in: "Zara Beauty Parlour". */
const BORROWED = /^(?:Zara|Subway|Puma|Porter|IndiGo|Amazon|Bata|Snitch|Pantaloons|Zepto)$/;
const OTHER_TRADE = / (?:beauty|parlou?r|salon|saloon|tailors?|constructions?|builders?|printers?|paints?|hardware|traders|mangal|clinic|interiors?) /;

const read = new Map<string, Place | undefined>();
/** What the name alone says. Remembered, because every screen asks about the same few hundred names. */
export function placeOf(merchant: string): Place | undefined {
  if (!read.has(merchant)) {
    if (read.size > 2000) read.clear();
    read.set(merchant, placeByRule(merchant));
  }
  return read.get(merchant);
}

/** "Bank charges, late payment fee" is how the reader files it. */
const feeName = (filed: string) => { const fee = filed.replace(/^bank charges,?\s*/i, ''); return fee ? fee[0].toUpperCase() + fee.slice(1) : filed; };

/** Bank narrations can carry the transfer type and a reference before the payee. Neither belongs in its name. */
function placeByRule(merchant: string): Place | undefined {
  const raw = merchant.trim().replace(/^(?:vpa|upi id)[\s:]+/i, '');
  const narration = raw.match(/^(?:(?:upi|imps)[/-])?(p2pm|p2m|p2a|p2p)[/-](?:\d+[/-])?([^/]+)/i);
  const source = narration?.[2] ?? raw;
  const said = plain(source.replace(/(\S)@[\w.-]+/g, '$1'));
  if (!said) return;
  if (said.startsWith('bank charges ')) return place(feeName(source), 'bills', false);
  const payment = paymentPlace(said);
  if (payment?.kind === 'bills' && !payment.sure) {
    const biller = brandOf(said);
    if (biller?.kind === 'bills') return place(biller.name, 'bills', true);
  }
  if (payment) return payment.sure ? payment : place(source, payment.kind, false);
  if (peers.some((p) => p.pattern.test(said))) return place(source, 'local', false);
  const service = serviceFor(said);
  if (service) return place(service.id === 'apple' ? 'Apple Services' : service.name, 'subscription', true);

  const qr = raw.match(QR)?.[0];
  const isShop = /^(?:p2m|p2pm)$/i.test(narration?.[1] ?? '') || !!qr;
  const label = source.replace(/\S+@\S+/g, '').trim();
  const handle = source.split('@')[0];
  const name = (label || handle.replace(/[._-]+/g, ' ').replace(/\d+(?=\s|$)/g, ''))
    .replace(GATEWAY, '').replace(/\b\S*\d{4,}\S*/g, '').trim();
  const apart = readName(name);
  const words = plain(apart.words);
  const person = apart.person || (/^[\p{L}\p{M} .'-]+$/u.test(name) && (FIRST.test(words) || PERSON.test(words)));
  const brand = brandOf(said);
  // Initials and first names can look exactly like shop names.
  const initials = brand?.name === 'H&M' && !/h\s*(?:&|and)\s*m/i.test(source) && said !== 'h m';
  const namesake = person && /^(Zara|Tanishq|Ratnadeep|Bata|Ola)$/.test(brand?.name ?? '');
  const borrowed = BORROWED.test(brand?.name ?? '') && OTHER_TRADE.test(` ${words} `);
  if (brand && !initials && !namesake && !borrowed) {
    return place(brand.name, brand.kind, true);
  }
  if (words === 'eternal') return place('Zomato', 'food_app', true);
  if (words === 'lifestyle') return place('Lifestyle Stores', 'store', true);
  if (/^(?:atm(?: cash)?$|(?:atm|nwd|cash)\b.*\b(?:wdl|withdrawal)\b)/.test(said)) return place('ATM cash', 'cash', false);
  if (said === 'cash') return place('Cash', 'cash', false);
  // Euronet processes a range of recharges and bills. It does not identify the actual biller.
  if (/^euronet(?:gpay)?\b/.test(said)) return place('Euronet', 'bills', false);
  if (!name || qr === source) return isShop || source.includes('@') ? place('Unknown payee', 'local', false) : undefined;
  if (words === 'auto') return place(name, 'cab', false);
  const shop = shops.find(([, pattern]) => pattern.test(' ' + words + ' '));
  if (shop) return place(apart.name, shop[0], false);
  if (!isShop && (narration || person)) return place(apart.name, 'person', false);
  if (isShop || source.includes('@')) return place(label ? apart.name : 'Unknown payee', 'local', false);
}

type Described = Pick<Spend, 'merchant' | 'place' | 'purpose'>;

/** A correction wins over the bank. AI only fills in places the rules could not identify. */
export function placeFor(s: Described): Place | undefined {
  const told = s.place;
  const known = placeOf(s.merchant);
  // Earlier versions stored a single “finance” label. Re-read the name without guessing a product.
  if (told?.by === 'you') return place(told.name, String(told.kind) === 'finance' ? known?.kind ?? 'local' : told.kind, true);
  if (s.purpose) return place(known?.kind === s.purpose ? known.name : s.merchant, s.purpose, true);
  if (!told || known?.sure || isFinance(known?.kind) || known?.kind === 'bills' || String(told.kind) === 'finance') return known;
  return place(told.name, told.kind, false);
}

/** A single premium belongs here too. A monthly electricity bill still belongs under Bills. */
export function keptApart(s: Spend): Apart | undefined {
  const kind = placeFor(s)?.kind;
  // Investing for a goal is still investing.
  if (s.goal && kind !== 'invest') return 'goal';
  if (s.needsReview === false && s.categoryId !== NO_BUDGET) return;
  if (isFinance(kind)) return kind;
  if (s.repeats && kind !== 'bills') return 'subscription';
}

/** The month's actual outgoings, including uncategorised payments. */
export const countsAsSpent = (s: Spend) => s.source !== 'plan' && s.amount > 0 && !keptApart(s);

/** Only recognised brands are evidence for automatic payment matching. */
export function knownPayee(payee: string): { name: string; categoryId: string } | undefined {
  const match = placeOf(payee);
  if (match?.sure) return { name: match.name, categoryId: match.categoryId };
}

// A company can operate several brands. Only the other alert can identify the shop.
const TRADES = new Map([
  ['trent', 'zudio'], ['reliance retail', 'reliance smart'],
  ['devyani international', 'kfc'], ['devyani', 'kfc'], ['jubilant foodworks', 'dominos'], ['jubilant', 'dominos'],
]);
export function operates(company: string, shop: string) {
  const brand = TRADES.get(plain(company).replace(/ (?:limited|ltd)$/, ''));
  return !!brand && brand === plain(shop).replace('domino s', 'dominos');
}
