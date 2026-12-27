import { isGrocery, runShop, type Source } from '../../../app/src/core/shopRun.ts';
import { sampleSources } from '../../../app/src/core/shopSample.ts';
import { dailyLimit } from '../limit.ts';
import type { Settings } from '../settings.ts';
import type { Charge } from './lookup.ts';
import { quickCommerce } from './quickcommerce.ts';
import { serpApi } from './serpapi.ts';

export type { Source, UnderstoodShop } from '../../../app/src/core/shopRun.ts';

type Search = (shop: string, query: string, location?: Parameters<Source['search']>[2], wanted?: { size?: string; colour?: string }) => ReturnType<Source['search']>;

/** Runs the job, and also tells each shop the size and colour, because "running shoes" alone rarely turns up a black size 9. */
export const shop: typeof runShop = (understood, facts, registry, emit) => {
  const wanted = (query: string) => {
    const item = understood.job.items.find((i) => i.query === query);
    return { colour: item?.colour, size: item?.size ?? (/(^| )(shoes|shirt)$/.test(query) ? facts.size : undefined) };
  };
  return runShop(understood, facts, registry.map((source) => ({
    ...source, search: (name, query, location) => (source.search as Search)(name, query, location, wanted(query)),
  })), emit);
};

/** Live prices when there is a key for them, else labelled samples. Never both, so an invented price can't look real. */
export function sources(settings: Settings, charge: Charge): Source[] {
  if (settings.mode !== 'live') return sampleSources();
  const live: Source[] = [];
  const within = (most: number): Charge => {
    const allow = dailyLimit(most);
    return (cost) => allow(cost) && charge(cost);
  };
  if (settings.quickCommerceKey) {
    live.push({ ...quickCommerce(settings.quickCommerceKey, within(settings.quickCommerceDailyLimit)), sells: isGrocery });
  }
  if (settings.serpApiKey) {
    const stores = serpApi(settings.serpApiKey, within(settings.serpApiDailyLimit));
    const search: Search = (name, query, _location, wanted) => stores.search(name, query, wanted);
    live.push({ ...stores, search, sells: (product) => !isGrocery(product) });
  }
  return live.length ? live : sampleSources();
}
