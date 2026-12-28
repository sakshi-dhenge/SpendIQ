import { isGrocery, productOf, runShop, type Source, type UnderstoodShop } from '../../../app/src/core/shopRun.ts';
import { compareShopping, type Quote, type ShopEvent, type ShopFacts, type ShopItem, type ShopOffer, type ShopResult } from '../../../app/src/core/shopping.ts';
import { sampleSources } from '../../../app/src/core/shopSample.ts';
import { dailyLimit } from '../limit.ts';
import type { Settings } from '../settings.ts';
import type { Charge } from './lookup.ts';
import { fairPrices, type FairPrice } from './official.ts';
import { openShops } from './open.ts';
import { quickCommerce } from './quickcommerce.ts';
import { serpApi } from './serpapi.ts';

export type { Source, UnderstoodShop } from '../../../app/src/core/shopRun.ts';

type Search = (shop: string, query: string, location?: ShopFacts['location'], wanted?: Pick<ShopItem, 'size' | 'colour'>) => Promise<Quote[]>;
type Free = { open?: ReturnType<typeof openShops>; fair?: ReturnType<typeof fairPrices>; packets: boolean };

/** What a live server can ask without a key. Kept beside the registry because its sellers are only known once they answer. */
const free = new WeakMap<Source[], Free>();

/** What to show when no seller could be named. */
const NOBODY = 'Online stores';

const wantedFrom = ({ job }: UnderstoodShop, facts: ShopFacts) => (query: string) => {
  const item = job.items.find((i) => i.query === query);
  return { colour: item?.colour, size: item?.size ?? (/(^| )(shoes|shirt)$/.test(query) ? facts.size : undefined) };
};

const bill = (o: ShopOffer) => o.total ?? o.goods!;

/** Each brand's shop sells its own things, so these are choices between products and not one product at many prices. */
function amongSellers(result: ShopResult, sellers: string[], quotes: Quote[], now: number): ShopResult {
  const { heard, job } = result;
  const theirs = sellers.map((shop) => {
    const alone = compareShopping(heard, job, 'live', [{ shop, results: [{ quotes: quotes.filter((q) => q.shop === shop) }] }], now);
    return alone.recommendation ?? alone.others[0];
  });
  const offers = [...[result.recommendation, ...result.others].filter((o) => o !== null).filter((o) => !sellers.includes(o.shop)), ...theirs];
  const eligible = offers.filter((o) => o.goods !== null && !o.overLimit);
  const known = eligible.filter((o) => o.total !== null);
  const byWeight = eligible.some((o) => o.lines[0].unit !== 'pc') && new Set(eligible.map((o) => o.lines[0].amount)).size > 1;
  const cost = (o: ShopOffer) => bill(o) / (byWeight ? o.lines[0].amount : 1);
  const [best = null] = (known.length ? known : eligible).toSorted((a, b) => cost(a) - cost(b));
  const others = offers.filter((o) => o !== best).map((o) => ({ ...o, lines: o.lines.map((l) => ({ ...l, differentPack: byWeight && l.amount !== best?.lines[0].amount })) }));
  return {
    ...result, recommendation: best, others,
    reason: {
      basis: !best ? 'none' : byWeight ? 'unit_price' : known.length ? 'total' : 'goods', differentPacks: byWeight,
      // The app calls a shop the cheapest only when two of them sell the same thing, and here none do.
      comparableShops: best ? 1 : 0,
      feesCouldChangeWinner: !!best && eligible.some((o) => o !== best && (best.fees === null || o.fees === null)),
    },
    missing: eligible.length ? [] : job.items.map((i) => i.query),
  };
}

/**
 * Runs the job, and also tells each shop the size and colour, because "running shoes" alone rarely turns up a black size 9.
 * `fair` sits beside the offers, never among them: it is no shop, so it can't win or be compared with a sample price.
 */
export async function shop(...[understood, facts, registry, emit = () => {}]: Parameters<typeof runShop>): Promise<ShopResult & { fair?: FairPrice[] }> {
  const { job } = understood;
  const wanted = wantedFrom(understood, facts);
  const { open, fair: official, packets = false } = free.get(registry) ?? {};
  const fair = official?.find(job.items) ?? [];
  const told = registry.map((source): Source => ({
    ...source, search: (name, query, location) => (source.search as Search)(name, query, location, wanted(query)),
  }));
  const [item] = job.items;
  let result: ShopResult;
  if (open && job.items.length === 1 && open.sells(item.query, packets)) {
    const pack = item.pack ?? facts.usualPacks?.[item.query] ?? facts.usualPacks?.[productOf(item.query)];
    const found = await open.search({ ...item, ...wanted(item.query), pack }, job.limit).catch((e: unknown) => ({ failed: e }));
    const quotes = 'failed' in found ? [] : found;
    const sellers = [...new Set(quotes.map((q) => q.shop))];
    const source: Source = {
      origin: 'live', shops: sellers.length ? sellers : [NOBODY], sells: () => true,
      search: async (name) => { if ('failed' in found) throw found.failed; return quotes.filter((q) => q.shop === name); },
    };
    // Nothing asked here depends on where the person is, so a missing location is no reason to stop.
    const anywhere = { ...facts, location: facts.location ?? { lat: 0, lon: 0 } };
    const last: ShopResult[] = [];
    await runShop(understood, anywhere, [...told.filter((s) => s.origin === 'live'), source], (e: ShopEvent) => (e.type === 'result' ? last.push(e.result) : emit(e)));
    result = sellers.length ? amongSellers(last[0], sellers, quotes, Date.now()) : last[0];
  } else {
    result = await runShop(understood, facts, told, (e) => { if (e.type !== 'result') emit(e); });
  }
  const answer = fair.length ? { ...result, fair } : result;
  emit({ type: 'result', result: answer });
  return answer;
}

/**
 * Live prices when there is a key for them, else labelled samples. One answer never holds both, so an invented price can't
 * look real. Brands' own shops and official prices need no key.
 */
export function sources(settings: Settings, charge: Charge): Source[] {
  if (settings.mode !== 'live' || settings.sarvamUrl) return sampleSources();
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
  const registry = live.length ? live : sampleSources();
  const fair = settings.fairPrices ? fairPrices() : undefined;
  void fair?.warm();
  free.set(registry, {
    fair, packets: !settings.quickCommerceKey,
    open: settings.openShopsDailyLimit ? openShops(within(settings.openShopsDailyLimit)) : undefined,
  });
  return registry;
}
