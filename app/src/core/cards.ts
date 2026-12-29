import { accountsNow, keptOf } from './accounts.ts';
import { bankOf, isCard } from './banks.ts';
import { rupees } from './format.ts';
import { placeFor, placeOf, type Kind } from './merchants.ts';
import { comesFirst } from './moneyNow.ts';
import { monthsOf } from './months.ts';
import type { Choices } from './repeats.ts';
import type { Spend, Told } from './types.ts';

/**
 * What a card gives back, and which of their own cards suits a shop. Only facts with a source are here, and a reward is
 * never a reason to spend: whoever shows this waits until they have decided to buy. Where it comes from is in docs/DATA.md.
 */

/** Where a rate counts: `online` and `shops` say it for all of them, `eat` for food and groceries, and `named` for the shops in `places`. */
export type Rate = {
  where: 'online' | 'shops' | 'eat' | 'named' | 'rest';
  percent: number;
  kinds?: Kind[];
  places?: string[];
  /** The most it gives back in a month, in rupees. */
  cap?: number;
  /** The smallest order it counts for. */
  least?: number;
};
export type CreditCard = {
  id: string; bank: string; name: string;
  rates: Rate[];
  source: string;
  /** Read somewhere else, because the bank's own page couldn't be read. */
  secondHand?: true;
  /** The day its terms were read. */
  checked: string;
};

const ONLINE: Kind[] = ['food_app', 'quick', 'online'];
/** Fuel, bills, rent, insurance, travel tickets and wallets are left out of every rate: most cards give nothing there. */
const EVERYDAY: Kind[] = [...ONLINE, 'eating_out', 'grocery', 'store', 'fun', 'cab'];
const rest = (percent: number): Rate => ({ where: 'rest', percent, kinds: EVERYDAY });
const CHECKED = '2026-12-29';

export const CARDS: CreditCard[] = [
  { id: 'sbi_cashback', bank: 'SBI Card', name: 'SBI Cashback', checked: CHECKED,
    source: 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/cashback-revised.pdf',
    rates: [{ where: 'online', percent: 5, kinds: ONLINE, cap: 2000 }, { where: 'shops', percent: 1, kinds: ['eating_out', 'grocery', 'store'], cap: 2000 }] },
  // 3% is without Prime, which we can't see. With it, it is up to 5%.
  { id: 'icici_amazon', bank: 'ICICI', name: 'Amazon Pay ICICI', checked: CHECKED,
    source: 'https://www.icici.bank.in/personal-banking/cards/credit-card/amazon-pay-credit-card',
    rates: [{ where: 'named', percent: 3, places: ['Amazon'] }, rest(1)] },
  // The bank's cap is 4,000 a quarter, so a third of it here.
  { id: 'axis_flipkart', bank: 'Axis', name: 'Flipkart Axis', checked: CHECKED,
    source: 'https://www.axis.bank.in/cards/credit-card/flipkart-axisbank-credit-card',
    rates: [{ where: 'named', percent: 7.5, places: ['Myntra'], cap: 1333 }, { where: 'named', percent: 5, places: ['Flipkart'], cap: 1333 }, { where: 'named', percent: 5, places: ['Cleartrip'], cap: 1333 }, { where: 'named', percent: 4, places: ['Swiggy', 'Uber', 'PVR INOX'] }, rest(1)] },
  { id: 'axis_ace', bank: 'Axis', name: 'Axis ACE', checked: CHECKED,
    source: 'https://www.axis.bank.in/cards/credit-card/axis-bank-ace-credit-card',
    rates: [{ where: 'named', percent: 4, places: ['Swiggy', 'Zomato', 'Ola'], cap: 500 }, rest(1.5)] },
  { id: 'axis_airtel', bank: 'Axis', name: 'Airtel Axis', checked: CHECKED,
    source: 'https://www.axis.bank.in/docs/default-source/default-document-library/terms-and-conditions-for-airtel-cbcc-cvp.pdf?sfvrsn=9deed8c1_5',
    rates: [{ where: 'named', percent: 10, places: ['Zomato'], cap: 200, least: 499 }, { where: 'named', percent: 10, places: ['Blinkit'], cap: 200, least: 499 }, rest(1)] },
  { id: 'hsbc_live', bank: 'HSBC', name: 'HSBC Live+', checked: CHECKED,
    source: 'https://www.hsbc.bank.in/credit-cards/products/live-plus',
    rates: [{ where: 'eat', percent: 10, kinds: ['eating_out', 'food_app', 'grocery'], cap: 1200 }, rest(1.5)] },
  { id: 'hdfc_millennia', bank: 'HDFC', name: 'HDFC Millennia', checked: CHECKED, secondHand: true,
    source: 'https://cardadvisor.in/articles/hdfc-millennia-credit-card-review-2026',
    rates: [{ where: 'named', percent: 5, places: ['Amazon', 'BookMyShow', 'Cult.fit', 'Flipkart', 'Myntra', 'Swiggy', 'Tata CLiQ', 'Uber', 'Zomato'], cap: 1000 }, rest(1)] },
  { id: 'hdfc_swiggy', bank: 'HDFC', name: 'Swiggy HDFC', checked: CHECKED, secondHand: true,
    source: 'https://cardadvisor.in/articles/swiggy-hdfc-bank-credit-card-review-2026',
    rates: [{ where: 'named', percent: 10, places: ['Swiggy', 'Swiggy Instamart', 'Swiggy Dineout'], cap: 1500, least: 249 }, rest(1)] },
];
/** Picked when their card isn't in the list, so it isn't asked again. */
export const OTHER_CARD = 'other';

/** Terms change without telling us, so what was read this long ago isn't shown. */
const GOOD_FOR = 90 * 86_400_000;
const fresh = (checked: string, now: Date) => +now - Date.parse(`${checked}T00:00:00`) <= GOOD_FOR;

/** The delivery apps' own fee on every order, with tax. The same at both since March 2026. */
export const PLATFORM_FEE = { each: 17.58, places: ['Swiggy', 'Zomato'], checked: CHECKED, source: 'https://www.businesstoday.in/technology/story/swiggy-hikes-platform-fee-to-rs-1758-per-order-follows-zomatos-recent-increase-522031-2026-03-24' } as const;
/** About what these orders paid in platform fees. Undefined when the fee we know is too old to repeat. */
export function platformFees(orders: Spend[], now: Date): number | undefined {
  const n = orders.filter((s) => (PLATFORM_FEE.places as readonly string[]).includes(placeFor(s)?.name ?? '')).length;
  return n && fresh(PLATFORM_FEE.checked, now) ? Math.round(n * PLATFORM_FEE.each) : undefined;
}

/** The cards of one bank we know the terms of. */
export const cardsOfBank = (account: string, now: Date) => CARDS.filter((k) => k.bank === bankOf(account) && fresh(k.checked, now));

/** What this needs of the ledger. `cards` is what they picked, by account. */
export type Wallet = { told?: Told[]; spends: Spend[]; choices?: Choices; cards?: Record<string, string> };

/** Which card an account is: what they picked, or else what the bank's messages call it. `OTHER_CARD` when it is one we don't know. */
export function cardIdOf(l: Wallet, account: string): string | undefined {
  return l.cards?.[account] ?? l.told?.find((t) => t.kind === 'name' && t.account === account)?.card;
}
export const cardOf = (l: Wallet, account: string, now: Date) => { const id = cardIdOf(l, account); return CARDS.find((k) => k.id === id && fresh(k.checked, now)); };
function wallet(l: Wallet, now: Date) {
  const accounts = new Set([...Object.keys(l.cards ?? {}), ...(l.told ?? []).flatMap((t) => (t.kind === 'name' ? [t.account] : []))]);
  return [...accounts].flatMap((account) => { const card = cardOf(l, account, now); return card ? [{ account, card }] : []; });
}

type At = { name?: string; kind?: Kind };
/** The best this card gives at a shop. */
export function rateAt(card: CreditCard, at: At, amount = Infinity): Rate | undefined {
  return card.rates.filter((r) => amount >= (r.least ?? 0) && ((at.name && r.places?.includes(at.name)) || (at.kind && r.kinds?.includes(at.kind))))
    .reduce<Rate | undefined>((a, b) => (a && a.percent >= b.percent ? a : b), undefined);
}
const inMonth = (s: Spend, day: Date) => { const d = new Date(s.at); return d.getMonth() === day.getMonth() && d.getFullYear() === day.getFullYear(); };
const backOf = (rows: Spend[], percent: number) => rows.reduce((n, s) => n + keptOf(s) * percent, 0) / 100;
/** What one rate has given back already in the month of `day`. */
const earned = (rows: Spend[], account: string, card: CreditCard, rate: Rate) => Math.min(rate.cap ?? Infinity, backOf(rows.filter((s) => s.account === account && rateAt(card, placeFor(s) ?? {}, keptOf(s)) === rate), rate.percent));
const boughtIn = (l: Wallet, day: Date, now: Date) => l.spends.filter((s) => s.source !== 'plan' && s.amount > 0 && inMonth(s, day) && Date.parse(s.at) <= +now);

/** Why no card should be named now. A month's interest on what is owed takes most of what any card gives back. */
export function cardsRest(l: Wallet, now: Date, amount = 0): 'overdue' | 'part_paid' | 'bank' | 'unknown' | undefined {
  const { cards, reading, uncertainCard, quiet, stale } = accountsNow(l.told ?? NOBODY_TOLD, l.spends, now);
  if (reading || uncertainCard) return 'unknown';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (cards.some((k) => k.bill && Date.parse(`${k.bill.due}T00:00:00`) < +today)) return 'overdue';
  if (cards.some((k) => k.bill && l.told?.some((t) => t.kind === 'bill' && t.due === k.bill!.due && bankOf(t.account) === bankOf(k.account) && (t.account === k.account || t.account.endsWith(' card')) && t.amount > k.bill!.left))) return 'part_paid';
  if (stale || quiet.length) return 'unknown';
  return comesFirst(amount, l, now) ? 'bank' : undefined;
}
const NOBODY_TOLD: Told[] = [];

export type CardPick = {
  id: string; name: string;
  /** "SBI Card 82". Its digits stay on the phone. */
  account: string; digits?: string;
  percent: number;
  /** Whole rupees for `amount`, inside what is left of the month's most. */
  back?: number;
  /** The most it gives in a month, and what is left of that. */
  cap?: number; left?: number;
  least?: number;
  why: Rate['where'];
  source: string; checked: string;
  /** For the model, in English and without the card's digits. */
  line: string;
};
const hostOf = (url: string) => url.replace(/^https?:\/\/(?:www\.)?([^/]+).*$/, '$1');
export const sourceOf = (card: Pick<CreditCard, 'source'>) => hostOf(card.source);
const BECAUSE: Record<Rate['where'], string> = { online: 'on online orders', shops: 'in shops', eat: 'on eating out, food apps and groceries', named: 'at this shop', rest: 'on everyday spends' };

/**
 * The one of their own cards that gives most back at a shop, or nothing: no card is known, none gives anything there, or
 * `cardsRest` says to leave cards out of it. Say it only once they have decided to buy.
 */
export function cardFor(l: Wallet, now: Date, { place, kind, amount }: { place?: string; kind?: Kind; amount?: number }): CardPick | undefined {
  const known = place ? placeOf(place) : undefined;
  const at: At = { name: known?.name ?? place, kind: known?.kind ?? kind };
  const mine = wallet(l, now);
  if (!mine.length || cardsRest(l, now, amount)) return undefined;
  const month = boughtIn(l, now, now);
  const best = mine.flatMap(({ account, card }) => {
    const rate = rateAt(card, at, amount);
    if (!rate) return [];
    const left = rate.cap === undefined ? undefined : Math.max(0, Math.floor(rate.cap - earned(month, account, card, rate)));
    const back = amount === undefined ? undefined : Math.floor(Math.min(left ?? Infinity, (amount * rate.percent) / 100));
    return left === 0 ? [] : [{ account, card, rate, left, back }];
  }).sort((a, b) => (b.back ?? 0) - (a.back ?? 0) || b.rate.percent - a.rate.percent)[0];
  if (!best) return undefined;
  const { account, card, rate, left, back } = best;
  const digits = account.match(/ (\d\d)$/)?.[1];
  const line = [
    `Of their own cards, ${card.name} gives most back${at.name ? ` at ${at.name}` : ''}: ${rate.percent}% ${BECAUSE[rate.where]}`,
    back === undefined ? '' : `, about ${rupees(back)} on ${rupees(amount!)}`,
    rate.cap === undefined ? '' : `, at most ${rupees(rate.cap)} a month`,
    rate.least && amount === undefined ? `, on orders from ${rupees(rate.least)}` : '',
    `. From ${sourceOf(card)}${card.secondHand ? ', which is not the bank' : ''}, checked on ${card.checked}. Only for something they have already decided to buy, never as a reason to buy.`,
  ].join('');
  return {
    id: card.id, name: card.name, account, ...(digits && { digits }), percent: rate.percent, ...(back !== undefined && { back }),
    ...(rate.cap !== undefined && { cap: rate.cap, left }), ...(rate.least && { least: rate.least }), why: rate.where, source: card.source, checked: card.checked, line,
  };
}

/** Until here a month is too young to show a habit. */
const YOUNG = 10;
/** Less than this a month isn't worth changing a habit for. */
const WORTH = 50;
export type CardWay = { account: string; card: CreditCard; rate: Rate; /** The shops that got most of it. */ places: string[]; /** What was paid another way in the month of `at`. */ missed: number; saves: number; at: Date };

/**
 * What one card would have given back had they used it where it gives most. Only payments we know went another way are
 * counted. The leaner of the last whole month and this one speaks, so that one big purchase isn't promised every month.
 */
export function cardWay(l: Wallet, now: Date): CardWay | undefined {
  const mine = wallet(l, now);
  if (!mine.length || cardsRest(l, now)) return undefined;
  const last = monthsOf(l.spends, now)[1];
  const months = [...(now.getDate() > YOUNG ? [now] : []), ...(last?.whole ? [last.at] : [])];
  if (!months.length) return undefined;
  const rowsOf = new Map(months.map((m) => [m, boughtIn(l, m, now)]));
  const all = mine.flatMap(({ account, card }) => card.rates.filter((r) => r.where !== 'rest' && r.where !== 'shops').map((rate) => months.map((at): CardWay => {
    const rows = rowsOf.get(at)!;
    const missed = rows.flatMap((s) => {
      if (s.account === account || !(s.account || s.source === 'upi_lite')) return [];
      const place = placeFor(s) ?? {};
      if (rateAt(card, place, keptOf(s)) !== rate) return [];
      const other = s.account && isCard(s.account) ? mine.find((x) => x.account === s.account)?.card : undefined;
      // What a card we can't name gives back isn't known, so nothing is claimed about it.
      if (s.account && isCard(s.account) && !other) return [];
      const got = (other && rateAt(other, place, keptOf(s))?.percent) ?? 0;
      return got < rate.percent ? [{ s, got }] : [];
    });
    const had = earned(rows, account, card, rate);
    const more = Math.min(rate.cap ?? Infinity, had + backOf(missed.map((x) => x.s), rate.percent)) - had - missed.reduce((n, x) => n + (keptOf(x.s) * x.got) / 100, 0);
    const paid = new Map<string, number>();
    for (const { s } of missed) { const name = placeFor(s)!.name; paid.set(name, (paid.get(name) ?? 0) + keptOf(s)); }
    return { account, card, rate, at, missed: missed.reduce((n, x) => n + keptOf(x.s), 0), saves: Math.floor(more / 10) * 10, places: [...paid].sort((a, b) => b[1] - a[1]).map(([name]) => name) };
  }).reduce((a, b) => (b.saves < a.saves ? b : a)))).sort((a, b) => b.saves - a.saves)[0];
  return all && all.saves >= WORTH ? all : undefined;
}

/** Where they shop, and what one card gives back there: a line for each rate they would use, best first. */
export function givesBack(card: CreditCard, spends: Spend[], now: Date): { rate: Rate; places: string[] }[] {
  const paid = new Map<Rate, Map<string, number>>();
  for (const s of spends) {
    if (s.source === 'plan' || s.amount <= 0 || Date.parse(s.at) > +now || +now - Date.parse(s.at) > GOOD_FOR) continue;
    const place = placeFor(s);
    const rate = place && rateAt(card, place);
    if (!rate) continue;
    const names = paid.get(rate) ?? new Map<string, number>();
    names.set(place.name, (names.get(place.name) ?? 0) + s.amount);
    paid.set(rate, names);
  }
  return card.rates.flatMap((rate) => { const names = paid.get(rate); return names ? [{ rate, places: [...names].sort((a, b) => b[1] - a[1]).map(([name]) => name) }] : []; });
}
