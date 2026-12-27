/** Whole rupees everywhere. Dates are local ISO days (YYYY-MM-DD) or ISO timestamps. */
export type Lang = 'en-IN' | 'hi-IN' | 'mr-IN';

export type CategoryIcon = 'food' | 'shopping' | 'groceries' | 'travel' | 'bills' | 'other';

export type Category = {
  id: string;
  name: string;
  icon: CategoryIcon;
  /** Monthly ceiling. For a saving goal this is usual spend minus the saving target. */
  limit: number;
  goal: { kind: 'limit' } | { kind: 'save'; amount: number; usual: number };
};

export type SpendSource = 'sms' | 'statement' | 'upi_lite' | 'receipt' | 'voice' | 'manual' | 'moment';

export type Spend = {
  id: string;
  at: string;
  merchant: string;
  amount: number;
  categoryId: string;
  source: SpendSource;
  /** Bank or UPI reference. The same reference from two sources is one spend. */
  ref?: string;
  needsReview?: boolean;
  repeats?: boolean;
};

export type Skip = { id: string; at: string; item: string; amount: number; categoryId: string };

export type Wish = {
  id: string;
  addedAt: string;
  readyAt: string;
  item: string;
  amount: number;
  categoryId: string;
};

export type Goal = {
  name: string;
  target: number;
  startedOn: string;
  planDays: number;
  /** The person's own photo of it, or the drawing that comes with the sample month. */
  picture?: string;
};

export type Profile = {
  lang: Lang;
  monthlyPay: number;
  monthlyHours: number;
  rent?: number;
  watchedApps: string[];
};

/** What the user said they are about to buy. */
export type Intent = {
  item: string;
  amount: number;
  categoryId: string;
  heard: string;
  /** False when the category is a guess, so the card asks. */
  confident?: boolean;
};
