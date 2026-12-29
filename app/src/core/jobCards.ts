import type { Draft, NowCard } from '../brain/now.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { nudgeCopy } from '../i18n/nudges.ts';
import { productName } from '../i18n/shopping.ts';
import { rupees } from './format.ts';
import { dayKey } from './money.ts';
import { budgetFor, fits, pricesOf, spareFor, type JobAct, type JobLedger, type JobState, type Money } from './jobs.ts';

const daysBetween = (a: string, b: string) => Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 86_400_000);
const dayOf = (at: string) => dayKey(new Date(at));
const NIGHT = { from: 22, till: 6 };
const SETTLE_MS = 3 * 3_600_000;
const FRESH_MS = 24 * 3_600_000;

/** Something from one of their budgets was paid in the last three hours. */
const justSpent = (l: Pick<Money, 'spends' | 'categories'>, now: Date) =>
  l.spends.some((s) => s.source !== 'plan' && Date.parse(s.at) <= +now && +now - Date.parse(s.at) < SETTLE_MS && l.categories.some((c) => c.id === s.categoryId && c.limit > 0));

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
