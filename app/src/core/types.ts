import type { Kind, Purpose } from './merchants.ts';

/** Whole rupees everywhere. Dates are local ISO days (YYYY-MM-DD) or ISO timestamps. */
import type { Lang } from './langs.ts';

export type { Lang };

export type CategoryIcon = 'food' | 'shopping' | 'groceries' | 'travel' | 'bills' | 'other';

export type Category = {
  id: string;
  name: string;
  icon: CategoryIcon;
  /** Monthly ceiling. For a saving goal this is usual spend minus the saving target. */
  limit: number;
  goal: { kind: 'limit' } | { kind: 'save'; amount: number; usual: number };
};

/** How the money left, as the bank said it. `cash` is a cash machine, and `transfer` is NEFT, IMPS or RTGS. */
export type Way = 'upi' | 'upi_lite' | 'debit' | 'credit' | 'netbanking' | 'autopay' | 'cash' | 'wallet' | 'transfer';

/** 'plan' is money set aside for a later day. The real payment takes its place. */
export type SpendSource = 'sms' | 'statement' | 'upi_lite' | 'receipt' | 'voice' | 'manual' | 'moment' | 'plan';

export type Spend = {
  id: string;
  at: string;
  merchant: string;
  amount: number;
  categoryId: string;
  source: SpendSource;
  /** Bank or UPI reference. The same reference from two sources is one spend. */
  ref?: string;
  /** The bank says a card was used, so the payee is a shop and not a person. */
  card?: true;
  /** What it left, when the bank says so: "HDFC", or "HDFC 82" for a credit card. */
  account?: string;
  needsReview?: boolean;
  repeats?: boolean;
  /** The debit's purpose when the payee alone doesn't say it. Never store the message. */
  purpose?: Purpose;
  /** A fund or lender confirming collection. The bank may separately report the same debit. */
  collection?: true;
  /** Bought together: what was paid, and how many shared it. `amount` is then only their part. */
  shared?: { paid: number; people: number };
  /** They said on the spending card that they had planned it. */
  planned?: true;
  /** What was bought, when the shop's own message names it. */
  item?: string;
  /** The shop's own number for the order. */
  orderId?: string;
  /** The next five are what the bank also said, each only when it did (`core/details.ts`). They never leave the phone. */
  how?: Way;
  /** The payment service in between, such as "Razorpay", or the one a payee's UPI ID is with. Never the ID. */
  via?: string;
  /** The app they paid in. */
  app?: string;
  /** The city of the shop, or where the cash machine stands. */
  where?: string;
  /** The shop's name in the bank's own list, when that isn't the one we show. Never a person's. */
  written?: string;
  /** Money that came back, already taken off `amount`. `ids` are the messages that said so. */
  refunded?: { amount: number; ids: string[] };
  /** The goal this was a payment for, by its id. It counts as paid towards that goal, and not as everyday spending. */
  goal?: string;
  /** Where it was paid, when the rules can't tell from the name: read by AI, or told by the person. `merchant` stays as the bank wrote it. */
  place?: { name: string; kind: Kind; by: 'ai' | 'you' };
};

/** One number a bank or card message told. `bill paid` is the bank's side of paying a card, and `paid` is the card's. `name` says which card it is and has no number.
 * `came` is a larger sum that arrived and `own` one they moved to an account of theirs. Both are only remembered, and move no balance. */
export type Told = {
  /** An unreadable balance supersedes older balances without supplying an amount. */
  kind: 'balance' | 'unreadable' | 'limit' | 'bill' | 'paid' | 'bill paid' | 'in' | 'out' | 'foreign' | 'name' | 'came' | 'own';
  /** As in `Spend.account`. Empty when the person typed a balance before any bank was known. */
  account: string;
  at: string;
  amount: number;
  /** For a bill: the day it is due, and the least that may be paid. */
  due?: string;
  least?: number;
  /** For `came`: the bank called it salary, or a company sent it, which is pay only once it does so every month. */
  pay?: 'said' | 'company';
  /** For a name: the card's id in `core/cards.ts`. */
  card?: string;
  /** Told in an email. The same thing told in a text is kept instead. */
  via?: 'mail';
  /** Told while an inbox is read from its beginning, oldest first. A newer one may still come, so it says nothing about today. */
  early?: true;
};

/** What a skipped thing would have cost, as they said it: "₹300 to ₹500", or "over ₹500" without an end. */
export type SkipRange = { from: number; to?: number };

export type Skip = {
  id: string;
  at: string;
  item: string;
  /** With a `range`, its middle. 0 when they left the amount out: it is still a skip. */
  amount: number;
  range?: SkipRange;
  /** The shop whose app they left. A payment there soon after takes the skip back. */
  shop?: string;
  categoryId: string;
  /** Rupees of it that left its budget for the goal's virtual wallet, where the same amount is a row of its own. 0 while it stays in its budget. */
  goal?: number;
  /** The plan it took back, when what they skipped was something they had set money aside for. */
  reservation?: Spend;
};

export type Wish = {
  id: string;
  addedAt: string;
  readyAt: string;
  item: string;
  amount: number;
  categoryId: string;
};

/**
 * One time money was put in a goal's virtual wallet, or taken out of it (`out`). It is a promise about money that stays in the bank.
 * `left` is from a month that ended under its budgets, and `had` what was there before we kept count of each.
 */
export type WalletRow = { id: string; at: string; amount: number; by: 'pay' | 'skip' | 'free' | 'left' | 'had' | 'out' };

export type Goal = {
  /** Names it on the payments made for it. */
  id?: string;
  name: string;
  /** 0 while they haven't chosen a goal, or part of it is still unknown. Ask `hasGoal` before showing progress. */
  target: number;
  startedOn: string;
  planDays: number;
  /** The person's own photo of it, or the drawing that comes with the sample month. */
  picture?: string;
  /** Oldest first. */
  wallet?: WalletRow[];
  /** They stopped for now: its money counts as free, and nothing about it is asked. */
  paused?: true;
};
/** The goal they picked, which the whole app speaks of, and the ones that wait beside it with wallets of their own. */
export type Goals = { goal: Goal; otherGoals?: Goal[] };

export type Profile = {
  lang: Lang;
  monthlyPay: number;
  rent?: number;
  /** What they always want to stay in the bank, once they chose it. */
  cushion?: number;
  /** Where the budget may show, only where they changed it. `core/apps.ts` has what holds without a word from them. */
  apps?: Record<string, boolean>;
  /** What they chose. Light without a choice, and 'auto' is as the phone's. */
  look?: 'light' | 'dark' | 'auto';
};

/** One time a shop's app was opened. */
export type Visit = { pkg: string; /** Epoch milliseconds. */ at: number };

/** What the user said they are about to buy. */
export type Intent = {
  item: string;
  amount: number;
  categoryId: string;
  heard: string;
  /** False when the category is a guess, so the card asks. */
  confident?: boolean;
  planned?: true;
};
