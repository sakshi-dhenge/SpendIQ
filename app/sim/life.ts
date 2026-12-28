import type { Message } from '../src/core/bankMessages.ts';
import type { Lang } from '../src/core/types.ts';
import * as say from './messages.ts';
import type { Account, Text } from './messages.ts';
import { randomFrom, type Random } from './random.ts';
import { budgetOf, shopCalled, type Part } from './shops.ts';

/** Navratri, Diwali and Christmas are inside these 90 days. */
export const FIRST = '2026-09-28';
export const DAYS = 90;
/** They have had the app since this day. The first read looks back over everything before it. */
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
  order?: { item: string; message: Message };
  people?: number;
  messages: Message[];
};
/** Money that only moved, or never left. */
export type Moved = { at: number; amount: number; why: string; messages: Message[]; /** Kept as a row that no total counts. */ apart?: Apart };
export type Apart = 'invest' | 'loan' | 'insurance';

/** What the person does in the app. */
export type Act = { at: number } & (
  | { do: 'tell'; said: string; of: Paid }
  | { do: 'buy'; item: string; of: Paid }
  | { do: 'share'; of: Paid; people: number }
  | { do: 'move'; place: string; to: string }
  | { do: 'one'; of: Paid; to: string }
  | { do: 'resize'; budget: string; by: number }
  | { do: 'lite' | 'statement'; from: number; to: number }
);

export type Person = {
  main: Account; credit?: Account;
  who: string; lang: Lang; pay?: number; payday?: number; rent?: number;
  inbox: Message[]; paid: Paid[]; moved: Moved[]; acts: Act[]; people: string[];
};

type How = 'upi' | 'card' | 'debit' | 'auto' | 'lite' | 'cash';
type More = { exact?: number; order?: string; back?: number | 'all'; to?: string };

/** Writes one person's days: each thing that happens leaves the truth, and the messages a phone would get about it. */
export class Life {
  readonly r: Random;
  readonly inbox: Message[] = [];
  readonly paid: Paid[] = [];
  readonly moved: Moved[] = [];
  readonly acts: Act[] = [];
  readonly people = new Set<string>();
  private balance = 64000;
  private n = 0;
  readonly who: string;
  readonly main: Account;
  readonly credit?: Account;
  /** Investments, loans and insurance are told from spending. Off until the app's rules for them are ready. */
  finance = false;
  constructor(who: string, main: Account, credit?: Account) {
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
  send(at: Date | number, { from, text }: Text, late = true): Message {
    const { r } = this;
    const arrives = +at + r.whole(2, 50) * 1000 + r.whole(0, 999) + (late && r.chance(0.03) ? r.whole(25, 200) * 60_000 : 0);
    const m: Message = { rowId: '', from, text, at: arrives };
    this.inbox.push(m);
    if (late && r.chance(0.02)) this.inbox.push({ ...m, at: arrives + r.whole(20, 200) * 1000 });
    return m;
  }
  bank(at: Date | number, a: Account, text: string) { return this.send(at, { from: say.sender(a.bank, this.r), text }); }

  private add(p: Omit<Paid, 'id' | 'mine' | 'budget' | 'messages'>, messages: Message[]): Paid {
    const e: Paid = { ...p, id: `${this.who}-${++this.n}`, budget: budgetOf(p.part), mine: Math.round(p.paid), messages };
    this.paid.push(e);
    return e;
  }
  private slip(at: Date, amount: number, to: string, vpa: string, ref: string): say.Paid {
    this.balance = Math.max(900, this.balance - amount);
    return { at, amount, to, vpa, ref, balance: this.balance };
  }

  pay(day: number, hour: number, name: string, usual: number, how: How, more: More = {}): Paid {
    const { r } = this;
    const s = shopCalled(name);
    const at = this.at(day, hour);
    const online = ['Swiggy', 'Zomato', 'Blinkit', 'Zepto', 'BigBasket', 'Uber', 'Ola', 'Swiggy Instamart'].includes(name);
    const amount = more.exact ?? r.near(usual) + (online && how !== 'lite' && r.chance(0.35) ? r.whole(1, 99) / 100 : 0);
    const base = { at: +at, paid: amount, place: name, part: s.part };
    if (how === 'cash') return this.add({ ...base, named: true, seen: 'never', by: how }, []);
    if (how === 'lite') return this.add({ ...base, named: true, seen: 'lite', by: how }, []);
    const byCard = how === 'card' && this.credit;
    const a = byCard ? this.credit! : this.main;
    const to = how === 'card' || how === 'debit' ? r.pick(s.card) : r.pick(s.upi);
    const ref = this.ref();
    const p = this.slip(at, amount, to, s.vpa, ref);
    // The first try fails now and then, and they pay again.
    if (how === 'upi' && r.chance(0.02)) {
      const before = new Date(+at - r.whole(2, 6) * 60_000);
      this.moved.push({ at: +before, amount, why: 'failed', messages: [this.bank(before, a, say.failed({ ...p, at: before, ref: this.ref() }, a.bank))] });
    } else if (how === 'upi' && r.chance(0.02)) this.bounce(new Date(+at - r.whole(4, 15) * 60_000), amount, to, s.vpa, false);
    const text = how === 'auto' ? say.autopay(a, p) : how === 'debit' ? say.debitCard(a, p) : byCard ? say.creditCard(a, p) : say.upi(a, p, false);
    const byAddress = how === 'upi' && a.bank === 'KOTAK';
    const e = this.add({ ...base, named: !byAddress || !/^(q|paytmqr)\d/.test(s.vpa), seen: 'message', by: how, ref: how === 'upi' || how === 'auto' ? ref : undefined }, [this.bank(at, a, text)]);
    if (more.order) this.shopSays(e, more.order);
    if (more.back) this.giveBack(e, more.back === 'all' ? amount : more.back, a, to, s.vpa);
    return e;
  }

  /** Money that left and came back by itself under the same number. */
  bounce(at: Date, amount: number, to: string, vpa: string, person: boolean) {
    const p = this.slip(at, amount, to, vpa, this.ref());
    const back = new Date(+at + (this.r.chance(0.6) ? this.r.whole(1, 3) * 60_000 : this.r.whole(8, 60) * 3_600_000));
    this.moved.push({ at: +at, amount, why: 'reversed', messages: [this.bank(at, this.main, say.upi(this.main, p, person)), this.bank(back, this.main, say.reversed(this.main, { ...p, at: back }))] });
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

  private giveBack(e: Paid, amount: number, a: Account, to: string, vpa: string) {
    const at = new Date(e.at + this.r.whole(3, 9) * 86_400_000);
    e.refunded = amount;
    e.mine = Math.round(e.paid) - Math.round(amount);
    const from = `VM-${e.place.toUpperCase().slice(0, 6)}-S`;
    this.send(+at - 86_400_000, { from, text: `Refund of Rs.${say.comma(amount)} for your ${e.place} order has been initiated and will be credited in 2-3 working days.` });
    e.returned = this.bank(at, a, say.refund(a, { at, amount, to, vpa, ref: this.ref(), balance: 0 }, e.by === 'card'));
  }

  person(day: number, hour: number, name: string, amount: number): Paid {
    this.people.add(name);
    const at = this.at(day, hour);
    const vpa = `${name.toLowerCase().replace(/[^a-z]+/g, '.')}${this.r.whole(1, 99)}@${this.r.pick(['okaxis', 'ybl', 'oksbi', 'okicici'])}`;
    if (this.r.chance(0.03)) this.bounce(new Date(+at - 9 * 60_000), amount, name, vpa, true);
    const p = this.slip(at, amount, name, vpa, this.ref());
    return this.add({ at: +at, paid: amount, place: name, part: 'people', named: true, seen: 'message', by: 'upi', ref: p.ref }, [this.bank(at, this.main, say.upi(this.main, p, true))]);
  }
  /** Money from somebody, which is neither pay nor a payment. */
  from(day: number, hour: number, name: string, amount: number) {
    this.people.add(name);
    const at = this.at(day, hour);
    const messages = [this.bank(at, this.main, say.credited(this.main, { at, amount, to: name, vpa: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@okaxis`, ref: this.ref(), balance: 0 }))];
    this.moved.push({ at: +at, amount, why: 'came in', messages });
  }
  salary(day: number, amount: number, employer: string) {
    const at = this.at(day, this.r.whole(9, 12));
    this.balance += amount;
    this.moved.push({ at: +at, amount, why: 'salary', messages: [this.bank(at, this.main, say.salary(this.main, { at, amount, to: employer, vpa: '', ref: this.ref(), balance: this.balance }))] });
  }
  cash(day: number, hour: number, amount: number, where: string): Paid {
    const at = this.at(day, hour);
    return this.add({ at: +at, paid: amount, place: 'ATM cash', part: 'cash', named: false, seen: 'message', by: 'atm' }, [this.bank(at, this.main, say.atm(this.main, this.slip(at, amount, where, '', this.ref())))]);
  }
  /** A loan or insurance that takes itself each month. */
  owed(day: number, amount: number, to: string, place: string, apart: Apart) {
    const at = this.at(day, this.r.whole(6, 10));
    if (this.finance) this.keptApart(at, amount, apart, say.standing(this.main, this.slip(at, amount, to, '', this.ref())));
    else this.add({ at: +at, paid: amount, place, part: 'bills', named: true, seen: 'message', by: 'standing' }, [this.bank(at, this.main, say.standing(this.main, this.slip(at, amount, to, '', this.ref())))]);
  }

  /** Money for an investment, a loan or insurance, and what the other side says about it afterwards. */
  keptApart(at: Date, amount: number, apart: Apart, text: string, after?: Text) {
    this.moved.push({ at: +at, amount, why: apart, apart, messages: [this.bank(at, this.main, text), ...(after ? [this.send(+at + 5 * 3_600_000, after)] : [])] });
  }
  /** The same by UPI, to an address or a name. */
  apartByUpi(day: number, amount: number, apart: Apart, to: string, vpa: string, after: Text) {
    const at = this.at(day, 12);
    this.keptApart(at, amount, apart, say.upi(this.main, this.slip(at, amount, to, vpa, this.ref()), false), after);
  }
  apartByMandate(day: number, amount: number, apart: Apart, to: string, after: Text) {
    const at = this.at(day, 8);
    this.keptApart(at, amount, apart, say.standing(this.main, this.slip(at, amount, to, '', this.ref())), after);
  }

  private move(day: number, hour: number, amount: number, why: string, write: (p: say.Paid) => Text[]) {
    const at = this.at(day, hour);
    this.moved.push({ at: +at, amount, why, messages: write(this.slip(at, amount, '', '', this.ref())).map((t, i) => this.send(+at + i * 90_000, t)) });
  }
  private mine(text: string): Text { return { from: say.sender(this.main.bank, this.r), text }; }
  invest(day: number, amount: number, to: string) {
    this.move(day, 9, amount, 'invested', (p) => [this.mine(say.standing(this.main, { ...p, to })), { from: 'VM-MFSIPS-S', text: `Your SIP of Rs.${say.comma(amount)} in Demo Flexi Cap Fund has been processed. Units will be allotted at the applicable NAV.` }]);
    if (this.finance) this.moved.at(-1)!.apart = 'invest';
  }
  toSelf(day: number, amount: number, name: string) { this.move(day, 11, amount, 'to own account', (p) => [this.mine(`Rs ${say.comma(amount)} transferred from your ${this.main.bank} Bank A/c XX${this.main.no} to your own account XX7788 (${name}) via IMPS. Ref ${p.ref}.`)]); }
  wallet(day: number, amount: number) { this.move(day, 12, amount, 'wallet load', (p) => [this.mine(`Rs.${amount.toFixed(2)} debited from ${this.main.bank} Bank A/c XX${this.main.no} for Paytm Wallet load. UPI Ref ${p.ref}`), { from: 'VM-PAYTMB-S', text: `Rs.${amount} added to your Paytm Wallet. Updated balance Rs.${amount + 40}.` }]); }
  loadLite(day: number, amount: number) { this.move(day, 9, amount, 'UPI Lite load', (p) => [this.mine(`Rs.${amount.toFixed(2)} added to your UPI LITE from A/c XX${this.main.no} on your phone. Ref No ${p.ref} -${this.main.bank}`)]); }
  cardBill(day: number, amount: number, how: 'CRED' | 'bank') {
    const c = this.credit!;
    const due = this.at(day - 12, 10);
    this.send(due, { from: say.sender(c.bank, this.r), text: `${c.bank} Bank Credit Card XX${c.card} statement is ready. Total of Rs ${say.comma(amount)} or minimum of Rs ${say.comma(Math.round(amount / 20))} is due by ${this.at(day + 3, 10).toDateString().slice(4)}.` });
    this.move(day, 20, amount, 'card bill', (p) => [
      this.mine(how === 'CRED' ? say.upi(this.main, { ...p, to: 'CRED Club', vpa: 'cred.club@axisb' }, false) : `Rs.${say.comma(amount)} debited from ${this.main.bank} Bank A/c XX${this.main.no} towards ${c.bank} Credit Card bill payment. Ref ${p.ref}`),
      { from: say.sender(c.bank, this.r), text: `Dear Customer, Payment of Rs ${say.comma(amount)} has been received on your ${c.bank} Bank Credit Card XX${c.card} through Bharat Bill Payment System.` },
    ]);
  }
  /** Says that a plan is about to charge. No money has moved. */
  soon(day: number, name: string, amount: number) { this.send(this.at(day, 10), { from: say.sender(this.main.bank, this.r), text: `Your UPI AutoPay for ${name} of Rs.${amount.toFixed(2)} is scheduled. The amount will be debited from A/c XX${this.main.no} tomorrow. To pause, open your UPI app.` }); }
  noise(day: number) { this.send(this.at(day, this.r.whole(8, 21)), say.noise(this.r.chance(0.5) && this.credit ? this.credit : this.main, this.at(day, 10), this.r)); }

  act(a: Act) { if (a.at >= +this.at(JOINED, 12, 0)) this.acts.push(a); }
  tell(of: Paid, said: string, minutes = 1) { this.act({ do: 'tell', said, of, at: of.at + minutes * 60_000 }); }

  done(more: Pick<Person, 'lang' | 'pay' | 'payday' | 'rent'>): Person {
    this.inbox.sort((a, b) => a.at - b.at).forEach((m, i) => { m.rowId = String(i + 1); });
    const last = +this.at(DAYS - 1, 22, 30);
    // Only what is told while they have the app can be known.
    for (const a of this.acts) if (a.do === 'tell' && a.of.seen === 'never') a.of.seen = 'told';
    return { who: this.who, main: this.main, credit: this.credit, ...more, inbox: this.inbox, paid: this.paid.filter((p) => p.at <= last).sort((a, b) => a.at - b.at), moved: this.moved, acts: this.acts.sort((a, b) => a.at - b.at), people: [...this.people] };
  }
}
