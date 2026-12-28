import { rupees } from '../core/format.ts';
import { countsAsSpent, placeFor, placeOf, type Kind } from '../core/merchants.ts';
import { categoryState, hasGoal, inMonth } from '../core/money.ts';
import type { Category, CategoryIcon, Goal, Lang, Spend } from '../core/types.ts';
import { categoryWords } from '../i18n/words.ts';
import { saidPrices, tokens } from '../services/parse.ts';
import type { Insight } from './insights/types.ts';
import type { Trait } from './traits.ts';

/**
 * The only thing about a person's money that may reach a model: a sheet made of the fixed words below.
 * A shop is its kind and a number, an amount is a tag and a rough share of the month's budget, a day is a part of
 * the month. The names and rupees behind the tags stay in the key, on the phone. The model answers with tags, and
 * `fillIn` puts the real words back, or refuses.
 */

export const LANGS = ['en-IN', 'hi-IN', 'mr-IN'] as const satisfies readonly Lang[];
/** `today` picks the one way worth saying now. `save` answers "where can I save?" with up to three and a plan. */
export const ASKS = ['today', 'save'] as const;
export const MONTH_PARTS = ['early', 'middle', 'late'] as const;
export const BUDGETS = ['food', 'shopping', 'groceries', 'travel', 'bills', 'other'] as const satisfies readonly CategoryIcon[];
export const BUDGET_STATES = ['fine', 'low', 'over'] as const;
/** People, cash, loans, investments and insurance are never described, so they are not here. */
export const PLACE_KINDS = ['food_app', 'eating_out', 'quick', 'grocery', 'online', 'store', 'cab', 'travel', 'fuel', 'health', 'fun', 'subscription', 'bills', 'local'] as const satisfies readonly Kind[];
export const OFTEN = ['once', 'a_few_times', 'often', 'very_often'] as const;
export const DAYS = ['weekdays', 'weekends', 'any_day'] as const;
export const HOURS = ['morning', 'afternoon', 'evening', 'late_night', 'any_time'] as const;
export const HABITS = ['late_orders', 'weekend_shopper', 'good_at_skipping', 'favourite_time'] as const satisfies readonly Trait['id'][];
/** The rules in `brain/insights`, by their `kind`. An insight of a kind that is not listed here goes as `other`. */
export const WAY_KINDS = ['double', 'short', 'part_paid', 'fees', 'twice', 'price_up', 'orders', 'big_one', 'free', 'month', 'baskets', 'cabs', 'refund', 'ahead', 'other'] as const;
/** What a way is about when it is the goal. Its name stays in the key. */
export const GOAL = 'goal';
/** These rules are about a bank account or a card. "Amazon Pay ICICI" must not turn into a shop's tag, so they get none. */
const ABOUT_AN_ACCOUNT: readonly string[] = ['short', 'part_paid', 'fees'];
/** Percent of the month's budget, on a ladder too coarse to work a rupee amount back out of. */
export const SHARES = [0, 1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 150, 200] as const;
export const MOST = { budgets: 6, places: 6, ways: 6, picks: 3, amounts: 18, perKind: 9, letters: 240 } as const;

type One<T extends readonly unknown[]> = T[number];
type N = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Share = One<typeof SHARES>;
export type AmountTag = `amount_${N | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18}`;
export type PlaceTag = `${One<typeof PLACE_KINDS>}_${N}`;
export type BudgetTag = `${One<typeof BUDGETS>}_budget`;
export type WayTag = `way_${1 | 2 | 3 | 4 | 5 | 6}`;
/** A tag for the sentence, and how large it is beside the month. */
export type Amount = { tag: AmountTag; share: Share };

export type Sheet = {
  v: 1;
  lang: One<typeof LANGS>;
  ask: One<typeof ASKS>;
  month: { part: One<typeof MONTH_PARTS>; spent: Share; saving_for_a_goal: boolean };
  /** `gap` is what is left, or what it is over by when `state` says over. */
  budgets: { tag: BudgetTag; of_month: Share; state: One<typeof BUDGET_STATES>; gap: Amount }[];
  places: { tag: PlaceTag; paid: One<typeof OFTEN>; days: One<typeof DAYS>; hours: One<typeof HOURS>; spent: Amount }[];
  habits: One<typeof HABITS>[];
  ways: { tag: WayTag; kind: One<typeof WAY_KINDS>; about?: PlaceTag | BudgetTag | typeof GOAL; saves?: Amount }[];
};

/** Never leaves the phone. `may` is what each way's sentence is allowed to mention. */
export type Key = {
  names: Record<string, string>;
  amounts: Record<string, number>;
  ways: Record<string, { id: string; saves: number; may: string[] }>;
};
/** What the model sends back: which ways, each said in a sentence made of words and tags such as {food_app_1}. */
export type Answer = { ways: { way: string; say: string }[]; plan: string };
/** The same, with the real names and rupees in it. `id` is the insight's own. */
export type Advice = { ways: { id: string; say: string }[]; plan?: string };

/** In a plan: what the chosen ways keep together. The phone adds it up. */
export const TOTAL = 'total';

type Month = { categories: Category[]; spends: Spend[]; goal: Goal; profile: { lang: Lang } };

const within = <T extends string>(list: readonly T[], value: unknown): value is T => list.includes(value as T);

function nearest(percent: number): Share {
  const share = SHARES.reduce((best, s) => (Math.abs(s - percent) < Math.abs(best - percent) ? s : best));
  // Something is never nothing: the smallest real amount still shows as 1.
  return share === 0 && percent > 0 ? 1 : share;
}

const most = <T extends string>(counts: Map<T, number>, of: number, otherwise: T): T => {
  const [top, n] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [otherwise, 0];
  return n / of >= 0.6 ? top : otherwise;
};

function hoursOf(at: Date): Exclude<One<typeof HOURS>, 'any_time'> {
  const h = at.getHours();
  return h >= 5 && h < 11 ? 'morning' : h < 17 && h >= 11 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : 'late_night';
}

/** What each way's sentence may mention: what it is about, what it saves, and that place's or budget's own amount. */
export function mayUse(sheet: Sheet): Record<string, string[]> {
  const amountOf = new Map<string, string>([...sheet.places.map((p) => [p.tag, p.spent.tag] as const), ...sheet.budgets.map((b) => [b.tag, b.gap.tag] as const)]);
  return Object.fromEntries(sheet.ways.map((w) => [w.tag, [w.about, w.saves?.tag, w.about && amountOf.get(w.about)].filter((t) => t !== undefined)]));
}

/**
 * The sheet and its key, or nothing when there is no way to save to talk about. `insights` come first to last as plain
 * code ranked them. The sheet is the exact object that is sent, so showing it is showing everything.
 */
export function sheetFor(l: Month, insights: Insight[], traits: Pick<Trait, 'id'>[], now: Date, ask: Sheet['ask'] = 'today'): { sheet: Sheet; key: Key } | undefined {
  if (!insights.length) return undefined;
  const lang = l.profile.lang;
  const spent = l.spends.filter((s) => inMonth(s.at, now) && countsAsSpent(s));
  const limits = l.categories.reduce((n, c) => n + c.limit, 0);
  const base = limits || spent.reduce((n, s) => n + s.amount, 0);
  if (base <= 0) return undefined;

  const key: Key = { names: {}, amounts: {}, ways: {} };
  const amount = (rupeesOf: number): Amount | undefined => {
    const n = Object.keys(key.amounts).length + 1;
    if (n > MOST.amounts) return undefined;
    const tag = `amount_${n}` as AmountTag;
    key.amounts[tag] = Math.round(rupeesOf);
    return { tag, share: nearest((100 * rupeesOf) / base) };
  };

  const budgets: Sheet['budgets'] = [];
  const budgetOf = new Map<string, BudgetTag>();
  for (const c of [...l.categories].sort((a, b) => b.limit - a.limit)) {
    const tag: BudgetTag = `${c.icon}_budget`;
    if (c.limit <= 0 || budgets.length >= MOST.budgets || tag in key.names) continue;
    const state = categoryState(c, l.spends, now);
    const gap = amount(Math.abs(state.left));
    if (!gap) continue;
    const words = categoryWords(lang, c);
    key.names[tag] = lang === 'en-IN' ? words.budgetOf : words.budget;
    budgetOf.set(c.id, tag);
    budgets.push({ tag, of_month: nearest((100 * c.limit) / base), state: state.tone === 'ok' ? 'fine' : state.tone, gap });
  }

  const tagOf = new Map<string, PlaceTag>();
  const tagPlace = (name: string, kind: Kind): PlaceTag | undefined => {
    const known = tagOf.get(name.toLowerCase());
    if (known || !within(PLACE_KINDS, kind)) return known;
    const n = [...tagOf.values()].filter((t) => t.startsWith(`${kind}_`) && /^\d$/.test(t.slice(kind.length + 1))).length + 1;
    if (n > MOST.perKind) return undefined;
    const tag = `${kind}_${n}` as PlaceTag;
    tagOf.set(name.toLowerCase(), tag);
    key.names[tag] = name;
    return tag;
  };

  const byPlace = new Map<string, { name: string; kind: Kind; rows: Spend[] }>();
  for (const s of spent) {
    const place = placeFor(s);
    if (!place || !within(PLACE_KINDS, place.kind)) continue;
    const id = place.name.toLowerCase();
    byPlace.set(id, { name: place.name, kind: place.kind, rows: [...(byPlace.get(id)?.rows ?? []), s] });
  }
  const sum = (rows: Spend[]) => rows.reduce((n, s) => n + s.amount, 0);
  const places: Sheet['places'] = [];
  for (const p of [...byPlace.values()].sort((a, b) => sum(b.rows) - sum(a.rows)).slice(0, MOST.places)) {
    const tag = tagPlace(p.name, p.kind);
    const total = tag && amount(sum(p.rows));
    if (!tag || !total) continue;
    const days = new Map<Sheet['places'][number]['days'], number>();
    const hours = new Map<Sheet['places'][number]['hours'], number>();
    for (const s of p.rows) {
      const at = new Date(s.at);
      const day = [0, 6].includes(at.getDay()) ? 'weekends' : 'weekdays';
      days.set(day, (days.get(day) ?? 0) + 1);
      hours.set(hoursOf(at), (hours.get(hoursOf(at)) ?? 0) + 1);
    }
    const n = p.rows.length;
    places.push({
      tag, paid: n === 1 ? 'once' : n < 5 ? 'a_few_times' : n < 10 ? 'often' : 'very_often',
      days: most(days, n, 'any_day'), hours: most(hours, n, 'any_time'), spent: total,
    });
  }

  const ways: Sheet['ways'] = [];
  for (const insight of insights.slice(0, MOST.ways)) {
    const tag = `way_${ways.length + 1}` as WayTag;
    // `about` is a budget's id, the goal, a plan's key such as "netflix:649", or an account.
    const said = ABOUT_AN_ACCOUNT.includes(insight.kind) ? '' : insight.about?.replace(/:\d+$/, '') ?? '';
    const place = said && !l.categories.some((c) => c.id === said) && said !== GOAL ? placeFor({ merchant: said }) : undefined;
    const goal = said === GOAL && hasGoal(l.goal) ? GOAL : undefined;
    if (goal) key.names[GOAL] = l.goal.name;
    const about = budgetOf.get(said) ?? goal ?? (place && tagPlace(place.name, place.kind));
    const saves = insight.saves && insight.saves > 0 ? amount(insight.saves) : undefined;
    ways.push({ tag, kind: within(WAY_KINDS, insight.kind) ? insight.kind : 'other', ...(about && { about }), ...(saves && { saves }) });
    key.ways[tag] = { id: insight.id, saves: saves ? key.amounts[saves.tag] : 0, may: [] };
  }

  const date = now.getDate();
  const sheet: Sheet = {
    v: 1, lang, ask,
    month: { part: date <= 10 ? 'early' : date <= 20 ? 'middle' : 'late', spent: nearest((100 * sum(spent.filter((s) => l.categories.some((c) => c.id === s.categoryId)))) / base), saving_for_a_goal: hasGoal(l.goal) },
    budgets, places,
    habits: HABITS.filter((h) => traits.some((t) => t.id === h)),
    ways,
  };
  for (const [tag, may] of Object.entries(mayUse(sheet))) key.ways[tag].may = may;
  return { sheet, key };
}

const TAG = /\{([a-z0-9_]+)\}/g;
const tagsIn = (text: string) => [...text.matchAll(TAG)].map((m) => m[1]);

/**
 * True when a sentence is only words and the tags it may use. A digit in any script, an amount in words, a link, or
 * the name of a shop we know is a reason to refuse: the model was sent none of them, so it made them up.
 */
export function plainSentence(text: string, may: readonly string[]): boolean {
  if (!text.trim() || text.length > MOST.letters || /[\n\r]/.test(text)) return false;
  if (tagsIn(text).some((t) => !may.includes(t))) return false;
  const words = text.replace(TAG, ' ');
  if (/[{}₹$@]|\p{N}|https?:|www\./u.test(words) || saidPrices(words).length) return false;
  const said = tokens(words.toLowerCase());
  return !said.some((w, i) => placeOf(w)?.sure || (i > 0 && placeOf(`${said[i - 1]} ${w}`)?.sure));
}

/** A model's reply read strictly. Sentences that break the rules are dropped, and nothing is left when the shape is wrong. */
export function readAnswer(value: unknown, may: Record<string, string[]>): Answer | undefined {
  const reply = value as { ways?: unknown; plan?: unknown } | null;
  if (!reply || typeof reply !== 'object' || !Array.isArray(reply.ways) || Object.keys(reply).some((k) => k !== 'ways' && k !== 'plan')) return undefined;
  const ways: Answer['ways'] = [];
  for (const row of reply.ways.slice(0, MOST.picks) as { way?: unknown; say?: unknown }[]) {
    if (!row || typeof row.way !== 'string' || typeof row.say !== 'string' || !Object.hasOwn(may, row.way)) continue;
    if (ways.some((w) => w.way === row.way) || !plainSentence(row.say, may[row.way])) continue;
    ways.push({ way: row.way, say: row.say.trim() });
  }
  if (!ways.length) return undefined;
  const plan = typeof reply.plan === 'string' ? reply.plan.trim() : '';
  return { ways, plan: plainSentence(plan, [TOTAL, ...ways.flatMap((w) => may[w.way])]) ? plan : '' };
}

/** Checks the answer again, with the key this time, and writes the real names and rupees into it. */
export function fillIn(answer: unknown, key: Key): Advice | undefined {
  const read = readAnswer(answer, Object.fromEntries(Object.entries(key.ways).map(([tag, w]) => [tag, w.may])));
  if (!read) return undefined;
  const total = read.ways.reduce((n, w) => n + key.ways[w.way].saves, 0);
  const real = (tag: string) => (tag === TOTAL ? rupees(total) : tag in key.amounts ? rupees(key.amounts[tag]) : key.names[tag]);
  const fill = (text: string) => text.replace(TAG, (_, tag: string) => real(tag));
  // A total over ways that save nothing we can count would be a made-up number.
  const plan = read.plan && (!tagsIn(read.plan).includes(TOTAL) || total > 0) ? fill(read.plan) : '';
  return { ways: read.ways.map((w) => ({ id: key.ways[w.way].id, say: fill(w.say) })), ...(plan && { plan }) };
}
