import { bankOf, isCard } from '../core/banks.ts';
import { billFor, hasTime, isGateway, isNameless, isPharmacy, toldOf, wayOf, writtenAs, type BillFor, type Teller } from '../core/details.ts';
import { clock, monthName, rupees, shortDate } from '../core/format.ts';
import { placeFor, type Kind } from '../core/merchants.ts';
import type { Payment } from '../core/money.ts';
import { shownName } from '../core/payeeName.ts';
import { plain } from '../core/subscriptions.ts';
import type { Category, CategoryIcon, Lang, Spend, Way } from '../core/types.ts';
import { itemWords } from './items.ts';
import { knowCopy } from './know.ts';
import { payeeName } from './payee.ts';
import { screenCopy } from './screens.ts';
import { whereCopy } from './where.ts';
import { categoryWords } from './words.ts';
import { inEvery } from './every.ts';

/** What a payment says about itself: the small line of a row, and the list on its own page. */
const en = {
  /** Its name when the bank named nobody. */
  title: {
    upi: 'UPI payment', upi_lite: 'UPI Lite payment', debit: 'Card payment', credit: 'Card payment', netbanking: 'Net banking payment', autopay: 'Automatic payment',
    cash: 'Cash from an ATM', wallet: 'Wallet payment', transfer: 'Bank transfer',
  } as Record<Way, string>,
  payment: 'Bank payment',
  way: { upi: 'UPI', upi_lite: 'UPI Lite', debit: 'Debit card', credit: 'Credit card', netbanking: 'Net banking', autopay: 'Autopay', cash: 'Cash machine', wallet: 'Wallet', transfer: 'Bank transfer' } as Record<Way, string>,
  /** The kind of place, only where the picture of its budget doesn't say it. */
  kind: { food_app: 'Food app', eating_out: 'Eating out', quick: 'Quick delivery', grocery: 'Groceries', online: 'Online shop', store: 'Shop', cab: 'Cab', travel: 'Travel', fuel: 'Fuel', health: 'Health', subscription: 'Subscription', loan: 'Loan', insurance: 'Insurance', invest: 'Investment' } as Partial<Record<Kind, string>>,
  pharmacy: 'Pharmacy',
  bill: { power: 'Electricity', gas: 'Gas', water: 'Water', internet: 'Internet', tv: 'TV', phone: 'Phone and internet' } as Record<BillFor, string>,
  card: (bank: string) => `${bank} card`, creditCard: (bank: string) => `${bank} credit card`, debitCard: (bank: string) => `${bank} debit card`, account: (bank: string) => `${bank} account`,
  through: (x: string) => `through ${x}`, toId: (x: string) => `to a ${x} ID`, inApp: (x: string) => `in ${x}`,
  label: { with: 'Paid with', from: 'From', how: 'How', bought: 'Bought', order: 'Order', where: 'Where', called: 'Bank calls it', told: 'Told by', ref: 'Reference' },
  bank: (name: string, by: string) => (name ? `${name}’s ${by}` : `A bank’s ${by}`),
  by: { text: 'text', mail: 'email', both: 'text and email' },
  told: { statement: 'your statement', receipt: 'your receipt', upi_lite: 'your UPI Lite history', you: 'you' } as Record<Exclude<Teller, 'text' | 'mail'>, string>,
  /** Their part of a payment they split, short enough for a row. */
  split: (paid: number, people: number) => knowCopy['en-IN'].part(paid, people),
  /** Which payment to this place it is in its month, and what all of them come to. */
  again: (n: number, of: number, month: string, total: number, person: boolean) => {
    const nth = `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
    return `${n === of ? `${nth} time` : `${nth} of ${of} times`} ${person ? '' : 'here '}in ${month}, ${rupees(total)} together`;
  },
};
export type DetailsCopy = typeof en;

const hi: DetailsCopy = {
  title: {
    upi: 'UPI पेमेंट', upi_lite: 'UPI Lite पेमेंट', debit: 'कार्ड से पेमेंट', credit: 'कार्ड से पेमेंट', netbanking: 'नेट बैंकिंग से पेमेंट', autopay: 'अपने आप कटा पेमेंट',
    cash: 'ATM से नकद', wallet: 'वॉलेट से पेमेंट', transfer: 'बैंक ट्रांसफ़र',
  },
  payment: 'बैंक से पेमेंट',
  way: { upi: 'UPI', upi_lite: 'UPI Lite', debit: 'डेबिट कार्ड', credit: 'क्रेडिट कार्ड', netbanking: 'नेट बैंकिंग', autopay: 'ऑटोपे', cash: 'कैश मशीन', wallet: 'वॉलेट', transfer: 'बैंक ट्रांसफ़र' },
  kind: { food_app: 'फ़ूड ऐप', eating_out: 'बाहर खाना', quick: 'झटपट डिलीवरी', grocery: 'किराना', online: 'ऑनलाइन दुकान', store: 'दुकान', cab: 'कैब', travel: 'सफ़र', fuel: 'पेट्रोल', health: 'सेहत', subscription: 'सब्सक्रिप्शन', loan: 'लोन', insurance: 'बीमा', invest: 'निवेश' },
  pharmacy: 'दवा की दुकान',
  bill: { power: 'बिजली', gas: 'गैस', water: 'पानी', internet: 'इंटरनेट', tv: 'टीवी', phone: 'फ़ोन और इंटरनेट' },
  card: (bank) => `${bank} कार्ड`, creditCard: (bank) => `${bank} क्रेडिट कार्ड`, debitCard: (bank) => `${bank} डेबिट कार्ड`, account: (bank) => `${bank} खाता`,
  through: (x) => `${x} के ज़रिए`, toId: (x) => `${x} ID पर`, inApp: (x) => `${x} ऐप में`,
  label: { with: 'किससे दिया', from: 'कहाँ से', how: 'कैसे', bought: 'क्या लिया', order: 'ऑर्डर', where: 'कहाँ', called: 'बैंक में नाम', told: 'किसने बताया', ref: 'रेफ़रेंस' },
  bank: (name, by) => (name ? `${name} का ${by}` : `बैंक का ${by}`),
  by: { text: 'मैसेज', mail: 'ईमेल', both: 'मैसेज और ईमेल' },
  told: { statement: 'आपका स्टेटमेंट', receipt: 'आपकी रसीद', upi_lite: 'आपकी UPI Lite हिस्ट्री', you: 'आपने' },
  split: (paid) => `${rupees(paid)} में आपका हिस्सा`,
  again: (n, of, month, total, person) => `${month} में ${person ? '' : 'यहाँ '}${n === of ? `${n} बार` : `${of} में से ${n} नंबर का पेमेंट`}, कुल ${rupees(total)}`,
};

const mr: DetailsCopy = {
  title: {
    upi: 'UPI पेमेंट', upi_lite: 'UPI Lite पेमेंट', debit: 'कार्डने पेमेंट', credit: 'कार्डने पेमेंट', netbanking: 'नेट बँकिंगने पेमेंट', autopay: 'आपोआप गेलेलं पेमेंट',
    cash: 'ATM मधून रोख', wallet: 'वॉलेटमधून पेमेंट', transfer: 'बँक ट्रान्सफर',
  },
  payment: 'बँकेतून पेमेंट',
  way: { upi: 'UPI', upi_lite: 'UPI Lite', debit: 'डेबिट कार्ड', credit: 'क्रेडिट कार्ड', netbanking: 'नेट बँकिंग', autopay: 'ऑटोपे', cash: 'कॅश मशीन', wallet: 'वॉलेट', transfer: 'बँक ट्रान्सफर' },
  kind: { food_app: 'फूड ॲप', eating_out: 'बाहेर खाणं', quick: 'झटपट डिलिव्हरी', grocery: 'किराणा', online: 'ऑनलाइन दुकान', store: 'दुकान', cab: 'कॅब', travel: 'प्रवास', fuel: 'पेट्रोल', health: 'आरोग्य', subscription: 'सबस्क्रिप्शन', loan: 'कर्ज', insurance: 'विमा', invest: 'गुंतवणूक' },
  pharmacy: 'औषधांचं दुकान',
  bill: { power: 'वीज', gas: 'गॅस', water: 'पाणी', internet: 'इंटरनेट', tv: 'टीव्ही', phone: 'फोन आणि इंटरनेट' },
  card: (bank) => `${bank} कार्ड`, creditCard: (bank) => `${bank} क्रेडिट कार्ड`, debitCard: (bank) => `${bank} डेबिट कार्ड`, account: (bank) => `${bank} खातं`,
  through: (x) => `${x} मार्फत`, toId: (x) => `${x} ID वर`, inApp: (x) => `${x} ॲपमध्ये`,
  label: { with: 'कशातून दिले', from: 'कुठून', how: 'कसे', bought: 'काय घेतलं', order: 'ऑर्डर', where: 'कुठे', called: 'बँकेत नाव', told: 'कोणी सांगितलं', ref: 'रेफरन्स' },
  bank: (name, by) => (name ? `${name} चा ${by}` : `बँकेचा ${by}`),
  by: { text: 'मेसेज', mail: 'ईमेल', both: 'मेसेज आणि ईमेल' },
  told: { statement: 'तुमचं स्टेटमेंट', receipt: 'तुमची पावती', upi_lite: 'तुमची UPI Lite हिस्ट्री', you: 'तुम्ही' },
  split: (paid) => `${rupees(paid)} मध्ये तुमचा वाटा`,
  again: (n, of, month, total, person) => `${month}मध्ये ${person ? '' : 'इथे '}${n === of ? `${n} वेळा` : `${of} पैकी ${n} नंबरचं पेमेंट`}, एकूण ${rupees(total)}`,
};

export const detailsCopy = inEvery<DetailsCopy>('detailsCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });

/** "SBI Card" is a card's name already. */
const named = (bank: string, words: (bank: string) => string) => (/card$/i.test(bank) ? bank : words(bank));

/** The name of one payment. When the bank named nobody, it says what kind of payment it was. */
export function titleOf(s: Spend, lang: Lang, budget?: Pick<Category, 'id' | 'name'>): string {
  if (s.source === 'plan') return s.merchant;
  const name = placeFor(s)?.name ?? s.merchant;
  if (!isNameless(name)) return payeeName(name, lang);
  const [say, way] = [detailsCopy[lang], wayOf(s)];
  if (s.item && !isNameless(s.item)) return itemWords(lang, s.item);
  if (way) return say.title[way];
  // They said an amount and what it is for, and no more.
  if (budget) return categoryWords(lang, budget).name;
  return s.account ? say.payment : payeeName('Unknown payee', lang);
}

const LONG = 24;
/** Whole words only, since a row has one short line. */
function short(x: string): string {
  if (x.length <= LONG) return x;
  const cut = x.slice(0, LONG).replace(/\s+\S*$/, '').replace(/[\s,&-]+$/, '');
  return cut ? `${cut}…` : x;
}

/** What the picture of a budget already says. */
const PICTURED: Partial<Record<CategoryIcon, Kind[]>> = { groceries: ['grocery'], shopping: ['store'], travel: ['travel'] };
/** What kind of place it is, unless the picture or the title has said it. */
function kindWord(s: Spend, lang: Lang, title: string, category?: Pick<Category, 'icon'>): string | undefined {
  const place = placeFor(s);
  if (!place) return undefined;
  const say = detailsCopy[lang];
  const { kind, name } = place;
  const bill = kind === 'bills' ? billFor(name) : undefined;
  // Without a budget the picture is of the kind itself: a cross for health, a page for a bill.
  const pictured = category ? PICTURED[category.icon]?.includes(kind) : ['grocery', 'store', 'travel', 'health'].includes(kind);
  const word = bill ? say.bill[bill] : kind === 'health' && isPharmacy(s.merchant) ? say.pharmacy : pictured ? undefined : say.kind[kind];
  return word && ` ${plain(title)} `.includes(` ${plain(word)} `) ? undefined : word;
}

/** `back` is money that came back, which is written in green. */
export type RowFact = { text: string; back?: true };
/** The small line of a row, the most useful first, because a narrow phone shows only as many as fit. `inAccount` is for a page about the account it left. */
export function rowFacts(s: Spend, lang: Lang, { category, withDate, whole, inAccount }: { category?: Pick<Category, 'id' | 'name' | 'icon'>; withDate?: boolean; whole?: boolean; inAccount?: boolean } = {}): RowFact[] {
  const d = new Date(s.at);
  const date = withDate ? shortDate(d, lang) : undefined;
  const say = detailsCopy[lang];
  if (s.source === 'plan') return [date, screenCopy[lang].spend.from.plan].flatMap((text) => (text ? [{ text }] : []));
  const title = titleOf(s, lang, category);
  const nobody = isNameless(placeFor(s)?.name ?? s.merchant);
  const item = s.item && itemWords(lang, s.item);
  const what = (item && item !== title ? short(item) : undefined) ?? kindWord(s, lang, title, category);
  const way = wayOf(s);
  const card = s.account && isCard(s.account) ? named(bankOf(s.account), say.card) : undefined;
  // Nearly everything is paid by UPI, so that is said only when there is nothing better to say.
  const how = nobody ? (inAccount ? undefined : card ?? (s.account && bankOf(s.account)))
    : way === 'credit' || card ? (inAccount ? undefined : card ?? say.way.credit)
    : way && way !== 'cash' && (!what || !['upi', 'upi_lite', 'debit'].includes(way)) ? say.way[way] : undefined;
  const split = s.shared && s.shared.people > 1 ? (whole ? knowCopy[lang].partIs(s.amount) : say.split(s.shared.paid, s.shared.people)) : undefined;
  const facts: (RowFact | undefined | false)[] = [
    !!s.refunded && { text: whereCopy[lang].back(s.refunded.amount), back: true },
    split !== undefined && { text: split },
    ...[what, date, how, way === 'cash' ? s.where : undefined, hasTime(s) ? clock(d, lang) : undefined].map((text) => !!text && { text }),
  ];
  return facts.filter((x) => !!x);
}

export type DetailRow = { key: keyof DetailsCopy['label']; label: string; value: string };
/** All that is known about one payment, for its own page. What the title says already isn't said again. */
export function detailRows(s: Payment, lang: Lang, budget?: Pick<Category, 'id' | 'name'>): DetailRow[] {
  if (s.source === 'plan') return [];
  const say = detailsCopy[lang];
  const title = titleOf(s, lang, budget);
  const way = wayOf(s);
  const bank = s.account && bankOf(s.account);
  const digits = s.account?.match(/ (\d\d)$/)?.[1];
  const paid = !s.account || !bank ? (way === 'credit' || way === 'debit' ? say.way[way] : undefined)
    : isCard(s.account) ? `${named(bank, say.creditCard)}${digits ? ` ••${digits}` : ''}` : way === 'debit' ? say.debitCard(bank) : say.account(bank);
  const via = s.via && (isGateway(s.via) || way !== 'upi' ? say.through(s.via) : say.toId(s.via));
  // "Debit card" is in the row above, and a machine in the title.
  const word = way && !['debit', 'credit', 'cash'].includes(way) && (say.title[way] !== title || via || s.app) ? say.way[way] : undefined;
  const how = [word, s.app && say.inApp(s.app), via].filter(Boolean).join(', ');
  const item = s.item && itemWords(lang, s.item);
  const place = placeFor(s);
  // The person or AI can have given it a better name than the bank's.
  const called = s.written ?? (place?.kind === 'person' ? undefined : writtenAs(s.merchant, place?.name ?? s.merchant, !!s.place));
  const tellers = toldOf(s);
  const banks = tellers.includes('text') ? (tellers.includes('mail') ? say.by.both : say.by.text) : tellers.includes('mail') ? say.by.mail : undefined;
  const told = [banks && say.bank(bank ?? '', banks), ...tellers.flatMap((t) => (t === 'text' || t === 'mail' ? [] : [say.told[t]]))].filter(Boolean).join(', ');
  const rows: [DetailRow['key'], string | undefined][] = [
    [way === 'cash' ? 'from' : 'with', paid], ['how', how && how[0].toUpperCase() + how.slice(1)], ['bought', item !== title ? item : undefined], ['order', s.orderId], ['where', s.where],
    ['called', called && shownName(called) !== title ? shownName(called) : undefined], ['told', told && told[0].toUpperCase() + told.slice(1)], ['ref', s.ref],
  ];
  return rows.flatMap(([key, value]) => (value ? [{ key, label: say.label[key], value }] : []));
}
export type Again = { nth: number; of: number; total: number };
/** "4th time here in December, ₹1,240 together". Nothing for a first and only payment. */
export const againLine = (s: Spend, a: Again, lang: Lang): string | undefined =>
  a.of > 1 ? detailsCopy[lang].again(a.nth, a.of, monthName(new Date(s.at), lang), a.total, ['person', 'cash'].includes(placeFor(s)?.kind ?? '')) : undefined;
