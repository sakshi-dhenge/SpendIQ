import { isPersonWord } from '../../../core/payeeName.ts';
import { roman } from '../../../core/roman.ts';
import { asksMoney } from '../scope.ts';
import { ideasIn, isIdea } from './ideas.ts';
import { isOwn, MOST_TEXT, pick, toldOf, type MonthNow, type Picked } from './pick.ts';
import type { Ref } from './refs.ts';

/**
 * Says when what is prepared isn't enough and the web has to be asked, and with which words. The words are built from public ones here and
 * never cut out of the question, so an amount, a shop, a person or an account can't get into them. The `web` tool checks them again.
 */

export type Ask = {
  query: string;
  /** Today's figure, an entry past its day, a thing with a name, or a rule nobody prepared. */
  why: 'now' | 'old' | 'named' | 'rule';
  /** Who has it for certain, for when the search finds nothing. */
  where: string;
  /** What the thing is called, when it has a name. */
  name?: string;
};

/** How an idea is called in a search. An idea that isn't here says something about the person, or nothing worth searching. */
const PUBLIC: Record<string, string> = {
  card: 'credit card', loan: 'loan', emi: 'EMI', upi: 'UPI', atm: 'ATM', fd: 'fixed deposit', rd: 'recurring deposit', savingsaccount: 'savings account', ppf: 'PPF', nps: 'NPS', epf: 'EPF',
  sip: 'SIP', mf: 'mutual fund', shares: 'shares', gold: 'gold', tax: 'income tax', tds: 'TDS', hra: 'HRA', regime: 'tax regime', deduction: 'tax deductions', healthinsurance: 'health insurance', terminsurance: 'term insurance',
  lifeinsurance: 'life insurance', insurance: 'insurance', autopay: 'autopay mandate', score: 'credit score', power: 'electricity', recharge: 'mobile recharge plan', train: 'train ticket', delivery: 'food delivery',
  platformfee: 'platform fee', cashout: 'cash withdrawal', nocost: 'no cost EMI', paylater: 'pay later', foreclose: 'foreclosure', withdraw: 'withdrawal', kyc: 'KYC', cashback: 'cashback', nominee: 'nominee',
  minimum: 'minimum due', limit: 'limit', charge: 'charges', refund: 'refund', cancel: 'cancellation', fraud: 'fraud', claim: 'claim', inflation: 'inflation', scheme: 'government scheme', smallbank: 'small finance bank', failed: 'failed transaction',
};
/** Public things with a price or a rule that no entry is about. Each says how it is searched. */
const THINGS: [RegExp, string][] = [
  [/\bpetrol\b/, 'petrol'], [/\bdiesel\b/, 'diesel'], [/\b(?:lpg|gas cylinder|cylinder)\b/, 'LPG cylinder'], [/\bcng\b/, 'CNG'], [/\b(?:silver|chaa?ndi)\b/, 'silver'], [/\bdollars?\b|\busd\b/, 'US dollar rupee'], [/\beuros?\b/, 'euro rupee'],
  [/\brepo\b/, 'RBI repo'], [/\bgst\b/, 'GST'], [/\bfastag\b/, 'FASTag'], [/\btoll\b/, 'toll'], [/\bforex\b/, 'forex markup'], [/\belss\b/, 'ELSS'], [/\bgratuity\b/, 'gratuity'], [/\blta\b/, 'LTA exemption'], [/\bsukanya\b/, 'Sukanya Samriddhi'], [/\bnsc\b/, 'NSC'], [/\bkisan vikas\b/, 'KVP post office'], [/\bkvp\b/, 'KVP post office'], [/\bscss\b|\bsenior citizens? sav\w*/, 'Senior Citizens Savings Scheme'],
  [/\bpost office\b/, 'post office savings'], [/\besic?\b/, 'ESI'], [/\bprofessional tax\b/, 'professional tax'], [/\bstamp duty\b/, 'stamp duty'], [/\bhome loan\b|\bghar ka loan\b/, 'home loan'], [/\bpersonal loan\b/, 'personal loan'], [/\bgold loan\b/, 'gold loan'],
  [/\beducation loan\b/, 'education loan'], [/\bcar loan\b/, 'car loan'], [/\bflights?\b|\bairlines?\b/, 'flight ticket'], [/\bcrypto\w*|\bbitcoin\b/, 'crypto'], [/\bcapital gains?\b/, 'capital gains tax'], [/\bbonds?\b/, 'bonds'], [/\betfs?\b/, 'ETF'],
  [/\b(?:digital rupee|e rupee|erupee|cbdc)\b/, 'digital rupee'], [/\bpassport\b/, 'passport'], [/\bdriving licen[cs]e\b/, 'driving licence'], [/\blabou?r codes?\b/, 'labour code salary'], [/\broad tax\b/, 'road tax'], [/\bproperty tax\b/, 'property tax'],
  [/\b(?:e )?challan\b/, 'traffic challan'], [/\bform (?:16|121|124)\b/, 'income tax form'], [/\bpan (?:card)?\b/, 'PAN card'], [/\baadhaa?r\b/, 'Aadhaar'], [/\bration card\b/, 'ration card'], [/\bayushman\b/, 'Ayushman Bharat'],
  [/\bnfos?\b/, 'NFO'], [/\bipos?\b/, 'IPO'], [/\bcheques?\b|\bcheck bounce\b/, 'cheque bounce'], [/\bneft\b/, 'NEFT'], [/\bimps\b/, 'IMPS'], [/\blockers?\b/, 'bank locker'], [/\bwill\b(?= (?:kaise|make|write|register))/, 'will registration'], [/\bminimum wage\b/, 'minimum wage'],
];
/** Goods with a price of the day. Said without asking for it, "500 petrol", they are a payment. */
const DAILY = new Set(['petrol', 'diesel', 'LPG cylinder', 'CNG', 'silver', 'flight ticket', 'traffic challan']);
/** Public names, said so often that a search needs them. An account of their own isn't one: "my SBI card" leaves the bank out. */
const BANKS = /\b(?:sbi|hdfc|icici|axis|kotak|pnb|bob|canara|idfc|indusind|yes bank|union bank|bank of baroda|federal bank|rbl|au bank|idbi|india post|lic)\b/g;
const MINE = /\b(?:my|mera|meri|mere|majha|majhi|majhe|mazi|maza|mazya|majhya|hamara|our)\b/;

/** What a new thing with a name ends in: "Suraksha Plus yojana", "QuickRin loan app". */
const KINDS = 'yojanas?|yojna|schemes?|apps?|fund|policy|bonds?|coin|token|wallet|card|scams?|sanchay|patra|etf|nfo|ipo|insurance|membership|portal|abhiyan|gateway|bank|bot|platform|website';
const SCHEME = /^(?:yojan|yojna|scheme)/i;
const NAMED = new RegExp(String.raw`((?:[\p{L}\d+]+ ){1,5})(?:(?:loan|credit|pension|savings?|bachat|insurance|investment|payment|mutual|pay|debit|trading|sarkari|government|naam ki|naam ka|called|index|gold) ){0,2}(${KINDS})\b`, 'giu');
const CALLED = new RegExp(String.raw`\b(?:${KINDS})\b (?:called|named|naam) ((?:[\p{L}\d+]+ ?){1,3})`, 'giu');
/** Words that stand before "app" or "scheme" and name nothing. Whatever says who somebody is stands here too, so it ends the name. */
const PLAIN = new Set(`a an the this that these those any some another other new nai naya naye nayi navin navi latest old good best better bad safe real fake genuine free which what whats who is are was were will would can could should do does did has have had i me my mine we our you your he she they his her their it its of in on at to for from with by about as and or but if so than then not no yes one two three all every each more most just only also there here where when how why tell know explain give take get got use using need want like start open join buy sell apply try trust check see show find best
kya kaun kaunsa kaunsi konsa konsi kaise kaisa kaisi kab kahan kitna kitni kitne ye yeh yah wo woh vah wala wali wale is us in un iska iski uska uski ke ka ki ko se me mein mai main par pe tak aur ya bhi hi to toh na nahi nahin hai hain tha thi the ho hoga hogi hota hoti hua hui raha rahi rahe kar karna karu karun kare karo karke le lu lun lena liya li de do du dena diya koi ek do sab sabhi mera meri mere hamara apna apni apne tera aap aapka mujhe mujhko humko usne maine abhi aaj kal bahut achha accha acchi sahi theek naam sarkar sarkari government govt public private central state bharat indian india modi online digital instant loan credit debit pension savings saving insurance investment payment mutual trading gold bank banks money paisa paise cash
liye saath sath baad pehle pahle bina taraf
ha hi he hya hyacha mala maza majha majhi majhe amhi tumhi aahe ahet kay kasa kashi kase kuthe kiti kadhi ani kinva pan nako hava havi pahije sathi madhye var chi cha che la ne
friend friends dost mitra bhai behen brother sister wife husband patni pati biwi mother father mummy papa mom dad maa aai baba uncle aunty chacha mama cousin boss manager office company neighbour padosi roommate son daughter beta beti says said bola bol bolta bolte called calling call sent bheja lost stolen kho gone someone somebody koi message link video youtube instagram whatsapp telegram facebook group hello please sir madam okay ok`.split(/\s+/));

export type AskCtx = {
  today: string;
  /** Words no search may hold, such as a payee from their payments or the name of a goal. In small letters. */
  hidden?: (word: string) => boolean;
};

/** The name of something nobody here has heard of, or "". Only words right before what it is, and none that could be a person or a shop of theirs. */
function nameIn(text: string, hidden: (w: string) => boolean, asked: boolean): string {
  const name = (words: string[], fromEnd: boolean, sold = false) => {
    const out: string[] = [];
    // "Zentro Pay app": a plain word with a capital belongs to a name that has one.
    const held: string[] = [];
    let skipped = 0;
    for (const w of fromEnd ? [...words].reverse() : words) {
      const low = w.toLowerCase();
      const small = low !== 'pm' && (PLAIN.has(low) || /^\d+$/.test(low) || low.length < 3);
      if (small || (!out.length && isIdea(low))) { if (out.length || !fromEnd || ++skipped > 2) break; if (/^\p{Lu}/u.test(w)) held.unshift(w); continue; }
      if ((!sold && isPersonWord(low)) || hidden(low)) return '';
      out.push(w);
    }
    const said = fromEnd ? out.slice(0, 4).reverse() : out.slice(0, 4);
    return [...said, ...(/^\p{Lu}/u.test(said[0] ?? '') ? held : [])].join(' ');
  };
  for (const m of text.matchAll(CALLED)) { const n = name(m[1].trim().split(' '), false); if (n) return n; }
  for (const m of text.matchAll(NAMED)) {
    const before = m[1].trim().split(' ');
    // A fund is often called after its founders, and nobody has a friend's fund.
    const n = name(before, true, /^(?:fund|etf|nfo|ipo)$/i.test(m[2]));
    if (n && (asked || SCHEME.test(m[2]))) return `${n} ${m[2]}`;
    // "Bharat Bachat Bond" is made of plain words. Two of them with capitals, right before what it is, are a name.
    const big = before.slice(-3).filter((w) => /^\p{Lu}/u.test(w) && !isPersonWord(w.toLowerCase()) && !hidden(w.toLowerCase()));
    if (asked && big.length > 1 && /^\p{Lu}/u.test(m[2]) && big.at(-1) === before.at(-1)) return `${big.join(' ')} ${m[2]}`;
  }
  return '';
}

const NOW = /\b(?:today'?s?|aaj ?kal|aaj|aajcha|aajche|current|currently|latest|right now|these days|nowadays|abhi|now|this (?:year|month|quarter)|is saal|ya varshi|new rules?|naya (?:rule|niyam|kanoon)|naye (?:rules?|niyam)|navin niyam|recent\w*|chang(?:e|ed|es)|badal\w*|badla|announce\w*|launch\w*|started|202[6-9])\b/;
const FIGURE = /\b(?:rates?|prices?|bhaa?v|daam|kimm?at|keemat|dar|vyajdar|kitna (?:interest|byaa?j|percent|return|milta|milega|lagta|lagega|tax)|how much (?:interest|tax|return)|cost|charges?|fees?|kiti (?:vyaa?j|milt\w*|lagt\w*)|slabs?|percent)\b/;
const RULE = /\b(?:rules?|niyam|limit|maryada|allowed|eligib\w*|patrat?a?|qualif\w*|documents?|kagaz\w*|last date|due date|deadline|aakhri (?:date|tareekh)|kab tak|how long|penalty|penalties|jurmana|dand|fine|taxable|tax (?:lagta|lagega|lagto|free)|exempt\w*|charges?|fees?|apply|claim|milti|milta|milega|milegi|milte|percent|validity|time limit)\b/;
/** "Is it worth it", "how does it work", "is it safe": what people want to know about a thing with a name. */
const ABOUT = /\b(?:what|kya|kay|how|kais[aei]|kas[aei]|safe|real|worth|good|legit|sahi|the+k|thik|achh?[aei]|changl[aei]|fake|genuine|benefits?|fayd\w*|charges?|fees?|rate|interest|return|tell|batao|sang\w*|should|lena|join|apply|eligib\w*|details?|review|compare|better|vs|new|nay[ai]|scam)\b/;

const HOST: Partial<Record<string, string>> = { tax: 'incometax.gov.in', tds: 'incometax.gov.in', hra: 'incometax.gov.in', regime: 'incometax.gov.in', deduction: 'incometax.gov.in', upi: 'npci.org.in', autopay: 'npci.org.in', epf: 'epfindia.gov.in', nps: 'npstrust.org.in', ppf: 'nsiindia.gov.in', sip: 'amfiindia.com', mf: 'amfiindia.com',
  shares: 'sebi.gov.in', healthinsurance: 'policyholder.gov.in', lifeinsurance: 'policyholder.gov.in', terminsurance: 'policyholder.gov.in', insurance: 'policyholder.gov.in', train: 'irctc.co.in', recharge: 'trai.gov.in', fraud: 'cybercrime.gov.in', scheme: 'myscheme.gov.in' };
const siteOf = (r?: Ref) => (r ? new URL(r.source.url).hostname.replace(/^www\./, '') : undefined);
const unique = (words: string[]) => { const seen = new Set<string>(); return words.join(' ').split(' ').filter((w) => w && !seen.has(w.toLowerCase()) && seen.add(w.toLowerCase())); };

/** Whether the web is needed for a question, on top of the entries that were picked for it. */
export function askFor(heard: string, { refs, old }: Picked, { today, hidden = () => false }: AskCtx): Ask | undefined {
  const text = roman(heard.normalize('NFC')).replace(/[^\p{L}\p{M}\d+ ]/gu, ' ').replace(/\s+/g, ' ').trim();
  const low = text.toLowerCase();
  const found = ideasIn(heard);
  const things = THINGS.filter(([is]) => is.test(low)).map(([, name]) => name);
  const labels = [...found].filter(([x]) => PUBLIC[x]).sort((a, b) => a[1] - b[1]).map(([x]) => PUBLIC[x]);
  const subject = things.length > 0 || [...found.keys()].some((x) => PUBLIC[x] && !['charge', 'limit', 'claim', 'refund', 'cancel', 'failed', 'withdraw', 'scheme', 'fraud'].includes(x));
  const named = nameIn(text, hidden, ABOUT.test(low));
  const own = !named && isOwn(heard, found);
  const year = [today.slice(0, 4), ...(low.match(/\b20[2-9]\d\b/g) ?? [])].sort().at(-1)!;
  const now = NOW.test(low);
  const figure = found.has('rate') || found.has('price') || FIGURE.test(low);
  const banks = MINE.test(low) ? [] : (low.match(BANKS) ?? []).map((b) => b.toUpperCase());
  const where = [...found.keys()].map((x) => HOST[x]).find(Boolean) ?? siteOf(refs[0] ?? old[0]) ?? (['card', 'loan', 'emi', 'fd', 'rd', 'savingsaccount'].some((x) => found.has(x)) ? 'the bank\'s own website' : 'the official website');
  const made = (why: Ask['why'], ...words: string[]): Ask | undefined => {
    const query = unique(words).join(' ').slice(0, 110).trim();
    return asksMoney(query) ? { query, why, where, ...(why === 'named' && { name: named }) } : undefined;
  };
  if (own) return undefined;
  if (named) return made('named', named, ...labels.filter((x) => !named.toLowerCase().includes(x.toLowerCase())).slice(0, 2), 'official charges India', year);
  if (old.length) return made('old', old[0].search, year);
  const kind = things.some((x) => labels.some((l) => x.includes(l))) ? [] : labels;
  if (now && refs.length && !found.has('rate') && !found.has('price') && /\b(?:rules?|niyam|kanoon|chang(?:e|ed|es)|badal\w*|badla|latest|new|naya|naye)\b/.test(low)) return made('now', refs[0].search, 'latest', year);
  if (subject && (found.has('rate') || found.has('price') || (now && figure))) return made('now', ...banks, ...things, ...kind.slice(0, 3), found.has('price') || /\bprice|bha+v|cost\b/.test(low) ? 'price' : 'rate', 'today India', year);
  if (now && subject && RULE.test(low)) return made('now', ...banks, ...things, ...kind.slice(0, 3), 'rules latest India', year);
  // What no entry is about, and has a rule or a price, is asked for however the question is put.
  if (!refs.length && things.some((x) => !DAILY.has(x)) && !/\b\d{3,}\b/.test(low)) return made('rule', ...banks, ...things, ...kind.slice(0, 2), 'rules charges India', year);
  if (!refs.length && subject && (RULE.test(low) || figure)) return made('rule', ...banks, ...things, ...kind.slice(0, 3), 'rules India', year);
  if (!refs.length && now && /\b(?:rbi|sebi|npci|irdai|epfo|pfrda|budget|sarkar\w*|government|govt|income tax)\b/.test(low)) return made('now', ...(low.match(/\b(?:rbi|sebi|npci|irdai|epfo|pfrda)\b/g) ?? ['government']).map((x) => (x === 'government' ? x : x.toUpperCase())), ...things, ...labels.slice(0, 3), 'new rules money India', year);
  if (found.has('fraud') && ((!refs.length && now) || /\b(?:new|nay[aei]|navin|latest)\b(?: \S+){0,2} (?:scams?|fraud|thagi)\b/.test(low))) return made('rule', 'new cyber fraud warning advisory India', year);
  return undefined;
}

/** The question with the name taken out, from its first word to what it is: "Paisabazaar Gold membership". */
function without(text: string, name: string): string {
  const [first, kind] = [name.split(' ')[0], name.split(' ').at(-1)!];
  const from = text.indexOf(first);
  const to = text.indexOf(kind, from);
  return from < 0 || to < 0 ? text : `${text.slice(0, from)} ${text.slice(to)}`;
}

export type Known = { refs: Ref[]; ask?: Ask; /** What the model reads. */ text: string };
/** Everything prepared for one question, or undefined, which leaves the model as free as it was. */
export function knownFor(heard: string, ctx: AskCtx & { month?: MonthNow }): Known | undefined {
  const first = pick(heard, ctx.today, ctx.month);
  const ask = askFor(heard, first, ctx);
  // "Gold" in the name of a card says nothing about gold, so the entries are chosen by the rest of the question.
  const picked = ask?.name ? pick(without(roman(heard.normalize('NFC')), ask.name), ctx.today, ctx.month) : first;
  if (!picked.refs.length && !ask) return undefined;
  const look = ask ? `Changes: call web "${ask.query}". Nothing found: say what holds in general, no figure, that you couldn't check today's, and that ${ask.where} has it.` : '';
  const told = toldOf(picked.refs, MOST_TEXT - look.length - 1);
  return { refs: picked.refs, ...(ask && { ask }), text: [told, look].filter(Boolean).join('\n') };
}
