import type { Draft, NowCard } from '../brain/now.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { nudgeCopy } from '../i18n/nudges.ts';
import { productName } from '../i18n/shopping.ts';
import { rupees } from './format.ts';
import { categoryState, dayKey, missingStart } from './money.ts';
import { comesFirst } from './moneyNow.ts';
import type { Choices } from './repeats.ts';
import { isGrocery } from './shopRun.ts';
import type { ShopItem, ShopJob, ShopResult } from './shopping.ts';
import type { Category, Goal, Lang, Spend, Told } from './types.ts';

/** `price` is in paise, for the whole order. `plusFees` means the shop didn't say what delivery adds. */
export type Price = { at: string; price: number; shop: string; link?: string; plusFees?: true; sample?: true };
/**
 * Something the person asked us to watch. What they bought before is never a reason: we can't know what is at home, so
 * nothing is said to be needed or running out. `from` is the first day to speak, and `told` the day we did.
 */
export type Watch = { id: string; item: ShopItem; limit?: ShopJob['limit']; from?: string; addedAt: string; seen: Price[]; told?: string };

export const KEEP_PRICES = 8;

const words = (s: string) => s.trim().toLowerCase();
/** Two pack sizes are two things to watch, or one would take on the other's prices. */
export const itemKey = (i: ShopItem) => [i.query, i.size, i.colour, i.pack && `${i.pack.amount}${i.pack.unit}`].map((x) => words(x ?? '')).join('|');
const daysBetween = (a: string, b: string) => Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 86_400_000);
const dayOf = (at: string) => dayKey(new Date(at));

/** Asked for again without its size or pack, it is still the thing already on the list, so it stays one line there. */
export function asWatched(watches: Pick<Watch, 'item'>[], item: ShopItem): ShopItem {
  const fits = (mine?: string, theirs?: string) => !mine || words(mine) === words(theirs ?? '');
  const old = watches.find(({ item: w }) => words(w.query) === words(item.query) && fits(item.size, w.size) && fits(item.colour, w.colour) && (!item.pack || (item.pack.amount === w.pack?.amount && item.pack.unit === w.pack.unit)));
  return old ? { ...item, ...old.item } : item;
}

export const budgetFor = (item: ShopItem) => (isGrocery(item.query) ? 'groceries' : 'shopping');
export type Money = { categories: Category[]; spends: Spend[]; goal: Goal; joinedOn?: string; told?: Told[]; choices?: Choices };
/** Rupees left this month for this kind of thing. Nothing when we don't know, as when the start of the month is missing. */
export function leftFor(item: ShopItem, l: Money, now: Date): number | undefined {
  const c = l.categories.find((x) => x.id === budgetFor(item));
  return c && !missingStart(l, now) ? categoryState(c, l.spends, now).left : undefined;
}
/** The same, and nothing at all while something else needs the bank's money first. `price` is in paise. */
export const spareFor = (item: ShopItem, price: number, l: Money, now: Date) => (comesFirst(price / 100, l, now) ? 0 : leftFor(item, l, now));

export type Waiting = 'date' | 'limit' | 'money';
/** Why a watch stays quiet, or nothing when it is a good time to buy. */
export function waitingFor(w: Pick<Watch, 'limit' | 'from'>, price: number, budgetLeft: number | undefined, now: Date): Waiting | undefined {
  if (w.limit && (w.limit.inclusive ? price > w.limit.paise : price >= w.limit.paise)) return 'limit';
  if (w.from && dayKey(now) < w.from) return 'date';
  return budgetLeft === undefined || price > budgetLeft * 100 ? 'money' : undefined;
}

/** Whether to speak up. A price drop alone is never a reason. We say it on one day, then leave it until they ask again. */
export const fits = (w: Pick<Watch, 'limit' | 'from' | 'told'>, price: number, budgetLeft: number | undefined, now: Date) =>
  !waitingFor(w, price, budgetLeft, now) && (!w.told || w.told === dayKey(now));

/** Prices found up to now. An invented one counts only in the sample month. */
const usable = <T extends Price>(prices: T[], now: Date, demo: boolean) => prices.filter((p) => new Date(p.at) <= now && (demo || !p.sample));
export const pricesOf = (w: Watch, now: Date, demo: boolean) => usable(w.seen, now, demo);

const NIGHT = { from: 22, till: 6 };
const SETTLE_MS = 3 * 3_600_000;
/** Something from one of their budgets was paid in the last three hours. */
const justSpent = (l: Pick<Money, 'spends' | 'categories'>, now: Date) =>
  l.spends.some((s) => s.source !== 'plan' && Date.parse(s.at) <= +now && +now - Date.parse(s.at) < SETTLE_MS && l.categories.some((c) => c.id === s.categoryId && c.limit > 0));
/** Older than this, a price is no reason to interrupt anyone. */
const FRESH_MS = 24 * 3_600_000;

/** They left the app to buy a watched thing on `day`. We ask how it went that day or the next. */
export type Opened = { what: string; day: string };

export type JobState = { watches: Watch[]; opened?: Opened };
export type JobLedger = Money & { demo: boolean; profile: { lang: Lang } };
/** What the card's two buttons work on. `brief` is the price in a few words, for a row whose button names the shop. */
export type JobAct = { id: string; asking: boolean; shop: Pick<Price, 'shop' | 'link'>; brief?: string };
/** A Home card. Shown as a plain card it opens the list. `job` adds the two buttons of `features/JobLead.tsx`. */
export type JobCard = NowCard & { job: JobAct };

const open = (label: string): NowCard['action'] => ({ label, do: { kind: 'open', route: '/helper' } });

/** The things they asked us to watch that are ready to decide. `RULES` in `brain/now.ts` says when each may lead. */
export function jobCards(jobs: JobState, l: JobLedger, now: Date): (Draft & { job: JobAct })[] {
  const lang = l.profile.lang;
  const t = jobsCopy[lang].cards;
  const cards: (Draft & { job: JobAct })[] = [];
  const wentFor = (what: string) => jobs.opened?.what === what && daysBetween(jobs.opened.day, dayKey(now)) <= 1;

  // Late at night is when things are bought on a whim, so an offer to buy waits for the morning. Just after they spent, it waits too.
  const late = now.getHours() >= NIGHT.from || now.getHours() < NIGHT.till || justSpent(l, now);
  for (const w of jobs.watches) {
    const seen = pricesOf(w, now, l.demo);
    const price = seen.at(-1);
    const asking = wentFor(w.id);
    const left = spareFor(w.item, price?.price ?? 0, l, now);
    const fresh = !!price && now.getTime() - new Date(price.at).getTime() <= FRESH_MS;
    // On the day they put it off to, we keep our word with the last price we have, and say that is what it is.
    if (!price || (!asking && late) || (!asking && !((fresh || w.from === dayKey(now)) && fits(w, price.price, left, now)))) continue;
    const name = productName(w.item.query, lang);
    const many = /s$/.test(w.item.query);
    const [cost, first] = [rupees(price.price / 100), seen[0].price];
    const kept = !asking && !fresh ? nudgeCopy(lang).watch([name], [cost], !!price.sample) : undefined;
    cards.push({
      id: `fits-${w.id}`, kind: asking ? 'went' : 'watch', about: budgetFor(w.item), tone: 'ink',
      why: price.sample && !asking ? t.listedSample(daysBetween(dayOf(w.addedAt), dayKey(now))) : t.listed(daysBetween(dayOf(w.addedAt), dayKey(now))),
      title: asking ? t.bought(name) : t.fits(name, many, !price.plusFees),
      body: asking ? t.boughtNote : [t.price(cost, first > price.price ? rupees(first / 100) : undefined, !!price.plusFees), t.left(rupees(left ?? 0), budgetFor(w.item))].join(' '),
      ...kept,
      action: open(t.see),
      job: { id: w.id, asking, shop: { shop: price.shop, link: price.link }, ...(!asking && !kept && !price.plusFees && { brief: t.was(cost, first > price.price ? rupees(first / 100) : undefined, !!price.sample) }) },
    });
  }
  return cards;
}

const CHECK_EVERY_MS = 6 * 3_600_000;
/** `checked` holds when each was last tried, found or not, so a shop that is down isn't asked again and again. */
export function mayCheck(checked: number | undefined, nowMs: number) {
  return checked === undefined || checked > nowMs || nowMs - checked >= CHECK_EVERY_MS;
}

/** The best offer in an answer, even one over the limit, so the list can show where the price stands. */
export function priceFrom(r: ShopResult, at: Date): Price | undefined {
  const cost = (o: ShopResult['others'][number]) => o.total ?? o.goods ?? Infinity;
  const best = r.recommendation ?? r.others.filter((o) => o.goods !== null).sort((a, b) => cost(a) - cost(b))[0];
  if (!best || best.goods === null) return undefined;
  const links = [...new Set(best.lines.flatMap((q) => (q.link?.startsWith('https://') ? [q.link] : [])))];
  return {
    at: at.toISOString(), price: best.total ?? best.goods, shop: best.shop,
    ...(best.total === null && { plusFees: true as const }), ...(links.length === 1 && { link: links[0] }), ...(r.origin === 'sample' && { sample: true as const }),
  };
}
