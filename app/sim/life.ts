import type { Message } from '../src/core/bankMessages.ts';
import type { First } from '../src/core/langs.ts';
import * as say from './messages.ts';
import type { Account, Text } from './messages.ts';
import { randomFrom, type Random } from './random.ts';
import { budgetOf, shopCalled, type Part } from './shops.ts';

/** Navratri, Diwali and Christmas are inside these 90 days. */
export const FIRST = '2026-09-28';
export const DAYS = 90;
/** Most have had the app since this day. The first read looks back over everything before it. */
export const JOINED = 35;

/** One payment as it really happened. */
export type Paid = {
  id: string;
  at: number;
  /** What left them, in rupees and paise. */
  paid: number;
  /** What it cost them in the end: refunds taken off, and only their part. */
  mine: number;
  /** Who was paid, as the person would say it. */
  place: string;
  /** Whether the message says who was paid. "q48120331@ybl" doesn't. */
  named: boolean;
  part: Part;
  budget: string;
  /** How the app can come to know of it. Nobody can see cash that was never mentioned. */
  seen: 'message' | 'lite' | 'told' | 'never';
  by: 'upi' | 'card' | 'debit' | 'auto' | 'standing' | 'atm' | 'lite' | 'cash';
  ref?: string;
  refunded?: number;
  returned?: Message;
  /** Each time money came back for it. `refunded` is their sum. */
  backs?: { amount: number; message: Message }[];
  /** The bank account or card it left. */
  from: Account;
  order?: { item: string; message: Message };
  people?: number;
  messages: Message[];
};
/** Money that only moved, or never left. */
export type Moved = { at: number; amount: number; why: string; messages: Message[]; /** Who had it for a while, when it came back by itself. */ place?: string; /** Kept as a row that no total counts. */ apart?: Apart };
export type Apart = 'invest' | 'loan' | 'insurance';
/** What an account's own books say, to check a balance against. A card starts at its limit. */
export type Entry = { at: number; account: string; change: number };
/** A card's bill as it was sent, and what was paid towards it. */
export type Bill = { at: number; card: Account; amount: number; due: number; paid: { at: number; amount: number }[] };
/** Something an insight has to find between two days, with the numbers its words must hold. */
export type Plant = { kind: string; about: string; from: number; to: number; facts: Record<string, string | number> };
export const accountKey = (a: Account) => `${a.bank} ${a.no}`;

/** What the person does in the app. */
export type Act = { at: number } & (
  | { do: 'tell'; said: string; of: Paid }
  | { do: 'buy'; item: string; of: Paid }
  | { do: 'share'; of: Paid; people: number }
  | { do: 'move'; place: string; to: string }
  | { do: 'one'; of: Paid; to: string }
  | { do: 'resize'; budget: string; by: number }
  | { do: 'lite' | 'statement'; from: number; to: number }
  | { do: 'goal'; name: string; target: number; days: number }
);

export type Person = {
  main: Account; credit?: Account;
  who: string; lang: First; pay?: number; payday?: number; rent?: number;
  inbox: Message[]; paid: Paid[]; moved: Moved[]; acts: Act[]; people: string[];
  /** They never let the app read their email. */
  textsOnly?: true;
  accounts: Account[]; joined: number; books: Entry[]; bills: Bill[]; plants: Plant[];
};

type How = 'upi' | 'card' | 'debit' | 'auto' | 'lite' | 'cash';
type More = { exact?: number; order?: string; back?: number | 'all'; /** Which card or account, when it isn't the usual one. */ from?: Account; /** What a card abroad was charged in. */ foreign?: { code: string; amount: number }; minute?: number };

/** Writes one person's days: each thing that happens leaves the truth, and the messages a phone would get about it. */
export class Life {
  readonly r: Random;
  readonly inbox: Message[] = [];
  readonly paid: Paid[] = [];
  readonly moved: Moved[] = [];
  readonly acts: Act[] = [];
  readonly people = new Set<string>();
  /** What moved in each account, and the messages that wait for the balance it left. */
  private readonly books: (Entry & { slip?: say.Paid })[] = [];
  private readonly drafts: { messages: Message[]; write: () => string }[] = [];
  readonly bills: Bill[] = [];
  readonly plants: Plant[] = [];
  private n = 0;
  readonly who: string;
  readonly main: Account;
  readonly credit?: Account;
  /** Investments, loans and insurance are told from spending. Off until the app's rules for them are ready. */
  finance = false;
  readonly joined: number;
  readonly others: Account[];
  constructor(who: string, main: Account, credit?: Account, others: Account[] = [], joined = JOINED) {
    this.others = others;
    this.joined = joined;
    this.r = randomFrom(who);
    this.who = who;
    this.main = main;
    this.credit = credit;
  }

  at(day: number, hour: number, minute = this.r.whole(0, 59)): Date {
    const d = new Date(`${FIRST}T00:00:00`);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, hour, minute, this.r.whole(1, 58), this.r.whole(0, 999));
  }
  ref() { return `6${this.r.digits(11)}`; }

  /** Most messages come within a minute, and a few come hours late. Now and then the phone company sends one twice. */
  send(at: Date | number, { from, text }: { from: string; text: string | (() => string) }, late = true): Message {
    const { r } = this;
    const arrives = +at + r.whole(2, 50) * 1000 + r.whole(0, 999) + (late && r.chance(0.03) ? r.whole(25, 200) * 60_000 : 0);
    const m: Message = { rowId: '', from, text: '', at: arrives };
    const messages = [m];
    if (late && r.chance(0.02)) messages.push({ ...m, at: arrives + r.whole(20, 200) * 1000 });
    this.inbox.push(...messages);
    this.drafts.push({ messages, write: typeof text === 'string' ? () => text : text });
    return m;
  }
  /** The wording can wait, because a balance is known only when everything before it is. */
  bank(at: Date | number, a: Account, text: string | (() => string)) { return this.send(at, { from: say.sender(a.bank, this.r), text }); }

  add(p: Omit<Paid, 'id' | 'mine' | 'budget' | 'messages' | 'from'> & { from?: Account }, messages: Message[]): Paid {
    const e: Paid = { from: this.main, ...p, id: `${this.who}-${++this.n}`, budget: budgetOf(p.part), mine: Math.round(p.paid), messages };
    this.paid.push(e);
    return e;
  }
  slip(at: Date, amount: number, to: string, vpa: string, ref: string, a = this.main, change = -amount): say.Paid {
    const slip: say.Paid = { at, amount, to, vpa, ref, balance: 0 };
    this.books.push({ at: +at, account: accountKey(a), change, slip });
    return slip;
  }

  pay(day: number, hour: number, name: string, usual: number, how: How, more: More = {}): Paid {
    const { r } = this;
    const s = shopCalled(name);
    const at = this.at(day, hour, more.minute);
    const online = ['Swiggy', 'Zomato', 'Blinkit', 'Zepto', 'BigBasket', 'Uber', 'Ola', 'Swiggy Instamart'].includes(name);
    const amount = more.exact ?? r.near(usual) + (online && how !== 'lite' && r.chance(0.35) ? r.whole(1, 99) / 100 : 0);
    const base = { at: +at, paid: amount, place: name, part: s.part };
    if (how === 'cash') return this.add({ ...base, named: true, seen: 'never', by: how }, []);
    if (how === 'lite') return this.add({ ...base, named: true, seen: 'lite', by: how }, []);
    const byCard = how === 'card' && this.credit;
    const a = more.from ?? (byCard ? this.credit! : this.main);
    const to = how === 'card' || how === 'debit' ? r.pick(s.card) : r.pick(s.upi);
    const ref = this.ref();
    const p = this.slip(at, amount, to, s.vpa, ref, a);
    p.foreign = more.foreign;
    // The first try fails now and then, and they pay again.
    if (how === 'upi' && r.chance(0.02)) {
      const before = new Date(+at - r.whole(2, 6) * 60_000);
      const ref = this.ref();
      this.moved.push({ at: +before, amount, why: 'failed', messages: [this.bank(before, a, () => say.failed({ ...p, at: before, ref }, a.bank))] });
    } else if (how === 'upi' && r.chance(0.02)) this.bounce(new Date(+at - r.whole(4, 15) * 60_000), amount, to, s.vpa, false, name);
    const text = () => how === 'auto' ? say.autopay(a, p) : how === 'debit' ? say.debitCard(a, p) : byCard ? say.creditCard(a, p) : say.upi(a, p, false);
    const byAddress = how === 'upi' && say.BY_ADDRESS.includes(a.bank);
    const e = this.add({ ...base, from: a, named: !(how === 'upi' && a.bank === 'UNION') && (!byAddress || !/^(q|paytmqr)\d/.test(s.vpa)), seen: 'message', by: how, ref: how === 'upi' || how === 'auto' ? ref : undefined }, [this.bank(at, a, text)]);
    if (more.order) this.shopSays(e, more.order);
    if (more.back) this.giveBack(e, more.back === 'all' ? amount : more.back, a, to, s.vpa);
    return e;
  }

  /** Money that left and came back by itself under the same number. */
  bounce(at: Date, amount: number, to: string, vpa: string, person: boolean, place = to) {
    const p = this.slip(at, amount, to, vpa, this.ref());
    const back = new Date(+at + (this.r.chance(0.6) ? this.r.whole(1, 3) * 60_000 : this.r.whole(8, 60) * 3_600_000));
    this.slip(back, amount, to, vpa, p.ref, this.main, amount);
    this.moved.push({ at: +at, amount, why: 'reversed', place, messages: [this.bank(at, this.main, () => say.upi(this.main, p, person)), this.bank(back, this.main, () => say.reversed(this.main, { ...p, at: back }))] });
  }

  private shopSays(e: Paid, item: string) {
    const rs = `Rs.${Math.round(e.paid).toLocaleString('en-IN')}`;
    const from = `VM-${({ Amazon: 'AMAZON', Flipkart: 'FLPKRT', Myntra: 'MYNTRA', Zomato: 'ZOMATO', Swiggy: 'SWIGGY', BookMyShow: 'BMSHOW', Jio: 'JIOPAY', Airtel: 'AIRTEL', BESCOM: 'BESCOM', Mahavitaran: 'MSEDCL' } as Record<string, string>)[e.place] ?? 'ORDERS'}-S`;
    const bill = e.part === 'bills';
    const message = this.send(e.at + 60_000, { from, text: bill
      ? this.r.pick([`Payment of ${rs} received for your ${e.place} ${item}. Txn ID ${this.r.digits(10)}. Thank you.`, `Recharge successful! ${rs} received for ${item}. Validity 28 days. Thank you for choosing ${e.place}.`])
      : `Your ${e.place} order for ${item} worth ${rs} has been placed. Track at https://example.com/o` });
    if (!bill) e.order = { message, item };
    if (!bill && this.r.chance(0.6)) this.send(e.at + this.r.whole(20, 70) * 3_600_000, { from, text: `Delivered: Your ${e.place} package with "${item}" was delivered. Rate it at https://example.com/r` });
  }

  giveBack(e: Paid, amount: number, a: Account, to: string, vpa: string, days = this.r.whole(3, 9)) {
    const at = new Date(e.at + days * 86_400_000);
    e.refunded = (e.refunded ?? 0) + amount;
    e.mine = Math.round(e.paid) - Math.round(e.refunded);
    const from = `VM-${e.place.toUpperCase().slice(0, 6)}-S`;
    this.send(+at - 86_400_000, { from, text: `Refund of Rs.${say.comma(amount)} for your ${e.place} order has been initiated and will be credited in 2-3 working days.` });
    const p = this.slip(at, amount, to, vpa, this.ref(), a, amount);
    e.returned = this.bank(at, a, () => say.refund(a, p, e.by === 'card'));
    (e.backs ??= []).push({ amount, message: e.returned });
  }

  person(day: number, hour: number, name: string, amount: number, a = this.main): Paid {
    this.people.add(name);
    const at = this.at(day, hour);
    const vpa = `${name.toLowerCase().replace(/[^a-z]+/g, '.')}${this.r.whole(1, 99)}@${this.r.pick(['okaxis', 'ybl', 'oksbi', 'okicici'])}`;
    if (this.r.chance(0.03)) this.bounce(new Date(+at - 9 * 60_000), amount, name, vpa, true);
    const p = this.slip(at, amount, name, vpa, this.ref(), a);
    return this.add({ at: +at, from: a, paid: amount, place: name, part: 'people', named: a.bank !== 'UNION', seen: 'message', by: 'upi', ref: p.ref }, [this.bank(at, a, () => say.upi(a, p, true))]);
  }
  /** Money from somebody, which is neither pay nor a payment. */
  from(day: number, hour: number, name: string, amount: number) {
    this.people.add(name);
    const at = this.at(day, hour);
    const p = this.slip(at, amount, name, `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@okaxis`, this.ref(), this.main, amount);
    const messages = [this.bank(at, this.main, () => say.credited(this.main, p))];
    this.moved.push({ at: +at, amount, why: 'came in', messages });
  }
  salary(day: number, amount: number, employer: string) {
    const at = this.at(day, this.r.whole(9, 12));
    const p = this.slip(at, amount, employer, '', this.ref(), this.main, amount);
    this.moved.push({ at: +at, amount, why: 'salary', messages: [this.bank(at, this.main, () => say.salary(this.main, p))] });
  }
  cash(day: number, hour: number, amount: number, where: string): Paid {
    const at = this.at(day, hour);
    const p = this.slip(at, amount, where, '', this.ref());
    return this.add({ at: +at, paid: amount, place: 'ATM cash', part: 'cash', named: false, seen: 'message', by: 'atm' }, [this.bank(at, this.main, () => say.atm(this.main, p))]);
  }
  /** A loan or insurance that takes itself each month. */
  owed(day: number, amount: number, to: string, place: string, apart: Apart) {
    const at = this.at(day, this.r.whole(6, 10));
    const p = this.slip(at, amount, to, '', this.ref());
    if (this.finance) this.keptApart(at, amount, apart, () => say.standing(this.main, p));
    else this.add({ at: +at, paid: amount, place, part: 'bills', named: true, seen: 'message', by: 'standing' }, [this.bank(at, this.main, () => say.standing(this.main, p))]);
  }

  /** Money for an investment, a loan or insurance, and what the other side says about it afterwards. */
  keptApart(at: Date, amount: number, apart: Apart, text: string | (() => string), after?: Text, a = this.main) {
    this.moved.push({ at: +at, amount, why: apart, apart, messages: [this.bank(at, a, text), ...(after ? [this.send(+at + 5 * 3_600_000, after)] : [])] });
  }
  /** The same by UPI, to an address or a name. */
  apartByUpi(day: number, amount: number, apart: Apart, to: string, vpa: string, after: Text) {
    const at = this.at(day, 12);
    const p = this.slip(at, amount, to, vpa, this.ref());
    this.keptApart(at, amount, apart, () => say.upi(this.main, p, false), after);
  }
  apartByMandate(day: number, amount: number, apart: Apart, to: string, after: Text) {
    const at = this.at(day, 8);
    const p = this.slip(at, amount, to, '', this.ref());
    this.keptApart(at, amount, apart, () => say.standing(this.main, p), after);
  }

  private move(day: number, hour: number, amount: number, why: string, write: (p: say.Paid) => { from: string; text: string | (() => string) }[]) {
    const at = this.at(day, hour);
    this.moved.push({ at: +at, amount, why, messages: write(this.slip(at, amount, '', '', this.ref())).map((t, i) => this.send(+at + i * 90_000, t)) });
  }
  private mine(text: string): Text { return { from: say.sender(this.main.bank, this.r), text }; }
  private bankText(text: () => string) { return { from: say.sender(this.main.bank, this.r), text }; }
  invest(day: number, amount: number, to: string) {
    this.move(day, 9, amount, 'invested', (p) => [this.bankText(() => say.standing(this.main, { ...p, to })), { from: 'VM-MFSIPS-S', text: `Your SIP of Rs.${say.comma(amount)} in Demo Flexi Cap Fund has been processed. Units will be allotted at the applicable NAV.` }]);
    if (this.finance) this.moved.at(-1)!.apart = 'invest';
  }
  toSelf(day: number, amount: number, name: string) { this.move(day, 11, amount, 'to own account', (p) => [this.mine(`Rs ${say.comma(amount)} transferred from your ${this.main.bank} Bank A/c XX${this.main.no} to your own account XX7788 (${name}) via IMPS. Ref ${p.ref}.`)]); }
  wallet(day: number, amount: number) { this.move(day, 12, amount, 'wallet load', (p) => [this.mine(`Rs.${amount.toFixed(2)} debited from ${this.main.bank} Bank A/c XX${this.main.no} for Paytm Wallet load. UPI Ref ${p.ref}`), { from: 'VM-PAYTMB-S', text: `Rs.${amount} added to your Paytm Wallet. Updated balance Rs.${amount + 40}.` }]); }
  loadLite(day: number, amount: number) { this.move(day, 9, amount, 'UPI Lite load', (p) => [this.mine(`Rs.${amount.toFixed(2)} added to your UPI LITE from A/c XX${this.main.no} on your phone. Ref No ${p.ref} -${this.main.bank}`)]); }
  cardBill(day: number, amount: number, how: 'CRED' | 'bank') {
    const c = this.credit!;
    this.books.push({ at: +new Date(`${FIRST}T21:00:00`) + day * 86_400_000, account: accountKey(c), change: amount });
    const due = this.at(day - 12, 10);
    this.send(due, { from: say.sender(c.bank, this.r), text: `${c.bank} Bank Credit Card XX${c.card} statement is ready. Total of Rs ${say.comma(amount)} or minimum of Rs ${say.comma(Math.round(amount / 20))} is due by ${this.at(day + 3, 10).toDateString().slice(4)}.` });
    this.move(day, 20, amount, 'card bill', (p) => [
      this.mine(how === 'CRED' ? say.upi(this.main, { ...p, to: 'CRED Club', vpa: 'cred.club@axisb' }, false) : `Rs.${say.comma(amount)} debited from ${this.main.bank} Bank A/c XX${this.main.no} towards ${c.bank} Credit Card bill payment. Ref ${p.ref}`),
      { from: say.sender(c.bank, this.r), text: `Dear Customer, Payment of Rs ${say.comma(amount)} has been received on your ${c.bank} Bank Credit Card XX${c.card} through Bharat Bill Payment System.` },
    ]);
  }
  /** Today's bill for a card, for all that is owed on it. Call it last on its day. */
  statement(day: number, dueIn: number, card = this.credit!): Bill {
    const at = this.at(day, 22);
    const amount = Math.round(-this.books.filter((b) => b.account === accountKey(card) && b.at <= +at).reduce((n, b) => n + b.change, 0));
    const due = this.at(day + dueIn, 23);
    const bill: Bill = { at: +at, card, amount, due: +due, paid: [] };
    this.bank(at, card, say.statement(card, amount, due));
    this.bills.push(bill);
    return bill;
  }
  /** Pays a card's last bill, whole or in part, from any bank. */
  payCard(day: number, how: 'CRED' | 'bank', card = this.credit!, from = this.main, amount = this.bills.findLast((b) => b.card === card)!.amount) {
    const bill = this.bills.findLast((b) => b.card === card)!;
    const at = this.at(day, 20);
    bill.paid.push({ at: +at, amount });
    const [p, left] = [this.slip(at, amount, how === 'CRED' ? 'CRED Club' : 'BILLDESK CREDIT CARD', how === 'CRED' ? 'cred.club@axisb' : 'creditcard.billdesk@icici', this.ref(), from), this.slip(at, amount, '', '', '', card, amount)];
    this.moved.push({ at: +at, amount, why: 'card bill', messages: [this.bank(at, from, () => say.upi(from, p, false)), this.bank(+at + 90_000, card, () => say.cardPaid(card, amount, at, left.balance))] });
  }
  /** From one of their banks to another. By UPI both banks print the person's own name. */
  between(day: number, hour: number, amount: number, a: Account, b: Account, how: 'IMPS' | 'UPI', name: string) {
    const at = this.at(day, hour);
    const vpa = `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@okaxis`;
    const ref = this.ref();
    const [out, into] = [this.slip(at, amount, name, vpa, ref, a), this.slip(at, amount, name, vpa, ref, b, amount)];
    this.moved.push({ at: +at, amount, why: 'to own account', messages: [
      this.bank(at, a, () => how === 'UPI' ? say.upi(a, out, true) : `Rs ${say.comma(amount)} debited from A/c XX${a.no} and credited to your own account XX${b.no} via IMPS. Ref ${ref}. Avl Bal Rs ${say.comma(out.balance)}`),
      this.bank(+at + 5000, b, () => say.credited(b, into)),
    ] });
  }
  /** What a bank or a card takes for itself. `write` gets the balance it left. */
  fee(day: number, amount: number, name: string, write: (balance: number, date: string) => string, a = this.main): Paid {
    const at = this.at(day, 11);
    const p = this.slip(at, amount, name, '', this.ref(), a);
    return this.add({ at: +at, from: a, paid: amount, place: name, part: 'fees', named: true, seen: 'message', by: 'standing' }, [this.bank(at, a, () => write(p.balance, at.toLocaleDateString('en-GB').replaceAll('/', '-')))]);
  }
  /** An EMI that the account couldn't pay, so nothing left. */
  returned(day: number, amount: number, to: string) {
    const at = this.at(day, 9);
    this.moved.push({ at: +at, amount, why: 'bounced', messages: [this.bank(at, this.main, () => `NACH debit of Rs. ${amount.toFixed(2)} towards ${to} in A/c *${this.main.no} is returned unpaid due to insufficient funds.`)] });
  }
  /** The shop first took `before`, then let it go and took what `p` came to. */
  replaced(p: Paid, before: number, minutes: number) {
    const at = new Date(p.at - minutes * 60_000);
    const a = p.from;
    const to = shopCalled(p.place).card[0];
    const [first, back] = [this.slip(at, before, to, '', this.ref(), a), new Date(p.at + 60_000)];
    this.slip(back, before, to, '', '', a, before);
    this.moved.push({ at: +at, amount: before, why: 'reversed', place: p.place, messages: [this.bank(at, a, () => say.creditCard(a, first)), this.bank(back, a, () => `Transaction of Rs ${say.comma(before)} at ${to} on your ${a.bank === 'SBICARD' ? 'SBI' : `${a.bank} Bank`} Credit Card XX${a.card} has been reversed.`)] });
  }
  /** The bank says what is in the account, and nothing moved. */
  balance(day: number, hour: number, a = this.main) {
    const at = this.at(day, hour);
    const p = this.slip(at, 0, '', '', '', a);
    this.bank(at, a, () => `Dear Customer, Avl Bal in A/c XX${a.no} as on ${at.toLocaleDateString('en-GB').replaceAll('/', '-')} is Rs ${say.comma(p.balance)}.`);
  }
  /** Its text comes this many hours after it. */
  comesLate(p: Paid, hours: number) { p.messages[0].at = p.at + hours * 3_600_000; }
  /** The phone company sends the same text again. */
  sentAgain(p: Paid, seconds: number) {
    const again = { ...p.messages[0], at: p.messages[0].at + seconds * 1000 };
    this.inbox.push(again);
    this.drafts.find((d) => d.messages.includes(p.messages[0]))!.messages.push(again);
  }
  /** An insight that has to be found between these days, with these numbers. */
  expect(kind: string, about: string, from: number, to: number, facts: Plant['facts'] = {}) { this.plants.push({ kind, about, from, to, facts }); }

  /** Says that a plan is about to charge. No money has moved. */
  soon(day: number, name: string, amount: number) { this.send(this.at(day, 10), { from: say.sender(this.main.bank, this.r), text: `Your UPI AutoPay for ${name} of Rs.${amount.toFixed(2)} is scheduled. The amount will be debited from A/c XX${this.main.no} tomorrow. To pause, open your UPI app.` }); }
  noise(day: number) {
    const at = this.at(day, this.r.whole(8, 21));
    const { from, text } = say.noise(this.r.chance(0.5) && this.credit ? this.credit : this.main, this.main, this.at(day, 10), this.r);
    if (typeof text === 'string') return void this.send(at, { from, text });
    const p: say.Paid = { at, amount: 0, to: '', vpa: '', ref: '', balance: 0 };
    this.books.push({ at: +at, account: accountKey(this.main), change: 0, slip: p });
    this.send(at, { from, text: () => text(p.balance) });
  }

  act(a: Act) { if (a.at >= +this.at(this.joined, 12, 0)) this.acts.push(a); }
  tell(of: Paid, said: string, minutes = 1) { this.act({ do: 'tell', said, of, at: of.at + minutes * 60_000 }); }

  done(more: Pick<Person, 'lang' | 'pay' | 'payday' | 'rent' | 'textsOnly'>): Person {
    const accounts = [this.main, ...(this.credit ? [this.credit] : []), ...this.others];
    const left = new Map(accounts.map((a) => [accountKey(a), a.opens ?? (a === this.credit ? 100000 : 64000)]));
    const books: Entry[] = [...left].map(([account, change]) => ({ at: 0, account, change }));
    for (const { slip, ...b } of this.books.sort((x, y) => x.at - y.at)) {
      const now = left.get(b.account)! + b.change;
      if (now < 0) throw Error(`${this.who} has ₹${now} in ${b.account} on ${new Date(b.at).toDateString()}. Give the account more to start with, or spend less`);
      left.set(b.account, now);
      if (slip) slip.balance = now;
      books.push(b);
    }
    for (const { messages, write } of this.drafts) { const text = write(); messages.forEach((m) => { m.text = text; }); }
    this.inbox.sort((a, b) => a.at - b.at).forEach((m, i) => { m.rowId = String(i + 1); });
    const last = +this.at(DAYS - 1, 22, 30);
    // Only what is told while they have the app can be known.
    for (const a of this.acts) if (a.do === 'tell' && a.of.seen === 'never') a.of.seen = 'told';
    return { who: this.who, main: this.main, credit: this.credit, accounts, joined: this.joined, books, bills: this.bills, plants: this.plants, ...more, inbox: this.inbox, paid: this.paid.filter((p) => p.at <= last).sort((a, b) => a.at - b.at), moved: this.moved, acts: this.acts.sort((a, b) => a.at - b.at), people: [...this.people] };
  }
}
