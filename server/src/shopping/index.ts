import {
  compareShopping, matches, type Origin, type Pack, type Quote, type ShopEvent, type ShopFacts, type ShopJob, type ShopRead, type ShopResult,
} from '../../../app/src/core/shopping.ts';
import { dailyLimit } from '../limit.ts';
import type { Settings } from '../settings.ts';
import { CreditLimit, quickCommerce } from './quickcommerce.ts';
import { sample } from './sample.ts';

export type Source = {
  origin: Origin;
  shops: string[];
  search(shop: string, query: string, location?: ShopFacts['location']): Promise<Quote[]>;
};

export function sources(settings: Settings, charge: (cost: number) => boolean | Promise<boolean>): Source[] {
  if (settings.mode !== 'live' || !settings.quickCommerceKey) return [sample];
  const allow = dailyLimit(settings.quickCommerceDailyLimit);
  return [quickCommerce(settings.quickCommerceKey, (cost) => allow(cost) && charge(cost))];
}

const suggested: Record<string, Pack> = {
  milk: { amount: 1000, unit: 'ml' }, eggs: { amount: 6, unit: 'pc' }, bread: { amount: 400, unit: 'g' },
};

export type UnderstoodShop = { heard: string; job: ShopJob };

export async function shop(
  { job, heard }: UnderstoodShop, facts: ShopFacts, registry: Source[], emit: (e: ShopEvent) => void = () => {},
): Promise<ShopResult> {
  const origin = registry.some((s) => s.origin === 'live') ? 'live' : 'sample';
  const items = job.items.map((item) => {
    const product = item.query.split(' ').at(-1)!;
    const specified = item.pack ?? facts.usualPacks?.[item.query] ?? facts.usualPacks?.[product];
    const pack = specified ?? (job.kind === 'compare_basket' ? suggested[product] : undefined);
    const size = item.size ?? (/(?:^| )(shoes|shirt)$/.test(item.query) ? facts.size : undefined);
    return { ...item, ...(pack && { pack }), ...(pack && !specified && { assumedPack: true as const }), ...(size && { size }) };
  });
  const resolved = { ...job, items };
  emit({ type: 'job', heard, job: resolved, origin });
  const active = items.length ? registry.filter((s) => s.origin === origin) : [];
  const reads = await Promise.all(active.flatMap((source) => source.shops.map(async (shop): Promise<ShopRead> => {
    const results = await Promise.all(items.map(async (item): Promise<ShopRead['results'][number]> => {
      if (origin === 'live' && !facts.location) return { quotes: [], issue: 'location' };
      try {
        const all = await source.search(shop, item.query, facts.location);
        return { quotes: all.filter((q) => q.shop === shop && q.origin === origin && matches(item, q)) };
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
