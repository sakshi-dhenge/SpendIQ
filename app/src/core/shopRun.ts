import { compareShopping, matches, type Origin, type Pack, type Quote, type ShopEvent, type ShopFacts, type ShopJob, type ShopRead, type ShopResult } from './shopping.ts';

/** One place that can be asked for prices. A new shop is a new one of these, and nothing else changes. */
export type Source = {
  origin: Origin;
  shops: string[];
  /** Whether these shops sell it at all, so a grocer is never asked about shoes. */
  sells(product: string): boolean;
  search(shop: string, query: string, location?: ShopFacts['location']): Promise<Quote[]>;
};

/** Thrown by a source when the day's paid lookups are used up. */
export class CreditLimit extends Error {}

const GROCERIES = new Set('milk eggs bread atta rice dal paneer curd butter oil sugar tea coffee salt onions potatoes tomatoes bananas apples poha soap detergent biscuits pizza'.split(' '));
export const productOf = (query: string) => query.split(' ').at(-1)!;
export const isGrocery = (query: string) => GROCERIES.has(productOf(query));

const MAX_PACKS = 12;
/** Two litres is two one-litre packs, and a dozen eggs may cost less as two sixes. */
function inPacks(want: Pack | undefined, q: Quote): Quote[] {
  const count = want && want.unit === q.unit ? want.amount / q.amount : 1;
  return Number.isInteger(count) && count > 1 && count <= MAX_PACKS ? [{ ...q, count, amount: want!.amount, price: q.price * count, mrp: q.mrp && q.mrp * count }] : [q];
}

export const USUAL: Record<string, Pack> = {
  milk: { amount: 1000, unit: 'ml' }, eggs: { amount: 6, unit: 'pc' }, bread: { amount: 400, unit: 'g' },
};

export type UnderstoodShop = { heard: string; job: ShopJob };

/** Asks every shop at once and reports each one as it answers. The sums are ours, never the model's. */
export async function runShop({ job, heard }: UnderstoodShop, facts: ShopFacts, registry: Source[], emit: (e: ShopEvent) => void = () => {}): Promise<ShopResult> {
  const items = job.items.map((item) => {
    const product = productOf(item.query);
    const specified = item.pack ?? facts.usualPacks?.[item.query] ?? facts.usualPacks?.[product];
    const pack = specified ?? (job.kind === 'compare_basket' ? USUAL[product] : undefined);
    const size = item.size ?? (product === 'shoes' || product === 'shirt' ? facts.size : undefined);
    return { ...item, ...(pack && { pack }), ...(pack && !specified && { assumedPack: true as const }), ...(size && { size }) };
  });
  const resolved = { ...job, items };
  // One real source rules out every sample, even when it doesn't sell this.
  const origin = registry.some((s) => s.origin === 'live') ? 'live' : 'sample';
  const active = items.length ? registry.filter((s) => s.origin === origin && items.every((i) => s.sells(productOf(i.query)))) : [];
  emit({ type: 'job', heard, job: resolved, origin, shops: active.flatMap((s) => s.shops) });
  const reads = await Promise.all(active.flatMap((source) => source.shops.map(async (shop): Promise<ShopRead> => {
    const results = await Promise.all(items.map(async (item): Promise<ShopRead['results'][number]> => {
      if (origin === 'live' && !facts.location) return { quotes: [], issue: 'location' };
      try {
        const all = await source.search(shop, item.query, facts.location);
        return { quotes: all.filter((q) => q.shop === shop && q.origin === origin && matches(item, q)).flatMap((q) => inPacks(item.pack, q)) };
      } catch (error) {
        return { quotes: [], issue: error instanceof CreditLimit ? 'credit_limit' : 'unavailable' };
      }
    }));
    const found = items.filter((_, i) => results[i].quotes.length).map((item) => item.query);
    const issues = [...new Set(results.flatMap((r) => r.issue ? [r.issue] : []))];
    emit({ type: 'shop', shop, found, issues });
    return { shop, results };
  })));
  const result = compareShopping(heard, resolved, origin, reads, Date.now());
  emit({ type: 'result', result });
  return result;
}
